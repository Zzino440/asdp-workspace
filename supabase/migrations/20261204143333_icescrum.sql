-- Invio del backlog (T4.1) a iceScrum (docs/INTEGRAZIONE-ICESCRUM.md).
-- Progetto iceScrum del progetto (codice, es. ASDPTEST): lo impostano admin e PM nelle Impostazioni.
alter table public.projects add column icescrum_project_key text;

-- Token personale di iceScrum con cui l'utente invia il backlog (src/lib/icescrum.ts). Il token è
-- cifrato dall'app (ICESCRUM_TOKEN_KEY) e lo vede solo l'utente.
create table public.icescrum_accounts (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  token text not null,
  updated_at timestamptz not null default now()
);

alter table public.icescrum_accounts enable row level security;

create policy icescrum_accounts_own on public.icescrum_accounts for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Interruttore dell'integrazione iceScrum (Amministrazione → Impostazioni): spento di default, perché
-- scrive su un sistema esterno. Vale anche per le prossime funzioni iceScrum.
alter table public.app_settings add column icescrum_enabled boolean not null default false;
