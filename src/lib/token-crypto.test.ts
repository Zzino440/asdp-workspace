import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { openToken, sealToken } from "./token-crypto";

const KEY = randomBytes(32).toString("base64");

describe("sealToken / openToken", () => {
  it("cifra e decifra", () => {
    const sealed = sealToken("0.AAAA-refresh", KEY);
    expect(sealed).toMatch(/^v1:/);
    expect(sealed).not.toContain("refresh");
    expect(openToken(sealed, KEY)).toBe("0.AAAA-refresh");
  });
  it("ogni cifratura è diversa (iv casuale)", () => {
    expect(sealToken("x", KEY)).not.toBe(sealToken("x", KEY));
  });
  it("accetta i token in chiaro salvati prima", () => {
    expect(openToken("0.AAAA-vecchio", KEY)).toBe("0.AAAA-vecchio");
  });
  it("rifiuta una chiave diversa o un dato alterato", () => {
    const sealed = sealToken("segreto", KEY);
    expect(() => openToken(sealed, randomBytes(32).toString("base64"))).toThrow();
    expect(() => openToken(`${sealed.slice(0, -2)}AA`, KEY)).toThrow();
  });
  it("chiede una chiave valida", () => {
    expect(() => sealToken("x", undefined)).toThrow(/Chiave di cifratura/);
    expect(() => sealToken("x", "corta")).toThrow(/Chiave di cifratura/);
  });
});
