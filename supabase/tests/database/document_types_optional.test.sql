-- Catalogo: tipi facoltativi per natura del progetto (decisioni del 2026-11-28 e, per T4.3, del 2026-12-04).
begin;
select plan(3);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);

select is(
  (select string_agg(code, ',' order by sort_order) from public.document_types where 'evolutiva' = any (optional_for)),
  'T0.1a,T0.1,T2.2,T2.7,T3.1,T4.3-INDEX,T4.3-part',
  'in un''evolutiva kickoff, architettura, progetti di dettaglio, rischi, piano di lavoro e scaffold sono facoltativi');
select is(
  (select string_agg(code, ',' order by sort_order) from public.document_types where 'greenfield' = any (optional_for)),
  'T2.7,T4.3-INDEX,T4.3-part',
  'in un greenfield sono facoltativi il progetto di dettaglio, il piano di lavoro e lo scaffold');
update public.document_types set optional_for = '{}' where code = 'T2.2';
select is(
  (select optional_for from public.document_types where code = 'T2.2'),
  '{evolutiva}'::public.project_nature[],
  'un utente non admin non cambia il catalogo');

select * from finish();
rollback;
