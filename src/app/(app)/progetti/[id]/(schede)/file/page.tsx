import { Fragment, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GitBranch, Users } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { microsoftEnabled } from "@/lib/microsoft";
import { createClient } from "@/lib/supabase/server";
import { loadProject } from "../../project-data";
import { type FilesParams, ProjectFiles } from "../../project-files";
import { ContentSkeleton } from "@/components/skeletons";
import { type SupportParams, SupportFiles } from "../../support-files";

type Params = FilesParams & SupportParams & { fonte?: string };

// Scheda File: le cartelle Teams/SharePoint collegate al progetto e i file di supporto della repo
// documenti su GitLab. Senza Microsoft resta solo la seconda.
export default function FilePage({ params, searchParams }: PageProps<"/progetti/[id]/file">) {
  return (
    // Suspense propria: Graph è lento e un suo errore non deve bloccare l'intestazione.
    <Suspense fallback={<ContentSkeleton />}>
      <Files params={params} searchParams={searchParams as Promise<Params>} />
    </Suspense>
  );
}

async function Files({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Params> }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { project, canManage } = await loadProject(id);
  const teams = microsoftEnabled();
  const gitlab = Boolean(project.gitlab_project_path);
  if (!teams && !gitlab) notFound();
  // Fonte scelta: Teams se c'è (come prima), i file di supporto con ?fonte=supporto, dal link di
  // ritorno di un file di supporto (?supporto=…) o se Microsoft non è attivo.
  const support = gitlab && (!teams || query.fonte === "supporto" || query.supporto !== undefined);
  const base = `/progetti/${id}/file`;

  const supabase = await createClient();
  const { data: locations } = teams
    ? await supabase
        .from("project_file_locations")
        .select("id, label, drive_id, item_id, web_url")
        .eq("project_id", id)
        .order("created_at")
    : { data: null };
  const current = support ? null : (locations?.find((l) => l.id === query.file) ?? locations?.[0] ?? null);

  // Luoghi della scheda, tutti allo stesso livello: le cartelle Teams nell'ordine di collegamento
  // (o «Teams» se non ce n'è una, per arrivare a «Collega»), poi i file di supporto.
  const places = [
    ...(teams
      ? locations?.length
        ? locations.map((l) => ({ key: l.id, label: l.label, href: `${base}?file=${l.id}`, active: l.id === current?.id, teams: true }))
        : [{ key: "teams", label: "Teams", href: base, active: !support, teams: true }]
      : []),
    ...(gitlab
      ? [{ key: "supporto", label: "File di supporto", href: `${base}?fonte=supporto`, active: support, teams: false }]
      : []),
  ];
  // Selettore solo con più di un luogo: sta a sinistra nella riga dei controlli delle due viste.
  const sources = places.length > 1 && (
    <div className="flex flex-wrap items-center gap-1">
      {places.map((p, i) => (
        <Fragment key={p.key}>
          {/* Divisore tra le cartelle Teams e i file di supporto. */}
          {!p.teams && i > 0 && <span className="mx-2 h-4 w-px bg-border" aria-hidden />}
          <Link
            href={p.href}
            scroll={false}
            aria-current={p.active ? "page" : undefined}
            title={p.teams ? "Cartella di Teams (SharePoint)" : "File di supporto nella repo documenti su GitLab"}
            className={buttonVariants({ variant: p.active ? "secondary" : "ghost", size: "sm" })}
          >
            {p.teams ? <Users /> : <GitBranch />}
            {p.label}
          </Link>
        </Fragment>
      ))}
    </div>
  );

  return support ? (
    <SupportFiles
      projectId={id}
      docsRoot={project.docs_root}
      gitlabPath={project.gitlab_project_path!}
      gitlabBranch={project.gitlab_branch}
      params={query}
      base={teams ? `${base}?fonte=supporto` : base}
      sources={sources}
    />
  ) : (
    <ProjectFiles
      projectId={id}
      canManage={canManage}
      params={query}
      location={current}
      sources={sources}
    />
  );
}
