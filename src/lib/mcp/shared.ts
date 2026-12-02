import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { type Intervention, INTERVENTION_COLUMNS } from "@/lib/interventions";
import type { MapDoc } from "@/lib/percorso";

// Helper comuni ai tool MCP (src/lib/mcp/tools/).
// Progetti identificati dal codice (es. "PFS"), documenti dal percorso nella repo.

export type ClientFor = (ctx: unknown) => { supabase: SupabaseClient; userId: string };

export const text = (value: unknown) => ({
  content: [{ type: "text" as const, text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
});
export const failure = (message: string) => ({ ...text(message), isError: true });

export async function projectId(supabase: SupabaseClient, code: string) {
  // ilike senza jolly: "_" e "%" nel codice valgono come caratteri, non come "qualsiasi".
  const literal = code.replace(/[\\%_]/g, (c) => `\\${c}`);
  const { data } = await supabase.from("projects").select("id").ilike("code", literal).maybeSingle();
  return data?.id as string | undefined;
}

export const NOT_FOUND = "Progetto non trovato o non accessibile. Usa list_projects per vedere i codici disponibili.";

export const interventionArg = z
  .string()
  .regex(/^[Ii]\d{2,}$/)
  .transform((v) => v.toUpperCase())
  .optional();

export async function projectInterventions(supabase: SupabaseClient, id: string) {
  const { data } = await supabase.from("interventions").select(INTERVENTION_COLUMNS).eq("project_id", id).order("code");
  return (data ?? []) as Intervention[];
}

// Interventi come li vede il client: codice, nome, natura, fase, stato e date.
export const interventionInfo = (i: Intervention) => ({
  code: i.code,
  name: i.name,
  nature: i.nature,
  current_phase: i.current_phase,
  status: i.status,
  start_date: i.start_date,
  end_date: i.end_date,
  docs_due_date: i.docs_due_date ?? null,
});

// Dati di un documento come li mostra la mappa del Percorso.
export const docInfo = (d: MapDoc) => ({
  path: d.path,
  type: d.typeCode,
  title: d.title,
  state: d.state,
  version: d.version,
  feature: d.feature,
  intervention: d.intervention,
  owner: d.owner,
  deadline: d.deadline,
  questions: d.questions,
  changes_requested: d.changesRequested,
});

// Link assoluto a una pagina dell'app: l'URL di produzione su Vercel, in locale il dev server.
export const appUrl = (href: string) =>
  `${process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://127.0.0.1:4100"}${href}`;

// Pagina di un documento nell'app (stesso href della mappa del Percorso).
export const documentUrl = (projectId: string, path: string) =>
  appUrl(`/progetti/${projectId}/documenti/${path.split("/").map(encodeURIComponent).join("/")}`);

// Commit senza il trailer "Via:" (il canale è già un campo a parte).
export const commitMessage = (message: string) => message.replace(/\n+Via: (app|mcp)\s*$/, "").trim();

// Annotazioni MCP: Claude le usa per le sezioni del connettore (sola lettura, scrittura/eliminazione).
// destructiveHint esplicito: per la spec vale true di default quando readOnlyHint è false.
export const READ = { readOnlyHint: true };
export const WRITE = { readOnlyHint: false, destructiveHint: false };
export const DELETE = { readOnlyHint: false, destructiveHint: true };
