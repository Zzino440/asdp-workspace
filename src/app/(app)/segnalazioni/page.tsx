import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageHelp } from "@/components/page-help";
import { ReportBugDialog } from "@/components/report-bug-dialog";
import { ContentSkeleton } from "@/components/skeletons";
import { listBugReports } from "@/lib/bug-reports";
import { createClient } from "@/lib/supabase/server";
import { BugReportTable, MarkBugReportsSeen } from "./bug-reports";

export const metadata = { title: "Segnalazioni" };

// Problemi dell'app segnalati dall'utente, con lo stato e la risposta di chi amministra. Da una
// pagina qualsiasi si segnala dal menu utente, che allega quella pagina.
export default function SegnalazioniPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold">Segnalazioni</h1>
          <PageHelp page="segnalazioni" />
        </div>
        <p className="text-sm text-muted-foreground">
          I problemi dell&apos;app che hai segnalato, con lo stato e la risposta di chi la amministra.
        </p>
      </div>
      <Suspense fallback={<ContentSkeleton />}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const rows = await listBugReports(supabase, { authorId: userId });
  return (
    <div className="flex flex-col gap-4">
      <div>
        <ReportBugDialog page="/segnalazioni" />
      </div>
      <BugReportTable rows={rows} />
      <MarkBugReportsSeen />
    </div>
  );
}
