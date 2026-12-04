// Regole dell'invio del backlog (CSV della T4.1, Schema v1.0) a iceScrum: lettura delle righe, chiave
// verso iceScrum, testi della storia, piano dell'invio e ritorno degli ID nel CSV. Modulo puro: niente
// rete né DB. Disegno e prove sull'API: docs/INTEGRAZIONE-ICESCRUM.md.
import { parseCsv } from "@/lib/attachments";
import { FIRST_INTERVENTION } from "@/lib/interventions";

export const BACKLOG_HEADER = [
  "us_id",
  "epic_id",
  "feature_id",
  "feature_nome",
  "titolo",
  "as_a",
  "i_want",
  "so_that",
  "uc_ref",
  "bn_ref",
  "moscow",
  "complessita",
  "stima",
  "unita_stima",
  "dipende_da",
  "rischio_disegno",
  "rischio_ref",
  "sprint",
  "stato_dor",
  "note",
  "icescrum_id",
  "icescrum_uid",
];

// iceScrum rifiuta i nomi di 100 caratteri o più.
const NAME_MAX = 99;

// Stati di una storia in iceScrum.
export const STORY_STATES: Record<number, string> = {
  1: "Suggested",
  2: "Accepted",
  3: "Estimated",
  4: "Planned",
  5: "In progress",
  6: "In review",
  7: "Done",
};

export type BacklogRow = {
  usId: string;
  featureId: string;
  featureName: string;
  title: string;
  asA: string;
  iWant: string;
  soThat: string;
  ucRef: string;
  bnRef: string;
  moscow: string;
  complexity: string;
  estimate: number | null;
  unit: string;
  dependsOn: string[];
  designRisk: string;
  riskRef: string;
  sprint: number | null;
  notes: string;
  icescrumId: string;
  icescrumUid: string;
};

const number = (value: string) => {
  const parsed = Number(value.trim().replace(",", "."));
  return value.trim() !== "" && Number.isFinite(parsed) ? parsed : null;
};

// Righe del CSV; error se l'intestazione non è quella dello Schema v1.0 (niente invio).
export function parseBacklog(text: string): { rows: BacklogRow[] } | { error: string } {
  const [header, ...lines] = parseCsv(text);
  if (!header || header.join(",") !== BACKLOG_HEADER.join(","))
    return { error: "L'intestazione del CSV non è quella dello Schema v1.0 del backlog: non si può inviare." };
  const rows = lines.map((cells) => {
    const cell = (name: string) => (cells[BACKLOG_HEADER.indexOf(name)] ?? "").trim();
    return {
      usId: cell("us_id"),
      featureId: cell("feature_id"),
      featureName: cell("feature_nome"),
      title: cell("titolo"),
      asA: cell("as_a"),
      iWant: cell("i_want"),
      soThat: cell("so_that"),
      ucRef: cell("uc_ref"),
      bnRef: cell("bn_ref"),
      moscow: cell("moscow"),
      complexity: cell("complessita"),
      estimate: number(cell("stima")),
      unit: cell("unita_stima"),
      dependsOn: cell("dipende_da").split(";").map((id) => id.trim()).filter(Boolean),
      designRisk: cell("rischio_disegno"),
      riskRef: cell("rischio_ref"),
      sprint: number(cell("sprint")),
      notes: cell("note"),
      icescrumId: cell("icescrum_id"),
      icescrumUid: cell("icescrum_uid"),
    };
  });
  return { rows: rows.filter((row) => row.usId) };
}

// Feature del CSV in ordine di codice, per l'indice dei documenti (documents.features); null se
// l'intestazione non è quella dello Schema v1.0.
export function backlogFeatures(text: string) {
  const parsed = parseBacklog(text);
  if ("error" in parsed) return null;
  const names = new Map<string, string>();
  for (const row of parsed.rows) if (row.featureId && !names.has(row.featureId)) names.set(row.featureId, row.featureName);
  return [...names].sort(([a], [b]) => a.localeCompare(b)).map(([code, name]) => ({ code, name }));
}

// Ogni intervento ha il suo CSV e gli ID ripartono da F01-US01: verso iceScrum l'intervento entra
// nella chiave da I02 in poi, come nei percorsi dei documenti (I01 alla radice).
export const iceKey = (intervention: string, id: string) => (intervention === FIRST_INTERVENTION ? id : `${intervention}-${id}`);
export const storyTag = (intervention: string, usId: string) => `dst:${iceKey(intervention, usId)}`;
// Il contrario di storyTag: intervento e Feature di una storia dai suoi tag; null se non viene dal backlog.
export function storyOrigin(tags: string[]) {
  for (const tag of tags) {
    const match = /^dst:(?:(I\d+)-)?(F\d+)-US\d+$/.exec(tag);
    if (match) return { intervention: match[1] ?? FIRST_INTERVENTION, feature: match[2] };
  }
  return null;
}

export const storyDescription = (row: BacklogRow) => `Come ${row.asA}\nvoglio ${row.iWant}\nper ${row.soThat}`;

// Note della storia: ciò che in iceScrum non ha un campo suo. Le dipendenze ci sono tutte, perché
// iceScrum ne tiene una sola (dependsOn) e a volte la rifiuta.
export function storyNotes(row: BacklogRow) {
  const refs = [row.ucRef && `UC: ${row.ucRef}`, row.bnRef && `BN: ${row.bnRef}`].filter(Boolean).join(" · ");
  const sizing = [
    row.moscow && `MoSCoW: ${row.moscow}`,
    row.complexity && `Complessità: ${row.complexity}`,
    row.estimate !== null && row.unit && `Stima in: ${row.unit}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const risk = row.designRisk && `Rischio di disegno: ${row.designRisk}${row.riskRef ? ` (${row.riskRef})` : ""}`;
  const depends = row.dependsOn.length ? `Dipende da: ${row.dependsOn.join(", ")}` : "";
  return [row.notes, refs, sizing, risk, depends].filter(Boolean).join("\n\n");
}

// Stato di iceScrum letto prima dell'invio; sprints sono quelli della release scelta.
export type IceState = {
  features: { id: number; name: string }[];
  stories: { id: number; uid: number; name: string; state: number; tags: string[]; permalink: string }[];
  sprints: { id: number; orderNumber: number }[];
};

export type PlannedFeature = { code: string; name: string; existingId: number | null };
export type PlannedStory = {
  usId: string;
  tag: string;
  featureCode: string;
  name: string;
  description: string;
  notes: string;
  // null: la storia resta Accepted e non si pianifica.
  effort: number | null;
  // null: senza stima, senza sprint o sprint che non c'è nella release: resta nel backlog.
  sprintId: number | null;
  sprintNumber: number | null;
  // Prima dipendenza (us_id), l'unica che va in dependsOn.
  dependsOn: string | null;
};
// Riga saltata: ha già icescrum_id nel CSV ("csv") o il suo tag è già in iceScrum ("tag": in quel caso
// l'ID va riportato nel CSV). incomplete: in iceScrum è in uno stato precedente a quello che il CSV
// chiede (invio interrotto a metà): per la regola «solo creazione» si completa in iceScrum.
export type SkippedStory = {
  usId: string;
  reason: "csv" | "tag";
  id: number;
  uid: number;
  state: number | null;
  permalink: string | null;
  incomplete: boolean;
};
export type ExportPlan = { features: PlannedFeature[]; stories: PlannedStory[]; skipped: SkippedStory[]; warnings: string[] };

const cut = (name: string) => name.slice(0, NAME_MAX);
const list = (ids: string[]) => ids.join(", ");

// Ordine di creazione: una storia viene dopo quella da cui dipende, il resto resta nell'ordine del CSV.
// In iceScrum l'ordine nello sprint è quello in cui le storie vengono pianificate, e all'attivazione
// dello sprint le storie vanno in corso in quell'ordine: una storia che precede la sua dipendenza
// la fa rifiutare (400 «invalid dependsOn»). Un ciclo di dipendenze si lascia com'è.
function byDependencies(stories: PlannedStory[]) {
  const byId = new Map(stories.map((story) => [story.usId, story]));
  const seen = new Set<string>();
  const ordered: PlannedStory[] = [];
  const visit = (story: PlannedStory) => {
    if (seen.has(story.usId)) return;
    seen.add(story.usId);
    const dependency = story.dependsOn ? byId.get(story.dependsOn) : undefined;
    if (dependency) visit(dependency);
    ordered.push(story);
  };
  stories.forEach(visit);
  return ordered;
}

// Piano dell'invio (l'anteprima, il `plan` del framework): cosa creare, cosa saltare, in quale sprint
// va ogni storia e gli avvisi. Non scrive nulla.
export function planExport(rows: BacklogRow[], intervention: string, ice: IceState): ExportPlan {
  const sprintId = (order: number | null) => ice.sprints.find((sprint) => sprint.orderNumber === order)?.id ?? null;
  const expectedState = (row: BacklogRow) => (row.estimate === null ? 2 : sprintId(row.sprint) === null ? 3 : 4);
  const features = new Map<string, PlannedFeature>();
  const stories: PlannedStory[] = [];
  const skipped: SkippedStory[] = [];
  const cutNames: string[] = [];
  const ids = new Set(rows.map((row) => row.usId));

  for (const row of rows) {
    const tag = storyTag(intervention, row.usId);
    const found = ice.stories.find((story) => story.tags?.includes(tag));
    if (row.icescrumId || found) {
      skipped.push({
        usId: row.usId,
        reason: row.icescrumId ? "csv" : "tag",
        id: found?.id ?? Number(row.icescrumId),
        uid: found?.uid ?? Number(row.icescrumUid),
        state: found?.state ?? null,
        permalink: found?.permalink ?? null,
        incomplete: Boolean(found && found.state < expectedState(row)),
      });
      continue;
    }
    const featureCode = iceKey(intervention, row.featureId);
    if (!features.has(featureCode)) {
      const name = `${featureCode} ${row.featureName}`;
      if (name.length > NAME_MAX) cutNames.push(featureCode);
      features.set(featureCode, {
        code: featureCode,
        name: cut(name),
        existingId: ice.features.find((feature) => feature.name.startsWith(`${featureCode} `))?.id ?? null,
      });
    }
    if (row.title.length > NAME_MAX) cutNames.push(row.usId);
    stories.push({
      usId: row.usId,
      tag,
      featureCode,
      name: cut(row.title),
      description: storyDescription(row),
      notes: storyNotes(row),
      effort: row.estimate,
      sprintId: row.estimate === null ? null : sprintId(row.sprint),
      sprintNumber: row.sprint,
      dependsOn: row.dependsOn[0] ?? null,
    });
  }

  const created = new Set(stories.map((story) => story.usId));
  const toCreate = rows.filter((row) => created.has(row.usId));
  const units = new Set(rows.filter((row) => row.estimate !== null).map((row) => row.unit));
  const which = (test: (row: BacklogRow) => boolean) => toCreate.filter(test).map((row) => row.usId);
  const noEstimate = which((row) => row.estimate === null);
  const noSprint = which((row) => row.estimate !== null && row.sprint === null);
  const missingSprint = which((row) => row.estimate !== null && row.sprint !== null && sprintId(row.sprint) === null);
  const manyDependencies = which((row) => row.dependsOn.length > 1);
  const unknownDependencies = which((row) => row.dependsOn.some((id) => !ids.has(id)));
  const incomplete = skipped.filter((story) => story.incomplete).map((story) => story.usId);
  // iceScrum rifiuta una storia con il nome di un'altra del progetto (anche di un altro intervento).
  const taken = new Set(ice.stories.map((story) => story.name));
  const sameName = stories
    .filter((story, index) => taken.has(story.name) || stories.findIndex((other) => other.name === story.name) < index)
    .map((story) => story.usId);
  const warnings = [
    sameName.length &&
      `Titolo già usato da un'altra storia: iceScrum non accetta doppioni, non verranno create (${list(sameName)}).`,
    noEstimate.length && `Senza stima, restano Accepted e non si pianificano: ${list(noEstimate)}.`,
    noSprint.length && `Senza sprint, restano nel backlog: ${list(noSprint)}.`,
    missingSprint.length && `Lo sprint indicato non c'è nella release scelta, restano nel backlog: ${list(missingSprint)}.`,
    units.size > 1 && `Il CSV mescola unità di stima diverse (${list([...units])}): in iceScrum la stima è un numero solo.`,
    manyDependencies.length &&
      `Più dipendenze: in iceScrum va solo la prima, le altre restano nelle note (${list(manyDependencies)}).`,
    unknownDependencies.length && `Dipendenze verso storie che non sono nel CSV: ${list(unknownDependencies)}.`,
    cutNames.length && `Nome tagliato a ${NAME_MAX} caratteri: ${list(cutNames)}.`,
    incomplete.length &&
      `Già in iceScrum ma da completare lì (un invio precedente si è fermato a metà): ${list(incomplete)}.`,
  ].filter((warning): warning is string => Boolean(warning));

  return { features: [...features.values()], stories: byDependencies(stories), skipped, warnings };
}

// Riporta icescrum_id e icescrum_uid nel CSV: cambia solo gli ultimi due campi delle righe indicate,
// il resto del file (virgolette, a capo, ordine) resta identico.
export function writeBackIds(text: string, ids: Map<string, { id: number; uid: number }>) {
  return text
    .split(/(\r?\n)/)
    .map((line) => {
      const found = ids.get(parseCsv(line)[0]?.[0]?.trim() ?? "");
      if (!found) return line;
      // Virgole fuori dalle virgolette: la terzultima chiude il campo «note».
      const commas: number[] = [];
      let quoted = false;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '"') quoted = !quoted;
        else if (line[i] === "," && !quoted) commas.push(i);
      }
      if (commas.length !== BACKLOG_HEADER.length - 1) return line;
      return `${line.slice(0, commas[commas.length - 2] + 1)}${found.id},${found.uid}`;
    })
    .join("");
}
