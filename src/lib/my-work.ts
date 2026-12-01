import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listToApprove } from "@/lib/documents";
import { derivePath, type MapDoc, type NextStep, stepTurn } from "@/lib/percorso";
import { loadPathInput } from "@/lib/project-steps";
import { approverRoles, type StepTurn, turnOf, workerRoles } from "@/lib/turn";
import {
  isWaiting,
  latestPerDocument,
  sortGroups,
  type WorkDocInput,
  type WorkRow,
  type WorkStepInput,
  workRows,
} from "@/lib/work-rows";

// Dashboard «Tocca a me»: panoramica personale sugli interventi aperti dei progetti aperti di cui
// l'utente fa parte: cosa può fare lui (un gruppo per intervento), cosa aspetta altri e cosa è
// successo di recente ai documenti.
// Tutto passa dal client dell'utente (RLS); "a chi tocca" segue src/lib/turn.ts. Le approvazioni
// restano in /approvazioni: qui solo il contatore.

// intervention: codice dell'intervento (null per i progetti senza interventi, prima della migrazione).
export type WorkProject = { id: string; code: string; name: string; intervention: string | null };
// Gruppo di un intervento: dove si trova, prossimo passo, a chi tocca e le righe dell'utente (work-rows.ts).
export type WorkGroup = {
  project: WorkProject;
  phase: number;
  ready: number;
  expected: number;
  next: NextStep | null;
  turn: StepTurn | null;
  rows: WorkRow[];
};
// Attesa: un intervento senza niente per l'utente (next e a chi tocca; senza next il percorso è
// completo) oppure un suo documento Completo (doc e chi lo approva).
export type WaitingItem = {
  key: string;
  project: WorkProject;
  phase: number;
  next: NextStep | null;
  doc: MapDoc | null;
  typeName: string | null;
  turn: StepTurn | null;
};
// Ultimo evento di un documento ASDP dei progetti dell'utente.
export type ActivityItem = {
  key: string;
  project: WorkProject;
  doc: MapDoc;
  typeName: string;
  kind: string | null;
  author: string;
  mine: boolean;
  at: string;
};

const DEADLINE_DAYS = 7;
// Eventi letti per trovare gli ultimi ACTIVITY_SHOWN documenti toccati (più salvataggi dello stesso
// documento contano una volta).
const ACTIVITY_READ = 30;
const ACTIVITY_SHOWN = 5;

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
  const [inputs, toApprove, { data: events }] = await Promise.all([
    Promise.all(projects.map((p) => loadPathInput(supabase, p.id))),
    listToApprove(supabase),
    supabase
      .from("document_events")
      .select("project_id, path, author_id, author_name, kind, created_at")
      .in("project_id", projects.map((p) => p.id))
      .neq("document_type", "SUPPORTO")
      .order("created_at", { ascending: false })
      .limit(ACTIVITY_READ),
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

  // I documenti di prodotto compaiono in ogni intervento: nei gruppi una volta sola, come il passo
  // che li crea o li completa (la revisione invece è un passo di ogni intervento).
  const seen = new Set<string>();
  // Documenti del Percorso per progetto e path: titolo e link delle voci di attività.
  const index = new Map<string, { project: WorkProject; doc: MapDoc; typeName: string }>();
  const groups: WorkGroup[] = entries.map(({ project, input, path }) => {
    const { mapTypes, open, next, phase, progress, turn } = path;
    const { members, permissions } = input;

    // I passi aperti che l'utente può fare subito (senza prerequisiti mancanti), nell'ordine del percorso.
    const steps: WorkStepInput[] = [];
    for (const step of open) {
      if (step.missing.length > 0 || !stepTurn(input, step, userId).mine) continue;
      if (!step.review && mapTypes.find((t) => t.code === step.code)?.scope === "prodotto") {
        // Il prossimo passo dell'intervento resta comunque nel suo gruppo.
        const key = `${project.id}/passo/${step.code}`;
        if (seen.has(key) && step !== next) continue;
        seen.add(key);
      }
      const kind = step === next ? "next" : step.phase < phase ? "behind" : step.phase > phase ? "ahead" : "current";
      steps.push({ step, kind });
    }

    const docs: WorkDocInput[] = [];
    for (const type of mapTypes) {
      for (const doc of type.docs) {
        const key = `${project.id}/${doc.path}`;
        if (!index.has(key)) index.set(key, { project, doc, typeName: type.name });
      }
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

  const sorted = sortGroups(groups);
  const waiting: WaitingItem[] = sorted.flatMap(({ project, phase, next, turn, rows }) => [
    ...(rows.every(isWaiting)
      ? [{ key: `${project.id}/${project.intervention}`, project, phase, next, doc: null, typeName: null, turn }]
      : []),
    ...rows
      .filter(isWaiting)
      .map((r) => ({ key: `${project.id}/${r.key}`, project, phase, next: null, doc: r.doc, typeName: r.typeName, turn: r.approvers })),
  ]);

  type EventRow = { project_id: string; path: string; author_id: string | null; author_name: string; kind: string | null; created_at: string };
  const activity: ActivityItem[] = latestPerDocument(
    ((events ?? []) as EventRow[]).filter((e) => index.has(`${e.project_id}/${e.path}`)),
    ACTIVITY_SHOWN,
  ).map((e) => ({
    ...index.get(`${e.project_id}/${e.path}`)!,
    key: `${e.project_id}/${e.path}`,
    kind: e.kind,
    author: e.author_name,
    mine: e.author_id === userId,
    at: e.created_at,
  }));

  return {
    // Solo i gruppi con qualcosa per l'utente, senza le righe in attesa di chi approva.
    groups: sorted.map((g) => ({ ...g, rows: g.rows.filter((r) => !isWaiting(r)) })).filter((g) => g.rows.length > 0),
    waiting,
    activity,
    toApprove: toApprove.length,
    // Interventi aperti e progetti aperti dell'utente (anche con tutti gli interventi chiusi).
    interventions: groups.length,
    projects: projects.length,
  };
}
