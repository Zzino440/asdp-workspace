-- Test della migrazione intervention_delete: admin e PM eliminano un intervento (non I01) con
-- indice, attività, pubblicazioni e letture dei suoi documenti; il resto del progetto resta.
-- Utenti del seed: 01 admin, 02 PM di PFS, 03 TL di PFS, 04 AF di APA (fuori da PFS).
begin;
select plan(9);

insert into public.interventions (id, project_id, code, name, nature)
values ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'I02', 'Da eliminare', 'evolutiva');

insert into public.documents (project_id, path, document_type, last_commit_id, intervention) values
  ('20000000-0000-0000-0000-000000000001', 'asdp/interventi/I02/backlog/T4.1-BACKLOG.md', 'T4.1', 'c2', 'I02'),
  ('20000000-0000-0000-0000-000000000001', 'asdp/backlog/T4.1-PROVA-I01.md', 'T4.1', 'c1', 'I01');

insert into public.document_events (project_id, path, document_type, commit_id, author_name, via, title, kind, intervention) values
  ('20000000-0000-0000-0000-000000000001', 'asdp/interventi/I02/backlog/T4.1-BACKLOG.md', 'T4.1', 'c2', 'PM', 'app', 'Crea', null, null),
  ('20000000-0000-0000-0000-000000000001', 'asdp/technical-context/T2.4-CT.md', 'T2.4', 'c3', 'TL', 'app', 'Nessuna modifica', 'confirm', 'I02'),
  ('20000000-0000-0000-0000-000000000001', 'asdp/backlog/T4.1-PROVA-I01.md', 'T4.1', 'c1', 'PM', 'app', 'Crea', null, null);

insert into public.document_reads (user_id, project_id, path) values
  ('10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'asdp/interventi/I02/backlog/T4.1-BACKLOG.md');

set local role authenticated;

-- TL di PFS: apre e chiude, ma non elimina
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select throws_ok($$select public.delete_intervention('30000000-0000-0000-0000-000000000002')$$,
  '42501', null, 'il TL non elimina un intervento');

-- AF fuori dal progetto
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select throws_ok($$select public.delete_intervention('30000000-0000-0000-0000-000000000002')$$,
  '42501', null, 'chi è fuori dal progetto non elimina');

-- PM di PFS
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  $$select public.delete_intervention(
    (select id from public.interventions where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I01'))$$,
  '22023', null, 'I01 non si elimina');
select lives_ok($$select public.delete_intervention('30000000-0000-0000-0000-000000000002')$$,
  'il PM elimina I02');

reset role;
select is((select count(*)::int from public.interventions where id = '30000000-0000-0000-0000-000000000002'),
  0, 'la riga dell''intervento non c''è più');
select is((select count(*)::int from public.documents where project_id = '20000000-0000-0000-0000-000000000001'
  and path like 'asdp/interventi/I02/%'), 0, 'i documenti di I02 escono dall''indice');
select is((select count(*)::int from public.document_events where project_id = '20000000-0000-0000-0000-000000000001'
  and commit_id in ('c2', 'c3')), 0, 'attività e conferme di I02 tolte');
select is((select count(*)::int from public.document_reads where project_id = '20000000-0000-0000-0000-000000000001'
  and path like 'asdp/interventi/I02/%'),
  0, 'letture dei documenti di I02 tolte');
select is((select count(*)::int from public.document_events where commit_id = 'c1')
  + (select count(*)::int from public.documents where last_commit_id = 'c1'), 2, 'I01 resta com''era');

select * from finish();
rollback;
