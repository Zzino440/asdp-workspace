import { describe, expect, it } from "vitest";
import { exportFileName } from "./index";
import { phaseFolderName } from "../publish";

describe("exportFileName", () => {
  it("tipo e titolo, senza i caratteri che SharePoint e Windows rifiutano", () => {
    expect(exportFileName("T1.4", 'Analisi: "Portale" / v2?', "docx")).toBe("T1.4 – Analisi Portale v2.docx");
    expect(exportFileName(null, "Note", "pdf")).toBe("Note.pdf");
  });
  it("taglia i titoli troppo lunghi", () => {
    expect(exportFileName("T1.4", "x".repeat(300), "pdf").length).toBeLessThanOrEqual(124);
  });
});

describe("phaseFolderName", () => {
  it("cartella della fase o «Altri documenti»", () => {
    expect(phaseFolderName(1)).toMatch(/^Fase 1 - /);
    expect(phaseFolderName(null)).toBe("Altri documenti");
  });
});
