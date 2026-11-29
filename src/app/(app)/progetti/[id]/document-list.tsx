import { cache } from "react";
import type { Intervention } from "@/lib/interventions";
import { nextStep, projectSteps } from "@/lib/project-steps";
import { createClient } from "@/lib/supabase/server";
import { type StepTurn, turnOf, workerRoles } from "@/lib/turn";
import { loadProject } from "./project-data";
import { ProjectMap } from "./project-map";

// Percorso di un intervento per la mappa e per la barra dell'intervento (cache: una sola lettura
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
}: {
  projectId: string;
  project: { code: string; teams: boolean };
  intervention: Intervention | null;
  isAdmin: boolean;
}) {
  const { mapTypes, otherFiles, features, open } = await loadProjectSteps(projectId, intervention?.code);
  const currentPhase = intervention?.current_phase ?? 0;
  const { next, behind } = nextStep(open, currentPhase);

  return (
    <ProjectMap
      isAdmin={isAdmin}
      project={{
        code: project.code,
        nature: intervention?.nature ?? "",
        teams: project.teams,
        intervention: intervention ? { id: intervention.id, code: intervention.code, name: intervention.name } : null,
      }}
      currentPhase={currentPhase}
      types={mapTypes}
      features={features}
      otherFiles={otherFiles}
      next={next}
      turn={next ? await stepTurn(projectId, next.code) : null}
      behind={behind.length}
    />
  );
}

// A chi tocca il prossimo passo (regola in src/lib/turn.ts).
async function stepTurn(projectId: string, documentType: string): Promise<StepTurn> {
  const supabase = await createClient();
  const [{ members }, { data: claims }, { data: permissions }] = await Promise.all([
    loadProject(projectId),
    supabase.auth.getClaims(),
    supabase.from("role_permissions").select("role, document_type, level").eq("document_type", documentType),
  ]);
  return turnOf(members, workerRoles(permissions ?? [], documentType), claims?.claims.sub);
}
