import { cache } from "react";
import { cookies } from "next/headers";
import { interventionCookie, pickIntervention } from "@/lib/interventions";
import { meetingsIn } from "@/lib/meeting-file";
import { buildPlanModel, schedulePlans } from "@/lib/critical-path";
import { derivePath, type Percorso, type percorsoActions } from "@/lib/percorso";
import { loadPlanInput } from "@/lib/project-steps";
import { createClient } from "@/lib/supabase/server";
import { ProjectMap } from "./project-map";

// Percorso della scheda (cache: una sola lettura per richiesta, per tutti gli interventi). È l'unico
// posto che sceglie l'intervento: quello dell'URL, poi l'ultimo guardato (cookie), poi il default.
// Intervento e fase della scheda sono quelli del risultato (intervention, phase).
export const loadPercorso = cache(async (projectId: string, fromUrl?: string) => {
  const supabase = await createClient();
  const [plan, { data: claims }, jar] = await Promise.all([loadPlanInput(supabase, projectId), supabase.auth.getClaims(), cookies()]);
  const picked = pickIntervention(plan.path.interventions, fromUrl, jar.get(interventionCookie(projectId))?.value);
  const scheduled = schedulePlans(buildPlanModel(plan)).find((p) => p.intervention.code === picked?.code);
  return {
    ...derivePath(plan.path, { intervention: picked?.code, userId: claims?.claims.sub }),
    // Passi documentali sulla catena critica dell'intervento (scheda Percorso critico).
    critical: scheduled?.steps.filter((s) => s.critical && !s.work).map((s) => s.id) ?? [],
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
  steps: Percorso & { critical: string[] };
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
