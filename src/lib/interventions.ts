// Interventi: cicli ASDP dentro il progetto (I01 sviluppo iniziale o prima evolutiva, poi I02,
// I03…). I documenti d'intervento stanno in <docs_root>interventi/<codice>/; quelli alla radice
// sono di I01, così i progetti esistenti non spostano nessun file. I documenti di prodotto
// (document_types.scope = 'prodotto') sono uno per progetto. Design: docs/ANALISI-INTERVENTI.md.

export const FIRST_INTERVENTION = "I01";
export const INTERVENTIONS_FOLDER = "interventi/";

export type DocumentScope = "prodotto" | "intervento";

export type Intervention = {
  id: string;
  code: string;
  name: string;
  nature: string;
  current_phase: number;
  status: string;
  start_date: string | null;
  end_date: string | null;
  // «Documenti pronti entro»: la data su cui il Percorso critico misura lo scostamento.
  docs_due_date?: string | null;
  created_at: string;
};

export const INTERVENTION_COLUMNS = "id, code, name, nature, current_phase, status, start_date, end_date, docs_due_date, created_at";

const CODE = /^I\d{2,}$/;
const FOLDER = /^interventi\/(I\d{2,})\//;

const normalizedRoot = (docsRoot: string) => docsRoot.replace(/\/?$/, "/");

export const validInterventionCode = (code: string) => CODE.test(code);

// Percorso relativo alla radice senza la cartella dell'intervento: le cartelle dei tipi restano
// quelle del catalogo ("functional-analysis/…").
export const withoutInterventionFolder = (relative: string) => relative.replace(FOLDER, "");

// Intervento scritto nel percorso (<docs_root>interventi/I02/…), se c'è.
export function interventionInPath(path: string, docsRoot: string) {
  const root = normalizedRoot(docsRoot);
  if (!path.startsWith(root)) return null;
  return FOLDER.exec(path.slice(root.length))?.[1] ?? null;
}

// Intervento scritto nel percorso senza conoscere docs_root (etichette di notifiche e liste):
// "…/interventi/I02/…" → "I02". I documenti di I01 alla radice non ce l'hanno.
export const interventionLabelOfPath = (path: string) => /(^|\/)interventi\/(I\d{2,})\//.exec(path)?.[2] ?? null;

// Intervento di un documento per l'indice: null per i documenti di prodotto; dal percorso se c'è;
// I01 per i documenti d'intervento alla radice; null per i file senza tipo fuori dagli interventi.
export function interventionOf(path: string, docsRoot: string, scope: DocumentScope | null) {
  if (scope === "prodotto") return null;
  return interventionInPath(path, docsRoot) ?? (scope === "intervento" ? FIRST_INTERVENTION : null);
}

// Percorso di un documento d'intervento: I01 resta alla radice, gli altri vanno nella loro
// cartella. Un percorso che ha già una cartella d'intervento non si tocca.
export function pathForIntervention(path: string, docsRoot: string, code: string) {
  const root = normalizedRoot(docsRoot);
  if (code === FIRST_INTERVENTION || !path.startsWith(root) || interventionInPath(path, root)) return path;
  return `${root}${INTERVENTIONS_FOLDER}${code}/${path.slice(root.length)}`;
}

// Codice del prossimo intervento del progetto (I02 dopo I01, I10 dopo I09). codes comprende anche i
// codici degli interventi eliminati (retired_intervention_codes): un codice usato non torna.
export function nextInterventionCode(codes: string[]) {
  const max = Math.max(0, ...codes.filter(validInterventionCode).map((c) => Number(c.slice(1))));
  return `I${String(max + 1).padStart(2, "0")}`;
}

// Intervento mostrato di default: l'aperto più recente, altrimenti l'ultimo.
export function defaultIntervention<T extends Pick<Intervention, "code" | "status">>(interventions: T[]) {
  const sorted = [...interventions].sort((a, b) => b.code.localeCompare(a.code, undefined, { numeric: true }));
  return sorted.find((i) => i.status === "aperto") ?? sorted[0] ?? null;
}

// Cookie con l'ultimo intervento guardato in un progetto (scritto da RememberIntervention).
export const interventionCookie = (projectId: string) => `asdp-intervento-${projectId}`;

// Intervento da mostrare: quello dell'URL, poi l'ultimo guardato (cookie), poi il default. Stessa
// regola per intestazione e Percorso, così non mostrano mai interventi diversi.
export function pickIntervention<T extends Pick<Intervention, "code" | "status">>(
  interventions: T[],
  fromUrl?: string | null,
  fromCookie?: string | null,
) {
  const find = (code?: string | null) => (code ? interventions.find((i) => i.code === code) : undefined);
  return find(fromUrl) ?? find(fromCookie) ?? defaultIntervention(interventions);
}

// Etichetta breve, es. "I02 · Evolutiva Pagamenti".
export const interventionLabel = (i: Pick<Intervention, "code" | "name">) => `${i.code} · ${i.name}`;

// Un documento di prodotto Approvato prima dell'intervento va rivisto in ogni intervento dopo I01
// (decisione del 2026-11-28): il passo si chiude se nell'intervento il documento è stato approvato
// di nuovo (Completo non basta), oppure con «Nessuna modifica per questo intervento» (confirm).
export type ProductEvent = { path: string; kind: string | null; intervention: string | null; created_at: string };

export function productReviewed(
  path: string,
  intervention: Pick<Intervention, "code" | "created_at">,
  events: ProductEvent[],
) {
  if (intervention.code === FIRST_INTERVENTION) return true;
  return events.some(
    (e) =>
      e.path === path &&
      ((e.kind === "confirm" && e.intervention === intervention.code) ||
        (e.kind === "approve" && e.created_at >= intervention.created_at)),
  );
}
