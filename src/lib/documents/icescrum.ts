import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DocumentError, documentLevel, readDocument, saveDocument } from "@/lib/documents";
import {
  acceptStory,
  createFeature,
  createStory,
  estimateStory,
  icescrumClient,
  icescrumEnabled,
  IceScrumError,
  listFeatures,
  listReleases,
  listSprints,
  listStories,
  planStory,
  setDependency,
  tokenWorks,
} from "@/lib/icescrum";
import { parseBacklog, planExport, STORY_STATES, writeBackIds } from "@/lib/icescrum-backlog";
import { FIRST_INTERVENTION } from "@/lib/interventions";

// Invio del backlog (CSV della T4.1) a iceScrum dopo il gate G1: anteprima (non scrive nulla) e invio
// (crea Feature e storie con il token dell'utente e riporta gli ID nel CSV con un commit a suo nome).
// Regole in src/lib/icescrum-backlog.ts; disegno in docs/INTEGRAZIONE-ICESCRUM.md.

const BACKLOG_TYPE = "T4.1";
// Release chiusa in iceScrum: non si propone.
const RELEASE_DONE = 3;

export class BacklogExportError extends Error {
  constructor(
    readonly code:
      // L'integrazione è spenta (Amministrazione → Impostazioni) o non configurata.
      | "disabled"
      | "forbidden"
      | "not_found"
      // Il documento del backlog non è Approvato (gate G1).
      | "not_approved"
      // Manca «Progetto iceScrum» nelle Impostazioni del progetto.
      | "no_project_key"
      // L'utente non ha collegato il token, o il token non vale più.
      | "not_connected"
      | "invalid_token"
      // Il token vale ma il progetto iceScrum non esiste o l'utente non lo vede.
      | "project_denied"
      // Intestazione diversa dallo Schema v1.0.
      | "invalid_csv",
  ) {
    super(code);
  }
}

// Controlli e letture comuni ad anteprima e invio, con il client dell'utente. Il permesso di scrivere
// il CSV (commit degli ID) si controlla qui, prima di scrivere su iceScrum.
async function loadExport(supabase: SupabaseClient, input: { projectId: string; path: string; releaseId?: number | null }) {
  if (!(await icescrumEnabled(supabase))) throw new BacklogExportError("disabled");

  const [{ data: indexed }, { data: parent }, { data: project }, { data: isAdmin }, { data: isPm }, level] = await Promise.all([
    supabase
      .from("documents")
      .select("document_type, intervention")
      .eq("project_id", input.projectId)
      .eq("path", input.path)
      .maybeSingle(),
    supabase
      .from("documents")
      .select("front_matter")
      .eq("project_id", input.projectId)
      .eq("path", input.path.replace(/\.csv$/, ".md"))
      .maybeSingle(),
    supabase.from("projects").select("tracker_kind, tracker_project_key").eq("id", input.projectId).maybeSingle(),
    supabase.rpc("is_admin"),
    supabase.rpc("has_project_role", { p_project_id: input.projectId, p_roles: ["pm"] }),
    documentLevel(supabase, input.projectId, BACKLOG_TYPE),
  ]);
  if (!indexed || !project || indexed.document_type !== BACKLOG_TYPE || !input.path.endsWith(".csv"))
    throw new BacklogExportError("not_found");
  if (!(isAdmin || isPm) || (level !== "edit" && level !== "approve")) throw new BacklogExportError("forbidden");
  if ((parent?.front_matter as { stato?: string } | null)?.stato !== "Approvato") throw new BacklogExportError("not_approved");
  const pkey = project.tracker_kind === "icescrum" ? (project.tracker_project_key as string | null)?.trim() : null;
  if (!pkey) throw new BacklogExportError("no_project_key");

  const ice = await icescrumClient(supabase);
  if (!ice) throw new BacklogExportError("not_connected");
  const document = await readDocument(supabase, input.projectId, input.path);
  if (!document) throw new BacklogExportError("not_found");
  const parsed = parseBacklog(document.content);
  if ("error" in parsed) throw new BacklogExportError("invalid_csv");

  try {
    const [allReleases, features, stories, sprints] = await Promise.all([
      listReleases(ice, pkey),
      listFeatures(ice, pkey),
      listStories(ice, pkey),
      listSprints(ice, pkey),
    ]);
    const releases = allReleases.filter((release) => release.state !== RELEASE_DONE).sort((a, b) => a.orderNumber - b.orderNumber);
    const releaseId = releases.find((release) => release.id === input.releaseId)?.id ?? releases[0]?.id ?? null;
    const plan = planExport(parsed.rows, (indexed.intervention as string | null) ?? FIRST_INTERVENTION, {
      features,
      stories,
      sprints: sprints.filter((sprint) => sprint.parentRelease?.id === releaseId),
    });
    return { ice, pkey, document, releases, releaseId, plan };
  } catch (error) {
    // iceScrum risponde 403 sia al token che non vale sia al progetto che l'utente non vede.
    if (error instanceof IceScrumError && error.denied)
      throw new BacklogExportError((await tokenWorks(ice)) ? "project_denied" : "invalid_token");
    throw error;
  }
}

export type BacklogPreview = {
  projectKey: string;
  // Release aperte del progetto iceScrum; releaseId è quella su cui è calcolato il piano.
  releases: { id: number; name: string }[];
  releaseId: number | null;
  featuresToCreate: string[];
  storiesToCreate: number;
  // Di quelle da creare, quante vanno in ogni sprint (numero dello sprint nella release); le altre
  // restano nel backlog di iceScrum.
  storiesBySprint: { sprint: number; stories: number }[];
  skipped: number;
  // Di quelle saltate, quante sono in iceScrum ma senza ID nel CSV: l'invio riporta solo gli ID.
  idsToWriteBack: number;
  warnings: string[];
};

// Anteprima dell'invio (il `plan` del framework): non scrive nulla, né su iceScrum né su GitLab.
export async function previewBacklogExport(
  supabase: SupabaseClient,
  input: { projectId: string; path: string; releaseId?: number | null },
): Promise<BacklogPreview> {
  const { pkey, releases, releaseId, plan } = await loadExport(supabase, input);
  const bySprint = new Map<number, number>();
  for (const story of plan.stories)
    if (story.sprintId !== null && story.sprintNumber !== null)
      bySprint.set(story.sprintNumber, (bySprint.get(story.sprintNumber) ?? 0) + 1);
  return {
    projectKey: pkey,
    releases: releases.map(({ id, name }) => ({ id, name })),
    releaseId,
    featuresToCreate: plan.features.filter((feature) => feature.existingId === null).map((feature) => feature.name),
    storiesToCreate: plan.stories.length,
    storiesBySprint: [...bySprint].sort((a, b) => a[0] - b[0]).map(([sprint, stories]) => ({ sprint, stories })),
    skipped: plan.skipped.length,
    idsToWriteBack: plan.skipped.filter((story) => story.reason === "tag").length,
    warnings: releases.length ? plan.warnings : ["Il progetto iceScrum non ha release aperte: le storie restano nel backlog.", ...plan.warnings],
  };
}

export type BacklogSendResult = {
  created: { usId: string; uid: number; permalink: string }[];
  featuresCreated: number;
  skipped: number;
  // Cose non riuscite su una storia (stima, sprint, dipendenza): l'invio è andato avanti.
  problems: string[];
  // L'invio si è fermato a metà: perché. Ciò che è stato creato resta e si ritrova al prossimo invio.
  stopped: string | null;
  // saved: ID riportati nel CSV; conflict: il CSV è cambiato nel frattempo, gli ID si riportano al
  // prossimo invio (ritrovati dal tag); none: niente da riportare.
  writeBack: "saved" | "conflict" | "none";
  indexStale: boolean;
};

const problem = (error: unknown) => (error instanceof IceScrumError && error.status === 400 ? (error.detail ?? "iceScrum l'ha rifiutata") : null);

// Invio (l'`apply` del framework). Dal browser arrivano solo percorso e release: il piano si ricalcola
// qui. Solo creazione: una storia già in iceScrum non si tocca. Alla fine, anche se l'invio si è
// fermato a metà, gli ID tornano nel CSV.
export async function sendBacklogToIceScrum(
  supabase: SupabaseClient,
  input: { projectId: string; path: string; releaseId: number | null; userId: string },
): Promise<BacklogSendResult> {
  const { ice, pkey, document, plan } = await loadExport(supabase, input);
  const ids = new Map<string, { id: number; uid: number }>();
  // Storie che iceScrum ha già: servono per le dipendenze e, se trovate dal tag, tornano nel CSV.
  const known = new Map(plan.skipped.map((story) => [story.usId, story.id]));
  for (const story of plan.skipped) if (story.reason === "tag") ids.set(story.usId, { id: story.id, uid: story.uid });

  const created: BacklogSendResult["created"] = [];
  const problems: string[] = [];
  let featuresCreated = 0;
  let stopped: string | null = null;
  let current = "";
  try {
    const featureIds = new Map<string, number>();
    // Una creazione rifiutata (400, es. nome già usato in iceScrum) riguarda quella Feature o quella
    // storia: l'invio va avanti, altrimenti si fermerebbe ogni volta sulla stessa riga.
    for (const feature of plan.features) {
      current = `la Feature «${feature.name}»`;
      if (feature.existingId !== null) {
        featureIds.set(feature.code, feature.existingId);
        continue;
      }
      try {
        featureIds.set(feature.code, (await createFeature(ice, pkey, feature.name)).id);
        featuresCreated++;
      } catch (error) {
        const detail = problem(error);
        if (detail === null) throw error;
        problems.push(`Feature «${feature.name}» non creata (${detail}): le sue storie non sono state inviate.`);
      }
    }
    for (const story of plan.stories) {
      current = story.usId;
      const featureId = featureIds.get(story.featureCode);
      if (featureId === undefined) continue;
      let made;
      try {
        made = await createStory(ice, pkey, { ...story, featureId });
      } catch (error) {
        const detail = problem(error);
        if (detail === null) throw error;
        problems.push(`${story.usId}: non creata (${detail}).`);
        continue;
      }
      ids.set(story.usId, { id: made.id, uid: made.uid });
      known.set(story.usId, made.id);
      created.push({ usId: story.usId, uid: made.uid, permalink: made.permalink });
      await acceptStory(ice, pkey, made.id);
      if (story.effort === null) continue;
      // Una stima o uno sprint rifiutati (400) riguardano la storia: l'invio va avanti.
      try {
        await estimateStory(ice, pkey, made.id, story.effort);
        if (story.sprintId !== null) await planStory(ice, pkey, made.id, story.sprintId);
      } catch (error) {
        const detail = problem(error);
        if (detail === null) throw error;
        problems.push(`${story.usId}: stima o sprint non impostati (${detail}). Completala in iceScrum.`);
      }
    }
    // Dipendenze dopo aver creato e pianificato tutto: il CSV ne ha anche in avanti.
    for (const story of plan.stories) {
      const own = ids.get(story.usId);
      const target = story.dependsOn ? known.get(story.dependsOn) : undefined;
      if (!own || !target) continue;
      current = story.usId;
      try {
        await setDependency(ice, pkey, own.id, target);
      } catch (error) {
        if (problem(error) === null) throw error;
        problems.push(
          `${story.usId}: iceScrum non accetta la dipendenza da ${story.dependsOn} (è in uno stato precedente). Resta nelle note.`,
        );
      }
    }
  } catch (error) {
    if (!(error instanceof IceScrumError)) console.error(error);
    const why =
      error instanceof IceScrumError && error.denied
        ? "iceScrum ha negato l'accesso"
        : error instanceof IceScrumError
          ? (error.detail ?? `iceScrum ha risposto ${error.status}`)
          : "iceScrum non risponde";
    stopped = `L'invio si è fermato su ${current}: ${why}. Ciò che è stato creato resta in iceScrum: un nuovo invio riprende da qui.`;
  }

  let writeBack: BacklogSendResult["writeBack"] = "none";
  let indexStale = false;
  if (ids.size) {
    try {
      const saved = await saveDocument(supabase, {
        projectId: input.projectId,
        path: input.path,
        content: writeBackIds(document.content, ids),
        lastCommitId: document.lastCommitId,
        message: `Riporta gli ID di iceScrum nel backlog (${ids.size} storie)`,
        via: "app",
        userId: input.userId,
      });
      writeBack = "saved";
      indexStale = saved.indexStale;
    } catch (error) {
      if (!(error instanceof DocumentError && error.code === "conflict")) throw error;
      writeBack = "conflict";
    }
  }
  const incomplete = plan.skipped
    .filter((story) => story.incomplete)
    .map((story) => `${story.usId}: già in iceScrum in stato ${STORY_STATES[story.state ?? 0] ?? "sconosciuto"}, da completare lì.`);
  return {
    created,
    featuresCreated,
    skipped: plan.skipped.length,
    problems: [...incomplete, ...problems],
    stopped,
    writeBack,
    indexStale,
  };
}
