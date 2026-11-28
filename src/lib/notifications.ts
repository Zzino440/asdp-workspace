import { approverRoles, type Permission, type TeamMember, turnOf, workerRoles } from "./turn";

// Notifiche nell'app, calcolate in lettura dagli eventi dei documenti (document_events). Il tipo
// di evento si ricava dal titolo del commit, che scrivono changeApproval e answerQuestion in
// src/lib/documents/index.ts. I destinatari seguono «a chi tocca» (src/lib/turn.ts): un documento
// Completo va a chi lo approva, il resto a chi ci lavora; i propri eventi non si notificano mai.
// Il filtro dice solo cosa interessa all'utente: la visibilità degli eventi la decide la RLS.

export type NotificationKind = "complete" | "approve" | "request_changes" | "revoke" | "answer";

export const NOTIFICATION_LABELS: Record<NotificationKind, string> = {
  complete: "Da approvare",
  approve: "Approvato",
  request_changes: "Modifiche richieste",
  revoke: "Approvazione revocata",
  answer: "D[N] risposta",
};

const PREFIXES: [string, NotificationKind][] = [
  ["Segna come completo ", "complete"],
  ["Approva ", "approve"],
  ["Richiede modifiche a ", "request_changes"],
  ["Revoca l'approvazione di ", "revoke"],
  ["Risponde a ", "answer"],
];

export function kindOf(title: string): NotificationKind | null {
  return PREFIXES.find(([prefix]) => title.startsWith(prefix))?.[1] ?? null;
}

export type DocumentEvent = {
  project_id: string;
  path: string;
  document_type: string | null;
  author_id: string | null;
  author_name: string;
  title: string;
  detail: string | null;
  created_at: string;
};

export type Notification<E extends DocumentEvent = DocumentEvent> = E & { kind: NotificationKind };

export function notificationsFor<E extends DocumentEvent>(
  events: E[],
  membersOf: (projectId: string) => TeamMember[],
  permissions: Permission[],
  userId: string,
): Notification<E>[] {
  const result: Notification<E>[] = [];
  for (const event of events) {
    const kind = kindOf(event.title);
    if (!kind || !event.document_type || event.author_id === userId) continue;
    const roles =
      kind === "complete"
        ? approverRoles(permissions, event.document_type)
        : workerRoles(permissions, event.document_type);
    if (turnOf(membersOf(event.project_id), roles, userId).mine) result.push({ ...event, kind });
  }
  return result;
}
