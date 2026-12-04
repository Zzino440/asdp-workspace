-- Test RLS delle impostazioni dell'app: tutti le leggono, solo l'admin le cambia.
-- Utenti del seed: 01 admin, 02 PM.
begin;
select plan(6);

set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.app_settings), 1::bigint, 'il PM legge le impostazioni');
with u as (update public.app_settings set ai_enabled = true returning 1)
  select is(count(*)::int, 0, 'il PM non cambia le impostazioni') from u;
with u as (update public.app_settings set critical_path_enabled = false returning 1)
  select is(count(*)::int, 0, 'il PM non spegne il Percorso critico') from u;
with u as (update public.app_settings set icescrum_enabled = true returning 1)
  select is(count(*)::int, 0, 'il PM non accende iceScrum') from u;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
with u as (update public.app_settings set ai_enabled = true returning 1)
  select is(count(*)::int, 1, 'l''admin accende le funzioni AI') from u;
select throws_ok(
  $$insert into public.app_settings (id) values (true)$$,
  '42501', null, 'nessuno aggiunge una seconda riga');

select * from finish();
rollback;
