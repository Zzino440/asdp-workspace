import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { icescrumClient, icescrumEnabled, IceScrumError, listSprints, listStories, tokenWorks } from "@/lib/icescrum";
import { icescrumStatus } from "@/lib/icescrum-status";
import type { TrackerKind, TrackerResult } from "@/lib/tracker";

// Stato dello sviluppo del progetto letto dal suo strumento di PM (projects.tracker_kind), con il
// token dell'utente: ognuno vede ciò che vede nello strumento. Dal vivo a ogni richiesta, senza copia
// in Supabase. Se lo strumento non risponde la pagina si apre lo stesso: l'esito è «error» e il
// Percorso critico usa le date a mano. Tipo comune e regole: src/lib/tracker.ts.

// Le letture che una pagina aspetta non possono durare quanto un invio.
const READ_TIMEOUT = 8_000;

async function readTracker(supabase: SupabaseClient, projectId: string): Promise<TrackerResult> {
  const { data: project } = await supabase.from("projects").select("tracker_kind, tracker_project_key").eq("id", projectId).maybeSingle();
  const kind = project?.tracker_kind as TrackerKind | null | undefined;
  const key = (project?.tracker_project_key as string | null | undefined)?.trim();
  if (!kind || !key) return { status: "none" };
  // Un solo strumento per ora: il prossimo aggiunge qui il suo caso.
  if (kind !== "icescrum" || !(await icescrumEnabled(supabase))) return { status: "none" };
  const ice = await icescrumClient(supabase, READ_TIMEOUT);
  if (!ice) return { status: "not_connected", kind };
  try {
    const [stories, sprints] = await Promise.all([listStories(ice, key), listSprints(ice, key)]);
    const url = `${process.env.ICESCRUM_URL?.replace(/\/+$/, "")}/p/${encodeURIComponent(key)}/`;
    return { status: "ok", data: icescrumStatus(url, stories, sprints) };
  } catch (error) {
    // Token che non vale più: l'utente lo ricollega dall'intestazione, come se non l'avesse.
    if (error instanceof IceScrumError && error.denied && !(await tokenWorks(ice).catch(() => true))) return { status: "not_connected", kind };
    return { status: "error", kind };
  }
}

// Una sola lettura per richiesta e progetto: intestazione e scheda la condividono.
const perRequest = cache((projectId: string) => ({ projectId, result: null as Promise<TrackerResult> | null }));

export function loadTracker(supabase: SupabaseClient, projectId: string) {
  const slot = perRequest(projectId);
  slot.result ??= readTracker(supabase, projectId);
  return slot.result;
}
