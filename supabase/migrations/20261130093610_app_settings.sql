-- Impostazioni dell'app: una sola riga, la leggono tutti gli autenticati e la cambia solo l'admin
-- (Amministrazione → Impostazioni). ai_enabled accende le funzioni AI integrate (src/lib/ai.ts),
-- che restano spente anche senza GOOGLE_GENERATIVE_AI_API_KEY.
create table public.app_settings (
  id boolean primary key default true check (id),
  ai_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.app_settings default values;

alter table public.app_settings enable row level security;

create policy app_settings_read on public.app_settings for select to authenticated using (true);

create policy app_settings_admin on public.app_settings for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
