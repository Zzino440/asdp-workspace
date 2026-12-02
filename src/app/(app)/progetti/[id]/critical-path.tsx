"use client";

import { type PointerEvent, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ChevronRight, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { DocumentStateBadge } from "@/components/document-state-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  maxDays,
  overrideKey,
  planDay,
  planLastDay,
  type PlanModel,
  type ScheduledPlan,
  type ScheduledStep,
  schedulePlans,
} from "@/lib/critical-path";
import { NATURE_LABELS } from "@/lib/labels";
import { saveFeatureWork, saveStepPlans, setDocumentTypeSkipped, setFeatureWorkDates } from "../actions";

// Scheda Percorso critico: schede degli interventi, catena critica, piano a barre e pannello del
// passo (documenti e, in fondo a ogni Feature, lo sviluppo). Le durate cambiate qui sono una bozza (si prova «cosa succede se») finché non si salva; le
// date le ricalcola schedulePlans, lo stesso del server.

const COLUMNS = "grid grid-cols-[18rem_4.5rem_6.5rem_minmax(26rem,1fr)] items-center";

const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("it-IT", { day: "numeric", month: "short", timeZone: "UTC" });
const daysLabel = (n: number) => (n === 1 ? "1 giorno" : `${n} giorni`);
const stepLabel = (s: Pick<ScheduledStep, "code" | "feature" | "work" | "name">) =>
  [s.work ? s.name : s.code, s.feature].filter(Boolean).join(" · ");
const deltaLabel = (delay: number | null) =>
  delay === null ? "—" : delay > 0 ? `${daysLabel(delay)} oltre` : delay < 0 ? `${daysLabel(-delay)} di margine` : "In linea";

export function CriticalPath({
  projectId,
  model,
  selected,
  canEdit,
  canSkip,
}: {
  projectId: string;
  model: PlanModel;
  selected: string;
  canEdit: boolean;
  canSkip: boolean;
}) {
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [frozen, setFrozen] = useState<{ from: number; to: number } | null>(null);
  const [pending, startTransition] = useTransition();
  const drag = useRef<{ key: string; x: number; days: number; px: number } | null>(null);

  const plans = useMemo(() => schedulePlans(model, draft), [model, draft]);
  const plan = plans.find((p) => p.intervention.code === selected) ?? plans[0];
  const iv = plan.intervention;
  const editable = canEdit && !iv.closed;
  const dirty = Object.keys(draft).length > 0;
  const step = plan.steps.find((s) => s.id === picked[iv.code]) ?? plan.steps.find((s) => s.critical) ?? plan.steps[0] ?? null;
  const byId = new Map(plan.steps.map((s) => [s.id, s]));

  // Asse in giorni lavorativi, a blocchi di cinque; fermo mentre si trascina una barra.
  const axis = frozen ?? {
    from: Math.floor(Math.min(iv.start, ...plan.steps.map((s) => s.start)) / 5) * 5,
    to: (Math.ceil(Math.max(plan.end, iv.due ?? 0, iv.docsDue ?? 0, model.today + 1, ...plan.steps.map((s) => s.lateEnd)) / 5) + 1) * 5,
  };
  const span = axis.to - axis.from;
  const left = (x: number) => `${((x - axis.from) / span) * 100}%`;
  const width = (length: number) => `${(length / span) * 100}%`;
  const ticks = Array.from({ length: span / 5 }, (_, i) => axis.from + i * 5);

  const setDays = (s: ScheduledStep, value: number) => {
    const key = overrideKey(iv.code, s.id);
    const days = Math.min(maxDays(s), Math.max(1, value));
    setDraft((d) => (d[key] === days ? d : { ...d, [key]: days }));
  };

  const save = () =>
    startTransition(async () => {
      for (const p of plans) {
        const changed = p.steps.filter((s) => draft[overrideKey(p.intervention.code, s.id)] !== undefined);
        const rows = changed.filter((s) => !s.work).map((s) => ({ type_code: s.code, feature: s.feature ?? "", days: s.days }));
        const work = changed.filter((s) => s.work).map((s) => ({ feature: s.feature ?? "", days: s.days }));
        const results = [
          rows.length > 0 ? await saveStepPlans(p.intervention.id, rows) : null,
          work.length > 0 ? await saveFeatureWork(p.intervention.id, work) : null,
        ];
        const failed = results.find((r) => r?.error);
        if (failed) {
          toast.error(failed.error);
          return;
        }
      }
      setDraft({});
      toast.success("Piano salvato.");
    });

  const skip = (code: string, skipped: boolean) =>
    startTransition(async () => {
      const result = await setDocumentTypeSkipped(iv.id, code, skipped);
      if (result.error) toast.error(result.error);
    });

  const setWorkDates = (s: ScheduledStep, formData: FormData) =>
    startTransition(async () => {
      const day = (name: string) => String(formData.get(name) ?? "") || null;
      const result = await setFeatureWorkDates(iv.id, s.feature ?? "", { started_on: day("started_on"), done_on: day("done_on") });
      if (result.error) toast.error(result.error);
      else toast.success("Date dello sviluppo registrate.");
    });

  const dragStart = (s: ScheduledStep) => (e: PointerEvent<HTMLSpanElement>) => {
    const track = e.currentTarget.parentElement!.getBoundingClientRect().width;
    drag.current = { key: s.id, x: e.clientX, days: s.days, px: track / span };
    e.currentTarget.setPointerCapture(e.pointerId);
    setFrozen(axis);
  };
  const dragMove = (s: ScheduledStep) => (e: PointerEvent<HTMLSpanElement>) => {
    const d = drag.current;
    if (d?.key === s.id) setDays(s, d.days + Math.round((e.clientX - d.x) / d.px));
  };
  const dragEnd = () => {
    drag.current = null;
    setFrozen(null);
  };

  const features = [...new Set(plan.steps.filter((s) => s.perFeature).map((s) => s.feature ?? ""))];
  const groups = [
    { key: "comuni", label: "Passi comuni", meta: null as string | null, critical: false, steps: plan.steps.filter((s) => !s.perFeature) },
    ...features.map((feature) => {
      const steps = plan.steps.filter((s) => s.perFeature && (s.feature ?? "") === feature);
      const open = steps.filter((s) => s.status !== "done");
      const critical = steps.some((s) => s.critical);
      const end = planLastDay(model, Math.max(...steps.map((s) => s.end)));
      return {
        key: feature || "prima",
        label: feature || "Prima Feature",
        meta:
          open.length === 0
            ? "Documenti pronti"
            : `Fine ${shortDate(end)} · ${critical ? "sulla catena critica" : `${daysLabel(Math.min(...open.map((s) => s.float)))} di margine`}`,
        critical,
        steps,
      };
    }),
  ].filter((g) => g.steps.length > 0);

  const chain = plan.steps.filter((s) => s.critical);

  return (
    <div className="flex flex-col gap-6">
      {dirty && (
        // Resta in vista sotto l'intestazione del progetto: le durate si provano più in basso.
        <Alert className="sticky top-[calc(var(--project-header-h)+0.5rem)] z-10">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>Stai provando delle durate: il piano salvato non è cambiato.</span>
            <span className="flex gap-2">
              <Button variant="ghost" onClick={() => setDraft({})} disabled={pending}>
                Ripristina
              </Button>
              <Button onClick={save} disabled={pending}>
                {pending ? "Salvataggio…" : "Salva piano"}
              </Button>
            </span>
          </AlertDescription>
        </Alert>
      )}

      <nav aria-label="Interventi" className="grid gap-4 lg:grid-cols-2">
        {plans
          .filter((p) => !p.intervention.closed || p.intervention.code === iv.code)
          .map((p) => (
            <InterventionCard key={p.intervention.code} projectId={projectId} model={model} plan={p} current={p === plan} />
          ))}
      </nav>

      <ul className="flex flex-col gap-1 text-sm text-muted-foreground empty:hidden">
        {iv.closed && <li>Intervento chiuso: il piano è in sola lettura.</li>}
        {!iv.closed && iv.due === null && (
          <li>
            Manca la fine prevista dell&apos;intervento: senza, lo scostamento non si calcola. Si imposta da «Modifica»
            dell&apos;intervento, nel Percorso.
          </li>
        )}
        {plan.defaults > 0 && (
          <li>
            {plan.defaults === 1 ? "Un passo ha" : `${plan.defaults} passi hanno`} ancora la durata predefinita: nessuno
            l&apos;ha stimata.
          </li>
        )}
        {iv.firstFeatureOnly && (
          <li>Nessuna Feature ha ancora un documento: i passi per Feature valgono per la prima e la fine calcolata è un minimo.</li>
        )}
      </ul>

      {plan.steps.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nessun passo in questo intervento.</p>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-label="Piano dei passi" className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
            <div className="flex flex-col gap-2 border-b p-4">
              <h2 className="text-xs text-muted-foreground">Catena critica di {iv.code}, passi ancora da chiudere</h2>
              {chain.length === 0 ? (
                <p className="text-sm">Tutti i passi sono chiusi.</p>
              ) : (
                <ol className="flex flex-wrap items-center gap-2">
                  {chain.map((s, i) => (
                    <li key={s.id} className="flex items-center gap-2">
                      {s.wait && (
                        <>
                          <Badge variant="outline" className="font-mono">
                            {s.wait.intervention} · {s.wait.code}
                          </Badge>
                          <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
                        </>
                      )}
                      <Badge className="font-mono">{stepLabel(s)}</Badge>
                      {i < chain.length - 1 && <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />}
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[58rem]">
                <div className={cn(COLUMNS, "border-b text-sm font-medium text-muted-foreground")}>
                  <span className="px-4 py-2.5">Passo</span>
                  <span className="px-2 py-2.5">Durata</span>
                  <span className="px-2 py-2.5">Margine</span>
                  <span className="relative block h-9">
                    {ticks.map((t) => (
                      <span key={t} className="absolute top-2.5 pl-1.5 text-xs font-normal whitespace-nowrap" style={{ left: left(t) }}>
                        {shortDate(planDay(model, t))}
                      </span>
                    ))}
                  </span>
                </div>

                {groups.map((g) => (
                  <div key={g.key}>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-muted px-4 py-2">
                      <span className="text-sm font-medium">{g.label}</span>
                      {g.meta && (
                        <span className={cn("ml-auto text-xs", g.critical ? "text-primary" : "text-muted-foreground")}>{g.meta}</span>
                      )}
                    </div>
                    {g.steps.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={s === step}
                        onClick={() => setPicked((p) => ({ ...p, [iv.code]: s.id }))}
                        className={cn(COLUMNS, "w-full border-b text-left text-sm last:border-b-0 hover:bg-muted/50", s === step && "bg-accent hover:bg-accent")}
                      >
                        <span className="flex min-w-0 flex-col gap-1 px-4 py-2">
                          <span className="flex min-w-0 items-center gap-2">
                            {!s.work && <span className="font-mono text-[13px] text-muted-foreground">{s.code}</span>}
                            <span className="truncate">{s.name}</span>
                          </span>
                          <span className="flex items-center gap-2 text-xs whitespace-nowrap text-muted-foreground">
                            <StepState step={s} />
                            {s.wait ? (
                              <span className="truncate text-foreground">
                                Attende {s.wait.code} di {s.wait.intervention}
                              </span>
                            ) : s.owner ? (
                              <span className="truncate">Nel piano di {s.owner}</span>
                            ) : s.status !== "done" && !s.estimated ? (
                              <span className="truncate">Durata predefinita</span>
                            ) : (
                              <span className="truncate">{s.who}</span>
                            )}
                          </span>
                        </span>
                        <span className="px-2">{s.owner || s.unknownDates ? "—" : `${s.status === "done" ? s.end - s.start : s.days} g`}</span>
                        <span className={cn("px-2", s.critical ? "font-medium text-primary" : "text-muted-foreground")}>
                          {s.status === "done"
                            ? s.delay !== null && s.delay > 0
                              ? `Fatto +${s.delay} g`
                              : "Fatto"
                            : s.owner
                              ? `Di ${s.owner}`
                              : s.critical
                                ? "Critico"
                                : `${s.float} g`}
                        </span>
                        <span className="relative block h-14 overflow-hidden">
                          {ticks.map((t) => (
                            <span key={t} className="absolute inset-y-0 border-l border-border/60" style={{ left: left(t) }} />
                          ))}
                          {s.wait && (
                            <span
                              className="absolute top-1/2 border-t-2 border-dotted border-muted-foreground"
                              style={{ left: left(s.wait.from), width: width(s.wait.until - s.wait.from) }}
                            />
                          )}
                          {s.status !== "done" && !s.owner && s.float > 0 && (
                            <span
                              className="absolute top-1/2 h-4 -translate-y-1/2 rounded-r-sm border border-l-0 border-dashed border-muted-foreground"
                              style={{ left: left(s.end), width: width(s.float) }}
                            />
                          )}
                          {!s.unknownDates && (
                            <span
                              className={cn(
                                "absolute top-1/2 h-5 -translate-y-1/2 rounded-sm border",
                                s.status === "done"
                                  ? "border-(--state-approved-border) bg-(--state-approved)"
                                  : s.owner
                                    ? "border-dashed border-muted-foreground"
                                    : s.critical
                                      ? "border-primary bg-primary"
                                      : "border-secondary bg-secondary",
                              )}
                              style={{ left: left(s.start), width: width(s.end - s.start) }}
                            />
                          )}
                          {editable && s.editable && (
                            <span
                              onPointerDown={dragStart(s)}
                              onPointerMove={dragMove(s)}
                              onPointerUp={dragEnd}
                              onPointerCancel={dragEnd}
                              title="Trascina per cambiare la durata"
                              className="absolute top-1/2 flex h-8 w-4 -translate-x-3.5 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center"
                              style={{ left: left(s.end) }}
                            >
                              <span className={cn("h-3 w-1 rounded-full", s.critical ? "bg-primary-foreground" : "bg-foreground")} />
                            </span>
                          )}
                          <span className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: left(model.today) }} />
                          {iv.docsDue !== null && (
                            <span className="absolute inset-y-0 border-l-2 border-dotted border-foreground/60" style={{ left: left(iv.docsDue) }} />
                          )}
                          {iv.due !== null && (
                            <span className="absolute inset-y-0 border-l-2 border-dashed border-destructive" style={{ left: left(iv.due) }} />
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <ul className="flex flex-wrap gap-x-6 gap-y-2 border-t px-4 py-3 text-xs text-muted-foreground">
              <Legend swatch="h-2.5 w-6 rounded-sm border border-(--state-approved-border) bg-(--state-approved)" label="Fatto, date reali" />
              <Legend swatch="h-2.5 w-6 rounded-sm bg-primary" label="Passo critico" />
              <Legend swatch="h-2.5 w-6 rounded-sm bg-secondary" label="Passo con margine" />
              <Legend swatch="h-2.5 w-6 rounded-sm border border-dashed border-muted-foreground" label="Margine, o passo di un altro intervento" />
              <Legend swatch="w-6 border-t-2 border-dotted border-muted-foreground" label="Attesa di un altro intervento" />
              <Legend swatch="h-3.5 w-0.5 bg-foreground" label={`Oggi, ${shortDate(planDay(model, model.today))}`} />
              <Legend swatch="h-3.5 border-l-2 border-dotted border-foreground/60" label="Documenti pronti entro" />
              <Legend swatch="h-3.5 border-l-2 border-dashed border-destructive" label="Fine prevista dell'intervento" />
            </ul>

            {iv.skipped.length > 0 && (
              <ul className="flex flex-col gap-1 border-t px-4 py-3 text-sm text-muted-foreground">
                {iv.skipped.map((t) => (
                  <li key={t.code} className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[13px]">{t.code}</span>
                    <span>{t.name}: non serve in questo intervento, fuori dal piano.</span>
                    {canSkip && !iv.closed && (
                      <Button variant="ghost" size="xs" onClick={() => skip(t.code, false)} disabled={pending}>
                        Ripristina
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {step && (
            <aside aria-label="Dettaglio del passo" className="flex flex-col gap-4 rounded-xl border bg-card p-4 text-sm">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-[13px] text-muted-foreground">
                  {iv.code} · {stepLabel(step)}
                </span>
                <h3 className="text-base font-medium">{step.name}</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <StepState step={step} />
                  {step.who && <span className="text-muted-foreground">{step.who}</span>}
                </div>
                {step.href && (
                  <Link href={step.href} className="text-primary hover:underline">
                    Apri il documento
                  </Link>
                )}
              </div>

              {step.status === "done" || step.owner ? (
                <div className="flex flex-col gap-1">
                  <span className="font-medium">{step.owner ? "Durata" : "Durata reale"}</span>
                  <span className="text-2xl font-medium">{step.unknownDates ? "Non nota" : `${daysLabel(step.end - step.start)} lavorativi`}</span>
                  {!step.owner && step.estimated && <span className="text-muted-foreground">Pianificati: {daysLabel(step.days)}</span>}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <span className="font-medium">Durata prevista</span>
                  <div className="flex items-center gap-2">
                    {editable && (
                      <Button variant="outline" size="icon" aria-label="Un giorno in meno" onClick={() => setDays(step, step.days - 1)}>
                        <Minus />
                      </Button>
                    )}
                    <span className="min-w-10 text-center text-2xl font-medium">{step.days}</span>
                    {editable && (
                      <Button variant="outline" size="icon" aria-label="Un giorno in più" onClick={() => setDays(step, step.days + 1)}>
                        <Plus />
                      </Button>
                    )}
                    <span className="text-muted-foreground">giorni lavorativi</span>
                  </div>
                  {!step.estimated && <span className="text-xs text-muted-foreground">Durata predefinita: nessuno l&apos;ha ancora stimata.</span>}
                </div>
              )}

              <p className={cn("rounded-lg bg-muted p-3", step.critical ? "text-primary" : "text-muted-foreground")}>{stepNote(model, step)}</p>

              {step.work && editable && (
                // Lo sviluppo non è un documento: inizio e fine li segna a mano chi gestisce l'intervento.
                <form
                  key={`${iv.code}-${step.id}-${step.workDates?.started}-${step.workDates?.done}`}
                  action={(formData) => setWorkDates(step, formData)}
                  className="flex flex-col gap-3 border-t pt-4"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="work-started">Iniziato il</Label>
                      <Input id="work-started" name="started_on" type="date" defaultValue={step.workDates?.started ?? ""} />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="work-done">Finito il</Label>
                      <Input id="work-done" name="done_on" type="date" defaultValue={step.workDates?.done ?? ""} />
                    </div>
                  </div>
                  <Button type="submit" variant="outline" disabled={pending} className="self-start">
                    Registra le date
                  </Button>
                </form>
              )}

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Fact label={step.status === "todo" ? "Inizio previsto" : "Inizio reale"} value={step.unknownDates ? "—" : shortDate(planDay(model, step.start))} />
                <Fact label={step.status === "done" ? "Fine reale" : "Fine prevista"} value={step.unknownDates ? "—" : shortDate(planLastDay(model, step.end))} />
                <Fact label="Fine al più tardi" value={step.status === "done" || step.owner ? "—" : shortDate(planLastDay(model, step.lateEnd))} />
                <Fact label="Margine" value={step.status === "done" || step.owner ? "—" : step.critical ? "Nessuno" : daysLabel(step.float)} />
              </dl>
              {step.deadline && step.deadline !== planLastDay(model, step.end) && (
                <p className="text-xs text-muted-foreground">
                  Scadenza scritta nel documento: {shortDate(step.deadline)}
                  {step.deadline < planLastDay(model, step.end) ? ", prima della fine prevista." : "."}
                </p>
              )}

              <StepList
                title="Prima servono"
                empty="Nessun prerequisito"
                steps={step.deps.flatMap((d) => byId.get(d) ?? [])}
                extra={(s) => (s.owner ? ` (nel piano di ${s.owner})` : "")}
              />
              <StepList title="Sblocca" empty="Nessun passo successivo" steps={step.unlocks.flatMap((d) => byId.get(d) ?? [])} />

              {canSkip && !iv.closed && step.canSkip && (
                <Button variant="outline" onClick={() => skip(step.code, true)} disabled={pending} className="self-start">
                  Non serve in questo intervento
                </Button>
              )}
            </aside>
          )}
        </div>
      )}
    </div>
  );
}

function stepNote(model: PlanModel, s: ScheduledStep) {
  if (s.owner) return `Documento di prodotto: lo chiude ${s.owner}, qui è solo un'attesa. La durata si cambia nel piano di ${s.owner}.`;
  if (s.work && s.status === "todo" && !s.wait)
    return `${s.critical ? "Sul percorso critico. " : ""}Lo sviluppo non è un documento: quando parte e quando finisce si segna qui sotto.`;
  if (s.status === "done") {
    if (s.unknownDates) return "Fatto, ma senza date: non è passato dall'app. Non conta nel ritardo.";
    const end = shortDate(planLastDay(model, s.end));
    return s.delay !== null && s.delay > 0
      ? `Chiuso il ${end}, ${daysLabel(s.delay)} oltre il piano.`
      : `Chiuso il ${end}${s.delay !== null ? ", nei tempi previsti" : ""}.`;
  }
  if (s.wait)
    return `Fermo fino al ${shortDate(planDay(model, s.wait.until))}: attende ${s.wait.code} di ${s.wait.intervention}, lo stesso documento di prodotto.`;
  if (s.critical) return "Sul percorso critico: ogni giorno in più sposta la fine prevista.";
  return `Può slittare di ${daysLabel(s.float)} senza spostare la fine prevista.`;
}

function InterventionCard({ projectId, model, plan, current }: { projectId: string; model: PlanModel; plan: ScheduledPlan; current: boolean }) {
  const iv = plan.intervention;
  const open = plan.steps.filter((s) => s.status !== "done" && !s.owner).length;
  const wait = plan.steps.find((s) => s.critical && s.wait)?.wait;
  return (
    <Link
      href={`/progetti/${projectId}/percorso-critico?intervento=${iv.code}`}
      scroll={false}
      aria-current={current ? "page" : undefined}
      className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 hover:bg-muted/50", current && "border-primary ring-1 ring-primary")}
    >
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[13px]">{iv.code}</span>
        <span className="text-base font-medium">{iv.name}</span>
        <Badge variant="secondary">{NATURE_LABELS[iv.nature] ?? iv.nature}</Badge>
        {iv.closed && <Badge variant="outline">Chiuso</Badge>}
      </span>
      <span className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        <Stat label="Fine calcolata" value={shortDate(planLastDay(model, plan.end))} />
        <Stat label="Fine prevista" value={iv.dueDate ? shortDate(iv.dueDate) : "Non impostata"} />
        <Stat label="Scostamento" value={deltaLabel(plan.delay)} alert={plan.delay !== null && plan.delay > 0} />
        <Stat label="Passi critici" value={`${plan.critical.length} di ${open} da fare`} />
      </span>
      <span className="text-xs text-muted-foreground">
        {[
          `Documenti pronti il ${shortDate(planLastDay(model, plan.docsEnd))}${
            iv.docsDue === null
              ? ""
              : plan.docsEnd > iv.docsDue
                ? `, ${daysLabel(plan.docsEnd - iv.docsDue)} oltre il traguardo del ${shortDate(iv.docsDueDate!)}`
                : `, entro il traguardo del ${shortDate(iv.docsDueDate!)}`
          }.`,
          plan.slip > 0 ? `Ritardo accumulato sui passi fatti: ${daysLabel(plan.slip)}.` : null,
          wait ? `Attende ${wait.code} di ${wait.intervention}.` : null,
        ]
          .filter(Boolean)
          .join(" ")}
      </span>
    </Link>
  );
}

// Stato del passo: quello del documento, «Da rivedere» per un documento di prodotto, o quello dello
// sviluppo (che non ha un frontespizio).
function StepState({ step }: { step: ScheduledStep }) {
  if (step.review) return <Badge variant="outline">Da rivedere</Badge>;
  if (step.work && step.status === "done") return <Badge variant="secondary">Fatto</Badge>;
  return <DocumentStateBadge state={step.state ?? "Da fare"} />;
}

function Stat({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <span className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={cn("font-medium", alert && "text-destructive")}>{value}</span>
    </span>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className={swatch} aria-hidden />
      {label}
    </li>
  );
}

function StepList({
  title,
  empty,
  steps,
  extra,
}: {
  title: string;
  empty: string;
  steps: ScheduledStep[];
  extra?: (s: ScheduledStep) => string;
}) {
  return (
    <div className="flex flex-col gap-2 border-t pt-4">
      <span className="font-medium">{title}</span>
      {steps.length === 0 && <span className="text-muted-foreground">{empty}</span>}
      {steps.map((s) => (
        <span key={s.id} className="flex items-baseline gap-2">
          <span className="shrink-0 font-mono text-[13px] text-muted-foreground">{stepLabel(s)}</span>
          <span>
            {s.name}
            {extra?.(s)}
          </span>
        </span>
      ))}
    </div>
  );
}
