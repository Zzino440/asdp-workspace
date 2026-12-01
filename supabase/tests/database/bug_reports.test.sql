-- Test RLS delle segnalazioni dell'app: le invia ogni utente, ognuno vede le proprie e segna solo
-- «visto», l'admin le vede tutte, cambia stato e nota ed elimina.
-- Utenti del seed: 01 admin, 02 PM di PFS, 03 TL di PFS.
begin;
select plan(11);

-- Segnalazioni già nel DB (dati locali oltre il seed): l'admin le vede tutte, più quella del test.
select set_config('test.bugs_before', (select count(*)::text from public.bug_reports), true);

set local role authenticated;

-- TL invia una segnalazione.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.bug_reports (id, what, page, source)
    values ('91000000-0000-0000-0000-000000000001', 'La pagina non si carica', '/progetti', 'app')$$,
  'un utente invia una segnalazione');
select throws_ok(
  $$insert into public.bug_reports (what, source, created_by)
    values ('altro', 'app', '10000000-0000-0000-0000-000000000002')$$,
  '42501', null, 'non si segnala a nome di un altro');
select throws_ok(
  $$update public.bug_reports set status = 'risolta' where id = '91000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'chi ha segnalato non cambia lo stato');
select throws_ok(
  $$update public.bug_reports set what = 'riscritta' where id = '91000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'chi ha segnalato non riscrive il testo');

-- PM: non vede la segnalazione del TL.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.bug_reports where id = '91000000-0000-0000-0000-000000000001'), 0::bigint,
  'un altro utente non vede la segnalazione');

-- Admin: vede tutto e risponde; la risposta segna answered_at.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is((select count(*) from public.bug_reports), current_setting('test.bugs_before')::bigint + 1,
  'l''admin vede le segnalazioni di tutti');
select lives_ok(
  $$update public.bug_reports set status = 'risolta', admin_note = 'Corretto nella 0.62.1'
    where id = '91000000-0000-0000-0000-000000000001'$$,
  'l''admin cambia stato e nota');
select isnt((select answered_at from public.bug_reports where id = '91000000-0000-0000-0000-000000000001'), null,
  'la risposta dell''admin segna answered_at');

-- TL: vede la risposta, segna «visto», non elimina.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$update public.bug_reports set seen_at = now() where id = '91000000-0000-0000-0000-000000000001'$$,
  'chi ha segnalato segna la risposta come vista');
delete from public.bug_reports where id = '91000000-0000-0000-0000-000000000001';
select is((select count(*) from public.bug_reports where id = '91000000-0000-0000-0000-000000000001'), 1::bigint,
  'chi ha segnalato non elimina');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
delete from public.bug_reports where id = '91000000-0000-0000-0000-000000000001';
select is((select count(*) from public.bug_reports), current_setting('test.bugs_before')::bigint, 'l''admin elimina');

select * from finish();
rollback;
