import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { myWork } from "@/lib/my-work";
import { stepTitle } from "@/lib/percorso";
import type { StepTurn } from "@/lib/turn";
import { appUrl, type ClientFor, READ, text } from "../shared";

// «Tocca a me» della Dashboard per Claude: stessa fonte (src/lib/my-work.ts), con i link all'app.
const people = (turn: StepTurn | null) => (turn ? { people: turn.people, roles: turn.roles } : null);

export function registerMyWorkTools(server: McpServer, clientFor: ClientFor) {
  server.registerTool(
    "get_my_work",
    {
      title: "Cosa devo fare",
      description:
        "Il lavoro dell'utente su tutti i suoi progetti aperti, come la Dashboard «Tocca a me» dell'app: per ogni " +
        "intervento aperto con qualcosa per lui, fase, avanzamento (ready/expected) e todo, cioè i passi da fare " +
        "(kind next = prossimo passo, current = della fase attuale, behind = rimasto indietro, ahead = anticipabile; " +
        "con skill da lanciare) e i suoi documenti da chiudere (changes_requested, D[N] da chiudere, scadenza vicina " +
        "o passata). waiting: interventi o documenti in attesa di altri (waiting_for). to_approve: quanti documenti " +
        "aspettano la sua approvazione. Ogni voce ha url, il link alla pagina nell'app.",
      inputSchema: z.object({}),
      annotations: READ,
    },
    async (_args, ctx) => {
      const { supabase, userId } = clientFor(ctx);
      const work = await myWork(supabase, userId);
      const projectOf = (p: { id: string; code: string; name: string; intervention: string | null }) => ({
        project: p.code,
        name: p.name,
        intervention: p.intervention,
      });
      return text({
        groups: work.groups.map((g) => ({
          ...projectOf(g.project),
          phase: g.phase,
          ready: g.ready,
          expected: g.expected,
          url: appUrl(`/progetti/${g.project.id}`),
          todo: g.rows.map((r) => ({
            title: r.step ? stepTitle(r.step) : (r.doc?.title ?? r.typeName),
            kind: r.kind,
            skill: r.step?.skill ?? null,
            document: r.doc ? { path: r.doc.path, state: r.doc.state } : null,
            changes_requested: r.doc?.changesRequested ?? null,
            open_questions: r.questions,
            deadline: r.deadline,
            overdue: r.overdue,
            url: appUrl(r.doc?.href ?? `/progetti/${g.project.id}`),
          })),
        })),
        waiting: work.waiting.map((w) => ({
          ...projectOf(w.project),
          title: w.doc ? w.doc.title : w.next ? stepTitle(w.next) : "Percorso completo",
          document: w.doc ? { path: w.doc.path, state: w.doc.state } : null,
          waiting_for: people(w.turn),
          url: appUrl(w.doc?.href ?? `/progetti/${w.project.id}`),
        })),
        to_approve: { count: work.toApprove, url: appUrl("/approvazioni") },
      });
    },
  );
}
