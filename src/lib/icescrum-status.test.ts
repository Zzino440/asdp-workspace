import { describe, expect, it } from "vitest";
import type { IceSprint, IceStory } from "./icescrum";
import { icescrumStatus } from "./icescrum-status";
import { mergeTrackerWork, sprintDaysLeft } from "./tracker";

let nextId = 1;
const story = (tag: string | null, state: number, over: Partial<IceStory> = {}): IceStory => ({
  id: nextId++,
  uid: nextId,
  name: tag ?? "a mano",
  state,
  tags: tag ? [tag] : [],
  permalink: "",
  feature: tag ? { id: 1, name: "F", permalink: `https://ice/p/X-${tag.slice(4, 7)}` } : null,
  ...over,
});
const sprint = (id: number, state: number, startDate: string, endDate: string): IceSprint => ({
  id,
  orderNumber: id,
  parentRelease: { id: 1 },
  state,
  startDate: `${startDate}T00:00:00Z`,
  endDate: `${endDate}T00:00:00Z`,
});
// Lunedì 7 dicembre 2026; l'8 è festa. Sprint di due settimane.
const sprints = [sprint(1, 2, "2026-12-07", "2026-12-18"), sprint(2, 1, "2026-12-21", "2027-01-01")];
const status = (stories: IceStory[]) => icescrumStatus("https://ice/p/X", stories, sprints);

describe("icescrumStatus", () => {
  it("conta le storie per Feature e intervento dal tag, e ignora quelle senza tag", () => {
    const data = status([
      story("dst:F01-US01", 7, { parentSprint: { id: 1 }, inProgressDate: "2026-12-07T09:00:00Z", doneDate: "2026-12-09T15:00:00Z" }),
      story("dst:F01-US02", 5, { parentSprint: { id: 1 }, inProgressDate: "2026-12-09T09:00:00Z" }),
      story("dst:F01-US03", 4, { parentSprint: { id: 2 } }),
      story("dst:F01-US04", 2),
      story("dst:I02-F01-US01", 6, { inProgressDate: "2026-12-10T09:00:00Z" }),
      story(null, 5, { parentSprint: { id: 1 } }),
    ]);
    expect(data.features).toEqual([
      {
        intervention: "I01",
        feature: "F01",
        todo: 2,
        doing: 1,
        done: 1,
        started_on: "2026-12-07",
        done_on: null,
        planned_start: "2026-12-07",
        planned_end: "2027-01-01",
        url: "https://ice/p/X-F01",
      },
      expect.objectContaining({ intervention: "I02", feature: "F01", todo: 0, doing: 1, done: 0, planned_start: null, planned_end: null }),
    ]);
    // Lo sprint in corso conta tutte le sue storie, anche quelle inserite a mano.
    expect(data.sprint).toEqual({ name: "Sprint 1", start: "2026-12-07", end: "2026-12-18", done: 1, total: 3 });
  });

  it("una Feature è finita quando lo sono tutte le sue storie, all'ultima chiusura", () => {
    const [feature] = status([
      story("dst:F02-US01", 7, { doneDate: "2026-12-10T10:00:00Z" }),
      story("dst:F02-US02", 7, { inProgressDate: "2026-12-08T10:00:00Z", doneDate: "2026-12-15T10:00:00Z" }),
    ]).features;
    expect(feature).toMatchObject({ done: 2, started_on: "2026-12-08", done_on: "2026-12-15" });
  });

  it("senza sprint in corso non c'è sprint", () => {
    expect(icescrumStatus("u", [], [sprint(1, 1, "2026-12-07", "2026-12-18"), sprint(2, 3, "2026-11-01", "2026-11-14")]).sprint).toBeNull();
  });
});

describe("mergeTrackerWork", () => {
  const interventions = [{ id: "id-I01", code: "I01" }];
  const feature = { intervention: "I01", feature: "F01", todo: 1, doing: 0, done: 0, started_on: null, done_on: null, url: null };
  const manual = { intervention_id: "id-I01", feature: "F01", days: 12, started_on: "2026-11-02", done_on: null };

  it("con storie pianificate valgono date e durata dello strumento, non quelle a mano", () => {
    const rows = mergeTrackerWork(
      [manual, { ...manual, feature: "F02" }],
      [{ ...feature, planned_start: "2026-12-07", planned_end: "2026-12-18" }],
      interventions,
    );
    // Dal 7 al 18 dicembre: dieci giorni lavorativi meno la festa dell'8.
    expect(rows).toEqual([
      { ...manual, feature: "F02" },
      { intervention_id: "id-I01", feature: "F01", days: 9, started_on: null, done_on: null, tracked: true, planned_start: "2026-12-07" },
    ]);
  });

  it("iniziata, la durata va dall'inizio reale alla fine dell'ultimo sprint", () => {
    const [row] = mergeTrackerWork([], [{ ...feature, started_on: "2026-12-14", planned_start: "2026-12-07", planned_end: "2026-12-18" }], interventions);
    expect(row).toMatchObject({ days: 5, started_on: "2026-12-14" });
  });

  it("senza date nello strumento resta la riga a mano; iniziata senza sprint, le date dello strumento e la durata a mano", () => {
    // Storie non ancora in uno sprint e non iniziate: date e durata a mano, modificabili.
    expect(mergeTrackerWork([manual], [{ ...feature, planned_start: null, planned_end: null }], interventions)).toEqual([manual]);
    expect(
      mergeTrackerWork([manual], [{ ...feature, started_on: "2026-12-09", planned_start: null, planned_end: null }], interventions),
    ).toEqual([{ intervention_id: "id-I01", feature: "F01", days: 12, started_on: "2026-12-09", done_on: null, tracked: true, planned_start: null }]);
    expect(mergeTrackerWork([manual], [{ ...feature, intervention: "I09", planned_start: null, planned_end: null }], interventions)).toEqual([manual]);
  });
});

describe("sprintDaysLeft", () => {
  it("conta i giorni lavorativi fino alla fine, oggi compreso", () => {
    const current = { name: "Sprint 1", start: "2026-12-07", end: "2026-12-18", done: 0, total: 0 };
    expect(sprintDaysLeft(current, "2026-12-16")).toBe(3);
    expect(sprintDaysLeft(current, "2026-12-19")).toBe(0);
  });
});
