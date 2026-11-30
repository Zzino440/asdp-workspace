import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import {
  createDocument,
  deleteDocument,
  documentLevel,
  DocumentError,
  listActivity,
  listVersions,
  moveDocument,
  readDocument,
  saveDocument,
  uploadSupportFiles,
} from "@/lib/documents";
import { SUPPORT_FOLDER } from "@/lib/document-type";
import { GUIDA, guidaHref } from "@/lib/guida";
import { defaultIntervention, type Intervention, INTERVENTION_COLUMNS } from "@/lib/interventions";
import { microsoftEnabled } from "@/lib/microsoft";
import { questionsOf } from "@/lib/questions";
import { type MapDoc, nextStep, projectSteps } from "@/lib/project-steps";
import type { ExcelOperation } from "@/lib/office/excel";
import type { PowerPointOperation } from "@/lib/office/powerpoint";
import type { WordOperation } from "@/lib/office/word";
import { FilesError, projectFiles, type FilesErrorCode, type OfficeContent } from "@/lib/project-files";
import { createProjectWithSetup, loadSetupState, missingSteps, TEAMS_FOLDERS } from "@/lib/workspace";

// Tool MCP dell'app: adattatori sottili sopra src/lib/documents/, sempre col client dell'utente.
// Progetti identificati dal codice (es. "PFS"), documenti dal percorso nella repo.

type ClientFor = (ctx: unknown) => { supabase: SupabaseClient; userId: string };

const text = (value: unknown) => ({
  content: [{ type: "text" as const, text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
});
const failure = (message: string) => ({ ...text(message), isError: true });

async function projectId(supabase: SupabaseClient, code: string) {
  // ilike senza jolly: "_" e "%" nel codice valgono come caratteri, non come "qualsiasi".
  const literal = code.replace(/[\\%_]/g, (c) => `\\${c}`);
  const { data } = await supabase.from("projects").select("id").ilike("code", literal).maybeSingle();
  return data?.id as string | undefined;
}

const NOT_FOUND = "Progetto non trovato o non accessibile. Usa list_projects per vedere i codici disponibili.";

const interventionArg = z
  .string()
  .regex(/^[Ii]\d{2,}$/)
  .transform((v) => v.toUpperCase())
  .optional();

async function projectInterventions(supabase: SupabaseClient, id: string) {
  const { data } = await supabase.from("interventions").select(INTERVENTION_COLUMNS).eq("project_id", id).order("code");
  return (data ?? []) as Intervention[];
}

// Interventi come li vede il client: codice, nome, natura, fase, stato e date.
const interventionInfo = (i: Intervention) => ({
  code: i.code,
  name: i.name,
  nature: i.nature,
  current_phase: i.current_phase,
  status: i.status,
  start_date: i.start_date,
  end_date: i.end_date,
});

// Dati di un documento come li mostra la mappa del Percorso.
const docInfo = (d: MapDoc) => ({
  path: d.path,
  type: d.typeCode,
  title: d.title,
  state: d.state,
  version: d.version,
  feature: d.feature,
  intervention: d.intervention,
  owner: d.owner,
  deadline: d.deadline,
  questions: d.questions,
  changes_requested: d.changesRequested,
});

// Commit senza il trailer "Via:" (il canale è già un campo a parte).
const commitMessage = (message: string) => message.replace(/\n+Via: (app|mcp)\s*$/, "").trim();

// Regole minime che il client riceve alla connessione: valgono per ogni modifica.
const BASE_INSTRUCTIONS = `Server MCP di ASDP Workspace: progetti e documenti del framework ASDP di DST, con gli stessi permessi che l'utente ha nell'app.
- Per domande su come funziona il framework o l'app (fasi, documenti, chi scrive e chi approva, gate, stati, domande D[N], glossario) leggi la Guida con read_guide (senza slug per l'indice) e rispondi da lì, citando la pagina; non rispondere a memoria.
- I progetti si indicano con il codice (es. PFS): usa list_projects, poi get_project per team, repo di codice, tipi di documento e permessi dell'utente.
- Per "cosa devo fare" o "a che punto siamo" usa get_project: next_step è il prossimo passo consigliato come lo mostra l'app (con la skill da lanciare), parallel_steps i passi di fasi successive che si possono anticipare (es. il Backlog subito dopo l'Analisi Funzionale): anticiparli non cambia la fase dell'intervento, behind i passi rimasti indietro, che restano da fare. requires_missing dice quali documenti servono prima di un passo: un passo con requires_missing non vuoto non si avvia (es. l'Analisi Tecnica senza Architettura). Proponi sempre il passo consigliato e cita i paralleli come alternativa. Il percorso dipende dalla natura (in un'evolutiva i tipi con optional = true si fanno solo se servono e, finché mancano, non sono prerequisiti); per ogni documento ci sono owner, scadenza, domande D[N] e changes_requested. list_activity dice chi ha salvato cosa di recente.
- Un progetto ha uno o più interventi (I01 sviluppo iniziale o prima evolutiva, poi I02, I03…: evolutive successive dello stesso prodotto), ognuno con natura, fase e documenti suoi; più interventi possono essere aperti insieme. get_project descrive un intervento alla volta (parametro intervention, di default l'aperto più recente) e in interventions elenca tutti con il loro next_step. I documenti con scope prodotto (Architettura T2.2, Contesto tecnico T2.4) sono uno per progetto: in ogni intervento dopo I01 vanno rivisti (next_step con action review) e aggiornati sullo stesso file, oppure l'utente conferma nell'app che non cambiano. Prima di creare un documento d'intervento deduci l'intervento dalla richiesta o da get_project e passalo a create_document con intervention; se ce ne sono più aperti e non è chiaro, chiedilo. Nelle evolutive lo stato attuale del sistema si ricava dal codice delle repo in code_repositories, con T2.4 come mappa; i documenti degli interventi precedenti servono per il perché delle scelte.
- Progetto di dettaglio (T2.7, skill asdp:t2-7-detailed-design): facoltativo, uno per riga della «Mappa degli approfondimenti» della T2.2, in asdp/design/<file della riga>.md (es. asdp/design/T2.7-OUTLOOK-SYNC.md), documento d'intervento. Va approvato prima che la T4.2 di una Feature citata nella riga parta: controllalo dalla mappa e dallo stato della T2.7.
- Domande D[N] (in get_project, list_documents e read_document), campo status: aperta = nessuna risposta, lascia il blocco; rimandata = spuntato "Da decidere in fase di analisi", lascia il blocco, passa all'analisi; da_applicare = answer è l'opzione spuntata, va applicata rilanciando la skill sul documento; da_correggere = più opzioni spuntate o "Altro:" senza testo, non applicare nulla e chiedi all'utente di correggere. answered = true solo per da_applicare. Nella T1.4 le D[N] sono copie di quelle dei Requisiti Consolidati (P1.3): si rispondono lì, poi si aggiorna la T1.4.
- Se un documento ha changes_requested, chi l'ha approvato ha chiesto modifiche: parti dal motivo quando lo aggiorni.
- I documenti sono file Markdown con frontespizio YAML (GUIDA-FRONT) tra due righe "---", salvati su GitLab.
- Prima di modificare un documento leggilo con read_document; poi cambia solo le parti necessarie di content e passalo intero a update_document con il last_commit_id letto. Lascia invariato tutto il resto, commenti del frontespizio compresi.
- Stati del documento: Da fare, In corso, Completo, Approvato. Completo = pronto per l'approvazione: salvarlo così notifica chi approva. Lo stato Approvato e i campi approvato_da, approvato_il, versione_approvata, evidenza_approvazione non si cambiano dal connettore, nemmeno se l'utente approva: approvazione e revoca si fanno nell'app (checklist del gate ed evidenza). Non modificare versione_frontespizio. Se cambi il testo di un documento Approvato, il server svuota i dati di approvazione e lo riporta In corso, oppure Completo se nel frontespizio scrivi stato: Completo (così va subito a chi approva): va riapprovato.
- Quando una skill ASDP legge o scrive un file asdp/..., di norma usa questo server: read_document per gli input, create_document per un file nuovo, update_document per uno esistente, con lo stesso percorso. Quando una skill aggiorna un documento esistente lo salva sullo stesso file con update_document e porta versione da vX.Y a vX.Y+1 nel frontespizio, senza chiedere la modalità di salvataggio. I nomi dei file non contengono la versione. Salva su file locale solo se l'utente lo chiede o se la cartella di lavoro è un clone della repo documenti (il push lo porta nell'app). Il server non cancella documenti ASDP.
- File di supporto: Markdown liberi in <docs_root>supporto/ (es. asdp/supporto/note/riunione-kickoff.md), tipo SUPPORTO in list_documents. Note, checklist, appunti: fuori dal flusso ASDP, senza frontespizio obbligatorio, stato o approvazione; li modifica ogni membro del progetto. Si creano con create_document (uno) o upload_support_files (più file in un solo commit, anche con sottocartelle), si salvano con update_document, si rinominano o spostano con move_document e si eliminano con delete_document (solo questi; elimina solo se l'utente lo chiede); move_document e delete_document valgono anche per una cartella intera. Per portare nei file di supporto una cartella del computer dell'utente: leggi i file locali (.md e .txt così come sono; gli altri formati solo se l'utente lo chiede, convertiti in Markdown) e caricali con upload_support_files mantenendo le sottocartelle.
- Ogni salvataggio è un commit a nome dell'utente: scrivi messaggi di commit brevi e chiari in italiano.
- Se get_project.setup.missing contiene docs_repository il progetto non ha una repo documenti e non si può salvare: dillo all'utente e rimandalo alla scheda "Prepara l'area di lavoro" del progetto nell'app. Gli altri passi di setup.missing citali solo se servono a ciò che l'utente chiede. Il server non crea canali Teams né modifica il team di un progetto esistente.
- Per creare un progetto o migrare nell'app uno esistente (amministratore o chi ha il permesso «Può creare progetti») usa create_project, dopo aver riepilogato i dati all'utente e avuto la sua conferma; poi carica il materiale esterno con upload_support_files.`;

// Aggiunte quando i file Teams sono attivi (MICROSOFT_CLIENT_ID).
const FILES_INSTRUCTIONS = `
- I file del cliente (offerta, RFP, trascrizioni, verbali) stanno nelle cartelle Teams del progetto (get_project.setup.teams_folders), non su GitLab. Per gli input di una skill elenca con list_project_files la cartella indicata nella richiesta (es. "Input cliente", "Verbali e trascrizioni"), leggi con read_project_file i file utili e dì all'utente quali hai usato. Se la cartella è vuota o manca, chiedi all'utente invece di inventare.
- I percorsi dei file sono relativi alla cartella collegata (es. "Input cliente/Offerta.docx"). Il server non esce mai da quella cartella.
- Per i file Office usa prima read_project_file, edit_word_file / edit_powerpoint_file / edit_excel_file e create_office_file. Se non bastano (righe o tabelle nuove, formattazione, immagini, commenti, intestazioni, caselle di testo, PDF scansionati, altri formati) e hai una shell con accesso alla rete: scarica il file con get_project_file_link in una cartella temporanea, lavoralo con le tue skill locali (docx, pptx, xlsx, pdf), poi salvalo con create_project_upload_link (con l'etag per sostituire lo stesso file). Su un documento del cliente usa anche lì le revisioni di Word. Senza shell dillo all'utente invece di ripiegare su altro.
- Sposta, rinomina, copia ed elimina file solo se l'utente lo chiede in modo esplicito. Di norma non copiare i file del cliente nella repo documenti: i documenti ASDP li citano per nome. Solo se l'utente chiede esplicitamente di portarli nei file di supporto: leggili con read_project_file, convertili in Markdown (titoli, elenchi, tabelle) e salvali con upload_support_files; se chiede di spostarli, elimina gli originali con delete_project_file solo dopo il caricamento riuscito e una sua conferma.
- Se un tool dei file risponde che l'account Microsoft non è collegato, rimanda l'utente alla scheda File del progetto nell'app.`;

export const INSTRUCTIONS = BASE_INSTRUCTIONS + (microsoftEnabled() ? FILES_INSTRUCTIONS : "");

export function registerTools(server: McpServer, clientFor: ClientFor) {
  server.registerTool(
    "list_projects",
    {
      title: "Elenco progetti",
      description:
        "Progetti ASDP a cui l'utente ha accesso, con codice, cliente, stato, descrizione, date di inizio e fine e " +
        "interventions: i cicli ASDP del progetto (I01 sviluppo iniziale o prima evolutiva, poi I02, I03…) con " +
        "natura, fase corrente e stato (aperto/chiuso).",
      inputSchema: z.object({}),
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
      annotations: { readOnlyHint: true },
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
        "usare; action create, complete o review = documento di prodotto da rivedere per l'intervento), parallel_steps " +
        "(passi di fasi successive che si possono anticipare, senza cambiare la fase dell'intervento) e behind " +
        "(passi aperti delle fasi precedenti, restano da fare); ogni passo ha requires_missing (tipi da preparare prima). " +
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
    },
    async ({ project, intervention: requested }, ctx) => {
      const { supabase, userId } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      const interventions = await projectInterventions(supabase, id);
      if (requested && !interventions.some((i) => i.code === requested))
        return failure(`Intervento ${requested} non trovato: usa list_projects per vedere gli interventi del progetto.`);
      const selected = requested ? interventions.find((i) => i.code === requested)! : defaultIntervention(interventions);
      const openOthers = interventions.filter((i) => i.status === "aperto" && i.code !== selected?.code);
      const [{ data: info }, { data: members }, { data: repositories }, { data: types }, steps, setup, { data: folders }, otherSteps] = await Promise.all([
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
        projectSteps(supabase, id, selected?.code),
        loadSetupState(supabase, id),
        supabase.from("project_file_locations").select("label, web_url").eq("project_id", id).order("created_at"),
        Promise.all(openOthers.map((i) => projectSteps(supabase, id, i.code))),
      ]);
      const levels = await Promise.all((types ?? []).map((t) => documentLevel(supabase, id, t.code)));
      const team = (members ?? []).map((m) => {
        const profile = m.profiles as unknown as { full_name: string; email: string } | null;
        return { name: profile?.full_name || profile?.email, email: profile?.email, roles: m.roles };
      });
      // File collegati a un documento (es. il CSV del backlog) elencati sotto il loro tipo: le skill li leggono.
      const documents = [...steps.mapTypes.flatMap((t) => t.docs), ...steps.otherFiles, ...steps.supportFiles].flatMap(
        (d) => [d, ...d.attachments],
      );
      // Un intervento chiuso non ha prossimo passo, arretrati né passi da anticipare, come nel Percorso dell'app.
      const { next, behind, parallel } =
        selected?.status === "chiuso"
          ? { next: null, behind: [], parallel: [] }
          : nextStep(steps.open, selected?.current_phase ?? 0);
      const step = (s: NonNullable<typeof next>) => ({
        type: s.code,
        name: s.name,
        phase: s.phase,
        skill: s.skill,
        feature: s.feature,
        action: s.review ? "review" : s.doc ? "complete" : "create",
        document: s.doc ? docInfo(s.doc) : null,
        requires_missing: s.missing.map((m) => m.code),
      });
      const nextOf = (i: Intervention) => {
        if (i.status !== "aperto") return undefined;
        const open = i.code === selected?.code ? steps.open : otherSteps[openOthers.findIndex((o) => o.code === i.code)]?.open;
        const n = open ? nextStep(open, i.current_phase).next : null;
        return n ? step(n) : null;
      };
      return text({
        ...info,
        intervention: selected ? interventionInfo(selected) : null,
        interventions: interventions.map((i) => ({ ...interventionInfo(i), next_step: nextOf(i) })),
        next_step: next ? step(next) : null,
        parallel_steps: parallel.map(step),
        behind: behind.map(step),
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
    "list_documents",
    {
      title: "Documenti del progetto",
      description:
        "Documenti ASDP del progetto visibili all'utente: percorso, tipo (es. T1.4), titolo, stato, versione, " +
        "Feature, owner, scadenza, domande D[N] (status, answer: vedi le istruzioni del server) e " +
        "changes_requested (chi ha chiesto modifiche e perché, se il documento è tornato In corso). Comprende i file " +
        "di supporto (tipo SUPPORTO, cartella <docs_root>supporto/). intervention dice l'intervento di ogni documento " +
        "(null per quelli di prodotto e di supporto); con il parametro intervention solo quelli dell'intervento, " +
        "più quelli di prodotto e di supporto.",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        intervention: interventionArg.describe("Codice dell'intervento, es. I02 (di default tutti)"),
      }),
    },
    async ({ project, intervention }, ctx) => {
      const { supabase } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      const interventions = await projectInterventions(supabase, id);
      if (intervention && !interventions.some((i) => i.code === intervention))
        return failure(`Intervento ${intervention} non trovato: usa list_projects per vedere gli interventi del progetto.`);
      const codes = intervention ? [intervention] : interventions.length > 0 ? interventions.map((i) => i.code) : [undefined];
      const all = await Promise.all(codes.map((code) => projectSteps(supabase, id, code)));
      const byPath = new Map(
        all.flatMap(({ mapTypes, otherFiles, supportFiles }) =>
          [...mapTypes.flatMap((t) => t.docs), ...otherFiles, ...supportFiles]
            .flatMap((d) => [d, ...d.attachments])
            .map((d) => [d.path, d] as const),
        ),
      );
      return text([...byPath.values()].sort((a, b) => a.path.localeCompare(b.path)).map(docInfo));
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
    "read_document",
    {
      title: "Leggi documento",
      description:
        "Legge un documento ASDP. content è il testo esatto del file (frontespizio YAML + Markdown): per " +
        "modificarlo cambia solo le parti necessarie di content e passalo intero a update_document con " +
        "last_commit_id, così il resto del file resta identico. front_matter è il frontespizio già letto, " +
        "solo per consultazione. questions sono le domande D[N] del testo con il loro status (vedi le istruzioni del " +
        "server): guardalo prima di toccare un blocco D[N].",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        path: z.string().describe("Percorso nella repo documenti, come restituito da list_documents"),
      }),
    },
    async ({ project, path }, ctx) => {
      const { supabase } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      const document = await readDocument(supabase, id, path);
      if (!document) return failure("Documento non trovato o non accessibile. Usa list_documents.");
      return text({
        path: document.path,
        type: document.documentType,
        last_commit_id: document.lastCommitId,
        front_matter: document.frontMatter,
        // Solo se il YAML non è valido: va corretto prima di salvare.
        ...(document.frontMatterError && { front_matter_error: document.frontMatterError }),
        questions: questionsOf(document.body ?? ""),
        content: document.content,
      });
    },
  );

  server.registerTool(
    "list_versions",
    {
      title: "Versioni del documento",
      description:
        "Storico di un documento: un commit per versione, dal più recente, con autore, data, titolo, messaggio " +
        "completo (es. il motivo di una richiesta di modifiche) e canale (app, mcp, git).",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        path: z.string().describe("Percorso nella repo documenti"),
      }),
    },
    async ({ project, path }, ctx) => {
      const { supabase } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      const versions = await listVersions(supabase, id, path);
      if (!versions) return failure("Documento non trovato o non accessibile. Usa list_documents.");
      return text(
        versions.map((v) => ({
          commit: v.id,
          title: v.title,
          message: commitMessage(v.message),
          author: v.authorName,
          date: v.authoredDate,
          via: v.via,
        })),
      );
    },
  );

  server.registerTool(
    "update_document",
    {
      title: "Salva documento",
      description:
        "Sostituisce il testo completo di un documento ASDP (frontespizio YAML + Markdown) con un commit a nome " +
        "dell'utente. Parti dal content di read_document, modificando solo le parti necessarie, e passa il suo last_commit_id: se nel " +
        "frattempo è cambiato il salvataggio viene rifiutato. Non cambiare stato Approvato né i campi approvato_*: " +
        "approvazione e revoca si fanno solo nell'app, anche per chi approva. Portare il documento a Completo notifica " +
        "chi lo approva. Vale anche per i file di supporto (<docs_root>supporto/), che non hanno " +
        "stato né approvazione.",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        path: z.string().describe("Percorso nella repo documenti"),
        content: z.string().describe("Testo completo del file, frontespizio compreso"),
        last_commit_id: z.string().describe("last_commit_id restituito da read_document"),
        message: z.string().max(200).optional().describe("Messaggio di commit (facoltativo)"),
      }),
    },
    async ({ project, path, content, last_commit_id, message }, ctx) => {
      const { supabase, userId } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      try {
        const saved = await saveDocument(supabase, {
          projectId: id,
          path,
          content,
          lastCommitId: last_commit_id,
          message,
          via: "mcp",
          userId,
        });
        return text({ saved: true, path, last_commit_id: saved.lastCommitId });
      } catch (e) {
        if (!(e instanceof DocumentError)) throw e;
        return failure(SAVE_ERRORS[e.code]);
      }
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
        "esistono già. Il canale Teams e la fase dell'intervento si impostano dall'app. Dopo la creazione, il " +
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
          setup_missing: missingSteps(await loadSetupState(supabase, created.id)),
        });
      } catch (e) {
        return failure(e instanceof Error ? e.message : "Impossibile creare il progetto.");
      }
    },
  );

  server.registerTool(
    "create_document",
    {
      title: "Crea documento",
      description:
        "Crea un documento ASDP nuovo (Markdown con frontespizio GUIDA-FRONT, o il CSV del backlog) con un commit a " +
        "nome dell'utente. Il percorso è quello indicato dalla skill (es. asdp/backlog/T4.1-BACKLOG.md), sotto la " +
        "cartella documenti del progetto. Il contenuto parte dal template della skill. Se il file esiste già usa " +
        "read_document e update_document. Sotto <docs_root>supporto/ crea invece un file di supporto: Markdown libero, " +
        "senza frontespizio obbligatorio né approvazione. Un documento d'intervento (scope intervento in get_project) " +
        "va nell'intervento indicato da intervention o, se il progetto ne ha uno solo aperto, in quello: fuori da I01 " +
        "il server lo mette in <docs_root>interventi/<codice>/ con lo stesso percorso relativo, quindi usa il path " +
        "restituito per le letture e i salvataggi successivi. I documenti di prodotto (T2.2, T2.4) sono uno per progetto; " +
        "una T2.7 per riga della mappa degli approfondimenti, in <docs_root>design/ con il nome di file della riga.",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        path: z.string().describe("Percorso nella repo documenti, es. asdp/backlog/T4.1-BACKLOG.md"),
        content: z.string().describe("Testo completo del file, frontespizio compreso"),
        intervention: interventionArg.describe(
          "Codice dell'intervento, es. I02: obbligatorio per i documenti d'intervento se il progetto ha più interventi aperti",
        ),
        message: z.string().max(200).optional().describe("Messaggio di commit (facoltativo)"),
      }),
    },
    async ({ project, path, content, intervention, message }, ctx) => {
      const { supabase, userId } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      try {
        const created = await createDocument(supabase, { projectId: id, path, content, message, intervention, via: "mcp", userId });
        return text({
          created: true,
          path: created.path,
          intervention: created.intervention,
          type: created.documentType,
          last_commit_id: created.lastCommitId,
        });
      } catch (e) {
        if (!(e instanceof DocumentError)) throw e;
        if (e.code === "intervention_required") {
          const open = (await projectInterventions(supabase, id)).filter((i) => i.status === "aperto");
          return failure(
            `${SAVE_ERRORS.intervention_required} Interventi aperti: ${open.map((i) => `${i.code} «${i.name}»`).join(", ") || "nessuno"}.`,
          );
        }
        return failure(SAVE_ERRORS[e.code]);
      }
    },
  );

  server.registerTool(
    "upload_support_files",
    {
      title: "Carica file di supporto",
      description:
        "Carica uno o più file di supporto (<docs_root>supporto/) in un solo commit a nome dell'utente: Markdown " +
        "libero, senza frontespizio obbligatorio né approvazione. I percorsi sono relativi a folder (o a supporto/) e " +
        'possono contenere sottocartelle (es. "riunioni/2026-11-29.md"); un .txt diventa .md, altri formati sono ' +
        "rifiutati (convertili prima in Markdown). Massimo 50 file e 4 MB per chiamata: per una cartella più grande " +
        'fai più chiamate. Con on_existing "fail" (default) un nome già presente blocca tutto e la risposta elenca ' +
        'i file esistenti: chiedi all\'utente se sostituirli ("replace", nuova versione dello stesso file) o tenere ' +
        'entrambi ("keep", copia con un numero nel nome).',
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        folder: z.string().optional().describe('Cartella dentro supporto/, es. "riunioni"; vuota = supporto/ stessa'),
        files: z
          .array(
            z.object({
              path: z.string().describe('Percorso relativo a folder, es. "kickoff.md" o "verbali/kickoff.md"'),
              content: z.string().describe("Testo completo del file"),
            }),
          )
          .min(1)
          .max(50),
        on_existing: z.enum(["fail", "replace", "keep"]).optional().describe("Cosa fare se un file esiste già (default fail)"),
        message: z.string().max(200).optional().describe("Messaggio di commit (facoltativo)"),
      }),
    },
    async ({ project, folder, files, on_existing, message }, ctx) => {
      const { supabase, userId } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      const { data: info } = await supabase.from("projects").select("docs_root").eq("id", id).single();
      const root = `${(info?.docs_root ?? "asdp/").replace(/\/?$/, "/")}${SUPPORT_FOLDER}`;
      const base = (folder ?? "").replace(/^\/+|\/+$/g, "");
      try {
        const uploaded = await uploadSupportFiles(supabase, {
          projectId: id,
          files: files.map((f) => ({ path: `${root}${base ? `${base}/` : ""}${f.path.replace(/^\/+/, "")}`, content: f.content })),
          onExisting: on_existing ?? "fail",
          message,
          via: "mcp",
          userId,
        });
        return text({ uploaded: uploaded.files, last_commit_id: uploaded.commitId });
      } catch (e) {
        if (!(e instanceof DocumentError)) throw e;
        if (e.code === "exists" && e.paths.length)
          return failure(
            `File già presenti, niente è stato caricato: ${e.paths.join(", ")}. Chiedi all'utente se sostituirli ` +
              '(on_existing "replace") o tenere entrambi (on_existing "keep").',
          );
        return failure(
          e.code === "invalid_path"
            ? 'Percorso non valido: i file devono stare sotto supporto/, finire in .md o .txt e non contenere "..".'
            : SAVE_ERRORS[e.code],
        );
      }
    },
  );

  server.registerTool(
    "move_document",
    {
      title: "Rinomina o sposta file o cartella di supporto",
      description:
        "Rinomina o sposta un file di supporto (<docs_root>supporto/), o una cartella intera con tutto il contenuto, " +
        "dentro la stessa cartella supporto/, con un solo commit a nome dell'utente. I documenti ASDP non si spostano.",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        path: z
          .string()
          .describe("Percorso attuale di un file o di una cartella, es. asdp/supporto/note.md o asdp/supporto/riunioni"),
        to: z
          .string()
          .describe(
            "Nuovo percorso, sempre sotto supporto/: per un file finisce in .md (es. asdp/supporto/archivio/note.md), " +
              "per una cartella è la cartella nuova (es. asdp/supporto/archivio/riunioni)",
          ),
        last_commit_id: z
          .string()
          .optional()
          .describe("Solo per un file: last_commit_id di read_document; se il file è cambiato dopo, lo spostamento è rifiutato"),
      }),
    },
    async ({ project, path, to, last_commit_id }, ctx) => {
      const { supabase, userId } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      try {
        const moved = await moveDocument(supabase, { projectId: id, from: path, to, lastCommitId: last_commit_id, via: "mcp", userId });
        return text({ moved: moved.moves, last_commit_id: moved.lastCommitId });
      } catch (e) {
        if (!(e instanceof DocumentError)) throw e;
        return failure(
          e.code === "invalid_path"
            ? "Percorso non valido: la destinazione deve stare sotto <docs_root>supporto/, finire in .md (per un file), " +
                "essere diversa dall'origine e, per una cartella, non stare dentro la cartella stessa."
            : e.code === "exists"
              ? "Esiste già un file alla destinazione: scegli un altro nome."
              : SAVE_ERRORS[e.code],
        );
      }
    },
  );

  server.registerTool(
    "delete_document",
    {
      title: "Elimina file o cartella di supporto",
      description:
        "Elimina un file di supporto (<docs_root>supporto/), o una cartella intera con tutto il contenuto, con un " +
        "commit a nome dell'utente; resta nello storico di GitLab. Solo se l'utente lo chiede (per una cartella " +
        "conferma prima quanti file contiene). I documenti ASDP non si eliminano.",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        path: z.string().describe("Percorso del file o della cartella, es. asdp/supporto/note.md o asdp/supporto/riunioni"),
        last_commit_id: z
          .string()
          .optional()
          .describe("Solo per un file: last_commit_id di read_document; se il file è cambiato dopo, l'eliminazione è rifiutata"),
      }),
    },
    async ({ project, path, last_commit_id }, ctx) => {
      const { supabase, userId } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      try {
        const deleted = await deleteDocument(supabase, { projectId: id, path, lastCommitId: last_commit_id, via: "mcp", userId });
        return text({ deleted: deleted.paths, last_commit_id: deleted.lastCommitId });
      } catch (e) {
        if (!(e instanceof DocumentError)) throw e;
        return failure(SAVE_ERRORS[e.code]);
      }
    },
  );

  if (microsoftEnabled()) registerFileTools(server, clientFor);
}

// --- File Teams/SharePoint del progetto (solo con MICROSOFT_CLIENT_ID) ---

const projectArg = z.string().describe("Codice del progetto, es. PFS");
const locationArg = z
  .string()
  .optional()
  .describe("Etichetta della cartella collegata (get_project.setup.teams_folders); di default la prima");
const pathArg = (what: string) =>
  z.string().describe(`${what}, relativo alla cartella collegata (es. "Input cliente/Offerta.docx")`);
const forceArg = z
  .boolean()
  .optional()
  .describe(
    "Solo dopo un errore «file aperto in Office» e la conferma esplicita dell'utente: procede anche con il file " +
      "bloccato (chi lo ha aperto può perdere le modifiche non salvate). Di default false.",
  );

type Files = Awaited<ReturnType<typeof projectFiles>>;

function registerFileTools(server: McpServer, clientFor: ClientFor) {
  // Risolve progetto e cartella collegata, esegue l'operazione e traduce gli errori.
  const withFiles =
    <A extends { project: string; location?: string }>(operation: (files: Files, args: A) => Promise<unknown>) =>
    async (args: A, ctx: unknown) => {
      const { supabase } = clientFor(ctx);
      const id = await projectId(supabase, args.project);
      if (!id) return failure(NOT_FOUND);
      try {
        const files = await projectFiles(supabase, id, args.location);
        return text((await operation(files, args)) ?? { done: true });
      } catch (e) {
        if (!(e instanceof FilesError)) throw e;
        return failure(e.detail ? `${FILE_ERRORS[e.code]} ${e.detail}` : FILE_ERRORS[e.code]);
      }
    };

  server.registerTool(
    "list_project_files",
    {
      title: "Elenca file Teams",
      description:
        "Contenuto di una cartella Teams del progetto (sottocartelle prima): percorso, tipo, dimensione, data e autore " +
        "dell'ultima modifica, link.",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        folder: z.string().optional().describe('Sottocartella, es. "Input cliente"; vuota = la cartella collegata'),
      }),
      annotations: { readOnlyHint: true },
    },
    withFiles((files, { folder }: { project: string; location?: string; folder?: string }) => files.list(folder)),
  );

  server.registerTool(
    "search_project_files",
    {
      title: "Cerca file Teams",
      description:
        "Cerca per nome e contenuto nella cartella Teams del progetto e nelle sottocartelle (massimo 25 risultati).",
      inputSchema: z.object({ project: projectArg, location: locationArg, query: z.string().min(1) }),
      annotations: { readOnlyHint: true },
    },
    withFiles((files, { query }: { project: string; location?: string; query: string }) => files.search(query)),
  );

  server.registerTool(
    "read_project_file",
    {
      title: "Leggi file Teams",
      description:
        "Contenuto di un file della cartella Teams del progetto, con etag per le modifiche. Word (.docx): blocchi " +
        "numerati [b0], [b1]… (titoli in Markdown, {stile}, tabelle con righe e colonne da 0), da usare con " +
        "edit_word_file. PowerPoint (.pptx): slide numerate da 1 con le forme [shape N], i paragrafi e le note, da " +
        "usare con edit_powerpoint_file. Excel (.xlsx): fogli e tabelle, poi celle per riga con numero di riga e " +
        "colonne (formule mostrate come =…), da usare con edit_excel_file; sheet e range limitano la lettura. " +
        "txt, md, vtt, srt, csv, json così come sono; PDF e altri Office (doc, ppt, xls…) come testo estratto. " +
        "Word e PowerPoint fino a 50 MB, gli altri formati (Excel escluso) fino a 10 MB; il testo lungo è troncato " +
        "e truncated è true.",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        path: pathArg("Percorso del file"),
        sheet: z.string().optional().describe("Solo Excel: foglio da leggere (di default tutti)"),
        range: z.string().optional().describe('Solo Excel, con sheet: intervallo, es. "A1:F40" (di default le celle usate)'),
      }),
      annotations: { readOnlyHint: true },
    },
    withFiles((files, { path, sheet, range }: { project: string; location?: string; path: string; sheet?: string; range?: string }) =>
      files.readText(path, { sheet, range }),
    ),
  );

  server.registerTool(
    "create_project_folder",
    {
      title: "Crea cartella Teams",
      description: "Crea una cartella nella cartella Teams del progetto.",
      inputSchema: z.object({ project: projectArg, location: locationArg, path: pathArg("Percorso della nuova cartella") }),
    },
    withFiles((files, { path }: { project: string; location?: string; path: string }) => files.createFolder(path)),
  );

  server.registerTool(
    "upload_project_file",
    {
      title: "Carica file Teams",
      description:
        "Salva un file di testo scritto da Claude (md, txt, csv, json, vtt, html, xml; massimo 4 MB) nella cartella " +
        "Teams del progetto. Se il nome esiste già il salvataggio viene rifiutato. I documenti ASDP vanno invece su " +
        "GitLab con create_document.",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        path: pathArg("Percorso del nuovo file"),
        content: z.string().describe("Testo completo del file"),
      }),
    },
    withFiles((files, { path, content }: { project: string; location?: string; path: string; content: string }) =>
      files.uploadText(path, content),
    ),
  );

  server.registerTool(
    "move_project_file",
    {
      title: "Sposta o rinomina file Teams",
      description:
        "Sposta e/o rinomina un file o una cartella dentro la cartella Teams del progetto. Solo su richiesta " +
        "esplicita dell'utente.",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        from: pathArg("Percorso attuale"),
        to: pathArg("Nuovo percorso completo, cartella e nome"),
        force: forceArg,
      }),
      annotations: { destructiveHint: true },
    },
    withFiles((files, { from, to, force }: { project: string; location?: string; from: string; to: string; force?: boolean }) =>
      files.move(from, to, force === true),
    ),
  );

  server.registerTool(
    "copy_project_file",
    {
      title: "Copia file Teams",
      description:
        "Copia un file o una cartella in una cartella del progetto, con lo stesso nome o con new_name (es. per un " +
        "documento o una presentazione nuova basata su una esistente, da modificare poi con edit_word_file / " +
        "edit_powerpoint_file / edit_excel_file). Attende che SharePoint completi la copia e restituisce il nuovo " +
        "file; se il nome esiste già nella destinazione la copia non avviene.",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        from: pathArg("Percorso da copiare"),
        to_folder: z
          .string()
          .describe('Cartella di destinazione, relativa alla cartella collegata ("" = la cartella stessa)'),
        new_name: z.string().optional().describe('Nome della copia, es. "Offerta v2.pptx" (di default lo stesso)'),
      }),
    },
    withFiles(
      (files, { from, to_folder, new_name }: { project: string; location?: string; from: string; to_folder: string; new_name?: string }) =>
        files.copy(from, to_folder, new_name),
    ),
  );

  const cellValue = z.union([z.string(), z.number(), z.boolean(), z.null()]);
  const matrix = z.array(z.array(cellValue));
  const etagArg = z.string().describe("etag restituito dall'ultima read_project_file del file");

  server.registerTool(
    "create_office_file",
    {
      title: "Crea file Office Teams",
      description:
        "Crea un file Word, Excel o PowerPoint nuovo nella cartella Teams del progetto (anche non ASDP). Il tipo " +
        "viene dall'estensione: .docx da markdown (titoli, elenchi, tabelle, grassetto, link); .xlsx da sheets " +
        '(righe di celle; una stringa che inizia con "=" è una formula; header: prima riga in grassetto); .pptx da ' +
        "slides (titolo, punti e note, grafica di base 16:9). Per partire da un file esistente (modello, grafica " +
        "aziendale) usa invece copy_project_file con new_name e poi le edit_*. Se il nome esiste già non salva. " +
        "I documenti ASDP vanno su GitLab con create_document.",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        path: pathArg('Percorso del nuovo file, es. "Verbali/Verbale 12-11.docx"'),
        markdown: z.string().optional().describe("Solo .docx: testo in Markdown"),
        sheets: z
          .array(z.object({ name: z.string(), rows: matrix.optional(), header: z.boolean().optional() }))
          .optional()
          .describe("Solo .xlsx: fogli in ordine"),
        slides: z
          .array(z.object({ title: z.string(), bullets: z.array(z.string()).optional(), notes: z.string().optional() }))
          .optional()
          .describe("Solo .pptx: slide in ordine; la prima senza punti fa da copertina"),
      }),
    },
    withFiles((files, { path, ...content }: { project: string; location?: string; path: string } & OfficeContent) =>
      files.createOffice(path, content),
    ),
  );

  server.registerTool(
    "edit_word_file",
    {
      title: "Modifica Word Teams",
      description:
        "Modifica un .docx della cartella Teams del progetto e salva una nuova versione (SharePoint tiene le " +
        "precedenti). Prima read_project_file: gli id dei blocchi (b0, b1…) e l'etag vengono da lì e valgono " +
        "tutti per lo stato letto, anche dopo inserimenti ed eliminazioni nella stessa chiamata. Cambia solo il " +
        "testo: stili, numerazione, immagini, intestazioni restano. track_changes true = revisioni di Word " +
        "(accetta/rifiuta) a nome dell'utente: usalo se l'utente lo chiede o il documento è del cliente. Se il " +
        "file è cambiato dopo la lettura il salvataggio viene rifiutato: rileggi e riprova.",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        path: pathArg("Percorso del .docx"),
        etag: etagArg,
        track_changes: z.boolean().optional().describe("Modifiche come revisioni di Word (di default no)"),
        operations: z
          .array(
            z.discriminatedUnion("op", [
              z.object({ op: z.literal("replace_block"), block: z.string(), text: z.string() }),
              z.object({
                op: z.literal("insert_after"),
                block: z.string(),
                paragraphs: z.array(
                  z.object({
                    text: z.string(),
                    style: z.string().optional().describe('Stile di paragrafo, es. "Heading 2" (di default quello del blocco)'),
                  }),
                ),
              }),
              z.object({ op: z.literal("delete_block"), block: z.string() }),
              z.object({ op: z.literal("set_cell"), block: z.string(), row: z.number().int().min(0), col: z.number().int().min(0), text: z.string() }),
              z.object({
                op: z.literal("find_replace"),
                find: z.string().min(1),
                replace: z.string(),
                block: z.string().optional().describe("Solo in questo blocco (di default tutto il documento)"),
              }),
            ]),
          )
          .min(1),
      }),
      annotations: { destructiveHint: true },
    },
    withFiles(
      (
        files,
        { path, etag, operations, track_changes }: { project: string; location?: string; path: string; etag: string; operations: WordOperation[]; track_changes?: boolean },
      ) => files.editWord(path, etag, operations, track_changes ?? false),
    ),
  );

  server.registerTool(
    "edit_powerpoint_file",
    {
      title: "Modifica PowerPoint Teams",
      description:
        "Modifica un .pptx della cartella Teams del progetto e salva una nuova versione. Prima read_project_file: " +
        "numeri di slide (da 1), id delle forme ed etag vengono da lì e valgono per lo stato letto. set_text " +
        "sostituisce i paragrafi di una forma tenendone il formato; set_notes le note (solo se la slide le ha); " +
        "duplicate_slide copia una slide (dopo after, di default dopo sé stessa; 0 = in testa); move_slide la sposta " +
        "dopo after; delete_slide la toglie. Grafica e layout restano quelli del file. Se il file è cambiato dopo la " +
        "lettura il salvataggio viene rifiutato.",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        path: pathArg("Percorso del .pptx"),
        etag: etagArg,
        operations: z
          .array(
            z.discriminatedUnion("op", [
              z.object({ op: z.literal("set_text"), slide: z.number().int().min(1), shape: z.number().int(), paragraphs: z.array(z.string()) }),
              z.object({ op: z.literal("set_notes"), slide: z.number().int().min(1), text: z.string() }),
              z.object({ op: z.literal("duplicate_slide"), slide: z.number().int().min(1), after: z.number().int().min(0).optional() }),
              z.object({ op: z.literal("delete_slide"), slide: z.number().int().min(1) }),
              z.object({ op: z.literal("move_slide"), slide: z.number().int().min(1), after: z.number().int().min(0) }),
            ]),
          )
          .min(1),
      }),
      annotations: { destructiveHint: true },
    },
    withFiles(
      (files, { path, etag, operations }: { project: string; location?: string; path: string; etag: string; operations: PowerPointOperation[] }) =>
        files.editPowerPoint(path, etag, operations),
    ),
  );

  server.registerTool(
    "edit_excel_file",
    {
      title: "Modifica Excel Teams",
      description:
        "Modifica un .xlsx della cartella Teams del progetto direttamente in Excel (formattazione e grafici restano, " +
        "chi lo ha aperto vede le modifiche). Prima read_project_file per fogli, tabelle e celle. set_range scrive " +
        'values o formulas (matrice delle stesse dimensioni di address, es. "B2:D4"); clear_range svuota i valori; ' +
        "append_table_rows aggiunge righe a una tabella di Excel; add_sheet, rename_sheet, delete_sheet per i fogli. " +
        "Le operazioni si applicano una alla volta: se una fallisce le precedenti restano fatte, quindi rileggi il " +
        "file prima di riprovare (non ripetere righe o fogli già aggiunti).",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        path: pathArg("Percorso del .xlsx"),
        operations: z
          .array(
            z.discriminatedUnion("op", [
              z.object({ op: z.literal("set_range"), sheet: z.string(), address: z.string(), values: matrix.optional(), formulas: matrix.optional() }),
              z.object({ op: z.literal("clear_range"), sheet: z.string(), address: z.string() }),
              z.object({ op: z.literal("add_sheet"), name: z.string() }),
              z.object({ op: z.literal("rename_sheet"), sheet: z.string(), name: z.string() }),
              z.object({ op: z.literal("delete_sheet"), sheet: z.string() }),
              z.object({ op: z.literal("append_table_rows"), table: z.string(), values: matrix }),
            ]),
          )
          .min(1),
      }),
      annotations: { destructiveHint: true },
    },
    withFiles((files, { path, operations }: { project: string; location?: string; path: string; operations: ExcelOperation[] }) =>
      files.editExcel(path, operations),
    ),
  );

  server.registerTool(
    "get_project_file_link",
    {
      title: "Link di download file Teams",
      description:
        "Ripiego quando read_project_file non basta: link temporaneo (circa 1 ora, senza login) per scaricare il " +
        "file originale con la shell, es. curl -L -o <file> \"<download_url>\" (curl.exe su Windows), e lavorarlo " +
        "con le skill locali (docx, pptx, xlsx, pdf). Restituisce anche l'etag, da passare a " +
        "create_project_upload_link per salvare una nuova versione. Non mostrare il link all'utente.",
      inputSchema: z.object({ project: projectArg, location: locationArg, path: pathArg("Percorso del file") }),
      annotations: { readOnlyHint: true },
    },
    withFiles((files, { path }: { project: string; location?: string; path: string }) => files.downloadLink(path)),
  );

  server.registerTool(
    "create_project_upload_link",
    {
      title: "Link di caricamento file Teams",
      description:
        "Ripiego quando edit_* e create_office_file non bastano: link di caricamento (senza login) per salvare un " +
        "file preparato in locale. Con etag (da get_project_file_link o read_project_file) salva una nuova versione " +
        "di quel file, rifiutata se nel frattempo è cambiato; senza etag crea un file nuovo, rifiutato se il nome " +
        "esiste. Caricamento: curl -X PUT -H \"Content-Range: bytes 0-<N-1>/<N>\" --data-binary @<file> " +
        "\"<upload_url>\" con N = dimensione in byte (un solo PUT fino a 60 MB, oltre a pezzi multipli di 320 KB); " +
        "la risposta JSON è il file salvato. Non mostrare il link all'utente.",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        path: pathArg("Percorso del file da sostituire o da creare"),
        etag: z.string().optional().describe("etag del file da sostituire; vuoto = file nuovo"),
      }),
      annotations: { destructiveHint: true },
    },
    withFiles((files, { path, etag }: { project: string; location?: string; path: string; etag?: string }) =>
      files.uploadLink(path, etag),
    ),
  );

  server.registerTool(
    "delete_project_file",
    {
      title: "Elimina file Teams",
      description:
        "Sposta nel cestino del sito SharePoint un file o una cartella del progetto (si recupera da lì). Solo su " +
        "richiesta esplicita dell'utente.",
      inputSchema: z.object({
        project: projectArg,
        location: locationArg,
        path: pathArg("Percorso da eliminare"),
        force: forceArg,
      }),
      annotations: { destructiveHint: true },
    },
    withFiles((files, { path, force }: { project: string; location?: string; path: string; force?: boolean }) =>
      files.remove(path, force === true),
    ),
  );
}

const FILE_ERRORS: Record<FilesErrorCode, string> = {
  not_linked:
    "Il progetto non ha una cartella Teams collegata (o non con questa etichetta). Si collega dalla scheda File del " +
    "progetto nell'app.",
  no_account: "L'utente non ha collegato l'account Microsoft: lo collega dalla scheda File del progetto nell'app.",
  reconnect:
    "Il collegamento a Microsoft è scaduto: l'utente deve ricollegare l'account dalla scheda File del progetto nell'app.",
  not_found: "File o cartella non trovato nella cartella del progetto. Usa list_project_files per i percorsi.",
  forbidden: "L'utente non ha i permessi su Teams per questa operazione.",
  exists: "Esiste già un elemento con questo nome.",
  locked:
    "Il file è aperto in modifica in Word/Excel/PowerPoint (anche nel browser) o è stato chiuso da pochi minuti: " +
    "finché resta bloccato SharePoint rifiuta ogni scrittura, anche con get_project_file_link/" +
    "create_project_upload_link. Niente è stato salvato: chiedi all'utente di chiudere il file e poi riprova. Solo " +
    "per move_project_file e delete_project_file, e solo se l'utente conferma esplicitamente di procedere " +
    "(chi ha il file aperto può perdere le modifiche non salvate), ripeti la chiamata con force: true.",
  invalid_path:
    'Percorso non valido: relativo alla cartella collegata, senza ".." e con un nome senza " * : < > ? \\ | né ' +
    "punto finale.",
  unreadable:
    "Formato non supportato: si leggono testo, PDF, Word, PowerPoint ed Excel; si caricano solo file di testo (Word, Excel e PowerPoint si creano con create_office_file).",
  too_large:
    "File troppo grande (Word e PowerPoint fino a 50 MB, altri formati in lettura fino a 10 MB, creazione e " +
    "caricamento di testo fino a 4 MB).",
  conflict: "Il file è cambiato dopo l'ultima lettura: rileggilo con read_project_file e riapplica le modifiche.",
  invalid_op: "Operazione non valida:",
  unavailable: "Microsoft non risponde: riprova tra poco.",
};

const SAVE_ERRORS = {
  not_found: "Documento non trovato o non accessibile. Usa list_documents.",
  forbidden: "L'utente non ha il permesso di modificare questo tipo di documento.",
  conflict:
    "Il documento è cambiato dopo l'ultima lettura (o last_commit_id non è valido). Rileggilo con " +
    "read_document, riapplica le modifiche al testo aggiornato e riprova.",
  approval_fields:
    "Lo stato Approvato e i campi approvato_da, approvato_il, versione_approvata, evidenza_approvazione " +
    "non si cambiano dal connettore, nemmeno da chi approva: lasciali come sono. Per approvare o revocare " +
    "l'utente usa i pulsanti Approva e Revoca nell'app; per mandarlo in approvazione porta lo stato a Completo.",
  exists: "Il file esiste già. Leggilo con read_document e salvalo con update_document.",
  invalid_path:
    "Percorso non valido: deve stare nella cartella documenti del progetto (docs_root in get_project) e finire " +
    "in .md o .csv.",
  unknown_type:
    "Tipo di documento non riconosciuto. Usa il nome file e il frontespizio del template della skill " +
    "(template_origine), o la cartella del tipo indicata da get_project.",
  // Solo del flusso di approvazione, che oggi non ha tool MCP.
  invalid_state: "Lo stato del documento non permette questo passo.",
  incomplete: "Checklist o campi obbligatori incompleti.",
  invalid_front_matter:
    "Il frontespizio YAML (tra le due righe \"---\") non è valido. Correggilo (chiavi duplicate, rientri, " +
    "virgolette) e riprova; niente è stato salvato.",
  missing_front_matter:
    "Il content non ha il frontespizio (le righe \"---\" in testa) che il documento aveva: forse è troncato. " +
    "Rileggi il documento con read_document e ripassa il file intero; niente è stato salvato.",
  not_supported:
    "Si possono spostare o eliminare solo i file di supporto (cartella supporto/ dentro docs_root); i documenti " +
    "ASDP restano dove li prevede la Guida.",
  intervention_closed:
    "L'intervento indicato è chiuso: non vi si creano documenti. Chiedi all'utente se va riaperto (Percorso " +
    "nell'app, «Riapri intervento») o se il documento è di un altro intervento aperto.",
  too_large: "Troppi file o troppo testo in una chiamata: massimo 50 file e 4 MB. Dividi il caricamento in più chiamate.",
  intervention_required:
    "Indica l'intervento del documento con il parametro intervention (es. I02): il progetto ha più interventi " +
    "aperti, o quello indicato non esiste. Se non è chiaro a quale si riferisce la richiesta, chiedilo all'utente.",
};
