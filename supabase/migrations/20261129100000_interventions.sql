-- Interventi: cicli ASDP dentro il progetto (sviluppo iniziale, evolutive), uno o più aperti
-- insieme. Il progetto è il prodotto del cliente e tiene repo, team, Teams e documenti di
-- prodotto (T2.2, T2.4); ogni intervento ha natura, fase, stato e i suoi documenti.
-- Design e decisioni: docs/ANALISI-INTERVENTI.md.

create table public.interventions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  code text not null check (code ~ '^I[0-9]{2,}$'),
  name text not null check (length(trim(name)) > 0),
  nature public.project_nature not null,
  current_phase smallint not null default 0 check (current_phase between 0 and 4),
  status text not null default 'aperto' check (status in ('aperto', 'chiuso')),
  start_date date,
  end_date date,
  created_at timestamptz not null default now(),
  unique (project_id, code),
  constraint interventions_dates_check check (end_date is null or start_date is null or end_date >= start_date)
);

alter table public.interventions enable row level security;

-- Li vede il team; li aprono, modificano e chiudono admin, PM e TL del progetto (decisione del
-- 2026-11-28). Nessuno li elimina dall'app: spariscono con il progetto.
create policy interventions_select on public.interventions for select to authenticated
  using (public.is_admin() or public.is_project_member(project_id));
create policy interventions_insert on public.interventions for insert to authenticated
  with check (public.is_admin() or public.has_project_role(project_id, '{pm,tl}'));
create policy interventions_update on public.interventions for update to authenticated
  using (public.is_admin() or public.has_project_role(project_id, '{pm,tl}'))
  with check (public.is_admin() or public.has_project_role(project_id, '{pm,tl}'));

-- La fase di un intervento torna indietro solo con l'admin, come quella del progetto.
create trigger interventions_phase_back
  before update of current_phase on public.interventions
  for each row execute function public.check_phase_back();

-- Un I01 per ogni progetto esistente, con natura, fase e date del progetto.
insert into public.interventions (project_id, code, name, nature, current_phase, status, start_date, end_date, created_at)
select
  id,
  'I01',
  case nature when 'evolutiva' then 'Evolutiva' else 'Sviluppo iniziale' end,
  nature,
  current_phase,
  case when status = 'chiuso' then 'chiuso' else 'aperto' end,
  start_date,
  end_date,
  created_at
from public.projects;

-- Ogni progetto nuovo nasce con I01, che prende natura e date scelte nel wizard.
create function public.create_first_intervention()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into public.interventions (project_id, code, name, nature, current_phase, start_date, end_date)
  values (
    new.id,
    'I01',
    case new.nature when 'evolutiva' then 'Evolutiva' else 'Sviluppo iniziale' end,
    new.nature,
    new.current_phase,
    new.start_date,
    new.end_date
  );
  return new;
end;
$$;

create trigger projects_first_intervention
  after insert on public.projects
  for each row execute function public.create_first_intervention();

revoke execute on function public.create_first_intervention() from public, anon, authenticated;

-- Tipi di prodotto (un file per progetto, rivisto a ogni intervento) e d'intervento (uno per
-- intervento). File di supporto e allegati restano del progetto.
alter table public.document_types
  add column scope text not null default 'intervento' check (scope in ('prodotto', 'intervento'));

update public.document_types set scope = 'prodotto' where code in ('T2.2', 'T2.4', 'SUPPORTO', 'ALLEGATI');

-- Intervento di un documento d'intervento, dal percorso (<docs_root>interventi/I02/…; alla radice
-- = I01). Lo scrive l'indicizzazione; null per i documenti di prodotto, di supporto e senza tipo.
alter table public.documents add column intervention text;

update public.documents d set intervention = 'I01'
from public.document_types t
where t.code = d.document_type and t.scope = 'intervento';

-- «Nessuna modifica per questo intervento» su un documento di prodotto: evento con kind
-- 'confirm' e l'intervento a cui vale. Chiude il passo «da rivedere» senza una nuova versione.
alter table public.document_events add column intervention text;

alter table public.document_events drop constraint document_events_kind_check;
alter table public.document_events
  add constraint document_events_kind_check
    check (kind in ('complete', 'approve', 'request_changes', 'revoke', 'answer', 'confirm')),
  add constraint document_events_confirm_intervention check (kind is distinct from 'confirm' or intervention is not null);

-- Come prima, e in più: anche confermare un documento di prodotto lo fa solo chi approva.
drop policy document_events_insert_editor on public.document_events;
create policy document_events_insert_editor on public.document_events for insert to authenticated
  with check (
    public.document_level(project_id, document_type) >= 'edit'
    and author_id = (select auth.uid())
    and (
      kind is null
      or kind not in ('approve', 'request_changes', 'revoke', 'confirm')
      or public.document_level(project_id, document_type) = 'approve'
    )
  );
