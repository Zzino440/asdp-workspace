import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { columnName, newWorkbook } from "./excel";

describe("columnName", () => {
  it("numera le colonne come Excel", () => {
    expect([0, 25, 26, 51, 701, 702].map(columnName)).toEqual(["A", "Z", "AA", "AZ", "ZZ", "AAA"]);
  });
});

describe("newWorkbook", () => {
  it("crea i fogli con intestazione in grassetto, numeri, formule e testo", () => {
    const files = unzipSync(newWorkbook([{ name: "Rischi", header: true, rows: [["Rischio", "Peso"], ["Ritardo <cliente>", 3], ["Totale", "=SUM(B2:B2)"]] }]));
    const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
    expect(sheet).toContain('<c r="A1" s="1" t="inlineStr">');
    expect(sheet).toContain('<c r="B2"><v>3</v></c>');
    expect(sheet).toContain("<f>SUM(B2:B2)</f>");
    expect(sheet).toContain("Ritardo &lt;cliente&gt;");
    expect(strFromU8(files["xl/workbook.xml"])).toContain('name="Rischi"');
  });

  it("rifiuta nomi di foglio non validi e l'elenco vuoto", () => {
    expect(() => newWorkbook([])).toThrow();
    expect(() => newWorkbook([{ name: "a/b" }])).toThrow(/non valido/);
    expect(() => newWorkbook([{ name: "x".repeat(32) }])).toThrow(/non valido/);
  });
});
