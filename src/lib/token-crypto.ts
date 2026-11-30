import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Cifratura a riposo dei segreti degli utenti (refresh token Microsoft, chiave API Fathom) con
// AES-256-GCM. Formato: v1:<iv>:<tag>:<dati>, in base64url. La chiave (32 byte in base64) sta solo in
// una variabile del server (MICROSOFT_TOKEN_KEY, FATHOM_TOKEN_KEY), mai nel database: chi legge la
// tabella senza la chiave non può usare il segreto.

const PREFIX = "v1:";

function key(encoded: string | undefined) {
  const bytes = Buffer.from(encoded ?? "", "base64");
  if (bytes.length !== 32) throw new Error("Chiave di cifratura mancante o non valida: servono 32 byte in base64.");
  return bytes;
}

export function sealToken(token: string, encodedKey: string | undefined) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(encodedKey), iv);
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return `${PREFIX}${[iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(":")}`;
}

// Un valore senza prefisso è un token salvato prima della cifratura: vale così com'è, e il primo
// rinnovo lo riscrive cifrato.
export function openToken(stored: string, encodedKey: string | undefined) {
  if (!stored.startsWith(PREFIX)) return stored;
  const [iv, tag, data] = stored.slice(PREFIX.length).split(":").map((p) => Buffer.from(p, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key(encodedKey), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
