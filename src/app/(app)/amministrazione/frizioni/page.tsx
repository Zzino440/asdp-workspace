import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ContentSkeleton } from "@/components/skeletons";
import { PageHelp } from "@/components/page-help";
import { listFrictions } from "@/lib/frictions";
import { createClient } from "@/lib/supabase/server";
import { FrictionFilter, frictionStatus } from "../../progetti/[id]/friction-filter";
import { FrictionTable } from "../../progetti/[id]/frictions";

export const metadata = { title: "Frizioni" };

// Frizioni di tutti i progetti (solo admin): la base per migliorare il framework.
export default function FrizioniPage({ searchParams }: PageProps<"/amministrazione/frizioni">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold">Frizioni</h1>
          <PageHelp page="frizioni" />
        </div>
        <p className="text-sm text-muted-foreground">Le frizioni del framework segnalate in tutti i progetti.</p>
      </div>
      <Suspense fallback={<ContentSkeleton />}>
        <Content searchParams={searchParams as Promise<{ stato?: string }>} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: Promise<{ stato?: string }> }) {
  const supabase = await createClient();
  const [{ data: isAdmin }, { stato }] = await Promise.all([supabase.rpc("is_admin"), searchParams]);
  if (!isAdmin) notFound();

  const status = frictionStatus(stato);
  const rows = await listFrictions(supabase, { status: status ?? undefined });
  return (
    <div className="flex flex-col gap-4">
      <FrictionFilter base="/amministrazione/frizioni" current={status} />
      <FrictionTable rows={rows} canReview showProject />
    </div>
  );
}
