-- Test RLS della chiave Fathom collegata: ognuno vede e scrive solo la propria riga.
-- Utenti del seed: 02 PM, 05 senza progetti.
begin;
select plan(3);

set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.fathom_accounts (api_key) values ('v1:chiave-pm')$$,
  'l''utente salva la propria chiave');
select throws_ok(
  $$insert into public.fathom_accounts (user_id, api_key)
    values ('10000000-0000-0000-0000-000000000005', 'v1:chiave-altro')$$,
  '42501', null, 'l''utente non salva la chiave di un altro');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);
select is((select count(*) from public.fathom_accounts), 0::bigint, 'un altro utente non vede la chiave');

select * from finish();
rollback;
