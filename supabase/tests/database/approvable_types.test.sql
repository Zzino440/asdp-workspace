-- my_approvable_types: i tipi che l'utente approva nei suoi progetti (coda delle approvazioni).
-- Utenti del seed: 02 PM di PFS, 03 TL di PFS e TL+AF di CRM-EN, 05 senza progetti.
begin;
select plan(4);

set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select ok(
  exists (select 1 from public.my_approvable_types()
          where project_id = '20000000-0000-0000-0000-000000000001' and document_type = 'T1.4'),
  'il PM di PFS approva T1.4 in PFS');
select ok(
  not exists (select 1 from public.my_approvable_types() where document_type = 'T2.4'),
  'il PM non approva T2.4 (lo approva il TL)');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is(
  (select count(distinct project_id)::int from public.my_approvable_types() where document_type = 'T2.4'),
  2, 'il TL approva T2.4 nei suoi due progetti');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);
select is((select count(*)::int from public.my_approvable_types()), 0, 'senza progetti nessun tipo');

select * from finish();
rollback;
