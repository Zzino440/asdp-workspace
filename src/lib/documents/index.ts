import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  branchExists,
  commitActions,
  compareFile,
  createFile,
  ensurePushWebhook,
  getProject,
  GitLabError,
  listFileCommits,
  listFiles,
  readFile,
  searchBlobs,
  updateFile,
} from "@/lib/gitlab";
import { type FieldValue, setFrontMatterFields, splitFrontMatter } from "@/lib/front-matter";
import { APPROVAL_FIELDS, changesApproval, clearedApproval, withdrawsApproval } from "@/lib/approval-fields";
import { detectType, SUPPORT_FOLDER, SUPPORT_TYPE, validSupportPath } from "@/lib/document-type";
import {
  type DocumentScope,
  FIRST_INTERVENTION,
  INTERVENTIONS_FOLDER,
  interventionInPath,
  interventionOf,
  pathForIntervention,
  validInterventionCode,
} from "@/lib/interventions";
import { gateFor } from "@/lib/gates";
import { type AsdpRole, ROLE_LABELS } from "@/lib/labels";
import { type NotificationKind, workflowKind } from "@/lib/notifications";
import { answerQuestion as withAnswer, optionsOf, questionsOf } from "@/lib/questions";
import { netRenames, type Rename } from "@/lib/renames";
import { createAdminClient } from "@/lib/supabase/admin";
import { readAll } from "@/lib/supabase/read-all";
import { APPROVAL_STEP_FROM, type ApprovalStep, isDone, REVIEW_KINDS, type ReviewEvent } from "@/lib/document-status";
import { expandMoves, type Move, planUploads, supportUploadName } from "@/lib/support-paths";

// Livello di servizio unico per i documenti: lo usano le server action della UI e i tool MCP.
// Riceve sempre un client Supabase: quello dell'utente (RLS) oppure, solo nel webhook, quello
// con la service role.

type Project = {
  id: string;
  gitlab_project_id: number | null;
  gitlab_project_path: string | null;
  gitlab_branch: string;
  docs_root: string;
};

// repo: riferimento per le chiamate a GitLab, il numero se c'è (non cambia se la repo viene
// spostata), altrimenti il percorso. Il percorso resta per i link.
const loadProject = async (supabase: SupabaseClient, projectId: string) => {
  const result = await supabase
    .from("projects")
    .select("id, gitlab_project_id, gitlab_project_path, gitlab_branch, docs_root")
    .eq("id", projectId)
    .single<Project>();
  const project = result.data;
  return {
    ...result,
    data: project && { ...project, repo: project.gitlab_project_id ? String(project.gitlab_project_id) : project.gitlab_project_path },
  };
};

// Letture da GitLab in parallelo ma a gruppi: con centinaia di file (un T4.3-part per User Story)
// tutte insieme superano i limiti di GitLab.
const READ_CONCURRENCY = 8;

async function mapLimited<T, R>(items: T[], fn: (item: T) => Promise<R>) {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(READ_CONCURRENCY, items.length) }, worker));
  return results;
}

type IndexContext = {
  project: NonNullable<Awaited<ReturnType<typeof loadProject>>["data"]> & { repo: string };
  docsRoot: string;
  types: { code: string; folder: string; scope: DocumentScope }[];
};

async function indexContext(supabase: SupabaseClient, projectId: string): Promise<IndexContext> {
  const { data: project, error } = await loadProject(supabase, projectId);
  if (error || !project?.repo) throw new Error("Progetto senza repo documenti.");
  const { data: types } = await supabase.from("document_types").select("code, folder, scope");
  return {
    project: { ...project, repo: project.repo },
    docsRoot: project.docs_root.replace(/\/?$/, "/"),
    types: (types ?? []) as IndexContext["types"],
  };
}

// Righe d'indice dei file indicati, lette da GitLab; invalid raccoglie i frontespizi non validi.
async function indexRows({ project, docsRoot, types }: IndexContext, paths: string[], invalid: string[]) {
  const scopes = new Map(types.map((t) => [t.code, t.scope]));
  return mapLimited(paths, async (path) => {
    const file = await readFile(project.repo, project.gitlab_branch, path);
    const { frontMatter, frontMatterError, body } = path.endsWith(".md")
      ? splitFrontMatter(file.content)
      : { frontMatter: {}, frontMatterError: null, body: "" };
    if (frontMatterError) invalid.push(path);
    const documentType = detectType(path, docsRoot, frontMatter, types);
    return {
      project_id: project.id,
      path,
      document_type: documentType,
      intervention: interventionOf(path, docsRoot, documentType ? (scopes.get(documentType) ?? null) : null),
      front_matter: frontMatter,
      questions: questionsOf(body),
      last_commit_id: file.lastCommitId,
      indexed_at: new Date().toISOString(),
    };
  });
}

// Ricostruisce l'indice del progetto leggendo tutta la cartella dei documenti su GitLab.
export async function indexProject(supabase: SupabaseClient, projectId: string) {
  const started = new Date().toISOString();
  const context = await indexContext(supabase, projectId);
  const { project, docsRoot } = context;
  const repo = project.repo;

  // Numero e percorso riallineati da GitLab (la repo può essere stata spostata o rinominata).
  const remote = await getProject(repo);
  if (!remote) throw new Error("Repo documenti non trovata su GitLab o non accessibile all'app.");
  if (remote.id !== project.gitlab_project_id || remote.path_with_namespace !== project.gitlab_project_path) {
    await supabase
      .from("projects")
      .update({ gitlab_project_id: remote.id, gitlab_project_path: remote.path_with_namespace })
      .eq("id", project.id);
  }
  const paths = await listFiles(repo, project.gitlab_branch, docsRoot);

  // File con frontespizio YAML non valido: indicizzati senza frontespizio e segnalati.
  const invalid: string[] = [];
  const rows = await indexRows(context, paths, invalid);

  if (rows.length > 0) {
    const { error: upsertError } = await supabase.from("documents").upsert(rows);
    if (upsertError) throw new Error("Impossibile aggiornare l'indice.");
  }
  // Via le righe non viste da questo reindex (file cancellati o spostati su GitLab). Per data e non
  // per elenco dei percorsi: con molti file l'elenco supera la lunghezza massima dell'URL. Una riga
  // scritta nel frattempo da un salvataggio ha una data più recente e resta.
  const { error: deleteError } = await supabase
    .from("documents")
    .delete()
    .eq("project_id", project.id)
    .lt("indexed_at", started);
  if (deleteError) throw new Error("Impossibile aggiornare l'indice.");

  return { count: rows.length, invalid };
}

// «Reindicizza» e primo indice del wizard: chi lo chiede deve essere admin o PM del progetto
// (verificato con il suo client), poi l'indice lo scrive il server con la service role leggendo
// GitLab. Il PM non ha più la scrittura libera dell'indice: righe e stato vengono solo da GitLab.
export async function reindexProject(supabase: SupabaseClient, projectId: string) {
  const [{ data: isAdmin }, { data: isPm }] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase.rpc("has_project_role", { p_project_id: projectId, p_roles: ["pm"] }),
  ]);
  if (!isAdmin && !isPm) throw new Error("Solo l'amministratore o il PM del progetto reindicizzano i documenti.");
  return indexProject(createAdminClient(), projectId);
}

// Aggiornamento dell'indice per i soli file di un push (webhook): rilegge quelli aggiunti o
// modificati nella cartella dei documenti e toglie quelli rimossi. Le rinomine (renames) spostano
// prima riga d'indice, attività, conferme e pubblicazioni sul nuovo percorso, così non si perdono.
export async function indexPaths(
  supabase: SupabaseClient,
  projectId: string,
  changed: string[],
  removed: string[],
  renames: Rename[] = [],
) {
  const context = await indexContext(supabase, projectId);
  const inRoot = (p: string) => p.startsWith(context.docsRoot);
  const moved = netRenames(renames.filter((r) => inRoot(r.from) && inRoot(r.to)), removed, changed);
  for (const { from, to } of moved) {
    for (const table of ["documents", "document_events", "document_publications"]) {
      const { error } = await supabase.from(table).update({ path: to }).eq("project_id", projectId).eq("path", from);
      if (error) console.error(`Rinomina non riportata in ${table}`, from, to, error);
    }
  }
  const movedFrom = new Set(moved.map((r) => r.from));
  removed = removed.filter((p) => !movedFrom.has(p));
  const invalid: string[] = [];
  const rows = await indexRows(context, [...new Set(changed.filter(inRoot))], invalid);
  if (rows.length > 0) {
    const { error } = await supabase.from("documents").upsert(rows);
    if (error) throw new Error("Impossibile aggiornare l'indice.");
  }
  const gone = [...new Set(removed.filter(inRoot))];
  if (gone.length > 0) {
    const { error } = await supabase.from("documents").delete().eq("project_id", projectId).in("path", gone);
    if (error) throw new Error("Impossibile aggiornare l'indice.");
  }
  return { count: rows.length, removed: gone.length, renamed: moved.length, invalid };
}

// Elenco visibile all'utente (filtrato dalla RLS secondo la matrice permessi).
export async function listDocuments(supabase: SupabaseClient, projectId: string) {
  const { data } = await supabase
    .from("documents")
    .select("path, document_type, intervention, front_matter, questions, last_commit_id, indexed_at")
    .eq("project_id", projectId)
    .order("path");
  return data ?? [];
}

// Coda delle approvazioni: documenti Completo (= in approvazione) visibili all'utente, tenuti solo
// dove ha "approve". Il filtro serve a mostrare la coda giusta; il permesso lo verifica changeApproval.
// Fuori i progetti chiusi e gli interventi chiusi, come in dashboard e notifiche.
export async function listToApprove(supabase: SupabaseClient) {
  const { data } = await supabase
    .from("documents")
    .select("project_id, path, document_type, intervention, front_matter, indexed_at, projects(name, code, status)")
    .eq("front_matter->>stato", "Completo")
    .order("indexed_at", { ascending: false });
  const ids = [...new Set((data ?? []).map((r) => r.project_id as string))];
  const { data: closed } = ids.length
    ? await supabase.from("interventions").select("project_id, code").in("project_id", ids).eq("status", "chiuso")
    : { data: [] };
  const closedKeys = new Set((closed ?? []).map((i) => `${i.project_id}|${i.code}`));
  const rows = (data ?? []).filter(
    (r) =>
      (r.projects as unknown as { status: string } | null)?.status !== "chiuso" &&
      !(r.intervention && closedKeys.has(`${r.project_id}|${r.intervention}`)),
  );
  // Tipi che l'utente approva, in una sola chiamata (my_approvable_types); l'admin approva tutto.
  const [{ data: isAdmin }, { data: approvable }] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase.rpc("my_approvable_types"),
  ]);
  if (isAdmin) return rows;
  const keys = new Set(((approvable ?? []) as { project_id: string; document_type: string }[]).map((a) => `${a.project_id}|${a.document_type}`));
  return rows.filter((r) => r.document_type && keys.has(`${r.project_id}|${r.document_type}`));
}

// Documenti approvati negli ultimi `days` giorni, visibili all'utente (RLS), dal più recente.
export async function listApproved(supabase: SupabaseClient, days = 30) {
  const since = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  const { data } = await supabase
    .from("documents")
    .select("project_id, path, document_type, front_matter, projects(name, code)")
    .eq("front_matter->>stato", "Approvato")
    .gte("front_matter->>approvato_il", since)
    .order("front_matter->>approvato_il", { ascending: false });
  return data ?? [];
}

// Legge un documento da GitLab solo se la RLS lo rende visibile all'utente.
export async function readDocument(supabase: SupabaseClient, projectId: string, path: string) {
  const { data: indexed } = await supabase
    .from("documents")
    .select("path, document_type")
    .eq("project_id", projectId)
    .eq("path", path)
    .maybeSingle();
  if (!indexed) return null;

  const { data: project } = await loadProject(supabase, projectId);
  if (!project?.repo) return null;

  const file = await readFile(project.repo, project.gitlab_branch, path);
  return {
    path,
    documentType: indexed.document_type as string | null,
    lastCommitId: file.lastCommitId,
    content: file.content,
    ...(path.endsWith(".md")
      ? splitFrontMatter(file.content)
      : { frontMatter: {} as Record<string, unknown>, frontMatterSource: null, frontMatterError: null, body: null }),
  };
}

// Livello dell'utente sul documento, deciso da Postgres (document_level).
export async function documentLevel(supabase: SupabaseClient, projectId: string, documentType: string | null) {
  const { data } = await supabase.rpc("document_level", {
    p_project_id: projectId,
    p_document_type: documentType,
  });
  return (data ?? "none") as "none" | "view" | "edit" | "approve";
}

export class DocumentError extends Error {
  constructor(
    readonly code:
      | "not_found"
      | "forbidden"
      | "conflict"
      | "approval_fields"
      | "exists"
      | "invalid_path"
      | "unknown_type"
      | "invalid_state"
      | "incomplete"
      | "invalid_front_matter"
      | "missing_front_matter"
      | "not_supported"
      | "intervention_required"
      | "intervention_closed"
      | "too_large",
    // exists in un caricamento: i percorsi già presenti.
    readonly paths: string[] = [],
  ) {
    super(code);
  }
}

const withFrontMatter = (content: string, source: string, changes: Record<string, FieldValue>) =>
  content.replace(source, () => setFrontMatterFields(source, changes));

// Salva il testo completo di un documento con un commit a nome dell'utente.
// lastCommitId è l'ultimo commit visto dall'utente: se il file è cambiato nel frattempo → conflict.
export async function saveDocument(
  supabase: SupabaseClient,
  input: {
    projectId: string;
    path: string;
    content: string;
    lastCommitId: string;
    message?: string;
    via: "app" | "mcp";
    userId: string;
    // Solo dalle azioni del flusso qui sotto: rende il salvataggio una notifica.
    kind?: NotificationKind;
  },
) {
  const { data: indexed } = await supabase
    .from("documents")
    .select("document_type")
    .eq("project_id", input.projectId)
    .eq("path", input.path)
    .maybeSingle();
  if (!indexed) throw new DocumentError("not_found");

  const level = await documentLevel(supabase, input.projectId, indexed.document_type);
  if (level !== "edit" && level !== "approve") throw new DocumentError("forbidden");

  const [{ data: project }, { data: profile }] = await Promise.all([
    loadProject(supabase, input.projectId),
    supabase.from("profiles").select("full_name, email").eq("id", input.userId).single(),
  ]);
  if (!project?.repo || !profile) throw new DocumentError("not_found");

  // Versione da cui parte l'utente: un id che non esiste vale come conflitto (va riletto).
  let previous: string;
  try {
    previous = (await readFile(project.repo, input.lastCommitId, input.path)).content;
  } catch (error) {
    if (error instanceof GitLabError && error.status === 404) throw new DocumentError("conflict");
    throw error;
  }
  let content = input.content;
  let note = "";
  let kind = input.kind;
  if (input.path.endsWith(".md")) {
    const before = splitFrontMatter(previous);
    const after = splitFrontMatter(input.content);
    if (after.frontMatterError) throw new DocumentError("invalid_front_matter");
    // Un testo troncato o riscritto senza le righe "---" toglierebbe stato e dati del documento.
    if (before.frontMatterSource !== null && after.frontMatterSource === null) {
      throw new DocumentError("missing_front_matter");
    }
    const bodyChanged = before.body !== after.body;
    // Approvazione e revoca passano solo da changeApproval (gate, checklist, evidenza del PO),
    // anche per chi approva: un salvataggio normale (editor dell'app, update_document dell'MCP)
    // non cambia lo stato Approvato né i dati di approvazione, tranne il ritiro qui sotto.
    if (!input.kind && changesApproval(before.frontMatter, after.frontMatter, bodyChanged)) {
      throw new DocumentError("approval_fields");
    }
    if (input.kind === undefined) {
      kind = workflowKind(before.frontMatter.stato, after.frontMatter.stato);
      // Da Completo a In corso è «Richiedi modifiche» solo se lo fa chi approva; chi ci lavora lo
      // sta solo riprendendo in mano.
      if (kind === "request_changes" && level !== "approve") kind = undefined;
    }
    // Ritiro dell'approvazione da una skill (Approvato → In corso o Completo con il testo cambiato):
    // il server svuota i dati di approvazione che la skill avesse lasciato. Con Completo il
    // documento va subito in approvazione (workflowKind lo notifica a chi approva).
    if (
      !input.kind &&
      after.frontMatterSource !== null &&
      withdrawsApproval(before.frontMatter, after.frontMatter, bodyChanged)
    ) {
      const stato = after.frontMatter.stato === "Completo" ? "Completo" : "In corso";
      content = withFrontMatter(input.content, after.frontMatterSource, clearedApproval(after.frontMatter, stato));
      note = `\n\nApprovazione annullata: il testo è cambiato, il documento torna ${stato}.`;
    }
    // GUIDA-FRONT: cambiare il testo di un documento Approvato ne annulla l'approvazione.
    if (
      before.frontMatter.stato === "Approvato" &&
      after.frontMatter.stato === "Approvato" &&
      after.frontMatterSource !== null &&
      bodyChanged
    ) {
      content = withFrontMatter(input.content, after.frontMatterSource, clearedApproval(after.frontMatter));
      note = "\n\nApprovazione annullata: il testo è cambiato, il documento torna In corso.";
    }
  }

  const fileName = input.path.split("/").pop();
  const message = `${input.message?.trim() || `Aggiorna ${fileName}`}${note}`;
  let commitId: string;
  try {
    commitId = await updateFile(
      project.repo,
      project.gitlab_branch,
      { path: input.path, content, lastCommitId: input.lastCommitId },
      {
        message: `${message}\n\nVia: ${input.via}`,
        authorName: profile.full_name || profile.email,
        authorEmail: profile.email,
      },
    );
  } catch (error) {
    if (error instanceof GitLabError && error.isConflict) throw new DocumentError("conflict");
    throw error;
  }

  // Indice aggiornato subito (in locale il webhook non arriva); se fallisce lo ripara il webhook.
  const { frontMatter, body } = input.path.endsWith(".md") ? splitFrontMatter(content) : { frontMatter: {}, body: "" };
  const { error } = await supabase
    .from("documents")
    .update({
      front_matter: frontMatter,
      questions: questionsOf(body),
      last_commit_id: commitId,
      indexed_at: new Date().toISOString(),
    })
    .eq("project_id", input.projectId)
    .eq("path", input.path);
  if (error) console.error("Indice non aggiornato dopo il salvataggio", error);
  await recordEvent(supabase, {
    project_id: input.projectId,
    path: input.path,
    document_type: indexed.document_type,
    commit_id: commitId,
    author_name: profile.full_name || profile.email,
    via: input.via,
    message,
    kind,
    action: "edit",
  });

  return { lastCommitId: commitId };
}

export type { ApprovalStep } from "@/lib/document-status";

// Esegue un passo del flusso di approvazione: cambia solo il frontespizio e salva con
// saveDocument (stessi controlli di permesso e conflitto). complete serve "edit", gli altri "approve".
export async function changeApproval(
  supabase: SupabaseClient,
  input: {
    projectId: string;
    path: string;
    lastCommitId: string;
    step: ApprovalStep;
    checked?: string[];
    evidence?: string;
    reason?: string;
    via: "app" | "mcp";
    userId: string;
  },
) {
  const { data: indexed } = await supabase
    .from("documents")
    .select("document_type")
    .eq("project_id", input.projectId)
    .eq("path", input.path)
    .maybeSingle();
  if (!indexed || !input.path.endsWith(".md")) throw new DocumentError("not_found");

  const level = await documentLevel(supabase, input.projectId, indexed.document_type);
  if (input.step !== "complete" && level !== "approve") throw new DocumentError("forbidden");

  const [{ data: project }, { data: profile }, { data: member }] = await Promise.all([
    loadProject(supabase, input.projectId),
    supabase.from("profiles").select("full_name, email").eq("id", input.userId).single(),
    supabase
      .from("project_members")
      .select("roles")
      .eq("project_id", input.projectId)
      .eq("user_id", input.userId)
      .maybeSingle(),
  ]);
  if (!project?.repo || !profile) throw new DocumentError("not_found");

  let previous: string;
  try {
    previous = (await readFile(project.repo, input.lastCommitId, input.path)).content;
  } catch (error) {
    if (error instanceof GitLabError && error.status === 404) throw new DocumentError("conflict");
    throw error;
  }
  const { frontMatter, frontMatterSource } = splitFrontMatter(previous);
  if (frontMatterSource === null || !APPROVAL_STEP_FROM[input.step].includes(String(frontMatter.stato))) {
    throw new DocumentError("invalid_state");
  }

  const gate = gateFor(indexed.document_type);
  const reason = input.reason?.trim();
  const evidence = input.evidence?.trim();
  const today = new Date().toISOString().slice(0, 10);
  const fileName = input.path.split("/").pop();
  let changes: Record<string, FieldValue>;
  let message: string;

  if (input.step === "complete") {
    changes = { stato: "Completo", ...("completato_il" in frontMatter && { completato_il: today }) };
    message = `Segna come completo ${fileName}`;
  } else if (input.step === "approve") {
    const checked = input.checked ?? [];
    if (!gate.checklist.every((item) => checked.includes(item)) || (gate.externalEvidence && !evidence)) {
      throw new DocumentError("incomplete");
    }
    const roles = ((member?.roles ?? []) as AsdpRole[]).map((r) => ROLE_LABELS[r]).join("/");
    changes = {
      stato: "Approvato",
      approvato_da: `${profile.full_name || profile.email}${roles ? ` (${roles})` : ""}`,
      approvato_il: today,
      versione_approvata: (frontMatter.versione as FieldValue) ?? null,
      ...(gate.name && { gate: gate.name }),
      evidenza_approvazione: evidence || `commit ${input.lastCommitId.slice(0, 8)}`,
    };
    message = [
      `Approva ${fileName}${gate.name ? ` (${gate.name})` : ""}`,
      ...(gate.checklist.length > 0 ? ["", ...gate.checklist.map((item) => `- [x] ${item}`)] : []),
      ...(evidence ? ["", `Evidenza: ${evidence}`] : []),
    ].join("\n");
  } else {
    if (!reason) throw new DocumentError("incomplete");
    changes = input.step === "revoke" ? clearedApproval(frontMatter) : { stato: "In corso" };
    message = `${input.step === "revoke" ? "Revoca l'approvazione di" : "Richiede modifiche a"} ${fileName}\n\n${reason}`;
  }

  return saveDocument(supabase, {
    projectId: input.projectId,
    path: input.path,
    content: withFrontMatter(previous, frontMatterSource, changes),
    lastCommitId: input.lastCommitId,
    message,
    via: input.via,
    userId: input.userId,
    kind: input.step,
  });
}

// Risponde a una domanda D[N] spuntando una sola opzione (come in Modifica testo) e salva con
// saveDocument: stessi controlli di permesso ("edit") e di conflitto. La risposta va poi applicata
// rilanciando la skill, come prima.
export async function answerQuestion(
  supabase: SupabaseClient,
  input: {
    projectId: string;
    path: string;
    lastCommitId: string;
    questionId: string;
    option: number;
    other?: string;
    via: "app" | "mcp";
    userId: string;
  },
) {
  const { data: indexed } = await supabase
    .from("documents")
    .select("path")
    .eq("project_id", input.projectId)
    .eq("path", input.path)
    .maybeSingle();
  const { data: project } = await loadProject(supabase, input.projectId);
  if (!indexed || !project?.repo || !input.path.endsWith(".md")) throw new DocumentError("not_found");

  let previous: string;
  try {
    previous = (await readFile(project.repo, input.lastCommitId, input.path)).content;
  } catch (error) {
    if (error instanceof GitLabError && error.status === 404) throw new DocumentError("conflict");
    throw error;
  }
  const content = withAnswer(previous, input.questionId, input.option, input.other);
  if (content === null) throw new DocumentError("incomplete");
  const question = questionsOf(splitFrontMatter(content).body).find((q) => q.id === input.questionId);
  const chosen = optionsOf(content, input.questionId)[input.option];

  return saveDocument(supabase, {
    projectId: input.projectId,
    path: input.path,
    content,
    lastCommitId: input.lastCommitId,
    message: `Risponde a ${input.questionId}${question ? ` · ${question.title}` : ""}\n\n${chosen}`,
    via: input.via,
    userId: input.userId,
    kind: "answer",
  });
}

// Crea un documento nuovo con un commit a nome dell'utente. Il tipo si ricava come nell'indice
// (nome file, template_origine, cartella); serve "edit" su quel tipo. Un documento d'intervento
// va nell'intervento indicato (o nel solo aperto): fuori da I01 il percorso passa nella sua
// cartella <docs_root>interventi/<codice>/, quindi il percorso salvato è quello restituito.
export async function createDocument(
  supabase: SupabaseClient,
  input: {
    projectId: string;
    path: string;
    content: string;
    message?: string;
    intervention?: string;
    via: "app" | "mcp";
    userId: string;
  },
) {
  const [{ data: project }, { data: profile }, { data: types }] = await Promise.all([
    loadProject(supabase, input.projectId),
    supabase.from("profiles").select("full_name, email").eq("id", input.userId).single(),
    supabase.from("document_types").select("code, folder, scope"),
  ]);
  if (!project?.repo || !profile) throw new DocumentError("not_found");

  const docsRoot = project.docs_root.replace(/\/?$/, "/");
  if (!input.path.startsWith(docsRoot) || !/\.(md|csv)$/.test(input.path) || input.path.includes("..")) {
    throw new DocumentError("invalid_path");
  }

  const { frontMatter, frontMatterError, body } = input.path.endsWith(".md")
    ? splitFrontMatter(input.content)
    : { frontMatter: {}, frontMatterError: null, body: "" };
  if (frontMatterError) throw new DocumentError("invalid_front_matter");
  const documentType = detectType(input.path, docsRoot, frontMatter, types ?? []);
  if (!documentType) throw new DocumentError("unknown_type");

  const level = await documentLevel(supabase, input.projectId, documentType);
  if (level !== "edit" && level !== "approve") throw new DocumentError("forbidden");
  // Un documento nasce sempre non approvato: l'approvazione passa da changeApproval.
  if (changesApproval({}, frontMatter)) throw new DocumentError("approval_fields");

  const scope = (types ?? []).find((t) => t.code === documentType)?.scope as DocumentScope | undefined;
  const intervention =
    scope === "intervento" ? await resolveIntervention(supabase, input.projectId, docsRoot, input.path, input.intervention) : null;
  const path = intervention ? pathForIntervention(input.path, docsRoot, intervention) : input.path;

  const { data: indexed } = await supabase
    .from("documents")
    .select("path")
    .eq("project_id", input.projectId)
    .eq("path", path)
    .maybeSingle();
  if (indexed) throw new DocumentError("exists");

  const fileName = path.split("/").pop();
  const message = input.message?.trim() || `Crea ${fileName}`;
  let commitId: string;
  try {
    commitId = await createFile(
      project.repo,
      project.gitlab_branch,
      { path, content: input.content },
      {
        message: `${message}\n\nVia: ${input.via}`,
        authorName: profile.full_name || profile.email,
        authorEmail: profile.email,
      },
    );
  } catch (error) {
    if (error instanceof GitLabError && error.isExisting) throw new DocumentError("exists");
    throw error;
  }

  // Indice aggiornato subito (in locale il webhook non arriva); se fallisce lo ripara il webhook.
  const { error } = await supabase.from("documents").insert({
    project_id: input.projectId,
    path,
    document_type: documentType,
    intervention,
    front_matter: frontMatter,
    questions: questionsOf(body),
    last_commit_id: commitId,
    indexed_at: new Date().toISOString(),
  });
  if (error) console.error("Indice non aggiornato dopo la creazione", error);
  await recordEvent(supabase, {
    project_id: input.projectId,
    path,
    document_type: documentType,
    commit_id: commitId,
    author_name: profile.full_name || profile.email,
    via: input.via,
    message,
    action: "create",
  });

  return { documentType, lastCommitId: commitId, path, intervention };
}

// Intervento di un documento d'intervento nuovo: quello indicato, quello scritto nel percorso o,
// se ce n'è uno solo, l'unico aperto. Con più interventi aperti va indicato (intervention_required).
async function resolveIntervention(
  supabase: SupabaseClient,
  projectId: string,
  docsRoot: string,
  path: string,
  requested: string | undefined,
) {
  const { data } = await supabase.from("interventions").select("code, status").eq("project_id", projectId);
  const interventions = data ?? [];
  // Progetto senza interventi (non dovrebbe succedere: I01 nasce con il progetto): come prima.
  if (interventions.length === 0) return FIRST_INTERVENTION;
  const inPath = interventionInPath(path, docsRoot);
  const open = interventions.filter((i) => i.status === "aperto");
  const code = requested?.trim().toUpperCase() || inPath || (open.length === 1 ? open[0].code : null);
  if (!code || !validInterventionCode(code) || !interventions.some((i) => i.code === code)) {
    throw new DocumentError("intervention_required");
  }
  if (inPath && inPath !== code) throw new DocumentError("invalid_path");
  // In un intervento chiuso non nascono documenti: va riaperto (Percorso, «Riapri intervento»).
  if (interventions.find((i) => i.code === code)?.status !== "aperto") throw new DocumentError("intervention_closed");
  return code as string;
}

// «Nessuna modifica per questo intervento»: chiude il passo «da rivedere» di un documento di
// prodotto (T2.4…) in un intervento dopo I01 senza una nuova versione. Serve "approve" sul tipo
// (lo verifica anche la RLS); resta un evento nell'attività del progetto, con chi e quando.
export async function confirmProductDocument(
  supabase: SupabaseClient,
  input: { projectId: string; path: string; intervention: string; via: "app" | "mcp"; userId: string },
) {
  const [{ data: indexed }, { data: intervention }, { data: profile }] = await Promise.all([
    supabase
      .from("documents")
      .select("document_type, front_matter, document_types(scope)")
      .eq("project_id", input.projectId)
      .eq("path", input.path)
      .maybeSingle(),
    supabase
      .from("interventions")
      .select("code, status")
      .eq("project_id", input.projectId)
      .eq("code", input.intervention)
      .maybeSingle(),
    supabase.from("profiles").select("full_name, email").eq("id", input.userId).single(),
  ]);
  if (!indexed || !intervention || !profile) throw new DocumentError("not_found");
  const scope = (indexed.document_types as unknown as { scope: string } | null)?.scope;
  const state = String((indexed.front_matter as Record<string, unknown>).stato ?? "");
  if (scope !== "prodotto" || intervention.code === FIRST_INTERVENTION || intervention.status !== "aperto") {
    throw new DocumentError("not_supported");
  }
  if (!isDone({ state })) throw new DocumentError("invalid_state");
  if ((await documentLevel(supabase, input.projectId, indexed.document_type)) !== "approve") {
    throw new DocumentError("forbidden");
  }

  const { error } = await supabase.from("document_events").upsert(
    {
      project_id: input.projectId,
      path: input.path,
      document_type: indexed.document_type,
      commit_id: `confirm:${intervention.code}`,
      author_name: profile.full_name || profile.email,
      via: input.via,
      title: `Nessuna modifica a ${input.path.split("/").pop()} per ${intervention.code}`,
      kind: "confirm",
      intervention: intervention.code,
    },
    { onConflict: "commit_id,path", ignoreDuplicates: true },
  );
  if (error) throw new Error("Conferma non registrata.");
}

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

// Elimina un intervento (non I01) con i suoi documenti: admin o PM del progetto, controllato prima
// di toccare GitLab. Un commit a nome dell'utente cancella <docs_root>interventi/<codice>/ (resta
// nello storico), poi delete_intervention toglie riga, indice e attività. Se la funzione fallisce
// dopo il commit si può riprovare: con la cartella vuota resta solo la parte nel database.
export async function deleteIntervention(
  supabase: SupabaseClient,
  input: { projectId: string; interventionId: string; userId: string },
) {
  const [{ data: intervention }, { data: project }, { data: profile }, { data: isAdmin }, { data: isPm }] = await Promise.all([
    supabase.from("interventions").select("id, code, name").eq("id", input.interventionId).eq("project_id", input.projectId).maybeSingle(),
    loadProject(supabase, input.projectId),
    supabase.from("profiles").select("full_name, email").eq("id", input.userId).single(),
    supabase.rpc("is_admin"),
    supabase.rpc("has_project_role", { p_project_id: input.projectId, p_roles: ["pm"] }),
  ]);
  if (!intervention || !project || !profile) throw new DocumentError("not_found");
  if (!isAdmin && !isPm) throw new DocumentError("forbidden");
  if (intervention.code === FIRST_INTERVENTION) throw new DocumentError("not_supported");

  const folder = `${project.docs_root.replace(/\/?$/, "/")}${INTERVENTIONS_FOLDER}${intervention.code}/`;
  const files = project.repo ? await listFiles(project.repo, project.gitlab_branch, folder) : [];
  if (files.length > 0) {
    await commitActions(
      project.repo!,
      project.gitlab_branch,
      {
        message: `Elimina intervento ${intervention.code} · ${intervention.name} (${files.length} file)\n\nVia: app`,
        authorName: profile.full_name || profile.email,
        authorEmail: profile.email,
      },
      files.map((path) => ({ action: "delete", file_path: path })),
    );
  }

  const { error } = await supabase.rpc("delete_intervention", { p_intervention_id: intervention.id });
  if (error?.code === "42501") throw new DocumentError("forbidden");
  if (error) throw error;
  return { code: intervention.code, files: files.length };
}

// Progetto del documento, solo se la RLS rende visibile la riga d'indice all'utente.
async function visibleProject(supabase: SupabaseClient, projectId: string, path: string) {
  const { data: indexed } = await supabase
    .from("documents")
    .select("path")
    .eq("project_id", projectId)
    .eq("path", path)
    .maybeSingle();
  if (!indexed) return null;
  const { data: project } = await loadProject(supabase, projectId);
  return project?.repo ? { ...project, repo: project.repo } : null;
}

// Registra un salvataggio nell'attività del progetto: titolo = prima riga del messaggio, dettaglio
// = il resto (es. il motivo di "Richiede modifiche"); kind solo per le azioni che sono notifiche;
// action e previous_path dicono cosa è successo al file (vista Attività dei file di supporto).
// Un errore non annulla il salvataggio.
export type EventAction = "create" | "edit" | "move" | "delete";
export async function recordEvent(
  supabase: SupabaseClient,
  event: {
    project_id: string;
    path: string;
    document_type: string | null;
    commit_id: string;
    author_name: string;
    via: "app" | "mcp" | "git";
    message: string;
    kind?: NotificationKind;
    action?: EventAction;
    previous_path?: string;
  },
) {
  const { message, ...row } = event;
  const [title, ...rest] = message.trim().split("\n");
  const { error } = await supabase
    .from("document_events")
    .upsert(
      { ...row, title, detail: rest.join("\n").trim() || null },
      { onConflict: "commit_id,path", ignoreDuplicates: true },
    );
  if (error) console.error("Attività non registrata", error);
}

// Ultimi salvataggi dei documenti del progetto visibili all'utente (RLS), dal più recente.
export async function listActivity(supabase: SupabaseClient, projectId: string, limit = 50) {
  const { data } = await supabase
    .from("document_events")
    .select("path, document_type, author_name, via, kind, title, detail, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}

// Passi del flusso di approvazione (Completo, Approvato, Richiede modifiche, Revoca) di un documento,
// dal più recente: il primo dice se ci sono modifiche richieste, tutti le etichette della Cronologia.
export async function listReviews(supabase: SupabaseClient, projectId: string, path: string) {
  return readAll<ReviewEvent>((from, to) =>
    supabase
      .from("document_events")
      .select("path, kind, commit_id, author_name, detail, created_at")
      .eq("project_id", projectId)
      .in("kind", [...REVIEW_KINDS])
      .eq("path", path)
      .order("created_at", { ascending: false })
      .order("commit_id")
      .range(from, to),
  );
}

// Documenti il cui ultimo passo del flusso è «Richiede modifiche» (vista document_last_reviews, una
// riga per documento): di un progetto, o di tutti quelli visibili all'utente.
export async function listChangeRequests(supabase: SupabaseClient, projectId?: string) {
  return readAll<ReviewEvent & { project_id: string }>((from, to) => {
    let query = supabase
      .from("document_last_reviews")
      .select("project_id, path, kind, commit_id, author_name, detail, created_at")
      .eq("kind", "request_changes");
    if (projectId) query = query.eq("project_id", projectId);
    return query.order("project_id").order("path").range(from, to);
  });
}

// Storico del documento: un commit per versione, con il canale da cui arriva (trailer "Via:").
export async function listVersions(supabase: SupabaseClient, projectId: string, path: string) {
  const project = await visibleProject(supabase, projectId, path);
  if (!project) return null;
  const commits = await listFileCommits(project.repo, project.gitlab_branch, path);
  return commits.map((c) => ({
    ...c,
    title: c.message.split("\n")[0],
    via: (/^Via: (app|mcp)$/m.exec(c.message)?.[1] ?? "git") as "app" | "mcp" | "git",
  }));
}

// Contenuto di una versione e diff rispetto alla versione precedente (se c'è).
export async function readVersion(
  supabase: SupabaseClient,
  projectId: string,
  path: string,
  commitId: string,
  previousId: string | null,
) {
  const project = await visibleProject(supabase, projectId, path);
  if (!project) return null;
  const repo = project.repo;
  // Markdown: la versione di confronto intera, per il diff a blocchi; altri file: il diff di GitLab.
  const markdown = path.endsWith(".md");
  const [file, previous, diff] = await Promise.all([
    readFile(repo, commitId, path),
    previousId && markdown ? readFile(repo, previousId, path).catch(() => null) : Promise.resolve(null),
    previousId && !markdown ? compareFile(repo, previousId, commitId, path) : Promise.resolve(null),
  ]);
  return {
    diff,
    previous: previous ? splitFrontMatter(previous.content) : null,
    ...(markdown
      ? splitFrontMatter(file.content)
      : { frontMatter: {}, frontMatterSource: null, frontMatterError: null, body: null }),
  };
}

// Ripristina il testo di una versione precedente: il frontespizio resta quello attuale (stato,
// date e approvazione seguono le regole di saveDocument), il testo torna quello di allora. È un
// salvataggio come gli altri: versione nuova, stessi permessi e conflitti.
export async function restoreVersion(
  supabase: SupabaseClient,
  input: { projectId: string; path: string; commitId: string; lastCommitId: string; title: string; via: "app" | "mcp"; userId: string },
) {
  const [current, old] = await Promise.all([
    readDocument(supabase, input.projectId, input.path),
    readVersion(supabase, input.projectId, input.path, input.commitId, null),
  ]);
  if (!current || !old || current.body === null || old.body === null) throw new DocumentError("not_found");
  if (!current.content.endsWith(current.body)) throw new DocumentError("invalid_front_matter");
  return saveDocument(supabase, {
    projectId: input.projectId,
    path: input.path,
    content: current.content.slice(0, current.content.length - current.body.length) + old.body,
    lastCommitId: input.lastCommitId,
    message: `Ripristina il testo di «${input.title}»`,
    via: input.via,
    userId: input.userId,
  });
}

// Webhook della repo documenti verso l'URL di produzione dell'app su Vercel. In locale
// (nessun URL pubblico) non fa nulla. Se non riesce torna un avviso: il progetto funziona
// lo stesso, ma dopo i push diretti su GitLab serve "Reindicizza".
export async function ensureProjectWebhook(supabase: SupabaseClient, projectId: string) {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const secret = process.env.GITLAB_WEBHOOK_SECRET;
  if (!host || !secret) return null;

  const { data: project } = await loadProject(supabase, projectId);
  if (!project?.repo) return null;
  try {
    await ensurePushWebhook(project.repo, `https://${host}/api/gitlab/webhook`, secret);
    return null;
  } catch (error) {
    console.error("Webhook GitLab non configurato", error);
    return "Webhook GitLab non configurato: il service account deve essere Maintainer della repo documenti. Fino ad allora usa Reindicizza dopo i push diretti.";
  }
}

// note = l'app non vede la repo, niente da correggere; warning = la repo c'è ma il branch no.
export type RepositoryCheck = { level: "note" | "warning"; text: string };

export const repositoryNotVisible = (gitlabPath: string) =>
  `L'app non ha accesso a ${gitlabPath} su GitLab e non può controllarla. È normale per le repo fuori dal gruppo dell'app: il collegamento vale lo stesso. Apri il link per verificare che sia la repo giusta.`;

// Controllo di una repo di codice collegata. Non blocca, perché le skill leggono il codice da un
// clone locale e il token dell'app può non avere accesso a tutte le repo.
export async function checkRepository(gitlabPath: string, branch: string): Promise<RepositoryCheck | null> {
  try {
    const remote = await getProject(gitlabPath);
    if (remote) {
      if (await branchExists(String(remote.id), branch)) return null;
      const actual = remote.default_branch ? `il predefinito è «${remote.default_branch}»` : "la repo è vuota";
      return {
        level: "warning",
        text: `La repo ${gitlabPath} non ha il branch «${branch}» (${actual}): scollegala e ricollegala con il branch giusto.`,
      };
    }
  } catch (error) {
    console.error("Verifica repo GitLab non riuscita", error);
  }
  return { level: "note", text: repositoryNotVisible(gitlabPath) };
}
