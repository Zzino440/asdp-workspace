import { isDone, isOverdue, questionsInherited } from "./document-status";
import type { MapDoc, NextStep } from "./percorso";
import { statusOf } from "./questions";
import type { StepTurn } from "./turn";

// Righe di un blocco della Dashboard: per un intervento, i passi che l'utente può fare subito e i suoi
// documenti che chiedono attenzione, una riga per documento. Regole pure: i dati li prepara myWork.

// Passo che l'utente può fare subito: il prossimo, un arretrato, un altro della fase attuale o uno da anticipare.
export type StepKind = "next" | "behind" | "current" | "ahead";
export type WorkStepInput = { step: NextStep; kind: StepKind };
// approvers: chi approva, per un documento Completo.
export type WorkDocInput = { typeName: string; phase: number; doc: MapDoc; approvers: StepTurn | null };

export type WorkRow = {
  key: string;
  // Passo fattibile ora; null per un documento che non lo è (in attesa, solo domande, solo scadenza).
  step: NextStep | null;
  kind: StepKind | null;
  typeName: string;
  phase: number;
  doc: MapDoc | null;
  // D[N] da chiudere: aperte, da correggere o con una risposta da applicare.
  questions: boolean;
  approvers: StepTurn | null;
  // Scadenza passata o entro `soon`, e se è passata.
  deadline: string | null;
  overdue: boolean;
  // Sempre in vista, mai dentro «Altri N»: modifiche richieste o scadenza passata.
  pinned: boolean;
};

// Ordine nel blocco: la prima riga è quella in evidenza.
export function rowRank(row: WorkRow) {
  if (row.doc?.changesRequested) return 0;
  if (row.kind === "next") return 1;
  if (row.overdue) return 2;
  if (row.kind === "current") return 3;
  if (row.kind === null && row.questions) return 4;
  if (row.kind === "ahead") return 5;
  if (row.kind === "behind") return 6;
  return 7;
}

// Una riga senza azione per l'utente: documento in attesa di approvazione o con la sola scadenza vicina.
const IDLE_RANK = 7;
export const isActionable = (row: WorkRow) => rowRank(row) < IDLE_RANK;

export function workRows(steps: WorkStepInput[], docs: WorkDocInput[], today: string, soon: string): WorkRow[] {
  const signals = (doc: MapDoc | null, typeCode: string | null) => {
    // Le D[N] della T1.4 sono copie di quelle dei Requisiti Consolidati: si rispondono lì.
    const questions = Boolean(doc) && !questionsInherited(typeCode) && doc!.questions.some((q) => statusOf(q) !== "rimandata");
    const deadline = doc && !isDone(doc) && doc.deadline && doc.deadline <= soon ? doc.deadline : null;
    const overdue = Boolean(doc) && isOverdue(doc!.deadline, doc!.state, today);
    return { questions, deadline, overdue, pinned: Boolean(doc?.changesRequested) || overdue };
  };

  const rows: WorkRow[] = steps.map(({ step, kind }) => ({
    key: step.doc?.path ?? `${step.code}/${step.feature ?? ""}`,
    step,
    kind,
    typeName: step.name,
    phase: step.phase,
    doc: step.doc,
    approvers: null,
    ...signals(step.doc, step.code),
  }));
  const taken = new Set(rows.map((r) => r.key));
  for (const { typeName, phase, doc, approvers } of docs) {
    if (taken.has(doc.path)) continue;
    const s = signals(doc, doc.typeCode);
    if (!doc.changesRequested && !s.questions && !s.deadline && !approvers) continue;
    rows.push({ key: doc.path, step: null, kind: null, typeName, phase, doc, approvers, ...s });
  }
  // Ordinamento stabile: a parità resta l'ordine del percorso.
  return rows.sort((a, b) => rowRank(a) - rowRank(b));
}

// Documento Completo che aspetta chi approva: non è lavoro dell'utente, va tra le attese.
export const isWaiting = (row: WorkRow) => !isActionable(row) && row.approvers !== null;

// Righe in vista di un gruppo (la prima, quelle sempre in vista, poi le altre fino a max) e righe
// dietro «Altri N».
export function splitRows(rows: WorkRow[], max = 3) {
  const shown: WorkRow[] = [];
  const hidden: WorkRow[] = [];
  rows.forEach((row, i) => (i === 0 || row.pinned || shown.length < max ? shown : hidden).push(row));
  return { shown, hidden };
}

// Attività recente: l'evento più recente di ogni documento (eventi già dal più recente).
export function latestPerDocument<E extends { project_id: string; path: string }>(events: E[], limit: number) {
  const seen = new Set<string>();
  return events
    .filter((e) => {
      const key = `${e.project_id}/${e.path}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

// Blocchi con qualcosa da fare per primi, per urgenza della prima riga; a parità, nome del progetto.
export function sortGroups<T extends { project: { name: string; intervention: string | null }; rows: WorkRow[] }>(groups: T[]) {
  const rank = (g: T) => (g.rows[0] ? rowRank(g.rows[0]) : IDLE_RANK + 1);
  return [...groups].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      a.project.name.localeCompare(b.project.name) ||
      (a.project.intervention ?? "").localeCompare(b.project.intervention ?? ""),
  );
}
