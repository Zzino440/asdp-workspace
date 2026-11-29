-- Un intervento chiuso non cambia nome, natura né date: va riaperto prima (analisi del
-- 2026-11-29). Cambiare la natura di un intervento chiuso cambiava i tipi facoltativi del suo
-- Percorso a cose fatte. Chiudere e riaprire restano ammessi; senza utente (SQL, service role) passa.
create function public.check_intervention_closed()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null
    and old.status = 'chiuso' and new.status = 'chiuso'
    and (new.name, new.nature, new.start_date, new.end_date)
      is distinct from (old.name, old.nature, old.start_date, old.end_date) then
    raise exception 'L''intervento è chiuso: riaprilo prima di modificarlo.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger interventions_closed
  before update of name, nature, start_date, end_date on public.interventions
  for each row execute function public.check_intervention_closed();

revoke execute on function public.check_intervention_closed() from public, anon, authenticated;
