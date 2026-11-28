"use server";

import { refresh } from "next/cache";
import { markNotificationsRead } from "@/lib/my-notifications";
import { createClient } from "@/lib/supabase/server";

// Segna come lette tutte le notifiche fino a adesso e aggiorna il contatore della barra laterale.
export async function markRead() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return;
  await markNotificationsRead(supabase, userId);
  refresh();
}
