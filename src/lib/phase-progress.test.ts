import { describe, expect, it } from "vitest";
import { phaseProgress } from "./phase-progress";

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
});
