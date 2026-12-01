import { describe, expect, it } from "vitest";
import { splitFrontMatter } from "./front-matter";
import { planApproval, planSave } from "./save-rules";

const doc = (front: string, body = "Testo.\n") => `---\n${front}\n---\n\n${body}`;
const APPROVED = doc(
  [
    "stato: Approvato",
    "versione: '1.0'",
    "approvato_da: Paola (PM)",
    "approvato_il: 2026-11-20",
    "versione_approvata: '1.0'",
    "evidenza_approvazione: commit abc",
    "gate: G1",
  ].join("\n"),
);
const front = (content: string) => splitFrontMatter(content).frontMatter;
const ok = <T extends object>(plan: T | { error: string }): Exclude<T, { error: string }> => {
  if ("error" in plan) throw new Error(`atteso un piano, avuto ${plan.error}`);
  return plan as Exclude<T, { error: string }>;
};

describe("planSave", () => {
  it("salva com'è un file che non è Markdown", () => {
    expect(planSave({ path: "a.csv", previous: "x", content: "y", level: "edit" })).toEqual({
      content: "y",
      note: "",
      kind: undefined,
    });
  });

  it("rifiuta un frontespizio non valido o tolto", () => {
    const previous = doc("stato: In corso");
    expect(planSave({ path: "a.md", previous, content: "---\nstato: [\n---\nx", level: "edit" })).toEqual({
      error: "invalid_front_matter",
    });
    expect(planSave({ path: "a.md", previous, content: "solo testo", level: "edit" })).toEqual({
      error: "missing_front_matter",
    });
  });

  it("non lascia approvare con un salvataggio normale, neanche a chi approva", () => {
    const previous = doc("stato: Completo\napprovato_da:\napprovato_il:");
    const content = doc("stato: Approvato\napprovato_da: Io\napprovato_il: 2026-12-01");
    expect(planSave({ path: "a.md", previous, content, level: "approve" })).toEqual({ error: "approval_fields" });
  });

  it("riporta In corso un Approvato con il testo cambiato e svuota i dati di approvazione", () => {
    const plan = ok(planSave({ path: "a.md", previous: APPROVED, content: APPROVED.replace("Testo.", "Altro."), level: "edit" }));
    expect(front(plan.content)).toMatchObject({ stato: "In corso", approvato_da: null, gate: null, versione: "1.0" });
    expect(plan.note).toContain("torna In corso");
  });

  it("lascia invariato un Approvato salvato senza cambiare il testo", () => {
    const plan = ok(planSave({ path: "a.md", previous: APPROVED, content: APPROVED, level: "edit" }));
    expect(plan).toEqual({ content: APPROVED, note: "", kind: undefined });
  });

  it("ritiro da una skill: Completo resta Completo e va in approvazione", () => {
    const content = APPROVED.replace("stato: Approvato", "stato: Completo").replace("Testo.", "Altro.");
    const plan = ok(planSave({ path: "a.md", previous: APPROVED, content, level: "edit" }));
    expect(front(plan.content)).toMatchObject({ stato: "Completo", approvato_da: null, evidenza_approvazione: null });
    expect(plan.kind).toBe("complete");
    expect(plan.note).toContain("torna Completo");
  });

  it("ritiro da una skill verso In corso", () => {
    const content = APPROVED.replace("stato: Approvato", "stato: In corso").replace("Testo.", "Altro.");
    const plan = ok(planSave({ path: "a.md", previous: APPROVED, content, level: "edit" }));
    expect(front(plan.content)).toMatchObject({ stato: "In corso", approvato_da: null });
    expect(plan.note).toContain("torna In corso");
  });

  it("Completo → In corso è «Richiedi modifiche» solo per chi approva", () => {
    const previous = doc("stato: Completo");
    const content = doc("stato: In corso");
    expect(ok(planSave({ path: "a.md", previous, content, level: "approve" })).kind).toBe("request_changes");
    expect(ok(planSave({ path: "a.md", previous, content, level: "edit" })).kind).toBeUndefined();
  });

  it("un passo del flusso tiene il suo tipo e può cambiare lo stato Approvato", () => {
    const previous = doc("stato: Completo\napprovato_da:");
    const content = doc("stato: Approvato\napprovato_da: Io");
    expect(planSave({ path: "a.md", previous, content, level: "approve", kind: "approve" })).toEqual({
      content,
      note: "",
      kind: "approve",
    });
  });
});

const gate = { name: "G1", approver: "PM", checklist: ["Letto", "Verificato"] };
const base = {
  fileName: "PSW-T1.4.md",
  gate,
  today: "2026-12-01",
  approver: "Paola Rossi (PM)",
  lastCommitId: "0123456789abcdef",
};

describe("planApproval", () => {
  it("rifiuta un passo che non parte dallo stato giusto o senza frontespizio", () => {
    expect(planApproval({ ...base, step: "approve", previous: doc("stato: In corso") })).toEqual({ error: "invalid_state" });
    expect(planApproval({ ...base, step: "complete", previous: "senza frontespizio" })).toEqual({ error: "invalid_state" });
  });

  it("complete: Completo e data di completamento solo se il campo c'è", () => {
    const withDate = ok(planApproval({ ...base, step: "complete", previous: doc("stato: In corso\ncompletato_il:") }));
    expect(front(withDate.content)).toMatchObject({ stato: "Completo", completato_il: "2026-12-01" });
    expect(withDate.message).toBe("Segna come completo PSW-T1.4.md");
    const without = ok(planApproval({ ...base, step: "complete", previous: doc("stato: Da fare") }));
    expect(front(without.content)).not.toHaveProperty("completato_il");
  });

  it("approve: serve tutta la checklist e, col cliente, l'evidenza", () => {
    const previous = doc("stato: Completo");
    expect(planApproval({ ...base, step: "approve", previous, checked: ["Letto"] })).toEqual({ error: "incomplete" });
    const external = { ...gate, externalEvidence: true };
    expect(planApproval({ ...base, gate: external, step: "approve", previous, checked: gate.checklist, evidence: " " })).toEqual({
      error: "incomplete",
    });
  });

  it("approve: dati di approvazione, gate e checklist nel messaggio", () => {
    const plan = ok(
      planApproval({ ...base, step: "approve", previous: doc("stato: Completo\nversione: '1.2'"), checked: gate.checklist }),
    );
    expect(front(plan.content)).toMatchObject({
      stato: "Approvato",
      approvato_da: "Paola Rossi (PM)",
      approvato_il: "2026-12-01",
      versione_approvata: "1.2",
      gate: "G1",
      evidenza_approvazione: "commit 01234567",
    });
    expect(plan.message).toBe("Approva PSW-T1.4.md (G1)\n\n- [x] Letto\n- [x] Verificato");
  });

  it("approve: l'evidenza scritta finisce nel frontespizio e nel messaggio", () => {
    const plan = ok(
      planApproval({ ...base, step: "approve", previous: doc("stato: Completo"), checked: gate.checklist, evidence: " Email del PO " }),
    );
    expect(front(plan.content).evidenza_approvazione).toBe("Email del PO");
    expect(plan.message).toContain("\n\nEvidenza: Email del PO");
  });

  it("richiesta di modifiche e revoca vogliono un motivo", () => {
    expect(planApproval({ ...base, step: "request_changes", previous: doc("stato: Completo"), reason: "  " })).toEqual({
      error: "incomplete",
    });
    const changes = ok(planApproval({ ...base, step: "request_changes", previous: doc("stato: Completo"), reason: "Manca F02" }));
    expect(front(changes.content).stato).toBe("In corso");
    expect(changes.message).toBe("Richiede modifiche a PSW-T1.4.md\n\nManca F02");
  });

  it("revoca: In corso e dati di approvazione svuotati", () => {
    const plan = ok(planApproval({ ...base, step: "revoke", previous: APPROVED, reason: "Errore" }));
    expect(front(plan.content)).toMatchObject({ stato: "In corso", approvato_da: null, approvato_il: null, gate: null });
    expect(plan.message).toBe("Revoca l'approvazione di PSW-T1.4.md\n\nErrore");
  });
});
