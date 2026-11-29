-- Eliminazione di un intervento creato per sbaglio o che non si fa più (decisione del 2026-11-29):
-- admin e PM del progetto, mai I01 (i suoi documenti stanno alla radice). Il service layer cancella
-- prima la cartella <docs_root>interventi/<codice>/ su GitLab, poi chiama questa funzione, che toglie
-- in una transazione intervento, indice, attività (notifiche e conferme comprese), pubblicazioni e
-- letture dei suoi documenti. Nessuna policy di delete: si passa solo da qui.
create function public.delete_intervention(p_intervention_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.interventions;
  folder text;
begin
  select * into target from public.interventions where id = p_intervention_id;
  if not found or not (public.is_admin() or public.has_project_role(target.project_id, '{pm}')) then
    raise exception 'Solo l''amministratore o il PM del progetto eliminano un intervento.' using errcode = '42501';
  end if;
  if target.code = 'I01' then
    raise exception 'I01 non si elimina.' using errcode = '22023';
  end if;

  select regexp_replace(p.docs_root, '/?$', '/') || 'interventi/' || target.code || '/' into folder
  from public.projects p where p.id = target.project_id;

  delete from public.document_events
  where project_id = target.project_id and (intervention = target.code or starts_with(path, folder));
  delete from public.document_publications where project_id = target.project_id and starts_with(path, folder);
  delete from public.document_reads where project_id = target.project_id and starts_with(path, folder);
  delete from public.documents
  where project_id = target.project_id and (intervention = target.code or starts_with(path, folder));
  delete from public.interventions where id = target.id;
end;
$$;

revoke execute on function public.delete_intervention(uuid) from public, anon;
grant execute on function public.delete_intervention(uuid) to authenticated;
