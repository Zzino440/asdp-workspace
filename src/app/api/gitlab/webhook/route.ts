import { timingSafeEqual } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { type EventAction, indexPaths, indexProject, recordEvent } from "@/lib/documents";
import { renamedFiles } from "@/lib/gitlab";
import type { Rename } from "@/lib/renames";
import { createAdminClient } from "@/lib/supabase/admin";

type PushCommit = {
  id: string;
  message: string;
  author?: { name?: string };
  added?: string[];
  modified?: string[];
  removed?: string[];
};
type PushEvent = {
  object_kind?: string;
  ref?: string;
  before?: string;
  after?: string;
  project?: { id?: number; path_with_namespace?: string };
  commits?: PushCommit[];
  total_commits_count?: number;
};

// Il lavoro dopo la risposta (after) può durare fino a qui: un reindex completo legge tutti i file.
export const maxDuration = 60;

function validToken(received: string | null) {
  const expected = process.env.GITLAB_WEBHOOK_SECRET ?? "";
  if (!received || !expected || received.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(received), Buffer.from(expected));
}

// File toccati dal push, nell'ordine dei commit: un file rimosso e poi ricreato va riletto.
function changedPaths(commits: PushCommit[]) {
  const changed = new Set<string>();
  const removed = new Set<string>();
  for (const c of commits) {
    for (const p of [...(c.added ?? []), ...(c.modified ?? [])]) {
      changed.add(p);
      removed.delete(p);
    }
    for (const p of c.removed ?? []) {
      removed.add(p);
      changed.delete(p);
    }
  }
  return { changed: [...changed], removed: [...removed] };
}

// Webhook push di GitLab: aggiorna l'indice dei progetti che usano la repo e il branch del push e
// registra l'attività dei commit. Risponde subito e lavora dopo la risposta (after): GitLab
// aspetta al massimo 10 secondi e, con troppi errori, disattiva il webhook.
export async function POST(request: NextRequest) {
  if (!validToken(request.headers.get("x-gitlab-token"))) {
    return new Response("Unauthorized", { status: 401 });
  }

  let event: PushEvent;
  try {
    event = (await request.json()) as PushEvent;
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
  const repo = event.project?.path_with_namespace;
  const repoId = Number(event.project?.id);
  const branch = event.ref?.replace("refs/heads/", "");
  if (event.object_kind !== "push" || !repo || !Number.isInteger(repoId) || !branch) return Response.json({ accepted: false });

  after(() => handlePush(event, repo, repoId, branch));
  return Response.json({ accepted: true });
}

async function handlePush(event: PushEvent, repo: string, repoId: number, branch: string) {
  // Nessun utente: service role, solo dopo aver verificato il segreto del webhook.
  const supabase = createAdminClient();
  const { data: projects } = await supabase
    .from("projects")
    .select("id")
    // Per numero; il percorso vale per i progetti non ancora reindicizzati dopo la migrazione.
    .or(`gitlab_project_id.eq.${repoId},and(gitlab_project_id.is.null,gitlab_project_path.eq."${repo.replace(/"/g, "")}")`)
    .eq("gitlab_branch", branch);

  const commits = event.commits ?? [];
  // GitLab manda al massimo 20 commit per push: se ne mancano, o il push non ne ha (branch
  // ricreato, force push), si rilegge tutta la cartella.
  const complete = commits.length > 0 && (event.total_commits_count ?? commits.length) <= commits.length;
  const { changed, removed } = changedPaths(commits);
  // Rinomine: solo se il push ha sia file rimossi sia aggiunti; il confronto lo fa GitLab. Un
  // errore non ferma l'indice: i file si trattano come rimossi e aggiunti, come prima.
  let renames: Rename[] = [];
  const fresh = !event.before || /^0+$/.test(event.before);
  if (complete && removed.length > 0 && changed.length > 0 && !fresh && event.after) {
    renames = await renamedFiles(String(repoId), event.before!, event.after).catch((error) => {
      console.error("Rinomine non lette da GitLab", error);
      return [];
    });
  }

  const movedFrom = new Map(renames.map((r) => [r.to, r.from]));
  const movedAway = new Set(renames.map((r) => r.from));

  for (const project of projects ?? []) {
    // Tipo dei file rimossi, letto prima dell'indice: dopo non ci sono più.
    const { data: gone } = removed.length
      ? await supabase.from("documents").select("path, document_type").eq("project_id", project.id).in("path", removed)
      : { data: [] };
    // Un progetto che fallisce non ferma gli altri.
    try {
      if (complete) await indexPaths(supabase, project.id, changed, removed, renames);
      else await indexProject(supabase, project.id);
    } catch (error) {
      console.error("Indice non aggiornato dal webhook", project.id, error);
      continue;
    }
    if (commits.length === 0) continue;
    const { data: documents } = await supabase.from("documents").select("path, document_type").eq("project_id", project.id);
    const types = new Map([...(gone ?? []), ...(documents ?? [])].map((d) => [d.path, d.document_type as string | null]));
    for (const commit of commits) {
      // I commit dell'app e dell'MCP (trailer "Via:") li registra già il service layer, con il
      // tipo della notifica: qui solo se quella registrazione è mancata (il duplicato si ignora).
      const via = /^Via: (app|mcp)$/m.exec(commit.message)?.[1] as "app" | "mcp" | undefined;
      // Un file aggiunto che GitLab riconosce come rinomina è uno spostamento; la sua origine non
      // conta tra gli eliminati.
      const added = new Set(commit.added ?? []);
      const changes: { path: string; action: EventAction; previous_path?: string }[] = [
        ...[...added].map((path) =>
          movedFrom.has(path)
            ? { path, action: "move" as const, previous_path: movedFrom.get(path) }
            : { path, action: "create" as const },
        ),
        ...(commit.modified ?? []).filter((path) => !added.has(path)).map((path) => ({ path, action: "edit" as const })),
        ...(commit.removed ?? []).filter((path) => !movedAway.has(path)).map((path) => ({ path, action: "delete" as const })),
      ];
      for (const change of changes) {
        if (!types.has(change.path)) continue;
        await recordEvent(supabase, {
          project_id: project.id,
          ...change,
          document_type: types.get(change.path) ?? null,
          commit_id: commit.id,
          author_name: commit.author?.name || "GitLab",
          via: via ?? "git",
          message: commit.message.replace(/\n*^Via: (app|mcp)$/m, ""),
        });
      }
    }
  }
}
