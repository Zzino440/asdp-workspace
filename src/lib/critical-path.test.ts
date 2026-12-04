import { describe, expect, it } from "vitest";
import { buildPlanModel, overrideKey, type PlanInput, planLastDay, planSummary, schedulePlans } from "./critical-path";
import type { Intervention } from "./interventions";
import type { PathDocRow, PathTypeRow } from "./percorso";

const type = (code: string, phase: number, requires: string[] = [], over: Partial<PathTypeRow> = {}): PathTypeRow => ({
  code,
  name: code,
  phase,
  skill_name: `asdp:${code}`,
  per_feature: false,
  requires,
  optional_for: [],
  scope: "intervento",
  skippable: true,
  ...over,
});

const intervention = (code: string, over: Partial<Intervention> = {}): Intervention => ({
  id: `id-${code}`,
  code,
  name: code,
  nature: "greenfield",
  current_phase: 0,
  status: "aperto",
  start_date: "2026-11-09",
  end_date: null,
  docs_due_date: null,
  created_at: "2026-11-09T08:00:00Z",
  ...over,
});

const doc = (path: string, typeCode: string, stato: string, iv: string | null = "I01"): PathDocRow => ({
  path,
  document_type: typeCode,
  intervention: iv,
  front_matter: { stato },
});

const input = (over: Partial<PlanInput> & { types: PathTypeRow[]; documents?: PathDocRow[]; interventions?: Intervention[] }): PlanInput => ({
  path: {
    projectId: "p",
    nature: "greenfield",
    phase: 0,
    types: over.types,
    documents: over.documents ?? [],
    reviews: [],
    productEvents: [],
    skipped: [],
    interventions: over.interventions ?? [intervention("I01")],
    members: [],
    permissions: [],
  },
  defaults: over.defaults ?? {},
  plans: over.plans ?? [],
  work: over.work ?? [],
  dates: over.dates ?? [],
  today: over.today ?? "2026-11-09",
});

const plan = (i: PlanInput, overrides = {}) => schedulePlans(buildPlanModel(i), overrides);
const span = (p: ReturnType<typeof plan>[number]) => Object.fromEntries(p.steps.map((s) => [s.id, [s.start, s.end]]));

const chain = [type("T0.1a", 0), type("T0.1", 0), type("P1.3", 1), type("T1.4", 1, ["P1.3"]), type("T4.1", 4, ["T1.4"])];

describe("percorso critico", () => {
  it("mette in fila i passi: prerequisiti del catalogo, altrimenti il passo precedente", () => {
    const [p] = plan(input({ types: chain, defaults: { "T0.1a": 2, "T0.1": 2, "P1.3": 2, "T1.4": 2, "T4.1": 2 } }));
    expect(span(p)).toEqual({ "T0.1a|": [0, 2], "T0.1|": [2, 4], "P1.3|": [4, 6], "T1.4|": [6, 8], "T4.1|": [8, 10] });
    expect(p.end).toBe(10);
    expect(p.critical).toHaveLength(5);
    expect(p.defaults).toBe(5);
    expect(p.delay).toBeNull();
  });

  it("le Feature vanno in parallelo e la più lunga è critica", () => {
    const types = [
      type("T1.4", 1),
      type("T2.2", 2, ["T1.4"]),
      type("T4.1", 4, ["T1.4"]),
      type("T4.2", 4, ["T4.1", "T2.2"], { per_feature: true }),
    ];
    const documents = [
      doc("asdp/delivery/F01/T4.2-F01.md", "T4.2", "Da fare"),
      doc("asdp/delivery/F02/T4.2-F02.md", "T4.2", "Da fare"),
    ];
    const i = input({
      types,
      documents,
      defaults: { "T1.4": 2, "T2.2": 3, "T4.1": 1, "T4.2": 2 },
      plans: [{ intervention_id: "id-I01", type_code: "T4.2", feature: "F02", days: 6 }],
    });
    const [p] = plan(i);
    // Un documento ancora «Da fare» non è iniziato: il passo aspetta i suoi prerequisiti.
    expect(p.steps.map((s) => s.id)).toEqual(["T1.4|", "T2.2|", "T4.1|", "T4.2|F01", "T4.2|F02", "DEV|F01", "DEV|F02"]);
    expect(p.steps.find((s) => s.id === "T4.2|F02")).toMatchObject({ status: "todo", estimated: true, start: 5, end: 11, critical: true });
    expect(p.steps.find((s) => s.id === "T4.2|F01")).toMatchObject({ start: 5, end: 7, float: 4, critical: false });
    expect(p.steps.find((s) => s.id === "T4.1|")).toMatchObject({ start: 2, end: 3, float: 2, critical: false });
    expect(p.steps.find((s) => s.id === "T2.2|")).toMatchObject({ start: 2, end: 5 });
    // Lo sviluppo chiude ogni Feature: dieci giorni predefiniti dopo i suoi documenti.
    expect(p.steps.find((s) => s.id === "DEV|F01")).toMatchObject({ work: true, start: 7, end: 17, float: 4, deps: ["T4.2|F01"] });
    expect(p.steps.find((s) => s.id === "DEV|F02")).toMatchObject({ start: 11, end: 21, critical: true });
    expect(p).toMatchObject({ end: 21, docsEnd: 11 });
  });

  it("lo sviluppo di una Feature ha durata e date segnate a mano", () => {
    const types = [type("T4.1", 4), type("T4.2", 4, ["T4.1"], { per_feature: true })];
    const i = input({
      types,
      today: "2026-11-18",
      defaults: { "T4.1": 1, "T4.2": 2 },
      work: [{ intervention_id: "id-I01", feature: "", days: 4, started_on: "2026-11-12", done_on: null }],
    });
    // Senza documenti per Feature il passo vale per la prima Feature; iniziato, non finisce prima di oggi.
    // Qui lo sviluppo è partito prima dei documenti: a decidere la fine sono loro.
    const [p] = plan(i);
    expect(p.intervention.firstFeatureOnly).toBe(true);
    expect(p.steps.at(-1)).toMatchObject({ id: "DEV|", status: "progress", estimated: true, start: 3, end: 8, float: 2 });
    expect(p.end).toBe(10);
    const [done] = plan({ ...i, work: [{ ...i.work[0], done_on: "2026-11-17" }] });
    expect(done.steps.at(-1)).toMatchObject({ status: "done", start: 3, end: 7, delay: 0, critical: false });
  });

  it("dopo il gate G1 il piano ha ogni Feature del backlog, anche senza documenti", () => {
    const types = [type("T4.1", 4), type("T4.2", 4, ["T4.1"], { per_feature: true })];
    const documents = [
      doc("asdp/backlog/T4.1-BACKLOG.md", "T4.1", "Approvato"),
      { ...doc("asdp/backlog/T4.1-BACKLOG.csv", "T4.1", ""), features: [{ code: "F01", name: "Uno" }, { code: "F02", name: "Due" }] },
    ];
    const [p] = plan(input({ types, documents, defaults: { "T4.2": 2 } }));
    expect(p.intervention.firstFeatureOnly).toBe(false);
    expect(p.steps.filter((s) => s.status !== "done").map((s) => s.id)).toEqual(["T4.2|F01", "T4.2|F02", "DEV|F01", "DEV|F02"]);
  });

  it("lo sviluppo letto dallo strumento non parte prima del primo sprint né dei documenti, e non si modifica", () => {
    const types = [type("T4.1", 4), type("T4.2", 4, ["T4.1"], { per_feature: true })];
    const documents = [doc("asdp/delivery/F01/T4.2-F01.md", "T4.2", "Da fare")];
    const work = { intervention_id: "id-I01", feature: "F01", days: 5, started_on: null, done_on: null, tracked: true };
    const base = { types, documents, defaults: { "T4.1": 1, "T4.2": 2 } };
    // Documenti pronti il giorno 3; lo sprint parte lunedì 23 novembre (giorno 10).
    const [late] = plan(input({ ...base, work: [{ ...work, planned_start: "2026-11-23" }] }));
    expect(late.steps.at(-1)).toMatchObject({ id: "DEV|F01", tracked: true, start: 10, end: 15, editable: false, estimated: true });
    // Sprint già partito (9 novembre): lo sviluppo aspetta comunque i documenti.
    const [early] = plan(input({ ...base, work: [{ ...work, planned_start: "2026-11-09" }] }));
    expect(early.steps.at(-1)).toMatchObject({ start: 3, end: 8, editable: false });
    // A mano resta modificabile.
    const [manual] = plan(input({ ...base, work: [{ ...work, tracked: false }] }));
    expect(manual.steps.at(-1)).toMatchObject({ tracked: false, editable: true });
  });

  it("un facoltativo che manca non è un passo né un prerequisito", () => {
    const types = [type("T1.4", 1), type("T2.2", 2, ["T1.4"], { optional_for: ["evolutiva"] }), type("T2.4", 2), type("T4.2", 4, ["T2.2"])];
    const [p] = plan(input({ types, interventions: [intervention("I01", { nature: "evolutiva" })], defaults: { "T1.4": 2, "T2.4": 1, "T4.2": 1 } }));
    // T2.4 segue T1.4 (il precedente attivo); T4.2, rimasta senza prerequisiti, segue T2.4.
    expect(span(p)).toEqual({ "T1.4|": [0, 2], "T2.4|": [2, 3], "T4.2|": [3, 4] });
  });

  it("date reali per i passi fatti, in corso mai prima di oggi, da fare da oggi", () => {
    const i = input({
      types: chain,
      today: "2026-11-18",
      defaults: { "T0.1": 2, "P1.3": 2, "T1.4": 2, "T4.1": 2 },
      documents: [doc("asdp/kickoff/pack.md", "T0.1a", "Approvato"), doc("asdp/kickoff/verbale.md", "T0.1", "In corso")],
      plans: [{ intervention_id: "id-I01", type_code: "T0.1a", feature: "", days: 1 }],
      dates: [
        { path: "asdp/kickoff/pack.md", started_at: "2026-11-09T09:00:00Z", done_at: "2026-11-10T16:00:00Z", last_at: "2026-11-10T16:00:00Z" },
        { path: "asdp/kickoff/verbale.md", started_at: "2026-11-11T09:00:00Z", done_at: null, last_at: "2026-11-12T09:00:00Z" },
      ],
    });
    const [p] = plan(i);
    expect(p.steps[0]).toMatchObject({ status: "done", start: 0, end: 2, delay: 1, critical: false, editable: false });
    expect(p.steps[1]).toMatchObject({ status: "progress", start: 2, end: 8, critical: true, editable: true });
    expect(p.steps[2]).toMatchObject({ status: "todo", start: 8, end: 10 });
    expect(p.slip).toBe(1);
    expect(p.critical).not.toContain("T0.1a|");
  });

  it("un documento riaperto torna tra i passi aperti e tiene l'inizio reale", () => {
    const i = input({
      types: chain,
      today: "2026-11-18",
      documents: [doc("asdp/kickoff/pack.md", "T0.1a", "In corso")],
      dates: [{ path: "asdp/kickoff/pack.md", started_at: "2026-11-09T09:00:00Z", done_at: "2026-11-10T16:00:00Z", last_at: "2026-11-17T09:00:00Z" }],
    });
    expect(plan(i)[0].steps[0]).toMatchObject({ status: "progress", start: 0, end: 8 });
  });

  it("un documento fatto senza eventi ha date non note e non conta nel ritardo", () => {
    const i = input({ types: chain, documents: [doc("asdp/kickoff/pack.md", "T0.1a", "Completo")] });
    const [p] = plan(i);
    expect(p.steps[0]).toMatchObject({ status: "done", unknownDates: true, start: 0, end: 0, delay: null });
    expect(p.steps[1]).toMatchObject({ start: 0 });
  });

  it("un documento di prodotto non pronto sta nel piano del primo intervento, gli altri lo aspettano", () => {
    const types = [type("T2.4", 2, [], { scope: "prodotto" }), type("T4.1", 4, ["T2.4"])];
    const plans = plan(input({ types, interventions: [intervention("I02"), intervention("I01")], defaults: { "T2.4": 3, "T4.1": 2 } }));
    expect(plans.map((p) => p.intervention.code)).toEqual(["I01", "I02"]);
    expect(span(plans[0])).toEqual({ "T2.4|": [0, 3], "T4.1|": [3, 5] });
    const [waited, next] = plans[1].steps;
    expect(waited).toMatchObject({ owner: "I01", start: 0, end: 3, critical: false, editable: false });
    expect(next).toMatchObject({ start: 3, end: 5, critical: true, wait: { intervention: "I01", code: "T2.4", from: 0, until: 3 } });
    expect(plans[1].end).toBe(5);
  });

  it("una durata provata in pagina sposta il piano; scostamento sulla fine dell'intervento", () => {
    const i = input({
      types: chain,
      defaults: { "T0.1a": 2, "T0.1": 2, "P1.3": 2, "T1.4": 2, "T4.1": 2 },
      interventions: [intervention("I01", { end_date: "2026-11-20", docs_due_date: "2026-11-13" })],
    });
    const model = buildPlanModel(i);
    const [p] = schedulePlans(model);
    expect(planLastDay(model, p.end)).toBe("2026-11-20");
    expect(p.delay).toBe(0);
    const [longer] = schedulePlans(model, { [overrideKey("I01", "P1.3|")]: 5 });
    expect(longer.delay).toBe(3);
    expect(longer.steps.find((s) => s.id === "P1.3|")).toMatchObject({ days: 5, estimated: true });
    expect(planSummary(model, longer)).toMatchObject({
      expected_end: "2026-11-25",
      planned_end: "2026-11-20",
      delay_days: 3,
      documents_ready: "2026-11-25",
      documents_due: "2026-11-13",
    });
  });

  it("le festività non sono giorni di lavoro", () => {
    const i = input({ types: [type("T0.1a", 0)], defaults: { "T0.1a": 2 }, interventions: [intervention("I01", { start_date: "2026-12-07" })], today: "2026-12-07" });
    const model = buildPlanModel(i);
    expect(planLastDay(model, schedulePlans(model)[0].end)).toBe("2026-12-09");
  });
});
