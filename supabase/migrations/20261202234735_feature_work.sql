-- Passo «Sviluppo» del Percorso critico (decisione del 2026-12-03): dopo i documenti di una Feature
-- viene lo sviluppo, che non è un documento. PM o TL gli danno una durata e ne segnano a mano
-- inizio e fine: l'app oggi non ha un segnale di fine sviluppo. Con questo passo il piano arriva
-- alla consegna e lo scostamento si misura sulla fine dell'intervento (end_date);
-- docs_due_date resta un traguardo intermedio.

-- Una riga per intervento e Feature (feature = '' per la prima Feature ancora senza documenti).
create table public.intervention_feature_work (
  intervention_id uuid not null references public.interventions (id) on delete cascade,
  feature text not null default '',
  days smallint check (days between 1 and 250),
  started_on date,
  done_on date,
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (intervention_id, feature),
  constraint intervention_feature_work_dates check (done_on is null or (started_on is not null and done_on >= started_on))
);

alter table public.intervention_feature_work enable row level security;

-- Come le durate dei passi: le vede il team; le scrivono admin, PM e TL del progetto, solo su un
-- intervento aperto.
create policy intervention_feature_work_select on public.intervention_feature_work for select to authenticated
  using (exists (
    select 1 from public.interventions i
    where i.id = intervention_id and (public.is_admin() or public.is_project_member(i.project_id))
  ));
create policy intervention_feature_work_insert on public.intervention_feature_work for insert to authenticated
  with check (exists (
    select 1 from public.interventions i
    where i.id = intervention_id and i.status = 'aperto'
      and (public.is_admin() or public.has_project_role(i.project_id, '{pm,tl}'))
  ));
create policy intervention_feature_work_update on public.intervention_feature_work for update to authenticated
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
