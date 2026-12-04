import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { openToken, sealToken } from "@/lib/token-crypto";

// iceScrum (backlog e sprint) con il token personale dell'utente: decide iceScrum cosa può fare.
// Il token sta in public.icescrum_accounts, riga dell'utente (RLS), cifrato con ICESCRUM_TOKEN_KEY
// (src/lib/token-crypto.ts). API REST v7 sotto <ICESCRUM_URL>/ws; chiamate provate su ASDPTEST:
// docs/INTEGRAZIONE-ICESCRUM.md.

// Due interruttori, come le Funzioni AI: le variabili nell'ambiente e app_settings.icescrum_enabled,
// che l'admin accende in Amministrazione → Impostazioni. Vale per tutte le funzioni iceScrum.
export const icescrumConfigured = () => Boolean(process.env.ICESCRUM_URL && process.env.ICESCRUM_TOKEN_KEY);

export async function icescrumEnabled(supabase: SupabaseClient) {
  if (!icescrumConfigured()) return false;
  const { data } = await supabase.from("app_settings").select("icescrum_enabled").maybeSingle();
  return Boolean(data?.icescrum_enabled);
}

export class IceScrumError extends Error {
  constructor(
    readonly status: number,
    // Testo dell'errore dato da iceScrum (es. dipendenza non valida), se c'è.
    readonly detail?: string,
  ) {
    super(`iceScrum ${status}`);
  }

  // iceScrum risponde 403 sia a un token che non vale sia a un progetto che l'utente non vede:
  // si distinguono con tokenWorks.
  get denied() {
    return this.status === 401 || this.status === 403;
  }
}

export type IceScrum = ReturnType<typeof icescrumWithToken>;

// Chiamate a iceScrum con un token. Il token non entra mai in messaggi d'errore o log.
export function icescrumWithToken(token: string, timeout = 30_000) {
  const api = `${process.env.ICESCRUM_URL?.replace(/\/+$/, "")}/ws`;
  return async <T>(method: "GET" | "POST" | "PUT", path: string, body?: unknown) => {
    const response = await fetch(`${api}${path}`, {
      method,
      headers: { "x-icescrum-token": token, "Content-Type": "application/json", Accept: "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) {
      const errors = await response.json().catch(() => null);
      throw new IceScrumError(response.status, Array.isArray(errors) ? errors[0]?.text : undefined);
    }
    return (await response.json()) as T;
  };
}

// Client iceScrum dell'utente; null se non ha collegato il token. timeout: più corto per le letture
// che una pagina aspetta.
export async function icescrumClient(supabase: SupabaseClient, timeout?: number) {
  const { data } = await supabase.from("icescrum_accounts").select("token").maybeSingle();
  if (!data) return null;
  try {
    return icescrumWithToken(openToken(data.token, process.env.ICESCRUM_TOKEN_KEY), timeout);
  } catch {
    // ICESCRUM_TOKEN_KEY è cambiata: il token salvato non si legge più, va inserito di nuovo.
    return null;
  }
}

// Il token vale ancora? Serve a capire un 403 su un progetto.
export async function tokenWorks(ice: IceScrum) {
  try {
    await ice("GET", "/user/current");
    return true;
  } catch (error) {
    if (error instanceof IceScrumError && error.denied) return false;
    throw error;
  }
}

// Collega il token dell'utente dopo averlo provato (token sbagliato → IceScrumError.denied).
export async function connectIceScrum(supabase: SupabaseClient, token: string) {
  await icescrumWithToken(token)("GET", "/user/current");
  const { error } = await supabase
    .from("icescrum_accounts")
    .upsert({ token: sealToken(token, process.env.ICESCRUM_TOKEN_KEY), updated_at: new Date().toISOString() });
  if (error) throw error;
}

export type IceFeature = { id: number; uid: number; name: string };
// state: 1 Suggested, 2 Accepted, 3 Estimated, 4 Planned, 5 In progress, 6 In review, 7 Done.
export type IceStory = {
  id: number;
  uid: number;
  name: string;
  state: number;
  tags: string[];
  permalink: string;
  // Campi letti per lo stato dello sviluppo (src/lib/icescrum-status.ts); date ISO con l'ora.
  feature?: { id: number; name: string; permalink: string } | null;
  parentSprint?: { id: number } | null;
  inProgressDate?: string | null;
  doneDate?: string | null;
};
// state: 1 da fare, 2 in corso, 3 chiuso. startDate ed endDate sono giorni (ISO con l'ora a zero).
export type IceSprint = {
  id: number;
  orderNumber: number;
  parentRelease: { id: number };
  state?: number;
  startDate?: string;
  endDate?: string;
};
// state: 1 da fare, 2 in corso, 3 chiusa.
export type IceRelease = { id: number; name: string; state: number; orderNumber: number };

const project = (pkey: string) => `/project/${encodeURIComponent(pkey)}`;

// Progetti iceScrum di cui l'utente fa parte: per scegliere «Progetto iceScrum» nelle Impostazioni.
export const listMyProjects = (ice: IceScrum) => ice<{ pkey: string; name: string }[]>("GET", "/project/user");

export const listFeatures =(ice: IceScrum, pkey: string) => ice<IceFeature[]>("GET", `${project(pkey)}/feature`);
export const listStories = (ice: IceScrum, pkey: string) => ice<IceStory[]>("GET", `${project(pkey)}/story`);
export const listSprints = (ice: IceScrum, pkey: string) => ice<IceSprint[]>("GET", `${project(pkey)}/sprint`);
export const listReleases = (ice: IceScrum, pkey: string) => ice<IceRelease[]>("GET", `${project(pkey)}/release`);

export const createFeature = (ice: IceScrum, pkey: string, name: string) =>
  ice<IceFeature>("POST", `${project(pkey)}/feature`, { feature: { name } });

// Nasce Suggested; type 0 = User Story. La stima alla creazione viene ignorata: si mette dopo.
export const createStory = (
  ice: IceScrum,
  pkey: string,
  story: { name: string; description: string; notes: string; featureId: number; tag: string },
) =>
  ice<IceStory>("POST", `${project(pkey)}/story`, {
    story: {
      name: story.name,
      description: story.description,
      notes: story.notes,
      feature: { id: story.featureId },
      tags: [story.tag],
      type: 0,
    },
  });

export const acceptStory = (ice: IceScrum, pkey: string, id: number) =>
  ice<IceStory>("POST", `${project(pkey)}/story/${id}/accept`);

export const estimateStory = (ice: IceScrum, pkey: string, id: number, effort: number) =>
  ice<IceStory>("PUT", `${project(pkey)}/story/${id}`, { story: { effort } });

export const planStory = (ice: IceScrum, pkey: string, id: number, sprintId: number) =>
  ice<IceStory>("POST", `${project(pkey)}/story/${id}/plan`, { story: { parentSprint: { id: sprintId } } });

// Una sola dipendenza per storia; iceScrum la rifiuta (400) se la storia da cui si dipende è in uno
// stato precedente a quello di questa.
export const setDependency = (ice: IceScrum, pkey: string, id: number, dependsOnId: number) =>
  ice<IceStory>("PUT", `${project(pkey)}/story/${id}`, { story: { dependsOn: { id: dependsOnId } } });
