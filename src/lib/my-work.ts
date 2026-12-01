import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listToApprove } from "@/lib/documents";
import { derivePath, type NextStep, stepTurn } from "@/lib/percorso";
import { loadPathInput } from "@/lib/project-steps";
import { approverRoles, type StepTurn, turnOf, workerRoles } from "@/lib/turn";
import { sortGroups, type WorkDocInput, type WorkRow, type WorkStepInput, workRows } from "@/lib/work-rows";

// Dashboard «Tocca a me»: panoramica personale sugli interventi aperti dei progetti aperti di cui
// l'utente fa parte (un blocco per intervento).
// Tutto passa dal client dell'utente (RLS); "a chi tocca" segue src/lib/turn.ts. Le approvazioni
// restano in /approvazioni: qui solo il contatore.

// intervention: codice dell'intervento (null per i progetti senza interventi, prima della migrazione).
export type WorkProject = { id: string; code: string; name: string; intervention: string | null };
// Blocco di un intervento: dove si trova, prossimo passo, a chi tocca e le righe dell'utente (work-rows.ts).
export type WorkGroup = {
  project: WorkProject;
  phase: number;
  ready: number;
  expected: number;
  next: NextStep | null;
  turn: StepTurn | null;
  rows: WorkRow[];
};

const DEADLINE_DAYS = 7;

export async function myWork(supabase: SupabaseClient, userId: string) {
  const { data: memberships } = await supabase
    .from("project_members")
    .select("projects(id, code, name, status, current_phase)")
    .eq("user_id", userId);
  // Relazione molti-a-uno: PostgREST restituisce un oggetto, i tipi non generati un array.
  type Row = Omit<WorkProject, "intervention"> & { status: string; current_phase: number };
  const projects = (memberships ?? [])
    .map((m) => m.projects as unknown as Row | null)
    .filter((p): p is Row => p !== null && p.status !== "chiuso")
    .sort((a, b) => a.name.localeCompare(b.name));
  // Un caricamento per progetto, per tutti i suoi interventi.
  const [inputs, toApprove] = await Promise.all([
    Promise.all(projects.map((p) => loadPathInput(supabase, p.id))),
    listToApprove(supabase),
  ]);
  // Una voce per intervento aperto; un progetto senza interventi vale come uno solo.
  const entries = projects.flatMap((p, i) => {
    const input = inputs[i];
    const codes = input.interventions.length === 0 ? [null] : input.interventions.filter((x) => x.status === "aperto").map((x) => x.code);
    return codes.map((code) => ({
      project: { id: p.id, code: p.code, name: p.name, intervention: code } as WorkProject,
      input,
      path: derivePath(input, { intervention: code ?? undefined, userId }),
    }));
  });

  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + DEADLINE_DAYS * 86_400_000).toISOString().slice(0, 10);

  // I documenti di prodotto compaiono in ogni intervento: nei blocchi una volta sola, come il passo
  // che li crea o li completa (la revisione invece è un passo di ogni intervento).
  const seen = new Set<string>();
  const groups: WorkGroup[] = entries.map(({ project, input, path }) => {
    const { mapTypes, open, next, phase, progress, turn } = path;
    const { members, permissions } = input;

    // I passi aperti che l'utente può fare subito (senza prerequisiti mancanti), nell'ordine del percorso.
    const steps: WorkStepInput[] = [];
    for (const step of open) {
      if (step.missing.length > 0 || !stepTurn(input, step, userId).mine) continue;
      if (!step.review && mapTypes.find((t) => t.code === step.code)?.scope === "prodotto") {
        // Il prossimo passo dell'intervento resta comunque nel suo blocco.
        const key = `${project.id}/passo/${step.code}`;
        if (seen.has(key) && step !== next) continue;
        seen.add(key);
      }
      const kind = step === next ? "next" : step.phase < phase ? "behind" : step.phase > phase ? "ahead" : "current";
      steps.push({ step, kind });
    }

    const docs: WorkDocInput[] = [];
    for (const type of mapTypes) {
      if (!turnOf(members, workerRoles(permissions, type.code), userId).mine) continue;
      for (const doc of type.docs) {
        if (seen.has(`${project.id}/${doc.path}`)) continue;
        seen.add(`${project.id}/${doc.path}`);
        const approvers = doc.state === "Completo" ? turnOf(members, approverRoles(permissions, type.code), userId) : null;
        docs.push({ typeName: type.name, phase: type.phase, doc, approvers });
      }
    }

    return { project, phase, ready: progress.ready, expected: progress.expected, next, turn, rows: workRows(steps, docs, today, soon) };
  });

  // projects: progetti aperti dell'utente, anche se hanno tutti gli interventi chiusi.
  return { groups: sortGroups(groups), toApprove: toApprove.length, projects: projects.length };
}
