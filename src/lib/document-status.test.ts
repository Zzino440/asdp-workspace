import { describe, expect, it } from "vitest";
import { approvalSteps, changesRequested, documentStatus, isOverdue, type ReviewEvent } from "./document-status";

const review = (kind: string): ReviewEvent => ({ path: "a.md", kind, author_name: "Paolo", detail: "Manca il glossario", created_at: "2026-03-02" });
const base = {
  state: "In corso",
  deadline: null,
  typeCode: "P1.3",
  hasSkill: true,
  isMarkdown: true,
  frontMatterError: null,
  level: "edit" as const,
  lastReview: undefined,
};

describe("changesRequested", () => {
  it("solo se l'ultimo passo è Richiede modifiche e il documento è In corso", () => {
    expect(changesRequested("In corso", review("request_changes"))).toEqual({ by: "Paolo", reason: "Manca il glossario", at: "2026-03-02" });
    expect(changesRequested("Completo", review("request_changes"))).toBeNull();
    expect(changesRequested("In corso", review("complete"))).toBeNull();
    expect(changesRequested("In corso", undefined)).toBeNull();
  });
});

describe("approvalSteps", () => {
  it("Completo per chi modifica, gli altri passi per chi approva", () => {
    expect(approvalSteps("In corso", { canEdit: true, canApprove: false })).toEqual(["complete"]);
    expect(approvalSteps("Completo", { canEdit: true, canApprove: false })).toEqual([]);
    expect(approvalSteps("Completo", { canEdit: true, canApprove: true })).toEqual(["approve", "request_changes"]);
    expect(approvalSteps("Approvato", { canEdit: true, canApprove: true })).toEqual(["revoke"]);
  });
});

describe("isOverdue", () => {
  it("scadenza passata e documento non pronto", () => {
    expect(isOverdue("2026-01-01", "In corso", "2026-02-01")).toBe(true);
    expect(isOverdue("2026-01-01", "Completo", "2026-02-01")).toBe(false);
    expect(isOverdue("2026-03-01", "In corso", "2026-02-01")).toBe(false);
    expect(isOverdue("", "In corso", "2026-02-01")).toBe(false);
    expect(isOverdue(null, "In corso", "2026-02-01")).toBe(false);
  });
});

describe("documentStatus", () => {
  it("chi modifica un documento del flusso", () => {
    expect(documentStatus(base)).toMatchObject({ inFlow: true, canEdit: true, canApprove: false, approvalSteps: ["complete"], answerable: true });
  });
  it("le D[N] della T1.4 non si rispondono lì", () => {
    expect(documentStatus({ ...base, typeCode: "T1.4" })).toMatchObject({ questionsInherited: true, answerable: false });
  });
  it("un file senza skill si modifica ma non ha flusso", () => {
    const s = documentStatus({ ...base, hasSkill: false, lastReview: review("request_changes") });
    expect(s).toMatchObject({ inFlow: false, canEdit: true, approvalSteps: [], changesRequested: null });
  });
  it("frontespizio non valido o sola lettura: niente modifica", () => {
    expect(documentStatus({ ...base, frontMatterError: "YAML" }).canEdit).toBe(false);
    expect(documentStatus({ ...base, level: "view" }).canEdit).toBe(false);
  });
  it("modifiche richieste nel flusso", () => {
    expect(documentStatus({ ...base, lastReview: review("request_changes") }).changesRequested?.by).toBe("Paolo");
  });
});
