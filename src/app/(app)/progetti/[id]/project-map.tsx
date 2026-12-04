"use client";

import { type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Check, ChevronDown, ChevronRight, MoreHorizontal, Search } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { setDocumentTypeSkipped } from "../actions";
import { DocumentStateBadge } from "@/components/document-state-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { PHASES } from "@/lib/labels";
import { guidaHref, guidaHrefForType } from "@/lib/guida";
import { isDone, isOverdue } from "@/lib/document-status";
import { answersPrompt, coherencePrompt, stepPrompt } from "@/lib/prompts";
import { QUESTION_DOT, QUESTION_STATUS_LABEL, statusOf, type QuestionStatus } from "@/lib/questions";
import { stepId } from "@/lib/critical-path";
import { type MapDoc, type MapType, type MissingType, type NextStep, type Percorso, stepTitle } from "@/lib/percorso";
import type { StepTurn } from "@/lib/turn";
import { PhaseChangeButton } from "./advance-phase";
import { CopyPromptButton } from "./copy-prompt-button";

type ProjectInfo = {
  code: string;
  nature: string;
  teams: boolean;
  // Cartella con le trascrizioni delle riunioni, se ne contiene: entra nel prompt di T0.1 e P1.3.
  meetings: string | null;
  intervention: { id: string; code: string; name: string } | null;
  // Più interventi nel progetto: il codice compare nel Prossimo passo.
  many: boolean;
  // Admin o PM su un intervento aperto: «Non serve in questo intervento» e «Ripristina».
  canSkip: boolean;
  // Passi sulla catena critica dell'intervento (stepId di src/lib/critical-path.ts): etichetta «Critico».
  critical: string[];
  // Storie di ogni Feature nello strumento di PM del progetto; null se non c'è o non si legge.
  stories: ProjectStories | null;
};
export type ProjectStories = {
  tool: string;
  features: Record<string, { todo: number; doing: number; done: number; url: string | null }>;
};

// Colore del pallino di un documento: i token --state-* del frontespizio.
const DOT: Record<string, string> = {
  "Da fare": "bg-(--state-todo-border)",
  "In corso": "bg-(--state-progress-border)",
  Completo: "bg-(--state-complete-border)",
  Approvato: "bg-(--state-approved-border)",
};

// Link di aiuto verso la Guida: discreti, il primary resta al Prossimo passo (DESIGN.md, Colori).
const HELP_LINK = "text-muted-foreground underline underline-offset-3 hover:text-foreground";

// Percorso del progetto come timeline: tutte le fasi in un elenco, aperte quelle dove c'è lavoro
// adesso (Prossimo passo, passo anticipabile, documenti già creati), chiuse le altre (con i pallini
// di stato dei documenti).
export function ProjectMap({
  isAdmin,
  advance,
  project,
  currentPhase,
  types,
  phases,
  behindPhase,
  otherFiles,
  next,
  goal,
  parallel,
  turn,
  behind,
  initialPhase,
}: {
  // Fase da isolare all'ingresso (link «Apri il passo» della Dashboard); null = tutte.
  initialPhase: number | null;
  isAdmin: boolean;
  // Fase corrente completa e utente admin, PM o TL: «Passa alla Fase N+1» nel Prossimo passo.
  advance: boolean;
  project: ProjectInfo;
  currentPhase: number;
  types: MapType[];
  phases: Percorso["phases"];
  // Prima fase precedente con documenti non pronti.
  behindPhase: number | null;
  otherFiles: MapDoc[];
  next: NextStep | null;
  // Passo della fase attuale a cui porta il Prossimo passo, quando questo è un suo prerequisito.
  goal: NextStep | null;
  parallel: NextStep[];
  turn: StepTurn | null;
  behind: number;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const search = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(
    () =>
      new Set(
        phases
          .filter((p) => !p.done && (p.started || p.n === next?.phase || parallel.some((s) => s.phase === p.n)))
          .map((p) => p.n),
      ),
  );
  const toggle = (n: number) =>
    setOpen((current) => {
      const updated = new Set(current);
      if (updated.has(n)) updated.delete(n);
      else updated.add(n);
      return updated;
    });

  // "/" porta sulla ricerca, come in molte app; non mentre si scrive in un campo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key !== "/" || target.closest("input, textarea, [contenteditable=true]")) return;
      e.preventDefault();
      search.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Fase isolata: nella lista resta solo lei, aperta. La scelgono lo stepper, «Mostra» e «Serve prima»;
  // null = tutte le fasi. Non sta nell'URL: `fase` vale solo all'ingresso.
  const [only, setOnly] = useState<number | null>(initialPhase);
  const showPhase = (n: number) => {
    setOnly(n);
    // Scorre solo se la fase è fuori vista (es. «Serve prima» cliccato più in basso).
    requestAnimationFrame(() =>
      document.getElementById(`fase-${n}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
    );
  };
  const ready =
    advance && project.intervention ? <PhaseReady interventionId={project.intervention.id} phase={currentPhase} /> : null;

  return (
    <div className="flex flex-col gap-5">
      {next ? <NextStepCard project={project} next={next} goal={goal} turn={turn} ready={ready} /> : ready}
      {parallel.length > 0 && <ParallelSteps project={project} steps={parallel} />}
      {behind > 0 && (
        <Alert>
          <AlertDescription className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="flex-1">
              {behind === 1
                ? "1 documento delle fasi precedenti è ancora da fare: resta nel percorso."
                : `${behind} documenti delle fasi precedenti sono ancora da fare: restano nel percorso.`}
            </span>
            {/* Solo admin: riportare l'intervento alla fase rimasta indietro (es. approvazione revocata). */}
            {isAdmin && behindPhase !== null && project.intervention && (
              <PhaseChangeButton interventionId={project.intervention.id} from={currentPhase} to={behindPhase} look="link" />
            )}
            {behindPhase !== null && (
              <Button variant="outline" size="sm" onClick={() => showPhase(behindPhase)}>
                Mostra
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Da qui in giù tutto il percorso: titolo con la ricerca, stepper, fasi. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-sm font-medium">Fasi e documenti</h2>
        {/* Con almeno due documenti c'è qualcosa da confrontare. */}
        {types.reduce((n, t) => n + t.docs.length, 0) > 1 && (
          <span className="sm:ml-auto">
            <CopyPromptButton prompt={coherencePrompt(project)} label="Controlla la coerenza" variant="ghost" />
          </span>
        )}
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setQuery("")}
            placeholder="Cerca un documento"
            className="pr-8 pl-8"
          />
          <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border px-1.5 font-mono text-xs text-muted-foreground">
            /
          </kbd>
        </div>
      </div>

      {q ? (
        <SearchResults types={types} otherFiles={otherFiles} q={q} />
      ) : (
        <>
          {/* Stepper: avanzamento di ogni fase e dove si agisce (Prossimo passo); fisso sotto l'intestazione,
              un clic isola la fase nella lista, un secondo clic torna a tutte. */}
          <nav aria-label="Fasi del percorso" className="sticky top-(--project-header-h) z-10 border-b border-border bg-background py-2">
            <ol className="flex items-center gap-1">
              {project.many && project.intervention && (
                <li
                  className="shrink-0 pr-1 font-mono text-xs text-muted-foreground"
                  title={`Intervento ${project.intervention.code} · ${project.intervention.name}`}
                >
                  {project.intervention.code}
                </li>
              )}
              {PHASES.map((phase) => {
                const p = phases[phase.n];
                // Evidenza sulla fase dove si agisce; senza Prossimo passo, sulla fase dell'intervento.
                const active = phase.n === (next?.phase ?? currentPhase);
                const isNext = phase.n === next?.phase;
                const label = isNext
                  ? "Prossimo passo"
                  : parallel.some((s) => s.phase === phase.n)
                    ? "anticipabile"
                    : phase.n === currentPhase
                      ? advance
                        ? "fase intervento · può avanzare"
                        : "fase intervento"
                      : null;
                return (
                  <li key={phase.n} className="flex min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => (only === phase.n ? setOnly(null) : showPhase(phase.n))}
                      aria-current={active ? "step" : undefined}
                      aria-pressed={only === phase.n}
                      title={`Fase ${phase.n} · ${phase.name}`}
                      className={cn(
                        "flex min-w-0 flex-1 flex-col gap-1.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted",
                        // Un solo fondo evidenziato: la fase isolata, altrimenti quella dove si agisce.
                        (only === null ? active : only === phase.n) ? "bg-muted font-medium" : "text-muted-foreground",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <PhaseBadge n={phase.n} done={p.done} started={p.started} next={isNext} />
                        {/* Nome su più righe invece che troncato. */}
                        <span className="hidden leading-tight lg:inline">{phase.name}</span>
                      </span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                        <span
                          className={cn(
                            "block h-full rounded-full",
                            p.done
                              ? "bg-(--state-approved-border)"
                              : isNext
                                ? "bg-primary"
                                : "bg-(--state-progress-border)",
                          )}
                          style={{ width: `${p.expected > 0 ? (p.ready / p.expected) * 100 : 0}%` }}
                        />
                      </span>
                      <span className="hidden flex-wrap gap-x-1.5 text-xs font-normal text-muted-foreground sm:flex">
                        {p.expected > 0 && <span>{p.ready}/{p.expected} pronti</span>}
                        {label && <span className={cn(isNext && "text-primary")}>{label}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {only !== null && (
            <Button variant="ghost" size="sm" className="self-start" onClick={() => setOnly(null)}>
              Mostra tutte le fasi
            </Button>
          )}

          <ol className="flex flex-col gap-3">
            {PHASES.filter((phase) => only === null || phase.n === only).map((phase) => {
              const p = phases[phase.n];
              const done = p.done;
              const phaseTypes = p.types;
              // La fase isolata è sempre aperta: non c'è nulla da chiudere.
              const isOpen = only !== null || open.has(phase.n);
              return (
                <li
                  key={phase.n}
                  id={`fase-${phase.n}`}
                  // Margine di scorrimento: intestazione del progetto più stepper, entrambi fissi.
                  className="scroll-mt-[calc(var(--project-header-h)+7rem)] rounded-lg border border-border"
                >
                  <div className="flex items-center gap-3 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggle(phase.n)}
                      aria-expanded={isOpen}
                      disabled={only !== null}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <PhaseBadge n={phase.n} done={done} started={p.started} />
                      <span className={cn("truncate font-medium", phase.n > currentPhase && "text-muted-foreground")}>
                        Fase {phase.n} · {phase.name}
                      </span>
                      {phase.n === currentPhase && <span className="shrink-0 text-xs text-primary">fase intervento</span>}
                      <span className="ml-auto flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                        {!isOpen && (
                          <span className="flex gap-1" aria-hidden>
                            {phaseTypes
                              .flatMap((t) => t.docs)
                              .map((d) => (
                                <span
                                  key={d.path}
                                  className={cn("size-2 rounded-full", DOT[d.state ?? ""] ?? "bg-muted-foreground")}
                                />
                              ))}
                          </span>
                        )}
                        {p.expected > 0 && `${p.ready}/${p.expected}`}
                        {only === null && (isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />)}
                      </span>
                    </button>
                    <Link
                      href={guidaHref(`fase-${phase.n}`)}
                      className={cn("hidden shrink-0 text-xs sm:inline", HELP_LINK)}
                    >
                      Cosa si fa
                    </Link>
                  </div>
                  {isOpen && (
                    <PhaseDocs
                      project={project}
                      phase={p}
                      openFeature={next?.feature ?? null}
                      showPhase={showPhase}
                    />
                  )}
                </li>
              );
            })}
          </ol>

          {only === null && otherFiles.length > 0 && (
            <details className="rounded-lg border border-border">
              <summary className="cursor-pointer px-4 py-3 text-sm text-muted-foreground">
                Altri file nella cartella del progetto ({otherFiles.length})
              </summary>
              <ul className="divide-y divide-border border-t border-border">
                {otherFiles.map((d) => (
                  <li key={d.path}>
                    <DocRow doc={d} name={d.title} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}

// Cerchio con il numero della fase: verde con la spunta se completa, primary se c'è il Prossimo passo,
// blu se avviata.
function PhaseBadge({ n, done, started, next }: { n: number; done: boolean; started: boolean; next?: boolean }) {
  return (
    <span
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
        done
          ? "border-(--state-approved-border) bg-(--state-approved) text-(--state-approved-foreground)"
          : next
            ? "border-primary bg-primary text-primary-foreground"
            : started
            ? "border-(--state-progress-border) bg-(--state-progress) text-(--state-progress-foreground)"
            : "border-border text-muted-foreground",
      )}
    >
      {done ? <Check className="size-3.5" /> : n}
    </span>
  );
}

// Fase corrente completa: il passo successivo è passare alla fase dopo.
function PhaseReady({ interventionId, phase }: { interventionId: string; phase: number }) {
  return (
    <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      Fase {phase} · {PHASES[phase].name} completa.
      <PhaseChangeButton interventionId={interventionId} from={phase} to={phase + 1} />
    </span>
  );
}

function NextStepCard({
  project,
  next,
  goal,
  turn,
  ready,
}: {
  project: ProjectInfo;
  next: NextStep;
  goal: NextStep | null;
  turn: StepTurn | null;
  ready: ReactNode;
}) {
  const where = `${project.many && project.intervention ? `${project.intervention.code} · ` : ""}Fase ${next.phase} · ${PHASES[next.phase].name}${next.feature ? ` · Feature ${next.feature}` : ""}`;
  const code = project.intervention?.code;
  const prompt = stepPrompt(project, {
    code: next.code,
    name: next.name,
    skill: next.skill,
    feature: next.feature,
    docPath: next.doc?.path ?? null,
    review: next.review,
  });
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-primary bg-primary/10 p-5 sm:flex-row sm:items-center">
      <div className="flex flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2 text-xs font-medium text-primary">
          Prossimo passo · {where}
          {turn?.mine && <Badge>Tocca a te</Badge>}
          {project.critical.includes(stepId(next.code, next.feature)) && <Badge variant="outline">Critico</Badge>}
        </span>
        <span className="text-lg font-medium">
          {stepTitle(next)}
          {next.review ? ` per ${code}` : ""}
        </span>
        <span className="text-sm text-muted-foreground">
          {next.review ? (
            <>
              È un documento di prodotto, già pronto da un intervento precedente: aggiornalo per questo intervento
              oppure, se non cambia nulla, scegli «Nessuna modifica per {code}» nella pagina del documento.
            </>
          ) : next.doc ? (
            <>
              Il documento è <span className="text-foreground">{next.doc.state ?? "senza stato"}</span>: va portato a
              Completo.
            </>
          ) : (
            <>
              Incolla il prompt in Claude con il plugin asdp: usa la skill <Skill skill={next.skill} />.
            </>
          )}{" "}
          <GuideLink code={next.code} />
        </span>
        {goal && (
          <span className="text-sm text-muted-foreground">
            Serve prima di <span className="text-foreground">{goal.name}</span> (Fase {goal.phase} ·{" "}
            {PHASES[goal.phase].name}).
          </span>
        )}
        {turn && !turn.mine && (
          <span className="text-sm text-muted-foreground">
            {turn.people.length > 0
              ? `Tocca a ${turn.people.join(", ")}.`
              : turn.roles.length > 0
                ? `Tocca a ${turn.roles.join(" o ")}: nessuno nel team ha questo ruolo.`
                : "Nessun ruolo può modificare questo tipo di documento (Amministrazione → Ruoli e permessi)."}
          </span>
        )}
        {next.missing.length > 0 && (
          <span className="text-sm text-muted-foreground">
            Serve prima: <span className="text-foreground">{next.missing.map((m) => m.name).join(", ")}</span>.
          </span>
        )}
        {next.doc?.changesRequested && (
          <span className="text-sm">
            <span className="text-destructive">Modifiche richieste da {next.doc.changesRequested.by}:</span>{" "}
            {next.doc.changesRequested.reason}
          </span>
        )}
        {ready}
      </div>
      <div className="flex flex-wrap gap-2">
        {next.doc && (
          <Link href={next.doc.href} className={buttonVariants()}>
            Apri documento
          </Link>
        )}
        <CopyPromptButton
          prompt={prompt}
          variant={next.doc ? "outline" : "default"}
          label={next.doc ? "Copia prompt" : undefined}
        />
      </div>
    </div>
  );
}

// Passi di fasi successive che si possono anticipare: i loro prerequisiti sono pronti. Non cambiano
// la fase del progetto; il prossimo passo resta quello consigliato.
function ParallelSteps({ project, steps }: { project: ProjectInfo; steps: NextStep[] }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border px-5 py-4">
      <div className="flex flex-col">
        <span className="text-xs font-medium text-muted-foreground">Puoi anticipare</span>
        <span className="text-sm text-muted-foreground">
          I documenti che servono sono già pronti. La fase non cambia.{" "}
          <Link href={guidaHref("percorso")} className={HELP_LINK}>
            Perché
          </Link>
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {steps.map((s) => (
          <li key={`${s.code}-${s.feature ?? ""}`} className="flex flex-wrap items-center gap-3">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">
                {/* La Feature va dopo, come « · Feature F01». */}
                {stepTitle({ ...s, perFeature: false })}
                {s.feature ? ` · Feature ${s.feature}` : ""}
              </span>
              <span className="text-sm text-muted-foreground">
                Fase {s.phase} · {PHASES[s.phase].name}
              </span>
            </div>
            {s.doc ? (
              <Link href={s.doc.href} className={buttonVariants({ variant: "ghost" })}>
                Apri documento
              </Link>
            ) : (
              <CopyPromptButton
                variant="ghost"
                label="Copia prompt"
                prompt={stepPrompt(project, {
                  code: s.code,
                  name: s.name,
                  skill: s.skill,
                  feature: s.feature,
                  docPath: null,
                })}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PhaseDocs({
  project,
  phase,
  openFeature,
  showPhase,
}: {
  project: ProjectInfo;
  phase: Percorso["phases"][number];
  // Feature del Prossimo passo: l'unica aperta all'inizio.
  openFeature: string | null;
  showPhase: (n: number) => void;
}) {
  const { types, features } = phase;
  const single = types.filter((t) => !t.perFeature);
  const perFeature = types.filter((t) => t.perFeature);
  if (types.length === 0) {
    return <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">Nessun documento in questa fase.</p>;
  }
  return (
    <div className="divide-y divide-border border-t border-border">
      {single.length > 0 && (
        <ul className="divide-y divide-border">
          {single.map((t) => (
            <TypeItems key={t.code} project={project} type={t} docs={t.docs} missing={t.missing} feature={null} showPhase={showPhase} />
          ))}
        </ul>
      )}
      {perFeature.length > 0 && features.length === 0 && (
        <p className="px-4 py-3 text-sm text-muted-foreground">
          Per ogni Feature del backlog si preparano: {perFeature.map((t) => t.name).join(", ")}. Nessuna Feature è ancora
          avviata: si parte con <Skill skill={perFeature[0].skill} />. <GuideLink code={perFeature[0].code} />
          <MissingNote missing={perFeature[0].missing} showPhase={showPhase} />
        </p>
      )}
      {features.map((group) => (
        <FeatureGroup
          key={group.feature}
          project={project}
          group={group}
          initialOpen={group.feature === (openFeature ?? "") || features.length === 1}
          showPhase={showPhase}
        />
      ))}
    </div>
  );
}

// Una Feature della fase: riga richiudibile con lo stato dei suoi passi, come l'intestazione di fase.
function FeatureGroup({
  project,
  group,
  initialOpen,
  showPhase,
}: {
  project: ProjectInfo;
  group: Percorso["phases"][number]["features"][number];
  initialOpen: boolean;
  showPhase: (n: number) => void;
}) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const { feature, rows } = group;
  const stories = project.stories?.features[feature];
  return (
    <div>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent"
      >
        {isOpen ? (
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        )}
        <span className="shrink-0 font-medium">{feature ? `Feature ${feature}` : "Senza Feature"}</span>
        {stories && (
          <span className="shrink-0 text-xs text-muted-foreground" title={`Storie in ${project.stories!.tool}`}>
            Storie: {stories.todo} da fare · {stories.doing} in corso · {stories.done} fatte
          </span>
        )}
        <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {rows.map(({ type: t, docs }) => (
            <span key={t.code} className="flex items-center gap-1" title={t.name}>
              <span className="hidden sm:inline">{t.name}</span>
              {docs.length === 0 ? (
                <span className="size-2 rounded-full border border-border" />
              ) : (
                docs.map((d) => (
                  <span key={d.path} className={cn("size-2 rounded-full", DOT[d.state ?? ""] ?? "bg-muted-foreground")} />
                ))
              )}
            </span>
          ))}
          <span className="flex w-10 items-center justify-end gap-1">
            {group.ready === group.expected && group.expected > 0 ? (
              <Check className="size-3.5 text-(--state-approved-foreground)" />
            ) : (
              `${group.ready}/${group.expected}`
            )}
          </span>
        </span>
      </button>
      {isOpen && stories?.url && (
        <p className="border-t border-border py-2 pl-10 pr-4 text-xs text-muted-foreground">
          Stato e sprint delle storie si gestiscono in {project.stories!.tool}.{" "}
          <a href={stories.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
            Apri la Feature in {project.stories!.tool}
          </a>
        </p>
      )}
      {isOpen && (
        <ul className="divide-y divide-border border-t border-border pl-6">
          {rows.map(({ type: t, docs, missing }) => (
            <TypeItems
              key={t.code}
              project={project}
              type={t}
              docs={docs}
              missing={missing}
              feature={feature || null}
              showPhase={showPhase}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function TypeItems({
  project,
  type,
  docs,
  missing,
  feature,
  showPhase,
}: {
  project: ProjectInfo;
  type: MapType;
  docs: MapDoc[];
  // Prerequisiti non ancora pronti per questa riga (il tipo, o il tipo nella Feature).
  missing: MissingType[];
  feature: string | null;
  showPhase: (n: number) => void;
}) {
  if (docs.length === 0) {
    return (
      <li className="flex flex-wrap items-center gap-3 px-4 py-2.5">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="flex flex-wrap items-center gap-2 text-muted-foreground">
            {type.name}
            {type.scope === "prodotto" && <Badge variant="outline">Prodotto</Badge>}
            {type.skipped ? (
              <Badge variant="outline">Saltato</Badge>
            ) : (
              type.optional && <Badge variant="outline">Facoltativo</Badge>
            )}
            {project.critical.includes(stepId(type.code, feature)) && <Badge variant="outline">Critico</Badge>}
          </span>
          <span className="text-xs text-muted-foreground">
            {type.skipped
              ? `Non serve in questo intervento (${[type.skipped.by, formatDate(type.skipped.at.slice(0, 10))].filter(Boolean).join(", ")})`
              : type.optional
                ? "Si crea se serve"
                : "Da creare"}{" "}
            · <GuideLink code={type.code} />
            <MissingNote missing={missing} showPhase={showPhase} />
          </span>
        </div>
        {/* Con prerequisiti mancanti la skill si fermerebbe: niente prompt finché non sono pronti. */}
        {missing.length === 0 && (
          <CopyPromptButton
            variant="ghost"
            label="Copia prompt"
            prompt={stepPrompt(project, { code: type.code, name: type.name, skill: type.skill, feature, docPath: null })}
          />
        )}
        {project.canSkip && project.intervention && type.skipToggle && (
          <SkipMenu interventionId={project.intervention.id} code={type.code} name={type.name} skipped={Boolean(type.skipped)} />
        )}
      </li>
    );
  }
  return docs.map((d) => (
    <li key={d.path}>
      <DocRow
        doc={d}
        name={type.name}
        product={type.scope === "prodotto"}
        critical={!isDone(d) && project.critical.includes(stepId(type.code, feature))}
      />
      {type.pendingReview && (
        <p className="px-4 pb-2.5 text-xs text-primary">
          Da rivedere per {project.intervention?.code}: aggiornalo o conferma «Nessuna modifica» nella pagina del documento.
        </p>
      )}
      <DocQuestions project={project} type={type} doc={d} />
    </li>
  ));
}

function DocRow({ doc, name, product, critical }: { doc: MapDoc; name: string; product?: boolean; critical?: boolean }) {
  const overdue = isOverdue(doc.deadline, doc.state);
  const count = (status: QuestionStatus) => doc.questions.filter((q) => statusOf(q) === status).length;
  const open = count("aperta");
  const answered = count("da_applicare");
  const deferred = count("rimandata");
  const wrong = count("da_correggere");
  return (
    <Link href={doc.href} title={doc.path} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium">{name}</span>
          {product && <Badge variant="outline">Prodotto</Badge>}
          {critical && <Badge variant="outline">Critico</Badge>}
        </span>
        {doc.title !== name && <span className="truncate text-xs text-muted-foreground">{doc.title}</span>}
        {(doc.owner || doc.deadline || doc.questions.length > 0) && (
          <span className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
            {doc.owner && <span>{doc.owner}</span>}
            {doc.deadline && (
              <span className={cn(overdue && "text-destructive")}>
                {overdue ? "Scaduto il" : "Scadenza"} {formatDate(doc.deadline)}
              </span>
            )}
            {open > 0 && <span>{open === 1 ? "1 domanda aperta" : `${open} domande aperte`}</span>}
            {answered > 0 && <span className="text-primary">{answered} con risposta da applicare</span>}
            {wrong > 0 && <span className="text-destructive">{wrong} da correggere</span>}
            {deferred > 0 && <span>{deferred === 1 ? "1 rimandata" : `${deferred} rimandate`}</span>}
          </span>
        )}
      </div>
      {doc.changesRequested && (
        <span className="shrink-0 text-xs text-destructive" title={doc.changesRequested.reason}>
          Modifiche richieste
        </span>
      )}
      {doc.version && <span className="text-xs text-muted-foreground">{doc.version}</span>}
      <DocumentStateBadge state={doc.state} />
      <ChevronRight className="size-4 text-muted-foreground" />
    </Link>
  );
}

function SearchResults({ types, otherFiles, q }: { types: MapType[]; otherFiles: MapDoc[]; q: string }) {
  const hits = [
    ...types.flatMap((t) =>
      t.docs
        .filter((d) => `${t.name} ${t.code} ${d.title} ${d.path}`.toLowerCase().includes(q))
        .map((d) => ({ doc: d, name: t.name, phase: t.phase as number | null })),
    ),
    ...otherFiles
      .filter((d) => `${d.title} ${d.path}`.toLowerCase().includes(q))
      .map((d) => ({ doc: d, name: d.title, phase: null })),
  ];
  if (hits.length === 0) return <p className="text-sm text-muted-foreground">Nessun documento trovato.</p>;
  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {hits.map((h) => (
        <li key={h.doc.path}>
          <div className="px-4 pt-2 text-xs text-muted-foreground">
            {h.phase === null ? "Altri file" : `Fase ${h.phase} · ${PHASES[h.phase].name}`}
          </div>
          <DocRow doc={h.doc} name={h.name} />
        </li>
      ))}
    </ul>
  );
}

// Domande D[N] del documento, sotto la sua riga: aperte o con risposta da applicare rilanciando la skill.
function DocQuestions({ project, type, doc }: { project: ProjectInfo; type: MapType; doc: MapDoc }) {
  if (doc.questions.length === 0) return null;
  const answered = doc.questions.filter((q) => q.answered).length;
  return (
    <details className="px-4 pb-2.5 text-sm">
      <summary className="w-fit cursor-pointer text-xs text-primary">
        Vedi le domande
      </summary>
      <div className="mt-2 flex flex-col gap-2 rounded-md border border-border p-3">
        <ul className="-mx-2 flex flex-col">
          {doc.questions.map((q) => (
            <li key={q.id}>
              <Link
                href={`${doc.href}#${q.id.toLowerCase()}`}
                className="flex items-center gap-2 rounded-md px-2 py-0.5 transition-colors hover:bg-accent"
              >
                <span
                  className={cn("size-2 shrink-0 rounded-full", QUESTION_DOT[statusOf(q)])}
                  title={QUESTION_STATUS_LABEL[statusOf(q)]}
                />
                <span className="w-8 shrink-0 font-mono text-xs leading-5 text-muted-foreground">{q.id}</span>
                <span className="min-w-0 flex-1">{q.title}</span>
                {statusOf(q) !== "aperta" && (
                  <span
                    className={cn(
                      "shrink-0 text-xs",
                      statusOf(q) === "da_applicare"
                        ? "text-primary"
                        : statusOf(q) === "da_correggere"
                          ? "text-destructive"
                          : "text-muted-foreground",
                    )}
                  >
                    {QUESTION_STATUS_LABEL[statusOf(q)]}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {answered > 0 && (
            <CopyPromptButton
              variant="ghost"
              label={answered === 1 ? "Applica la risposta" : `Applica ${answered} risposte`}
              prompt={answersPrompt(project, { name: type.name, skill: type.skill, docPath: doc.path })}
            />
          )}
          <Link href={guidaHref("domande-aperte")} className={HELP_LINK}>
            Come si risponde
          </Link>
        </div>
      </div>
    </details>
  );
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

// "Serve prima: Architettura": i documenti richiesti non ancora pronti, ognuno porta alla sua fase.
function MissingNote({ missing, showPhase }: { missing: MissingType[]; showPhase: (n: number) => void }) {
  if (missing.length === 0) return null;
  return (
    <span className="block text-xs text-muted-foreground">
      Serve prima:{" "}
      {missing.map((m, i) => (
        <span key={m.code}>
          {i > 0 && ", "}
          <button type="button" onClick={() => showPhase(m.phase)} className="text-foreground hover:underline">
            {m.name}
          </button>
        </span>
      ))}
    </span>
  );
}

function GuideLink({ code }: { code: string }) {
  const href = guidaHrefForType(code);
  if (!href) return null;
  return (
    <Link href={href} className={HELP_LINK}>
      Come si fa
    </Link>
  );
}

// Menu «⋯» della riga di un documento che manca: «Non serve in questo intervento» (il tipo vale come
// facoltativo nell'intervento) o «Ripristina nel percorso». Il toast conferma e lascia annullare.
function SkipMenu({ interventionId, code, name, skipped }: { interventionId: string; code: string; name: string; skipped: boolean }) {
  const [pending, startTransition] = useTransition();
  const set = (value: boolean, undo: boolean) =>
    startTransition(async () => {
      const response = await setDocumentTypeSkipped(interventionId, code, value);
      if (response.error) {
        toast.error(response.error);
        return;
      }
      toast.success(
        value ? `${name}: non serve in questo intervento.` : `${name} è di nuovo nel percorso.`,
        undo ? { action: { label: "Annulla", onClick: () => set(!value, false) } } : undefined,
      );
    });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" aria-label={`Azioni per ${name}`} disabled={pending} />}>
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-48">
        <DropdownMenuItem onClick={() => set(!skipped, true)}>
          {skipped ? "Ripristina nel percorso" : "Non serve in questo intervento"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Skill({ skill }: { skill: string }) {
  return <code className="font-mono text-xs text-foreground">/{skill}</code>;
}
