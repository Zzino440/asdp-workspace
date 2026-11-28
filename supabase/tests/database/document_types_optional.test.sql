-- Catalogo: tipi facoltativi per natura del progetto (decisione del 2026-11-28).
begin;
select plan(3);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);

select is(
  (select string_agg(code, ',' order by sort_order) from public.document_types where 'evolutiva' = any (optional_for)),
  'T0.1a,T0.1,T2.2,T3.1',
  'in un''evolutiva kickoff, architettura e rischi sono facoltativi');
select is(
  (select count(*)::int from public.document_types where 'greenfield' = any (optional_for)),
  0,
  'in un greenfield nessun tipo è facoltativo');
update public.document_types set optional_for = '{}' where code = 'T2.2';
select is(
  (select optional_for from public.document_types where code = 'T2.2'),
  '{evolutiva}'::public.project_nature[],
  'un utente non admin non cambia il catalogo');

select * from finish();
rollback;
