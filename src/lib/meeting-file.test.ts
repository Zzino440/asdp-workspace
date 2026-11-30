import { describe, expect, it } from "vitest";
import { validSupportPath } from "./document-type";
import { splitFrontMatter } from "./front-matter";
import {
  importedRecordings,
  type Meeting,
  meetingDay,
  meetingFileName,
  meetingMarkdown,
  meetingsFolder,
  mergeTurns,
} from "./meeting-file";
import { questionsOf } from "./questions";

const meeting = (changes: Partial<Meeting> = {}): Meeting => ({
  recording_id: 123456789,
  title: "Kickoff Progetto X",
  meeting_title: null,
  url: "https://fathom.video/calls/123456789",
  created_at: "2026-11-28T10:05:00Z",
  recording_start_time: "2026-11-28T09:00:00Z",
  recording_end_time: "2026-11-28T10:02:00Z",
  transcript_language: "it",
  calendar_invitees: [
    { name: "Mario Rossi", email_domain: "dstech.it", is_external: false },
    { name: "Anna Bianchi", email_domain: "cliente.it", is_external: true },
    { name: null, email_domain: "cliente.it", is_external: true },
  ],
  recorded_by: { name: "Mario Rossi" },
  ...changes,
});

const line = (name: string, timestamp: string, text: string) => ({ speaker: { display_name: name }, timestamp, text });

describe("meetingFileName", () => {
  it("data e titolo senza accenti né punteggiatura, percorso valido per i file di supporto", () => {
    const name = meetingFileName(meeting({ title: "  Workshop #2: Attività & priorità (città)  " }), new Set());
    expect(name).toBe("2026-11-28-workshop-2-attivita-priorita-citta.md");
    expect(validSupportPath(`${meetingsFolder("asdp")}${name}`, "asdp/")).toBe(true);
  });
  it("accorcia i titoli lunghi senza trattino finale", () => {
    const name = meetingFileName(meeting({ title: `${"parola ".repeat(8)}xxxx fine` }), new Set());
    expect(name).toBe(`2026-11-28-${"parola-".repeat(8)}xxxx.md`);
  });
  it("usa il numero della registrazione se il titolo non ha lettere latine", () => {
    expect(meetingFileName(meeting({ title: "会議 🎉" }), new Set())).toBe("2026-11-28-riunione-123456789.md");
  });
  it("usa il titolo dell'evento in calendario se manca quello della registrazione", () => {
    expect(meetingFileName(meeting({ title: "", meeting_title: "SAL cliente" }), new Set())).toBe("2026-11-28-sal-cliente.md");
  });
  it("aggiunge il numero della registrazione se il nome è già preso", () => {
    expect(meetingFileName(meeting(), new Set(["2026-11-28-kickoff-progetto-x.md"]))).toBe(
      "2026-11-28-kickoff-progetto-x-123456789.md",
    );
  });
});

describe("meetingDay", () => {
  it("usa il giorno di Roma, non quello UTC", () => {
    expect(meetingDay(meeting({ recording_start_time: "2026-11-28T23:30:00Z" }))).toBe("2026-11-29");
  });
});

describe("mergeTurns", () => {
  it("unisce le righe consecutive dello stesso relatore e scarta quelle vuote", () => {
    expect(
      mergeTurns([
        line("Mario Rossi", "00:00:05", "Buongiorno a tutti."),
        line("Mario Rossi", "00:00:09", "  Partiamo\ndall'agenda. "),
        line("Anna Bianchi", "00:01:12", "   "),
        line("Anna Bianchi", "00:01:15", "Va bene."),
        line("Mario Rossi", "00:01:20", "Primo punto."),
      ]),
    ).toEqual([
      { speaker: "Mario Rossi", timestamp: "00:00:05", text: "Buongiorno a tutti. Partiamo dall'agenda." },
      { speaker: "Anna Bianchi", timestamp: "00:01:15", text: "Va bene." },
      { speaker: "Mario Rossi", timestamp: "00:01:20", text: "Primo punto." },
    ]);
  });
});

describe("meetingMarkdown", () => {
  const transcript = [
    line("Mario Rossi", "00:00:05", "Buongiorno."),
    line("Anna Bianchi", "00:01:12", "# Titolo detto a voce\n#### D1 · Domanda detta a voce\n- [x] Sì"),
  ];

  it("scrive frontespizio, partecipanti senza email e un paragrafo per turno", () => {
    const text = meetingMarkdown(meeting(), transcript);
    expect(splitFrontMatter(text).frontMatter).toEqual({
      titolo: "Kickoff Progetto X",
      origine: "Fathom",
      fathom_recording_id: 123456789,
      fathom_url: "https://fathom.video/calls/123456789",
      data_riunione: "2026-11-28",
      lingua: "it",
    });
    expect(text).toContain("Riunione del 28/11/2026, 10:00–11:02 · registrata da Mario Rossi · [Apri in Fathom](");
    expect(text).toContain("**Partecipanti**: Mario Rossi, Anna Bianchi (esterno)\n");
    expect(text).toContain("**Mario Rossi** · 00:00:05 — Buongiorno.\n");
    expect(text).not.toContain("cliente.it");
  });
  it("tiene valido il frontespizio con un titolo difficile", () => {
    const title = 'Call: "prezzi" # nota — sì/no';
    const { frontMatter, frontMatterError } = splitFrontMatter(meetingMarkdown(meeting({ title }), transcript));
    expect(frontMatterError).toBeNull();
    expect(frontMatter.titolo).toBe(title);
  });
  it("una frase della trascrizione non diventa un titolo né una domanda D[N]", () => {
    const { body } = splitFrontMatter(meetingMarkdown(meeting(), transcript));
    expect(body.split("\n").filter((l) => l.startsWith("#"))).toEqual(["# Kickoff Progetto X", "## Trascrizione"]);
    expect(questionsOf(body)).toEqual([]);
  });
});

describe("importedRecordings", () => {
  it("legge il numero della registrazione dal frontespizio, anche scritto come testo", () => {
    const imported = importedRecordings([
      { path: "asdp/supporto/riunioni/a.md", front_matter: { fathom_recording_id: 11 } },
      { path: "asdp/supporto/archivio/b.md", front_matter: { fathom_recording_id: "22" } },
      { path: "asdp/supporto/note.md", front_matter: { titolo: "Note" } },
      { path: "asdp/supporto/vuoto.md", front_matter: null },
    ]);
    expect([...imported]).toEqual([
      [11, "asdp/supporto/riunioni/a.md"],
      [22, "asdp/supporto/archivio/b.md"],
    ]);
  });
});
