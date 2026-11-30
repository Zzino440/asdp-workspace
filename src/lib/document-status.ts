// Stato di un documento ASDP: regole pure lette da pagina del documento, Percorso, Dashboard e MCP,
// così dicono tutti la stessa cosa. Niente I/O: lo usano anche i componenti client.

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
