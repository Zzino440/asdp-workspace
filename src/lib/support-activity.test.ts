import { describe, expect, it } from "vitest";
import { type SupportEvent, supportActivity } from "./support-activity";

const R = "asdp/supporto/";
const NOW = Date.parse("2026-12-01T12:00:00Z");
const minutesAgo = (m: number) => new Date(NOW - m * 60_000).toISOString();

let id = 0;
const event = (e: Partial<SupportEvent> & { path: string }): SupportEvent => ({
  id: ++id,
  commit_id: `c${id}`,
  action: "edit",
  previous_path: null,
  author_id: "u1",
  author_name: "Anna",
  via: "app",
  created_at: minutesAgo(id),
  ...e,
});
const run = (events: SupportEvent[]) =>
  supportActivity(events, {
    root: R,
    userId: "u1",
    since: NOW - 30 * 86_400_000,
    href: (path) => (path.includes("sparito") ? undefined : `/doc/${path}`),
  });

describe("supportActivity", () => {
  it("riporta nome e cartella relativi a supporto/, autore e origine", () => {
    const [a] = run([event({ path: `${R}riunioni/kickoff.md`, action: "create", via: "mcp", author_id: "u2", author_name: "Bruno" })]);
    expect(a).toMatchObject({
      action: "create",
      name: "kickoff.md",
      folder: "riunioni",
      actor: "Bruno",
      mine: false,
      withClaude: true,
      webUrl: `/doc/${R}riunioni/kickoff.md`,
    });
  });

  it("distingue rinomina e spostamento dal percorso precedente", () => {
    const [renamed, moved, unknown] = run([
      event({ path: `${R}note/nuovo.md`, action: "move", previous_path: `${R}note/vecchio.md` }),
      event({ path: `${R}archivio/a.md`, action: "move", previous_path: `${R}a.md` }),
      event({ path: `${R}archivio/b.md`, action: "move" }),
    ]);
    expect(renamed).toMatchObject({ action: "rename", oldName: "vecchio.md", folder: "note" });
    expect(renamed.from).toBeUndefined();
    expect(moved).toMatchObject({ action: "move", from: "", folder: "archivio" });
    expect(unknown).toMatchObject({ action: "move" });
    expect(unknown.from).toBeUndefined();
  });

  it("unisce i file dello stesso commit in una voce nella cartella comune", () => {
    const [a, ...rest] = run([
      event({ path: `${R}archivio/riunioni/kickoff.md`, commit_id: "m", action: "move", previous_path: `${R}riunioni/kickoff.md` }),
      event({ path: `${R}archivio/riunioni/2026/sal.md`, commit_id: "m", action: "move", previous_path: `${R}riunioni/2026/sal.md` }),
    ]);
    expect(rest).toEqual([]);
    expect(a).toMatchObject({ action: "move", name: "2 file", count: 2, folder: "archivio/riunioni", from: "riunioni" });
    expect(a.webUrl).toBeUndefined();
  });

  it("tiene un solo salvataggio dello stesso file entro un'ora", () => {
    const events = [
      event({ path: `${R}note.md`, created_at: minutesAgo(1) }),
      event({ path: `${R}note.md`, created_at: minutesAgo(20) }),
      event({ path: `${R}note.md`, created_at: minutesAgo(200) }),
    ];
    expect(run(events).map((a) => a.at)).toEqual([minutesAgo(1), minutesAgo(200)]);
  });

  it("senza azione vale modifica; niente link se il file non c'è più; scarta i più vecchi e i non di supporto", () => {
    const result = run([
      event({ path: `${R}sparito.md`, action: null }),
      event({ path: `${R}vecchio.md`, created_at: new Date(NOW - 31 * 86_400_000).toISOString() }),
      event({ path: "asdp/T1.4.md" }),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ action: "edit", name: "sparito.md", folder: "" });
    expect(result[0].webUrl).toBeUndefined();
  });
});
