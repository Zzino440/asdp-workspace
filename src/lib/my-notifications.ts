import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { interventionLabelOfPath } from "@/lib/interventions";
import type { AsdpRole } from "@/lib/labels";
import { type DocumentEvent, isUnread, notificationsFor } from "@/lib/notifications";
import type { TeamMember } from "@/lib/turn";

// Notifiche dell'utente nei progetti aperti di cui fa parte, ultimi DAYS giorni. Tutto passa dal
// client dell'utente (RLS); i destinatari seguono src/lib/notifications.ts.

const DAYS = 30;
const LIMIT = 100;
// Gli eventi si leggono a pagine e si filtrano per destinatario finché non ci sono LIMIT notifiche:
// con un limite prima del filtro, gli eventi per gli altri ruoli coprivano quelli dell'utente.
const PAGE = 200;
const MAX_PAGES = 5;

export type NotificationProject = { id: string; code: string; name: string };
type EventRow = DocumentEvent & { id: number; projects: NotificationProject };

export async function myNotifications(supabase: SupabaseClient, userId: string) {
  const { data: memberships } = await supabase
    .from("project_members")
    .select("projects(id, status)")
    .eq("user_id", userId);
  // Relazione molti-a-uno: PostgREST restituisce un oggetto, i tipi non generati un array.
  const ids = (memberships ?? [])
    .map((m) => m.projects as unknown as { id: string; status: string } | null)
    .filter((p) => p !== null && p.status !== "chiuso")
    .map((p) => p!.id);
  if (ids.length === 0) return { items: [], unread: 0, readAt: null };

  const since = new Date(Date.now() - DAYS * 86_400_000).toISOString();
  const [{ data: team }, { data: permissions }, { data: read }, { data: documentReads }, { data: marks }] =
    await Promise.all([
      supabase.from("project_members").select("project_id, user_id, roles").in("project_id", ids),
      supabase.from("role_permissions").select("role, document_type, level").in("level", ["edit", "approve"]),
      supabase.from("notification_reads").select("read_at").eq("user_id", userId).maybeSingle(),
      supabase.from("document_reads").select("project_id, path, read_at").eq("user_id", userId),
      supabase.from("notification_marks").select("event_id, unread, marked_at").eq("user_id", userId),
    ]);
  const membersOf = (projectId: string): TeamMember[] =>
    (team ?? [])
      .filter((m) => m.project_id === projectId)
      .map((m) => ({ user_id: m.user_id, roles: m.roles as AsdpRole[], name: "" }));

  const mine: ReturnType<typeof notificationsFor<EventRow>> = [];
  for (let page = 0; page < MAX_PAGES && mine.length < LIMIT; page++) {
    const { data: events } = await supabase
      .from("document_events")
      .select("id, project_id, path, document_type, author_id, author_name, kind, title, detail, created_at, projects(id, code, name)")
      .in("project_id", ids)
      .not("kind", "is", null)
      .neq("kind", "confirm")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .range(page * PAGE, (page + 1) * PAGE - 1);
    const rows = (events ?? []) as unknown as EventRow[];
    mine.push(...notificationsFor(rows, membersOf, permissions ?? [], userId));
    if (rows.length < PAGE) break;
  }

  const readAt: string | null = read?.read_at ?? null;
  const documentReadAt = new Map((documentReads ?? []).map((d) => [`${d.project_id}|${d.path}`, d.read_at as string]));
  const markOf = new Map((marks ?? []).map((m) => [Number(m.event_id), m as { unread: boolean; marked_at: string }]));
  const top = mine.slice(0, LIMIT);
  const label = await interventionLabels(supabase, top);
  const items = top.map((n) => ({
    ...n,
    intervention: label(n.project_id, n.path),
    unread: isUnread(n.created_at, {
      readAt,
      documentReadAt: documentReadAt.get(`${n.project_id}|${n.path}`) ?? null,
      mark: markOf.get(n.id) ?? null,
    }),
  }));
  return { items, unread: items.filter((n) => n.unread).length, readAt };
}

// "Letto fino a": tutte le notifiche fino a adesso sono lette.
export async function markNotificationsRead(supabase: SupabaseClient, userId: string) {
  const { error } = await supabase
    .from("notification_reads")
    .upsert({ user_id: userId, read_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) console.error("Notifiche non segnate come lette", error);
}

// Apertura di un documento: ne segna come lette le notifiche fino a adesso. Restituisce true se
// prima ce n'era almeno una nuova, cioè se il contatore della barra laterale va aggiornato.
export async function markDocumentRead(supabase: SupabaseClient, userId: string, projectId: string, path: string) {
  const { items } = await myNotifications(supabase, userId);
  const { error } = await supabase
    .from("document_reads")
    .upsert({ user_id: userId, project_id: projectId, path, read_at: new Date().toISOString() });
  if (error) console.error("Documento non segnato come letto", error);
  return !error && items.some((n) => n.unread && n.project_id === projectId && n.path === path);
}

// Segno manuale su una notifica: letta o di nuovo da leggere.
export async function markNotification(supabase: SupabaseClient, userId: string, eventId: number, unread: boolean) {
  const { error } = await supabase
    .from("notification_marks")
    .upsert({ user_id: userId, event_id: eventId, unread, marked_at: new Date().toISOString() });
  if (error) console.error("Notifica non segnata", error);
}

// Intervento di ogni notifica, dall'indice (documents.intervention: anche I01, i cui documenti
// stanno alla radice), mostrato solo nei progetti con più di un intervento; null per i documenti
// di prodotto.
async function interventionLabels(supabase: SupabaseClient, items: { project_id: string; path: string }[]) {
  const projects = [...new Set(items.map((i) => i.project_id))];
  if (projects.length === 0) return () => null;
  const [{ data: interventions }, { data: documents }] = await Promise.all([
    supabase.from("interventions").select("project_id").in("project_id", projects),
    supabase
      .from("documents")
      .select("project_id, path, intervention")
      .in("project_id", projects)
      .in("path", [...new Set(items.map((i) => i.path))]),
  ]);
  const count = new Map<string, number>();
  for (const i of interventions ?? []) count.set(i.project_id, (count.get(i.project_id) ?? 0) + 1);
  const byPath = new Map((documents ?? []).map((d) => [`${d.project_id}|${d.path}`, d.intervention as string | null]));
  return (projectId: string, path: string) =>
    (count.get(projectId) ?? 0) > 1 ? (byPath.get(`${projectId}|${path}`) ?? interventionLabelOfPath(path)) : null;
}
