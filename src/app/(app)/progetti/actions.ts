"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import {
  checkRepository,
  deleteIntervention as deleteInterventionWithFiles,
  DocumentError,
  ensureProjectWebhook,
  reindexProject,
} from "@/lib/documents";
import { nextInterventionCode } from "@/lib/interventions";
import { ASDP_ROLES } from "@/lib/labels";
import { graphClient } from "@/lib/microsoft";
import { createClient } from "@/lib/supabase/server";
import {
  createProjectChannel,
  gitlabCreationEnabled,
  provisionGitLab,
  suggestRepositories,
  relinkDocsRepository,
  syncCodeRepositories,
} from "@/lib/workspace";

// ok distingue il salvataggio riuscito dallo stato iniziale (serve ai dialog per chiudersi).
export type FormState = { error: string | null; ok?: boolean; warning?: string | null };

// Campo facoltativo del form: vuoto → null.
const optional = z.string().trim().optional().transform((v) => v || null);

const detailsSchema = {
  description: optional,
  start_date: optional,
  end_date: optional,
};

const projectSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(20),
  name: z.string().trim().min(1),
  client: z.string().trim().min(1),
  nature: z.enum(["greenfield", "evolutiva"]),
  ...detailsSchema,
  framework_version: z.string().trim().min(1),
  gitlab_project_path: z.string().trim().transform((v) => v || null),
  gitlab_branch: z.string().trim().min(1),
  docs_root: z.string().trim().min(1),
});

// repos: "crea" = gruppo GitLab nuovo con adsp, "collega" = repo documenti esistente.
// fe/be: repo di codice nuova (nel gruppo), esistente (fe_path/be_path) o nessuna.
// extra_repos: altre repo di codice (JSON), nuove nel gruppo con un nome o esistenti con il percorso.
// pm/tl: persone del team; teams_team: Team Microsoft in cui creare il canale.
const codeRepo = z.enum(["nessuna", "nuova", "esistente"]).default("nessuna");
const repoRole = z.enum(["be", "fe", "altro"]);
const extraRepo = z.discriminatedUnion("choice", [
  z.object({ choice: z.literal("nuova"), role: repoRole, name: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]*$/) }),
  z.object({ choice: z.literal("esistente"), role: repoRole, path: z.string().trim().min(1) }),
]);
const setupSchema = z
  .object({
    repos: z.enum(["crea", "collega"]),
    fe: codeRepo,
    be: codeRepo,
    fe_path: optional,
    be_path: optional,
    extra_repos: z
      .string()
      .default("[]")
      .transform((v, ctx) => {
        try {
          return JSON.parse(v) as unknown;
        } catch {
          ctx.addIssue({ code: "custom", message: "extra_repos non valido" });
          return z.NEVER;
        }
      })
      .pipe(z.array(extraRepo)),
    pm: optional.pipe(z.guid().nullable()),
    tl: optional.pipe(z.guid().nullable()),
    teams_team: optional,
  })
  // Nomi delle repo nuove unici nel gruppo: adsp è la repo documenti, fe/be le righe fisse.
  .refine((s) => {
    const names = [
      "adsp",
      ...(s.fe === "nuova" ? ["fe"] : []),
      ...(s.be === "nuova" ? ["be"] : []),
      ...s.extra_repos.flatMap((r) => (r.choice === "nuova" ? [r.name] : [])),
    ];
    return new Set(names).size === names.length;
  });

// Codice libero? Lo chiede il wizard al primo passo (lo crea solo l'admin, che vede tutti i
// progetti); il vincolo unico resta comunque nel database.
export async function projectCodeAvailable(code: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("projects").select("id").ilike("code", code.trim().replace(/[\\%_]/g, (c) => `\\${c}`)).limit(1);
  return !data?.length;
}

export async function createProject(_prev: FormState, formData: FormData): Promise<FormState> {
  const fields = Object.fromEntries(formData);
  const parsed = projectSchema.safeParse(fields);
  const setup = setupSchema.safeParse(fields);
  if (!parsed.success || !setup.success) {
    return { error: String(fields.code ?? "").trim().length < 3 ? "Il codice deve avere almeno 3 caratteri." : "Compila tutti i campi obbligatori." };
  }
  const create = setup.data.repos === "crea" && gitlabCreationEnabled();
  const { fe, be, fe_path, be_path, extra_repos, pm, tl, teams_team } = setup.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .insert({ ...parsed.data, ...(create && { gitlab_project_path: null }) })
    .select("id")
    .single();
  if (error?.code === "23505") return { error: "Esiste già un progetto con questo codice." };
  if (error?.code === "23514") return { error: "La fine prevista non può venire prima dell'inizio." };
  if (error?.code === "42501") return { error: "Solo un amministratore può creare progetti." };
  if (error) return { error: "Impossibile creare il progetto." };

  // I passi dopo la creazione non la bloccano: i problemi arrivano come avviso nella pagina del
  // progetto, dove la card "Area di lavoro" permette di rifare ciò che manca.
  const problems: string[] = [];
  if (create) {
    try {
      const fresh = [
        ...(fe === "nuova" ? [{ name: "fe", role: "fe" as const }] : []),
        ...(be === "nuova" ? [{ name: "be", role: "be" as const }] : []),
        ...extra_repos.flatMap((r) => (r.choice === "nuova" ? [{ name: r.name, role: r.role }] : [])),
      ];
      problems.push(...(await provisionGitLab(supabase, data.id, fresh)).warnings);
    } catch (e) {
      problems.push(e instanceof Error ? e.message : "Preparazione GitLab non riuscita.");
    }
  } else {
    const webhook = await ensureProjectWebhook(supabase, data.id);
    if (webhook) problems.push(webhook);
  }

  const existing = [
    { role: "fe" as const, choice: fe, gitlab_path: fe_path },
    { role: "be" as const, choice: be, gitlab_path: be_path },
    ...extra_repos.map((r) => ({ role: r.role, choice: r.choice, gitlab_path: r.choice === "esistente" ? r.path : null })),
  ].flatMap(({ role, choice, gitlab_path }) => (choice === "esistente" && gitlab_path ? [{ role, gitlab_path }] : []));
  for (const repo of existing) {
    const { error } = await supabase
      .from("project_repositories")
      .insert({ project_id: data.id, ...repo, branch: "main" });
    if (error && error.code !== "23505") problems.push(`Repo ${repo.gitlab_path} non collegata.`);
    else {
      const warning = await checkRepository(repo.gitlab_path, "main");
      if (warning) problems.push(warning);
    }
  }
  if (existing.length > 0) await syncCodeRepositories(supabase, data.id);

  // PM e TL sulla stessa persona: una riga con i due ruoli (accorpamento).
  const members = new Map<string, ("pm" | "tl")[]>();
  if (pm) members.set(pm, ["pm"]);
  if (tl) members.set(tl, [...(members.get(tl) ?? []), "tl"]);
  if (members.size > 0) {
    const { error } = await supabase
      .from("project_members")
      .upsert([...members].map(([user_id, roles]) => ({ project_id: data.id, user_id, roles })));
    if (error) problems.push("PM e TL non salvati: assegnali da Impostazioni › Team.");
  }

  if (teams_team) {
    try {
      const graph = await graphClient(supabase);
      if (!graph) throw new Error();
      await createProjectChannel(supabase, graph, data.id, teams_team);
    } catch (e) {
      console.error("Creazione del canale Teams non riuscita", e);
      problems.push(`Canale Teams non creato (${e instanceof Error && e.message ? e.message : "account Microsoft non collegato"}): riprova dalla scheda File.`);
    }
  }

  const problem = problems.join(" ");
  redirect(`/progetti/${data.id}${problem ? `?avviso=${encodeURIComponent(problem)}` : ""}`);
}

// Passo "Repo documenti" della card: crea (o riusa) gruppo, adsp e repo di codice scelte.
export async function runGitLabSetup(projectId: string, code: { name: string; role: "be" | "fe" }[]): Promise<FormState> {
  const supabase = await createClient();
  try {
    const { warnings } = await provisionGitLab(supabase, projectId, code);
    refresh();
    return { error: null, ok: true, warning: warnings.join(" ") || null };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Preparazione GitLab non riuscita." };
  }
}

const teamSchema = z.array(
  // z.guid(): z.uuid() rifiuta UUID validi per Postgres ma senza versione RFC (es. quelli del seed).
  z.object({ user_id: z.guid(), roles: z.array(z.enum(ASDP_ROLES)) }),
);

// Salva il team intero: chi ha almeno un ruolo viene inserito o aggiornato, chi non ne ha più
// viene rimosso. I permessi (admin o PM del progetto) li applica la RLS.
// Natura e fase sono degli interventi (setInterventionPhase, updateIntervention).
const projectUpdateSchema = z.object({
  name: z.string().trim().min(1),
  client: z.string().trim().min(1),
  status: z.enum(["aperto", "in_presidio", "in_attesa", "chiuso"]),
  framework_version: z.string().trim().min(1),
  gitlab_project_path: z.string().trim().optional(),
  ...detailsSchema,
});

// Dati del progetto (admin o PM del progetto, via RLS). Se cambia la repo documenti si verifica
// su GitLab, si ricrea il webhook e si reindicizza (relinkDocsRepository); branch e cartella
// restano fissi.
export async function updateProject(projectId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = projectUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Compila tutti i campi obbligatori." };
  const { gitlab_project_path: docsPath, ...fields } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.from("projects").update(fields).eq("id", projectId).select("id, gitlab_project_path").single();
  if (error?.code === "23514") return { error: "La fine prevista non può venire prima dell'inizio." };
  if (!data) return { error: "Non hai i permessi per modificare questo progetto." };

  let warning: string | null = null;
  if (docsPath && docsPath !== data.gitlab_project_path) {
    try {
      warning = (await relinkDocsRepository(supabase, projectId, docsPath)).warnings.join(" ") || null;
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Repo documenti non collegata." };
    }
  }
  refresh();
  return { error: null, ok: true, warning };
}

// Il trigger interventions_phase rifiuta con 42501 e un messaggio in italiano: ritorno a una fase
// precedente (solo admin), salto di fasi, intervento chiuso.
const PHASE_ERROR = "Cambio di fase non consentito.";
const INTERVENTION_FORBIDDEN = "Solo l'amministratore, il PM o il TL del progetto gestiscono gli interventi.";

// Fase di un intervento. Avanti di una fase (admin, PM o TL) o indietro (solo admin), non su un
// intervento chiuso: le regole le controlla il database.
export async function setInterventionPhase(interventionId: string, phase: number): Promise<FormState> {
  const parsed = z.number().int().min(0).max(4).safeParse(phase);
  if (!parsed.success) return { error: "Fase non valida." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("interventions")
    .update({ current_phase: parsed.data })
    .eq("id", interventionId)
    .select("id");
  if (error?.code === "42501") return { error: error.message || PHASE_ERROR };
  if (!data?.length) return { error: INTERVENTION_FORBIDDEN };
  refresh();
  return { error: null, ok: true };
}

const interventionSchema = z.object({
  name: z.string().trim().min(1),
  nature: z.enum(["greenfield", "evolutiva"]),
  start_date: optional,
  end_date: optional,
});

// Nuovo intervento (admin, PM o TL, via RLS): codice successivo all'ultimo, eliminati compresi; parte dalla Fase 0,
// o dalla 1 se per la sua natura tutti i documenti della Fase 0 sono facoltativi.
export async function createIntervention(
  projectId: string,
  _prev: FormState & { code?: string },
  formData: FormData,
): Promise<FormState & { code?: string }> {
  const parsed = interventionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Indica nome e natura dell'intervento." };
  const fields = parsed.data;

  const supabase = await createClient();
  const [{ data: existing }, { data: retired }, { data: setup }] = await Promise.all([
    supabase.from("interventions").select("code").eq("project_id", projectId),
    supabase.from("retired_intervention_codes").select("code").eq("project_id", projectId),
    supabase.from("document_types").select("optional_for").eq("phase", 0).not("skill_name", "is", null),
  ]);
  const skipsSetup = (setup ?? []).length > 0 && (setup ?? []).every((t) => ((t.optional_for ?? []) as string[]).includes(fields.nature));
  const code = nextInterventionCode([...(existing ?? []), ...(retired ?? [])].map((i) => i.code));
  const { error } = await supabase
    .from("interventions")
    .insert({ project_id: projectId, code, ...fields, current_phase: skipsSetup ? 1 : 0 });
  if (error?.code === "23505") return { error: "Un altro intervento è stato appena aperto: riprova." };
  if (error?.code === "23514") return { error: "La fine prevista non può venire prima dell'inizio." };
  if (error) return { error: INTERVENTION_FORBIDDEN };
  refresh();
  return { error: null, ok: true, code };
}

// Nome, natura e date di un intervento (admin, PM o TL, via RLS).
export async function updateIntervention(interventionId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = interventionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Indica nome e natura dell'intervento." };
  const fields = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.from("interventions").update(fields).eq("id", interventionId).select("id");
  if (error?.code === "23514") return { error: "La fine prevista non può venire prima dell'inizio." };
  if (error?.code === "42501") return { error: "L'intervento è chiuso: riaprilo prima di modificarlo." };
  if (!data?.length) return { error: INTERVENTION_FORBIDDEN };
  refresh();
  return { error: null, ok: true };
}

// Chiude o riapre un intervento (admin, PM o TL, via RLS). I passi aperti non lo bloccano.
export async function setInterventionStatus(interventionId: string, status: "aperto" | "chiuso"): Promise<FormState> {
  if (status !== "aperto" && status !== "chiuso") return { error: "Stato non valido." };
  const supabase = await createClient();
  const { data } = await supabase.from("interventions").update({ status }).eq("id", interventionId).select("id");
  if (!data?.length) return { error: INTERVENTION_FORBIDDEN };
  refresh();
  return { error: null, ok: true };
}

// Elimina un intervento (non I01) con i suoi documenti: admin o PM, regole nel service layer e nel DB.
export async function deleteIntervention(projectId: string, interventionId: string): Promise<FormState> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims) return { error: "Sessione scaduta: accedi di nuovo." };
  try {
    await deleteInterventionWithFiles(supabase, { projectId, interventionId, userId: claims.claims.sub });
  } catch (e) {
    if (e instanceof DocumentError && e.code === "forbidden")
      return { error: "Solo l'amministratore o il PM del progetto eliminano un intervento." };
    if (e instanceof DocumentError && e.code === "not_supported") return { error: "I01 non si elimina." };
    if (e instanceof DocumentError && e.code === "not_found") return { error: "Intervento non trovato." };
    console.error("Eliminazione dell'intervento non riuscita", e);
    return { error: "Eliminazione non riuscita (GitLab o database non raggiungibili): riprova." };
  }
  refresh();
  return { error: null, ok: true };
}

export async function saveTeam(
  projectId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = teamSchema.safeParse(JSON.parse(String(formData.get("team") ?? "[]")));
  if (!parsed.success) return { error: "Dati del team non validi." };

  const keep = parsed.data.filter((m) => m.roles.length > 0);
  const removed = parsed.data.filter((m) => m.roles.length === 0).map((m) => m.user_id);
  const supabase = await createClient();

  if (keep.length > 0) {
    const { data, error } = await supabase
      .from("project_members")
      .upsert(keep.map((m) => ({ project_id: projectId, ...m })))
      .select("user_id");
    if (error || data.length !== keep.length) {
      return { error: "Non hai i permessi per modificare questo team." };
    }
  }
  if (removed.length > 0) {
    const { data, error } = await supabase
      .from("project_members")
      .delete()
      .eq("project_id", projectId)
      .in("user_id", removed)
      .select("user_id");
    if (error || data.length !== removed.length) {
      return { error: "Non hai i permessi per modificare questo team." };
    }
  }

  refresh();
  return { error: null, ok: true };
}

export type ReindexResult = { error: string | null; count?: number; invalid?: string[]; warning?: string | null };

// Ricostruisce l'indice dei documenti e ricrea il webhook GitLab se manca. Solo admin e PM
// (reindexProject lo verifica, poi scrive l'indice il server).
export async function reindexDocuments(projectId: string): Promise<ReindexResult> {
  const supabase = await createClient();
  try {
    const { count, invalid } = await reindexProject(supabase, projectId);
    await syncCodeRepositories(supabase, projectId);
    const warning = await ensureProjectWebhook(supabase, projectId);
    refresh();
    return { error: null, count, invalid, warning };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Indicizzazione non riuscita." };
  }
}

const repositorySchema = z.object({
  gitlab_path: z.string().trim().min(1),
  role: z.enum(["be", "fe", "altro"]),
  branch: z.string().trim().min(1),
});

// Repo di codice collegate al progetto (admin o PM, via RLS).
export async function addRepository(
  projectId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = repositorySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Indica percorso GitLab, ruolo e branch." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("project_repositories")
    .insert({ project_id: projectId, ...parsed.data });
  if (error?.code === "23505") return { error: "Repo già collegata." };
  if (error) return { error: "Non hai i permessi per modificare le repo del progetto." };
  const warning = await checkRepository(parsed.data.gitlab_path, parsed.data.branch);
  if (!warning) await syncCodeRepositories(supabase, projectId);
  refresh();
  return { error: null, ok: true, warning };
}

export async function removeRepository(id: string): Promise<FormState> {
  const supabase = await createClient();
  const { data } = await supabase.from("project_repositories").delete().eq("id", id).select("id");
  if (!data?.length) return { error: "Non hai i permessi per modificare le repo del progetto." };
  refresh();
  return { error: null };
}

// Suggerimenti di repo GitLab mentre si scrive il percorso.
export async function searchRepositories(text: string) {
  return suggestRepositories(await createClient(), text);
}
