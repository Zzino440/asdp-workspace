import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// Funzioni AI integrate (proposte di risposta alle D[N]). Due interruttori: la chiave del provider
// nell'ambiente (GOOGLE_GENERATIVE_AI_API_KEY, letta da @ai-sdk/google) e app_settings.ai_enabled,
// che l'admin accende in Amministrazione → Impostazioni.
export const aiConfigured = () => Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);

export async function aiEnabled(supabase: SupabaseClient) {
  if (!aiConfigured()) return false;
  const { data } = await supabase.from("app_settings").select("ai_enabled").maybeSingle();
  return Boolean(data?.ai_enabled);
}
