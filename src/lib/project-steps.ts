import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PlanInput } from "@/lib/critical-path";
import { listChangeRequests, listDocuments } from "@/lib/documents";
import { loadTracker } from "@/lib/documents/tracker";
import { type Intervention, INTERVENTION_COLUMNS } from "@/lib/interventions";
import type { AsdpRole } from "@/lib/labels";
import type { PathInput, PathTypeRow } from "@/lib/percorso";
import { romeDay } from "@/lib/time";
import { mergeTrackerWork, type TrackerResult } from "@/lib/tracker";

// Dati del Percorso di un progetto, per tutti i suoi interventi in una lettura sola, con il client
// dell'utente (RLS). Le regole stanno in src/lib/percorso.ts: derivePath(input, { intervention }).
export async function loadPathInput(supabase: SupabaseClient, projectId: string): Promise<PathInput> {
  const [documents, { data: types }, reviews, { data: project }, { data: interventionRows }, { data: members }, { data: permissions }] =
    await Promise.all([
      listDocuments(supabase, projectId),
      supabase
        .from("document_types")
        .select("code, name, phase, skill_name, per_feature, requires, optional_for, scope, skippable")
        .not("skill_name", "is", null)
        .order("sort_order"),
      listChangeRequests(supabase, projectId),
      supabase.from("projects").select("nature, current_phase").eq("id", projectId).maybeSingle(),
      supabase.from("interventions").select(INTERVENTION_COLUMNS).eq("project_id", projectId).order("code"),
      supabase.from("project_members").select("user_id, roles, profiles(full_name, email)").eq("project_id", projectId),
      supabase.from("role_permissions").select("role, document_type, level").in("level", ["edit", "approve"]),
    ]);
  const interventions = (interventionRows ?? []) as Intervention[];
  const productTypes = new Set((types ?? []).filter((t) => t.scope === "prodotto").map((t) => t.code as string));
  const productPaths = documents.filter((d) => productTypes.has(d.document_type ?? "")).map((d) => d.path);
  const [{ data: productEvents }, { data: skippedRows }] = await Promise.all([
    productPaths.length > 0
      ? supabase
          .from("document_events")
          .select("path, kind, intervention, created_at")
          .eq("project_id", projectId)
          .in("kind", ["approve", "confirm"])
          .in("path", productPaths)
      : { data: [] },
    interventions.length > 0
      ? supabase
          .from("intervention_skipped_types")
          .select("intervention_id, type_code, skipped_at, profiles(full_name)")
          .in(
            "intervention_id",
            interventions.map((i) => i.id),
          )
      : { data: [] },
  ]);
  return {
    projectId,
    nature: project?.nature ?? "",
    phase: project?.current_phase ?? 0,
    types: (types ?? []) as PathTypeRow[],
    documents,
    reviews,
    productEvents: productEvents ?? [],
    skipped: (skippedRows ?? []).map((s) => ({
      intervention_id: s.intervention_id as string,
      type_code: s.type_code as string,
      by: nameOf(s.profiles)?.full_name ?? "",
      at: s.skipped_at as string,
    })),
    interventions,
    members: (members ?? []).map((m) => {
      const profile = nameOf(m.profiles);
      return { user_id: m.user_id as string, roles: m.roles as AsdpRole[], name: profile?.full_name || profile?.email || "" };
    }),
    permissions: permissions ?? [],
  };
}

// Interruttore del Percorso critico (app_settings, Amministrazione → Impostazioni): spento, niente
// scheda, etichette «Critico» né piano in get_project.
export async function criticalPathEnabled(supabase: SupabaseClient) {
  const { data } = await supabase.from("app_settings").select("critical_path_enabled").maybeSingle();
  return data?.critical_path_enabled !== false;
}

// Dati del Percorso critico: il Percorso più le durate salvate, lo sviluppo delle Feature e le date
// reali dei documenti. Se il progetto ha uno strumento di PM (tracker), lo sviluppo delle Feature che
// lì hanno storie viene da quello e non dalle date a mano; l'esito della lettura torna con l'input.
// Le regole stanno in src/lib/critical-path.ts (buildPlanModel, schedulePlans).
export async function loadPlanInput(supabase: SupabaseClient, projectId: string): Promise<PlanInput & { tracker: TrackerResult }> {
  const [path, tracker] = await Promise.all([loadPathInput(supabase, projectId), loadTracker(supabase, projectId)]);
  const ids = path.interventions.map((i) => i.id);
  const [{ data: defaults }, { data: plans }, { data: work }, { data: dates }] = await Promise.all([
    supabase.from("document_types").select("code, default_days"),
    ids.length > 0
      ? supabase.from("intervention_step_plans").select("intervention_id, type_code, feature, days").in("intervention_id", ids)
      : { data: [] },
    ids.length > 0
      ? supabase.from("intervention_feature_work").select("intervention_id, feature, days, started_on, done_on").in("intervention_id", ids)
      : { data: [] },
    supabase.from("document_step_dates").select("path, started_at, done_at, last_at").eq("project_id", projectId),
  ]);
  return {
    path,
    defaults: Object.fromEntries((defaults ?? []).map((t) => [t.code as string, t.default_days as number])),
    plans: (plans ?? []) as PlanInput["plans"],
    work: mergeTrackerWork((work ?? []) as PlanInput["work"], tracker.status === "ok" ? tracker.data.features : [], path.interventions),
    dates: (dates ?? []) as PlanInput["dates"],
    today: romeDay(),
    tracker,
  };
}

// Relazione molti-a-uno: PostgREST restituisce un oggetto, i tipi non generati un array.
const nameOf = (profile: unknown) => {
  const value = profile as { full_name: string; email?: string } | { full_name: string; email?: string }[] | null;
  return Array.isArray(value) ? value[0] : value;
};
