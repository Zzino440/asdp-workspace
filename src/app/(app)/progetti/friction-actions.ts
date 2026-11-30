"use server";

import { refresh } from "next/cache";
import { reportFriction, reviewFriction } from "@/lib/frictions";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "./actions";

// Frizioni: adattatori sottili sopra src/lib/frictions.ts. La RLS decide chi segnala e chi rivede.

export async function reportFrictionAction(projectId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const value = (key: string) => String(formData.get(key) ?? "");
  const supabase = await createClient();
  const code = value("intervention");
  let interventionId: string | null = null;
  if (code) {
    const { data } = await supabase.from("interventions").select("id").eq("project_id", projectId).eq("code", code).maybeSingle();
    interventionId = data?.id ?? null;
  }
  const kind = value("kind");
  try {
    await reportFriction(supabase, {
      projectId,
      interventionId,
      step: value("step"),
      documentPath: value("document_path"),
      what: value("what"),
      cost: value("cost"),
      kind: kind === "lacuna_framework" || kind === "errore_esecuzione" ? kind : null,
      proposal: value("proposal"),
      source: "persona",
    });
  } catch {
    return { error: "Indica il passo e cosa è successo. Serve essere nel team del progetto." };
  }
  refresh();
  return { error: null, ok: true };
}

export async function reviewFrictionAction(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const kind = String(formData.get("kind") ?? "");
  const supabase = await createClient();
  try {
    const saved = await reviewFriction(supabase, id, {
      status: String(formData.get("status") ?? "") as "aperta",
      kind: kind === "lacuna_framework" || kind === "errore_esecuzione" ? kind : null,
      reviewNote: String(formData.get("review_note") ?? ""),
    });
    if (!saved) return { error: "Solo il PM del progetto o un amministratore rivede le frizioni." };
  } catch {
    return { error: "Revisione non salvata: controlla lo stato scelto." };
  }
  refresh();
  return { error: null, ok: true };
}
