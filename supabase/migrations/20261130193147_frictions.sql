-- Frizioni del framework (template G-REGISTRO_FRIZIONI di delivery-tech): una riga per ogni volta che
-- il metodo non ha retto. Dati dell'app e non un documento su GitLab, così si leggono anche tra
-- progetti (decisione del 2026-11-30). Le segnalano i membri del progetto e l'admin (app o MCP); il PM le
-- rivede a fine fase cambiando stato, tipo e nota; l'admin le vede tutte.
create table public.frictions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  intervention_id uuid references public.interventions (id) on delete set null,
  step text not null check (length(trim(step)) > 0),
  document_path text,
  what text not null check (length(trim(what)) > 0),
  cost text,
  kind text check (kind in ('lacuna_framework', 'errore_esecuzione')),
  source text not null check (source in ('persona', 'domanda', 'segnale')),
  proposal text,
  status text not null default 'aperta' check (status in ('aperta', 'valutata', 'applicata', 'scartata')),
  review_note text,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index frictions_project_created on public.frictions (project_id, created_at desc);

alter table public.frictions enable row level security;
revoke all on public.frictions from anon;

create policy frictions_select on public.frictions for select to authenticated
  using (public.is_admin() or public.is_project_member(project_id));

create policy frictions_insert on public.frictions for insert to authenticated
  with check ((public.is_admin() or public.is_project_member(project_id)) and created_by = (select auth.uid()));

create policy frictions_update on public.frictions for update to authenticated
  using (public.is_admin() or public.has_project_role(project_id, '{pm}'))
  with check (public.is_admin() or public.has_project_role(project_id, '{pm}'));

create policy frictions_delete on public.frictions for delete to authenticated
  using (public.is_admin());

-- Il PM rivede, non riscrive: chi non è admin cambia solo stato, tipo e nota di revisione.
-- Senza utente (SQL editor, service role) passa.
create function public.check_friction_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if (new.project_id, new.intervention_id, new.step, new.document_path, new.what, new.cost, new.source,
      new.proposal, new.created_by, new.created_at)
     is distinct from
     (old.project_id, old.intervention_id, old.step, old.document_path, old.what, old.cost, old.source,
      old.proposal, old.created_by, old.created_at) then
    raise exception 'Nella revisione si cambiano solo stato, tipo e nota.' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke execute on function public.check_friction_review() from public, anon, authenticated;

create trigger frictions_review
  before update on public.frictions
  for each row execute function public.check_friction_review();
