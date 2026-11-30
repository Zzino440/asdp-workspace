import { describe, expect, it } from "vitest";
import { repoPath } from "./repo-path";

describe("repoPath", () => {
  it("lascia un percorso già pulito", () => {
    expect(repoPath("dst/cliente/be")).toBe("dst/cliente/be");
    expect(repoPath("  /dst/cliente/be/ ")).toBe("dst/cliente/be");
  });
  it("ricava il percorso dall'indirizzo della repo", () => {
    expect(repoPath("https://git.dstech.info/dst/cliente/be")).toBe("dst/cliente/be");
    expect(repoPath("https://git.dstech.info/dst/cliente/be/")).toBe("dst/cliente/be");
    expect(repoPath("https://git.dstech.info/dst/cliente/be/-/tree/main/src?ref_type=heads")).toBe("dst/cliente/be");
    expect(repoPath("https://git.dstech.info/dst/cliente/be#readme")).toBe("dst/cliente/be");
  });
  it("ricava il percorso dall'indirizzo di clone", () => {
    expect(repoPath("https://git.dstech.info/dst/cliente/be.git")).toBe("dst/cliente/be");
    expect(repoPath("git@git.dstech.info:dst/cliente/be.git")).toBe("dst/cliente/be");
    expect(repoPath("ssh://git@git.dstech.info:2222/dst/cliente/be.git")).toBe("dst/cliente/be");
  });
  it("tiene i punti nel nome della repo", () => {
    expect(repoPath("dst/cliente/api.v2")).toBe("dst/cliente/api.v2");
  });
});
