-- Prima di dare l'app al team, decisioni del 2026-11-29.

-- 1. La repo documenti la collega solo l'admin: chi la cambia sceglie quali file legge l'app con il
-- proprio token GitLab. Il PM aggiorna il resto del progetto (RLS projects_update). Passa il
-- riallineamento di indexProject: stessa repo (stesso numero), cambia solo il percorso perché la
-- repo è stata spostata o rinominata su GitLab. Senza utente (SQL editor, service role) passa.
create function public.check_project_repository()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_admin() then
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

create trigger projects_repository
  before update of gitlab_project_id, gitlab_project_path, gitlab_branch, docs_root on public.projects
  for each row execute function public.check_project_repository();

revoke execute on function public.check_project_repository() from public, anon, authenticated;

-- 2. Lo stato di approvazione nell'indice lo cambia solo chi approva il tipo: chi ha solo "edit" non
-- scrive a mano (PostgREST) stato Approvato o i dati di approvazione nel front_matter. È la regola
-- di changesApproval (src/lib/approval-fields.ts), da tenere allineata: ammesso il ritiro
-- dell'approvazione (Approvato → In corso con i dati vuoti). Admin e PM restano fuori: scrivono già
-- tutto l'indice (documents_write) e fanno il reindex, che riporta lo stato da GitLab.
create function public.check_document_approval()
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

  if changed and not (prev->>'stato' = 'Approvato' and cur->>'stato' = 'In corso' and emptied) then
    raise exception 'Solo chi approva il documento ne cambia lo stato di approvazione.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger documents_approval
  before insert or update of front_matter on public.documents
  for each row execute function public.check_document_approval();

revoke execute on function public.check_document_approval() from public, anon, authenticated;
