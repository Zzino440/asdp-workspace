import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { ExcelOperation } from "@/lib/office/excel";
import type { PowerPointOperation } from "@/lib/office/powerpoint";
import type { WordOperation } from "@/lib/office/word";
import { FilesError, projectFiles, type OfficeContent } from "@/lib/project-files";
import { FILE_ERRORS } from "../errors";
import { type ClientFor, DELETE, failure, NOT_FOUND, projectId, READ, text, WRITE } from "../shared";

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

export function registerFileTools(server: McpServer, clientFor: ClientFor) {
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
      annotations: READ,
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
      annotations: READ,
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
      annotations: READ,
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
      annotations: WRITE,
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
      annotations: WRITE,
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
      annotations: WRITE,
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
      annotations: WRITE,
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
      annotations: WRITE,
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
      annotations: WRITE,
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
      annotations: WRITE,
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
      annotations: WRITE,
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
      annotations: READ,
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
      annotations: WRITE,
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
      annotations: DELETE,
    },
    withFiles((files, { path, force }: { project: string; location?: string; path: string; force?: boolean }) =>
      files.remove(path, force === true),
    ),
  );
}
