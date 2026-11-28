-- Notifiche nell'app: si calcolano in lettura da document_events (src/lib/notifications.ts).

-- Chi ha fatto il salvataggio, per non notificare a nessuno i propri eventi. Lo riempie il
-- default; i push diretti su GitLab (webhook, service role) restano senza autore.
alter table public.document_events
  add column author_id uuid default auth.uid() references public.profiles (id) on delete set null;

-- Come prima, ma nessuno registra un evento a nome di un altro.
drop policy document_events_insert_editor on public.document_events;
create policy document_events_insert_editor on public.document_events for insert to authenticated
  with check (
    public.document_level(project_id, document_type) >= 'edit'
    and author_id = (select auth.uid())
  );

-- Notifiche lette: una data per utente ("letto fino a"), aggiornata aprendo /notifiche.
create table public.notification_reads (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  read_at timestamptz not null default now()
);

alter table public.notification_reads enable row level security;

create policy notification_reads_select on public.notification_reads for select to authenticated
  using (user_id = (select auth.uid()));
create policy notification_reads_insert on public.notification_reads for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy notification_reads_update on public.notification_reads for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
