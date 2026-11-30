-- Test della migrazione intervention_skipped_types: admin e PM saltano un tipo in un intervento
-- aperto, non un portante. Utenti del seed: 02 PM di PFS, 03 TL di PFS.
begin;
select plan(7);

set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.intervention_skipped_types (intervention_id, type_code)
    select id, 'T2.4' from public.interventions where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '42501', null, 'il TL non salta un documento');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.intervention_skipped_types (intervention_id, type_code)
    select id, 'T2.4' from public.interventions where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  'il PM salta il Contesto Tecnico');
select throws_ok(
  $$insert into public.intervention_skipped_types (intervention_id, type_code)
    select id, 'T1.4' from public.interventions where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '42501', null, 'l''Analisi Funzionale non si salta');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is((select count(*)::int from public.intervention_skipped_types), 1, 'il team vede il tipo saltato');
with d as (delete from public.intervention_skipped_types returning 1)
select is(count(*)::int, 0, 'il TL non lo ripristina') from d;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
with d as (delete from public.intervention_skipped_types returning 1)
select is(count(*)::int, 1, 'il PM lo ripristina') from d;

update public.interventions set status = 'chiuso'
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01';
select throws_ok(
  $$insert into public.intervention_skipped_types (intervention_id, type_code)
    select id, 'T3.1' from public.interventions where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '42501', null, 'su un intervento chiuso non si salta');

select * from finish();
rollback;
