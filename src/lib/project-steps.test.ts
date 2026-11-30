import { describe, expect, it } from "vitest";
import { nextStep, type NextStep } from "./project-steps";

const step = (code: string, phase: number, missing: string[] = [], feature: string | null = null): NextStep => ({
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
    expect(nextStep([], 2)).toEqual({ next: null, goal: null, behind: [], parallel: [] });
  });

  it("se al passo consigliato manca un prerequisito, il prossimo è il prerequisito", () => {
    const { next, goal, behind } = nextStep([step("T0.1", 0), step("T1.4", 1), step("T2.2", 2, ["T1.4"])], 2);
    expect(next?.code).toBe("T1.4");
    expect(goal?.code).toBe("T2.2");
    expect(behind.map((s) => s.code)).toEqual(["T0.1"]);
  });

  it("risale la catena dei prerequisiti fino al primo passo che si può fare", () => {
    const { next, goal } = nextStep([step("P1.3", 1), step("T1.4", 1, ["P1.3"]), step("T2.2", 2, ["T1.4"])], 2);
    expect(next?.code).toBe("P1.3");
    expect(goal?.code).toBe("T2.2");
  });

  it("per un tipo per-feature il prerequisito è quello della stessa Feature", () => {
    const open = [step("T4.3-INDEX", 4, ["T4.2"], "F02"), step("T4.2", 4, [], "F01"), step("T4.2", 4, [], "F02")];
    const { next, goal } = nextStep(open, 4);
    expect(next).toBe(open[2]);
    expect(goal).toBe(open[0]);
  });

  it("senza un passo aperto per il prerequisito resta il passo consigliato", () => {
    const { next, goal } = nextStep([step("T2.2", 2, ["T1.4"])], 2);
    expect(next?.code).toBe("T2.2");
    expect(goal).toBeNull();
  });
});
