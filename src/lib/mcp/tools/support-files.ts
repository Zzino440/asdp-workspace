import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { deleteDocument, DocumentError, moveDocument, uploadSupportFiles } from "@/lib/documents";
import { SUPPORT_FOLDER } from "@/lib/document-type";
import { SAVE_ERRORS } from "../errors";
import { type ClientFor, DELETE, failure, NOT_FOUND, projectId, text, WRITE } from "../shared";

// File di supporto (<docs_root>supporto/): caricamento, spostamento, eliminazione.
export function registerSupportFileTools(server: McpServer, clientFor: ClientFor) {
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
      annotations: WRITE,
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
      annotations: WRITE,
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
      annotations: DELETE,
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
}
