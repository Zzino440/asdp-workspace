import { isDone } from "./document-status";
import { FIRST_INTERVENTION } from "./interventions";
import { ROLE_LABELS } from "./labels";
import { derivePath, type MapType, type PathInput } from "./percorso";
import { romeDay } from "./time";
import { workerRoles } from "./turn";
import { addWorkdays, isWorkday, mondayOf, workdaysBetween } from "./workdays";

// Percorso critico di un intervento: i passi del Percorso (un documento ASDP, o uno per Feature)
// messi in fila con le dipendenze del catalogo, per sapere quando finisce l'intervento e quali
// passi decidono quella data. In fondo a ogni Feature c'è il passo «Sviluppo», che non è un
// documento: così il piano arriva alla consegna. Si salvano solo le durate date da PM o TL
// (intervention_step_plans), lo sviluppo delle Feature (intervention_feature_work, con le date
// segnate a mano) e «Documenti pronti entro»: date, margini e catena critica si calcolano qui a
// ogni lettura, così un documento chiuso prima sposta il piano da solo.
// Due tempi: buildPlanModel (dal Percorso ai passi, sul server) e schedulePlans (le date, anche nel
// browser mentre si prova una durata). Niente I/O. Le date sono indici di giorno lavorativo da
// model.origin (planDay li riporta a un giorno); una fine è esclusa: [start, end).

export type StepDates = { path: string; started_at: string | null; done_at: string | null; last_at: string | null };
export type StepPlanRow = { intervention_id: string; type_code: string; feature: string; days: number };
// Sviluppo di una Feature (intervention_feature_work): durata e date segnate a mano da PM o TL.
// tracked: la riga viene dallo strumento di PM del progetto (src/lib/tracker.ts) e nell'app non si
// modifica; planned_start: inizio del primo sprint, prima del quale lo sviluppo non parte.
export type FeatureWorkRow = {
  intervention_id: string;
  feature: string;
  days: number | null;
  started_on: string | null;
  done_on: string | null;
  tracked?: boolean;
  planned_start?: string | null;
};

// Passo «Sviluppo»: in fondo a ogni Feature, dopo i suoi documenti. Non è un documento.
export const WORK_CODE = "DEV";
export const WORK_DEFAULT_DAYS = 10;
export const maxDays = (step: { work: boolean }) => (step.work ? 250 : 60);
export type PlanInput = {
  path: PathInput;
  // document_types.default_days per codice: durata di un passo che nessuno ha ancora stimato.
  defaults: Record<string, number>;
  plans: StepPlanRow[];
  work: FeatureWorkRow[];
  dates: StepDates[];
  // Oggi in Italia (romeDay()).
  today: string;
};

export type PlanSeed = {
  // "T4.2|F01", "T2.2|": tipo e Feature (vuota se il passo non è di una Feature).
  id: string;
  code: string;
  name: string;
  phase: number;
  feature: string | null;
  perFeature: boolean;
  // Passo «Sviluppo» di una Feature, con le date segnate a mano (workDates).
  work: boolean;
  workDates: { started: string | null; done: string | null } | null;
  // Sviluppo letto dallo strumento di PM: date e durata non si modificano nell'app.
  tracked: boolean;
  // Sviluppo non iniziato: non parte prima di questo giorno (inizio del primo sprint).
  notBefore: number | null;
  // done: documenti tutti Completo o Approvato; progress: c'è un documento iniziato e non pronto;
  // todo: da creare o ancora «Da fare» (o documento di prodotto da rivedere, con review).
  status: "done" | "progress" | "todo";
  review: boolean;
  state: string | null;
  href: string | null;
  who: string | null;
  // Scadenza scritta nel frontespizio del documento aperto: si mostra, non entra nel calcolo.
  deadline: string | null;
  // Documento di prodotto non pronto che sta nel piano di un altro intervento: qui è solo un'attesa.
  owner: string | null;
  realStart: number | null;
  realEnd: number | null;
  defaultDays: number;
  // Durata salvata; null = nessuno l'ha stimata, vale defaultDays.
  days: number | null;
  deps: string[];
  // Si può segnare «Non serve in questo intervento» (il permesso è a parte).
  canSkip: boolean;
};
export type PlanIntervention = {
  id: string;
  code: string;
  name: string;
  nature: string;
  closed: boolean;
  start: number;
  // Fine prevista dell'intervento (end_date), su cui si misura lo scostamento: come fine esclusa, e
  // la stessa data com'è scritta. docsDue: «Documenti pronti entro», traguardo intermedio.
  due: number | null;
  dueDate: string | null;
  docsDue: number | null;
  docsDueDate: string | null;
  steps: PlanSeed[];
  skipped: { code: string; name: string }[];
  // Nessuna Feature ha ancora un documento: i passi per Feature valgono per la prima, la fine è un minimo.
  firstFeatureOnly: boolean;
};
export type PlanModel = { origin: string; today: number; interventions: PlanIntervention[] };

export type ScheduledStep = Omit<PlanSeed, "days"> & {
  days: number;
  estimated: boolean;
  start: number;
  end: number;
  lateEnd: number;
  float: number;
  critical: boolean;
  // Passo fatto con durata stimata e date note: giorni reali meno giorni pianificati.
  delay: number | null;
  unknownDates: boolean;
  // Fermo ad aspettare un documento di prodotto che chiude un altro intervento.
  wait: { intervention: string; code: string; from: number; until: number } | null;
  unlocks: string[];
  editable: boolean;
};
export type ScheduledPlan = {
  intervention: PlanIntervention;
  steps: ScheduledStep[];
  end: number;
  // Fine dell'ultimo passo documentale (senza lo sviluppo).
  docsEnd: number;
  // Giorni lavorativi oltre la fine prevista dell'intervento (negativo = margine); null senza data.
  delay: number | null;
  critical: string[];
  slip: number;
  // Passi ancora da chiudere con la durata predefinita.
  defaults: number;
};

export const stepId = (code: string, feature: string | null) => `${code}|${feature ?? ""}`;
export const overrideKey = (intervention: string, id: string) => `${intervention}:${id}`;

const byCode = (a: { code: string }, b: { code: string }) => a.code.localeCompare(b.code, undefined, { numeric: true });

export function buildPlanModel(input: PlanInput): PlanModel {
  const { path, today } = input;
  const interventions = [...path.interventions].sort(byCode);
  const dayOf = (timestamp: string) => romeDay(0, Date.parse(timestamp));
  const startDay = (i: { start_date: string | null; created_at: string }) => i.start_date ?? dayOf(i.created_at);
  const origin = mondayOf([today, ...interventions.map(startDay)].sort()[0]);
  const index = (day: string) => workdaysBetween(origin, day);
  const endIndex = (day: string) => index(day) + (isWorkday(day) ? 1 : 0);
  const dates = new Map(input.dates.map((d) => [d.path, d]));
  const productOwner = new Map<string, string>();

  return {
    origin,
    today: index(today),
    interventions: interventions.map((iv) => {
      const p = derivePath(path, { intervention: iv.code });
      const start = index(startDay(iv));
      const closed = iv.status === "chiuso";
      const stored = new Map(
        input.plans.filter((r) => r.intervention_id === iv.id).map((r) => [`${r.type_code}|${r.feature}`, r.days]),
      );
      const active = p.mapTypes.filter((t) => !(t.optional && t.docs.length === 0));
      const groupsOf = (t: MapType) => (t.perFeature && p.features.length > 0 ? p.features : [null]);
      // Prerequisiti del catalogo; un passo che non ne ha parte dopo quello che lo precede nell'ordine
      // del catalogo (regola solo del piano: nel Percorso quei passi restano liberi).
      const depsOf = (t: MapType, feature: string | null) => {
        const required = t.requires.flatMap((code) => active.filter((a) => a.code === code));
        const previous = active[active.indexOf(t) - 1];
        return (required.length > 0 ? required : previous ? [previous] : []).flatMap((r) =>
          !r.perFeature ? [stepId(r.code, null)] : t.perFeature ? [stepId(r.code, feature)] : groupsOf(r).map((f) => stepId(r.code, f)),
        );
      };

      const steps: PlanSeed[] = [];
      for (const t of active) {
        for (const feature of groupsOf(t)) {
          const docs = t.perFeature && feature !== null ? t.docs.filter((d) => (d.feature ?? "") === feature) : t.docs;
          const ready = docs.length > 0 && docs.every(isDone);
          const review = ready && t.pendingReview;
          // Un documento creato ma ancora «Da fare» non è iniziato: il passo resta da fare.
          const begun = docs.some((d) => d.state !== null && d.state !== "Da fare");
          const status = ready && !review ? "done" : begun && !review ? "progress" : "todo";
          const started = docs.flatMap((d) => dates.get(d.path)?.started_at ?? []).sort()[0];
          const ended = docs.flatMap((d) => dates.get(d.path)?.done_at ?? dates.get(d.path)?.last_at ?? []).sort();
          const realStart = status !== "todo" && started ? index(dayOf(started)) : null;
          let realEnd = status === "done" && ended.length === docs.length ? endIndex(dayOf(ended.at(-1)!)) : null;
          if (realEnd !== null && realStart !== null && realEnd <= realStart) realEnd = realStart + 1;
          // Un passo già chiuso prima che l'intervento partisse (di solito un documento di prodotto)
          // è un dato di partenza, non un passo del piano.
          if (status === "done" && (realEnd !== null ? realEnd <= start : t.scope === "prodotto" && iv.code !== FIRST_INTERVENTION)) continue;

          let owner: string | null = null;
          if (t.scope === "prodotto" && status !== "done" && !review) {
            owner = productOwner.get(t.code) ?? null;
            if (!owner && !closed) productOwner.set(t.code, iv.code);
          }
          const open = docs.find((d) => !isDone(d)) ?? docs[0] ?? null;
          const key = `${t.code}|${feature ?? ""}`;
          steps.push({
            id: stepId(t.code, feature),
            code: t.code,
            name: review ? `Revisione ${t.name}` : t.name,
            phase: t.phase,
            feature,
            perFeature: t.perFeature,
            work: false,
            workDates: null,
            tracked: false,
            notBefore: null,
            status,
            review,
            state: status === "done" ? (docs.every((d) => d.state === "Approvato") ? "Approvato" : "Completo") : status === "progress" ? (open?.state ?? "Da fare") : null,
            href: open?.href ?? null,
            who: open?.owner ?? ([...workerRoles(path.permissions, t.code)].map((r) => ROLE_LABELS[r]).join(", ") || null),
            deadline: status === "progress" ? (open?.deadline ?? null) : null,
            owner,
            realStart,
            realEnd,
            defaultDays: input.defaults[t.code] ?? 3,
            days: stored.get(key) ?? null,
            deps: depsOf(t, feature),
            canSkip: t.skipToggle && docs.length === 0,
          });
        }
      }
      // Sviluppo: un passo per Feature dopo tutti i suoi documenti, con le date che PM o TL segnano a mano.
      const featureWork = new Map(input.work.filter((w) => w.intervention_id === iv.id).map((w) => [w.feature, w]));
      for (const feature of active.some((t) => t.perFeature) ? (p.features.length > 0 ? p.features : [null]) : []) {
        const row = featureWork.get(feature ?? "");
        const realStart = row?.started_on ? index(row.started_on) : null;
        const realEnd = row?.done_on ? Math.max(endIndex(row.done_on), (realStart ?? 0) + 1) : null;
        const status = row?.done_on ? "done" : row?.started_on ? "progress" : "todo";
        steps.push({
          id: stepId(WORK_CODE, feature),
          code: WORK_CODE,
          name: "Sviluppo",
          phase: 4,
          feature,
          perFeature: true,
          work: true,
          workDates: { started: row?.started_on ?? null, done: row?.done_on ?? null },
          tracked: Boolean(row?.tracked),
          notBefore: status === "todo" && row?.planned_start ? index(row.planned_start) : null,
          status,
          review: false,
          state: status === "done" ? "Fatto" : status === "progress" ? "In corso" : null,
          href: null,
          who: null,
          deadline: null,
          owner: null,
          realStart,
          realEnd,
          defaultDays: WORK_DEFAULT_DAYS,
          days: row?.days ?? null,
          deps: steps.filter((s) => s.perFeature && s.feature === feature).map((s) => s.id),
          canSkip: false,
        });
      }
      const ids = new Set(steps.map((s) => s.id));
      for (const s of steps) s.deps = s.deps.filter((d) => ids.has(d) && d !== s.id);

      return {
        id: iv.id,
        code: iv.code,
        name: iv.name,
        nature: iv.nature,
        closed,
        start,
        due: iv.end_date ? endIndex(iv.end_date) : null,
        dueDate: iv.end_date,
        docsDue: iv.docs_due_date ? endIndex(iv.docs_due_date) : null,
        docsDueDate: iv.docs_due_date ?? null,
        steps,
        skipped: p.mapTypes.filter((t) => t.skipped !== null && t.docs.length === 0).map((t) => ({ code: t.code, name: t.name })),
        firstFeatureOnly: active.some((t) => t.perFeature) && p.features.length === 0,
      };
    }),
  };
}

// Date di tutti i piani, intervento per intervento in ordine di codice (un documento di prodotto
// sta nel piano dell'intervento col codice più basso, gli altri lo aspettano). overrides: durate
// provate in pagina e non ancora salvate, per overrideKey.
export function schedulePlans(model: PlanModel, overrides: Record<string, number> = {}): ScheduledPlan[] {
  const scheduled = new Map<string, Map<string, ScheduledStep>>();

  return model.interventions.map((iv) => {
    const seeds = new Map(iv.steps.map((s) => [s.id, s]));
    const out = new Map<string, ScheduledStep>();
    const floor = Math.max(iv.start, iv.closed ? 0 : model.today);

    const forward = (id: string, seen: Set<string>): ScheduledStep => {
      const known = out.get(id);
      if (known) return known;
      const seed = seeds.get(id)!;
      const override = overrides[overrideKey(iv.code, id)];
      const days = override ?? seed.days ?? seed.defaultDays;
      const base = { ...seed, days, estimated: override !== undefined || seed.days !== null, lateEnd: 0, float: 0, critical: false, delay: null, unknownDates: false, wait: null, unlocks: [], editable: false };
      // Un ciclo nel catalogo non deve bloccare la pagina: la dipendenza che lo chiude si ignora.
      const deps = seed.deps.filter((d) => !seen.has(d)).map((d) => forward(d, new Set([...seen, id])));
      const external = seed.owner ? scheduled.get(seed.owner)?.get(id) : undefined;
      let step: ScheduledStep;
      if (external) {
        step = { ...base, status: external.status, start: external.start, end: external.end };
      } else if (seed.status === "done") {
        const fallback = Math.max(iv.start, ...deps.map((d) => d.end));
        const end = seed.realEnd ?? seed.realStart ?? fallback;
        const start = Math.min(seed.realStart ?? (seed.realEnd === null ? end : Math.max(0, end - days)), end);
        const known = seed.realStart !== null && seed.realEnd !== null;
        step = { ...base, start, end, unknownDates: seed.realEnd === null, delay: known && seed.days !== null ? end - start - seed.days : null };
      } else if (seed.status === "progress") {
        const start = seed.realStart ?? Math.min(Math.max(iv.start, ...deps.map((d) => d.end)), model.today);
        step = { ...base, start, end: Math.max(start + days, model.today + 1), editable: !iv.closed && !seed.tracked };
      } else {
        const own = Math.max(floor, ...deps.filter((d) => !d.owner).map((d) => d.end));
        const waited = deps.filter((d) => d.owner).sort((a, b) => b.end - a.end)[0];
        const start = Math.max(own, waited?.end ?? 0, seed.notBefore ?? 0);
        step = {
          ...base,
          start,
          end: start + days,
          wait: waited && waited.end > own ? { intervention: waited.owner!, code: waited.code, from: own, until: waited.end } : null,
          editable: !iv.closed && !seed.tracked,
        };
      }
      out.set(id, step);
      return step;
    };
    for (const s of iv.steps) forward(s.id, new Set());

    const steps = iv.steps.map((s) => out.get(s.id)!);
    const own = steps.filter((s) => !s.owner);
    const end = Math.max(iv.start, ...own.map((s) => s.end));
    for (const s of steps) s.unlocks = steps.filter((t) => t.deps.includes(s.id)).map((t) => t.id);
    const late = new Map<string, number>();
    const lateEnd = (s: ScheduledStep, seen: Set<string>): number => {
      const known = late.get(s.id);
      if (known !== undefined) return known;
      const value = Math.min(
        end,
        ...s.unlocks
          .filter((u) => !seen.has(u))
          .map((u) => out.get(u)!)
          .map((u) => lateEnd(u, new Set([...seen, s.id])) - (u.end - u.start)),
      );
      late.set(s.id, value);
      return value;
    };
    for (const s of steps) {
      s.lateEnd = Math.max(s.end, lateEnd(s, new Set()));
      s.float = s.lateEnd - s.end;
      s.critical = s.status !== "done" && !s.owner && s.float === 0;
    }
    scheduled.set(iv.code, out);

    return {
      intervention: iv,
      steps,
      end,
      docsEnd: Math.max(iv.start, ...own.filter((s) => !s.work).map((s) => s.end)),
      delay: iv.due === null ? null : end - iv.due,
      critical: steps.filter((s) => s.critical).map((s) => s.id),
      slip: own.reduce((sum, s) => sum + (s.delay ?? 0), 0),
      defaults: own.filter((s) => s.status !== "done" && !s.estimated).length,
    };
  });
}

// Giorno (YYYY-MM-DD) di un indice; planLastDay: l'ultimo giorno di lavoro di una fine esclusa.
export const planDay = (model: Pick<PlanModel, "origin">, index: number) => addWorkdays(model.origin, Math.max(0, index));
export const planLastDay = (model: Pick<PlanModel, "origin">, end: number) => planDay(model, end - 1);

// Riassunto di un piano per chi non disegna le barre (Percorso, get_project).
export function planSummary(model: PlanModel, plan: ScheduledPlan) {
  return {
    expected_end: planLastDay(model, plan.end),
    planned_end: plan.intervention.dueDate,
    delay_days: plan.delay,
    documents_ready: planLastDay(model, plan.docsEnd),
    documents_due: plan.intervention.docsDueDate,
    critical_steps: plan.steps
      .filter((s) => s.critical)
      .map((s) => ({ code: s.work ? null : s.code, name: s.name, feature: s.feature || null })),
    default_durations: plan.defaults,
  };
}
