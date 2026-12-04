"use client";

import {
  Fragment,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import { ChevronRight, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { DocumentStateBadge } from "@/components/document-state-badge";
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
import { mondayOf } from "@/lib/workdays";
import { saveFeatureWork, saveStepPlans, setDocumentTypeSkipped, setFeatureWorkDates } from "../actions";

// Scheda Percorso critico: schede degli interventi, catena critica, piano a barre e pannello del
// passo (documenti e, in fondo a ogni Feature, lo sviluppo). Le durate cambiate qui sono una bozza (si prova «cosa succede se») finché non si salva; le
// date le ricalcola schedulePlans, lo stesso del server.

// Colonne Passo, Durata e Margine: ferme mentre il calendario scorre (29rem in tutto).
const FIXED_REM = 29;
const STICKY = ["sticky left-0 z-[1]", "sticky left-[18rem] z-[1]", "sticky left-[22.5rem] z-[1] border-r"];
const ROW_BG = "bg-card group-hover:bg-[color-mix(in_oklab,var(--muted)_50%,var(--card))]";
// Scala in px per giorno lavorativo; sotto le 44 px a settimana le date si sovrappongono.
const MIN_PPD = 2;
const MAX_PPD = 40;
const WEEK_PPD = 10;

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
  tracker,
  help,
}: {
  projectId: string;
  model: PlanModel;
  selected: string;
  canEdit: boolean;
  canSkip: boolean;
  // Strumento di PM del progetto: nome, indirizzo e, se la lettura non è riuscita, perché.
  tracker: { tool: string; url: string | null; notice: string | null } | null;
  help: ReactNode;
}) {
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [frozen, setFrozen] = useState<{ from: number; to: number } | null>(null);
  const [pending, startTransition] = useTransition();
  const drag = useRef<{ key: string; x: number; days: number; px: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const [zoom, setZoom] = useState<number | "fit" | null>(null);
  const [view, setView] = useState(0);
  const [remPx, setRemPx] = useState(16);
  const [panning, setPanning] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const pan = useRef<{ x: number; scroll: number; moved: boolean; id: number } | null>(null);
  const pendingScroll = useRef<number | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const opened = useRef<HTMLDivElement>(null);
  const viewed = useRef(false);

  const plans = useMemo(() => schedulePlans(model, draft), [model, draft]);
  const plan = plans.find((p) => p.intervention.code === selected) ?? plans[0];
  const iv = plan.intervention;
  const editable = canEdit && !iv.closed;
  const dirty = Object.keys(draft).length > 0;
  // Passo aperto: il suo dettaglio sta sotto la riga; un secondo clic lo chiude.
  const step = plan.steps.find((s) => s.id === picked[iv.code]) ?? null;
  const byId = new Map(plan.steps.map((s) => [s.id, s]));

  // Asse in giorni lavorativi, a blocchi di cinque; fermo mentre si trascina una barra.
  const axis = frozen ?? {
    from: Math.floor(Math.min(iv.start, ...plan.steps.map((s) => s.start)) / 5) * 5,
    to: (Math.ceil(Math.max(plan.end, iv.due ?? 0, iv.docsDue ?? 0, model.today + 1, ...plan.steps.map((s) => s.lateEnd)) / 5) + 1) * 5,
  };
  const span = axis.to - axis.from;
  const left = (x: number) => `${((x - axis.from) / span) * 100}%`;
  const width = (length: number) => `${(length / span) * 100}%`;

  // Scala: «fit» = tutto il piano nella larghezza; null = vista iniziale, tutto il piano se le
  // date restano leggibili, altrimenti settimane. Prima di misurare la larghezza vale il layout fluido.
  // Le colonne restano ferme solo se al calendario restano almeno 26rem; sotto scorrono con lui.
  const fixedPx = FIXED_REM * remPx;
  const pinned = view - fixedPx >= 26 * remPx;
  const offset = pinned ? 0 : fixedPx;
  const available = Math.max(1, pinned ? view - fixedPx : view);
  const fit = available / span;
  // Mai sotto «Tutto il piano»: il calendario non diventa più stretto della vista.
  const scale = view === 0 ? null : zoom === "fit" ? fit : Math.max(fit, zoom ?? (fit * 5 >= 44 ? fit : WEEK_PPD));
  // L'asse non ha sabato, domenica e festivi. Le tacche stanno sul primo giorno lavorativo della
  // settimana (dopo il weekend), una ogni 1, 2, 4… settimane; un festivo infrasettimanale ha la sua
  // linea tratteggiata, solo con una tacca a settimana. Larghezza contata su settimane di 4 giorni
  // (una con un festivo), così le date non si sovrappongono.
  const { weeks, holidays } = useMemo(() => {
    const weeks: number[] = [];
    const holidays: number[] = [];
    // Il giorno 0 è il primo lavorativo della settimana dell'origine (un lunedì).
    for (let i = Math.max(0, axis.from); i < axis.to; i++) {
      const day = planDay(model, i);
      const prev = planDay(model, i - 1);
      if (i === 0 || mondayOf(day) !== mondayOf(prev)) weeks.push(i);
      else if (Date.parse(day) - Date.parse(prev) > 86_400_000) holidays.push(i);
    }
    return { weeks, holidays };
  }, [model, axis.from, axis.to]);
  const every = scale === null ? 1 : ([1, 2, 4, 8, 16, 32].find((n) => n * 4 * scale >= 48) ?? 32);
  const ticks = weeks.filter((_, i) => i % every === 0);
  const showHolidays = scale !== null && every === 1;
  const grid = { gridTemplateColumns: `18rem 4.5rem 6.5rem ${scale === null ? "minmax(26rem,1fr)" : `${span * scale}px`}` };

  const zoomAt = (next: number, anchor = available / 2) => {
    if (scale === null || !body.current) return;
    const value = Math.max(fit, Math.min(MAX_PPD, Math.max(MIN_PPD, next)));
    pendingScroll.current = ((body.current.scrollLeft + anchor - offset) / scale) * value + offset - anchor;
    setZoom(value);
  };
  const toToday = () => {
    if (scale !== null && body.current) body.current.scrollLeft = offset + (model.today - axis.from) * scale - available / 3;
  };
  const onWheel = useEffectEvent((e: WheelEvent) => {
    if (!(e.ctrlKey || e.metaKey) || !body.current) return;
    e.preventDefault();
    zoomAt((scale ?? fit) * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX - body.current.getBoundingClientRect().left - (pinned ? fixedPx : 0));
  });
  const onFirstView = useEffectEvent(() => {
    if (zoom === null && fit * 5 < 44) toToday();
  });

  const hasSteps = plan.steps.length > 0;
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    setRemPx(parseFloat(getComputedStyle(document.documentElement).fontSize));
    const observer = new ResizeObserver(() => setView(el.clientWidth));
    observer.observe(el);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      observer.disconnect();
      el.removeEventListener("wheel", onWheel);
    };
  }, [hasSteps]);
  useEffect(() => {
    if (view > 0 && !viewed.current) {
      viewed.current = true;
      onFirstView();
    }
  }, [view]);
  // Il dettaglio appena aperto si porta in vista, tra le parti ferme in alto e in basso.
  useEffect(() => {
    const el = opened.current;
    if (!el || !top.current || !bottom.current) return;
    const r = el.getBoundingClientRect();
    const above = top.current.getBoundingClientRect().bottom;
    const below = bottom.current.getBoundingClientRect().top;
    const dy = r.bottom > below ? Math.min(r.bottom - below, r.top - above) : r.top < above ? r.top - above : 0;
    if (dy !== 0) window.scrollBy({ top: dy });
  }, [step?.id]);
  useLayoutEffect(() => {
    if (pendingScroll.current !== null && body.current) {
      body.current.scrollLeft = pendingScroll.current;
      pendingScroll.current = null;
    }
  });

  // Manina: si trascina lo sfondo del calendario; sotto i 4 px è un clic sulla riga.
  const panStart = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || scale === null) return;
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    if (pinned ? x < fixedPx : x + e.currentTarget.scrollLeft < fixedPx) return;
    pan.current = { x: e.clientX, scroll: e.currentTarget.scrollLeft, moved: false, id: e.pointerId };
  };
  const panMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = pan.current;
    if (!p) return;
    const dx = e.clientX - p.x;
    if (!p.moved && Math.abs(dx) <= 4) return;
    e.currentTarget.scrollLeft = p.scroll - dx;
    if (!p.moved) {
      p.moved = true;
      setPanning(true);
      e.currentTarget.setPointerCapture(p.id);
    }
  };
  const panEnd = () => {
    pan.current = null;
    setPanning(false);
  };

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
    e.stopPropagation(); // la maniglia cambia la durata, non sposta il calendario
    const track = e.currentTarget.parentElement!.getBoundingClientRect().width;
    drag.current = { key: s.id, x: e.clientX, days: s.days, px: track / span, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    setFrozen(axis);
  };
  const dragMove = (s: ScheduledStep) => (e: PointerEvent<HTMLSpanElement>) => {
    const d = drag.current;
    if (d?.key !== s.id) return;
    if (Math.abs(e.clientX - d.x) > 4) d.moved = true;
    setDays(s, d.days + Math.round((e.clientX - d.x) / d.px));
  };
  const dragEnd = () => {
    dragged.current = drag.current?.moved ?? false;
    drag.current = null;
    setFrozen(null);
  };
  // Il clic che segue un trascinamento non apre né chiude il dettaglio della riga.
  const dragClick = (e: MouseEvent<HTMLSpanElement>) => {
    if (dragged.current) e.stopPropagation();
    dragged.current = false;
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

  // Striscia degli interventi con le cifre di quello aperto: in cima al piano, sempre in vista.
  const strip = (
    <div className="flex flex-col gap-2 border-b px-4 py-3">
      <div className="flex items-start gap-2">
        <nav aria-label="Interventi" className="flex flex-1 flex-wrap gap-2">
          {plans
            .filter((p) => !p.intervention.closed || p.intervention.code === iv.code)
            .map((p) => (
              <InterventionPill key={p.intervention.code} projectId={projectId} plan={p} current={p === plan} />
            ))}
        </nav>
        {help}
      </div>
      <InterventionStats model={model} plan={plan} />
    </div>
  );

  // Dettaglio del passo aperto, sotto la sua riga: chi e stato, durata, date, legami.
  const detail = (step: ScheduledStep) => (
    <div className="grid gap-x-6 gap-y-4 p-4 text-sm md:grid-cols-2 xl:grid-cols-4">
      <div className="flex flex-col gap-2">
        <span className="font-mono text-[13px] text-muted-foreground">
          {iv.code} · {stepLabel(step)}
        </span>
        <h3 className="font-medium">{step.name}</h3>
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

      <div className="flex flex-col gap-2">
        {step.status === "done" || step.owner ? (
          <>
            <span className="text-xs text-muted-foreground">{step.owner ? "Durata" : "Durata reale"}</span>
            <span className="font-medium">{step.unknownDates ? "Non nota" : `${daysLabel(step.end - step.start)} lavorativi`}</span>
            {!step.owner && step.estimated && <span className="text-muted-foreground">Pianificati: {daysLabel(step.days)}</span>}
          </>
        ) : (
          <>
            <span className="text-xs text-muted-foreground">Durata prevista, giorni lavorativi</span>
            <div className="flex items-center gap-2">
              {editable && !step.tracked && (
                <Button variant="outline" size="icon-sm" aria-label="Un giorno in meno" onClick={() => setDays(step, step.days - 1)}>
                  <Minus />
                </Button>
              )}
              <span className="min-w-8 text-center text-lg font-medium">{step.days}</span>
              {editable && !step.tracked && (
                <Button variant="outline" size="icon-sm" aria-label="Un giorno in più" onClick={() => setDays(step, step.days + 1)}>
                  <Plus />
                </Button>
              )}
            </div>
            {!step.estimated && <span className="text-xs text-muted-foreground">Durata predefinita: nessuno l&apos;ha ancora stimata.</span>}
          </>
        )}
        <p className={cn("text-xs", step.critical ? "text-primary" : "text-muted-foreground")}>{stepNote(model, step)}</p>
        {step.tracked && tracker && (
          <p className="text-xs text-muted-foreground">
            Date e durata vengono dalle storie e dagli sprint di {tracker.tool}: si cambiano lì.{" "}
            {tracker.url && (
              <a href={tracker.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                Apri {tracker.tool}
              </a>
            )}
          </p>
        )}
        {step.work && editable && !step.tracked && (
          // Lo sviluppo non è un documento: inizio e fine li segna a mano chi gestisce l'intervento.
          <form
            key={`${iv.code}-${step.id}-${step.workDates?.started}-${step.workDates?.done}`}
            action={(formData) => setWorkDates(step, formData)}
            className="flex flex-col gap-2"
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <Label htmlFor="work-started">Iniziato il</Label>
                <Input id="work-started" name="started_on" type="date" defaultValue={step.workDates?.started ?? ""} />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="work-done">Finito il</Label>
                <Input id="work-done" name="done_on" type="date" defaultValue={step.workDates?.done ?? ""} />
              </div>
            </div>
            <Button type="submit" variant="outline" size="sm" disabled={pending} className="self-start">
              Registra le date
            </Button>
          </form>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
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
      </div>

      <div className="flex flex-col gap-3">
        <StepList
          title="Prima servono"
          empty="Nessun prerequisito"
          steps={step.deps.flatMap((d) => byId.get(d) ?? [])}
          extra={(s) => (s.owner ? ` (nel piano di ${s.owner})` : "")}
        />
        <StepList title="Sblocca" empty="Nessun passo successivo" steps={step.unlocks.flatMap((d) => byId.get(d) ?? [])} />
        {canSkip && !iv.closed && step.canSkip && (
          <Button variant="outline" size="sm" onClick={() => skip(step.code, true)} disabled={pending} className="self-start">
            Non serve in questo intervento
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-1 text-xs text-muted-foreground empty:hidden">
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
        {tracker?.notice && <li>{tracker.notice}</li>}
        {iv.firstFeatureOnly && (
          <li>Nessuna Feature ha ancora un documento: i passi per Feature valgono per la prima e la fine calcolata è un minimo.</li>
        )}
      </ul>

      {plan.steps.length === 0 ? (
        <section aria-label="Piano dei passi" className="rounded-xl border bg-card">
          {strip}
          <p className="p-4 text-sm text-muted-foreground">Nessun passo in questo intervento.</p>
        </section>
      ) : (
        <section aria-label="Piano dei passi" className="flex min-w-0 flex-col overflow-clip rounded-xl border bg-card">
          {/* Interventi, catena, comandi e date restano in vista sotto l'intestazione del progetto. */}
          <div ref={top} className="sticky top-(--project-header-h) z-10 bg-card">
            {strip}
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

            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
              <Button variant="outline" size="icon-sm" aria-label="Riduci lo zoom" onClick={() => zoomAt((scale ?? fit) / 1.5)}>
                <Minus />
              </Button>
              <Button variant="outline" size="icon-sm" aria-label="Aumenta lo zoom" onClick={() => zoomAt((scale ?? fit) * 1.5)}>
                <Plus />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  pendingScroll.current = offset;
                  setZoom("fit");
                }}
              >
                Tutto il piano
              </Button>
              <Button variant="outline" size="sm" onClick={toToday}>
                Oggi
              </Button>
              {dirty && (
                <span className="ml-auto flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setDraft({})} disabled={pending}>
                    Ripristina
                  </Button>
                  <Button size="sm" onClick={save} disabled={pending}>
                    {pending ? "Salvataggio…" : "Salva piano"}
                  </Button>
                </span>
              )}
            </div>

            {/* Le date stanno fuori dal calendario che scorre e ne seguono lo scorrimento orizzontale. */}
            <div ref={head} className="overflow-hidden border-b">
              {/* Larga quanto le righe sotto: altrimenti le colonne ferme escono con la griglia. */}
              <div
                className={cn("grid items-center text-sm font-medium text-muted-foreground", scale === null && "min-w-[58rem]")}
                style={scale === null ? grid : { ...grid, width: `calc(${FIXED_REM}rem + ${span * scale}px)` }}
              >
                <span className={cn(pinned && STICKY[0], "bg-card px-4 py-2.5")}>Passo</span>
                <span className={cn(pinned && STICKY[1], "bg-card px-2 py-2.5")}>Durata</span>
                <span className={cn(pinned && STICKY[2], "bg-card px-2 py-2.5")}>Margine</span>
                <span className="relative block h-9">
                  {ticks.map((t) => (
                    <span
                      key={t}
                      className="absolute inset-y-0 border-l-2 border-border pt-2.5 pl-1.5 text-xs font-normal whitespace-nowrap"
                      style={{ left: left(t) }}
                    >
                      {shortDate(planDay(model, t))}
                    </span>
                  ))}
                </span>
              </div>
            </div>
          </div>

          <div
            ref={body}
            // La barra di scorrimento visibile è quella in fondo, fissa con la legenda.
            className={cn(
              "overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
              panning && "cursor-grabbing select-none [&_*]:cursor-grabbing",
            )}
            onScroll={(e) => {
              if (head.current) head.current.scrollLeft = e.currentTarget.scrollLeft;
              if (bar.current) bar.current.scrollLeft = e.currentTarget.scrollLeft;
            }}
            onPointerDown={panStart}
            onPointerMove={panMove}
            onPointerUp={panEnd}
            onPointerCancel={panEnd}
          >
            <div className={cn(scale === null && "min-w-[58rem]")} style={scale === null ? undefined : { width: `calc(${FIXED_REM}rem + ${span * scale}px)` }}>
              {groups.map((g) => (
                <div key={g.key}>
                  <div className="bg-muted">
                    <div className="sticky left-0 flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2" style={view ? { width: view } : undefined}>
                      <span className="text-sm font-medium">{g.label}</span>
                      {g.meta && (
                        <span className={cn("ml-auto text-xs", g.critical ? "text-primary" : "text-muted-foreground")}>{g.meta}</span>
                      )}
                    </div>
                  </div>
                  {g.steps.map((s) => (
                    <Fragment key={s.id}>
                      <button
                        type="button"
                        aria-expanded={s === step}
                        onClick={() => setPicked((p) => ({ ...p, [iv.code]: p[iv.code] === s.id ? "" : s.id }))}
                        className={cn(
                          "group grid w-full items-center border-t text-left text-sm hover:bg-muted/50",
                          s === step && "bg-accent hover:bg-accent",
                        )}
                        style={grid}
                      >
                        <span className={cn(pinned && STICKY[0], "flex min-w-0 flex-col justify-center gap-1 self-stretch px-4 py-2", s === step ? "bg-accent" : ROW_BG)}>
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
                            ) : sprintStart(s) !== null ? (
                              <span className="truncate">Dal primo sprint, {shortDate(planDay(model, s.start))}</span>
                            ) : s.status !== "done" && !s.estimated ? (
                              <span className="truncate">Durata predefinita</span>
                            ) : (
                              <span className="truncate">{s.who}</span>
                            )}
                          </span>
                        </span>
                        <span className={cn(pinned && STICKY[1], "flex items-center self-stretch px-2", s === step ? "bg-accent" : ROW_BG)}>
                          {s.owner || s.unknownDates ? "—" : `${s.status === "done" ? s.end - s.start : s.days} g`}
                        </span>
                        <span
                          className={cn(
                            pinned && STICKY[2],
                            "flex items-center self-stretch px-2",
                            s === step ? "bg-accent" : ROW_BG,
                            s.critical ? "font-medium text-primary" : "text-muted-foreground",
                          )}
                        >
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
                        <span className={cn("relative block h-14 overflow-hidden", scale !== null && "cursor-grab")}>
                          {ticks.map((t) => (
                            <span key={t} className="absolute inset-y-0 border-l-2 border-border" style={{ left: left(t) }} />
                          ))}
                          {showHolidays &&
                            holidays.map((h) => (
                              <span key={`h${h}`} className="absolute inset-y-0 border-l border-dashed border-border" style={{ left: left(h) }} />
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
                              onClick={dragClick}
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
                      {s === step && (
                        // Il dettaglio resta nella parte visibile anche quando il calendario è scorso.
                        <div ref={opened} className="border-t bg-background" onPointerDown={(e) => e.stopPropagation()}>
                          <div className="sticky left-0" style={view ? { width: view } : undefined}>
                            {detail(s)}
                          </div>
                        </div>
                      )}
                    </Fragment>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Barra di scorrimento e legenda restano in vista in fondo allo schermo. */}
          <div ref={bottom} className="sticky bottom-0 z-10 border-t bg-card">
            <div
              ref={bar}
              className="overflow-x-auto"
              style={{ marginLeft: `${FIXED_REM}rem` }}
              onScroll={(e) => {
                if (body.current) body.current.scrollLeft = e.currentTarget.scrollLeft;
              }}
            >
              <div
                className={cn("h-px", scale === null && "min-w-[29rem]")}
                style={scale === null ? undefined : { width: `${span * scale}px` }}
              />
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 px-4 py-3 text-xs text-muted-foreground">
              <Legend swatch="h-2.5 w-6 rounded-sm border border-(--state-approved-border) bg-(--state-approved)" label="Fatto, date reali" />
              <Legend swatch="h-2.5 w-6 rounded-sm bg-primary" label="Passo critico" />
              <Legend swatch="h-2.5 w-6 rounded-sm bg-secondary" label="Passo con margine" />
              <Legend swatch="h-2.5 w-6 rounded-sm border border-dashed border-muted-foreground" label="Margine, o passo di un altro intervento" />
              <Legend swatch="w-6 border-t-2 border-dotted border-muted-foreground" label="Attesa di un altro intervento" />
              <Legend swatch="h-3.5 border-l-2 border-border" label="Inizio settimana, dopo il weekend" />
              <Legend swatch="h-3.5 border-l border-dashed border-border" label="Festivo" />
              <Legend swatch="h-3.5 w-0.5 bg-foreground" label={`Oggi, ${shortDate(planDay(model, model.today))}`} />
              <Legend swatch="h-3.5 border-l-2 border-dotted border-foreground/60" label="Documenti pronti entro" />
              <Legend swatch="h-3.5 border-l-2 border-dashed border-destructive" label="Fine prevista dell'intervento" />
            </ul>
          </div>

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
      )}
    </div>
  );
}

// Sviluppo da fare che parte con il primo sprint delle sue storie, non appena pronti i documenti.
const sprintStart = (s: ScheduledStep) => (s.status === "todo" && s.notBefore !== null && s.start === s.notBefore ? s.start : null);

function stepNote(model: PlanModel, s: ScheduledStep) {
  if (s.owner) return `Documento di prodotto: lo chiude ${s.owner}, qui è solo un'attesa. La durata si cambia nel piano di ${s.owner}.`;
  if (s.work && s.status === "todo" && !s.wait && !s.tracked)
    return `${s.critical ? "Sul percorso critico. " : ""}Lo sviluppo non è un documento: quando parte e quando finisce si segna qui sotto.`;
  const sprint = sprintStart(s);
  if (sprint !== null)
    return `Parte il ${shortDate(planDay(model, sprint))}, con il primo sprint delle sue storie. ${
      s.critical ? "Sul percorso critico: ogni giorno in più sposta la fine prevista." : `Può slittare di ${daysLabel(s.float)} senza spostare la fine prevista.`
    }`;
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

// Intervento nella striscia in alto: codice, nome, natura e scostamento; un clic apre il suo piano.
function InterventionPill({ projectId, plan, current }: { projectId: string; plan: ScheduledPlan; current: boolean }) {
  const iv = plan.intervention;
  return (
    <Link
      href={`/progetti/${projectId}/percorso-critico?intervento=${iv.code}`}
      scroll={false}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex items-center gap-2 rounded-full border px-3 py-1 text-sm hover:bg-muted/50",
        current && "border-primary ring-1 ring-primary",
      )}
    >
      <span className="font-mono text-[13px]">{iv.code}</span>
      <span className="font-medium">{iv.name}</span>
      <Badge variant="secondary">{NATURE_LABELS[iv.nature] ?? iv.nature}</Badge>
      {iv.closed && <Badge variant="outline">Chiuso</Badge>}
      {plan.delay !== null && (
        <span className={cn("text-xs", plan.delay > 0 ? "text-destructive" : "text-muted-foreground")}>{deltaLabel(plan.delay)}</span>
      )}
    </Link>
  );
}

// Le cifre dell'intervento aperto, su una riga sotto la striscia.
function InterventionStats({ model, plan }: { model: PlanModel; plan: ScheduledPlan }) {
  const iv = plan.intervention;
  const open = plan.steps.filter((s) => s.status !== "done" && !s.owner).length;
  const wait = plan.steps.find((s) => s.critical && s.wait)?.wait;
  return (
    <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
      <Stat label="Fine calcolata" value={shortDate(planLastDay(model, plan.end))} />
      <Stat label="Fine prevista" value={iv.dueDate ? shortDate(iv.dueDate) : "Non impostata"} />
      <Stat label="Scostamento" value={deltaLabel(plan.delay)} alert={plan.delay !== null && plan.delay > 0} />
      <Stat label="Passi critici" value={`${plan.critical.length} di ${open} da fare`} />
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
    </div>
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
    <span className="flex items-baseline gap-1.5">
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
    <div className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{title}</span>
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
