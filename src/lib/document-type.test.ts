import { describe, expect, it } from "vitest";
import { detectType, isSupportPath, validSupportPath } from "./document-type";

const types = [
  { code: "T4.2", folder: "asdp/delivery" },
  { code: "T4.3-INDEX", folder: "asdp/delivery" },
  { code: "T4.3-part", folder: "asdp/delivery" },
  { code: "T1.4", folder: "asdp/analisi" },
];
const root = "asdp/";

describe("detectType", () => {
  it("riconosce i file T4.3 per User Story senza template_origine", () => {
    expect(detectType("asdp/delivery/F02/T4.3-F02-US01.md", root, {}, types)).toBe("T4.3-part");
    expect(detectType("asdp/delivery/t4.3-f10-us12.md", root, {}, types)).toBe("T4.3-part");
  });

  it("il prefisso del nome resta la prima regola", () => {
    expect(detectType("asdp/delivery/F02/T4.3-INDEX-F02.md", root, {}, types)).toBe("T4.3-INDEX");
    expect(detectType("asdp/delivery/F02/T4.2-F02.md", root, {}, types)).toBe("T4.2");
  });

  it("poi template_origine, poi la cartella con un solo tipo", () => {
    expect(detectType("asdp/delivery/note.md", root, { template_origine: "T4.2 v1.0" }, types)).toBe("T4.2");
    expect(detectType("asdp/analisi/qualcosa.md", root, {}, types)).toBe("T1.4");
    expect(detectType("asdp/delivery/note.md", root, {}, types)).toBeNull();
  });

  it("dentro un intervento valgono le cartelle del catalogo", () => {
    expect(detectType("asdp/interventi/I02/analisi/qualcosa.md", root, {}, types)).toBe("T1.4");
    expect(detectType("asdp/interventi/I02/delivery/F01/T4.3-F01-US01.md", root, {}, types)).toBe("T4.3-part");
  });

  it("progetto di dettaglio: prefisso T2.7 o cartella design, anche dentro un intervento", () => {
    const withDesign = [...types, { code: "T2.7", folder: "asdp/design" }];
    expect(detectType("asdp/design/T2.7-OUTLOOK-SYNC.md", root, {}, withDesign)).toBe("T2.7");
    expect(detectType("asdp/interventi/I02/design/sync.md", root, {}, withDesign)).toBe("T2.7");
    expect(detectType("asdp/x/y.md", root, { template_origine: "T2.7 Detailed Design" }, withDesign)).toBe("T2.7");
  });

  it("senza T4.3-part nel catalogo il nome US non basta", () => {
    expect(detectType("asdp/x/T4.3-F02-US01.md", root, {}, types.filter((t) => t.code !== "T4.3-part"))).toBeNull();
  });
});

describe("file di supporto", () => {
  const withSupport = [...types, { code: "SUPPORTO", folder: "asdp/supporto" }];

  it("la cartella supporto vince anche sul prefisso del nome", () => {
    expect(detectType("asdp/supporto/note/riunione.md", root, {}, withSupport)).toBe("SUPPORTO");
    expect(detectType("asdp/supporto/T1.4-appunti.md", root, { template_origine: "T1.4" }, withSupport)).toBe("SUPPORTO");
    expect(detectType("asdp/supporto/note.md", root, {}, types)).toBeNull();
  });

  it("riconosce solo i percorsi sotto <docs_root>supporto/", () => {
    expect(isSupportPath("asdp/supporto/a.md", "asdp")).toBe(true);
    expect(isSupportPath("docs/supporto/a.md", "docs/")).toBe(true);
    expect(isSupportPath("asdp/supporto-vecchio/a.md", root)).toBe(false);
    expect(isSupportPath("supporto/a.md", root)).toBe(false);
  });

  it("percorso valido: Markdown, niente .. o barre doppie", () => {
    expect(validSupportPath("asdp/supporto/note/riunione.md", root)).toBe(true);
    expect(validSupportPath("asdp/supporto/a.csv", root)).toBe(false);
    expect(validSupportPath("asdp/supporto/../T1.4.md", root)).toBe(false);
    expect(validSupportPath("asdp/supporto//a.md", root)).toBe(false);
    expect(validSupportPath("asdp/supporto/a\\b.md", root)).toBe(false);
  });
});
