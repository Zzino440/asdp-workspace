import { describe, expect, it } from "vitest";
import { changesApproval, clearedApproval, withdrawsApproval } from "./approval-fields";

const approved = {
  stato: "Approvato",
  approvato_da: "Paola (PM)",
  approvato_il: "2026-11-20",
  versione_approvata: "1.0",
  evidenza_approvazione: "commit abc",
  gate: "G1",
};
// Come lo lascia una skill in aggiornamento: In corso e campi di approvazione vuoti.
const withdrawn = {
  ...approved,
  stato: "In corso",
  approvato_da: null,
  approvato_il: "",
  versione_approvata: null,
  evidenza_approvazione: null,
};

describe("changesApproval", () => {
  it("lascia passare l'aggiornamento di una skill su un documento Approvato", () => {
    expect(withdrawsApproval(approved, withdrawn, true)).toBe(true);
    expect(changesApproval(approved, withdrawn, true)).toBe(false);
  });

  it("senza cambi al testo il ritiro resta riservato a chi approva", () => {
    expect(changesApproval(approved, withdrawn, false)).toBe(true);
  });

  it("skill che manda subito in approvazione: Approvato → Completo con il testo cambiato", () => {
    expect(withdrawsApproval(approved, { ...withdrawn, stato: "Completo" }, true)).toBe(true);
    expect(changesApproval(approved, { ...withdrawn, stato: "Completo" }, true)).toBe(false);
    // Senza testo cambiato è una revoca: riservata.
    expect(changesApproval(approved, { ...withdrawn, stato: "Completo" }, false)).toBe(true);
  });

  it("dati di approvazione lasciati come erano: ritiro (li svuota il server)", () => {
    expect(changesApproval(approved, { ...approved, stato: "In corso" }, true)).toBe(false);
    expect(changesApproval(approved, { ...approved, stato: "Completo" }, true)).toBe(false);
  });

  it("dati di approvazione diversi da prima nel ritiro: riservato", () => {
    expect(changesApproval(approved, { ...approved, stato: "Completo", approvato_da: "Altri" }, true)).toBe(true);
  });

  it("verso Da fare non è un ritiro", () => {
    expect(changesApproval(approved, { ...withdrawn, stato: "Da fare" }, true)).toBe(true);
  });

  it("passare a Approvato o cambiare i dati di approvazione: riservato", () => {
    expect(changesApproval({ stato: "Completo" }, { stato: "Approvato" }, true)).toBe(true);
    expect(changesApproval(approved, { ...approved, approvato_da: "Altri" }, true)).toBe(true);
  });

  it("documento non approvato, campi invariati: libero", () => {
    expect(changesApproval({ stato: "In corso" }, { stato: "Completo" }, true)).toBe(false);
  });
});

describe("clearedApproval", () => {
  it("svuota i dati presenti e mette lo stato indicato", () => {
    expect(clearedApproval(approved, "Completo")).toEqual({
      stato: "Completo",
      approvato_da: null,
      approvato_il: null,
      versione_approvata: null,
      evidenza_approvazione: null,
      gate: null,
    });
    expect(clearedApproval({ stato: "Approvato", approvato_da: "x" })).toEqual({ stato: "In corso", approvato_da: null });
  });
});
