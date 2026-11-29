// Pagina di ritorno dopo l'accesso: solo percorsi interni. "//" e "/\" i browser li leggono come
// un altro sito, quindi si rifiutano.
export const safeNext = (next: string | null | undefined, fallback = "/dashboard") =>
  next && /^\/(?![/\\])/.test(next) ? next : fallback;
