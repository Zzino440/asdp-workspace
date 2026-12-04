import type { FeatureWorkRow } from "./critical-path";
import { isWorkday, workdaysBetween } from "./workdays";

// Stato dello sviluppo letto dallo strumento di PM del progetto (projects.tracker_kind), in una forma
// uguale per ogni strumento: ogni strumento ha un adattatore che la produce (iceScrum:
// src/lib/icescrum-status.ts) e Percorso, Percorso critico, intestazione del progetto e get_project
// leggono solo questa. Sola lettura: stato, sprint e date si cambiano nello strumento. Modulo puro.

export type TrackerKind = "icescrum";
export const TRACKER_LABELS: Record<TrackerKind, string> = { icescrum: "iceScrum" };

export type TrackerFeature = {
  intervention: string;
  feature: string;
  todo: number;
  doing: number;
  done: number;
  // Reali: prima storia iniziata; ultima storia chiusa, solo se sono tutte chiuse.
  started_on: string | null;
  done_on: string | null;
  // Dagli sprint delle storie pianificate; null se nessuna è in uno sprint.
  planned_start: string | null;
  planned_end: string | null;
  url: string | null;
};
export type TrackerSprint = { name: string; start: string; end: string; done: number; total: number };
export type TrackerData = { kind: TrackerKind; features: TrackerFeature[]; sprint: TrackerSprint | null; url: string };
// none: progetto senza strumento o integrazione spenta; not_connected: l'utente non ha collegato il
// suo token; error: lo strumento non risponde o nega l'accesso.
export type TrackerResult =
  | { status: "none" }
  | { status: "not_connected" | "error"; kind: TrackerKind }
  | { status: "ok"; data: TrackerData };

// Giorni lavorativi da from a to, estremi compresi.
const workdaysIn = (from: string, to: string) => (to < from ? 0 : workdaysBetween(from, to) + (isWorkday(to) ? 1 : 0));

// Giorni lavorativi che restano allo sprint, oggi compreso.
export const sprintDaysLeft = (sprint: TrackerSprint, today: string) => workdaysIn(today, sprint.end);

// Righe dello «Sviluppo» per il Percorso critico. Una Feature che nello strumento ha date (storie in
// uno sprint, o già iniziate) prende da lì date e durata (dal primo all'ultimo sprint; iniziata, da
// quando è iniziata) e non si modifica nell'app. Le altre, anche con storie non ancora pianificate,
// tengono la riga a mano.
export function mergeTrackerWork(
  work: FeatureWorkRow[],
  features: TrackerFeature[],
  interventions: { id: string; code: string }[],
): FeatureWorkRow[] {
  const ids = new Map(interventions.map((i) => [i.code, i.id]));
  const tracked = features.flatMap((f): FeatureWorkRow[] => {
    const intervention_id = ids.get(f.intervention);
    if (!intervention_id) return [];
    const manual = work.find((w) => w.intervention_id === intervention_id && w.feature === f.feature);
    const from = f.started_on ?? f.planned_start;
    const span = from && f.planned_end ? workdaysIn(from, f.planned_end) : 0;
    if (!f.started_on && span === 0) return [];
    return [
      {
        intervention_id,
        feature: f.feature,
        days: span > 0 ? span : (manual?.days ?? null),
        started_on: f.started_on,
        done_on: f.done_on,
        tracked: true,
        planned_start: f.planned_start,
      },
    ];
  });
  const key = (w: FeatureWorkRow) => `${w.intervention_id}|${w.feature}`;
  const taken = new Set(tracked.map(key));
  return [...work.filter((w) => !taken.has(key(w))), ...tracked];
}
