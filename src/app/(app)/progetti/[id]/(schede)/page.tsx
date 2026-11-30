import { Suspense } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { guidaHref, guidaHrefForType } from "@/lib/guida";
import { ASDP_ROLES, ROLE_LABELS } from "@/lib/labels";
import { microsoftEnabled } from "@/lib/microsoft";
import { cookies } from "next/headers";
import { listActivity } from "@/lib/documents";
import { interventionCookie, pickIntervention } from "@/lib/interventions";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/time";
import { uncoveredRoles } from "@/lib/turn";
import { loadSetupState } from "@/lib/workspace";
import { DocumentList, loadProjectSteps } from "../document-list";
import { InterventionBar } from "../intervention-bar";
import { RememberIntervention } from "../remember-intervention";
import { ContentSkeleton } from "../skeletons";
import { gitlabHref, loadProject } from "../project-data";
import { WorkspaceSetup } from "../workspace-setup";

// Scheda Percorso: interventi e mappa dell'intervento scelto al centro, a destra area di lavoro,
// team e collegamenti.
export default function PercorsoPage({ params, searchParams }: PageProps<"/progetti/[id]">) {
  return (
    <Suspense fallback={<ContentSkeleton card />}>
      <Percorso params={params} searchParams={searchParams as Promise<{ avviso?: string; nota?: string; intervento?: string }>} />
    </Suspense>
  );
}

async function Percorso({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ avviso?: string; nota?: string; intervento?: string }>;
}) {
  const [{ id }, { avviso, nota, intervento }] = await Promise.all([params, searchParams]);
  const { project, canManage, canManageInterventions, isAdmin, members, repositories, interventions } = await loadProject(id);
  const remembered = (await cookies()).get(interventionCookie(id))?.value;
  const intervention = pickIntervention(interventions, intervento, remembered);
  const supabase = await createClient();
  const [setup, { data: folders }, steps, { data: permissions }] = await Promise.all([
    canManage ? loadSetupState(supabase, id) : null,
    microsoftEnabled()
      ? supabase.from("project_file_locations").select("id, label").eq("project_id", id).order("created_at")
      : { data: null },
    loadProjectSteps(id, intervention?.code),
    supabase.from("role_permissions").select("role, document_type, level").in("level", ["edit", "approve"]),
  ]);
  // Ultimo passo dell'area di lavoro: il Kickoff, o il primo documento se per la natura
  // dell'intervento la Fase 0 è tutta facoltativa (evolutiva).
  const phaseZero = steps.mapTypes.filter((t) => t.phase === 0);
  const firstStep = steps.open[0] ?? null;
  const start =
    phaseZero.length > 0 && phaseZero.every((t) => t.optional) && firstStep
      ? { label: `Crea ${firstStep.name} con Claude`, href: guidaHrefForType(firstStep.code) ?? `/progetti/${id}` }
      : null;
  const base = `/progetti/${id}`;
  // Ruoli che servono ai passi aperti dell'intervento e che nessuno nel team ha (es. manca l'AF).
  const uncovered = intervention?.status === "aperto" ? uncoveredRoles(members, permissions ?? [], steps.open) : [];
  const missingRoles = (["pm", "tl"] as const).filter(
    (r) => !members.some((m) => m.roles.includes(r)) && !uncovered.some((u) => u.role === ROLE_LABELS[r]),
  );
  const clone = [project.gitlab_project_path, ...repositories.map((r) => r.gitlab_path)]
    .filter((p): p is string => Boolean(p) && Boolean(process.env.GITLAB_URL))
    .map((p) => `git clone ${process.env.GITLAB_URL}/${p}.git`);

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex min-w-0 flex-col gap-4">
        {avviso && (
          <Alert variant="destructive">
            <AlertDescription>{avviso}</AlertDescription>
          </Alert>
        )}
        {nota && (
          <Alert>
            <AlertDescription>{nota}</AlertDescription>
          </Alert>
        )}
        {intervention && <RememberIntervention projectId={project.id} code={intervention.code} syncUrl />}
        {intervention && (
          <Suspense fallback={null}>
            <InterventionBar
              projectId={project.id}
              interventions={interventions}
              selected={intervention}
              canManage={canManageInterventions}
              canDelete={canManage}
              isAdmin={isAdmin}
            />
          </Suspense>
        )}
        <Suspense fallback={<ContentSkeleton card />}>
          <DocumentList
            projectId={project.id}
            project={{ code: project.code, teams: Boolean(folders?.length), many: interventions.length > 1 }}
            intervention={intervention}
            isAdmin={isAdmin}
            canManage={canManageInterventions}
          />
        </Suspense>
      </div>

      {/* Sotto xl la colonna sta sopra la mappa come striscia (senza l'attività), così team e
          collegamenti non finiscono in fondo alla pagina. */}
      <aside className="grid gap-6 max-xl:order-first sm:grid-cols-3 xl:sticky xl:top-[calc(var(--project-header-h)+1.5rem)] xl:flex xl:flex-col">
        {setup && (
          <WorkspaceSetup
            projectId={id}
            state={setup}
            currentPhase={intervention?.current_phase ?? 0}
            start={start}
            summary={{
              docsPath: project.gitlab_project_path,
              codeCount: repositories.length,
              teamsLabels: (folders ?? []).map((f) => f.label),
              pmTl: members.filter((m) => m.roles.includes("pm") || m.roles.includes("tl")).map((m) => m.name),
              documents: setup.documents,
            }}
          />
        )}

        <section className="flex flex-col gap-2">
          <h2 className="text-xs text-muted-foreground">Collegamenti</h2>
          <ul className="flex flex-col gap-1.5 text-sm">
            <RailLink href={gitlabHref(project.gitlab_project_path)} external label="Documenti su GitLab" />
            {repositories.map((r) => (
              <RailLink key={r.id} href={gitlabHref(r.gitlab_path)} external label={`Codice ${r.role.toUpperCase()} su GitLab`} />
            ))}
            {folders?.map((f) => <RailLink key={f.id} href={`${base}/file?file=${f.id}`} label={`File · ${f.label}`} />)}
            <RailLink href={guidaHref("collegare-claude")} label="Collegare Claude" />
          </ul>
          {clone.length > 0 && (
            <details className="text-xs text-muted-foreground">
              <summary className="cursor-pointer">Cartella di lavoro locale (TL)</summary>
              <pre className="mt-2 overflow-x-auto rounded-md bg-muted p-2 font-mono">{clone.join("\n")}</pre>
            </details>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xs text-muted-foreground">Team</h2>
            {canManage && (
              <Link href={`${base}/impostazioni#team`} className="text-xs text-primary hover:underline">
                Gestisci
              </Link>
            )}
          </div>
          {members.length === 0 && <p className="text-sm text-muted-foreground">Nessuna persona nel team.</p>}
          <ul className="flex flex-col gap-1.5">
            {members.map((m) => (
              <li key={m.user_id} className="flex items-center justify-between gap-2">
                <span className="truncate text-sm" title={m.email}>
                  {m.name}
                </span>
                <span className="flex shrink-0 gap-1">
                  {ASDP_ROLES.filter((r) => m.roles.includes(r)).map((r) => (
                    <Badge key={r} variant="secondary">
                      {ROLE_LABELS[r]}
                    </Badge>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          {missingRoles.length > 0 && (
            <p className="text-xs text-destructive">Manca {missingRoles.map((r) => ROLE_LABELS[r]).join(" e ")}.</p>
          )}
          {uncovered.map((u) => (
            <p key={u.role} className="text-xs text-destructive">
              Manca {u.role}: serve per {u.types.join(", ")}.
            </p>
          ))}
        </section>

        <Suspense fallback={null}>
          <RecentActivity projectId={id} names={new Map(steps.mapTypes.map((t) => [t.code, t.name]))} />
        </Suspense>
      </aside>
    </div>
  );
}

// Ultimi salvataggi dei documenti (app, Claude via MCP, push diretti su GitLab): i salvataggi di
// fila dello stesso documento stanno in una voce sola, con l'ultimo e il numero degli altri.
async function RecentActivity({ projectId, names }: { projectId: string; names: Map<string, string> }) {
  const activity = await listActivity(await createClient(), projectId, 200);
  if (activity.length === 0) return null;
  const label = (e: (typeof activity)[number]) => names.get(e.document_type ?? "") ?? e.path.split("/").pop()!;
  const groups: { event: (typeof activity)[number]; more: number }[] = [];
  for (const event of activity) {
    const last = groups.at(-1);
    // Stessa etichetta: anche i file scritti insieme al documento (es. il CSV del backlog).
    if (last && label(last.event) === label(event)) last.more++;
    else groups.push({ event, more: 0 });
  }
  return (
    <section className="flex flex-col gap-2 max-xl:hidden">
      <h2 className="text-xs text-muted-foreground">Attività recente</h2>
      <ul className="flex flex-col gap-2.5">
        {groups.slice(0, 5).map(({ event: e, more }) => (
          <li key={`${e.created_at}-${e.path}`} className="flex flex-col text-sm">
            <Link
              href={`/progetti/${projectId}/documenti/${e.path.split("/").map(encodeURIComponent).join("/")}`}
              className="truncate hover:underline"
              title={e.title}
            >
              {label(e)}
            </Link>
            <span className="truncate text-xs text-muted-foreground" title={e.title}>
              {e.author_name}
              {e.via === "mcp" ? " con Claude" : ""} · {timeAgo(e.created_at)}
              {more > 0 && ` · ${more === 1 ? "e 1 altro salvataggio" : `e altri ${more} salvataggi`}`} · {e.title}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RailLink({ href, label, external }: { href: string | null; label: string; external?: boolean }) {
  if (!href) return null;
  return (
    <li>
      {external ? (
        <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:underline">
          {label}
          <ExternalLink className="size-3 text-muted-foreground" aria-hidden />
        </a>
      ) : (
        <Link href={href} className="hover:underline">
          {label}
        </Link>
      )}
    </li>
  );
}
