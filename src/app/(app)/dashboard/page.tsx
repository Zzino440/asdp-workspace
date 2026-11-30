import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cn } from "cn";
import { DocumentStateBadge } from "@/components/document-state-badge";
import { PageHelp } from "@/components/page-help";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { questionsInherited } from "@/lib/document-status";
import { PHASES } from "@/lib/labels";
import { myWork, type WorkDoc, type WorkStep } from "@/lib/my-work";
import { type QuestionStatus, statusOf } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";
import type { StepTurn } from "@/lib/turn";
import { WelcomeCard } from "./welcome-card";

export const metadata = { title: "Dashboard" };

// Dashboard «Tocca a me»: cosa tocca all'utente nei suoi progetti, cosa aspetta altri, scadenze e
// avanzamento. Le decisioni di gate restano in Approvazioni (qui solo il contatore).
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
      <Suspense fallback={<p className="text-sm text-muted-foreground">Caricamento…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

// "2026-12-12" → "12/12/2026".
const formatDate = (iso: string | null) => (iso ? iso.split("-").reverse().join("/") : "—");
const turnText = (turn: StepTurn) =>
  turn.people.length > 0 ? turn.people.join(", ") : turn.roles.length > 0 ? `${turn.roles.join(" o ")} (nessuno nel team)` : "—";

async function Content() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const work = await myWork(supabase, userId);
  const { overview, changesRequested, waiting, deadlines, toApprove, projects } = work;
  if (overview.length === 0 && projects > 0) {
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
  if (overview.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Non fai parte del team di nessun progetto aperto. Chiedi al PM di aggiungerti dalla scheda Impostazioni del
        progetto.
      </p>
    );
  }
  // Un documento con modifiche richieste ha già la sua scheda; le domande di un documento che è
  // anche un passo stanno nella scheda del passo.
  const mine = work.mine.filter((m) => !m.step.doc?.changesRequested);
  const questions = work.questions.filter(
    (q) => !q.doc.changesRequested && !mine.some((m) => m.project.id === q.project.id && m.step.doc?.path === q.doc.path),
  );
  const mineCount = mine.length + changesRequested.length + questions.length;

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

      <Section title="Tocca a te" count={mineCount}>
        {mineCount === 0 ? (
          <Empty>Nessun passo tocca a te in questo momento: in «I tuoi progetti» vedi a chi tocca il prossimo.</Empty>
        ) : (
          <div className="flex flex-col gap-3">
            {changesRequested.map((item) => (
              <div key={`${item.project.id}/${item.doc.path}`} className="flex flex-col gap-1 rounded-lg border p-4">
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <ProjectLabel item={item} />
                  <Badge variant="destructive">Modifiche richieste</Badge>
                </span>
                <DocLink item={item} />
                <span className="text-sm">
                  <span className="text-destructive">{item.doc.changesRequested!.by}:</span>{" "}
                  {item.doc.changesRequested!.reason || "nessun motivo indicato."}
                </span>
              </div>
            ))}
            {mine.map(({ project, step, kind }) => (
              <div
                key={`${project.id}/${project.intervention}/${step.code}/${step.feature}`}
                className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {project.name} · {project.code}
                    {project.intervention ? ` · ${project.intervention}` : ""} · Fase {step.phase} · {PHASES[step.phase].name}
                    {step.feature ? ` · Feature ${step.feature}` : ""}
                    {KIND_LABELS[kind] && <Badge variant="outline">{KIND_LABELS[kind]}</Badge>}
                  </span>
                  <span className="font-medium">
                    {step.review ? `Rivedi ${step.name}` : step.doc ? `Completa ${step.name}` : `Crea ${step.name}`}
                    {step.perFeature && !step.feature ? " della prima Feature" : ""}
                  </span>
                  {step.doc && (
                    <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      Stato attuale <DocumentStateBadge state={step.doc.state} />
                      {!questionsInherited(step.code) && questionsText(step.doc)}
                    </span>
                  )}
                </div>
                <Link
                  href={step.doc?.href ?? percorsoHref(project)}
                  className={buttonVariants({ variant: step.doc ? "default" : "outline", size: "sm" })}
                >
                  {step.doc ? "Apri documento" : "Apri il Percorso"}
                </Link>
              </div>
            ))}
            {questions.map((item) => (
              <div key={`${item.project.id}/${item.doc.path}`} className="flex flex-col gap-1 rounded-lg border p-4">
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <ProjectLabel item={item} />
                  <Badge variant="outline">Domande</Badge>
                </span>
                <DocLink item={item} />
                <span className="text-sm text-muted-foreground">{questionsText(item.doc)}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="In attesa di altri" count={waiting.length}>
        {waiting.length === 0 ? (
          <Empty>Nessun tuo documento è in attesa di approvazione.</Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Documento</TableHead>
                <TableHead>Progetto</TableHead>
                <TableHead>Lo approva</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {waiting.map((item) => (
                <TableRow key={`${item.project.id}/${item.doc.path}`}>
                  <TableCell>
                    <DocLink item={item} />
                  </TableCell>
                  <TableCell>
                    <ProjectLabel item={item} />
                  </TableCell>
                  <TableCell>{turnText(item.approvers)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section title="Scadenze" count={deadlines.length}>
        {deadlines.length === 0 ? (
          <Empty>Nessuna scadenza passata o nei prossimi 7 giorni.</Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Documento</TableHead>
                <TableHead>Progetto</TableHead>
                <TableHead>Stato</TableHead>
                <TableHead>Scadenza</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deadlines.map((item) => (
                <TableRow key={`${item.project.id}/${item.doc.path}`}>
                  <TableCell>
                    <DocLink item={item} />
                  </TableCell>
                  <TableCell>
                    <ProjectLabel item={item} />
                  </TableCell>
                  <TableCell>
                    <DocumentStateBadge state={item.doc.state} />
                  </TableCell>
                  <TableCell className={cn(item.overdue && "font-medium text-destructive")}>
                    {formatDate(item.doc.deadline)}
                    {item.overdue ? " · scaduta" : ""}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section title="I tuoi progetti" count={overview.length}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Progetto</TableHead>
              <TableHead>Fase</TableHead>
              <TableHead>Pronti nella fase</TableHead>
              <TableHead>Prossimo passo</TableHead>
              <TableHead>Tocca a</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {overview.map(({ project, phase, ready, expected, next, turn }) => (
              <TableRow key={`${project.id}/${project.intervention}`}>
                <TableCell className="font-medium">
                  <Link href={percorsoHref(project)} className="hover:underline">
                    {project.name}
                  </Link>{" "}
                  <span className="text-muted-foreground">
                    · {project.code}
                    {project.intervention ? ` · ${project.intervention}` : ""}
                  </span>
                </TableCell>
                <TableCell>
                  {phase} · {PHASES[phase].name}
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {ready}/{expected}
                </TableCell>
                <TableCell>{next ? next.name : "Percorso completo"}</TableCell>
                <TableCell>{turn ? (turn.mine ? <Badge>Tocca a te</Badge> : turnText(turn)) : "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-lg font-medium">
        {title}
        {count > 0 && <span className="font-mono text-xs text-muted-foreground">{count}</span>}
      </h2>
      {children}
    </section>
  );
}

// Etichetta dei passi che non sono il Prossimo passo del Percorso.
const KIND_LABELS: Record<WorkStep["kind"], string | null> = {
  next: null,
  behind: "Arretrato",
  current: null,
  ahead: "Puoi anticipare",
};

// "2 domande aperte · 1 risposta da applicare": le D[N] del documento che aspettano qualcosa.
function questionsText(doc: WorkDoc["doc"]) {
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

const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="text-sm text-muted-foreground">{children}</p>
);

// Percorso del progetto aperto sull'intervento della riga.
const percorsoHref = (project: WorkDoc["project"]) =>
  `/progetti/${project.id}${project.intervention ? `?intervento=${project.intervention}` : ""}`;

const ProjectLabel = ({ item }: { item: WorkDoc }) => (
  <span>
    {item.project.name}{" "}
    <span className="text-muted-foreground">
      · {item.project.code}
      {item.doc.intervention ? ` · ${item.doc.intervention}` : ""}
    </span>
  </span>
);

const DocLink = ({ item }: { item: WorkDoc }) => (
  <Link href={item.doc.href} className="font-medium hover:underline">
    {item.doc.title} <span className="font-normal text-muted-foreground">· {item.typeName}</span>
  </Link>
);
