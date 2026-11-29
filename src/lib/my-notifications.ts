import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AsdpRole } from "@/lib/labels";
import { type DocumentEvent, notificationsFor } from "@/lib/notifications";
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
type EventRow = DocumentEvent & { projects: NotificationProject };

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
  const [{ data: team }, { data: permissions }, { data: read }] = await Promise.all([
    supabase.from("project_members").select("project_id, user_id, roles").in("project_id", ids),
    supabase.from("role_permissions").select("role, document_type, level").in("level", ["edit", "approve"]),
    supabase.from("notification_reads").select("read_at").eq("user_id", userId).maybeSingle(),
  ]);
  const membersOf = (projectId: string): TeamMember[] =>
    (team ?? [])
      .filter((m) => m.project_id === projectId)
      .map((m) => ({ user_id: m.user_id, roles: m.roles as AsdpRole[], name: "" }));

  const mine: ReturnType<typeof notificationsFor<EventRow>> = [];
  for (let page = 0; page < MAX_PAGES && mine.length < LIMIT; page++) {
    const { data: events } = await supabase
      .from("document_events")
      .select("project_id, path, document_type, author_id, author_name, kind, title, detail, created_at, projects(id, code, name)")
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
  const items = mine.slice(0, LIMIT).map((n) => ({ ...n, unread: !readAt || new Date(n.created_at) > new Date(readAt) }));
  return { items, unread: items.filter((n) => n.unread).length, readAt };
}

// "Letto fino a": tutte le notifiche fino a adesso sono lette.
export async function markNotificationsRead(supabase: SupabaseClient, userId: string) {
  const { error } = await supabase
    .from("notification_reads")
    .upsert({ user_id: userId, read_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) console.error("Notifiche non segnate come lette", error);
}
