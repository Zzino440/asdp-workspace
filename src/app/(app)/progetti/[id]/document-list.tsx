import { cache } from "react";
import { cookies } from "next/headers";
import { interventionCookie, pickIntervention } from "@/lib/interventions";
import { meetingsIn } from "@/lib/meeting-file";
import { buildPlanModel, schedulePlans } from "@/lib/critical-path";
import { derivePath, type Percorso, type percorsoActions } from "@/lib/percorso";
import { criticalPathEnabled, loadPathInput, loadPlanInput } from "@/lib/project-steps";
import { loadTracker } from "@/lib/documents/tracker";
import { createClient } from "@/lib/supabase/server";
import { TRACKER_LABELS } from "@/lib/tracker";
import { ProjectMap, type ProjectStories } from "./project-map";

// Percorso della scheda (cache: una sola lettura per richiesta, per tutti gli interventi). È l'unico
// posto che sceglie l'intervento: quello dell'URL, poi l'ultimo guardato (cookie), poi il default.
// Intervento e fase della scheda sono quelli del risultato (intervention, phase).
export const loadPercorso = cache(async (projectId: string, fromUrl?: string) => {
  const supabase = await createClient();
  const [criticalPath, { data: claims }, jar] = await Promise.all([criticalPathEnabled(supabase), supabase.auth.getClaims(), cookies()]);
  // Percorso critico spento (Amministrazione → Impostazioni): basta il Percorso, senza piano.
  const plan = criticalPath ? await loadPlanInput(supabase, projectId) : null;
  const path = plan?.path ?? (await loadPathInput(supabase, projectId));
  const picked = pickIntervention(path.interventions, fromUrl, jar.get(interventionCookie(projectId))?.value);
  const scheduled = plan ? schedulePlans(buildPlanModel(plan)).find((p) => p.intervention.code === picked?.code) : undefined;
  // Stato delle storie per Feature dallo strumento di PM del progetto (stessa lettura del piano).
  const tracker = plan?.tracker ?? (await loadTracker(supabase, projectId));
  return {
    ...derivePath(path, { intervention: picked?.code, userId: claims?.claims.sub }),
    criticalPath,
    // Passi documentali sulla catena critica dell'intervento (scheda Percorso critico).
    critical: scheduled?.steps.filter((s) => s.critical && !s.work).map((s) => s.id) ?? [],
    stories:
      tracker.status === "ok"
        ? {
            tool: TRACKER_LABELS[tracker.data.kind],
            features: Object.fromEntries(
              tracker.data.features
                .filter((f) => f.intervention === picked?.code)
                .map((f) => [f.feature, { todo: f.todo, doing: f.doing, done: f.done, url: f.url }]),
            ),
          }
        : null,
  };
});

// Mappa del percorso ASDP dell'intervento scelto.
export function DocumentList({
  project,
  steps,
  actions,
  isAdmin,
  initialPhase,
}: {
  initialPhase: number | null;
  project: { code: string; teams: boolean; many: boolean; docsRoot: string };
  steps: Percorso & { critical: string[]; criticalPath: boolean; stories: ProjectStories | null };
  actions: ReturnType<typeof percorsoActions>;
  isAdmin: boolean;
}) {
  const { intervention, phase, mapTypes, phases, behindPhase, otherFiles, supportFiles, next, goal, behind, parallel, turn } = steps;

  return (
    <ProjectMap
      initialPhase={initialPhase}
      isAdmin={isAdmin}
      advance={actions.advance}
      project={{
        code: project.code,
        nature: intervention?.nature ?? "",
        teams: project.teams,
        meetings: meetingsIn(
          supportFiles.map((d) => d.path),
          project.docsRoot,
        ),
        many: project.many,
        intervention: intervention ? { id: intervention.id, code: intervention.code, name: intervention.name } : null,
        canSkip: actions.skip,
        critical: steps.critical,
        stories: steps.stories,
      }}
      currentPhase={phase}
      types={mapTypes}
      phases={phases}
      behindPhase={behindPhase}
      otherFiles={otherFiles}
      next={next}
      goal={goal}
      parallel={parallel}
      turn={turn}
      behind={behind.length}
    />
  );
}
