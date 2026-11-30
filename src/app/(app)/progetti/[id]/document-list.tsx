import { cache } from "react";
import type { Intervention } from "@/lib/interventions";
import { meetingsIn } from "@/lib/meeting-file";
import { phaseComplete } from "@/lib/phase-progress";
import { nextStep, projectSteps } from "@/lib/project-steps";
import { createClient } from "@/lib/supabase/server";
import { approverRoles, type StepTurn, turnOf, workerRoles } from "@/lib/turn";
import { loadProject } from "./project-data";
import { ProjectMap } from "./project-map";

// Percorso di un intervento per la mappa e per la riga dell'intervento (cache: una sola lettura
// per richiesta e intervento).
export const loadProjectSteps = cache(async (projectId: string, intervention?: string) =>
  projectSteps(await createClient(), projectId, intervention),
);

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
  const [{ mapTypes, otherFiles, supportFiles, features, open }, { project: data, canManage: adminOrPm }] = await Promise.all([
    loadProjectSteps(projectId, intervention?.code),
    loadProject(projectId),
  ]);
  const currentPhase = intervention?.current_phase ?? 0;
  // Un intervento chiuso non ha prossimo passo, arretrati né passi da anticipare: la mappa resta in consultazione.
  const closed = intervention?.status === "chiuso";
  const { next, goal, behind, parallel } = closed
    ? { next: null, goal: null, behind: [], parallel: [] }
    : nextStep(open, currentPhase);
  // "Passa alla Fase N+1" nel Prossimo passo quando la fase corrente è completa (admin, PM o TL).
  const advance = canManage && Boolean(intervention) && !closed && currentPhase < 4 && phaseComplete(mapTypes, features, currentPhase);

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
      turn={next ? await stepTurn(projectId, next.code, next.review) : null}
      behind={behind.length}
    />
  );
}

// A chi tocca il prossimo passo (regola in src/lib/turn.ts).
// La revisione di un documento di prodotto («Nessuna modifica» o nuova approvazione) tocca a chi
// lo approva; gli altri passi a chi ci lavora.
async function stepTurn(projectId: string, documentType: string, review: boolean): Promise<StepTurn> {
  const supabase = await createClient();
  const [{ members }, { data: claims }, { data: permissions }] = await Promise.all([
    loadProject(projectId),
    supabase.auth.getClaims(),
    supabase.from("role_permissions").select("role, document_type, level").eq("document_type", documentType),
  ]);
  const roles = review ? approverRoles(permissions ?? [], documentType) : workerRoles(permissions ?? [], documentType);
  return turnOf(members, roles, claims?.claims.sub);
}
