-- Regole degli interventi (analisi del 2026-11-29, blocco 3).

-- Fase di un intervento: avanti di una fase alla volta (admin, PM o TL), indietro solo l'admin,
-- niente cambi su un intervento chiuso (va riaperto). Senza utente (SQL editor, service role) passa.
create function public.check_intervention_phase()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null or new.current_phase = old.current_phase then
    return new;
  end if;
  if old.status = 'chiuso' and new.status = 'chiuso' then
    raise exception 'L''intervento è chiuso: riaprilo prima di cambiarne la fase.' using errcode = '42501';
  end if;
  if not public.is_admin() then
    if new.current_phase < old.current_phase then
      raise exception 'Solo un amministratore può riportare l''intervento a una fase precedente.' using errcode = '42501';
    end if;
    if new.current_phase > old.current_phase + 1 then
      raise exception 'L''intervento passa alla fase successiva una alla volta.' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger interventions_phase_back on public.interventions;
create trigger interventions_phase
  before update of current_phase on public.interventions
  for each row execute function public.check_intervention_phase();

revoke execute on function public.check_intervention_phase() from public, anon, authenticated;

-- I01 di un progetto nuovo parte dalla Fase 1 se per la sua natura tutti i documenti della Fase 0
-- sono facoltativi, come gli interventi aperti dopo (createIntervention).
create or replace function public.create_first_intervention()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  skips_setup boolean := new.current_phase = 0
    and exists (select 1 from public.document_types t where t.phase = 0 and t.skill_name is not null)
    and not exists (
      select 1 from public.document_types t
      where t.phase = 0 and t.skill_name is not null and not (new.nature = any (coalesce(t.optional_for, '{}')))
    );
begin
  insert into public.interventions (project_id, code, name, nature, current_phase, start_date, end_date)
  values (
    new.id,
    'I01',
    case new.nature when 'evolutiva' then 'Evolutiva' else 'Sviluppo iniziale' end,
    new.nature,
    case when skips_setup then 1 else new.current_phase end,
    new.start_date,
    new.end_date
  );
  return new;
end;
$$;
