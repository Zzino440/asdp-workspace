import { describe, expect, it } from "vitest";
import { netRenames } from "./renames";

describe("netRenames", () => {
  it("tiene le rinomine con vecchio percorso rimosso e nuovo presente", () => {
    expect(
      netRenames([{ from: "asdp/a.md", to: "asdp/b.md" }], ["asdp/a.md"], ["asdp/b.md"]),
    ).toEqual([{ from: "asdp/a.md", to: "asdp/b.md" }]);
  });
  it("scarta le rinomine annullate dentro lo stesso push", () => {
    // a → b e poi b ricreato come a: a non è più tra i rimossi.
    expect(netRenames([{ from: "a", to: "b" }], [], ["a", "b"])).toEqual([]);
    // a → b e poi b cancellato.
    expect(netRenames([{ from: "a", to: "b" }], ["a", "b"], [])).toEqual([]);
  });
  it("un percorso compare in una sola rinomina", () => {
    expect(
      netRenames(
        [
          { from: "a", to: "b" },
          { from: "a", to: "c" },
          { from: "d", to: "b" },
        ],
        ["a", "d"],
        ["b", "c"],
      ),
    ).toEqual([{ from: "a", to: "b" }]);
  });
  it("ignora le coppie uguali", () => {
    expect(netRenames([{ from: "a", to: "a" }], ["a"], ["a"])).toEqual([]);
  });
});
