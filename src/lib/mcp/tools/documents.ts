import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { answerQuestion, createDocument, DocumentError, INDEX_STALE_WARNING, listReviews, listVersions, readDocument, saveDocument } from "@/lib/documents";
import { changesRequested } from "@/lib/document-status";
import { optionIndex, optionsOf, questionsOf } from "@/lib/questions";
import { derivePath } from "@/lib/percorso";
import { loadPathInput } from "@/lib/project-steps";
import { SAVE_ERRORS } from "../errors";
import {
  documentUrl,
  type ClientFor,
  commitMessage,
  docInfo,
  failure,
  interventionArg,
  NOT_FOUND,
  projectId,
  projectInterventions,
  READ,
  text,
  WRITE,
} from "../shared";

// Documenti ASDP su GitLab: elenco, lettura, storico, creazione e salvataggio.
export function registerDocumentTools(server: McpServer, clientFor: ClientFor) {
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
      annotations: READ,
    },
    async ({ project, intervention }, ctx) => {
      const { supabase } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      const input = await loadPathInput(supabase, id);
      const { interventions } = input;
      if (intervention && !interventions.some((i) => i.code === intervention))
        return failure(`Intervento ${intervention} non trovato: usa list_projects per vedere gli interventi del progetto.`);
      const codes = intervention ? [intervention] : interventions.length > 0 ? interventions.map((i) => i.code) : [undefined];
      const all = codes.map((code) => derivePath(input, { intervention: code }));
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
    "read_document",
    {
      title: "Leggi documento",
      description:
        "Legge un documento ASDP. content è il testo esatto del file (frontespizio YAML + Markdown): per " +
        "modificarlo cambia solo le parti necessarie di content e passalo intero a update_document con " +
        "last_commit_id, così il resto del file resta identico. front_matter è il frontespizio già letto, " +
        "solo per consultazione. state è lo stato del documento (frontespizio) e changes_requested, se c'è, chi ha " +
        "chiesto modifiche e perché (documento tornato In corso): partire da lì quando lo aggiorni. questions sono " +
        "le domande D[N] del testo con il loro status (vedi le istruzioni del server): guardalo prima di toccare un " +
        "blocco D[N].",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        path: z.string().describe("Percorso nella repo documenti, come restituito da list_documents"),
      }),
      annotations: READ,
    },
    async ({ project, path }, ctx) => {
      const { supabase } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      const [document, reviews] = await Promise.all([readDocument(supabase, id, path), listReviews(supabase, id, path)]);
      if (!document) return failure("Documento non trovato o non accessibile. Usa list_documents.");
      const state = document.frontMatter.stato ? String(document.frontMatter.stato) : null;
      return text({
        path: document.path,
        type: document.documentType,
        state,
        changes_requested: changesRequested(state, reviews[0]),
        last_commit_id: document.lastCommitId,
        front_matter: document.frontMatter,
        // Solo se il YAML non è valido: va corretto prima di salvare.
        ...(document.frontMatterError && { front_matter_error: document.frontMatterError }),
        questions: questionsOf(document.body ?? ""),
        url: documentUrl(id, document.path),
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
      annotations: READ,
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
      annotations: WRITE,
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
          url: documentUrl(id, created.path),
          ...(created.indexStale && { warning: INDEX_STALE_WARNING }),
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
      annotations: WRITE,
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
        return text({
          saved: true,
          path,
          last_commit_id: saved.lastCommitId,
          url: documentUrl(id, path),
          ...(saved.indexStale && { warning: INDEX_STALE_WARNING }),
        });
      } catch (e) {
        if (!(e instanceof DocumentError)) throw e;
        return failure(SAVE_ERRORS[e.code]);
      }
    },
  );

  server.registerTool(
    "answer_question",
    {
      title: "Rispondi a una domanda D[N]",
      description:
        "Risponde a una domanda D[N] di un documento come «Rispondi» nell'app: spunta una sola opzione (e toglie la " +
        "spunta alle altre) con un commit a nome dell'utente, senza riscrivere il documento. Usalo solo con la " +
        "risposta che ha dato l'utente, mai con una tua. option è il testo dell'opzione come appare nel documento " +
        "(senza «- [ ]»); per «Altro:» passa anche other con la risposta. Dopo, la domanda ha status da_applicare: " +
        "la risposta va applicata rilanciando la skill sul documento. Nella T1.4 le D[N] sono copie: si rispondono " +
        "nei Requisiti Consolidati (P1.3) dello stesso intervento.",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        path: z.string().describe("Percorso nella repo documenti"),
        question: z.string().regex(/^D\d+$/).describe("Id della domanda, es. D3"),
        option: z.string().min(1).describe("Testo dell'opzione scelta, come nel documento"),
        other: z.string().max(500).optional().describe("Risposta libera, solo per l'opzione «Altro:»"),
        last_commit_id: z.string().describe("last_commit_id restituito da read_document"),
      }),
      annotations: WRITE,
    },
    async ({ project, path, question, option, other, last_commit_id }, ctx) => {
      const { supabase, userId } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      const document = await readDocument(supabase, id, path);
      if (!document) return failure(SAVE_ERRORS.not_found);
      const options = optionsOf(document.content, question);
      if (options.length === 0) return failure(`La domanda ${question} non c'è nel documento o non ha opzioni da spuntare.`);
      const index = optionIndex(options, option);
      if (index < 0) return failure(`Opzione non trovata. Le opzioni di ${question} sono: ${options.map((o) => `«${o}»`).join(", ")}.`);
      try {
        const saved = await answerQuestion(supabase, {
          projectId: id,
          path,
          lastCommitId: last_commit_id,
          questionId: question,
          option: index,
          other,
          via: "mcp",
          userId,
        });
        return text({
          answered: true,
          question,
          option: options[index],
          last_commit_id: saved.lastCommitId,
          url: documentUrl(id, path),
          ...(saved.indexStale && { warning: INDEX_STALE_WARNING }),
        });
      } catch (e) {
        if (!(e instanceof DocumentError)) throw e;
        if (e.code === "not_supported")
          return failure("Nella T1.4 le D[N] sono copie: rispondi alla stessa domanda nei Requisiti Consolidati (P1.3) dello stesso intervento.");
        if (e.code === "incomplete") return failure("Per l'opzione «Altro:» serve la risposta in other.");
        return failure(SAVE_ERRORS[e.code]);
      }
    },
  );
}
