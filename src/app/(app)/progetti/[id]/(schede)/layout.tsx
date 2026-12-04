import { Suspense } from "react";
import { PageHelp } from "@/components/page-help";
import { Badge } from "@/components/ui/badge";
import { PROJECT_STATUS_LABELS } from "@/lib/labels";
import { microsoftEnabled } from "@/lib/microsoft";
import { criticalPathEnabled } from "@/lib/project-steps";
import { createClient } from "@/lib/supabase/server";
import { loadProject } from "../project-data";
import { ProjectMenu } from "../project-menu";
import { ProjectTabs } from "../project-tabs";
import { HeaderSkeleton } from "@/components/skeletons";
import { StickyHeader } from "../sticky-header";
import { TrackerStatus } from "../tracker-status";

// Titolo della scheda del browser: «Portale Fornitori · PFS».
export async function generateMetadata({ params }: LayoutProps<"/progetti/[id]">) {
  const { project } = await loadProject((await params).id);
  return { title: `${project.name} · ${project.code}` };
}

// Intestazione compatta del progetto e schede Percorso · File · Frizioni · Impostazioni; le pagine
// documento stanno fuori da questo gruppo e hanno la loro intestazione.
export default function ProjectLayout({ children, params }: LayoutProps<"/progetti/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<HeaderSkeleton />}>
        <Header params={params} />
      </Suspense>
      {children}
    </div>
  );
}

// "1 dic 2026": date del progetto (YYYY-MM-DD, senza fuso).
const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });

function projectDates(start: string | null, end: string | null) {
  if (start && end) return `${shortDate(start)} – ${shortDate(end)}`;
  if (start) return `dal ${shortDate(start)}`;
  if (end) return `fino al ${shortDate(end)}`;
  return null;
}

// Solo dati del progetto: l'intervento (selettore, natura, fase, azioni) sta nel Percorso.
async function Header({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ project, canManage }, criticalPath] = await Promise.all([loadProject(id), createClient().then(criticalPathEnabled)]);
  const dates = projectDates(project.start_date, project.end_date);

  return (
    <StickyHeader>
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-2xl font-semibold">{project.name}</h1>
            <span className="font-mono text-sm text-muted-foreground">{project.code}</span>
            <Badge variant="secondary">{PROJECT_STATUS_LABELS[project.status]}</Badge>
            <span className="text-sm text-muted-foreground">{project.client}</span>
            {dates && <span className="text-sm text-muted-foreground">{dates}</span>}
            <PageHelp page="progetto" />
          </div>
          {canManage && <ProjectMenu projectId={project.id} />}
        </div>
        {project.description && (
          <p className="line-clamp-2 max-w-3xl text-sm text-muted-foreground">{project.description}</p>
        )}
        {/* Sprint in corso nello strumento di PM: lettura a parte, per non rallentare l'intestazione. */}
        <Suspense fallback={null}>
          <TrackerStatus projectId={project.id} />
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <ProjectTabs projectId={project.id} files={microsoftEnabled() || Boolean(project.gitlab_project_path)} settings={canManage} criticalPath={criticalPath} />
      </Suspense>
    </StickyHeader>
  );
}
