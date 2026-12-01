-- Test RLS delle preferenze personali: ognuno vede e scrive solo la propria riga.
-- Utenti del seed: 02 PM, 05 senza progetti.
begin;
select plan(4);

-- Righe lasciate dall'uso in locale: il test parte da utenti senza preferenze (rollback alla fine).
delete from public.user_preferences
where user_id in ('10000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000005');

set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.user_preferences (show_help) values (false)$$,
  'l''utente salva le proprie preferenze');
select throws_ok(
  $$insert into public.user_preferences (user_id, show_help)
    values ('10000000-0000-0000-0000-000000000005', false)$$,
  '42501', null, 'l''utente non salva le preferenze di un altro');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);
select is((select count(*) from public.user_preferences), 0::bigint, 'un altro utente non vede le preferenze');
update public.user_preferences set show_help = true;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select show_help from public.user_preferences), false, 'un altro utente non cambia le preferenze');

select * from finish();
rollback;
