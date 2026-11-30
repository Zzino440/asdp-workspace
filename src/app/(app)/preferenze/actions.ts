"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { error: string | null };

// La RLS permette di scrivere solo la propria riga.
async function save(values: { show_help?: boolean; welcome_dismissed?: boolean }): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { error: "Sessione scaduta." };
  const { error } = await supabase
    .from("user_preferences")
    .upsert({ user_id: userId, ...values, updated_at: new Date().toISOString() });
  if (error) return { error: "Preferenza non salvata. Riprova." };
  refresh();
  return { error: null };
}

export async function setShowHelp(value: boolean) {
  return save({ show_help: value === true });
}

export async function setWelcomeDismissed(value: boolean) {
  return save({ welcome_dismissed: value === true });
}
