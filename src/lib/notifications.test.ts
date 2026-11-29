import { describe, expect, it } from "vitest";
import { type DocumentEvent, isUnread, type NotificationKind, notificationsFor, workflowKind } from "./notifications";
import type { Permission, TeamMember } from "./turn";

const permissions: Permission[] = [
  { role: "af", document_type: "T1.4", level: "edit" },
  { role: "pm", document_type: "T1.4", level: "approve" },
];
const team: TeamMember[] = [
  { user_id: "u-pm", name: "Paola", roles: ["pm"] },
  { user_id: "u-af", name: "Andrea", roles: ["af"] },
  { user_id: "u-dev", name: "Dario", roles: ["developer"] },
];
const membersOf = (projectId: string) => (projectId === "p1" ? team : []);

const event = (
  kind: NotificationKind | null,
  author_id: string | null = null,
  extra: Partial<DocumentEvent> = {},
): DocumentEvent => ({
  project_id: "p1",
  path: "asdp/functional-analysis/T1.4.md",
  document_type: "T1.4",
  author_id,
  author_name: "Qualcuno",
  kind,
  title: "Aggiorna T1.4.md",
  detail: null,
  created_at: "2026-11-28T10:00:00Z",
  ...extra,
});

describe("notificationsFor", () => {
  const events = [
    event("complete", "u-af"),
    event("request_changes", "u-pm", { detail: "Manca il glossario" }),
    event("answer", "u-pm"),
    event(null, "u-pm"),
  ];
  const kinds = (userId: string) => notificationsFor(events, membersOf, permissions, userId).map((n) => n.kind);

  it("un documento Completo va a chi approva", () => {
    expect(kinds("u-pm")).toEqual(["complete"]);
  });
  it("modifiche richieste e risposte vanno a chi lavora sul tipo", () => {
    expect(kinds("u-af")).toEqual(["request_changes", "answer"]);
  });
  it("chi non ha ruoli sul tipo non riceve nulla", () => {
    expect(kinds("u-dev")).toEqual([]);
  });
  it("i propri eventi non si notificano", () => {
    expect(notificationsFor([event("approve", "u-af")], membersOf, permissions, "u-af")).toEqual([]);
  });
  it("conta il tipo, non il titolo del commit", () => {
    const fake = event(null, "u-af", { title: "Approva T1.4.md" });
    expect(notificationsFor([fake], membersOf, permissions, "u-pm")).toEqual([]);
    expect(notificationsFor([event("approve", "u-pm")], membersOf, permissions, "u-af")).toHaveLength(1);
  });
  it("le conferme dei documenti di prodotto non sono notifiche", () => {
    const confirm = { ...event("approve", "u-pm"), kind: "confirm" as unknown as NotificationKind };
    expect(notificationsFor([confirm], membersOf, permissions, "u-af")).toEqual([]);
  });
  it("eventi senza tipo di documento (file di supporto) restano fuori", () => {
    expect(notificationsFor([event("approve", null, { document_type: null })], membersOf, permissions, "u-af")).toEqual([]);
  });
});

describe("workflowKind", () => {
  it("Completo a mano vale come «Segna come completo»", () => {
    expect(workflowKind("In corso", "Completo")).toBe("complete");
    expect(workflowKind("Da fare", "Completo")).toBe("complete");
    expect(workflowKind(undefined, "Completo")).toBe("complete");
  });
  it("da Completo a In corso vale come «Richiedi modifiche»", () => {
    expect(workflowKind("Completo", "In corso")).toBe("request_changes");
  });
  it("gli altri salvataggi non sono notifiche", () => {
    expect(workflowKind("Completo", "Completo")).toBeUndefined();
    expect(workflowKind("In corso", "In corso")).toBeUndefined();
    expect(workflowKind("Approvato", "In corso")).toBeUndefined();
  });
});

describe("isUnread", () => {
  const at = (h: number) => `2026-11-28T${String(h).padStart(2, "0")}:00:00Z`;
  const none = { readAt: null, documentReadAt: null, mark: null };
  it("senza letture è nuova", () => {
    expect(isUnread(at(10), none)).toBe(true);
  });
  it("«Segna tutte» e l'apertura del documento la segnano letta", () => {
    expect(isUnread(at(10), { ...none, readAt: at(11) })).toBe(false);
    expect(isUnread(at(10), { ...none, documentReadAt: at(11) })).toBe(false);
  });
  it("un evento dopo l'ultima lettura è di nuovo nuovo", () => {
    expect(isUnread(at(12), { ...none, readAt: at(11), documentReadAt: at(9) })).toBe(true);
  });
  it("il segno manuale vale finché è l'ultima azione", () => {
    expect(isUnread(at(10), { ...none, mark: { unread: false, marked_at: at(11) } })).toBe(false);
    expect(isUnread(at(10), { ...none, readAt: at(11), mark: { unread: true, marked_at: at(12) } })).toBe(true);
  });
  it("una non letta torna letta aprendo il documento o con «Segna tutte»", () => {
    const mark = { unread: true, marked_at: at(11) };
    expect(isUnread(at(10), { ...none, mark, documentReadAt: at(12) })).toBe(false);
    expect(isUnread(at(10), { ...none, mark, readAt: at(12) })).toBe(false);
  });
});
