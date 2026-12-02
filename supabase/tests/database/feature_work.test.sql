-- Test della migrazione feature_work: durata e date dello sviluppo di una Feature le scrivono admin,
-- PM e TL del progetto su un intervento aperto. Utenti del seed: 02 PM e 03 TL di PFS (progetto 01),
-- 04 AF di APA (progetto 03), 05 senza progetti.
begin;
select plan(7);

set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.intervention_feature_work (intervention_id, feature, days)
    select id, 'F01', 10 from public.interventions where project_id = '20000000-0000-0000-0000-000000000003' and code = 'I01'$$,
  '42501', null, 'l''AF non pianifica lo sviluppo');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.intervention_feature_work (intervention_id, feature, days)
    select id, 'F01', 10 from public.interventions where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  'il TL dà una durata allo sviluppo di una Feature');
select throws_ok(
  $$update public.intervention_feature_work set done_on = '2026-12-10'$$,
  '23514', null, 'la fine senza inizio non si registra');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
with u as (update public.intervention_feature_work set started_on = '2026-12-01', done_on = '2026-12-10' returning 1)
select is(count(*)::int, 1, 'il PM segna inizio e fine') from u;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);
select is((select count(*)::int from public.intervention_feature_work), 0, 'chi non è nel team non lo vede');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
update public.interventions set status = 'chiuso'
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01';
with u as (update public.intervention_feature_work set days = 5 returning 1)
select is(count(*)::int, 0, 'su un intervento chiuso non si cambia') from u;
select throws_ok(
  $$insert into public.intervention_feature_work (intervention_id, feature, days)
    select id, 'F02', 5 from public.interventions where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '42501', null, 'né si aggiunge');

select * from finish();
rollback;
