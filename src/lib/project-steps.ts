import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listActivity, listDocuments } from "@/lib/documents";
import { SUPPORT_TYPE } from "@/lib/document-type";
import { attachmentParent } from "@/lib/attachments";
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
import { missingRequires, parallelSteps, type MissingType } from "@/lib/step-requires";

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
  // Prerequisiti non ancora pronti.
  missing: MissingType[];
};

const text = (value: unknown) => (value === null || value === undefined ? "" : String(value).trim());
const isoDate = (value: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(text(value)) ? text(value) : null);

export async function projectSteps(supabase: SupabaseClient, projectId: string, interventionCode?: string) {
  const [allDocuments, { data: types }, activity, { data: project }, { data: interventionRows }] = await Promise.all([
    listDocuments(supabase, projectId),
    supabase
      .from("document_types")
      .select("code, name, phase, skill_name, per_feature, requires, sort_order, optional_for, scope, skippable")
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
  const [{ data: productEvents }, { data: skippedRows }] = await Promise.all([
    intervention && productPaths.length > 0
      ? supabase
          .from("document_events")
          .select("path, kind, intervention, created_at")
          .eq("project_id", projectId)
          .in("kind", ["approve", "confirm"])
          .in("path", productPaths)
      : { data: [] },
    intervention
      ? supabase
          .from("intervention_skipped_types")
          .select("type_code, skipped_at, profiles(full_name)")
          .eq("intervention_id", intervention.id)
      : { data: [] },
  ]);
  const skippedTypes = new Map(
    (skippedRows ?? []).map((s) => {
      const profile = s.profiles as { full_name: string } | { full_name: string }[] | null;
      const by = (Array.isArray(profile) ? profile[0] : profile)?.full_name ?? "";
      return [s.type_code as string, { by, at: s.skipped_at as string }];
    }),
  );

  // Ultimo passo del flusso di approvazione per documento: se è "Richiede modifiche" e il
  // documento è ancora In corso, il motivo del revisore resta in vista.
  const lastReview = new Map<string, (typeof activity)[number]>();
  for (const e of activity) {
    if (!lastReview.has(e.path) && ["complete", "approve", "request_changes", "revoke"].includes(e.kind ?? ""))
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
        state === "In corso" && review?.kind === "request_changes"
          ? { by: review.author_name, reason: review.detail ?? "" }
          : null,
      attachments: [],
    };
  };

  // Il passo conta solo i Markdown (con frontespizio e stato). Un file con lo stesso nome di un
  // Markdown (es. il CSV del backlog) è un file collegato a quel documento; gli altri file non Markdown
  // restano tra gli altri file: senza stato terrebbero il passo sempre aperto.
  const paths = documents.map((d) => d.path);
  const parents = new Map(documents.map((d) => [d.path, attachmentParent(d.path, paths)]));
  const withAttachments = (d: (typeof documents)[number]): MapDoc => ({
    ...toDoc(d),
    attachments: documents.filter((a) => parents.get(a.path) === d.path).map(toDoc),
  });
  const nature = intervention?.nature ?? project?.nature ?? "";
  const mapTypes: MapType[] = (types ?? []).map((t) => {
    const docs = documents.filter((d) => d.document_type === t.code && d.path.endsWith(".md")).map(withAttachments);
    const skipped = skippedTypes.get(t.code) ?? null;
    const optional = ((t.optional_for ?? []) as string[]).includes(nature) || skipped !== null;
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
      skippable: t.skippable as boolean,
      skipped,
      scope,
      pendingReview,
      requires: t.requires ?? [],
      docs,
    };
  });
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
      const missing = missingRequires(mapTypes, type.requires, feature);
      if (docs.length === 0 || docs.some((d) => !isDone(d)))
        open.push({ ...step, doc: docs.find((d) => !isDone(d)) ?? null, review: false, missing });
      else if (type.pendingReview) open.push({ ...step, doc: docs[0], review: true, missing });
    }
  }
  return { mapTypes, otherFiles, supportFiles, features, open, activity, intervention, interventions };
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
