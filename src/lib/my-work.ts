import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { listToApprove } from "@/lib/documents";
import type { AsdpRole } from "@/lib/labels";
import { isDone, phaseProgress } from "@/lib/phase-progress";
import { type MapDoc, nextStep, type NextStep, projectSteps } from "@/lib/project-steps";
import { statusOf } from "@/lib/questions";
import { approverRoles, type StepTurn, type TeamMember, turnOf, workerRoles } from "@/lib/turn";

// Dashboard «Tocca a me»: panoramica personale sugli interventi aperti dei progetti aperti di cui
// l'utente fa parte (una riga per intervento).
// Tutto passa dal client dell'utente (RLS); "a chi tocca" segue src/lib/turn.ts. Le approvazioni
// restano in /approvazioni: qui solo il contatore.

// intervention: codice dell'intervento (null per i progetti senza interventi, prima della migrazione).
export type WorkProject = { id: string; code: string; name: string; intervention: string | null };
export type WorkDoc = { project: WorkProject; typeName: string; doc: MapDoc };
// Passo che l'utente può fare subito: il prossimo, un arretrato, un altro della fase attuale o uno da anticipare.
export type WorkStep = { project: WorkProject; step: NextStep; kind: "next" | "behind" | "current" | "ahead" };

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
  const ids = projects.map((p) => p.id);
  const { data: interventions } = await supabase
    .from("interventions")
    .select("project_id, code, status, current_phase")
    .in("project_id", ids)
    .order("code");
  // Una voce per intervento aperto; un progetto senza interventi vale come uno solo.
  const entries = projects.flatMap((p): { project: WorkProject; phase: number }[] => {
    const own = (interventions ?? []).filter((i) => i.project_id === p.id);
    if (own.length === 0) return [{ project: { id: p.id, code: p.code, name: p.name, intervention: null }, phase: p.current_phase }];
    return own
      .filter((i) => i.status === "aperto")
      .map((i) => ({ project: { id: p.id, code: p.code, name: p.name, intervention: i.code as string }, phase: i.current_phase as number }));
  });

  const [{ data: team }, { data: permissions }, toApprove, steps] = await Promise.all([
    supabase.from("project_members").select("project_id, user_id, roles, profiles(full_name, email)").in("project_id", ids),
    supabase.from("role_permissions").select("role, document_type, level").in("level", ["edit", "approve"]),
    listToApprove(supabase),
    Promise.all(entries.map((e) => projectSteps(supabase, e.project.id, e.project.intervention ?? undefined))),
  ]);
  const membersOf = (projectId: string): TeamMember[] =>
    (team ?? [])
      .filter((m) => m.project_id === projectId)
      .map((m) => {
        const profile = m.profiles as unknown as { full_name: string; email: string } | null;
        return { user_id: m.user_id, roles: m.roles as AsdpRole[], name: profile?.full_name || profile?.email || "" };
      });

  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + DEADLINE_DAYS * 86_400_000).toISOString().slice(0, 10);

  const overview: { project: WorkProject; phase: number; ready: number; expected: number; next: NextStep | null; turn: StepTurn | null }[] = [];
  const mine: WorkStep[] = [];
  const changesRequested: WorkDoc[] = [];
  // Miei documenti con domande D[N] da chiudere (aperte, da correggere o con risposta da applicare).
  const questions: WorkDoc[] = [];
  const waiting: (WorkDoc & { approvers: StepTurn })[] = [];
  const deadlines: (WorkDoc & { overdue: boolean })[] = [];

  // I documenti di prodotto compaiono in ogni intervento: nelle liste una volta sola.
  const seen = new Set<string>();
  entries.forEach(({ project, phase }, i) => {
    const { mapTypes, features, open } = steps[i];
    const members = membersOf(project.id);
    const { next } = nextStep(open, phase);
    const { ready, expected } = phaseProgress(mapTypes, features, phase);
    overview.push({
      project,
      phase,
      ready,
      expected,
      next,
      // La revisione di un documento di prodotto tocca a chi lo approva (come nel Percorso).
      turn: next
        ? turnOf(members, (next.review ? approverRoles : workerRoles)(permissions ?? [], next.code), userId)
        : null,
    });

    // «Tocca a te»: i passi aperti che l'utente può fare subito (senza prerequisiti mancanti), il prossimo per primo.
    for (const step of [...open].sort((a, b) => Number(b === next) - Number(a === next))) {
      const roles = (step.review ? approverRoles : workerRoles)(permissions ?? [], step.code);
      if (step.missing.length > 0 || !turnOf(members, roles, userId).mine) continue;
      const kind = step === next ? "next" : step.phase < phase ? "behind" : step.phase > phase ? "ahead" : "current";
      mine.push({ project, step, kind });
    }

    for (const type of mapTypes) {
      if (!turnOf(members, workerRoles(permissions ?? [], type.code), userId).mine) continue;
      for (const doc of type.docs) {
        if (seen.has(`${project.id}/${doc.path}`)) continue;
        seen.add(`${project.id}/${doc.path}`);
        const item = { project, typeName: type.name, doc };
        if (doc.changesRequested) changesRequested.push(item);
        // Le D[N] della T1.4 sono copie di quelle dei Requisiti Consolidati: si rispondono lì.
        if (type.code !== "T1.4" && doc.questions.some((q) => statusOf(q) !== "rimandata")) questions.push(item);
        if (doc.state === "Completo")
          waiting.push({ ...item, approvers: turnOf(members, approverRoles(permissions ?? [], type.code), userId) });
        if (!isDone(doc) && doc.deadline && doc.deadline <= soon) deadlines.push({ ...item, overdue: doc.deadline < today });
      }
    }
  });
  deadlines.sort((a, b) => a.doc.deadline!.localeCompare(b.doc.deadline!));

  // projects: progetti aperti dell'utente, anche se hanno tutti gli interventi chiusi.
  return { overview, mine, changesRequested, questions, waiting, deadlines, toApprove: toApprove.length, projects: projects.length };
}
