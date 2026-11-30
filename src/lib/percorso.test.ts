import { describe, expect, it } from "vitest";
import type { ReviewEvent } from "./document-status";
import type { Intervention } from "./interventions";
import {
  derivePath,
  type MapDoc,
  type MapType,
  missingRequires,
  type NextStep,
  nextStep,
  parallelSteps,
  type PathInput,
  phaseComplete,
  phaseProgress,
  productReviewDue,
} from "./percorso";

const doc = (state: string, feature: string | null = null): MapDoc => ({
  path: `asdp/x-${state}-${feature ?? ""}.md`,
  href: "",
  title: "",
  state,
  version: null,
  typeCode: null,
  feature,
  intervention: null,
  owner: null,
  deadline: null,
  questions: [],
  changesRequested: null,
  attachments: [],
});

const type = (
  code: string,
  phase: number,
  requires: string[],
  docs: MapDoc[] = [],
  perFeature = false,
  optional = false,
): MapType => ({
  code,
  name: code,
  phase,
  skill: `asdp:${code}`,
  perFeature,
  optional,
  skippable: true,
  skipped: null,
  scope: "intervento",
  pendingReview: false,
  requires,
  docs,
});

const step = (code: string, phase: number, missing: string[] = [], review = false): NextStep => ({
  code,
  name: code,
  phase,
  skill: `asdp:${code}`,
  perFeature: false,
  feature: null,
  doc: null,
  review,
  missing: missing.map((c) => ({ code: c, name: c, phase: 0 })),
});

describe("missingRequires", () => {
  const types = [
    type("T1.4", 1, [], [doc("Completo")]),
    type("T2.2", 2, ["T1.4"]),
    type("T4.1", 4, ["T1.4"]),
    type("T4.2", 4, ["T4.1", "T2.2"], [doc("In corso", "F01")], true),
    type("T4.3-INDEX", 4, ["T4.2"], [], true),
  ];

  it("considera pronto un tipo Completo o Approvato", () => {
    expect(missingRequires(types, ["T1.4"], null)).toEqual([]);
  });

  it("segnala i tipi senza documenti o non pronti", () => {
    expect(missingRequires(types, ["T4.1", "T2.2"], "F01").map((m) => m.code)).toEqual(["T4.1", "T2.2"]);
  });

  it("valuta un tipo per-feature sulla stessa Feature", () => {
    expect(missingRequires(types, ["T4.2"], "F01").map((m) => m.code)).toEqual(["T4.2"]);
    const ready = [...types.slice(0, 3), type("T4.2", 4, [], [doc("Approvato", "F01"), doc("In corso", "F02")], true)];
    expect(missingRequires(ready, ["T4.2"], "F01")).toEqual([]);
    expect(missingRequires(ready, ["T4.2"], "F02").map((m) => m.code)).toEqual(["T4.2"]);
  });

  it("ignora un tipo facoltativo che manca, ma non uno facoltativo creato e non pronto", () => {
    const evolutiva = [type("T4.1", 4, [], [doc("Completo")]), type("T2.2", 2, [], [], false, true)];
    expect(missingRequires(evolutiva, ["T4.1", "T2.2"], null)).toEqual([]);
    const started = [evolutiva[0], type("T2.2", 2, [], [doc("In corso")], false, true)];
    expect(missingRequires(started, ["T2.2"], null).map((m) => m.code)).toEqual(["T2.2"]);
  });
});

describe("parallelSteps", () => {
  it("propone i passi delle fasi successive con i prerequisiti pronti", () => {
    const next = step("T2.2", 2);
    const open = [next, step("T2.4", 2), step("T3.1", 3, ["T2.2"]), step("T4.1", 4), step("T4.2", 4, ["T4.1", "T2.2"])];
    expect(parallelSteps(open, next).map((s) => s.code)).toEqual(["T4.1"]);
  });

  it("non propone le revisioni dei documenti di prodotto", () => {
    const next = step("T1.4", 1);
    expect(parallelSteps([next, step("T2.4", 2, [], true), step("T4.1", 4)], next).map((s) => s.code)).toEqual(["T4.1"]);
  });

  it("non propone nulla senza prossimo passo", () => {
    expect(parallelSteps([step("T4.1", 4)], null)).toEqual([]);
  });
});

describe("phaseProgress", () => {
  const approved = { state: "Approvato", feature: null };
  it("un tipo facoltativo senza documenti non è atteso", () => {
    const types = [
      { phase: 2, perFeature: false, optional: true, docs: [] },
      { phase: 2, perFeature: false, docs: [approved] },
    ];
    expect(phaseProgress(types, [], 2)).toEqual({ expected: 1, ready: 1, started: true });
  });
  it("un tipo facoltativo creato conta come gli altri", () => {
    const types = [
      { phase: 2, perFeature: false, optional: true, docs: [{ state: "In corso", feature: null }] },
      { phase: 2, perFeature: false, docs: [approved] },
    ];
    expect(phaseProgress(types, [], 2)).toEqual({ expected: 2, ready: 1, started: true });
  });
  it("un documento di prodotto da rivedere nell'intervento non è pronto", () => {
    const types = [{ phase: 2, perFeature: false, pendingReview: true, docs: [approved] }];
    expect(phaseProgress(types, [], 2)).toEqual({ expected: 1, ready: 0, started: true });
  });
  it("una fase di soli facoltativi assenti non ha documenti attesi", () => {
    const types = [{ phase: 0, perFeature: false, optional: true, docs: [] }];
    expect(phaseProgress(types, [], 0)).toEqual({ expected: 0, ready: 0, started: false });
  });
  it("un tipo per-feature senza Feature vale come un documento atteso", () => {
    const types = [
      { phase: 4, perFeature: false, docs: [approved] },
      { phase: 4, perFeature: true, docs: [] },
    ];
    expect(phaseProgress(types, [], 4)).toEqual({ expected: 2, ready: 1, started: true });
  });
});

describe("phaseComplete", () => {
  const approved = { state: "Approvato", feature: null };
  it("una fase di soli facoltativi assenti è completa", () => {
    expect(phaseComplete([{ phase: 0, perFeature: false, optional: true, docs: [] }], [], 0)).toBe(true);
  });
  it("una fase con un documento da fare non è completa", () => {
    const types = [
      { phase: 1, perFeature: false, docs: [approved] },
      { phase: 1, perFeature: false, docs: [{ state: "In corso", feature: null }] },
    ];
    expect(phaseComplete(types, [], 1)).toBe(false);
  });
  it("senza Feature la fase 4 non è completa con il solo backlog", () => {
    const types = [
      { phase: 4, perFeature: false, docs: [approved] },
      { phase: 4, perFeature: true, docs: [] },
    ];
    expect(phaseComplete(types, [], 4)).toBe(false);
  });
});

const featureStep = (code: string, phase: number, missing: string[] = [], feature: string | null = null): NextStep => ({
  code,
  name: code,
  phase,
  skill: `asdp:${code}`,
  perFeature: feature !== null,
  feature,
  doc: null,
  review: false,
  missing: missing.map((m) => ({ code: m, name: m, phase: 0 })),
});

describe("nextStep", () => {
  const open = [featureStep("T0.1", 0), featureStep("T1.4", 1), featureStep("T2.4", 2), featureStep("T4.1", 4)];

  it("il prossimo è il primo aperto dalla fase attuale; i precedenti sono arretrati", () => {
    const { next, behind } = nextStep(open, 2);
    expect(next?.code).toBe("T2.4");
    expect(behind.map((s) => s.code)).toEqual(["T0.1", "T1.4"]);
  });

  it("senza aperti dalla fase attuale in poi, il prossimo è il primo arretrato", () => {
    const { next, behind } = nextStep([featureStep("T0.1", 0), featureStep("T1.4", 1)], 3);
    expect(next?.code).toBe("T0.1");
    expect(behind.map((s) => s.code)).toEqual(["T1.4"]);
  });

  it("senza passi aperti non c'è prossimo passo", () => {
    expect(nextStep([], 2)).toEqual({ next: null, goal: null, behind: [], parallel: [] });
  });

  it("se al passo consigliato manca un prerequisito, il prossimo è il prerequisito", () => {
    const { next, goal, behind } = nextStep([featureStep("T0.1", 0), featureStep("T1.4", 1), featureStep("T2.2", 2, ["T1.4"])], 2);
    expect(next?.code).toBe("T1.4");
    expect(goal?.code).toBe("T2.2");
    expect(behind.map((s) => s.code)).toEqual(["T0.1"]);
  });

  it("risale la catena dei prerequisiti fino al primo passo che si può fare", () => {
    const { next, goal } = nextStep([featureStep("P1.3", 1), featureStep("T1.4", 1, ["P1.3"]), featureStep("T2.2", 2, ["T1.4"])], 2);
    expect(next?.code).toBe("P1.3");
    expect(goal?.code).toBe("T2.2");
  });

  it("per un tipo per-feature il prerequisito è quello della stessa Feature", () => {
    const open = [featureStep("T4.3-INDEX", 4, ["T4.2"], "F02"), featureStep("T4.2", 4, [], "F01"), featureStep("T4.2", 4, [], "F02")];
    const { next, goal } = nextStep(open, 4);
    expect(next).toBe(open[2]);
    expect(goal).toBe(open[0]);
  });

  it("senza un passo aperto per il prerequisito resta il passo consigliato", () => {
    const { next, goal } = nextStep([featureStep("T2.2", 2, ["T1.4"])], 2);
    expect(next?.code).toBe("T2.2");
    expect(goal).toBeNull();
  });
});

// derivePath: dati come li carica loadPathInput.
const intervention = (code: string, over: Partial<Intervention> = {}): Intervention => ({
  id: `id-${code}`,
  code,
  name: code,
  nature: "greenfield",
  current_phase: 1,
  status: "aperto",
  start_date: null,
  end_date: null,
  created_at: `2026-0${Number(code.slice(1))}-01T00:00:00Z`,
  ...over,
});
const row = (code: string, phase: number, over: Partial<PathInput["types"][number]> = {}) => ({
  code,
  name: code,
  phase,
  skill_name: `asdp:${code}`,
  per_feature: false,
  requires: [],
  optional_for: [],
  scope: "intervento",
  skippable: true,
  ...over,
});
const file = (path: string, type: string | null, stato: string | null, inIntervention: string | null = "I01") => ({
  path,
  document_type: type,
  intervention: inIntervention,
  front_matter: stato ? { stato, titolo: path } : {},
  questions: [],
});
const input = (over: Partial<PathInput> = {}): PathInput => ({
  projectId: "p",
  nature: "greenfield",
  phase: 0,
  types: [row("P1.3", 1), row("T1.4", 1, { requires: ["P1.3"] }), row("T2.2", 2, { scope: "prodotto", optional_for: ["evolutiva"] })],
  documents: [],
  reviews: [],
  productEvents: [],
  skipped: [],
  interventions: [intervention("I01")],
  members: [
    { user_id: "u-af", name: "Anna", roles: ["af"] },
    { user_id: "u-pm", name: "Paolo", roles: ["pm"] },
  ],
  permissions: [
    { role: "af", document_type: "P1.3", level: "edit" },
    { role: "af", document_type: "T1.4", level: "edit" },
    { role: "pm", document_type: "T2.2", level: "approve" },
    { role: "tl", document_type: "T2.2", level: "edit" },
  ],
  ...over,
});
const review = (path: string, kind: string, created_at: string): ReviewEvent => ({
  path,
  kind,
  author_name: "Paolo",
  detail: kind === "request_changes" ? "Manca il glossario" : null,
  created_at,
});

describe("derivePath", () => {
  it("passi aperti, prossimo passo e turno di chi ci lavora", () => {
    const p = derivePath(input(), { userId: "u-af" });
    expect(p.open.map((s) => s.code)).toEqual(["P1.3", "T1.4", "T2.2"]);
    expect(p.next?.code).toBe("P1.3");
    expect(p.open[1].missing.map((m) => m.code)).toEqual(["P1.3"]);
    expect(p.turn).toMatchObject({ mine: true, roles: ["AF"] });
  });

  it("un intervento chiuso non ha prossimo passo", () => {
    const p = derivePath(input({ interventions: [intervention("I01", { status: "chiuso" })] }));
    expect(p.closed).toBe(true);
    expect(p.next).toBeNull();
    expect(p.turn).toBeNull();
    expect(p.open.length).toBeGreaterThan(0);
  });

  it("documenti dell'intervento scelto più quelli di prodotto", () => {
    const p = derivePath(
      input({
        interventions: [intervention("I01"), intervention("I02")],
        documents: [file("asdp/a.md", "P1.3", "Approvato", "I01"), file("asdp/interventi/I02/a.md", "P1.3", "In corso", "I02"), file("asdp/t22.md", "T2.2", "In corso", null)],
      }),
      { intervention: "I02" },
    );
    expect(p.mapTypes.find((t) => t.code === "P1.3")?.docs.map((d) => d.path)).toEqual(["asdp/interventi/I02/a.md"]);
    expect(p.mapTypes.find((t) => t.code === "T2.2")?.docs).toHaveLength(1);
  });

  it("un tipo saltato vale come facoltativo solo nel suo intervento", () => {
    const base = input({
      interventions: [intervention("I01"), intervention("I02")],
      skipped: [{ intervention_id: "id-I02", type_code: "P1.3", by: "Paolo", at: "2026-02-02" }],
    });
    expect(derivePath(base, { intervention: "I02" }).mapTypes[0]).toMatchObject({ optional: true, skipped: { by: "Paolo" } });
    expect(derivePath(base, { intervention: "I01" }).mapTypes[0].optional).toBe(false);
  });

  it("modifiche richieste dall'ultimo passo del flusso, con il documento In corso", () => {
    const p = derivePath(
      input({
        documents: [file("asdp/p13.md", "P1.3", "In corso")],
        reviews: [review("asdp/p13.md", "request_changes", "2026-03-02"), review("asdp/p13.md", "complete", "2026-03-01")],
      }),
    );
    expect(p.mapTypes[0].docs[0].changesRequested).toEqual({ by: "Paolo", reason: "Manca il glossario", at: "2026-03-02" });
  });

  it("modifiche richieste anche se dopo ci sono molti altri salvataggi nel progetto (regressione: finestra di 200 eventi)", () => {
    // reviews contiene solo i passi del flusso di approvazione: i salvataggi non li spingono fuori.
    const others = Array.from({ length: 250 }, (_, i) => review(`asdp/altro-${i}.md`, "complete", `2026-04-${String((i % 28) + 1).padStart(2, "0")}`));
    const p = derivePath(
      input({
        documents: [file("asdp/p13.md", "P1.3", "In corso")],
        reviews: [...others, review("asdp/p13.md", "request_changes", "2026-03-02")],
      }),
    );
    expect(p.mapTypes[0].docs[0].changesRequested?.reason).toBe("Manca il glossario");
  });

  it("documento di prodotto da rivedere in un intervento dopo I01: passo di revisione per chi approva", () => {
    const p = derivePath(
      input({
        interventions: [intervention("I01", { status: "chiuso" }), intervention("I02", { current_phase: 2 })],
        documents: [file("asdp/t22.md", "T2.2", "Approvato", null)],
      }),
      { intervention: "I02", userId: "u-pm" },
    );
    const t22 = p.open.find((s) => s.code === "T2.2");
    expect(t22?.review).toBe(true);
    expect(p.mapTypes.find((t) => t.code === "T2.2")?.pendingReview).toBe(true);
  });
});

describe("productReviewDue", () => {
  const product = file("asdp/t22.md", "T2.2", "Approvato", null);

  it("elenca gli interventi aperti dopo I01 in cui il documento non è stato rivisto", () => {
    const due = productReviewDue(input({ interventions: [intervention("I01"), intervention("I02")], documents: [product] }), product.path);
    expect(due).toEqual([{ code: "I02", name: "I02" }]);
  });

  it("non vale dove il tipo è facoltativo per la natura dell'intervento (regressione)", () => {
    const due = productReviewDue(
      input({ interventions: [intervention("I01"), intervention("I02", { nature: "evolutiva" })], documents: [product] }),
      product.path,
    );
    expect(due).toEqual([]);
  });

  it("non vale dove il tipo è stato saltato (regressione)", () => {
    const due = productReviewDue(
      input({
        interventions: [intervention("I01"), intervention("I02")],
        documents: [product],
        skipped: [{ intervention_id: "id-I02", type_code: "T2.2", by: "Paolo", at: "2026-02-02" }],
      }),
      product.path,
    );
    expect(due).toEqual([]);
  });

  it("si chiude con «Nessuna modifica» nell'intervento", () => {
    const due = productReviewDue(
      input({
        interventions: [intervention("I01"), intervention("I02")],
        documents: [product],
        productEvents: [{ path: product.path, kind: "confirm", intervention: "I02", created_at: "2026-02-03" }],
      }),
      product.path,
    );
    expect(due).toEqual([]);
  });
});
