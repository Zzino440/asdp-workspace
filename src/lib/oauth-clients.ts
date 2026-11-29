// Client OAuth ammessi dalla pagina di consenso del server MCP. La registrazione dinamica è aperta
// a chiunque, quindi il nome del client lo sceglie chi lo registra: non va mostrato come fonte
// affidabile. Conta l'indirizzo di ritorno, da cui si ricava anche il nome da mostrare.

// Connettori di claude.ai e Claude Code nell'app desktop.
const CLAUDE_CALLBACKS = ["https://claude.ai/api/mcp/auth_callback", "claude://claude.ai/mcp-auth-callback/sdk"];

function isLocal(uri: string) {
  try {
    const url = new URL(uri);
    return url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
  } catch {
    return false;
  }
}

// Nome del client ricavato dall'indirizzo di ritorno; null se il client non è ammesso.
export function trustedClientLabel(redirectUri: string) {
  if (CLAUDE_CALLBACKS.includes(redirectUri)) return "Claude";
  if (isLocal(redirectUri)) return "Claude Code da terminale (questo computer)";
  return null;
}

export const isAllowedRedirect = (redirectUri: string) => trustedClientLabel(redirectUri) !== null;
