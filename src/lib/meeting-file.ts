import { stringify } from "yaml";

// Trascrizione di una riunione Fathom come file di supporto: <docs_root>supporto/riunioni/AAAA-MM-GG-<titolo>.md.
// Calcoli puri (nome del file, testo, riunioni già importate): li usano src/lib/documents/meetings.ts,
// il prompt dei passi e i test. I tipi seguono la reference di Fathom (developers.fathom.ai).

export type Meeting = {
  recording_id: number;
  title: string;
  meeting_title: string | null;
  // Pagina della registrazione, visibile solo a chi ha accesso su Fathom (share_url è pubblico: non si usa).
  url: string;
  created_at: string;
  recording_start_time: string;
  recording_end_time: string;
  transcript_language: string;
  calendar_invitees: { name: string | null; email_domain: string | null; is_external: boolean }[];
  recorded_by: { name: string };
};

export type TranscriptItem = { speaker: { display_name: string }; text: string; timestamp: string };

// Cartella delle trascrizioni dentro supporto/, e percorso completo nella repo documenti.
export const MEETINGS_FOLDER = "supporto/riunioni/";
export const meetingsFolder = (docsRoot: string) => `${docsRoot.replace(/\/?$/, "/")}${MEETINGS_FOLDER}`;

// Riunioni per importazione: sta nei limiti di Fathom (30 trascrizioni al minuto) e del commit.
export const IMPORT_MAX = 10;

// La cartella, se tra i percorsi indicati c'è almeno un file: la nomina il prompt dei passi T0.1 e P1.3.
export function meetingsIn(paths: string[], docsRoot: string) {
  const folder = meetingsFolder(docsRoot);
  return paths.some((p) => p.startsWith(folder)) ? folder : null;
}

// Fuso fisso, come src/lib/time.ts: la data nel nome non dipende da dove gira il server.
const TZ = "Europe/Rome";
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export const meetingTitle = (meeting: Meeting) => oneLine(meeting.title || meeting.meeting_title || "") || "Riunione";
export const meetingDay = (meeting: Meeting) =>
  new Date(meeting.recording_start_time || meeting.created_at).toLocaleDateString("sv-SE", { timeZone: TZ });

// Titolo come nome di file: senza accenti, minuscolo, trattini; un titolo senza lettere latine dà "".
const slug = (title: string) =>
  title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");

// Nome del file: lo stesso per la stessa riunione, così due importazioni insieme non creano doppioni
// (la seconda trova il file). taken: nomi già usati nella cartella, in minuscolo; con un nome già
// preso da un'altra riunione si aggiunge il numero della registrazione.
export function meetingFileName(meeting: Meeting, taken: Set<string>) {
  const stem = `${meetingDay(meeting)}-${slug(meetingTitle(meeting)) || `riunione-${meeting.recording_id}`}`;
  return taken.has(`${stem}.md`) ? `${stem}-${meeting.recording_id}.md` : `${stem}.md`;
}

// Righe consecutive dello stesso relatore in un solo turno, con l'ora della prima.
export function mergeTurns(transcript: TranscriptItem[]) {
  const turns: { speaker: string; timestamp: string; text: string }[] = [];
  for (const item of transcript) {
    const text = oneLine(item.text ?? "");
    if (!text) continue;
    const speaker = oneLine(item.speaker?.display_name ?? "").replace(/\*/g, "") || "Relatore non riconosciuto";
    const last = turns.at(-1);
    if (last?.speaker === speaker) last.text += ` ${text}`;
    else turns.push({ speaker, timestamp: item.timestamp, text });
  }
  return turns;
}

// Testo del file. Nel frontespizio niente nomi di persone: finisce nell'indice su Supabase. Ogni
// turno è un paragrafo che comincia con il relatore, così una frase detta in riunione non diventa
// mai un titolo o una domanda D[N].
export function meetingMarkdown(meeting: Meeting, transcript: TranscriptItem[]) {
  const title = meetingTitle(meeting);
  const front = stringify({
    titolo: title,
    origine: "Fathom",
    fathom_recording_id: meeting.recording_id,
    fathom_url: meeting.url,
    data_riunione: meetingDay(meeting),
    lingua: meeting.transcript_language,
  });

  const start = new Date(meeting.recording_start_time || meeting.created_at);
  const time = (date: Date) => date.toLocaleTimeString("it-IT", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
  const end = meeting.recording_end_time ? `–${time(new Date(meeting.recording_end_time))}` : "";
  const when = `${start.toLocaleDateString("it-IT", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" })}, ${time(start)}${end}`;
  const people = (meeting.calendar_invitees ?? [])
    .filter((p) => p.name?.trim())
    .map((p) => `${oneLine(p.name!)}${p.is_external ? " (esterno)" : ""}`);

  return [
    `---\n${front}---`,
    `# ${title}`,
    `Riunione del ${when} · registrata da ${oneLine(meeting.recorded_by?.name ?? "") || "—"} · [Apri in Fathom](${meeting.url})`,
    ...(people.length ? [`**Partecipanti**: ${people.join(", ")}`] : []),
    "## Trascrizione",
    ...mergeTurns(transcript).map((t) => `**${t.speaker}** · ${t.timestamp} — ${t.text}`),
  ]
    .join("\n\n")
    .concat("\n");
}

// Riunioni già nel progetto: numero della registrazione → percorso del file, dal frontespizio dei
// file di supporto nell'indice. Un file eliminato rende la riunione di nuovo importabile.
export function importedRecordings(rows: { path: string; front_matter: unknown }[]) {
  const imported = new Map<number, string>();
  for (const row of rows) {
    const id = Number((row.front_matter as Record<string, unknown> | null)?.fathom_recording_id);
    if (Number.isInteger(id) && id > 0) imported.set(id, row.path);
  }
  return imported;
}
