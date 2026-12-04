import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ContentSkeleton } from "@/components/skeletons";
import { PageHelp } from "@/components/page-help";
import { buildPlanModel } from "@/lib/critical-path";
import { interventionCookie, pickIntervention } from "@/lib/interventions";
import { criticalPathEnabled, loadPlanInput } from "@/lib/project-steps";
import { createClient } from "@/lib/supabase/server";
import { TRACKER_LABELS } from "@/lib/tracker";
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
  if (!(await criticalPathEnabled(supabase))) notFound();
  const [{ canManage, canManageInterventions }, input] = await Promise.all([loadProject(id), loadPlanInput(supabase, id)]);
  const picked = pickIntervention(input.path.interventions, intervento, jar.get(interventionCookie(id))?.value);
  if (!picked) return <p className="text-sm text-muted-foreground">Il progetto non ha interventi.</p>;

  // Strumento di PM del progetto: lo sviluppo delle Feature che lì hanno storie viene da quello.
  const { tracker } = input;
  const tool = tracker.status === "none" ? null : TRACKER_LABELS[tracker.status === "ok" ? tracker.data.kind : tracker.kind];
  const notice =
    tracker.status === "not_connected"
      ? `Non hai collegato ${tool}: lo sviluppo delle Feature usa le date segnate a mano. Collegalo dall'intestazione del progetto.`
      : tracker.status === "error"
        ? `${tool} non risponde o non ti dà accesso al progetto: lo sviluppo delle Feature usa le date segnate a mano.`
        : null;

  return (
    <>
      <RememberIntervention projectId={id} code={picked.code} syncUrl />
      <CriticalPath
        projectId={id}
        model={buildPlanModel(input)}
        selected={picked.code}
        canEdit={canManageInterventions}
        canSkip={canManage}
        tracker={tool ? { tool, url: tracker.status === "ok" ? tracker.data.url : null, notice } : null}
        help={<PageHelp page="percorso-critico" />}
      />
    </>
  );
}
