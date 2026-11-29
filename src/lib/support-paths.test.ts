import { describe, expect, it } from "vitest";
import { childOf, expandMoves, foldersOf, keepBothName, planUploads, supportUploadName } from "./support-paths";

const R = "asdp/supporto/";
const indexed = [`${R}note.md`, `${R}riunioni/kickoff.md`, `${R}riunioni/2026/sal.md`, `${R}archivio/vecchio.md`];

describe("supportUploadName", () => {
  it("tiene .md, trasforma .txt e rifiuta il resto", () => {
    expect(supportUploadName("Note.MD")).toBe("Note.MD");
    expect(supportUploadName("appunti.txt")).toBe("appunti.md");
    expect(supportUploadName("offerta.pdf")).toBeNull();
  });
});

describe("expandMoves", () => {
  it("sposta una cartella con tutti i file, sottocartelle comprese", () => {
    expect(expandMoves([{ from: `${R}riunioni/`, to: `${R}archivio/riunioni/` }], indexed)).toEqual({
      moves: [
        { from: `${R}riunioni/kickoff.md`, to: `${R}archivio/riunioni/kickoff.md` },
        { from: `${R}riunioni/2026/sal.md`, to: `${R}archivio/riunioni/2026/sal.md` },
      ],
    });
  });

  it("rifiuta una cartella spostata dentro se stessa", () => {
    expect(expandMoves([{ from: `${R}riunioni/`, to: `${R}riunioni/2026/riunioni/` }], indexed).error).toBe("invalid_path");
  });

  it("rifiuta una destinazione occupata, anche con maiuscole diverse", () => {
    expect(expandMoves([{ from: `${R}note.md`, to: `${R}Archivio/Vecchio.md` }], indexed).error).toBe("exists");
  });

  it("rifiuta due file verso la stessa destinazione", () => {
    const moves = [
      { from: `${R}note.md`, to: `${R}x.md` },
      { from: `${R}archivio/vecchio.md`, to: `${R}x.md` },
    ];
    expect(expandMoves(moves, indexed).error).toBe("exists");
  });

  it("non conta due volte un file scelto insieme alla sua cartella", () => {
    const result = expandMoves(
      [
        { from: `${R}riunioni/`, to: `${R}archivio/riunioni/` },
        { from: `${R}riunioni/kickoff.md`, to: `${R}archivio/kickoff.md` },
      ],
      indexed,
    );
    expect(result.moves).toHaveLength(2);
  });

  it("segnala origini assenti e spostamenti nulli", () => {
    expect(expandMoves([{ from: `${R}manca.md`, to: `${R}x.md` }], indexed).error).toBe("not_found");
    expect(expandMoves([{ from: `${R}note.md`, to: `${R}note.md` }], indexed).error).toBe("invalid_path");
  });
});

describe("keepBothName", () => {
  it("aggiunge il primo numero libero prima dell'estensione", () => {
    expect(keepBothName(`${R}note.md`, new Set([`${R}note.md`, `${R}note (2).md`]))).toBe(`${R}note (3).md`);
  });
});

describe("planUploads", () => {
  const files = [
    { path: `${R}note.md`, content: "a" },
    { path: `${R}nuovo.md`, content: "b" },
  ];

  it("con fail elenca i file già presenti", () => {
    expect(planUploads(files, indexed, "fail")).toEqual({ existing: [`${R}note.md`] });
  });

  it("con replace aggiorna lo stesso file e crea i nuovi", () => {
    expect(planUploads(files, indexed, "replace").plan?.map((u) => [u.action, u.path])).toEqual([
      ["update", `${R}note.md`],
      ["create", `${R}nuovo.md`],
    ]);
  });

  it("con keep crea una copia numerata", () => {
    expect(planUploads(files, indexed, "keep").plan?.map((u) => u.path)).toEqual([`${R}note (2).md`, `${R}nuovo.md`]);
  });

  it("numera i nomi ripetuti nello stesso caricamento", () => {
    const twice = [
      { path: `${R}a.md`, content: "1" },
      { path: `${R}A.md`, content: "2" },
    ];
    expect(planUploads(twice, [], "replace").plan?.map((u) => u.path)).toEqual([`${R}a.md`, `${R}A (2).md`]);
  });
});

describe("foldersOf", () => {
  it("elenca le sottocartelle dirette", () => {
    const paths = indexed.map((p) => p.slice(R.length));
    expect(foldersOf(paths, "")).toEqual(["archivio", "riunioni"]);
    expect(foldersOf(paths, "riunioni")).toEqual(["2026"]);
    expect(foldersOf(paths, "archivio")).toEqual([]);
  });
});

describe("childOf", () => {
  it("distingue file diretti, sottocartelle e percorsi fuori dalla cartella", () => {
    expect(childOf("riunioni/kickoff.md", "riunioni")).toEqual({ name: "kickoff.md", folder: false });
    expect(childOf("riunioni/2026/sal.md", "riunioni")).toEqual({ name: "2026", folder: true });
    expect(childOf("note.md", "riunioni")).toBeNull();
    expect(childOf("note.md", "")).toEqual({ name: "note.md", folder: false });
  });
});
