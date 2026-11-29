import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("tiene i percorsi interni", () => {
    expect(safeNext("/progetti/1?intervento=I02")).toBe("/progetti/1?intervento=I02");
    expect(safeNext("/")).toBe("/");
  });
  it("rifiuta gli altri siti", () => {
    for (const next of ["//evil.com", "/\\evil.com", "https://evil.com", "evil.com", "", null, undefined]) {
      expect(safeNext(next)).toBe("/dashboard");
    }
  });
  it("usa il ripiego indicato", () => {
    expect(safeNext("//x", "/login")).toBe("/login");
  });
});
