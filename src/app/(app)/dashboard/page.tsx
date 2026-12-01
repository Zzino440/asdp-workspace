import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cn } from "cn";
import { ContentSkeleton } from "@/components/skeletons";
import { DocumentStateBadge } from "@/components/document-state-badge";
import { PageHelp } from "@/components/page-help";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PHASES } from "@/lib/labels";
import { type MapDoc, stepTitle } from "@/lib/percorso";
import { myWork, type WorkGroup, type WorkProject } from "@/lib/my-work";
import { type QuestionStatus, statusOf } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";
import type { StepTurn } from "@/lib/turn";
import { isActionable, type StepKind, type WorkRow } from "@/lib/work-rows";
import { WelcomeCard } from "./welcome-card";

export const metadata = { title: "Dashboard" };

// Dashboard «Tocca a me»: un blocco per intervento aperto dei progetti dell'utente, con dove si trova,
// a chi tocca il prossimo passo e cosa può fare lui. Le decisioni di gate restano in Approvazioni
// (qui solo il contatore).
export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <PageHelp page="dashboard" />
        </div>
        <p className="text-sm text-muted-foreground">Cosa tocca a te nei progetti di cui fai parte.</p>
      </div>
      <WelcomeCard />
      <Suspense fallback={<ContentSkeleton card />}>
        <Content />
      </Suspense>
    </div>
  );
}

// "2026-12-12" → "12/12/2026".
const formatDate = (iso: string) => iso.split("-").reverse().join("/");
const turnText = (turn: StepTurn) =>
  turn.people.length > 0 ? turn.people.join(", ") : turn.roles.length > 0 ? `${turn.roles.join(" o ")} (nessuno nel team)` : "—";
// "tocca a Marco", "tocca ad AF".
const toWhom = (who: string) => `${/^a/i.test(who) ? "ad" : "a"} ${who}`;

async function Content() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const { groups, toApprove, projects } = await myWork(supabase, userId);
  if (groups.length === 0 && projects > 0) {
    return (
      <p className="text-sm text-muted-foreground">
        I tuoi progetti non hanno interventi aperti. Un nuovo intervento lo apre il PM o il TL dal Percorso del
        progetto, in{" "}
        <Link href="/progetti" className="underline hover:text-foreground">
          Progetti
        </Link>
        .
      </p>
    );
  }
  if (groups.length === 0) {
    const { data: isAdmin } = await supabase.rpc("is_admin");
    return (
      <p className="text-sm text-muted-foreground">
        Non fai parte del team di nessun progetto aperto.{" "}
        {isAdmin ? (
          <>
            Da amministratore li trovi tutti in{" "}
            <Link href="/progetti" className="underline hover:text-foreground">
              Tutti i progetti
            </Link>
            .
          </>
        ) : (
          "Chiedi al PM di aggiungerti dalla scheda Impostazioni del progetto."
        )}
      </p>
    );
  }

  return (
    <>
      {toApprove > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary bg-primary/10 p-4">
          <span className="text-sm">
            <span className="font-medium">{toApprove}</span>{" "}
            {toApprove === 1 ? "documento aspetta" : "documenti aspettano"} la tua approvazione.
          </span>
          <Link href="/approvazioni" className={buttonVariants({ size: "sm" })}>
            Vai ad Approvazioni
          </Link>
        </div>
      )}
      <div className="flex flex-col gap-4">
        {groups.map((group) => (
          <ProjectBlock key={`${group.project.id}/${group.project.intervention}`} group={group} />
        ))}
      </div>
    </>
  );
}

// Blocco di un intervento: intestazione, a chi tocca il prossimo passo se non è tra le righe, la riga
// in evidenza e, chiuse sotto «Altri N», le altre (quelle con modifiche richieste o scadute restano in vista).
function ProjectBlock({ group }: { group: WorkGroup }) {
  const { project, phase, ready, expected, next, turn, rows } = group;
  const [first, ...others] = rows;
  const pinned = others.filter((r) => r.pinned);
  const hidden = others.filter((r) => !r.pinned);
  const who = turn ? (turn.mine ? "te" : turnText(turn)) : "—";
  const status = !next
    ? "Percorso completo."
    : rows.some((r) => r.kind === "next")
      ? null
      : `Prossimo passo del progetto: ${next.name}, tocca ${toWhom(who)}.${rows.some(isActionable) ? " Intanto puoi fare:" : ""}`;
  const steps = hidden.every((r) => r.step);

  return (
    <section className="overflow-hidden rounded-lg border">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
        <h2 className="font-medium">
          <Link href={percorsoHref(project)} className="hover:underline">
            {project.name}
          </Link>{" "}
          <span className="font-mono text-xs font-normal text-muted-foreground">
            {project.code}
            {project.intervention ? ` · ${project.intervention}` : ""}
          </span>
        </h2>
        <span className="text-xs text-muted-foreground">
          Fase {phase} · {PHASES[phase].name} · <span className="font-mono">{ready}/{expected}</span> pronti
        </span>
      </header>
      {status && <p className="border-t px-4 py-2 text-sm text-muted-foreground">{status}</p>}
      {first && <Row project={project} current={phase} row={first} main={isActionable(first)} />}
      {pinned.map((row) => (
        <Row key={row.key} project={project} current={phase} row={row} />
      ))}
      {hidden.length > 0 && (
        <details className="border-t">
          <summary className="cursor-pointer px-4 py-2 text-sm text-muted-foreground hover:bg-muted/50">
            {hidden.length === 1
              ? steps
                ? "1 altro passo per te"
                : "1 altra voce per te"
              : `${steps ? "Altri" : "Altre"} ${hidden.length} ${steps ? "passi" : "voci"} per te`}
          </summary>
          {hidden.map((row) => (
            <Row key={row.key} project={project} current={phase} row={row} />
          ))}
        </details>
      )}
    </section>
  );
}

// Etichetta dei passi che non sono della fase attuale.
const KIND_LABELS: Record<StepKind, string | null> = {
  next: null,
  behind: "Arretrato",
  current: null,
  ahead: "Puoi anticipare",
};

// current: fase dell'intervento, già nell'intestazione del blocco: la riga dice la sua solo se è un'altra.
function Row({ project, current, row, main = false }: { project: WorkProject; current: number; row: WorkRow; main?: boolean }) {
  const { step, kind, doc, phase } = row;
  const feature = step?.feature ?? doc?.feature;
  const details = [
    phase !== current && `Fase ${phase} · ${PHASES[phase].name}`,
    feature && `Feature ${feature}`,
    doc && row.questions && questionsText(doc),
    row.approvers && `lo approva ${turnText(row.approvers)}`,
  ].filter(Boolean);
  return (
    <div className={cn("flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center", main && "bg-primary/10")}>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className={cn(main ? "font-medium" : "text-sm")}>
            {step ? stepTitle(step) : doc!.title}
            {!step && <span className="text-muted-foreground"> · {row.typeName}</span>}
          </span>
          {doc?.changesRequested && <Badge variant="destructive">Modifiche richieste</Badge>}
          {kind === "next" && <Badge>Prossimo passo</Badge>}
          {kind && KIND_LABELS[kind] && <Badge variant="outline">{KIND_LABELS[kind]}</Badge>}
          {doc && <DocumentStateBadge state={doc.state} />}
        </span>
        {(details.length > 0 || row.deadline) && (
          <span className="text-xs text-muted-foreground">
            {details.join(" · ")}
            {row.deadline && (
              <span className={cn(row.overdue && "font-medium text-destructive")}>
                {details.length > 0 ? " · " : ""}scadenza {formatDate(row.deadline)}
                {row.overdue ? ", scaduta" : ""}
              </span>
            )}
          </span>
        )}
        {doc?.changesRequested && (
          <span className="text-sm">
            <span className="text-destructive">{doc.changesRequested.by}:</span>{" "}
            {doc.changesRequested.reason || "nessun motivo indicato."}
          </span>
        )}
      </div>
      <Link
        href={doc?.href ?? stepHref(project, phase)}
        className={buttonVariants({ variant: main ? "default" : "outline", size: "sm" })}
      >
        {doc ? "Apri documento" : "Apri il passo"}
      </Link>
    </div>
  );
}

// "2 domande aperte · 1 risposta da applicare": le D[N] del documento che aspettano qualcosa.
function questionsText(doc: MapDoc) {
  const count = (status: QuestionStatus) => doc.questions.filter((q) => statusOf(q) === status).length;
  const [open, wrong, toApply] = [count("aperta"), count("da_correggere"), count("da_applicare")];
  return [
    open > 0 && (open === 1 ? "1 domanda aperta" : `${open} domande aperte`),
    wrong > 0 && `${wrong} da correggere`,
    toApply > 0 && (toApply === 1 ? "1 risposta da applicare" : `${toApply} risposte da applicare`),
  ]
    .filter(Boolean)
    .join(" · ");
}

// Percorso del progetto aperto sull'intervento del blocco.
const percorsoHref = (project: WorkProject) =>
  `/progetti/${project.id}${project.intervention ? `?intervento=${project.intervention}` : ""}`;

// Percorso con la fase del passo isolata e in vista.
const stepHref = (project: WorkProject, phase: number) =>
  `/progetti/${project.id}?${project.intervention ? `intervento=${project.intervention}&` : ""}fase=${phase}#fase-${phase}`;
