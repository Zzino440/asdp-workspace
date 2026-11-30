"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { DocumentError } from "@/lib/documents";
import { importMeetings, listProjectMeetings, type MeetingRow, type SkippedMeeting } from "@/lib/documents/meetings";
import { connectFathom, FathomError, fathomEnabled } from "@/lib/fathom";
import { IMPORT_MAX } from "@/lib/meeting-file";
import { createClient } from "@/lib/supabase/server";

// Riunioni da Fathom nella scheda File: collegare la chiave personale, elencare le riunioni recenti
// e importarne le trascrizioni nei file di supporto (src/lib/documents/meetings.ts).

const OFF = "Le riunioni da Fathom non sono attive in questo ambiente.";

// Errore di Fathom in parole: la chiave da reinserire è un caso a parte (invalidKey).
function fathomMessage(error: unknown, fallback: string) {
  if (error instanceof FathomError && error.status === 429)
    return `Fathom ha ricevuto troppe richieste: riprova tra ${error.retryAfter ?? 60} secondi.`;
  if (error instanceof FathomError) return "Fathom non risponde: riprova tra poco.";
  console.error(error);
  return fallback;
}

const keySchema = z.string().trim().min(20).max(200);

// Collega la chiave API personale dopo averla provata su Fathom; l'app la salva cifrata.
export async function connectFathomAction(apiKey: string): Promise<{ error: string | null }> {
  if (!fathomEnabled()) return { error: OFF };
  const parsed = keySchema.safeParse(apiKey);
  if (!parsed.success) return { error: "La chiave non sembra completa: copiala per intero da Fathom." };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims) return { error: "Sessione scaduta: rifai il login." };
  try {
    await connectFathom(supabase, parsed.data);
  } catch (e) {
    if (e instanceof FathomError && e.invalidKey)
      return { error: "Fathom non riconosce questa chiave: controlla di averla copiata per intero." };
    return { error: fathomMessage(e, "Chiave non salvata.") };
  }
  return { error: null };
}

// Scollega Fathom: l'app cancella la chiave dell'utente (RLS: solo la propria riga). Non la revoca
// su Fathom: si elimina da Fathom, Settings → API Access.
export async function disconnectFathomAction() {
  const supabase = await createClient();
  await supabase.from("fathom_accounts").delete().not("user_id", "is", null);
}

export type MeetingsResult =
  | { status: "ready"; meetings: MeetingRow[]; truncated: boolean }
  // disconnected: nessuna chiave; invalid_key: la chiave salvata non vale più.
  | { status: "disconnected" | "invalid_key" }
  | { status: "error"; error: string };

// Riunioni recenti dell'utente su Fathom, con il segno di quelle già nel progetto.
export async function listMeetingsAction(projectId: string): Promise<MeetingsResult> {
  if (!fathomEnabled()) return { status: "error", error: OFF };
  if (!z.guid().safeParse(projectId).success) return { status: "error", error: "Progetto non valido." };
  const supabase = await createClient();
  try {
    const result = await listProjectMeetings(supabase, projectId);
    return result.connected ? { status: "ready", meetings: result.meetings, truncated: result.truncated } : { status: "disconnected" };
  } catch (e) {
    if (e instanceof FathomError && e.invalidKey) return { status: "invalid_key" };
    return { status: "error", error: fathomMessage(e, "Elenco delle riunioni non disponibile.") };
  }
}

const importSchema = z.object({
  projectId: z.guid(),
  recordingIds: z.array(z.number().int().positive()).min(1).max(IMPORT_MAX),
});

const SKIPPED: Record<SkippedMeeting["reason"], string> = {
  already_imported: "è già nel progetto",
  no_transcript: "la trascrizione non è ancora pronta su Fathom",
  not_found: "non è più tra le tue riunioni recenti",
};

const IMPORT_MESSAGES: Partial<Record<DocumentError["code"], string>> = {
  forbidden: "Non hai i permessi per aggiungere file di supporto a questo progetto.",
  not_found: "Il progetto non ha una repo documenti, o la chiave Fathom non è più collegata.",
  exists: "Una di queste riunioni è appena stata importata da un'altra persona: riapri l'elenco.",
  too_large: "Trascrizioni troppo grandi per un solo salvataggio: importane meno per volta.",
  conflict: "La repo documenti è cambiata in questo momento: riprova.",
};

// imported: riunioni salvate; skipped: quelle saltate, ognuna con il motivo.
export type ImportResult = { error: string | null; invalidKey?: true; imported?: number; skipped?: string[] };

// Importa le trascrizioni delle riunioni scelte in un solo commit a nome dell'utente.
export async function importMeetingsAction(input: z.input<typeof importSchema>): Promise<ImportResult> {
  if (!fathomEnabled()) return { error: OFF };
  const parsed = importSchema.safeParse(input);
  if (!parsed.success) return { error: `Scegli da 1 a ${IMPORT_MAX} riunioni.` };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims) return { error: "Sessione scaduta: rifai il login." };
  try {
    const result = await importMeetings(supabase, { ...parsed.data, userId: claims.claims.sub });
    // La scheda File mostra i file nuovi; il Percorso aggiunge la riga sulle trascrizioni ai prompt.
    if (result.imported.length) revalidatePath(`/progetti/${parsed.data.projectId}`, "layout");
    return {
      error: null,
      imported: result.imported.length,
      skipped: result.skipped.map((s) => `${s.title ? `«${s.title}»` : `Registrazione ${s.recordingId}`}: ${SKIPPED[s.reason]}.`),
    };
  } catch (e) {
    if (e instanceof FathomError && e.invalidKey) return { error: "La chiave Fathom non vale più.", invalidKey: true };
    if (e instanceof DocumentError) return { error: IMPORT_MESSAGES[e.code] ?? "Importazione non riuscita." };
    return { error: fathomMessage(e, "Importazione non riuscita.") };
  }
}
