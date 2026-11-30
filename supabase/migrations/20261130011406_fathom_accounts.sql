-- Riunioni da Fathom: chiave API personale con cui l'utente importa le trascrizioni delle sue
-- riunioni nei file di supporto di un progetto (src/lib/fathom.ts). La chiave è cifrata dall'app
-- (FATHOM_TOKEN_KEY) e la vede solo l'utente.
create table public.fathom_accounts (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  api_key text not null,
  updated_at timestamptz not null default now()
);

alter table public.fathom_accounts enable row level security;

create policy fathom_accounts_own on public.fathom_accounts for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
