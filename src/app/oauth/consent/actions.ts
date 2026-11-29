"use server";

import { redirect } from "next/navigation";
import { isAllowedRedirect } from "@/lib/oauth-clients";
import { createClient } from "@/lib/supabase/server";

// Decisione dell'utente sulla richiesta OAuth: Supabase restituisce l'URL di ritorno al client.
// Il client si ricontrolla qui: l'azione si può chiamare anche senza passare dalla pagina.
export async function decide(authorizationId: string, approve: boolean) {
  const supabase = await createClient();
  const back = `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`;
  if (approve) {
    const { data: details } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
    if (!details || !("authorization_id" in details) || !isAllowedRedirect(details.redirect_uri)) redirect(back);
  }
  const { data, error } = approve
    ? await supabase.auth.oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
    : await supabase.auth.oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true });
  if (error || !data) redirect(`${back}&errore=1`);
  redirect(data.redirect_url);
}
