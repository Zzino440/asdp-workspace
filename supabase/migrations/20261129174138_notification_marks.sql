-- Notifiche lette per documento e per singola notifica (src/lib/notifications.ts, isUnread): vince
-- l'ultima azione tra "letto fino a" (notification_reads), apertura del documento e segno manuale.

-- Ultima apertura di un documento: ne segna come lette le notifiche fino a quel momento.
create table public.document_reads (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  path text not null,
  read_at timestamptz not null default now(),
  primary key (user_id, project_id, path)
);

alter table public.document_reads enable row level security;

create policy document_reads_select on public.document_reads for select to authenticated
  using (user_id = (select auth.uid()));
create policy document_reads_insert on public.document_reads for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy document_reads_update on public.document_reads for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Segno manuale su una notifica: letta o di nuovo da leggere. Solo su eventi che l'utente vede
-- (la subquery passa dalla RLS di document_events).
create table public.notification_marks (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  event_id bigint not null references public.document_events (id) on delete cascade,
  unread boolean not null,
  marked_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

alter table public.notification_marks enable row level security;

create policy notification_marks_select on public.notification_marks for select to authenticated
  using (user_id = (select auth.uid()));
create policy notification_marks_insert on public.notification_marks for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.document_events e where e.id = event_id)
  );
create policy notification_marks_update on public.notification_marks for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.document_events e where e.id = event_id)
  );
