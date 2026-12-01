import { describe, expect, it } from "vitest";
import { coherencePrompt, stepPrompt } from "./prompts";

const project = { code: "ABC", nature: "Greenfield", teams: false, meetings: "asdp/supporto/riunioni/" as string | null };
const step = (code: string, docPath: string | null = null) => ({ code, name: "Documento", skill: "asdp:skill", feature: null, docPath });
const LINE = "Le trascrizioni delle riunioni sono nei file di supporto, in asdp/supporto/riunioni/";

describe("stepPrompt, trascrizioni delle riunioni", () => {
  it("le indica nei passi che partono dalle riunioni, anche su un documento già creato", () => {
    expect(stepPrompt(project, step("T0.1"))).toContain(LINE);
    expect(stepPrompt(project, step("P1.3", "asdp/requirements/P1.3.md"))).toContain(LINE);
  });
  it("non le indica negli altri passi né quando la cartella è vuota", () => {
    expect(stepPrompt(project, step("T0.1a"))).not.toContain(LINE);
    expect(stepPrompt(project, step("T1.4"))).not.toContain(LINE);
    expect(stepPrompt({ ...project, meetings: null }, step("P1.3"))).not.toContain(LINE);
  });
  it("convive con la riga delle cartelle Teams", () => {
    const prompt = stepPrompt({ ...project, teams: true }, step("T0.1"));
    expect(prompt).toContain("«Verbali e trascrizioni»");
    expect(prompt).toContain(LINE);
  });
});

describe("coherencePrompt", () => {
  it("senza documento chiede il controllo dell'intervento", () => {
    const prompt = coherencePrompt({ code: "ABC", intervention: { code: "I02", name: "Export" } });
    expect(prompt).toContain("Progetto ABC, intervento I02 «Export»");
    expect(prompt).toContain("asdp:coherence-review");
    expect(prompt).toContain("tra i documenti dell'intervento");
  });
  it("con un documento lo confronta con quelli a monte", () => {
    const prompt = coherencePrompt({ code: "ABC" }, { name: "Backlog", docPath: "asdp/backlog/T4.1-BACKLOG.md" });
    expect(prompt).toContain("Backlog (asdp/backlog/T4.1-BACKLOG.md) con i documenti a monte");
    expect(prompt).not.toContain("intervento");
  });
});
