"use server";

import { z } from "zod";
import {
  BacklogExportError,
  type BacklogPreview,
  type BacklogSendResult,
  previewBacklogExport,
  sendBacklogToIceScrum,
} from "@/lib/documents/icescrum";
import { connectIceScrum, icescrumEnabled, IceScrumError } from "@/lib/icescrum";
import { createClient } from "@/lib/supabase/server";

// Invio del backlog a iceScrum dalla pagina del CSV: collegare il token personale, anteprima e invio
// (src/lib/documents/icescrum.ts).

const OFF = "L'integrazione con iceScrum è spenta: la accende l'amministratore in Amministrazione → Impostazioni.";

const MESSAGES: Partial<Record<BacklogExportError["code"], string>> = {
  disabled: OFF,
  forbidden: "Il backlog lo invia a iceScrum l'amministratore o il PM del progetto.",
  not_found: "Backlog non trovato.",
  not_approved: "Il backlog si invia a iceScrum dopo l'approvazione (gate G1).",
  no_project_key: "Manca il progetto iceScrum: impostalo nelle Impostazioni del progetto.",
  project_denied:
    "iceScrum non trova il progetto, o il tuo utente non lo vede: controlla «Progetto iceScrum» nelle Impostazioni del progetto.",
  invalid_csv: "L'intestazione del CSV non è quella dello Schema v1.0 del backlog: non si può inviare.",
};

// Errore in parole; il token da reinserire è un caso a parte (not_connected, invalid_token).
function message(error: unknown, fallback: string) {
  if (error instanceof BacklogExportError) return MESSAGES[error.code] ?? fallback;
  // 404 su una chiamata che esiste sempre: l'indirizzo configurato non è quello dell'API di iceScrum.
  if (error instanceof IceScrumError && error.status === 404)
    return "A questo indirizzo iceScrum non risponde: va controllato ICESCRUM_URL nell'ambiente dell'app (l'indirizzo di iceScrum, senza /ws).";
  console.error(error);
  if (error instanceof IceScrumError) return "iceScrum non risponde: riprova tra poco.";
  return fallback;
}

const tokenSchema = z.string().trim().min(8).max(200);

// Collega il token personale dopo averlo provato su iceScrum; l'app lo salva cifrato.
export async function connectIceScrumAction(token: string): Promise<{ error: string | null }> {
  const supabase = await createClient();
  if (!(await icescrumEnabled(supabase))) return { error: OFF };
  const parsed = tokenSchema.safeParse(token);
  if (!parsed.success) return { error: "Il token non sembra completo: copialo per intero da iceScrum." };
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims) return { error: "Sessione scaduta: rifai il login." };
  try {
    await connectIceScrum(supabase, parsed.data);
  } catch (e) {
    if (e instanceof IceScrumError && e.denied)
      return { error: "iceScrum non riconosce questo token: controlla di averlo copiato per intero." };
    return { error: message(e, "Token non salvato.") };
  }
  return { error: null };
}

// Scollega iceScrum: l'app cancella il token dell'utente (RLS: solo la propria riga). Non lo revoca
// su iceScrum: si rigenera dal profilo di iceScrum.
export async function disconnectIceScrumAction() {
  const supabase = await createClient();
  await supabase.from("icescrum_accounts").delete().not("user_id", "is", null);
}

const exportSchema = z.object({
  projectId: z.guid(),
  path: z.string().min(1).max(500),
  releaseId: z.number().int().positive().nullable(),
});

export type PreviewResult =
  | { status: "ready"; preview: BacklogPreview }
  // disconnected: nessun token; invalid_token: il token salvato non vale più.
  | { status: "disconnected" | "invalid_token" }
  | { status: "error"; error: string };

const needsToken = (error: unknown) =>
  error instanceof BacklogExportError && (error.code === "not_connected" || error.code === "invalid_token") ? error.code : null;

// Anteprima dell'invio: non scrive nulla.
export async function previewBacklogExportAction(input: z.input<typeof exportSchema>): Promise<PreviewResult> {
  const parsed = exportSchema.safeParse(input);
  if (!parsed.success) return { status: "error", error: "Richiesta non valida." };
  const supabase = await createClient();
  try {
    return { status: "ready", preview: await previewBacklogExport(supabase, parsed.data) };
  } catch (e) {
    const token = needsToken(e);
    if (token) return { status: token === "not_connected" ? "disconnected" : "invalid_token" };
    return { status: "error", error: message(e, "Anteprima non disponibile.") };
  }
}

export type SendResult = { error: string | null; invalidToken?: true; result?: BacklogSendResult };

// Invio: crea Feature e storie in iceScrum e riporta gli ID nel CSV con un commit a nome dell'utente.
// La pagina si ricarica alla chiusura del dialogo, così l'esito resta visibile.
export async function sendBacklogAction(input: z.input<typeof exportSchema>): Promise<SendResult> {
  const parsed = exportSchema.safeParse(input);
  if (!parsed.success) return { error: "Richiesta non valida." };
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims) return { error: "Sessione scaduta: rifai il login." };
  try {
    return { error: null, result: await sendBacklogToIceScrum(supabase, { ...parsed.data, userId: claims.claims.sub }) };
  } catch (e) {
    if (needsToken(e)) return { error: "Il token iceScrum non vale più.", invalidToken: true };
    return { error: message(e, "Invio non riuscito.") };
  }
}
