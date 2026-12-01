import { attachmentParent } from "./attachments";
import { changesRequested, isDone, questionsInherited, type ReviewEvent } from "./document-status";
import { SUPPORT_TYPE } from "./document-type";
import { featureOf } from "./features";
import {
  defaultIntervention,
  type DocumentScope,
  FIRST_INTERVENTION,
  type Intervention,
  type ProductEvent,
  productReviewed,
} from "./interventions";
import { PHASES } from "./labels";
import { inheritedQuestions, type Question } from "./questions";
import {
  approverRoles,
  type Permission,
  type StepTurn,
  type TeamMember,
  turnOf,
  uncoveredRoles,
  workerRoles,
} from "./turn";

// Percorso di un intervento: catalogo dei tipi con skill incrociato con i documenti, passi aperti,
// prossimo passo, avanzamento della fase e a chi tocca. È l'unico posto con queste regole: mappa del
// Percorso, lista Progetti, Dashboard, pagina del documento e tool MCP leggono il risultato di
// derivePath. Niente I/O (i dati li carica loadPathInput in project-steps.ts): si prova con dati finti.
// I documenti d'intervento sono quelli dell'intervento scelto; quelli di prodotto (T2.2, T2.4) sono
// uno per progetto e dopo I01 vanno rivisti o confermati.

export type MapDoc = {
  path: string;
  href: string;
  title: string;
  state: string | null;
  version: string | null;
  typeCode: string | null;
  feature: string | null;
  // Intervento del documento (null per i documenti di prodotto e di supporto).
  intervention: string | null;
  owner: string | null;
  deadline: string | null;
  questions: Question[];
  // Solo T1.4: le stesse D[N] con lo stato che hanno nel consolidato dello stesso intervento (per la
  // mappa). questions resta la copia: è quella che legge l'MCP.
  inheritedQuestions?: Question[];
  changesRequested: { by: string; reason: string; at: string } | null;
  attachments: MapDoc[];
};
export type MapType = {
  code: string;
  name: string;
  phase: number;
  skill: string;
  perFeature: boolean;
  // Facoltativo per la natura dell'intervento (document_types.optional_for) o saltato dal PM in
  // questo intervento: finché manca non è un passo aperto né un prerequisito.
  optional: boolean;
  // Si può saltare (document_types.skippable) e, se è stato saltato, da chi e quando.
  skippable: boolean;
  skipped: { by: string; at: string } | null;
  scope: DocumentScope;
  // Documento di prodotto pronto ma non ancora rivisto o confermato in questo intervento.
  pendingReview: boolean;
  // Tipi che devono essere pronti prima (document_types.requires).
  requires: string[];
  docs: MapDoc[];
  // Prerequisiti non ancora pronti, senza Feature (riga del tipo, o prima Feature).
  missing: MissingType[];
  // Si può segnare «Non serve in questo intervento» o ripristinarlo (il permesso è a parte).
  skipToggle: boolean;
};
// Tipo con i dati che servono alle regole dei prerequisiti e dell'avanzamento.
type RuleType = Omit<MapType, "missing" | "skipToggle">;
export type MissingType = { code: string; name: string; phase: number };
export type StepAction = "create" | "complete" | "review";
export type NextStep = {
  code: string;
  name: string;
  phase: number;
  skill: string;
  perFeature: boolean;
  feature: string | null;
  doc: MapDoc | null;
  // Documento di prodotto da rivedere (nuova versione) o confermare in questo intervento.
  review: boolean;
  // Cosa si fa: crea il documento, completa quello che c'è o rivedi quello di prodotto.
  action: StepAction;
  // Prerequisiti non ancora pronti.
  missing: MissingType[];
};

const STEP_VERB: Record<StepAction, string> = { create: "Crea", complete: "Completa", review: "Rivedi" };

// Titolo di un passo, lo stesso in Percorso e Dashboard: «Crea Analisi Tecnica della prima Feature».
export const stepTitle = (step: Pick<NextStep, "action" | "name" | "perFeature" | "feature">) =>
  `${STEP_VERB[step.action]} ${step.name}${step.perFeature && !step.feature ? " della prima Feature" : ""}`;

// Un tipo della fase per una Feature: documenti della Feature e prerequisiti che le mancano.
export type FeatureRow = { type: MapType; docs: MapDoc[]; missing: MissingType[] };

// Righe che servono a derivePath, come le legge loadPathInput (o la lista Progetti in blocco).
export type PathTypeRow = {
  code: string;
  name: string;
  phase: number;
  skill_name: string;
  per_feature: boolean;
  requires: string[] | null;
  optional_for: string[] | null;
  scope: string | null;
  skippable: boolean;
};
export type PathDocRow = {
  path: string;
  document_type: string | null;
  intervention: string | null;
  front_matter: unknown;
  questions?: unknown;
};
export type PathInput = {
  projectId: string;
  // Natura e fase del progetto: valgono solo per i progetti senza interventi (prima della migrazione).
  nature: string;
  phase: number;
  // Tipi con skill in sort_order.
  types: PathTypeRow[];
  documents: PathDocRow[];
  // Ultimo passo del flusso di approvazione dei documenti con modifiche richieste (listChangeRequests).
  reviews: ReviewEvent[];
  // approve e confirm sui documenti di prodotto.
  productEvents: ProductEvent[];
  // Tipi segnati «Non serve in questo intervento», per tutti gli interventi.
  skipped: { intervention_id: string; type_code: string; by: string; at: string }[];
  interventions: Intervention[];
  members: TeamMember[];
  permissions: Permission[];
};

const text = (value: unknown) => (value === null || value === undefined ? "" : String(value).trim());
const isoDate = (value: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(text(value)) ? text(value) : null);

export function derivePath(input: PathInput, options: { intervention?: string; userId?: string } = {}) {
  const { interventions, projectId } = input;
  const intervention =
    (options.intervention && interventions.find((i) => i.code === options.intervention)) ||
    defaultIntervention(interventions);
  // Documenti (e file senza tipo) dell'intervento scelto più quelli di prodotto e di supporto;
  // senza interventi (prima della migrazione) tutti.
  const documents = intervention
    ? input.documents.filter((d) => !d.intervention || d.intervention === intervention.code)
    : input.documents;
  const skippedTypes = new Map(
    intervention
      ? input.skipped.filter((s) => s.intervention_id === intervention.id).map((s) => [s.type_code, { by: s.by, at: s.at }])
      : [],
  );
  const lastReview = new Map<string, ReviewEvent>();
  for (const e of input.reviews) if (!lastReview.has(e.path)) lastReview.set(e.path, e);

  const toDoc = (d: PathDocRow): MapDoc => {
    const front = (d.front_matter ?? {}) as Record<string, unknown>;
    const state = front.stato ? String(front.stato) : null;
    // T1.4: le D[N] sono copie di quelle del consolidato dello stesso intervento, con il loro stato lì.
    const own = (d.questions ?? []) as Question[];
    const source = questionsInherited(d.document_type)
      ? documents.find((s) => s.document_type === "P1.3" && s.intervention === d.intervention)
      : undefined;
    return {
      path: d.path,
      href: `/progetti/${projectId}/documenti/${d.path.split("/").map(encodeURIComponent).join("/")}`,
      title: String(front.titolo || d.path.split("/").pop()),
      state,
      version: front.versione ? String(front.versione) : null,
      typeCode: d.document_type,
      feature: featureOf(d.path),
      intervention: d.intervention ?? null,
      owner: [text(front.autore), front.ruolo_owner ? `(${text(front.ruolo_owner)})` : ""].filter(Boolean).join(" ") || null,
      deadline: isoDate(front.scadenza),
      questions: own,
      ...(source && { inheritedQuestions: inheritedQuestions(own, (source.questions ?? []) as Question[]) }),
      changesRequested: changesRequested(state, lastReview.get(d.path)),
      attachments: [],
    };
  };

  // Il passo conta solo i Markdown (con frontespizio e stato). Un file con lo stesso nome di un
  // Markdown (es. il CSV del backlog) è un file collegato a quel documento; gli altri file non Markdown
  // restano tra gli altri file: senza stato terrebbero il passo sempre aperto.
  const paths = documents.map((d) => d.path);
  const parents = new Map(documents.map((d) => [d.path, attachmentParent(d.path, paths)]));
  const withAttachments = (d: PathDocRow): MapDoc => ({
    ...toDoc(d),
    attachments: documents.filter((a) => parents.get(a.path) === d.path).map(toDoc),
  });
  const nature = intervention?.nature ?? input.nature;
  const ruleTypes: RuleType[] = input.types.map((t) => {
    const docs = documents.filter((d) => d.document_type === t.code && d.path.endsWith(".md")).map(withAttachments);
    const skipped = skippedTypes.get(t.code) ?? null;
    const optional = (t.optional_for ?? []).includes(nature) || skipped !== null;
    const scope = (t.scope ?? "intervento") as DocumentScope;
    // Un documento di prodotto facoltativo per l'intervento (T2.2 in un'evolutiva) non va rivisto.
    const pendingReview =
      scope === "prodotto" &&
      !optional &&
      intervention !== null &&
      docs.length > 0 &&
      docs.every(isDone) &&
      docs.some((d) => !productReviewed(d.path, intervention, input.productEvents));
    return {
      code: t.code,
      name: t.name,
      phase: t.phase,
      skill: t.skill_name,
      perFeature: t.per_feature,
      optional,
      skippable: t.skippable,
      skipped,
      scope,
      pendingReview,
      requires: t.requires ?? [],
      docs,
    };
  });
  const mapTypes: MapType[] = ruleTypes.map((t) => ({
    ...t,
    missing: missingRequires(ruleTypes, t.requires, null),
    skipToggle: t.skipped !== null || (t.skippable && !t.optional && t.docs.length === 0),
  }));
  const catalog = new Set(mapTypes.map((t) => t.code));
  // I file di supporto hanno il loro navigatore nella scheda File: nel Percorso restano fuori.
  const supportFiles = documents.filter((d) => d.document_type === SUPPORT_TYPE && !parents.get(d.path)).map(withAttachments);
  const otherFiles = documents
    .filter(
      (d) =>
        d.document_type !== SUPPORT_TYPE &&
        !parents.get(d.path) &&
        (!d.document_type || !catalog.has(d.document_type) || !d.path.endsWith(".md")),
    )
    .map(withAttachments);
  const features = [...new Set(mapTypes.filter((t) => t.perFeature).flatMap((t) => t.docs.map((d) => d.feature ?? "")))].sort();

  // Passi aperti in ordine sort_order: un tipo che manca o ha un documento non Completo/Approvato.
  // Un tipo facoltativo che manca non è un passo aperto; se lo si crea, vale come gli altri.
  // I tipi per-feature si valutano Feature per Feature (le Feature sono quelle con almeno un
  // documento per-feature); senza Feature, il tipo vale come passo per la prima Feature.
  const open: NextStep[] = [];
  for (const type of mapTypes) {
    if (type.optional && type.docs.length === 0) continue;
    const groups = type.perFeature && features.length > 0 ? features : [null];
    for (const feature of groups) {
      const docs = type.perFeature && feature !== null ? type.docs.filter((d) => (d.feature ?? "") === feature) : type.docs;
      const step = { code: type.code, name: type.name, phase: type.phase, skill: type.skill, perFeature: type.perFeature, feature };
      const missing = missingRequires(mapTypes, type.requires, feature);
      if (docs.length === 0 || docs.some((d) => !isDone(d))) {
        const doc = docs.find((d) => !isDone(d)) ?? null;
        open.push({ ...step, doc, review: false, action: doc ? "complete" : "create", missing });
      } else if (type.pendingReview) open.push({ ...step, doc: docs[0], review: true, action: "review", missing });
    }
  }

  const phase = intervention?.current_phase ?? input.phase;
  // Un intervento chiuso non ha prossimo passo, arretrati né passi da anticipare: resta in consultazione.
  const closed = intervention?.status === "chiuso";
  const { next, goal, behind, parallel } = closed ? { next: null, goal: null, behind: [], parallel: [] } : nextStep(open, phase);
  const progress = phaseProgress(mapTypes, features, phase);

  // Fasi della mappa: avanzamento, completa o no, e i gruppi Feature dei tipi per-feature.
  const phases = PHASES.map(({ n }) => {
    const types = mapTypes.filter((t) => t.phase === n);
    const perFeature = types.filter((t) => t.perFeature);
    const { expected, ready, started } = phaseProgress(mapTypes, features, n);
    return {
      n,
      expected,
      ready,
      started,
      done: ready === expected,
      types,
      features:
        perFeature.length === 0
          ? []
          : features.map((feature) => {
              const p = phaseProgress(perFeature, [feature], n);
              const rows: FeatureRow[] = perFeature.map((type) => ({
                type,
                docs: type.docs.filter((d) => (d.feature ?? "") === feature),
                missing: missingRequires(mapTypes, type.requires, feature || null),
              }));
              return { feature, expected: p.expected, ready: p.ready, rows };
            }),
    };
  });
  const phaseZero = mapTypes.filter((t) => t.phase === 0);

  return {
    intervention,
    closed,
    phase,
    mapTypes,
    otherFiles,
    supportFiles,
    features,
    open,
    next,
    goal,
    behind,
    parallel,
    progress,
    phases,
    // Prima fase precedente con documenti non pronti (gli arretrati).
    behindPhase: phases.find((p) => p.n < phase && !p.done)?.n ?? null,
    // La fase corrente è completa e si può passare alla successiva (chi può farlo lo decide la RLS).
    phaseDone: Boolean(intervention) && !closed && phase < 4 && phaseComplete(mapTypes, features, phase),
    turn: next ? stepTurn(input, next, options.userId) : null,
    // Primo passo dell'intervento quando la Fase 0 è tutta facoltativa (evolutiva): si parte da lì.
    start: phaseZero.length > 0 && phaseZero.every((t) => t.optional) ? (open[0] ?? null) : null,
    // Ruoli che servono ai passi aperti e che nessuno nel team ha (es. manca l'AF).
    uncovered: intervention?.status === "aperto" ? uncoveredRoles(input.members, input.permissions, open) : [],
  };
}

export type Percorso = ReturnType<typeof derivePath>;

// Cosa mostrare nella scheda Percorso a chi la guarda. Solo affordance: chi può farlo davvero lo
// decide la RLS (interventions_*, intervention_skipped_types, trigger interventions_phase_back).
// canManage = admin o PM, canManageInterventions = admin, PM o TL (loadProject).
export function percorsoActions(
  access: { isAdmin: boolean; canManage: boolean; canManageInterventions: boolean },
  path: Pick<Percorso, "intervention" | "closed" | "phase" | "phaseDone">,
) {
  const { intervention } = path;
  return {
    // «Passa alla Fase N+1» nel Prossimo passo, quando la fase corrente è completa.
    advance: access.canManageInterventions && path.phaseDone,
    // «Non serve in questo intervento» e «Ripristina», su un intervento aperto.
    skip: access.canManage && Boolean(intervention) && !path.closed,
    // Nuovo intervento, Modifica, Chiudi e Riapri.
    edit: access.canManageInterventions,
    // Torna alla fase precedente.
    back: access.isAdmin && intervention?.status === "aperto" && path.phase > 0,
    // Elimina l'intervento: mai I01.
    delete: access.canManage && Boolean(intervention) && intervention?.code !== FIRST_INTERVENTION,
  };
}

// A chi tocca un passo: la revisione di un documento di prodotto («Nessuna modifica» o nuova
// approvazione) a chi lo approva, gli altri passi a chi ci lavora (regola in turn.ts).
export function stepTurn(input: Pick<PathInput, "members" | "permissions">, step: Pick<NextStep, "code" | "review">, userId?: string): StepTurn {
  const roles = (step.review ? approverRoles : workerRoles)(input.permissions, step.code);
  return turnOf(input.members, roles, userId);
}

// Interventi aperti dopo I01 in cui il documento di prodotto va ancora rivisto o confermato: la
// stessa regola del Percorso, intervento per intervento (natura, tipi saltati, documento pronto).
export function productReviewDue(input: PathInput, path: string) {
  return input.interventions
    .filter((i) => i.status === "aperto" && i.code !== FIRST_INTERVENTION)
    .filter((i) =>
      derivePath(input, { intervention: i.code }).mapTypes.some((t) => t.pendingReview && t.docs.some((d) => d.path === path)),
    )
    .map((i) => ({ code: i.code, name: i.name }));
}

// Prossimo passo (consigliato): il primo aperto dalla fase attuale in poi (se non ce ne sono, il
// primo arretrato). Gli aperti delle fasi precedenti contano come arretrati: restano da fare.
// In parallelo: passi delle fasi successive con i prerequisiti già pronti (es. il Backlog).
// Se al passo consigliato mancano dei prerequisiti, il prossimo passo è il primo aperto che lo
// sblocca (risalendo la catena) e goal è il passo consigliato a cui porta.
export function nextStep(open: NextStep[], currentPhase: number) {
  const target = open.find((s) => s.phase >= currentPhase) ?? open[0] ?? null;
  let next = target;
  const seen = new Set<NextStep>();
  while (next && next.missing.length > 0 && !seen.has(next)) {
    seen.add(next);
    const { missing, feature } = next;
    const before = open.find(
      (s) => missing.some((m) => m.code === s.code) && (!s.perFeature || feature === null || s.feature === feature),
    );
    if (!before) break;
    next = before;
  }
  const behind = open.filter((s) => s.phase < currentPhase && s !== next && s !== target);
  return { next, goal: next === target ? null : target, behind, parallel: parallelSteps(open, target) };
}

// Tipi richiesti non ancora pronti. Un tipo per-feature richiesto si valuta sulla stessa Feature.
// Un tipo facoltativo per la natura dell'intervento che manca non è un prerequisito (in un'evolutiva
// l'Analisi Tecnica non aspetta un'Architettura che non si fa). Un documento di prodotto da rivedere
// nell'intervento conta come pronto: la revisione è un passo a sé (decisione del 2026-11-29).
export function missingRequires(types: RuleType[], requires: string[], feature: string | null): MissingType[] {
  return requires
    .map((code) => types.find((t) => t.code === code))
    .filter((t): t is RuleType => {
      if (!t || (t.optional && t.docs.length === 0)) return false;
      const docs = t.perFeature && feature !== null ? t.docs.filter((d) => (d.feature ?? "") === feature) : t.docs;
      return docs.length === 0 || docs.some((d) => !isDone(d));
    })
    .map((t) => ({ code: t.code, name: t.name, phase: t.phase }));
}

// Passi di fasi successive al prossimo passo che hanno già tutti i prerequisiti pronti. Le revisioni
// dei documenti di prodotto non si «anticipano»: restano nel percorso come passi a sé.
export function parallelSteps(open: NextStep[], next: NextStep | null) {
  if (!next) return [];
  return open.filter((s) => s !== next && !s.review && s.phase > next.phase && s.missing.length === 0);
}

type ProgressType = { phase: number; perFeature: boolean; optional?: boolean; pendingReview?: boolean; docs: { state: string | null; feature: string | null }[] };

// Documenti attesi (un tipo, o un tipo per ogni Feature) e quelli pronti (tutti Completo/Approvato).
// Un tipo facoltativo senza documenti non è atteso; un documento di prodotto da rivedere
// nell'intervento non è pronto. La mappa la usa anche per la riga di una Feature.
export function phaseProgress(types: ProgressType[], features: string[], phase: number) {
  let expected = 0;
  let ready = 0;
  let started = false;
  for (const t of types.filter((t) => t.phase === phase && !(t.optional && t.docs.length === 0))) {
    // Senza Feature un tipo per-feature vale come un documento atteso (la prima Feature), come
    // il passo aperto.
    const slots =
      t.perFeature && features.length > 0 ? features.map((f) => t.docs.filter((d) => (d.feature ?? "") === f)) : [t.docs];
    for (const docs of slots) {
      expected++;
      if (docs.length > 0) started = true;
      if (docs.length > 0 && docs.every(isDone) && !t.pendingReview) ready++;
    }
  }
  return { expected, ready, started };
}

// Fase completa: nessun documento atteso ancora da fare (una fase con soli tipi facoltativi non
// creati è completa). È la stessa regola dei passi aperti.
export function phaseComplete(types: ProgressType[], features: string[], phase: number) {
  const { expected, ready } = phaseProgress(types, features, phase);
  return ready === expected;
}
