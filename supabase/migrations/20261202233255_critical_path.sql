-- Percorso critico di un intervento (decisione del 2026-12-03): si salvano solo le durate che PM o
-- TL danno ai passi e la data «Documenti pronti entro». Inizio, fine, margine e catena critica si
-- calcolano in lettura (src/lib/critical-path.ts) dai documenti e dai loro eventi, così un documento
-- chiuso prima sposta il piano senza toccarlo.

-- Durata di un passo che nessuno ha ancora stimato, in giorni lavorativi.
alter table public.document_types
  add column default_days smallint not null default 3 check (default_days between 1 and 60);

update public.document_types set default_days = case code
  when 'T0.1a' then 2
  when 'T0.1' then 1
  when 'P1.3' then 5
  when 'T1.4' then 8
  when 'T2.2' then 5
  when 'T2.4' then 2
  when 'T2.7' then 3
  when 'T3.1' then 2
  when 'T4.1' then 3
  when 'T4.2' then 4
  when 'T4.3-INDEX' then 2
  when 'T4.3-part' then 3
  else 3
end;

-- Data entro cui i documenti dell'intervento devono essere pronti: lo scostamento del piano si
-- misura su questa. end_date resta la fine dell'intervento (consegna del software).
alter table public.interventions add column docs_due_date date;

-- Durata data a un passo dell'intervento: un tipo di documento, o un tipo per una Feature
-- (feature = '' per i passi che non sono di una Feature, e per la prima Feature ancora senza documenti).
create table public.intervention_step_plans (
  intervention_id uuid not null references public.interventions (id) on delete cascade,
  type_code text not null references public.document_types (code),
  feature text not null default '',
  days smallint not null check (days between 1 and 60),
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (intervention_id, type_code, feature)
);

alter table public.intervention_step_plans enable row level security;

-- Le vede il team; le scrivono admin, PM e TL del progetto (chi gestisce gli interventi), solo su
-- un intervento aperto.
create policy intervention_step_plans_select on public.intervention_step_plans for select to authenticated
  using (exists (
    select 1 from public.interventions i
    where i.id = intervention_id and (public.is_admin() or public.is_project_member(i.project_id))
  ));
create policy intervention_step_plans_insert on public.intervention_step_plans for insert to authenticated
  with check (exists (
    select 1 from public.interventions i
    where i.id = intervention_id and i.status = 'aperto'
      and (public.is_admin() or public.has_project_role(i.project_id, '{pm,tl}'))
  ));
create policy intervention_step_plans_update on public.intervention_step_plans for update to authenticated
  using (exists (
    select 1 from public.interventions i
    where i.id = intervention_id and i.status = 'aperto'
      and (public.is_admin() or public.has_project_role(i.project_id, '{pm,tl}'))
  ))
  with check (exists (
    select 1 from public.interventions i
    where i.id = intervention_id and i.status = 'aperto'
      and (public.is_admin() or public.has_project_role(i.project_id, '{pm,tl}'))
  ));
create policy intervention_step_plans_delete on public.intervention_step_plans for delete to authenticated
  using (exists (
    select 1 from public.interventions i
    where i.id = intervention_id and i.status = 'aperto'
      and (public.is_admin() or public.has_project_role(i.project_id, '{pm,tl}'))
  ));

-- Date reali di un documento, dagli eventi: inizio = primo salvataggio; fine = l'ultima volta che è
-- stato segnato Completo (se non c'è, l'ultima approvazione); last_at = ultimo salvataggio, per i
-- documenti chiusi con un push diretto su GitLab, che non ha un tipo. security_invoker: vale la RLS
-- di document_events per chi legge.
create view public.document_step_dates with (security_invoker = true) as
select
  project_id,
  path,
  min(created_at) as started_at,
  coalesce(max(created_at) filter (where kind = 'complete'), max(created_at) filter (where kind = 'approve')) as done_at,
  max(created_at) as last_at
from public.document_events
group by project_id, path;

revoke all on public.document_step_dates from anon;
