import { describe, expect, it } from "vitest";
import type { MapDoc, NextStep } from "./percorso";
import { isActionable, isWaiting, latestPerDocument, sortGroups, splitRows, workRows, type StepKind } from "./work-rows";

const TODAY = "2026-12-01";
const SOON = "2026-12-08";

const doc = (path: string, state: string, extra: Partial<MapDoc> = {}): MapDoc => ({
  path,
  href: `/doc/${path}`,
  title: path,
  state,
  version: null,
  typeCode: "T2.4",
  feature: null,
  intervention: "I01",
  owner: null,
  deadline: null,
  questions: [],
  changesRequested: null,
  attachments: [],
  ...extra,
});

const step = (code: string, kind: StepKind, d: MapDoc | null = null) => ({
  kind,
  step: {
    code,
    name: code,
    phase: 2,
    skill: `asdp:${code}`,
    perFeature: false,
    feature: null,
    doc: d,
    review: false,
    action: d ? "complete" : "create",
    missing: [],
  } satisfies NextStep,
});

const mineOnly = { mine: false, people: ["Marco Rinaldi (PM)"], roles: ["PM"] };
const open = { id: "D1", title: "", answered: false, status: "aperta" as const };

describe("workRows", () => {
  it("mette in testa il prossimo passo, poi fase attuale, anticipabili e arretrati", () => {
    const rows = workRows(
      [step("T0.1", "behind"), step("T3.1", "ahead"), step("T2.4", "current"), step("P1.3", "next")],
      [],
      TODAY,
      SOON,
    );
    expect(rows.map((r) => r.step?.code)).toEqual(["P1.3", "T2.4", "T3.1", "T0.1"]);
  });

  it("le modifiche richieste passano davanti al prossimo passo e restano sempre in vista", () => {
    const changed = doc("a.md", "In corso", { changesRequested: { by: "Marco", reason: "Manca il costo", at: "" } });
    const rows = workRows([step("P1.3", "next"), step("T2.4", "behind", changed)], [], TODAY, SOON);
    expect(rows[0].doc?.path).toBe("a.md");
    expect(rows[0].pinned).toBe(true);
    expect(rows[1].pinned).toBe(false);
  });

  it("una scadenza passata è in vista, una vicina no", () => {
    const late = doc("late.md", "In corso", { deadline: "2026-11-20" });
    const near = doc("near.md", "In corso", { deadline: "2026-12-05" });
    const far = doc("far.md", "In corso", { deadline: "2027-01-12" });
    const rows = workRows([step("A", "behind", late), step("B", "behind", near), step("C", "behind", far)], [], TODAY, SOON);
    expect(rows.map((r) => [r.key, r.deadline, r.overdue, r.pinned])).toEqual([
      ["late.md", "2026-11-20", true, true],
      ["near.md", "2026-12-05", false, false],
      ["far.md", null, false, false],
    ]);
  });

  it("un documento che è anche un passo è una riga sola, con le sue domande", () => {
    const d = doc("f05.md", "In corso", { typeCode: "T4.2", questions: [open] });
    const rows = workRows([step("T4.2", "ahead", d)], [{ typeName: "Analisi Tecnica", phase: 4, doc: d, approvers: null }], TODAY, SOON);
    expect(rows).toHaveLength(1);
    expect(rows[0].questions).toBe(true);
  });

  it("le domande copiate nella T1.4 e quelle rimandate non contano", () => {
    const inherited = doc("t14.md", "In corso", { typeCode: "T1.4", questions: [open] });
    const later = doc("p13.md", "In corso", { typeCode: "P1.3", questions: [{ ...open, status: "rimandata" }] });
    const docs = [inherited, later].map((d) => ({ typeName: "x", phase: 1, doc: d, approvers: null }));
    expect(workRows([], docs, TODAY, SOON)).toEqual([]);
  });

  it("un documento Completo è una riga in attesa di chi approva, senza azione", () => {
    const waiting = doc("done.md", "Completo");
    const rows = workRows([], [{ typeName: "Architettura", phase: 2, doc: waiting, approvers: mineOnly }], TODAY, SOON);
    expect(rows).toHaveLength(1);
    expect(rows[0].approvers).toBe(mineOnly);
    expect(isActionable(rows[0])).toBe(false);
  });

  it("un documento senza segnali non è una riga", () => {
    const quiet = [doc("ok.md", "Approvato"), doc("wip.md", "In corso")].map((d) => ({ typeName: "x", phase: 1, doc: d, approvers: null }));
    expect(workRows([], quiet, TODAY, SOON)).toEqual([]);
  });
});

describe("splitRows", () => {
  it("tiene tre righe in vista e le altre dietro «Altri N»", () => {
    const rows = workRows(["A", "B", "C", "D", "E"].map((c) => step(c, "current")), [], TODAY, SOON);
    const { shown, hidden } = splitRows(rows);
    expect(shown.map((r) => r.step?.code)).toEqual(["A", "B", "C"]);
    expect(hidden.map((r) => r.step?.code)).toEqual(["D", "E"]);
  });

  it("modifiche richieste e scadenze passate restano in vista anche oltre il limite", () => {
    const late = (path: string) => doc(path, "In corso", { deadline: "2026-11-20" });
    const rows = workRows(
      [step("P1.3", "next"), ...["a", "b", "c"].map((p) => step(p, "behind", late(`${p}.md`))), step("T3.1", "ahead")],
      [],
      TODAY,
      SOON,
    );
    const { shown, hidden } = splitRows(rows);
    expect(shown.map((r) => r.key)).toEqual(["P1.3/", "a.md", "b.md", "c.md"]);
    expect(hidden.map((r) => r.step?.code)).toEqual(["T3.1"]);
  });
});

describe("isWaiting", () => {
  it("vale per il documento Completo in attesa di chi approva, non per la sola scadenza vicina", () => {
    const docs = [
      { typeName: "Architettura", phase: 2, doc: doc("done.md", "Completo"), approvers: mineOnly },
      { typeName: "Rischi", phase: 3, doc: doc("near.md", "In corso", { deadline: "2026-12-05" }), approvers: null },
    ];
    expect(workRows([], docs, TODAY, SOON).map((r) => [r.key, isWaiting(r)])).toEqual([
      ["done.md", true],
      ["near.md", false],
    ]);
  });
});

describe("latestPerDocument", () => {
  it("tiene l'evento più recente di ogni documento, fino al limite", () => {
    const event = (project_id: string, path: string, n: number) => ({ project_id, path, n });
    const events = [event("p1", "a.md", 1), event("p1", "a.md", 2), event("p2", "a.md", 3), event("p1", "b.md", 4), event("p1", "c.md", 5)];
    expect(latestPerDocument(events, 3).map((e) => e.n)).toEqual([1, 3, 4]);
  });
});

describe("sortGroups", () => {
  const group = (name: string, intervention: string, rows: ReturnType<typeof workRows>) => ({ project: { name, intervention }, rows });

  it("prima i blocchi con qualcosa da fare, per urgenza; in fondo quelli senza righe", () => {
    const changed = doc("a.md", "In corso", { changesRequested: { by: "Marco", reason: "", at: "" } });
    const sorted = sortGroups([
      group("Alfa", "I01", []),
      group("Beta", "I01", workRows([step("T0.1", "behind")], [], TODAY, SOON)),
      group("Gamma", "I01", workRows([step("P1.3", "next")], [], TODAY, SOON)),
      group("Zeta", "I01", workRows([step("T2.4", "current", changed)], [], TODAY, SOON)),
    ]);
    expect(sorted.map((g) => g.project.name)).toEqual(["Zeta", "Gamma", "Beta", "Alfa"]);
  });

  it("a parità ordina per nome del progetto e poi per intervento", () => {
    const sorted = sortGroups([group("Beta", "I02", []), group("Beta", "I01", []), group("Alfa", "I01", [])]);
    expect(sorted.map((g) => `${g.project.name} ${g.project.intervention}`)).toEqual(["Alfa I01", "Beta I01", "Beta I02"]);
  });
});
