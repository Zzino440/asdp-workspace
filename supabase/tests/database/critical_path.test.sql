-- Test della migrazione critical_path: le durate dei passi le scrivono admin, PM e TL del progetto
-- su un intervento aperto; il team le legge. Utenti del seed: 02 PM e 03 TL di PFS (progetto 01),
-- 04 AF di APA (progetto 03), 05 senza progetti.
begin;
select plan(10);

select is((select default_days::int from public.document_types where code = 'T1.4'), 8, 'ogni tipo ha una durata predefinita');

set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.intervention_step_plans (intervention_id, type_code, days)
    select id, 'T1.4', 5 from public.interventions where project_id = '20000000-0000-0000-0000-000000000003' and code = 'I01'$$,
  '42501', null, 'l''AF non dà durate ai passi');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.intervention_step_plans (intervention_id, type_code, feature, days)
    select id, 'T4.2', 'F01', 6 from public.interventions where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  'il TL dà una durata al passo di una Feature');
select throws_ok(
  $$insert into public.intervention_step_plans (intervention_id, type_code, days)
    select id, 'T1.4', 0 from public.interventions where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '23514', null, 'la durata è almeno un giorno');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
with u as (update public.intervention_step_plans set days = 4 returning 1)
select is(count(*)::int, 1, 'il PM cambia la durata') from u;
select lives_ok(
  $$update public.interventions set docs_due_date = '2026-12-23'
    where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  'il PM imposta «Documenti pronti entro»');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);
select is((select count(*)::int from public.intervention_step_plans), 0, 'chi non è nel team non vede le durate');
select lives_ok($$select * from public.document_step_dates$$, 'le date reali si leggono con la RLS degli eventi');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
update public.interventions set status = 'chiuso'
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01';
select throws_ok(
  $$insert into public.intervention_step_plans (intervention_id, type_code, days)
    select id, 'T2.2', 5 from public.interventions where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '42501', null, 'su un intervento chiuso non si danno durate');
with d as (delete from public.intervention_step_plans returning 1)
select is(count(*)::int, 0, 'né si tolgono') from d;

select * from finish();
rollback;
