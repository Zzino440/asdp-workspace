-- Feature del backlog nell'indice: per il CSV della T4.1 l'elenco [{ code, name }] letto da GitLab
-- quando si indicizza (src/lib/documents/index.ts). Dopo il gate G1 il Percorso prende da qui le
-- Feature dell'intervento, senza rileggere il CSV a ogni apertura. Null per ogni altro file.
alter table public.documents add column features jsonb;
