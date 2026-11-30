import { Suspense } from "react";
import { PageHelp } from "@/components/page-help";
import { listFrictions } from "@/lib/frictions";
import { createClient } from "@/lib/supabase/server";
import { FrictionDialog, FrictionTable } from "../../frictions";
import { FrictionFilter, frictionStatus } from "../../friction-filter";
import { loadProject } from "../../project-data";
import { ContentSkeleton } from "@/components/skeletons";

// Scheda Frizioni: registro delle frizioni del framework nel progetto. Le segnala ogni membro, le
// rivede il PM (o l'admin) a fine fase.
export default function FrizioniPage({ params, searchParams }: PageProps<"/progetti/[id]/frizioni">) {
  return (
    <Suspense fallback={<ContentSkeleton />}>
      <Frizioni params={params} searchParams={searchParams as Promise<{ stato?: string }>} />
    </Suspense>
  );
}

async function Frizioni({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ stato?: string }> }) {
  const [{ id }, { stato }] = await Promise.all([params, searchParams]);
  const { canManage } = await loadProject(id);
  const status = frictionStatus(stato);
  const rows = await listFrictions(await createClient(), { projectId: id, status: status ?? undefined });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground">
            Dove il metodo non ha retto. Il PM le rivede a fine fase; servono a migliorare il framework.
          </p>
          <PageHelp page="frizioni" />
        </div>
        <FrictionDialog projectId={id} />
      </div>
      <FrictionFilter base={`/progetti/${id}/frizioni`} current={status} />
      <FrictionTable rows={rows} canReview={canManage} />
    </div>
  );
}
