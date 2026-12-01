import { describe, expect, it } from "vitest";
import { romeDay } from "./time";

describe("romeDay", () => {
  it("dopo mezzanotte italiana è già il giorno dopo, anche se in UTC no", () => {
    const now = Date.parse("2026-12-01T23:30:00Z"); // 00:30 del 2 dicembre a Roma
    expect(new Date(now).toISOString().slice(0, 10)).toBe("2026-12-01");
    expect(romeDay(0, now)).toBe("2026-12-02");
  });

  it("conta i giorni in avanti e indietro", () => {
    const now = Date.parse("2026-12-01T10:00:00Z");
    expect(romeDay(7, now)).toBe("2026-12-08");
    expect(romeDay(-30, now)).toBe("2026-11-01");
  });
});
