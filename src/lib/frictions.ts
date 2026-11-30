import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { FRICTION_KINDS, FRICTION_STATUSES } from "@/lib/labels";

// Frizioni del framework (tabella frictions): unico posto che le legge e le scrive, per server
// action e MCP, sempre col client dell'utente. Chi segnala, chi rivede e chi vede lo decide la RLS.

const optionalText = z
  .string()
  .trim()
  .max(4000)
  .optional()
  .transform((v) => v || null);

export const frictionInput = z.object({
  projectId: z.uuid(),
  interventionId: z.uuid().nullish(),
  step: z.string().trim().min(1, "Indica il passo").max(200),
  documentPath: optionalText,
  what: z.string().trim().min(1, "Scrivi cosa è successo").max(4000),
  cost: optionalText,
  kind: z.enum(FRICTION_KINDS).nullish(),
  source: z.enum(["persona", "domanda", "segnale"]),
  proposal: optionalText,
});
export type FrictionInput = z.input<typeof frictionInput>;

export const frictionReview = z.object({
  status: z.enum(FRICTION_STATUSES),
  kind: z.enum(FRICTION_KINDS).nullable(),
  reviewNote: optionalText,
});

// Riga come la mostrano scheda Frizioni e Amministrazione (autore, progetto e intervento risolti).
export type FrictionRow = {
  id: string;
  step: string;
  document_path: string | null;
  what: string;
  cost: string | null;
  kind: string | null;
  source: string;
  proposal: string | null;
  status: string;
  review_note: string | null;
  created_at: string;
  author: string;
  intervention: string | null;
  project: { id: string; code: string } | null;
};

const COLUMNS =
  "id, step, document_path, what, cost, kind, source, proposal, status, review_note, created_at, " +
  "author:profiles(full_name), project:projects(id, code), intervention:interventions(code)";

// Relazioni molti-a-uno: PostgREST restituisce un oggetto, i tipi non generati un array.
type Raw = Omit<FrictionRow, "author" | "intervention"> & {
  author: { full_name: string } | null;
  intervention: { code: string } | null;
};

export async function reportFriction(supabase: SupabaseClient, input: FrictionInput) {
  const f = frictionInput.parse(input);
  const { data, error } = await supabase
    .from("frictions")
    .insert({
      project_id: f.projectId,
      intervention_id: f.interventionId ?? null,
      step: f.step,
      document_path: f.documentPath,
      what: f.what,
      cost: f.cost,
      kind: f.kind ?? null,
      source: f.source,
      proposal: f.proposal,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

// Senza projectId: tutte quelle visibili (per l'admin, tutti i progetti).
export async function listFrictions(supabase: SupabaseClient, filter: { projectId?: string; status?: string } = {}) {
  let query = supabase.from("frictions").select(COLUMNS).order("created_at", { ascending: false });
  if (filter.projectId) query = query.eq("project_id", filter.projectId);
  if (filter.status) query = query.eq("status", filter.status);
  const { data, error } = await query;
  if (error) throw error;
  return ((data ?? []) as unknown as Raw[]).map(
    (r): FrictionRow => ({ ...r, author: r.author?.full_name ?? "", intervention: r.intervention?.code ?? null }),
  );
}

// Restituisce false se la RLS non ha lasciato cambiare la riga (non PM né admin).
export async function reviewFriction(supabase: SupabaseClient, id: string, review: z.input<typeof frictionReview>) {
  const r = frictionReview.parse(review);
  const { data, error } = await supabase
    .from("frictions")
    .update({ status: r.status, kind: r.kind, review_note: r.reviewNote })
    .eq("id", id)
    .select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}
