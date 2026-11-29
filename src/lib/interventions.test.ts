import { describe, expect, it } from "vitest";
import {
  defaultIntervention,
  interventionInPath,
  interventionLabelOfPath,
  interventionOf,
  nextInterventionCode,
  pathForIntervention,
  pickIntervention,
  productReviewed,
  withoutInterventionFolder,
} from "./interventions";

const root = "asdp/";

describe("interventionOf", () => {
  it("i documenti d'intervento alla radice sono di I01", () => {
    expect(interventionOf("asdp/functional-analysis/T1.4-AF.md", root, "intervento")).toBe("I01");
  });

  it("la cartella interventi/<codice>/ dice l'intervento", () => {
    expect(interventionOf("asdp/interventi/I02/functional-analysis/T1.4-AF.md", root, "intervento")).toBe("I02");
    expect(interventionOf("asdp/interventi/I12/delivery/F01/T4.3-F01-US01.md", root, "intervento")).toBe("I12");
    expect(interventionInPath("asdp/interventi/I02/note.md", root)).toBe("I02");
  });

  it("i documenti di prodotto e i file senza tipo alla radice non hanno intervento", () => {
    expect(interventionOf("asdp/technical-context/T2.4-CT.md", root, "prodotto")).toBeNull();
    expect(interventionOf("asdp/interventi/I02/technical-context/T2.4-CT.md", root, "prodotto")).toBeNull();
    expect(interventionOf("asdp/note.md", root, null)).toBeNull();
  });

  it("un codice non valido non è una cartella d'intervento", () => {
    expect(interventionInPath("asdp/interventi/2/x.md", root)).toBeNull();
    expect(interventionInPath("altro/interventi/I02/x.md", root)).toBeNull();
  });
});

describe("pathForIntervention", () => {
  it("I01 resta alla radice, gli altri nella loro cartella", () => {
    expect(pathForIntervention("asdp/backlog/T4.1-BACKLOG.md", root, "I01")).toBe("asdp/backlog/T4.1-BACKLOG.md");
    expect(pathForIntervention("asdp/backlog/T4.1-BACKLOG.md", "asdp", "I02")).toBe(
      "asdp/interventi/I02/backlog/T4.1-BACKLOG.md",
    );
  });

  it("non tocca un percorso che ha già la cartella o sta fuori dalla radice", () => {
    expect(pathForIntervention("asdp/interventi/I03/x.md", root, "I02")).toBe("asdp/interventi/I03/x.md");
    expect(pathForIntervention("docs/x.md", root, "I02")).toBe("docs/x.md");
  });

  it("le cartelle dei tipi restano quelle del catalogo", () => {
    expect(withoutInterventionFolder("interventi/I02/functional-analysis/T1.4.md")).toBe("functional-analysis/T1.4.md");
  });
});

describe("codici e intervento di default", () => {
  it("il prossimo codice segue il più alto", () => {
    expect(nextInterventionCode(["I01"])).toBe("I02");
    expect(nextInterventionCode(["I01", "I09", "x"])).toBe("I10");
    expect(nextInterventionCode([])).toBe("I01");
  });

  it("un codice eliminato non torna", () => {
    // I01 e I03 esistono, I04 è stato eliminato (retired_intervention_codes)
    expect(nextInterventionCode(["I01", "I03", "I04"])).toBe("I05");
  });

  it("di default l'aperto più recente, altrimenti l'ultimo", () => {
    const list = [
      { code: "I01", status: "chiuso" },
      { code: "I10", status: "aperto" },
      { code: "I02", status: "aperto" },
    ];
    expect(defaultIntervention(list)?.code).toBe("I10");
    expect(defaultIntervention(list.map((i) => ({ ...i, status: "chiuso" })))?.code).toBe("I10");
    expect(defaultIntervention([])).toBeNull();
  });
});

describe("pickIntervention", () => {
  const list = [
    { code: "I01", status: "aperto" },
    { code: "I02", status: "aperto" },
  ];

  it("l'URL vince sul cookie, il cookie sul default", () => {
    expect(pickIntervention(list, "I01", "I02")?.code).toBe("I01");
    expect(pickIntervention(list, null, "I01")?.code).toBe("I01");
    expect(pickIntervention(list)?.code).toBe("I02");
  });

  it("un codice che non c'è più passa al successivo", () => {
    expect(pickIntervention(list, "I09", "I01")?.code).toBe("I01");
    expect(pickIntervention(list, "I09", "I99")?.code).toBe("I02");
    expect(pickIntervention([], "I01", "I01")).toBeNull();
  });
});

describe("productReviewed", () => {
  const path = "asdp/technical-context/T2.4-CT.md";
  const i02 = { code: "I02", created_at: "2026-11-20T10:00:00Z" };

  it("in I01 il documento di prodotto vale come gli altri", () => {
    expect(productReviewed(path, { code: "I01", created_at: "2026-11-20T10:00:00Z" }, [])).toBe(true);
  });

  it("dopo I01 va rivisto: nuova approvazione nell'intervento o conferma", () => {
    expect(productReviewed(path, i02, [])).toBe(false);
    expect(
      productReviewed(path, i02, [{ path, kind: "approve", intervention: null, created_at: "2026-11-01T10:00:00Z" }]),
    ).toBe(false);
    expect(
      productReviewed(path, i02, [{ path, kind: "approve", intervention: null, created_at: "2026-11-21T10:00:00Z" }]),
    ).toBe(true);
    // Completo non basta: serve l'approvazione (ANALISI-INTERVENTI, «approvazione come sempre»).
    expect(
      productReviewed(path, i02, [{ path, kind: "complete", intervention: null, created_at: "2026-11-21T10:00:00Z" }]),
    ).toBe(false);
    expect(
      productReviewed(path, i02, [{ path, kind: "confirm", intervention: "I02", created_at: "2026-11-01T10:00:00Z" }]),
    ).toBe(true);
    expect(
      productReviewed(path, i02, [{ path, kind: "confirm", intervention: "I03", created_at: "2026-11-21T10:00:00Z" }]),
    ).toBe(false);
  });
});

describe("interventionLabelOfPath", () => {
  it("legge l'intervento dalla cartella", () => {
    expect(interventionLabelOfPath("asdp/interventi/I02/functional-analysis/T1.4.md")).toBe("I02");
    expect(interventionLabelOfPath("asdp/functional-analysis/T1.4.md")).toBeNull();
  });
});
