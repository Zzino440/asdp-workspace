import { describe, expect, it } from "vitest";
import { nextStep, type NextStep } from "./project-steps";

const step = (code: string, phase: number): NextStep => ({
  code,
  name: code,
  phase,
  skill: `asdp:${code}`,
  perFeature: false,
  feature: null,
  doc: null,
  review: false,
  missing: [],
});

describe("nextStep", () => {
  const open = [step("T0.1", 0), step("T1.4", 1), step("T2.4", 2), step("T4.1", 4)];

  it("il prossimo è il primo aperto dalla fase attuale; i precedenti sono arretrati", () => {
    const { next, behind } = nextStep(open, 2);
    expect(next?.code).toBe("T2.4");
    expect(behind.map((s) => s.code)).toEqual(["T0.1", "T1.4"]);
  });

  it("senza aperti dalla fase attuale in poi, il prossimo è il primo arretrato", () => {
    const { next, behind } = nextStep([step("T0.1", 0), step("T1.4", 1)], 3);
    expect(next?.code).toBe("T0.1");
    expect(behind.map((s) => s.code)).toEqual(["T1.4"]);
  });

  it("senza passi aperti non c'è prossimo passo", () => {
    expect(nextStep([], 2)).toEqual({ next: null, behind: [], parallel: [] });
  });
});
