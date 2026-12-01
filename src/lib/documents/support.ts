import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { commitActions, GitLabError, searchBlobs } from "@/lib/gitlab";
import { splitFrontMatter } from "@/lib/front-matter";
import { APPROVAL_FIELDS } from "@/lib/approval-fields";
import { SUPPORT_FOLDER, SUPPORT_TYPE, validSupportPath } from "@/lib/document-type";
import { questionsOf } from "@/lib/questions";
import { expandMoves, type Move, planUploads, supportUploadName } from "@/lib/support-paths";
import { documentLevel, DocumentError, type EventAction, loadProject, recordEvent } from "./index";

// File di supporto (<docs_root>supporto/): caricamento, spostamento, eliminazione e ricerca. Parte del
// service layer dei documenti, riesportata da ./index.

// File di supporto: contesto dei lotti (caricamento, spostamento, eliminazione), con una query per
// tipo invece che una per file: progetto, autore del commit, permesso "edit" e i file di supporto
// dell'indice (percorso → last_commit_id). Rinomina, spostamento ed eliminazione valgono solo per
// questi: i documenti ASDP restano dove li vuole la Guida.
async function supportBatch(supabase: SupabaseClient, projectId: string, userId: string) {
  const [{ data: project }, { data: profile }, level, { data: rows }] = await Promise.all([
    loadProject(supabase, projectId),
    supabase.from("profiles").select("full_name, email").eq("id", userId).single(),
    documentLevel(supabase, projectId, SUPPORT_TYPE),
    supabase.from("documents").select("path, last_commit_id").eq("project_id", projectId).eq("document_type", SUPPORT_TYPE),
  ]);
  if (!project?.repo || !profile) throw new DocumentError("not_found");
  if (level !== "edit" && level !== "approve") throw new DocumentError("forbidden");
  const docsRoot = project.docs_root.replace(/\/?$/, "/");
  const root = `${docsRoot}${SUPPORT_FOLDER}`;
  const files = new Map(
    (rows ?? []).filter((r) => r.path.startsWith(root)).map((r) => [r.path as string, r.last_commit_id as string]),
  );
  const authorName = profile.full_name || profile.email;
  // Percorso di una cartella con "/" finale: è cartella se nessun file coincide e ce ne sono sotto
  // (così l'MCP può ometterlo). Fuori da supporto/ → not_supported, come per un documento ASDP.
  const item = (path: string) => {
    if (!path.startsWith(root)) throw new DocumentError("not_supported");
    if (files.has(path)) return path;
    const folder = path.replace(/\/?$/, "/");
    if ([...files.keys()].some((p) => p.startsWith(folder))) return folder;
    throw new DocumentError("not_found");
  };
  return {
    project: { ...project, repo: project.repo },
    docsRoot,
    files,
    item,
    authorName,
    relative: (path: string) => path.slice(root.length),
    // Un commit con tutte le azioni del lotto, a nome dell'utente; errori di GitLab tradotti.
    commit: async (message: string, via: "app" | "mcp", actions: Record<string, string>[]) => {
      try {
        return await commitActions(
          project.repo!,
          project.gitlab_branch,
          { message: `${message}\n\nVia: ${via}`, authorName, authorEmail: profile.email },
          actions,
        );
      } catch (error) {
        if (error instanceof GitLabError && error.isConflict) throw new DocumentError("conflict");
        if (error instanceof GitLabError && error.isExisting) throw new DocumentError("exists");
        throw error;
      }
    },
    // Attività del commit: una riga per file, stesso titolo.
    record: (
      entries: { path: string; action: EventAction; previousPath?: string }[],
      commitId: string,
      via: "app" | "mcp",
      message: string,
    ) =>
      Promise.all(
        entries.map((e) =>
          recordEvent(supabase, {
            project_id: projectId,
            path: e.path,
            document_type: SUPPORT_TYPE,
            commit_id: commitId,
            author_name: authorName,
            via,
            message,
            action: e.action,
            previous_path: e.previousPath,
          }),
        ),
      ),
  };
}

const SUPPORT_MAX_FILES = 50;
const SUPPORT_MAX_BYTES = 4 * 1024 * 1024;

// Carica uno o più file di supporto (percorsi completi; .txt diventa .md) in un solo commit.
// onExisting per i nomi già presenti: fail → exists con i percorsi, replace → nuova versione dello
// stesso file, keep → copia con un numero nel nome. Limite: 50 file e 4 MB per volta.
export async function uploadSupportFiles(
  supabase: SupabaseClient,
  input: {
    projectId: string;
    files: { path: string; content: string }[];
    onExisting: "fail" | "replace" | "keep";
    message?: string;
    via: "app" | "mcp";
    userId: string;
  },
) {
  if (!input.files.length) throw new DocumentError("invalid_path");
  const bytes = input.files.reduce((sum, f) => sum + Buffer.byteLength(f.content), 0);
  if (input.files.length > SUPPORT_MAX_FILES || bytes > SUPPORT_MAX_BYTES) throw new DocumentError("too_large");
  const batch = await supportBatch(supabase, input.projectId, input.userId);
  const files = input.files.map((f) => {
    const name = supportUploadName(f.path.split("/").pop()!);
    const path = name && `${f.path.slice(0, f.path.lastIndexOf("/") + 1)}${name}`;
    if (!path || !validSupportPath(path, batch.docsRoot)) throw new DocumentError("invalid_path");
    return { path, content: f.content };
  });
  const result = planUploads(files, [...batch.files.keys()], input.onExisting);
  if (result.existing) throw new DocumentError("exists", result.existing);

  const message =
    input.message?.trim() ||
    (result.plan.length === 1
      ? `Carica ${batch.relative(result.plan[0].path)}`
      : `Carica ${result.plan.length} file di supporto`);
  const commitId = await batch.commit(
    message,
    input.via,
    result.plan.map((u): Record<string, string> =>
      u.action === "update"
        ? { action: "update", file_path: u.path, content: u.content, last_commit_id: batch.files.get(u.path)! }
        : { action: "create", file_path: u.path, content: u.content },
    ),
  );

  // Indice aggiornato subito (in locale il webhook non arriva); se fallisce lo ripara il webhook.
  // Un file di supporto non ha approvazione: le righe nuove non portano stato e dati di approvazione
  // (un file caricato può venire da un documento Approvato, e il trigger documents_approval
  // rifiuterebbe la riga a chi non approva); quelle sostituite non toccano front_matter.
  const now = new Date().toISOString();
  const rows = result.plan.map((u) => {
    const { frontMatter, frontMatterError, body } = splitFrontMatter(u.content);
    const front = Object.fromEntries(
      Object.entries(frontMatterError ? {} : frontMatter).filter(([key]) => key !== "stato" && !APPROVAL_FIELDS.includes(key)),
    );
    return { ...u, front, questions: questionsOf(body) };
  });
  const created = rows.filter((r) => r.action === "create");
  const results = await Promise.all([
    ...(created.length
      ? [
          supabase.from("documents").insert(
            created.map((r) => ({
              project_id: input.projectId,
              path: r.path,
              document_type: SUPPORT_TYPE,
              front_matter: r.front,
              questions: r.questions,
              last_commit_id: commitId,
              indexed_at: now,
            })),
          ),
        ]
      : []),
    ...rows
      .filter((r) => r.action === "update")
      .map((r) =>
        supabase
          .from("documents")
          .update({ questions: r.questions, last_commit_id: commitId, indexed_at: now })
          .eq("project_id", input.projectId)
          .eq("path", r.path),
      ),
  ]);
  const failed = results.find((r) => r.error);
  if (failed) console.error("Indice non aggiornato dopo il caricamento", failed.error);
  await batch.record(
    result.plan.map((u) => ({ path: u.path, action: u.action === "update" ? "edit" : "create" })),
    commitId,
    input.via,
    message,
  );
  return { commitId, files: result.plan.map((u) => ({ path: u.path, replaced: u.action === "update" })) };
}

// Rinomina o sposta file e cartelle di supporto dentro supporto/, in un solo commit a nome
// dell'utente. Una cartella ("/" finale, o riconosciuta dall'indice) porta con sé tutti i suoi
// file. lastCommitId di una mossa: quello visto dal client (MCP), altrimenti quello dell'indice.
export async function moveSupportFiles(
  supabase: SupabaseClient,
  input: { projectId: string; moves: (Move & { lastCommitId?: string })[]; via: "app" | "mcp"; userId: string },
) {
  const batch = await supportBatch(supabase, input.projectId, input.userId);
  const moves = input.moves.map((m) => {
    const from = batch.item(m.from);
    const to = from.endsWith("/") ? m.to.replace(/\/?$/, "/") : m.to;
    // La destinazione di una cartella non finisce in .md: si controlla con un file al suo interno.
    if (!validSupportPath(from.endsWith("/") ? `${to}x.md` : to, batch.docsRoot)) throw new DocumentError("invalid_path");
    return { from, to, lastCommitId: m.lastCommitId };
  });
  const expanded = expandMoves(moves, [...batch.files.keys()]);
  if (expanded.error) throw new DocumentError(expanded.error);
  const seen = new Map(moves.filter((m) => m.lastCommitId).map((m) => [m.from, m.lastCommitId!]));

  const message =
    moves.length === 1
      ? `Sposta ${batch.relative(moves[0].from)} in ${batch.relative(moves[0].to)}`
      : `Sposta ${moves.length} elementi`;
  const commitId = await batch.commit(
    message,
    input.via,
    expanded.moves.map((m) => ({
      action: "move",
      previous_path: m.from,
      file_path: m.to,
      last_commit_id: seen.get(m.from) ?? batch.files.get(m.from)!,
    })),
  );

  // Ogni riga cambia percorso con un update (mai due righe o nessuna); se fallisce lo ripara il
  // webhook (o «Reindicizza»).
  const now = new Date().toISOString();
  const results = await Promise.all(
    expanded.moves.map((m) =>
      supabase
        .from("documents")
        .update({ path: m.to, last_commit_id: commitId, indexed_at: now })
        .eq("project_id", input.projectId)
        .eq("path", m.from),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed) console.error("Indice non aggiornato dopo lo spostamento", failed.error);
  await batch.record(
    expanded.moves.map((m) => ({ path: m.to, action: "move", previousPath: m.from })),
    commitId,
    input.via,
    message,
  );
  return { commitId, moves: expanded.moves };
}

// Elimina file e cartelle di supporto in un solo commit (restano nello storico di GitLab).
// lastCommitId vale solo con un file singolo (MCP); negli altri casi quello dell'indice.
export async function deleteSupportFiles(
  supabase: SupabaseClient,
  input: { projectId: string; paths: string[]; lastCommitId?: string; via: "app" | "mcp"; userId: string },
) {
  const batch = await supportBatch(supabase, input.projectId, input.userId);
  const items = [...new Set(input.paths.map(batch.item))];
  const all = [...batch.files.keys()];
  const paths = [...new Set(items.flatMap((i) => (i.endsWith("/") ? all.filter((p) => p.startsWith(i)) : [i])))];
  const single = items.length === 1 && !items[0].endsWith("/") ? input.lastCommitId : undefined;

  const message = items.length === 1 ? `Elimina ${batch.relative(items[0])}` : `Elimina ${items.length} elementi`;
  const commitId = await batch.commit(
    message,
    input.via,
    paths.map((p) => ({ action: "delete", file_path: p, last_commit_id: single ?? batch.files.get(p)! })),
  );

  const { error } = await supabase.from("documents").delete().eq("project_id", input.projectId).in("path", paths);
  if (error) console.error("Indice non aggiornato dopo l'eliminazione", error);
  await batch.record(paths.map((path) => ({ path, action: "delete" })), commitId, input.via, message);
  return { commitId, paths };
}

// File di supporto il cui contenuto contiene text (ricerca di GitLab sul branch del progetto),
// solo tra quelli che l'utente vede nell'indice (RLS). null se GitLab non risponde: la pagina cerca
// allora solo nei nomi.
export async function searchSupportFiles(supabase: SupabaseClient, projectId: string, text: string) {
  const [{ data: project }, { data: rows }] = await Promise.all([
    loadProject(supabase, projectId),
    supabase.from("documents").select("path").eq("project_id", projectId).eq("document_type", SUPPORT_TYPE),
  ]);
  if (!project?.repo) return null;
  try {
    const found = new Set(await searchBlobs(project.repo, project.gitlab_branch, text));
    return (rows ?? []).map((r) => r.path as string).filter((path) => found.has(path));
  } catch (error) {
    console.error("Ricerca nei file di supporto non riuscita", error);
    return null;
  }
}

// Rinomina o sposta un file o una cartella di supporto (tool MCP move_document).
export async function moveDocument(
  supabase: SupabaseClient,
  input: { projectId: string; from: string; to: string; lastCommitId?: string; via: "app" | "mcp"; userId: string },
) {
  const { commitId, moves } = await moveSupportFiles(supabase, {
    projectId: input.projectId,
    moves: [{ from: input.from, to: input.to, lastCommitId: input.lastCommitId }],
    via: input.via,
    userId: input.userId,
  });
  return { path: input.to, lastCommitId: commitId, moves };
}

// Elimina un file o una cartella di supporto (tool MCP delete_document).
export async function deleteDocument(
  supabase: SupabaseClient,
  input: { projectId: string; path: string; lastCommitId?: string; via: "app" | "mcp"; userId: string },
) {
  const { commitId, paths } = await deleteSupportFiles(supabase, {
    projectId: input.projectId,
    paths: [input.path],
    lastCommitId: input.lastCommitId,
    via: input.via,
    userId: input.userId,
  });
  return { lastCommitId: commitId, paths };
}
