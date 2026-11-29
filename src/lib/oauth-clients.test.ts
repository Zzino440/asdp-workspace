import { describe, expect, it } from "vitest";
import { isAllowedRedirect, trustedClientLabel } from "./oauth-clients";

describe("trustedClientLabel", () => {
  it("riconosce i client Claude", () => {
    expect(trustedClientLabel("https://claude.ai/api/mcp/auth_callback")).toBe("Claude");
    expect(trustedClientLabel("claude://claude.ai/mcp-auth-callback/sdk")).toBe("Claude");
  });
  it("ammette i client locali in http", () => {
    expect(trustedClientLabel("http://localhost:3118/callback")).toMatch(/terminale/);
    expect(trustedClientLabel("http://127.0.0.1:5000/cb")).toMatch(/terminale/);
  });
  it("rifiuta gli altri indirizzi", () => {
    for (const uri of [
      "https://claude.ai.evil.com/api/mcp/auth_callback",
      "https://evil.com/callback",
      "https://localhost/callback",
      "http://localhost.evil.com/cb",
      "javascript:alert(1)",
      "",
    ]) {
      expect(isAllowedRedirect(uri)).toBe(false);
    }
  });
});
