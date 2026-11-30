import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDA, GUIDA_AIUTO, guidaSection } from "./guida";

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

describe("GUIDA_AIUTO", () => {
  it.each(Object.entries(GUIDA_AIUTO))("%s punta a una sezione che esiste nella Guida", (_page, { slug, heading }) => {
    const page = GUIDA.find((p) => p.slug === slug);
    expect(page).toBeDefined();
    const text = readFileSync(path.join(process.cwd(), "src/content/guida", `${page!.file}.md`), "utf-8");
    expect(guidaSection(text, heading)).toBeTruthy();
  });
});
