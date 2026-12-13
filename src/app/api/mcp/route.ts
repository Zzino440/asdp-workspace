import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { INSTRUCTIONS, registerTools } from "@/lib/mcp/server";
import { createTokenClient } from "@/lib/supabase/token";
import { APP_VERSION } from "@/lib/version";

// Server MCP dell'app (Streamable HTTP, senza sessioni). Ogni chiamata arriva con il JWT
// Supabase dell'utente e i tool usano un client con quel token: stessa RLS della UI.
const handler = createMcpHandler(
  (server) =>
    registerTools(server, (ctx) => {
      const auth = (ctx as { http?: { authInfo?: { token: string; extra?: { userId?: string } } } }).http?.authInfo;
      if (!auth?.token || !auth.extra?.userId) throw new Error("Richiesta senza token.");
      return { supabase: createTokenClient(auth.token), userId: auth.extra.userId };
    }),
  // maxSubscriptions 0: niente stream SSE di `subscriptions/listen` (POST). Il server non manda
  // notifiche, e ogni client connesso lo teneva aperto fino al timeout di 300 s (memoria fatturata).
  { serverInfo: { name: "asdp-workspace", version: APP_VERSION }, instructions: INSTRUCTIONS, maxSubscriptions: 0 },
);

// Verifica firma e scadenza del JWT con le chiavi pubbliche di Supabase Auth, poi che utente e
// sessione esistano ancora (getUser chiede ad Auth): un token di un utente eliminato o di una
// sessione revocata riceve 401, così il client MCP rifà l'accesso invece di lavorare a vuoto.
async function verifyToken(_req: Request, token?: string) {
  if (!token) return undefined;
  const client = createTokenClient(token);
  const { data } = await client.auth.getClaims(token);
  if (!data?.claims) return undefined;
  const { error } = await client.auth.getUser(token);
  if (error) return undefined;
  return {
    token,
    clientId: String(data.claims.client_id ?? "supabase"),
    scopes: [],
    expiresAt: data.claims.exp,
    extra: { userId: data.claims.sub },
  };
}

const authHandler = withMcpAuth(handler, verifyToken, {
  required: true,
  resourceMetadataPath: "/.well-known/oauth-protected-resource/api/mcp",
});

// Niente stream SSE in GET: il server non manda notifiche, e uno stream aperto a vuoto tiene viva
// la funzione Vercel fino al timeout (memoria fatturata). La specifica ammette il 405.
export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}

export { authHandler as POST };
