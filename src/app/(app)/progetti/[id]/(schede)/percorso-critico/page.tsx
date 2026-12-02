import { Suspense } from "react";
import { cookies } from "next/headers";
import { ContentSkeleton } from "@/components/skeletons";
import { PageHelp } from "@/components/page-help";
import { buildPlanModel } from "@/lib/critical-path";
import { interventionCookie, pickIntervention } from "@/lib/interventions";
import { loadPlanInput } from "@/lib/project-steps";
import { createClient } from "@/lib/supabase/server";
import { CriticalPath } from "../../critical-path";
import { loadProject } from "../../project-data";
import { RememberIntervention } from "../../remember-intervention";

// Scheda Percorso critico: per ogni intervento la catena di passi (documenti, poi sviluppo di ogni
// Feature) che decide la data di fine. Le date si calcolano qui a ogni lettura
// (src/lib/critical-path.ts); si salvano solo le durate e le date dello sviluppo.
export default function PercorsoCriticoPage({ params, searchParams }: PageProps<"/progetti/[id]/percorso-critico">) {
  return (
    <Suspense fallback={<ContentSkeleton card />}>
      <PercorsoCritico params={params} searchParams={searchParams as Promise<{ intervento?: string }>} />
    </Suspense>
  );
}

async function PercorsoCritico({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ intervento?: string }> }) {
  const [{ id }, { intervento }, jar] = await Promise.all([params, searchParams, cookies()]);
  const supabase = await createClient();
  const [{ canManage, canManageInterventions }, input] = await Promise.all([loadProject(id), loadPlanInput(supabase, id)]);
  const picked = pickIntervention(input.path.interventions, intervento, jar.get(interventionCookie(id))?.value);
  if (!picked) return <p className="text-sm text-muted-foreground">Il progetto non ha interventi.</p>;

  return (
    <div className="flex flex-col gap-4">
      <RememberIntervention projectId={id} code={picked.code} syncUrl />
      <div className="flex items-center gap-2">
        <p className="max-w-3xl text-sm text-muted-foreground">
          La catena di passi che decide quando finisce un intervento: i documenti e, per ogni Feature, lo sviluppo.
          I passi fatti hanno le date reali; ai passi da fare si dà una durata in giorni lavorativi, trascinando la
          fine della barra o dal pannello.
        </p>
        <PageHelp page="percorso-critico" />
      </div>
      <CriticalPath
        projectId={id}
        model={buildPlanModel(input)}
        selected={picked.code}
        canEdit={canManageInterventions}
        canSkip={canManage}
      />
    </div>
  );
}
