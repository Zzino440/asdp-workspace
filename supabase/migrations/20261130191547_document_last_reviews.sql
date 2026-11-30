-- Ultimo passo del flusso di approvazione di ogni documento (Completo, Approvato, Richiede
-- modifiche, Revoca): una riga per documento, così il Percorso sa se ci sono modifiche richieste
-- senza leggere tutta la storia degli eventi. security_invoker: vale la RLS di document_events
-- per chi legge.
create view public.document_last_reviews with (security_invoker = true) as
select distinct on (project_id, path) project_id, path, kind, commit_id, author_name, detail, created_at
from public.document_events
where kind in ('complete', 'approve', 'request_changes', 'revoke')
order by project_id, path, created_at desc, commit_id;

revoke all on public.document_last_reviews from anon;
