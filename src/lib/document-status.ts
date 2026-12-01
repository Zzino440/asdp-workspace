// Stato di un documento ASDP: regole pure lette da pagina del documento, Percorso, Dashboard e MCP,
// così dicono tutti la stessa cosa. Niente I/O: lo usano anche i componenti client.

import { romeDay } from "./time";

export const isDone = (d: { state: string | null }) => d.state === "Completo" || d.state === "Approvato";

// Passo del flusso di approvazione registrato in document_events (listReviews), dal più recente.
export type ReviewEvent = {
  path: string;
  kind: string | null;
  commit_id?: string | null;
  author_name: string;
  detail: string | null;
  created_at: string;
};

export const REVIEW_KINDS = ["complete", "approve", "request_changes", "revoke"] as const;

// Modifiche richieste: l'ultimo passo del flusso è «Richiede modifiche» e il documento è ancora In
// corso; il motivo di chi approva resta in vista finché non si segna di nuovo Completo.
export function changesRequested(state: string | null, lastReview: ReviewEvent | undefined) {
  return state === "In corso" && lastReview?.kind === "request_changes"
    ? { by: lastReview.author_name, reason: lastReview.detail ?? "", at: lastReview.created_at }
    : null;
}

// Passi del flusso di approvazione e stato da cui partono. Completo vale come «in approvazione».
// complete serve chi modifica il documento, gli altri chi lo approva. Il server (changeApproval) e
// i pulsanti della pagina usano la stessa tabella.
export type ApprovalStep = "complete" | "approve" | "request_changes" | "revoke";
export const APPROVAL_STEP_FROM: Record<ApprovalStep, string[]> = {
  complete: ["Da fare", "In corso"],
  approve: ["Completo"],
  request_changes: ["Completo"],
  revoke: ["Approvato"],
};

export function approvalSteps(state: string | null, can: { canEdit: boolean; canApprove: boolean }) {
  return (Object.keys(APPROVAL_STEP_FROM) as ApprovalStep[]).filter(
    (step) => APPROVAL_STEP_FROM[step].includes(state ?? "") && (step === "complete" ? can.canEdit : can.canApprove),
  );
}

const today = () => romeDay();

// Scaduto: scadenza (YYYY-MM-DD) passata e documento non ancora Completo o Approvato.
export const isOverdue = (deadline: string | null, state: string | null, on = today()) =>
  deadline !== null && /^\d{4}-\d{2}-\d{2}$/.test(deadline) && deadline < on && !isDone({ state });

// La T1.4 copia invariate le D[N] dei Requisiti Consolidati nei punti aperti: si rispondono lì.
export const questionsInherited = (typeCode: string | null) => typeCode === "T1.4";

type Level = "none" | "view" | "edit" | "approve";

// Cosa si può fare su un documento e cosa mostrarne. Flusso ASDP (stato, approvazione, D[N]) solo per
// i Markdown di un tipo con una skill: allegati, file di supporto e file non riconosciuti si leggono e
// si modificano e basta.
export function documentStatus(input: {
  state: string | null;
  deadline: string | null;
  typeCode: string | null;
  hasSkill: boolean;
  isMarkdown: boolean;
  frontMatterError: string | null;
  level: Level;
  lastReview: ReviewEvent | undefined;
}) {
  const inFlow = input.hasSkill && input.isMarkdown;
  const canEdit = input.isMarkdown && !input.frontMatterError && (input.level === "edit" || input.level === "approve");
  const canApprove = inFlow && input.level === "approve";
  const inherited = questionsInherited(input.typeCode);
  return {
    inFlow,
    canEdit,
    canApprove,
    approvalSteps: inFlow ? approvalSteps(input.state, { canEdit, canApprove }) : [],
    changesRequested: inFlow ? changesRequested(input.state, input.lastReview) : null,
    overdue: isOverdue(input.deadline, input.state),
    questionsInherited: inherited,
    // Le D[N] si rispondono nella pagina solo dove si modifica il documento e non sono copiate.
    answerable: inFlow && canEdit && !inherited,
  };
}
