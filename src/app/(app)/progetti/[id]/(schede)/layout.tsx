import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "cn";
import { PageHelp } from "@/components/page-help";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PROJECT_STATUS_LABELS } from "@/lib/labels";
import { microsoftEnabled } from "@/lib/microsoft";
import { loadProject } from "../project-data";
import { ProjectMenu } from "../project-menu";
import { ProjectTabs } from "../project-tabs";
import { HeaderSkeleton } from "../skeletons";
import { StickyHeader } from "../sticky-header";

// Titolo della scheda del browser: «Portale Fornitori · PFS».
export async function generateMetadata({ params }: LayoutProps<"/progetti/[id]">) {
  const { project } = await loadProject((await params).id);
  return { title: `${project.name} · ${project.code}` };
}

// Intestazione compatta del progetto e schede Percorso · File · Impostazioni; le pagine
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

// Solo dati del progetto: l'intervento (selettore, natura, fase, azioni) sta nel Percorso.
async function Header({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { project, canManage } = await loadProject(id);

  return (
    <StickyHeader>
      <div className="flex flex-col gap-1">
        <Link
          href="/progetti"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-2 self-start text-muted-foreground")}
        >
          <ArrowLeft />
          Progetti
        </Link>
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-2xl font-semibold">{project.name}</h1>
            <span className="font-mono text-sm text-muted-foreground">{project.code}</span>
            <Badge variant="secondary">{PROJECT_STATUS_LABELS[project.status]}</Badge>
            <span className="text-sm text-muted-foreground">{project.client}</span>
            <PageHelp page="progetto" />
          </div>
          {canManage && <ProjectMenu projectId={project.id} />}
        </div>
      </div>
      <Suspense fallback={null}>
        <ProjectTabs projectId={project.id} files={microsoftEnabled() || Boolean(project.gitlab_project_path)} settings={canManage} />
      </Suspense>
    </StickyHeader>
  );
}
