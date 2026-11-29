import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { PHASES, PROJECT_STATUS_LABELS } from "@/lib/labels";
import { microsoftEnabled } from "@/lib/microsoft";
import { loadProject } from "../project-data";
import { ProjectTabs } from "../project-tabs";
import { ReindexButton } from "../reindex-button";
import { StickyHeader } from "../sticky-header";

// Intestazione compatta del progetto e schede Percorso · File · Impostazioni; le pagine
// documento stanno fuori da questo gruppo e hanno la loro intestazione.
export default function ProjectLayout({ children, params }: LayoutProps<"/progetti/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Caricamento…</p>}>
        <Header params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function Header({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { project, canManage, interventions } = await loadProject(id);
  // Interventi aperti: natura e fase stanno su ognuno; si gestiscono nella scheda Percorso.
  const open = interventions.filter((i) => i.status === "aperto");

  return (
    <StickyHeader>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">{project.name}</h1>
            <span className="font-mono text-sm text-muted-foreground">{project.code}</span>
            <Badge variant="secondary">{PROJECT_STATUS_LABELS[project.status]}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span>{project.client}</span>
            {open.map((i) => (
              <span key={i.id} className="contents">
                <span aria-hidden>·</span>
                <span>
                  {i.code} {i.name} · Fase {i.current_phase} · {PHASES[i.current_phase]?.name}
                </span>
              </span>
            ))}
            {interventions.length > 0 && open.length === 0 && (
              <>
                <span aria-hidden>·</span>
                <span>Nessun intervento aperto</span>
              </>
            )}
            <span aria-hidden>·</span>
            <span>asdp {project.framework_version}</span>
          </div>
        </div>
        {canManage && <ReindexButton projectId={project.id} />}
      </div>
      <Suspense fallback={null}>
        <ProjectTabs projectId={project.id} files={microsoftEnabled() || Boolean(project.gitlab_project_path)} settings={canManage} />
      </Suspense>
    </StickyHeader>
  );
}
