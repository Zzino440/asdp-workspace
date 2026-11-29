-- Test della migrazione intervention_closed: un intervento chiuso non cambia nome, natura e date.
-- Utenti del seed: 01 admin, 02 PM di PFS.
begin;
select plan(5);

update public.interventions set status = 'chiuso'
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  $$update public.interventions set name = 'Altro nome'
    where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '42501', null, 'il PM non rinomina un intervento chiuso');
select throws_ok(
  $$update public.interventions set nature = 'evolutiva'
    where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '42501', null, 'il PM non cambia la natura di un intervento chiuso');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$update public.interventions set start_date = '2026-01-01'
    where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '42501', null, 'nemmeno l''admin cambia le date di un intervento chiuso');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
with u as (
  update public.interventions set status = 'aperto'
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01' returning 1
) select is(count(*)::int, 1, 'il PM riapre l''intervento') from u;
with u as (
  update public.interventions set name = 'Altro nome'
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01' returning 1
) select is(count(*)::int, 1, 'riaperto, si rinomina') from u;

select * from finish();
rollback;
