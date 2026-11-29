-- Test della migrazione intervention_codes_retired: il codice di un intervento eliminato resta
-- ritirato, lo vedono i membri e un nuovo intervento con lo stesso codice è rifiutato.
-- Utenti: 02 PM di PFS (seed); 97 creato qui senza progetti, così il test non dipende dai dati locali.
begin;
select plan(5);

insert into public.interventions (id, project_id, code, name, nature)
values ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', 'I04', 'Da eliminare', 'evolutiva');
insert into auth.users (instance_id, id, aud, role, email)
values ('00000000-0000-0000-0000-000000000000', '10000000-0000-0000-0000-000000000097',
        'authenticated', 'authenticated', 'fuori@asdp.test');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok($$select public.delete_intervention('30000000-0000-0000-0000-000000000004')$$,
  'il PM elimina I04');
select is((select count(*)::int from public.retired_intervention_codes
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I04'), 1, 'I04 è ritirato e il PM lo vede');
select throws_ok(
  $$insert into public.interventions (project_id, code, name, nature)
    values ('20000000-0000-0000-0000-000000000001', 'I04', 'Di nuovo', 'evolutiva')$$,
  '23505', null, 'un nuovo I04 è rifiutato');
select throws_ok(
  $$insert into public.retired_intervention_codes (project_id, code)
    values ('20000000-0000-0000-0000-000000000001', 'I05')$$,
  '42501', null, 'il PM non scrive i codici ritirati a mano');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000097","role":"authenticated"}', true);
select is((select count(*)::int from public.retired_intervention_codes
  where project_id = '20000000-0000-0000-0000-000000000001'), 0, 'chi è fuori dal progetto non li vede');

select * from finish();
rollback;
