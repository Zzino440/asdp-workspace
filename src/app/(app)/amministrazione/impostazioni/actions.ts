"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { error: string | null };

// La RLS permette l'update solo all'admin.
export async function setAiEnabled(value: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_settings")
    .update({ ai_enabled: value === true, updated_at: new Date().toISOString() })
    .eq("id", true)
    .select("id");
  if (!data?.length) return { error: "Operazione non permessa." };
  refresh();
  return { error: null };
}

export async function setIcescrumEnabled(value: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_settings")
    .update({ icescrum_enabled: value === true, updated_at: new Date().toISOString() })
    .eq("id", true)
    .select("id");
  if (!data?.length) return { error: "Operazione non permessa." };
  refresh();
  return { error: null };
}

export async function setCriticalPathEnabled(value: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_settings")
    .update({ critical_path_enabled: value === true, updated_at: new Date().toISOString() })
    .eq("id", true)
    .select("id");
  if (!data?.length) return { error: "Operazione non permessa." };
  refresh();
  return { error: null };
}
