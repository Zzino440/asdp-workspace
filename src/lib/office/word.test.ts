import { strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { all, openPackage, type Parts, readXml, savePackage } from "./package";
import { editWord, readWord } from "./word";

const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

// Pacchetto Word minimo: titolo, paragrafo con due run formattati diversamente, tabella 2×2.
function docx(): Parts {
  const body =
    `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Introduzione</w:t></w:r></w:p>` +
    `<w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">Testo </w:t></w:r><w:r><w:t>del cliente</w:t></w:r></w:p>` +
    `<w:tbl><w:tr><w:tc><w:p><w:r><w:t>A</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>B</w:t></w:r></w:p></w:tc></w:tr>` +
    `<w:tr><w:tc><w:p><w:r><w:t>C</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>D</w:t></w:r></w:p></w:tc></w:tr></w:tbl>` +
    `<w:sectPr/>`;
  const styles =
    `<w:styles xmlns:w="${W}"><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/></w:style>` +
    `<w:style w:type="paragraph" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
  return {
    "word/document.xml": strToU8(`<w:document xmlns:w="${W}"><w:body>${body}</w:body></w:document>`),
    "word/styles.xml": strToU8(styles),
  };
}

// Il pacchetto passa da zip e ritorno, come per un file vero.
const roundTrip = (parts: Parts) => openPackage(savePackage(parts));

describe("readWord", () => {
  it("numera i blocchi e riconosce titoli e tabelle", () => {
    const text = readWord(docx());
    expect(text).toContain("[b0] # Introduzione");
    expect(text).toContain("[b1] Testo del cliente");
    expect(text).toContain("[b2] (tabella 2×2");
    expect(text).toContain("| A | B |");
    expect(text).not.toContain("sectPr");
  });
});

describe("editWord", () => {
  it("sostituisce il testo tenendo la formattazione del primo run", () => {
    const parts = docx();
    editWord(parts, [{ op: "replace_block", block: "b1", text: "Nuovo testo" }], { track: false, author: "Test" });
    const p = all(readXml(roundTrip(parts), "word/document.xml"), "w:p")[1];
    expect(all(p, "w:t").map((t) => t.textContent).join("")).toBe("Nuovo testo");
    expect(all(p, "w:b")).toHaveLength(1);
  });

  it("con le revisioni lascia il testo vecchio come cancellato e il nuovo come inserito", () => {
    const parts = docx();
    editWord(parts, [{ op: "replace_block", block: "b1", text: "Nuovo" }], { track: true, author: "Lorenzo" });
    const doc = readXml(parts, "word/document.xml");
    expect(all(doc, "w:delText").map((t) => t.textContent).join("")).toBe("Testo del cliente");
    const ins = all(doc, "w:ins");
    expect(ins.length).toBeGreaterThan(0);
    expect(ins[0].getAttribute("w:author")).toBe("Lorenzo");
  });

  it("cambia una cella e trova e sostituisce attraverso i run", () => {
    const parts = docx();
    const result = editWord(
      parts,
      [
        { op: "set_cell", block: "b2", row: 1, col: 0, text: "X" },
        { op: "find_replace", find: "del cliente", replace: "di DST" },
      ],
      { track: false, author: "Test" },
    );
    expect(result.replacements).toBe(1);
    const text = readWord(parts);
    expect(text).toContain("Testo di DST");
    expect(text).toContain("| X | D |");
  });

  it("inserisce paragrafi con uno stile del documento e rifiuta quelli che non ci sono", () => {
    const parts = docx();
    editWord(parts, [{ op: "insert_after", block: "b0", paragraphs: [{ text: "Sotto", style: "Titolo 1" }] }], {
      track: false,
      author: "Test",
    });
    expect(readWord(parts)).toContain("[b1] # Sotto");
    expect(() =>
      editWord(docx(), [{ op: "insert_after", block: "b0", paragraphs: [{ text: "x", style: "Inesistente" }] }], {
        track: false,
        author: "Test",
      }),
    ).toThrow(/non presente/);
  });

  it("rifiuta blocchi inesistenti e set_cell fuori da una tabella", () => {
    expect(() => editWord(docx(), [{ op: "delete_block", block: "b9" }], { track: false, author: "T" })).toThrow(/inesistente/);
    expect(() => editWord(docx(), [{ op: "set_cell", block: "b1", row: 0, col: 0, text: "x" }], { track: false, author: "T" })).toThrow(
      /solo per le tabelle/,
    );
  });

  it("elimina un blocco: diretto lo toglie, con le revisioni lo segna", () => {
    const direct = docx();
    editWord(direct, [{ op: "delete_block", block: "b1" }], { track: false, author: "T" });
    expect(readWord(direct)).not.toContain("Testo del cliente");
    const tracked = docx();
    editWord(tracked, [{ op: "delete_block", block: "b1" }], { track: true, author: "T" });
    expect(readWord(tracked)).toContain("(eliminato con revisione)");
  });
});
