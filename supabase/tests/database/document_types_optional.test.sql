-- Catalogo: tipi facoltativi per natura del progetto (decisione del 2026-11-28).
begin;
select plan(3);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);

select is(
  (select string_agg(code, ',' order by sort_order) from public.document_types where 'evolutiva' = any (optional_for)),
  'T0.1a,T0.1,T2.2,T2.7,T3.1',
  'in un''evolutiva kickoff, architettura, progetti di dettaglio e rischi sono facoltativi');
select is(
  (select string_agg(code, ',') from public.document_types where 'greenfield' = any (optional_for)),
  'T2.7',
  'in un greenfield è facoltativo solo il progetto di dettaglio (uno per riga della mappa)');
update public.document_types set optional_for = '{}' where code = 'T2.2';
select is(
  (select optional_for from public.document_types where code = 'T2.2'),
  '{evolutiva}'::public.project_nature[],
  'un utente non admin non cambia il catalogo');

select * from finish();
rollback;
