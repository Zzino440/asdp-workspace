-- Segnalazioni di problemi dell'app (bug, pagine che non caricano): le invia ogni utente dall'app, dalla
-- pagina d'errore o da Claude (report_bug); le gestisce l'admin cambiando stato e nota. Diverse dalle
-- frizioni (frictions): riguardano l'app e non il metodo, il progetto è facoltativo. Chi segnala vede
-- solo le proprie.
create table public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  what text not null check (length(trim(what)) > 0),
  page text,
  project_id uuid references public.projects (id) on delete set null,
  digest text,
  app_version text,
  user_agent text,
  source text not null check (source in ('app', 'errore', 'mcp')),
  status text not null default 'nuova' check (status in ('nuova', 'in_lavorazione', 'risolta', 'scartata')),
  admin_note text,
  -- Ultima volta che l'admin ha cambiato stato o nota, e ultima volta che chi ha segnalato ha aperto
  -- «Segnalazioni»: answered_at più recente di seen_at = risposta ancora da leggere.
  answered_at timestamptz,
  seen_at timestamptz,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bug_reports_created on public.bug_reports (created_at desc);
create index bug_reports_author on public.bug_reports (created_by);

alter table public.bug_reports enable row level security;
revoke all on public.bug_reports from anon;

create policy bug_reports_select on public.bug_reports for select to authenticated
  using (public.is_admin() or created_by = (select auth.uid()));

create policy bug_reports_insert on public.bug_reports for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy bug_reports_update on public.bug_reports for update to authenticated
  using (public.is_admin() or created_by = (select auth.uid()))
  with check (public.is_admin() or created_by = (select auth.uid()));

create policy bug_reports_delete on public.bug_reports for delete to authenticated
  using (public.is_admin());

-- Chi ha segnalato segna solo «visto» (seen_at); stato e nota li cambia l'admin, e quel cambio
-- aggiorna answered_at. Senza utente (SQL editor, service role) passa.
create function public.check_bug_report_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if (new.status, new.admin_note) is distinct from (old.status, old.admin_note) then
    new.answered_at := now();
  end if;
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if (new.what, new.page, new.project_id, new.digest, new.app_version, new.user_agent, new.source, new.status,
      new.admin_note, new.created_by, new.created_at)
     is distinct from
     (old.what, old.page, old.project_id, old.digest, old.app_version, old.user_agent, old.source, old.status,
      old.admin_note, old.created_by, old.created_at) then
    raise exception 'Una segnalazione inviata non si modifica.' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke execute on function public.check_bug_report_update() from public, anon, authenticated;

create trigger bug_reports_update
  before update on public.bug_reports
  for each row execute function public.check_bug_report_update();
