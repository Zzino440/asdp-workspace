import { describe, expect, it } from "vitest";
import { exportFileName, publishLabel } from "./index";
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

describe("publishLabel", () => {
  it("usa il codice del tipo per i documenti di progetto", () => {
    expect(publishLabel("T1.4", "asdp/functional-analysis/T1.4-AnalisiFunzionale.md", false)).toBe("T1.4");
  });
  it("usa il nome del file per i documenti per Feature", () => {
    expect(publishLabel("T4.3-part", "asdp/delivery/T4.3-F01-US02.md", true)).toBe("T4.3-F01-US02");
    expect(exportFileName(publishLabel("T4.2", "asdp/delivery/T4.2-F01.md", true), "Login", "docx")).not.toBe(
      exportFileName(publishLabel("T4.2", "asdp/delivery/T4.2-F02.md", true), "Login", "docx"),
    );
  });
});
