import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

// Preferenze personali (tabella user_preferences, RLS: solo la propria riga). Senza riga valgono i
// default: aiuti accesi, benvenuto da vedere. cache(): una lettura per richiesta.
export const getPreferences = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("user_preferences").select("show_help, welcome_dismissed").maybeSingle();
  return { showHelp: data?.show_help ?? true, welcomeDismissed: data?.welcome_dismissed ?? false };
});
