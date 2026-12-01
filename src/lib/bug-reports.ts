import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { BUG_STATUSES } from "@/lib/labels";
import { APP_VERSION } from "@/lib/version";

// Segnalazioni di problemi dell'app (tabella bug_reports): unico posto che le legge e le scrive, per
// server action e MCP, sempre col client dell'utente. Chi vede e chi risponde lo decide la RLS.

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

export const bugReportInput = z.object({
  what: z.string().trim().min(1, "Scrivi cosa è successo").max(4000),
  page: optionalText(500),
  projectId: z.uuid().nullish(),
  digest: optionalText(200),
  userAgent: optionalText(500),
  source: z.enum(["app", "errore", "mcp"]),
});
export type BugReportInput = z.input<typeof bugReportInput>;

export const bugReportReview = z.object({
  status: z.enum(BUG_STATUSES),
  adminNote: optionalText(4000),
});

export type BugReportRow = {
  id: string;
  what: string;
  page: string | null;
  digest: string | null;
  app_version: string | null;
  user_agent: string | null;
  source: string;
  status: string;
  admin_note: string | null;
  answered_at: string | null;
  seen_at: string | null;
  created_at: string;
  author: string;
  project: { id: string; code: string } | null;
};

const COLUMNS =
  "id, what, page, digest, app_version, user_agent, source, status, admin_note, answered_at, seen_at, created_at, " +
  "author:profiles(full_name), project:projects(id, code)";

// Relazione molti-a-uno: PostgREST restituisce un oggetto, i tipi non generati un array.
type Raw = Omit<BugReportRow, "author"> & { author: { full_name: string } | null };

export async function reportBug(supabase: SupabaseClient, input: BugReportInput) {
  const b = bugReportInput.parse(input);
  const { data, error } = await supabase
    .from("bug_reports")
    .insert({
      what: b.what,
      page: b.page,
      project_id: b.projectId ?? null,
      digest: b.digest,
      app_version: APP_VERSION,
      user_agent: b.userAgent,
      source: b.source,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

// authorId: solo le segnalazioni di quell'utente (la pagina «Segnalazioni»: l'admin altrimenti le
// vedrebbe tutte). Senza: tutte quelle visibili.
export async function listBugReports(supabase: SupabaseClient, filter: { authorId?: string; status?: string } = {}) {
  let query = supabase.from("bug_reports").select(COLUMNS).order("created_at", { ascending: false });
  if (filter.authorId) query = query.eq("created_by", filter.authorId);
  if (filter.status) query = query.eq("status", filter.status);
  const { data, error } = await query;
  if (error) throw error;
  return ((data ?? []) as unknown as Raw[]).map((r): BugReportRow => ({ ...r, author: r.author?.full_name ?? "" }));
}

// Restituisce false se la RLS non ha lasciato cambiare la riga (non admin).
export async function reviewBugReport(supabase: SupabaseClient, id: string, review: z.input<typeof bugReportReview>) {
  const r = bugReportReview.parse(review);
  const { data, error } = await supabase
    .from("bug_reports")
    .update({ status: r.status, admin_note: r.adminNote })
    .eq("id", id)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}

// Risposta dell'admin non ancora vista da chi ha segnalato.
export const isUnseenAnswer = (r: { answered_at: string | null; seen_at: string | null }) =>
  r.answered_at !== null && (r.seen_at === null || new Date(r.answered_at) > new Date(r.seen_at));

// Contatori della barra laterale: risposte da leggere per l'utente (answers) e segnalazioni nuove
// tra quelle che vede (fresh: per l'admin tutte, ed è lui che le gestisce).
export async function bugReportCounts(supabase: SupabaseClient, userId: string) {
  const [{ data: mine }, { count }] = await Promise.all([
    supabase.from("bug_reports").select("answered_at, seen_at").eq("created_by", userId).not("answered_at", "is", null),
    supabase.from("bug_reports").select("id", { count: "exact", head: true }).eq("status", "nuova"),
  ]);
  return { answers: (mine ?? []).filter(isUnseenAnswer).length, fresh: count ?? 0 };
}

// Apertura di «Segnalazioni»: le risposte ricevute fin qui sono viste. Restituisce true se ce
// n'era almeno una nuova, cioè se il contatore della barra laterale va aggiornato.
export async function markBugReportsSeen(supabase: SupabaseClient, userId: string) {
  const { answers } = await bugReportCounts(supabase, userId);
  if (answers === 0) return false;
  const { error } = await supabase
    .from("bug_reports")
    .update({ seen_at: new Date().toISOString() })
    .eq("created_by", userId)
    .not("answered_at", "is", null);
  if (error) console.error("Segnalazioni non segnate come viste", error);
  return !error;
}
