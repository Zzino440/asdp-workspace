-- Prima di dare l'app al team (analisi del 2026-11-29, blocco 1).

-- Una repo documenti appartiene a un solo progetto. Il controllo in TypeScript gira con la RLS
-- dell'utente e non vede i progetti di cui non è membro: il vincolo vale per tutti.
-- Se due progetti hanno già la stessa repo la migrazione si ferma e li elenca: va scollegata a mano.
do $$
declare
  dup text;
begin
  select string_agg(codes, '; ') into dup from (
    select string_agg(code, ', ') || ' → ' || max(coalesce(gitlab_project_path, gitlab_project_id::text)) as codes
    from public.projects
    where gitlab_project_id is not null or gitlab_project_path is not null
    group by coalesce(gitlab_project_id::text, ''), coalesce(gitlab_project_path, '')
    having count(*) > 1
  ) d;
  if dup is not null then
    raise exception 'Progetti con la stessa repo documenti: %', dup;
  end if;
end;
$$;
create unique index projects_gitlab_project_id_key on public.projects (gitlab_project_id)
  where gitlab_project_id is not null;
create unique index projects_gitlab_project_path_key on public.projects (gitlab_project_path)
  where gitlab_project_path is not null;

-- Le righe dell'indice puntano solo a file nella cartella dei documenti del progetto: chi ha "edit"
-- su un tipo (es. SUPPORTO, tutti i ruoli) non può inserire un percorso qualsiasi della repo e
-- poi leggerlo con readDocument o l'export. Niente ".." né "//" né backslash.
create function public.check_document_path()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  root text;
begin
  select regexp_replace(p.docs_root, '/?$', '/') into root from public.projects p where p.id = new.project_id;
  if root is null
    or left(new.path, length(root)) <> root
    or new.path ~ '(^|/)\.\.?(/|$)|//|\\' then
    raise exception 'Percorso fuori dalla cartella dei documenti del progetto: %', new.path
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger documents_path
  before insert or update of path, project_id on public.documents
  for each row execute function public.check_document_path();

-- Funzione di trigger: la chiama solo Postgres, nessun ruolo dell'API.
revoke execute on function public.check_document_path() from public, anon, authenticated;
