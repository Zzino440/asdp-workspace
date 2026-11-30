-- «Non serve in questo intervento» (decisione del 2026-11-30): admin o PM segnano un tipo di
-- documento non ancora creato come saltato nell'intervento. Nel Percorso vale come facoltativo:
-- non è un passo aperto, non è un prerequisito e non conta nell'avanzamento; se lo si crea conta
-- di nuovo. I portanti (requisiti, analisi funzionale, backlog, analisi tecnica) non si saltano.

alter table public.document_types add column skippable boolean not null default true;

update public.document_types set skippable = false where code in ('P1.3', 'T1.4', 'T4.1', 'T4.2');

create table public.intervention_skipped_types (
  intervention_id uuid not null references public.interventions (id) on delete cascade,
  type_code text not null references public.document_types (code),
  skipped_by uuid default auth.uid() references public.profiles (id) on delete set null,
  skipped_at timestamptz not null default now(),
  primary key (intervention_id, type_code)
);

alter table public.intervention_skipped_types enable row level security;

-- Li vede il team; li aggiungono e tolgono admin e PM del progetto, solo su un intervento aperto.
create policy intervention_skipped_types_select on public.intervention_skipped_types for select to authenticated
  using (exists (
    select 1 from public.interventions i
    where i.id = intervention_id and (public.is_admin() or public.is_project_member(i.project_id))
  ));
create policy intervention_skipped_types_insert on public.intervention_skipped_types for insert to authenticated
  with check (
    skipped_by = (select auth.uid())
    and exists (select 1 from public.document_types t where t.code = type_code and t.skippable)
    and exists (
      select 1 from public.interventions i
      where i.id = intervention_id and i.status = 'aperto'
        and (public.is_admin() or public.has_project_role(i.project_id, '{pm}'))
    )
  );
create policy intervention_skipped_types_delete on public.intervention_skipped_types for delete to authenticated
  using (exists (
    select 1 from public.interventions i
    where i.id = intervention_id and i.status = 'aperto'
      and (public.is_admin() or public.has_project_role(i.project_id, '{pm}'))
  ));
