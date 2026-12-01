import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Check, ChevronRight, CircleAlert, CircleArrowRight, CircleCheck, CircleDashed, CircleDot, MessageCircleQuestionMark } from "lucide-react";
import { cn } from "cn";
import { ContentSkeleton } from "@/components/skeletons";
import { PageHelp } from "@/components/page-help";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PHASES } from "@/lib/labels";
import { type ActivityItem, myWork, type WaitingItem, type WorkGroup, type WorkProject } from "@/lib/my-work";
import { NOTIFICATION_LABELS, type NotificationKind } from "@/lib/notifications";
import { type MapDoc, stepTitle } from "@/lib/percorso";
import { type QuestionStatus, statusOf } from "@/lib/questions";
import { createClient } from "@/lib/supabase/server";
import { fullDateTime, timeAgo } from "@/lib/time";
import type { StepTurn } from "@/lib/turn";
import { isActionable, splitRows, type StepKind, type WorkRow } from "@/lib/work-rows";
import { WelcomeCard } from "./welcome-card";

export const metadata = { title: "Dashboard" };

// Dashboard «Tocca a me»: in cima tre numeri (tocca a te, da approvare, in attesa di altri), a sinistra un gruppo per intervento con le righe su cui l'utente può agire,
// a destra cosa aspetta altri e cosa è successo di recente ai documenti. Le decisioni di gate restano
// in Approvazioni (qui solo il contatore).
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
const whoOf = (turn: StepTurn | null) => (turn ? (turn.mine ? "te" : turnText(turn)) : "—");

async function Content() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const { groups, waiting, activity, toApprove, interventions, projects } = await myWork(supabase, userId);
  if (interventions === 0 && projects > 0) {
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
  if (interventions === 0) {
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

  const aside = waiting.length > 0 || activity.length > 0;
  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <Tile label="Tocca a te" value={groups.flatMap((g) => g.rows).filter(isActionable).length} />
        <Tile label="Da approvare" value={toApprove} href="/approvazioni" />
        <Tile label="In attesa di altri" value={waiting.length} />
      </div>
      <div className={cn("grid gap-8", aside && "xl:grid-cols-[minmax(0,1fr)_18rem]")}>
        <div className="flex flex-col gap-6">
          {groups.length === 0 && (
            <p className="px-2.5 text-sm text-muted-foreground">Niente da fare per te ora: i tuoi interventi aspettano altri.</p>
          )}
          {groups.map((group) => (
            <ProjectGroup key={`${group.project.id}/${group.project.intervention}`} group={group} />
          ))}
        </div>
        {aside && (
          <aside className="flex flex-col gap-6">
            {waiting.length > 0 && (
              <section className="flex flex-col gap-1">
                <h2 className="px-2.5 text-xs text-muted-foreground">In attesa di altri</h2>
                {waiting.map((item) => (
                  <WaitingRow key={item.key} item={item} />
                ))}
              </section>
            )}
            {activity.length > 0 && (
              <section className="flex flex-col gap-1">
                <h2 className="px-2.5 text-xs text-muted-foreground">Attività recente</h2>
                {activity.map((item) => (
                  <ActivityRow key={item.key} item={item} />
                ))}
              </section>
            )}
          </aside>
        )}
      </div>
    </>
  );
}

// Numero in cima alla pagina. Con href è un link e si colora quando c'è qualcosa da fare lì.
function Tile({ label, value, href }: { label: string; value: number; href?: string }) {
  const box = "flex flex-col rounded-lg bg-card px-4 py-3";
  const content = (
    <>
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-2xl font-medium">{value}</span>
    </>
  );
  if (!href) return <div className={box}>{content}</div>;
  return (
    <Link href={href} className={cn(box, "hover:bg-muted", value > 0 && "bg-primary/10 ring-1 ring-primary")}>
      {content}
    </Link>
  );
}

// Dove si trova l'intervento: un segmento per fase, quelle passate, quella attuale, le altre.
function PhaseBar({ phase }: { phase: number }) {
  return (
    <span aria-hidden className="inline-flex gap-0.5">
      {PHASES.map(({ n }) => (
        <span
          key={n}
          className={cn("h-1 w-4 rounded-full", n < phase ? "bg-(--state-approved-border)" : n === phase ? "bg-primary" : "bg-muted")}
        />
      ))}
    </span>
  );
}

const projectCode = (project: WorkProject) => `${project.code}${project.intervention ? ` · ${project.intervention}` : ""}`;

// Gruppo di un intervento: intestazione, a chi tocca il prossimo passo se non è tra le righe, la riga in
// evidenza e le altre; oltre le tre in vista stanno sotto «Altri N».
function ProjectGroup({ group }: { group: WorkGroup }) {
  const { project, phase, ready, expected, next, turn, rows } = group;
  const { shown, hidden } = splitRows(rows);
  const status =
    next && !rows.some((r) => r.kind === "next") ? `Prossimo passo: ${next.name}, tocca ${toWhom(whoOf(turn))}.` : null;
  const steps = hidden.every((r) => r.step);

  return (
    <section className="flex flex-col gap-1">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-2.5 pb-1">
        <h2 className="font-medium">
          <Link href={percorsoHref(project)} className="hover:underline">
            {project.name}
          </Link>{" "}
          <span className="font-mono text-xs font-normal text-muted-foreground">{projectCode(project)}</span>
        </h2>
        <span
          className="flex items-center gap-2 text-xs text-muted-foreground"
          title={`${ready} di ${expected} documenti pronti in questa fase`}
        >
          <PhaseBar phase={phase} />
          Fase {phase} · {PHASES[phase].name}
        </span>
      </header>
      {status && <p className="px-2.5 pb-1 text-sm text-muted-foreground">{status}</p>}
      {shown.map((row, i) => (
        <Row key={row.key} project={project} current={phase} row={row} main={i === 0 && isActionable(row)} />
      ))}
      {hidden.length > 0 && (
        <details className="flex flex-col gap-1">
          <summary className="cursor-pointer rounded-lg px-2.5 py-2 text-sm text-muted-foreground hover:bg-muted">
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

// Icona di stato della riga: la parola resta scritta accanto.
const STATE_ICONS: Record<string, { Icon: typeof CircleDot; color: string }> = {
  "In corso": { Icon: CircleDot, color: "text-(--state-progress-foreground)" },
  Completo: { Icon: CircleCheck, color: "text-(--state-complete-foreground)" },
  Approvato: { Icon: CircleCheck, color: "text-(--state-approved-foreground)" },
};

function StateIcon({ row }: { row: WorkRow }) {
  const { Icon, color } = row.doc?.changesRequested
    ? { Icon: CircleAlert, color: "text-destructive" }
    : row.kind === "next"
      ? { Icon: CircleArrowRight, color: "text-primary" }
      : (STATE_ICONS[row.doc?.state ?? ""] ?? { Icon: CircleDashed, color: "text-muted-foreground" });
  return <Icon aria-hidden className={cn("size-4 shrink-0", color)} />;
}

// current: fase dell'intervento, già nell'intestazione del gruppo: la riga dice la sua solo se è un'altra.
// Tutta la riga è il link; main: la riga da cui partire, con l'unico pulsante pieno del gruppo.
function Row({ project, current, row, main = false }: { project: WorkProject; current: number; row: WorkRow; main?: boolean }) {
  const { step, kind, doc, phase } = row;
  const feature = step?.feature ?? doc?.feature;
  const details = [
    doc?.state,
    kind && KIND_LABELS[kind],
    phase !== current && `Fase ${phase} · ${PHASES[phase].name}`,
    row.approvers && `lo approva ${turnText(row.approvers)}`,
  ].filter(Boolean);
  const meta = (kind === "next" || details.length > 0) && (
    <>
      {kind === "next" && <span className="text-primary">Prossimo passo</span>}
      {kind === "next" && details.length > 0 && " · "}
      {details.join(" · ")}
    </>
  );
  return (
    <Link
      href={doc?.href ?? stepHref(project, phase)}
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-2.5 py-2 text-sm hover:bg-muted",
        main && "bg-card",
      )}
    >
      <StateIcon row={row} />
      <span className="min-w-48 flex-1">
        <span className={cn(main && "font-medium")}>
          {step ? stepTitle(step) : doc!.title}
          {!step && <span className="text-muted-foreground"> · {row.typeName}</span>}
          {feature && <span className="font-mono text-xs font-normal text-muted-foreground"> {feature}</span>}
        </span>
        {doc?.changesRequested && (
          <Badge variant="destructive" className="ml-2">
            Modifiche richieste
          </Badge>
        )}
        {meta &&
          (main ? (
            <span className="block text-xs text-muted-foreground">{meta}</span>
          ) : (
            <span className="text-xs text-muted-foreground"> · {meta}</span>
          ))}
        {doc?.changesRequested && (
          <span className="block">
            <span className="text-destructive">{doc.changesRequested.by}:</span>{" "}
            {doc.changesRequested.reason || "nessun motivo indicato."}
          </span>
        )}
      </span>
      {doc && row.questions && <Questions doc={doc} />}
      {row.deadline && (
        <span className={cn("text-xs text-muted-foreground", row.overdue && "font-medium text-destructive")}>
          scadenza {formatDate(row.deadline)}
          {row.overdue ? ", scaduta" : ""}
        </span>
      )}
      {main ? (
        <span className={buttonVariants({ size: "sm" })}>{doc ? "Apri documento" : "Apri il passo"}</span>
      ) : (
        <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      )}
    </Link>
  );
}

// Le D[N] del documento che aspettano qualcosa: "5 domande aperte", "1 da applicare".
function Questions({ doc }: { doc: MapDoc }) {
  const count = (status: QuestionStatus) => doc.questions.filter((q) => statusOf(q) === status).length;
  const [open, wrong, toApply] = [count("aperta"), count("da_correggere"), count("da_applicare")];
  const item = "inline-flex items-center gap-1 text-xs";
  return (
    <>
      {open > 0 && (
        <span className={item}>
          <MessageCircleQuestionMark aria-hidden className="size-3.5" />
          {open === 1 ? "1 domanda aperta" : `${open} domande aperte`}
        </span>
      )}
      {wrong > 0 && (
        <span className={cn(item, "text-destructive")}>
          <CircleAlert aria-hidden className="size-3.5" />
          {wrong} da correggere
        </span>
      )}
      {toApply > 0 && (
        <span className={cn(item, "text-primary")}>
          <Check aria-hidden className="size-3.5" />
          {toApply} da applicare
        </span>
      )}
    </>
  );
}

// "Marco Rinaldi" → "MR", "AF" → "AF", "Designer" → "DE".
const initials = (name: string) => {
  const words = name.split(/[\s@.]+/).filter(Boolean);
  return (words.length > 1 ? words.slice(0, 2).map((w) => w[0]).join("") : name.slice(0, 2)).toUpperCase();
};

// Cerchio con le iniziali di una persona; tratteggiato per un ruolo che nel team non ha nessuno.
function Avatar({ name, dashed = false }: { name: string; dashed?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium",
        dashed ? "border border-dashed text-muted-foreground" : "bg-muted",
      )}
    >
      {initials(name)}
    </span>
  );
}

const asideRow = "flex gap-2.5 rounded-lg px-2.5 py-2 text-sm hover:bg-muted";

// Colonna destra: un intervento che aspetta altri, o un documento dell'utente che aspetta chi approva.
function WaitingRow({ item }: { item: WaitingItem }) {
  const { project, phase, next, doc, turn } = item;
  // "Marco Rinaldi (PM)" → "Marco Rinaldi".
  const person = turn?.people[0]?.replace(/ \(.*\)$/, "");
  const role = turn?.roles[0];
  return (
    <Link href={doc?.href ?? percorsoHref(project)} className={asideRow}>
      {person ? <Avatar name={person} /> : role ? <Avatar name={role} dashed /> : <CircleCheck aria-hidden className="size-7 shrink-0 p-1.5 text-muted-foreground" />}
      <span className="flex min-w-0 flex-1 flex-col">
        <span>
          {doc ? item.typeName : next ? next.name : "Percorso completo"}
          {doc?.feature && <span className="font-mono text-xs text-muted-foreground"> {doc.feature}</span>}
        </span>
        {turn && (
          <span className="text-xs text-muted-foreground">
            {doc ? `lo approva ${whoOf(turn)}` : `tocca ${toWhom(whoOf(turn))}`}
          </span>
        )}
        <span className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
          {projectCode(project)}
          <PhaseBar phase={phase} />
        </span>
      </span>
    </Link>
  );
}

// Colonna destra: l'ultima cosa successa a un documento, chi l'ha fatta e quando.
function ActivityRow({ item }: { item: ActivityItem }) {
  const { project, doc, typeName, kind, author, mine, at } = item;
  return (
    <Link href={doc.href} title={fullDateTime(at)} className={asideRow}>
      <Avatar name={author} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span>
          {typeName}
          {doc.feature && <span className="font-mono text-xs text-muted-foreground"> {doc.feature}</span>}
        </span>
        <span className="text-xs text-muted-foreground">
          {NOTIFICATION_LABELS[kind as NotificationKind] ?? "Aggiornato"} · {mine ? "tu" : author}
        </span>
        <span className="text-xs text-muted-foreground">
          <span className="font-mono">{project.code}</span> · {timeAgo(at)}
        </span>
      </span>
    </Link>
  );
}

// Percorso del progetto aperto sull'intervento del gruppo.
const percorsoHref = (project: WorkProject) =>
  `/progetti/${project.id}${project.intervention ? `?intervento=${project.intervention}` : ""}`;

// Percorso con la fase del passo isolata e in vista.
const stepHref = (project: WorkProject, phase: number) =>
  `/progetti/${project.id}?${project.intervention ? `intervento=${project.intervention}&` : ""}fase=${phase}#fase-${phase}`;
