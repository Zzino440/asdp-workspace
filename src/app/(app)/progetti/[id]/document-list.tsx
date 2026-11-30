import { cache } from "react";
import type { Intervention } from "@/lib/interventions";
import { meetingsIn } from "@/lib/meeting-file";
import { derivePath } from "@/lib/percorso";
import { loadPathInput } from "@/lib/project-steps";
import { createClient } from "@/lib/supabase/server";
import { loadProject } from "./project-data";
import { ProjectMap } from "./project-map";

// Dati del Percorso del progetto (cache: una sola lettura per richiesta, per tutti gli interventi).
const loadPath = cache(async (projectId: string) => {
  const supabase = await createClient();
  const [input, { data: claims }] = await Promise.all([loadPathInput(supabase, projectId), supabase.auth.getClaims()]);
  return { input, userId: claims?.claims.sub };
});

// Percorso di un intervento per la mappa, la riga dell'intervento e la colonna del Percorso.
export async function loadProjectSteps(projectId: string, intervention?: string) {
  const { input, userId } = await loadPath(projectId);
  return derivePath(input, { intervention, userId });
}

// Mappa del percorso ASDP dell'intervento scelto.
export async function DocumentList({
  projectId,
  project,
  intervention,
  isAdmin,
  canManage,
}: {
  projectId: string;
  project: { code: string; teams: boolean; many: boolean };
  intervention: Intervention | null;
  isAdmin: boolean;
  canManage: boolean;
}) {
  const [{ mapTypes, otherFiles, supportFiles, features, next, goal, behind, parallel, turn, closed, phaseDone }, { project: data, canManage: adminOrPm }] =
    await Promise.all([loadProjectSteps(projectId, intervention?.code), loadProject(projectId)]);
  const currentPhase = intervention?.current_phase ?? 0;
  // "Passa alla Fase N+1" nel Prossimo passo quando la fase corrente è completa (admin, PM o TL).
  const advance = canManage && phaseDone;

  return (
    <ProjectMap
      isAdmin={isAdmin}
      advance={advance}
      project={{
        code: project.code,
        nature: intervention?.nature ?? "",
        teams: project.teams,
        meetings: meetingsIn(supportFiles.map((d) => d.path), data.docs_root),
        many: project.many,
        intervention: intervention ? { id: intervention.id, code: intervention.code, name: intervention.name } : null,
        // «Non serve in questo intervento»: admin o PM, su un intervento aperto (RLS intervention_skipped_types).
        canSkip: adminOrPm && Boolean(intervention) && !closed,
      }}
      currentPhase={currentPhase}
      types={mapTypes}
      features={features}
      otherFiles={otherFiles}
      next={next}
      goal={goal}
      parallel={parallel}
      turn={turn}
      behind={behind.length}
    />
  );
}
