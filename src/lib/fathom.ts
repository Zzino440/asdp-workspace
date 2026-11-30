import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Meeting, TranscriptItem } from "@/lib/meeting-file";
import { openToken, sealToken } from "@/lib/token-crypto";

// Fathom (registrazione delle riunioni) con la chiave API personale dell'utente: decide Fathom quali
// riunioni vede (le sue e quelle condivise con lui o con il suo team). La chiave sta in
// public.fathom_accounts, riga dell'utente (RLS), cifrata con FATHOM_TOKEN_KEY (src/lib/token-crypto.ts).
// Reference: https://developers.fathom.ai (limite: 60 chiamate al minuto, 30 per le trascrizioni).

const API = "https://api.fathom.ai/external/v1";

// Senza FATHOM_TOKEN_KEY la funzione non compare: si accende per ambiente, come Microsoft.
export const fathomEnabled = () => Boolean(process.env.FATHOM_TOKEN_KEY);

export class FathomError extends Error {
  constructor(
    readonly status: number,
    // Secondi da aspettare dopo un 429 (header Retry-After).
    readonly retryAfter?: number,
  ) {
    super(`Fathom ${status}`);
  }

  // La chiave non vale più (revocata o sbagliata): va inserita di nuovo.
  get invalidKey() {
    return this.status === 401 || this.status === 403;
  }
}

export type Fathom = ReturnType<typeof fathomWithKey>;

// Chiamate a Fathom con una chiave. La chiave non entra mai in messaggi d'errore o log.
export function fathomWithKey(apiKey: string) {
  return async <T>(path: string, query?: URLSearchParams) => {
    const response = await fetch(`${API}${path}${query?.size ? `?${query}` : ""}`, {
      headers: { "X-Api-Key": apiKey },
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      const retry = Number(response.headers.get("retry-after"));
      throw new FathomError(response.status, Number.isFinite(retry) && retry > 0 ? retry : undefined);
    }
    return (await response.json()) as T;
  };
}

// Client Fathom dell'utente; null se non ha collegato la chiave.
export async function fathomClient(supabase: SupabaseClient) {
  const { data } = await supabase.from("fathom_accounts").select("api_key").maybeSingle();
  if (!data) return null;
  let apiKey: string;
  try {
    apiKey = openToken(data.api_key, process.env.FATHOM_TOKEN_KEY);
  } catch {
    // FATHOM_TOKEN_KEY è cambiata: la chiave salvata non si legge più, va inserita di nuovo.
    throw new FathomError(401);
  }
  return fathomWithKey(apiKey);
}

// Collega la chiave dell'utente dopo averla provata con una chiamata (401 → FathomError.invalidKey).
export async function connectFathom(supabase: SupabaseClient, apiKey: string) {
  await fathomWithKey(apiKey)("/meetings", new URLSearchParams({ created_after: new Date().toISOString() }));
  const { error } = await supabase
    .from("fathom_accounts")
    .upsert({ api_key: sealToken(apiKey, process.env.FATHOM_TOKEN_KEY), updated_at: new Date().toISOString() });
  if (error) throw error;
}

// Riunioni degli ultimi `days` giorni, dalla più recente. Fathom dà 10 riunioni per pagina e non
// dichiara l'ordine: si leggono al massimo `maxPages` pagine e si ordina qui; truncated se ne restano.
export async function listRecentMeetings(fathom: Fathom, { days = 30, maxPages = 5 } = {}) {
  const meetings: Meeting[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < maxPages; page++) {
    const query = new URLSearchParams({ created_after: new Date(Date.now() - days * 86_400_000).toISOString() });
    if (cursor) query.set("cursor", cursor);
    const body: { items: Meeting[]; next_cursor: string | null } = await fathom("/meetings", query);
    meetings.push(...(body.items ?? []));
    cursor = body.next_cursor;
    if (!cursor) break;
  }
  const start = (m: Meeting) => m.recording_start_time || m.created_at;
  return { meetings: meetings.sort((a, b) => start(b).localeCompare(start(a))), truncated: Boolean(cursor) };
}

// Trascrizione di una registrazione; null se Fathom non l'ha (ancora) pronta.
export async function getTranscript(fathom: Fathom, recordingId: number) {
  try {
    const body = await fathom<{ transcript?: TranscriptItem[] | null }>(`/recordings/${recordingId}/transcript`);
    return Array.isArray(body.transcript) && body.transcript.length ? body.transcript : null;
  } catch (error) {
    if (error instanceof FathomError && error.status === 404) return null;
    throw error;
  }
}
