-- Regole degli interventi (migrazione intervention_rules): una fase alla volta, niente cambi di
-- fase su un intervento chiuso, I01 di un'evolutiva nuova dalla Fase 1.
-- Utenti del seed: 01 admin, 02 PM di PFS (Fase 2).
begin;
select plan(6);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);

select throws_ok(
  $$update public.interventions set current_phase = 4
    where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '42501', null, 'il PM non salta una fase');

with u as (
  update public.interventions set current_phase = 3
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01' returning 1
) select is(count(*)::int, 1, 'il PM passa alla fase successiva') from u;

update public.interventions set status = 'chiuso'
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01';
select throws_ok(
  $$update public.interventions set current_phase = 4
    where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'$$,
  '42501', null, 'un intervento chiuso non cambia fase');

-- Admin: salta e torna indietro, crea progetti
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
update public.interventions set status = 'aperto'
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01';
with u as (
  update public.interventions set current_phase = 1
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01' returning 1
) select is(count(*)::int, 1, 'l''admin cambia fase come vuole') from u;

insert into public.projects (id, code, name, client, nature, framework_version) values
  ('20000000-0000-0000-0000-000000000091', 'EVO', 'Evolutiva nuova', 'Cliente', 'evolutiva', '0.8.0'),
  ('20000000-0000-0000-0000-000000000092', 'GRE', 'Progetto nuovo', 'Cliente', 'greenfield', '0.8.0');
select is(
  (select current_phase::int from public.interventions where project_id = '20000000-0000-0000-0000-000000000091'),
  1, 'I01 di un''evolutiva nuova parte dalla Fase 1 (Fase 0 tutta facoltativa)');
select is(
  (select current_phase::int from public.interventions where project_id = '20000000-0000-0000-0000-000000000092'),
  0, 'I01 di un progetto nuovo parte dalla Fase 0');

select * from finish();
rollback;
