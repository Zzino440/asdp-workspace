import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { reportBug } from "@/lib/bug-reports";
import { appUrl, type ClientFor, failure, NOT_FOUND, projectId, text, WRITE } from "../shared";

// Segnalazioni di problemi dell'app: Claude le invia dopo la conferma dell'utente; l'admin le gestisce nell'app.
export function registerBugReportTools(server: McpServer, clientFor: ClientFor) {
  server.registerTool(
    "report_bug",
    {
      title: "Segnala un problema dell'app",
      description:
        "Segnala a chi amministra ASDP Workspace un problema dell'app o di questo connettore: un errore, un tool " +
        "che fallisce o risponde in modo sbagliato, una pagina che non si carica. Non è per il metodo ASDP " +
        "(template, skill, passi): per quello usa report_friction. Usalo solo dopo aver mostrato il testo " +
        "all'utente e avuto la sua conferma. Scrivi il fatto osservato; non mettere dati del cliente né segreti. " +
        "L'utente segue stato e risposta nella pagina Segnalazioni dell'app.",
      inputSchema: z.object({
        what: z.string().describe("Cosa è successo: cosa si stava facendo, cosa ci si aspettava, cosa si è visto"),
        context: z
          .string()
          .optional()
          .describe("Dove è successo: tool chiamato e messaggio d'errore, o pagina dell'app"),
        project: z.string().optional().describe("Codice del progetto coinvolto, es. PFS (facoltativo)"),
      }),
      annotations: WRITE,
    },
    async ({ what, context, project }, ctx) => {
      const { supabase } = clientFor(ctx);
      let id: string | undefined;
      if (project) {
        id = await projectId(supabase, project);
        if (!id) return failure(NOT_FOUND);
      }
      try {
        const bugId = await reportBug(supabase, {
          what: context ? `${what}\n\nContesto: ${context}` : what,
          projectId: id,
          source: "mcp",
        });
        return text({ id: bugId, status: "nuova", url: appUrl("/segnalazioni") });
      } catch {
        return failure("Segnalazione non inviata: indica cosa è successo.");
      }
    },
  );
}
