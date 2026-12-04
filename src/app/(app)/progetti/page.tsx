import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ContentSkeleton } from "@/components/skeletons";
import { PageHelp } from "@/components/page-help";
import { buttonVariants } from "@/components/ui/button";
import { isOverdue } from "@/lib/document-status";
import { listChangeRequests } from "@/lib/documents";
import { defaultIntervention, type Intervention, type ProductEvent } from "@/lib/interventions";
import { NATURE_LABELS, PHASES, ROLE_LABELS, type AsdpRole } from "@/lib/labels";
import { microsoftEnabled } from "@/lib/microsoft";
import { derivePath, type PathTypeRow } from "@/lib/percorso";
import { readAll } from "@/lib/supabase/read-all";
import { createClient } from "@/lib/supabase/server";
import { missingSteps } from "@/lib/workspace";
import { ProjectsTable, type ProjectRow } from "./projects-table";
import { romeDay } from "@/lib/time";

export const metadata = { title: "Progetti" };

export default function ProgettiPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <PageHeader />
          <ContentSkeleton />
        </div>
      }
    >
      <Projects />
    </Suspense>
  );
}

function PageHeader() {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-semibold">Progetti</h1>
        <PageHelp page="progetti" />
      </div>
      <Suspense>
        <NewProjectButton />
      </Suspense>
    </div>
  );
}

// Il bottone è solo una comodità: la creazione la permette la RLS (admin e chi ha il permesso).
async function NewProjectButton() {
  const supabase = await createClient();
  const { data: canCreate } = await supabase.rpc("can_create_projects");
  if (!canCreate) return null;
  return (
    <Link href="/progetti/nuovo" className={buttonVariants()}>
      <Plus />
      Nuovo progetto
    </Link>
  );
}

// Nomi dei passi di "Prepara l'area di lavoro" (il team è segnalato a parte).
const SETUP_LABELS: Record<string, string> = {
  docs_repository: "repo documenti",
  code_repositories: "repo di codice",
  teams_folder: "canale Teams",
  kickoff: "kickoff",
};

const isoDate = (value: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(value ?? "")) ? String(value) : null);

type Member = { project_id: string; user_id: string; roles: AsdpRole[]; profiles: unknown };
type Doc = {
  project_id: string;
  path: string;
  document_type: string | null;
  intervention: string | null;
  features: unknown;
  stato: string | null;
  scadenza: string | null;
};
type InterventionRow = Intervention & { project_id: string };

// Relazione molti-a-uno: PostgREST restituisce un oggetto, i tipi non generati un array.
const nameOf = (m: Member) => {
  const profile = m.profiles as { full_name: string; email: string } | null;
  return profile?.full_name || profile?.email || "";
};
const namesWith = (team: Member[], role: AsdpRole) =>
  team
    .filter((m) => m.roles.includes(role))
    .map(nameOf)
    .join(", ");

async function Projects() {
  const supabase = await createClient();
  const teams = microsoftEnabled();
  // Nessun filtro per utente: la RLS restituisce solo ciò che chi è loggato può vedere.
  // Una richiesta sola per i tipi: la usano la tabella e la lettura degli eventi di prodotto.
  const typesResult = supabase
    .from("document_types")
    .select("code, name, phase, skill_name, per_feature, requires, optional_for, scope, skippable")
    .not("skill_name", "is", null)
    .order("sort_order")
    .then((result) => result);
  const [{ data: projects, error }, members, documents, { data: types }, { data: repos }, { data: folders }, { data: isAdmin }, { data: claims }, { data: interventions }, { data: skippedRows }, { data: permissions }, productEvents, changeRequests] =
    await Promise.all([
      supabase
        .from("projects")
        .select("id, code, name, client, nature, status, current_phase, framework_version, gitlab_project_path, end_date")
        .order("name"),
      readAll<Member>((from, to) =>
        supabase.from("project_members").select("project_id, user_id, roles, profiles(full_name, email)").order("project_id").order("user_id").range(from, to),
      ),
      readAll<Doc>((from, to) =>
        supabase
          .from("documents")
          .select("project_id, path, document_type, intervention, features, stato:front_matter->>stato, scadenza:front_matter->>scadenza")
          .order("project_id")
          .order("path")
          .range(from, to),
      ),
      typesResult,
      supabase.from("project_repositories").select("project_id"),
      teams ? supabase.from("project_file_locations").select("project_id") : { data: null },
      supabase.rpc("is_admin"),
      supabase.auth.getClaims(),
      supabase.from("interventions").select("id, project_id, code, name, nature, current_phase, status, start_date, end_date, created_at"),
      supabase.from("intervention_skipped_types").select("intervention_id, type_code, skipped_at, profiles(full_name)"),
      supabase.from("role_permissions").select("role, document_type, level").in("level", ["edit", "approve"]),
      // Approvazioni e «Nessuna modifica» dei documenti di prodotto: dicono se vanno rivisti nell'intervento.
      typesResult.then(({ data }) =>
        readAll<ProductEvent & { project_id: string }>((from, to) =>
          supabase
            .from("document_events")
            .select("project_id, path, kind, intervention, created_at")
            .in("kind", ["approve", "confirm"])
            .in(
              "document_type",
              (data ?? []).filter((t) => t.scope === "prodotto").map((t) => t.code),
            )
            .order("project_id")
            .order("created_at")
            .order("path")
            .range(from, to),
        ),
      ),
      listChangeRequests(supabase),
    ]);

  if (error || !projects || projects.length === 0)
    return (
      <div className="flex flex-col gap-6">
        <PageHeader />
        {error ? (
          <p className="text-sm text-destructive">Impossibile caricare i progetti.</p>
        ) : (
          <p className="text-sm text-muted-foreground">Non partecipi ancora a nessun progetto.</p>
        )}
      </div>
    );

  const me = claims?.claims.sub;
  const today = romeDay();

  const rows: ProjectRow[] = projects.map((p) => {
    const team = members.filter((m) => m.project_id === p.id);
    const roles = team.flatMap((m) => m.roles);
    const mine = team.find((m) => m.user_id === me)?.roles ?? [];
    const docs = documents.filter((d) => d.project_id === p.id);
    const typed = docs.filter((d) => d.document_type);
    // Intervento mostrato: l'aperto più recente (natura e fase sono sue).
    const projectInterventions = ((interventions ?? []) as InterventionRow[]).filter((i) => i.project_id === p.id);
    const intervention = defaultIntervention(projectInterventions);
    const nature = intervention?.nature ?? p.nature;
    const phase = intervention?.current_phase ?? p.current_phase;
    // In approvazione e scaduti: documenti degli interventi aperti (e di prodotto), come in dashboard.
    const closedCodes = new Set(projectInterventions.filter((i) => i.status === "chiuso").map((i) => i.code));
    const active = docs.filter((d) => !d.intervention || !closedCodes.has(d.intervention));

    // Percorso dell'intervento mostrato, con le stesse regole della mappa del progetto (dalle righe
    // già lette in blocco: nessuna lettura per progetto). Dei documenti ci sono solo stato e
    // scadenza: titolo, versione, owner e domande del risultato qui non valgono.
    const path = derivePath(
      {
        projectId: p.id,
        nature: p.nature,
        phase: p.current_phase,
        types: (types ?? []) as PathTypeRow[],
        documents: docs.map((d) => ({ ...d, front_matter: { stato: d.stato, scadenza: d.scadenza } })),
        reviews: changeRequests.filter((e) => e.project_id === p.id),
        productEvents: productEvents.filter((e) => e.project_id === p.id),
        skipped: (skippedRows ?? []).map((s) => ({ intervention_id: s.intervention_id, type_code: s.type_code, by: (s.profiles as unknown as { full_name: string } | null)?.full_name ?? "", at: s.skipped_at })),
        interventions: projectInterventions,
        members: team.map((m) => ({ user_id: m.user_id, roles: m.roles, name: nameOf(m) })),
        permissions: permissions ?? [],
      },
      { intervention: intervention?.code, userId: me },
    );
    const progress = path.progress;

    // Ruoli mancanti: PM e TL sempre; gli altri se serve chi lavora un passo aperto (stessa regola
    // del riquadro Team nel Percorso).
    const pmTl = (["pm", "tl"] as const).filter((r) => !roles.includes(r)).map((r) => ROLE_LABELS[r]);
    const others = path.uncovered.map((u) => u.role).filter((role) => !role.split(" o ").some((r) => pmTl.includes(r)));

    // Il setup lo vede solo chi può sistemarlo (admin o PM del progetto).
    const setup =
      isAdmin || mine.includes("pm")
        ? missingSteps({
            docsRepository: Boolean(p.gitlab_project_path),
            codeRepositories: (repos ?? []).filter((r) => r.project_id === p.id).length,
            teamsFolder: teams ? (folders ?? []).some((f) => f.project_id === p.id) : null,
            team: { pm: true, tl: true },
            documents: typed.length,
          }).map((s) => SETUP_LABELS[s])
        : [];

    return {
      id: p.id,
      code: p.code,
      name: p.name,
      client: p.client,
      nature: `${NATURE_LABELS[nature]}${projectInterventions.length > 1 && intervention ? ` · ${intervention.code}` : ""}`,
      status: p.status,
      framework: p.framework_version,
      phase,
      phaseName: PHASES[phase]?.name ?? "",
      ready: progress.ready,
      expected: progress.expected,
      inApproval: active.filter((d) => d.stato === "Completo").length,
      overdue: active.filter((d) => isOverdue(isoDate(d.scadenza), d.stato, today)).length,
      missingRoles: [...pmTl, ...others],
      setup,
      pm: namesWith(team, "pm"),
      tl: namesWith(team, "tl"),
      team: team.map((m) => `${nameOf(m)} (${m.roles.map((r) => ROLE_LABELS[r]).join(", ")})`),
      myRoles: mine,
      endDate: isoDate(p.end_date),
    };
  });

  return <ProjectsTable header={<PageHeader />} rows={rows} today={today} />;
}
