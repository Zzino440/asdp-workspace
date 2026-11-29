import { approverRoles, type Permission, type TeamMember, turnOf, workerRoles } from "./turn";

// Notifiche nell'app, calcolate in lettura dagli eventi dei documenti (document_events). Il tipo
// (kind) lo scrive il service layer (src/lib/documents/index.ts): changeApproval, answerQuestion e,
// per i salvataggi normali che portano a Completo o da Completo a In corso, workflowKind (anche
// via MCP). I push diretti su GitLab non ne hanno. I destinatari seguono «a chi tocca»
// (src/lib/turn.ts): un documento Completo va a chi lo approva, il resto a chi ci lavora; i propri
// eventi non si notificano mai. Il filtro dice solo cosa interessa all'utente: la visibilità
// degli eventi la decide la RLS.

export type NotificationKind = "complete" | "approve" | "request_changes" | "revoke" | "answer";

// Passo del flusso ricavato dal cambio di stato di un salvataggio normale (skill via MCP, editor):
// «Segna come completo» e «Richiedi modifiche» fatti a mano notificano come dai pulsanti dell'app.
// Approvazione e revoca no: passano solo da changeApproval. Il permesso (request_changes solo da chi
// approva) lo controlla saveDocument.
export function workflowKind(before: unknown, after: unknown): NotificationKind | undefined {
  if (after === "Completo" && before !== "Completo") return "complete";
  if (before === "Completo" && (after === "In corso" || after === "Da fare")) return "request_changes";
  return undefined;
}

export const NOTIFICATION_LABELS: Record<NotificationKind, string> = {
  complete: "Da approvare",
  approve: "Approvato",
  request_changes: "Modifiche richieste",
  revoke: "Approvazione revocata",
  answer: "D[N] risposta",
};

export type DocumentEvent = {
  project_id: string;
  path: string;
  document_type: string | null;
  author_id: string | null;
  author_name: string;
  kind: NotificationKind | null;
  title: string;
  detail: string | null;
  created_at: string;
};

export type Notification<E extends DocumentEvent = DocumentEvent> = E & { kind: NotificationKind };

// Nuova o letta: vince l'ultima azione tra l'evento, il "letto fino a" (Segna tutte come lette),
// l'apertura del documento e il segno manuale sulla notifica. A parità di data conta come letta.
export function isUnread(
  createdAt: string,
  reads: { readAt: string | null; documentReadAt: string | null; mark: { unread: boolean; marked_at: string } | null },
): boolean {
  const time = (d: string | null) => (d ? new Date(d).getTime() : -Infinity);
  const read = Math.max(time(reads.readAt), time(reads.documentReadAt));
  // Un segno è sempre successivo al suo evento: se è anche l'ultima lettura, decide lui.
  if (reads.mark && time(reads.mark.marked_at) > read) return reads.mark.unread;
  return time(createdAt) > read;
}

export function notificationsFor<E extends DocumentEvent>(
  events: E[],
  membersOf: (projectId: string) => TeamMember[],
  permissions: Permission[],
  userId: string,
): Notification<E>[] {
  const result: Notification<E>[] = [];
  for (const event of events) {
    const { kind } = event;
    // Le conferme dei documenti di prodotto (kind 'confirm') non sono notifiche.
    if (!kind || !(kind in NOTIFICATION_LABELS) || !event.document_type || event.author_id === userId) continue;
    const roles =
      kind === "complete"
        ? approverRoles(permissions, event.document_type)
        : workerRoles(permissions, event.document_type);
    if (turnOf(membersOf(event.project_id), roles, userId).mine) result.push({ ...event, kind });
  }
  return result;
}
