"use server";

import { refresh } from "next/cache";
import { markBugReportsSeen, reportBug, reviewBugReport } from "@/lib/bug-reports";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "../progetti/actions";

// Segnalazioni dell'app: adattatori sottili sopra src/lib/bug-reports.ts. La RLS decide chi vede e chi risponde.

export async function reportBugAction(
  context: { page: string; digest?: string; source: "app" | "errore" },
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const supabase = await createClient();
  // Progetto della pagina da cui si segnala, se è una pagina di progetto che l'utente vede.
  const id = /^\/progetti\/([0-9a-f-]{36})(\/|$)/.exec(context.page)?.[1];
  const { data: project } = id ? await supabase.from("projects").select("id").eq("id", id).maybeSingle() : { data: null };
  try {
    await reportBug(supabase, {
      what: String(formData.get("what") ?? ""),
      page: context.page,
      projectId: project?.id ?? null,
      digest: context.digest,
      userAgent: String(formData.get("user_agent") ?? ""),
      source: context.source,
    });
  } catch {
    return { error: "Segnalazione non inviata: scrivi cosa è successo e riprova." };
  }
  refresh();
  return { error: null, ok: true };
}

export async function reviewBugReportAction(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  try {
    const saved = await reviewBugReport(supabase, id, {
      status: String(formData.get("status") ?? "") as "nuova",
      adminNote: String(formData.get("admin_note") ?? ""),
    });
    if (!saved) return { error: "Solo un amministratore risponde alle segnalazioni." };
  } catch {
    return { error: "Risposta non salvata: controlla lo stato scelto." };
  }
  refresh();
  return { error: null, ok: true };
}

// Apertura di «Segnalazioni»: le risposte ricevute sono viste e il contatore si azzera.
export async function markBugReportsSeenAction() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims) return;
  if (await markBugReportsSeen(supabase, claims.claims.sub)) refresh();
}
