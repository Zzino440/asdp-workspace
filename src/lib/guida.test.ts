import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDA, GUIDA_AIUTO, guidaSection, searchGuida } from "./guida";

const body = ["Intro.", "", "## Uno", "Testo uno.", "", "### Dettaglio", "Testo dettaglio.", "", "## Due", "Testo due."].join("\n");

describe("guidaSection", () => {
  it("prende una sezione ## con le sue sottosezioni", () => {
    expect(guidaSection(body, "Uno")).toBe("Testo uno.\n\n### Dettaglio\nTesto dettaglio.");
  });

  it("prende una sezione ### fino al titolo successivo", () => {
    expect(guidaSection(body, "Dettaglio")).toBe("Testo dettaglio.");
  });

  it("prende l'ultima sezione fino alla fine", () => {
    expect(guidaSection(body, "Due")).toBe("Testo due.");
  });

  it("restituisce null se il titolo non c'è", () => {
    expect(guidaSection(body, "Tre")).toBeNull();
  });
});

describe("searchGuida", () => {
  const page = { slug: "prova", file: "prova", sezione: "Riferimento", titolo: "Pagina di prova", sottotitolo: "Sottotitolo." };
  const pages = [{ page, body: "Intro con **gate**.\n\n## Uno\n- Il [gate](/guida/gate) del `TL`.\n\n## Due\nLe [domande D[N]](/guida/domande-aperte) chiuse." }];

  it("trova la pagina dal titolo, prima delle sezioni", () => {
    expect(searchGuida(pages, "prova")).toEqual([{ slug: "prova", titolo: "Pagina di prova", sezione: null, riga: "Sottotitolo." }]);
  });

  it("trova le sezioni con tutte le parole e ripulisce la riga dal Markdown", () => {
    expect(searchGuida(pages, "GATE tl")).toEqual([{ slug: "prova", titolo: "Pagina di prova", sezione: "Uno", riga: "Il gate del TL." }]);
    expect(searchGuida(pages, "gate").map((h) => h.sezione)).toEqual([null, "Uno"]);
    expect(searchGuida(pages, "domande")[0].riga).toBe("Le domande D[N] chiuse.");
  });

  it("senza parole o senza risultati restituisce un elenco vuoto", () => {
    expect(searchGuida(pages, "  ")).toEqual([]);
    expect(searchGuida(pages, "inesistente")).toEqual([]);
  });
});

describe("GUIDA_AIUTO", () => {
  it.each(Object.entries(GUIDA_AIUTO))("%s punta a una sezione che esiste nella Guida", (_page, { slug, heading }) => {
    const page = GUIDA.find((p) => p.slug === slug);
    expect(page).toBeDefined();
    const text = readFileSync(path.join(process.cwd(), "src/content/guida", `${page!.file}.md`), "utf-8");
    expect(guidaSection(text, heading)).toBeTruthy();
  });
});
