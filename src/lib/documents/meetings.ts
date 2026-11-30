import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DocumentError, documentLevel, uploadSupportFiles } from "@/lib/documents";
import { SUPPORT_TYPE } from "@/lib/document-type";
import { fathomClient, getTranscript, listRecentMeetings } from "@/lib/fathom";
import {
  IMPORT_MAX,
  importedRecordings,
  type Meeting,
  meetingFileName,
  meetingMarkdown,
  meetingsFolder,
  meetingTitle,
} from "@/lib/meeting-file";

// Riunioni da Fathom: le trascrizioni scelte dall'utente diventano file di supporto del progetto
// (<docs_root>supporto/riunioni/), da cui le leggono le skill T0.1 e P1.3. La fonte resta Fathom;
// «già importata» si ricava dal frontespizio dei file nell'indice (fathom_recording_id).

export type MeetingRow = {
  recordingId: number;
  title: string;
  startedAt: string;
  durationMinutes: number | null;
  participants: string[];
  externalDomains: string[];
  // Percorso del file se la riunione è già nel progetto.
  importedPath: string | null;
};

async function supportRows(supabase: SupabaseClient, projectId: string) {
  const { data } = await supabase
    .from("documents")
    .select("path, front_matter")
    .eq("project_id", projectId)
    .eq("document_type", SUPPORT_TYPE);
  return data ?? [];
}

const toRow = (meeting: Meeting, importedPath: string | null): MeetingRow => {
  const minutes = Math.round((Date.parse(meeting.recording_end_time) - Date.parse(meeting.recording_start_time)) / 60_000);
  const invitees = meeting.calendar_invitees ?? [];
  return {
    recordingId: meeting.recording_id,
    title: meetingTitle(meeting),
    startedAt: meeting.recording_start_time || meeting.created_at,
    durationMinutes: Number.isFinite(minutes) && minutes > 0 ? minutes : null,
    participants: invitees.flatMap((p) => (p.name?.trim() ? [p.name.trim()] : [])),
    externalDomains: [...new Set(invitees.flatMap((p) => (p.is_external && p.email_domain ? [p.email_domain] : [])))],
    importedPath,
  };
};

// Riunioni recenti dell'utente su Fathom, con il segno di quelle già nel progetto.
// connected false: l'utente non ha collegato la chiave. Errori di Fathom → FathomError.
export async function listProjectMeetings(supabase: SupabaseClient, projectId: string) {
  const fathom = await fathomClient(supabase);
  if (!fathom) return { connected: false as const };
  const [{ meetings, truncated }, rows] = await Promise.all([listRecentMeetings(fathom), supportRows(supabase, projectId)]);
  const imported = importedRecordings(rows);
  return {
    connected: true as const,
    truncated,
    meetings: meetings.map((m) => toRow(m, imported.get(m.recording_id) ?? null)),
  };
}

export type SkippedMeeting = { recordingId: number; title: string | null; reason: "already_imported" | "no_transcript" | "not_found" };

// Importa le riunioni scelte in un solo commit a nome dell'utente. Dal client arrivano solo i numeri
// delle registrazioni: titolo, data e trascrizione si rileggono da Fathom con la chiave dell'utente.
// Un errore di Fathom ferma tutto prima del commit.
export async function importMeetings(
  supabase: SupabaseClient,
  input: { projectId: string; recordingIds: number[]; userId: string },
) {
  const ids = [...new Set(input.recordingIds)];
  if (!ids.length || ids.length > IMPORT_MAX) throw new DocumentError("too_large");
  // Il permesso prima di chiamare Fathom (lo ricontrolla uploadSupportFiles).
  const level = await documentLevel(supabase, input.projectId, SUPPORT_TYPE);
  if (level !== "edit" && level !== "approve") throw new DocumentError("forbidden");

  const fathom = await fathomClient(supabase);
  const { data: project } = await supabase.from("projects").select("docs_root").eq("id", input.projectId).maybeSingle();
  if (!fathom || !project) throw new DocumentError("not_found");

  const [{ meetings }, rows] = await Promise.all([listRecentMeetings(fathom), supportRows(supabase, input.projectId)]);
  const byId = new Map(meetings.map((m) => [m.recording_id, m]));
  const imported = importedRecordings(rows);
  const skipped: SkippedMeeting[] = [];
  const chosen: Meeting[] = [];
  for (const id of ids) {
    const meeting = byId.get(id);
    if (!meeting) skipped.push({ recordingId: id, title: null, reason: "not_found" });
    else if (imported.has(id)) skipped.push({ recordingId: id, title: meetingTitle(meeting), reason: "already_imported" });
    else chosen.push(meeting);
  }

  const transcripts = await Promise.all(chosen.map((m) => getTranscript(fathom, m.recording_id)));
  const folder = meetingsFolder(project.docs_root as string);
  const taken = new Set(rows.filter((r) => r.path.startsWith(folder)).map((r) => r.path.slice(folder.length).toLowerCase()));
  const files: { recordingId: number; title: string; path: string; content: string }[] = [];
  chosen.forEach((meeting, i) => {
    const transcript = transcripts[i];
    if (!transcript) {
      skipped.push({ recordingId: meeting.recording_id, title: meetingTitle(meeting), reason: "no_transcript" });
      return;
    }
    const name = meetingFileName(meeting, taken);
    taken.add(name.toLowerCase());
    files.push({
      recordingId: meeting.recording_id,
      title: meetingTitle(meeting),
      path: `${folder}${name}`,
      content: meetingMarkdown(meeting, transcript),
    });
  });
  if (!files.length) return { commitId: null, imported: [], skipped };

  const { commitId } = await uploadSupportFiles(supabase, {
    projectId: input.projectId,
    files: files.map(({ path, content }) => ({ path, content })),
    // Stesso nome già presente (importazione fatta nello stesso momento da un altro): exists.
    onExisting: "fail",
    message:
      files.length === 1 ? `Importa la riunione «${files[0].title}» da Fathom` : `Importa ${files.length} riunioni da Fathom`,
    via: "app",
    userId: input.userId,
  });
  return { commitId, imported: files.map(({ recordingId, path }) => ({ recordingId, path })), skipped };
}
