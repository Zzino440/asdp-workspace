-- Chi crea i progetti: l'admin e gli utenti con il permesso «Può creare progetti» (lo attiva l'admin
-- in Amministrazione › Utenti; profiles lo modifica solo l'admin). Chi crea un progetto senza
-- essere admin ne diventa PM, così lo vede e lo gestisce. La repo documenti la collega o la crea
-- anche lui finché il progetto non ne ha una; cambiarla dopo resta dell'admin.

alter table public.profiles add column can_create_projects boolean not null default false;

create function public.can_create_projects()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_admin or p.can_create_projects from public.profiles p where p.id = auth.uid()), false);
$$;
revoke execute on function public.can_create_projects() from public, anon;

drop policy projects_admin_insert on public.projects;
create policy projects_insert on public.projects for insert to authenticated
  with check (public.can_create_projects());

-- Chi crea progetti sceglie PM e TL tra tutti gli utenti.
create policy profiles_select_creator on public.profiles for select to authenticated
  using (public.can_create_projects());

-- Il creatore non admin entra nel team come PM.
create function public.add_project_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    insert into public.project_members (project_id, user_id, roles) values (new.id, auth.uid(), '{pm}');
  end if;
  return new;
end;
$$;
revoke execute on function public.add_project_creator() from public, anon, authenticated;

create trigger projects_add_creator
  after insert on public.projects
  for each row execute function public.add_project_creator();

-- Repo documenti: oltre all'admin, la collega il PM che può creare progetti finché il progetto
-- non ne ha una (es. «Crea su GitLab» dopo la creazione).
create or replace function public.check_project_repository()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if old.gitlab_project_id is null and public.can_create_projects() and public.has_project_role(new.id, '{pm}') then
    return new;
  end if;
  if new.gitlab_project_id is distinct from old.gitlab_project_id
    or new.gitlab_branch is distinct from old.gitlab_branch
    or new.docs_root is distinct from old.docs_root
    or (new.gitlab_project_path is distinct from old.gitlab_project_path and old.gitlab_project_id is null) then
    raise exception 'Solo un amministratore collega la repo documenti del progetto.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

-- Codice già usato? Chi crea progetti non vede quelli degli altri: lo chiede al database.
create function public.project_code_taken(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.can_create_projects()
    and exists (select 1 from public.projects where lower(code) = lower(trim(p_code)));
$$;
revoke execute on function public.project_code_taken(text) from public, anon;
