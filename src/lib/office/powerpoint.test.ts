import { describe, expect, it } from "vitest";
import { openPackage } from "./package";
import { editPowerPoint, outlinePowerPoint, readPowerPoint } from "./powerpoint";

// Presentazione generata dalla scaletta e riletta: lo stesso giro di create_project_file e read.
const deck = async () =>
  openPackage(
    await outlinePowerPoint(
      [
        { title: "Kickoff PFS" },
        { title: "Obiettivi", bullets: ["Portale fornitori", "Firma digitale"], notes: "Parlare dei tempi" },
      ],
      "Kickoff",
    ),
  );

describe("PowerPoint", () => {
  it("rilegge titoli e punti della scaletta, slide per slide", async () => {
    const text = readPowerPoint(await deck());
    expect(text).toContain("## Slide 1");
    expect(text).toContain("Kickoff PFS");
    expect(text).toContain("## Slide 2");
    expect(text).toContain("Firma digitale");
  });

  it("duplica, sposta ed elimina slide", async () => {
    const parts = await deck();
    editPowerPoint(parts, [{ op: "duplicate_slide", slide: 2 }]);
    expect(readPowerPoint(parts).match(/## Slide/g)).toHaveLength(3);
    editPowerPoint(parts, [{ op: "move_slide", slide: 1, after: 3 }]);
    expect(readPowerPoint(parts).split("## Slide 3")[1]).toContain("Kickoff PFS");
    editPowerPoint(parts, [{ op: "delete_slide", slide: 3 }]);
    const text = readPowerPoint(parts);
    expect(text.match(/## Slide/g)).toHaveLength(2);
    expect(text).not.toContain("Kickoff PFS");
  });

  it("rifiuta una slide inesistente", async () => {
    expect(() => editPowerPoint(openPackage(new Uint8Array()), [])).toThrow();
    const parts = await deck();
    expect(() => editPowerPoint(parts, [{ op: "delete_slide", slide: 9 }])).toThrow();
  });
});
