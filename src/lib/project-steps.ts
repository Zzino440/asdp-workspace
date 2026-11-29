import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listActivity, listDocuments } from "@/lib/documents";
import { SUPPORT_TYPE } from "@/lib/document-type";
import { featureOf } from "@/lib/features";
import {
  defaultIntervention,
  type DocumentScope,
  type Intervention,
  INTERVENTION_COLUMNS,
  type ProductEvent,
  productReviewed,
} from "@/lib/interventions";
import { isDone } from "@/lib/phase-progress";
import type { Question } from "@/lib/questions";

// Percorso di un intervento del progetto: catalogo dei tipi con skill (document_types) incrociato
// con l'indice dei documenti e passi aperti. Lo usano la mappa del Percorso, la Dashboard e i tool
// MCP, così danno lo stesso risultato. I documenti d'intervento sono quelli dell'intervento scelto;
// quelli di prodotto (T2.2, T2.4) sono uno per progetto e dopo I01 vanno rivisti o confermati.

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
  changesRequested: { by: string; reason: string } | null;
};
export type MapType = {
  code: string;
  name: string;
  phase: number;
  skill: string;
  perFeature: boolean;
  // Facoltativo per la natura dell'intervento (document_types.optional_for): finché manca non è un passo aperto.
  optional: boolean;
  scope: DocumentScope;
  // Documento di prodotto pronto ma non ancora rivisto o confermato in questo intervento.
  pendingReview: boolean;
  docs: MapDoc[];
};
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
};

const text = (value: unknown) => (value === null || value === undefined ? "" : String(value).trim());
const isoDate = (value: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(text(value)) ? text(value) : null);

export async function projectSteps(supabase: SupabaseClient, projectId: string, interventionCode?: string) {
  const [allDocuments, { data: types }, activity, { data: project }, { data: interventionRows }] = await Promise.all([
    listDocuments(supabase, projectId),
    supabase
      .from("document_types")
      .select("code, name, phase, skill_name, per_feature, sort_order, optional_for, scope")
      .not("skill_name", "is", null)
      .order("sort_order"),
    listActivity(supabase, projectId, 200),
    supabase.from("projects").select("nature").eq("id", projectId).maybeSingle(),
    supabase.from("interventions").select(INTERVENTION_COLUMNS).eq("project_id", projectId).order("code"),
  ]);
  const interventions = (interventionRows ?? []) as Intervention[];
  const intervention =
    (interventionCode && interventions.find((i) => i.code === interventionCode)) || defaultIntervention(interventions);
  const scopes = new Map((types ?? []).map((t) => [t.code as string, t.scope as DocumentScope]));
  // Documenti (e file senza tipo) dell'intervento scelto più quelli di prodotto e di supporto;
  // senza interventi (prima della migrazione) tutti, come prima.
  const documents = intervention
    ? allDocuments.filter((d) => !d.intervention || d.intervention === intervention.code)
    : allDocuments;
  const productPaths = allDocuments.filter((d) => scopes.get(d.document_type ?? "") === "prodotto").map((d) => d.path);
  const { data: productEvents } =
    intervention && productPaths.length > 0
      ? await supabase
          .from("document_events")
          .select("path, kind, intervention, created_at")
          .eq("project_id", projectId)
          .in("kind", ["complete", "approve", "confirm"])
          .in("path", productPaths)
      : { data: [] };

  // Ultimo passo del flusso di approvazione per documento: se è "Richiede modifiche" e il
  // documento è ancora In corso, il motivo del revisore resta in vista.
  const lastReview = new Map<string, (typeof activity)[number]>();
  for (const e of activity) {
    if (!lastReview.has(e.path) && /^(Richiede modifiche a|Segna come completo|Approva|Revoca)/.test(e.title))
      lastReview.set(e.path, e);
  }

  const toDoc = (d: (typeof documents)[number]): MapDoc => {
    const front = d.front_matter as Record<string, unknown>;
    const state = front.stato ? String(front.stato) : null;
    const review = lastReview.get(d.path);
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
      questions: (d.questions ?? []) as Question[],
      changesRequested:
        state === "In corso" && review?.title.startsWith("Richiede modifiche")
          ? { by: review.author_name, reason: review.detail ?? "" }
          : null,
    };
  };

  const nature = intervention?.nature ?? project?.nature ?? "";
  const mapTypes: MapType[] = (types ?? []).map((t) => {
    const docs = documents.filter((d) => d.document_type === t.code).map(toDoc);
    const optional = ((t.optional_for ?? []) as string[]).includes(nature);
    const scope = (t.scope ?? "intervento") as DocumentScope;
    // Un documento di prodotto facoltativo per l'intervento (T2.2 in un'evolutiva) non va rivisto.
    const pendingReview =
      scope === "prodotto" &&
      !optional &&
      intervention !== null &&
      docs.length > 0 &&
      docs.every(isDone) &&
      docs.some((d) => !productReviewed(d.path, intervention, (productEvents ?? []) as ProductEvent[]));
    return {
      code: t.code,
      name: t.name,
      phase: t.phase as number,
      skill: t.skill_name as string,
      perFeature: t.per_feature,
      optional,
      scope,
      pendingReview,
      docs,
    };
  });
  const catalog = new Set(mapTypes.map((t) => t.code));
  // I file di supporto hanno il loro navigatore nella scheda File: nel Percorso restano fuori.
  const supportFiles = documents.filter((d) => d.document_type === SUPPORT_TYPE).map(toDoc);
  const otherFiles = documents
    .filter((d) => (!d.document_type || !catalog.has(d.document_type)) && d.document_type !== SUPPORT_TYPE)
    .map(toDoc);
  const features = [
    ...new Set(mapTypes.filter((t) => t.perFeature).flatMap((t) => t.docs.map((d) => d.feature ?? ""))),
  ].sort();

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
      if (docs.length === 0 || docs.some((d) => !isDone(d)))
        open.push({ ...step, doc: docs.find((d) => !isDone(d)) ?? null, review: false });
      else if (type.pendingReview) open.push({ ...step, doc: docs[0], review: true });
    }
  }
  return { mapTypes, otherFiles, supportFiles, features, open, activity, intervention, interventions };
}

// Prossimo passo: il primo aperto dalla fase attuale in poi (se non ce ne sono, il primo arretrato).
// Gli aperti delle fasi precedenti contano come arretrati.
export function nextStep(open: NextStep[], currentPhase: number) {
  const next = open.find((s) => s.phase >= currentPhase) ?? open[0] ?? null;
  const behind = open.filter((s) => s.phase < currentPhase && s !== next);
  return { next, behind };
}
