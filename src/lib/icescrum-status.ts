import type { IceSprint, IceStory } from "./icescrum";
import { storyOrigin } from "./icescrum-backlog";
import type { TrackerData, TrackerFeature } from "./tracker";

// Adattatore di iceScrum per lo stato dello sviluppo (src/lib/tracker.ts): dalle storie e dagli
// sprint del progetto al tipo comune. Una storia appartiene a una Feature del backlog per il suo tag
// (dst:F01-US01, da I02 dst:I02-F01-US01): quelle inserite a mano in iceScrum, senza tag, non contano
// per le Feature. Modulo puro.

const SPRINT_IN_PROGRESS = 2;
// Stati di una storia (STORY_STATES): fino a Planned è da fare, In progress e In review in corso.
const DOING_FROM = 5;
const DONE = 7;

// Le date di iceScrum sono ISO con l'ora: vale il giorno com'è scritto.
const day = (value: string | null | undefined) => (value ? value.slice(0, 10) : null);
const first = (days: (string | null)[]) => days.filter((d): d is string => d !== null).sort()[0] ?? null;
const last = (days: (string | null)[]) => days.filter((d): d is string => d !== null).sort().at(-1) ?? null;

export function icescrumStatus(url: string, stories: IceStory[], sprints: IceSprint[]): TrackerData {
  const sprintOf = new Map(sprints.map((s) => [s.id, s]));
  const groups = new Map<string, { intervention: string; feature: string; stories: IceStory[] }>();
  for (const story of stories) {
    const origin = storyOrigin(story.tags ?? []);
    if (!origin) continue;
    const key = `${origin.intervention}|${origin.feature}`;
    const group = groups.get(key) ?? { ...origin, stories: [] };
    group.stories.push(story);
    groups.set(key, group);
  }
  const features = [...groups.values()].map(({ intervention, feature, stories }): TrackerFeature => {
    const done = stories.filter((s) => s.state === DONE);
    const doing = stories.filter((s) => s.state >= DOING_FROM && s.state < DONE);
    const planned = stories.flatMap((s) => sprintOf.get(s.parentSprint?.id ?? -1) ?? []);
    return {
      intervention,
      feature,
      todo: stories.length - doing.length - done.length,
      doing: doing.length,
      done: done.length,
      started_on: first(stories.map((s) => day(s.inProgressDate) ?? day(s.doneDate))),
      done_on: done.length === stories.length ? last(done.map((s) => day(s.doneDate))) : null,
      planned_start: first(planned.map((s) => day(s.startDate))),
      planned_end: last(planned.map((s) => day(s.endDate))),
      url: stories.find((s) => s.feature?.permalink)?.feature?.permalink ?? null,
    };
  });
  const current = sprints
    .filter((s) => s.state === SPRINT_IN_PROGRESS && s.startDate && s.endDate)
    .sort((a, b) => a.startDate!.localeCompare(b.startDate!))[0];
  const inSprint = current ? stories.filter((s) => s.parentSprint?.id === current.id) : [];
  return {
    kind: "icescrum",
    features: features.sort((a, b) => `${a.intervention}${a.feature}`.localeCompare(`${b.intervention}${b.feature}`)),
    sprint: current
      ? {
          name: `Sprint ${current.orderNumber}`,
          start: day(current.startDate)!,
          end: day(current.endDate)!,
          done: inSprint.filter((s) => s.state === DONE).length,
          total: inSprint.length,
        }
      : null,
    url,
  };
}
