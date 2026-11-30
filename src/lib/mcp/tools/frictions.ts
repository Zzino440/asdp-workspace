import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { reportFriction } from "@/lib/frictions";
import { FRICTION_KINDS } from "@/lib/labels";
import { type ClientFor, failure, interventionArg, NOT_FOUND, projectId, projectInterventions, text, WRITE } from "../shared";

// Frizioni del framework: Claude le registra dopo la conferma dell'utente; il PM le rivede nell'app.
export function registerFrictionTools(server: McpServer, clientFor: ClientFor) {
  server.registerTool(
    "report_friction",
    {
      title: "Registra frizione",
      description:
        "Registra una frizione del framework nel progetto: un punto in cui il metodo, un template, un prompt o una " +
        "skill non ha retto (lacuna del framework) o non è stato seguito (errore di esecuzione). Usalo solo dopo aver " +
        "mostrato la riga all'utente e avuto la sua conferma. source: domanda se l'utente l'ha indicata rispondendo a " +
        "«Frizione in questo passo?», segnale se l'hai notata tu (es. un'assunzione per un input mancante). Scrivi il " +
        "fatto osservato, non un giudizio. Il PM la rivede nella scheda Frizioni del progetto.",
      inputSchema: z.object({
        project: z.string().describe("Codice del progetto, es. PFS"),
        intervention: interventionArg.describe("Codice dell'intervento, es. I02 (facoltativo)"),
        step: z.string().describe('Fase e passo, es. "Fase 1 · T1.4 pilastro attori" o "Fase 4 · gate G2"'),
        document_path: z.string().optional().describe("Percorso del documento coinvolto, es. asdp/analisi/T1.4.md"),
        what: z.string().describe("Cosa è successo: il fatto, non un giudizio"),
        cost: z.string().optional().describe("Costo: tempo perso, rifacimento, rischio (anche qualitativo)"),
        kind: z.enum(FRICTION_KINDS).optional().describe("lacuna_framework o errore_esecuzione, se è chiaro"),
        proposal: z.string().optional().describe("Proposta di miglioramento, se c'è"),
        source: z.enum(["domanda", "segnale"]),
      }),
      annotations: WRITE,
    },
    async ({ project, intervention, step, document_path, what, cost, kind, proposal, source }, ctx) => {
      const { supabase } = clientFor(ctx);
      const id = await projectId(supabase, project);
      if (!id) return failure(NOT_FOUND);
      let interventionId: string | null = null;
      if (intervention) {
        const found = (await projectInterventions(supabase, id)).find((i) => i.code === intervention);
        if (!found) return failure(`Intervento ${intervention} non trovato: usa get_project per vedere gli interventi.`);
        interventionId = found.id;
      }
      try {
        const frictionId = await reportFriction(supabase, {
          projectId: id,
          interventionId,
          step,
          documentPath: document_path,
          what,
          cost,
          kind,
          proposal,
          source,
        });
        return text({ id: frictionId, status: "aperta" });
      } catch {
        return failure("Frizione non registrata: serve essere membro del progetto e indicare passo e fatto.");
      }
    },
  );
}
