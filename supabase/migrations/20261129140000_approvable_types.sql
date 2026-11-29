-- Coda delle approvazioni (analisi del 2026-11-29, blocco 4): i tipi che l'utente approva in ogni
-- suo progetto, in una sola chiamata invece di una document_level() per progetto e tipo. Stessa
-- regola di document_level (unione dei ruoli); l'admin approva tutto e non serve chiamarla.
create function public.my_approvable_types()
returns table (project_id uuid, document_type text)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct m.project_id, rp.document_type
  from public.project_members m
  join public.role_permissions rp on rp.role = any (m.roles) and rp.level = 'approve'
  where m.user_id = auth.uid();
$$;

revoke execute on function public.my_approvable_types() from public, anon;

-- Righe dell'indice non viste dall'ultimo reindex (pulizia per indexed_at).
create index documents_project_indexed_at on public.documents (project_id, indexed_at);
