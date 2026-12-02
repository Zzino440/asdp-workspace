import { describe, expect, it } from "vitest";
import { addWorkdays, isWorkday, mondayOf, nextWorkday, workdaysBetween } from "./workdays";

describe("workdays", () => {
  it("sabato, domenica e festività non sono lavorativi", () => {
    expect(isWorkday("2026-12-04")).toBe(true); // venerdì
    expect(isWorkday("2026-12-05")).toBe(false); // sabato
    expect(isWorkday("2026-12-08")).toBe(false); // Immacolata
    expect(isWorkday("2026-04-06")).toBe(false); // Lunedì dell'Angelo 2026
    expect(isWorkday("2027-03-29")).toBe(false); // Lunedì dell'Angelo 2027
    expect(isWorkday("2025-10-03")).toBe(true);
  });

  it("somma i giorni lavorativi saltando fine settimana e festività", () => {
    expect(nextWorkday("2026-12-05")).toBe("2026-12-07");
    expect(addWorkdays("2026-12-04", 0)).toBe("2026-12-04");
    expect(addWorkdays("2026-12-04", 1)).toBe("2026-12-07");
    expect(addWorkdays("2026-12-07", 1)).toBe("2026-12-09"); // salta l'8
    expect(addWorkdays("2026-12-24", 1)).toBe("2026-12-28"); // Natale, Santo Stefano, fine settimana
  });

  it("conta i giorni lavorativi tra due date ed è l'inverso della somma", () => {
    expect(workdaysBetween("2026-12-07", "2026-12-14")).toBe(4);
    expect(workdaysBetween("2026-12-14", "2026-12-07")).toBe(0);
    expect(addWorkdays("2026-11-09", workdaysBetween("2026-11-09", "2026-12-23"))).toBe("2026-12-23");
  });

  it("lunedì della settimana", () => {
    expect(mondayOf("2026-12-03")).toBe("2026-11-30");
    expect(mondayOf("2026-12-06")).toBe("2026-11-30");
    expect(mondayOf("2026-11-30")).toBe("2026-11-30");
  });
});
