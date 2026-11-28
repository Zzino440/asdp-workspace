import { describe, expect, it } from "vitest";
import { type DocumentEvent, kindOf, notificationsFor } from "./notifications";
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

const event = (title: string, author_id: string | null = null, extra: Partial<DocumentEvent> = {}): DocumentEvent => ({
  project_id: "p1",
  path: "asdp/functional-analysis/T1.4.md",
  document_type: "T1.4",
  author_id,
  author_name: "Qualcuno",
  title,
  detail: null,
  created_at: "2026-11-28T10:00:00Z",
  ...extra,
});

describe("kindOf", () => {
  it("riconosce i titoli del flusso di approvazione e delle risposte", () => {
    expect(kindOf("Segna come completo T1.4.md")).toBe("complete");
    expect(kindOf("Approva T1.4.md (G1)")).toBe("approve");
    expect(kindOf("Richiede modifiche a T1.4.md")).toBe("request_changes");
    expect(kindOf("Revoca l'approvazione di T1.4.md")).toBe("revoke");
    expect(kindOf("Risponde a D3 · Formato date")).toBe("answer");
  });
  it("i salvataggi normali non sono notifiche", () => {
    expect(kindOf("Aggiorna T1.4.md")).toBeNull();
    expect(kindOf("Crea T1.4.md")).toBeNull();
  });
});

describe("notificationsFor", () => {
  const events = [
    event("Segna come completo T1.4.md", "u-af"),
    event("Richiede modifiche a T1.4.md", "u-pm", { detail: "Manca il glossario" }),
    event("Risponde a D1 · Lingua", "u-pm"),
    event("Aggiorna T1.4.md", "u-pm"),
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
    expect(notificationsFor([event("Approva T1.4.md", "u-af")], membersOf, permissions, "u-af")).toEqual([]);
  });
  it("un push diretto senza autore si notifica", () => {
    expect(notificationsFor([event("Approva T1.4.md")], membersOf, permissions, "u-af")).toHaveLength(1);
  });
  it("eventi senza tipo di documento (file di supporto) restano fuori", () => {
    expect(notificationsFor([event("Approva x.md", null, { document_type: null })], membersOf, permissions, "u-af")).toEqual([]);
  });
});
