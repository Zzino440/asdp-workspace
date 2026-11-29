-- Un codice d'intervento eliminato non torna disponibile (analisi del 2026-11-29). Prima, eliminato
-- l'ultimo (es. I04), il successivo rinasceva I04: trovava su Teams le copie rimaste in ASDP/I04/ e
-- su GitLab lo storico di interventi/I04/ si mescolava con quello nuovo. delete_intervention segna il
-- codice qui; createIntervention ne tiene conto e il trigger rifiuta un insert con un codice ritirato.
create table public.retired_intervention_codes (
  project_id uuid not null references public.projects (id) on delete cascade,
  code text not null,
  retired_at timestamptz not null default now(),
  primary key (project_id, code)
);

alter table public.retired_intervention_codes enable row level security;

-- Lettura come gli interventi; nessuna policy di scrittura: si scrive solo da delete_intervention.
create policy retired_intervention_codes_select on public.retired_intervention_codes for select to authenticated
  using (public.is_admin() or public.is_project_member(project_id));

create function public.check_intervention_code_retired()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.retired_intervention_codes r
    where r.project_id = new.project_id and r.code = new.code
  ) then
    raise exception 'Il codice % è di un intervento eliminato: non si riusa.', new.code using errcode = '23505';
  end if;
  return new;
end;
$$;

create trigger interventions_code_retired
  before insert or update of code on public.interventions
  for each row execute function public.check_intervention_code_retired();

revoke execute on function public.check_intervention_code_retired() from public, anon, authenticated;

-- Come in 20261129185324_intervention_delete.sql, più il codice ritirato.
create or replace function public.delete_intervention(p_intervention_id uuid)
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
  insert into public.retired_intervention_codes (project_id, code)
  values (target.project_id, target.code)
  on conflict do nothing;
end;
$$;

revoke execute on function public.delete_intervention(uuid) from public, anon;
grant execute on function public.delete_intervention(uuid) to authenticated;
