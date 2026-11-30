-- Preferenze personali dell'utente (pagina Preferenze): aiuti nelle pagine e scheda di benvenuto.
-- Nessuna riga = valori di default (aiuti accesi, benvenuto da vedere). Ognuno vede e scrive solo
-- la propria riga.
create table public.user_preferences (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  show_help boolean not null default true,
  welcome_dismissed boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

create policy user_preferences_own on public.user_preferences for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
