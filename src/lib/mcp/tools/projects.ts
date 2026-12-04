import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { documentLevel, listActivity } from "@/lib/documents";
import { GUIDA, guidaHref } from "@/lib/guida";
import { defaultIntervention, type Intervention } from "@/lib/interventions";
import { microsoftEnabled } from "@/lib/microsoft";
import { derivePath } from "@/lib/percorso";
import { buildPlanModel, planSummary, schedulePlans, stepId } from "@/lib/critical-path";
import { sprintDaysLeft, TRACKER_LABELS } from "@/lib/tracker";
import { criticalPathEnabled, loadPlanInput } from "@/lib/project-steps";
import { createProjectWithSetup, loadSetupState, missingSteps, TEAMS_FOLDERS } from "@/lib/workspace";
import {
  type ClientFor,
  docInfo,
  failure,
  interventionArg,
  interventionInfo,
  NOT_FOUND,
  projectId,
  projectInterventions,
  READ,
  text,
  WRITE,
} from "../shared";

// Progetti, Guida e attività: elenco, dettaglio con il percorso, creazione.
export function registerProjectTools(server: McpServer, clientFor: ClientFor) {
  server.registerTool(
    "list_projects",
    {
      title: "Elenco progetti",
      description:
        "Progetti ASDP a cui l'utente ha accesso, con codice, cliente, stato, descrizione, date di inizio e fine e " +
        "interventions: i cicli ASDP del progetto (I01 sviluppo iniziale o prima evolutiva, poi I02, I03…) con " +
        "natura, fase corrente e stato (aperto/chiuso).",
      inputSchema: z.object({}),
      annotations: READ,
    },
    async (_args, ctx) => {
      const { data, error } = await clientFor(ctx)
        .supabase.from("projects")
        .select(
          "code, name, client, status, description, start_date, end_date, interventions(code, name, nature, current_phase, status, start_date, end_date)",
        )
        .order("code");
      if (error) return failure("Impossibile leggere i progetti.");
      return text(
        (data ?? []).map((p) => ({
          ...p,
          interventions: [...((p.interventions ?? []) as { code: string }[])].sort((a, b) => a.code.localeCompare(b.code)),
        })),
      );
    },
  );

  // Contenuto statico, uguale per tutti: non serve il client dell'utente.
  server.registerTool(
    "read_guide",
    {
      title: "Leggi la Guida",
      description:
        "Guida al framework ASDP mostrata nell'app (/guida): fasi, documenti, ruoli e approvazioni, gate, stati, " +
        "domande D[N], glossario, uso dell'app e di Claude. Senza slug restituisce l'indice delle pagine " +
        '(slug "" è la pagina iniziale); con slug il testo Markdown della pagina e, per i documenti, chi scrive, ' +
        "chi approva, input e skill.",
      inputSchema: z.object({
        slug: z.string().optional().describe('Pagina, es. "gate" o "t1-4"; omesso = indice'),
      }),
      annotations: READ,
    },
    async ({ slug }) => {
      if (slug === undefined)
        return text(
          GUIDA.map((p) => ({ slug: p.slug, sezione: p.sezione, titolo: p.titolo, sottotitolo: p.sottotitolo })),
        );
      const page = GUIDA.find((p) => p.slug === slug);
      if (!page) return failure("Pagina della Guida non trovata. Chiama read_guide senza slug per l'indice.");
      const body = readFileSync(path.join(process.cwd(), "src/content/guida", `${page.file}.md`), "utf-8");
      return text({
        url: guidaHref(page.slug),
        titolo: page.titolo,
        sottotitolo: page.sottotitolo,
        documento: page.documento,
        testo: body,
      });
    },
  );

  server.registerTool(
    "get_project",
    {
      title: "Dettaglio progetto",
      description:
        "Dati del progetto (con descrizione e date), team con ruoli, repo dei documenti e repo di codice collegate, " +
        "ruoli dell'utente e interventions (tutti gli interventi, con next_step per quelli aperti). intervention è " +
        "l'intervento descritto nel resto della risposta (quello indicato, di default l'aperto più recente), con la " +
        "sua natura e fase: next_step (il prossimo passo consigliato del percorso, come nella mappa dell'app, con la skill da " +
        "usare; action create, complete o review = documento di prodotto da rivedere per l'intervento; leads_to = tipo del " +
        "passo della fase attuale che aspetta questo documento, quando next_step è un suo prerequisito), parallel_steps " +
        "(passi di fasi successive che si possono anticipare, senza cambiare la fase dell'intervento) e behind " +
        "(passi aperti delle fasi precedenti, restano da fare); ogni passo ha requires_missing (tipi da preparare prima) e " +
        "critical (true = è sulla catena critica: un suo ritardo sposta la fine dell'intervento). plan è il percorso critico " +
        "dell'intervento, come nella scheda «Percorso critico» dell'app: expected_end (fine calcolata), planned_end (fine " +
        "prevista dell'intervento), delay_days (giorni lavorativi oltre la fine prevista; negativo = margine; null senza " +
        "data), documents_ready e documents_due (quando sono pronti i documenti e il traguardo «Documenti pronti entro»), " +
        "critical_steps (passi senza margine ancora da chiudere; code null = lo sviluppo di una Feature) e " +
        "default_durations (passi che nessuno ha ancora stimato). Ogni intervento aperto in interventions ha il suo plan. " +
        "Se l'amministratore ha spento il Percorso critico, plan è null e i passi non hanno critical. " +
        "development è lo stato dello sviluppo dell'intervento letto dallo strumento di PM del progetto (iceScrum), con il " +
        "token che l'utente ha collegato nell'app: source, url, sprint (sprint in corso: name, start, end, stories_done, " +
        "stories_total, workdays_left; null se nessuno è in corso) e features (per Feature: stories_todo, stories_doing, " +
        "stories_done, started_on, done_on, planned_start e planned_end dagli sprint, url). È null se il progetto non ha uno " +
        "strumento, se l'utente non ha collegato il token o se lo strumento non risponde: development_note dice quale. " +
        "Dopo l'approvazione del backlog (gate G1) le Feature dell'intervento sono tutte quelle del CSV del backlog, anche senza documenti. " +
        "Per ogni tipo di documento del framework: fase, " +
        "cartella, skill, scope (prodotto = un file per progetto, rivisto a ogni intervento; intervento = uno per " +
        "intervento), per_feature (un documento per Feature), requires (tipi che devono essere pronti prima), optional (facoltativo per la natura dell'intervento: " +
        "in un'evolutiva kickoff, architettura e rischi; sempre il progetto di dettaglio T2.7, che si crea per le righe della mappa della T2.2; finché manca non è mai next_step né behind né requires_missing), " +
        "skipped (by, at: il PM ha segnato il tipo «Non serve in questo intervento», che allora vale come optional), livello dell'utente (none/view/edit/approve) e " +
        "documenti dell'intervento (e di prodotto) con stato, versione, owner, scadenza, domande D[N] (status, answer: vedi " +
        "le istruzioni del server) e changes_requested (motivo di chi ha chiesto modifiche). setup.missing elenca i passi di preparazione mancanti " +
        "(docs_repository, code_repositories, teams_folder, team, kickoff); setup.teams_folders, se presente, elenca le " +
        "cartelle Teams collegate con le sottocartelle base, da usare con i tool *_project_file.",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        intervention: interventionArg.describe("Codice dell'intervento, es. I02 (di default l'aperto più recente)"),
      }),
      annotations: READ,
    },
    async ({ project, intervention: requested }, ctx) => {
      const { supabase, userId } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      const interventions = await projectInterventions(supabase, id);
      if (requested && !interventions.some((i) => i.code === requested))
        return failure(`Intervento ${requested} non trovato: usa list_projects per vedere gli interventi del progetto.`);
      const selected = requested ? interventions.find((i) => i.code === requested)! : defaultIntervention(interventions);
      const [{ data: info }, { data: members }, { data: repositories }, { data: types }, planInput, setup, { data: folders }, criticalPath] = await Promise.all([
        supabase
          .from("projects")
          .select(
            "code, name, client, status, description, start_date, end_date, framework_version, gitlab_project_path, gitlab_branch, docs_root",
          )
          .eq("id", id)
          .single(),
        supabase.from("project_members").select("user_id, roles, profiles(full_name, email)").eq("project_id", id),
        supabase.from("project_repositories").select("gitlab_path, role, branch").eq("project_id", id),
        supabase
          .from("document_types")
          .select("code, name, phase, folder, skill_name, per_feature, scope, requires")
          .order("sort_order"),
        loadPlanInput(supabase, id),
        loadSetupState(supabase, id),
        supabase.from("project_file_locations").select("label, web_url").eq("project_id", id).order("created_at"),
        criticalPathEnabled(supabase),
      ]);
      const pathInput = planInput.path;
      const { tracker } = planInput;
      const tool = tracker.status === "none" ? null : TRACKER_LABELS[tracker.status === "ok" ? tracker.data.kind : tracker.kind];
      // Stato dello sviluppo dell'intervento descritto, come nell'intestazione e nel Percorso dell'app.
      const development =
        tracker.status === "ok"
          ? {
              source: tool,
              url: tracker.data.url,
              sprint: tracker.data.sprint && {
                name: tracker.data.sprint.name,
                start: tracker.data.sprint.start,
                end: tracker.data.sprint.end,
                stories_done: tracker.data.sprint.done,
                stories_total: tracker.data.sprint.total,
                workdays_left: sprintDaysLeft(tracker.data.sprint, planInput.today),
              },
              features: tracker.data.features
                .filter((f) => f.intervention === selected?.code)
                .map((f) => ({
                  feature: f.feature,
                  stories_todo: f.todo,
                  stories_doing: f.doing,
                  stories_done: f.done,
                  started_on: f.started_on,
                  done_on: f.done_on,
                  planned_start: f.planned_start,
                  planned_end: f.planned_end,
                  url: f.url,
                })),
            }
          : null;
      const developmentNote =
        tracker.status === "not_connected"
          ? `L'utente non ha collegato ${tool}: lo fa nell'app, dall'intestazione del progetto («Collega ${tool}»).`
          : tracker.status === "error"
            ? `${tool} non risponde o non dà all'utente accesso al progetto.`
            : undefined;
      const steps = derivePath(pathInput, { intervention: selected?.code });
      // Percorso critico: lo stesso calcolo della scheda dell'app, per ogni intervento.
      const model = buildPlanModel(planInput);
      // Spento da Amministrazione → Impostazioni: niente plan né critical.
      const plans = criticalPath ? schedulePlans(model) : [];
      const planOf = (code: string | undefined) => {
        const plan = plans.find((p) => p.intervention.code === code);
        return plan ? planSummary(model, plan) : null;
      };
      const critical = new Set(plans.find((p) => p.intervention.code === selected?.code)?.critical ?? []);
      const levels = await Promise.all((types ?? []).map((t) => documentLevel(supabase, id, t.code)));
      const team = (members ?? []).map((m) => {
        const profile = m.profiles as unknown as { full_name: string; email: string } | null;
        return { name: profile?.full_name || profile?.email, email: profile?.email, roles: m.roles };
      });
      // File collegati a un documento (es. il CSV del backlog) elencati sotto il loro tipo: le skill li leggono.
      const documents = [...steps.mapTypes.flatMap((t) => t.docs), ...steps.otherFiles, ...steps.supportFiles].flatMap(
        (d) => [d, ...d.attachments],
      );
      const { next, goal, behind, parallel } = steps;
      const step = (s: NonNullable<typeof next>) => ({
        type: s.code,
        name: s.name,
        phase: s.phase,
        skill: s.skill,
        feature: s.feature,
        action: s.action,
        document: s.doc ? docInfo(s.doc) : null,
        requires_missing: s.missing.map((m) => m.code),
      });
      // critical vale per l'intervento descritto: sugli altri la catena critica è in interventions[].plan.
      const ownStep = (s: NonNullable<typeof next>) =>
        criticalPath ? { ...step(s), critical: critical.has(stepId(s.code, s.feature)) } : step(s);
      const nextOf = (i: Intervention) => {
        if (i.status !== "aperto") return undefined;
        const n = i.code === selected?.code ? steps : derivePath(pathInput, { intervention: i.code });
        return n.next ? { ...step(n.next), leads_to: n.goal?.code ?? null } : null;
      };
      return text({
        ...info,
        intervention: selected ? interventionInfo(selected) : null,
        interventions: interventions.map((i) => ({
          ...interventionInfo(i),
          next_step: nextOf(i),
          plan: i.status === "aperto" ? planOf(i.code) : undefined,
        })),
        plan: planOf(selected?.code),
        development,
        development_note: developmentNote,
        next_step: next ? { ...ownStep(next), leads_to: goal?.code ?? null } : null,
        parallel_steps: parallel.map(ownStep),
        behind: behind.map(ownStep),
        team,
        my_roles: (members ?? []).find((m) => m.user_id === userId)?.roles ?? [],
        code_repositories: repositories ?? [],
        setup: {
          teams_folders: microsoftEnabled()
            ? (folders ?? []).map((f) => ({ label: f.label, web_url: f.web_url, subfolders: TEAMS_FOLDERS }))
            : undefined,
          teams_folder: setup.teamsFolder,
          missing: missingSteps(setup),
        },
        document_types: (types ?? []).map(({ skill_name, ...t }, i) => ({
          ...t,
          skill: skill_name,
          optional: steps.mapTypes.find((m) => m.code === t.code)?.optional ?? false,
          skipped: steps.mapTypes.find((m) => m.code === t.code)?.skipped ?? null,
          my_level: levels[i],
          documents: documents.filter((d) => d.typeCode === t.code).map(docInfo),
        })),
      });
    },
  );

  server.registerTool(
    "list_activity",
    {
      title: "Attività del progetto",
      description:
        "Ultimi salvataggi dei documenti del progetto visibili all'utente, dal più recente: documento, autore, " +
        "data, canale (app, mcp = Claude, git = push diretto), titolo e dettaglio del commit (es. il motivo di " +
        "una richiesta di modifiche).",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        limit: z.number().int().min(1).max(100).optional().describe("Quanti salvataggi (default 20)"),
      }),
      annotations: READ,
    },
    async ({ project, limit }, ctx) => {
      const { supabase } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      const activity = await listActivity(supabase, id, limit ?? 20);
      return text(
        activity.map((e) => ({
          path: e.path,
          type: e.document_type,
          author: e.author_name,
          date: e.created_at,
          via: e.via,
          title: e.title,
          detail: e.detail,
        })),
      );
    },
  );

  server.registerTool(
    "create_project",
    {
      title: "Crea progetto",
      description:
        "Crea un progetto ASDP, come il wizard dell'app: progetto con intervento I01, repo documenti, repo di codice, " +
        "PM e TL. Lo può fare l'amministratore o chi ha il permesso «Può creare progetti»; chi non è admin diventa " +
        "anche PM del progetto. Usalo anche per migrare nell'app un progetto che esiste già su GitLab. " +
        "Prima di chiamarlo riepiloga all'utente i dati e aspetta la sua conferma. docs_repo crea = nuovo gruppo " +
        "GitLab del progetto con la repo documenti adsp (e le new_repositories nel gruppo); collega = repo documenti " +
        "esistente, i cui documenti vengono indicizzati subito. existing_repositories collega repo di codice che " +
        "esistono già; i percorsi delle repo accettano anche l'indirizzo copiato da GitLab. Nel risultato warnings " +
        "sono problemi da risolvere, notes solo informazioni (es. repo di codice collegata che l'app non vede: non " +
        "è un errore). Il canale Teams e la fase dell'intervento si impostano dall'app. Dopo la creazione, il " +
        "materiale esterno da conservare va nei file di supporto con upload_support_files.",
      inputSchema: z.object({
        code: z.string().trim().toUpperCase().min(3).max(20).describe("Codice univoco, es. PFS"),
        name: z.string().trim().min(1).describe("Nome del progetto"),
        client: z.string().trim().min(1).describe("Cliente"),
        nature: z.enum(["greenfield", "evolutiva"]).describe("greenfield = sviluppo da zero; evolutiva = su un sistema esistente"),
        description: z.string().trim().optional(),
        start_date: z.iso.date().optional().describe("Inizio, YYYY-MM-DD"),
        end_date: z.iso.date().optional().describe("Fine prevista, YYYY-MM-DD"),
        docs_repo: z.discriminatedUnion("mode", [
          z.object({ mode: z.literal("crea") }),
          z.object({
            mode: z.literal("collega"),
            path: z.string().trim().min(1).describe("Percorso GitLab della repo documenti, es. gruppo/progetto/adsp"),
            branch: z.string().trim().min(1).default("main"),
          }),
        ]),
        existing_repositories: z
          .array(z.object({ path: z.string().trim().min(1).describe("Percorso GitLab, es. gruppo/progetto/be"), role: z.enum(["be", "fe", "altro"]) }))
          .default([]),
        new_repositories: z
          .array(
            z.object({
              name: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9._-]*$/).describe("Nome nel gruppo, es. be"),
              role: z.enum(["be", "fe", "altro"]),
            }),
          )
          .default([])
          .describe("Repo di codice da creare nel gruppo del progetto (solo con docs_repo crea)"),
        pm: z.email().optional().describe("Email del PM (utente dell'app)"),
        tl: z.email().optional().describe("Email del Tech Lead (utente dell'app)"),
      }),
      annotations: WRITE,
    },
    async (args, ctx) => {
      const { supabase } = clientFor(ctx);
      if (args.docs_repo.mode === "collega" && args.new_repositories.length > 0) {
        return failure("new_repositories vale solo con docs_repo crea: le repo esistenti vanno in existing_repositories.");
      }
      const names = ["adsp", ...args.new_repositories.map((r) => r.name)];
      if (new Set(names).size !== names.length) return failure("Nomi delle repo nuove ripetuti (adsp è la repo documenti).");

      // PM e TL per email, tra gli utenti dell'app.
      const people: Record<"pm" | "tl", string | null> = { pm: null, tl: null };
      for (const role of ["pm", "tl"] as const) {
        const email = args[role];
        if (!email) continue;
        const { data } = await supabase.from("profiles").select("id").ilike("email", email.replace(/[\\%_]/g, (c) => `\\${c}`)).maybeSingle();
        if (!data) return failure(`${email} non è un utente dell'app: invitalo da Amministrazione › Utenti o ometti ${role}.`);
        people[role] = data.id as string;
      }

      try {
        const created = await createProjectWithSetup(supabase, {
          project: {
            code: args.code,
            name: args.name,
            client: args.client,
            nature: args.nature,
            description: args.description || null,
            start_date: args.start_date ?? null,
            end_date: args.end_date ?? null,
            framework_version: "0.8.0",
            gitlab_project_path: args.docs_repo.mode === "collega" ? args.docs_repo.path : null,
            gitlab_branch: args.docs_repo.mode === "collega" ? args.docs_repo.branch : "main",
            docs_root: "asdp/",
          },
          docsRepo: args.docs_repo.mode,
          newRepos: args.new_repositories,
          existingRepos: args.existing_repositories,
          pm: people.pm,
          tl: people.tl,
          teamsTeam: null,
        });
        return text({
          created: true,
          code: args.code,
          indexed_documents: created.indexed,
          warnings: created.warnings,
          notes: created.notes,
          setup_missing: missingSteps(await loadSetupState(supabase, created.id)),
        });
      } catch (e) {
        return failure(e instanceof Error ? e.message : "Impossibile creare il progetto.");
      }
    },
  );
}
