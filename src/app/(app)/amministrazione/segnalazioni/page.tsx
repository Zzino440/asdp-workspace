import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ContentSkeleton } from "@/components/skeletons";
import { PageHelp } from "@/components/page-help";
import { listBugReports } from "@/lib/bug-reports";
import { createClient } from "@/lib/supabase/server";
import { BugFilter, bugStatus } from "../../segnalazioni/bug-filter";
import { BugReportTable } from "../../segnalazioni/bug-reports";

export const metadata = { title: "Segnalazioni" };

// Segnalazioni di tutti gli utenti (solo admin): problemi dell'app da gestire.
export default function SegnalazioniAdminPage({ searchParams }: PageProps<"/amministrazione/segnalazioni">) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold">Segnalazioni</h1>
          <PageHelp page="segnalazioni-admin" />
        </div>
        <p className="text-sm text-muted-foreground">I problemi dell&apos;app segnalati da tutti gli utenti.</p>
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

  const status = bugStatus(stato);
  const rows = await listBugReports(supabase, { status: status ?? undefined });
  return (
    <div className="flex flex-col gap-4">
      <BugFilter base="/amministrazione/segnalazioni" current={status} />
      <BugReportTable rows={rows} canReview />
    </div>
  );
}
