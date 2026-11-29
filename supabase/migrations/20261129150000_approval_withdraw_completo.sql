-- Ritiro dell'approvazione anche verso Completo (skill che aggiorna un documento Approvato e lo
-- rimanda subito in approvazione): stessa regola di withdrawsApproval in src/lib/approval-fields.ts.
-- Il server svuota i dati di approvazione prima di scrivere l'indice, quindi qui arrivano vuoti.
create or replace function public.check_document_approval()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  fields constant text[] := array['approvato_da', 'approvato_il', 'versione_approvata', 'evidenza_approvazione'];
  prev jsonb := case when tg_op = 'UPDATE' then coalesce(old.front_matter, '{}') else '{}' end;
  cur jsonb := coalesce(new.front_matter, '{}');
  f text;
  changed boolean;
  emptied boolean := true;
begin
  if auth.uid() is null
    or public.is_admin()
    or public.has_project_role(new.project_id, '{pm}')
    or (new.document_type is not null and public.document_level(new.project_id, new.document_type) >= 'approve') then
    return new;
  end if;

  changed := (prev->>'stato' = 'Approvato') is distinct from (cur->>'stato' = 'Approvato');
  foreach f in array fields loop
    -- Chiave assente e valore null valgono uguale, come in changesApproval.
    if coalesce(prev->f, 'null') is distinct from coalesce(cur->f, 'null') then
      changed := true;
    end if;
    if nullif(btrim(cur->>f), '') is not null then
      emptied := false;
    end if;
  end loop;

  if changed and not (prev->>'stato' = 'Approvato' and cur->>'stato' in ('In corso', 'Completo') and emptied) then
    raise exception 'Solo chi approva il documento ne cambia lo stato di approvazione.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

