-- Test RLS delle notifiche: autore e tipo degli eventi, "letto fino a", letture dei documenti e segni.
-- Utenti del seed: 01 amministratore (approve ovunque), 04 AF di APA (edit su T1.4), 05 senza progetti.
begin;
select plan(18);

set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.document_events (project_id, path, document_type, commit_id, author_name, via, title)
    values ('20000000-0000-0000-0000-000000000003', 'asdp/functional-analysis/T1.4.md', 'T1.4', 'n1', 'AF', 'app', 'Segna come completo T1.4.md')$$,
  'l''AF registra il proprio salvataggio');
select is(
  (select author_id from public.document_events where commit_id = 'n1'),
  '10000000-0000-0000-0000-000000000004'::uuid,
  'l''autore è riempito con l''utente');
select throws_ok(
  $$insert into public.document_events (project_id, path, document_type, commit_id, author_name, via, title, author_id)
    values ('20000000-0000-0000-0000-000000000003', 'asdp/functional-analysis/T1.4.md', 'T1.4', 'n2', 'AF', 'app', 'Approva T1.4.md',
      '10000000-0000-0000-0000-000000000005')$$,
  '42501', null, 'nessuno registra un evento a nome di un altro');

select lives_ok(
  $$insert into public.document_events (project_id, path, document_type, commit_id, author_name, via, title, kind)
    values ('20000000-0000-0000-0000-000000000003', 'asdp/functional-analysis/T1.4.md', 'T1.4', 'n3', 'AF', 'app', 'Segna come completo T1.4.md', 'complete')$$,
  'chi ha edit registra un Completo come notifica');
select throws_ok(
  $$insert into public.document_events (project_id, path, document_type, commit_id, author_name, via, title, kind)
    values ('20000000-0000-0000-0000-000000000003', 'asdp/functional-analysis/T1.4.md', 'T1.4', 'n4', 'AF', 'app', 'Approva T1.4.md', 'approve')$$,
  '42501', null, 'chi non approva non registra un''approvazione come notifica');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.document_events (project_id, path, document_type, commit_id, author_name, via, title, kind)
    values ('20000000-0000-0000-0000-000000000003', 'asdp/functional-analysis/T1.4.md', 'T1.4', 'n5', 'Admin', 'app', 'Approva T1.4.md', 'approve')$$,
  'chi approva la registra');
select throws_ok(
  $$insert into public.document_events (project_id, path, document_type, commit_id, author_name, via, title, kind)
    values ('20000000-0000-0000-0000-000000000003', 'asdp/functional-analysis/T1.4.md', 'T1.4', 'n6', 'Admin', 'git', 'Approva T1.4.md', 'approve')$$,
  '23514', null, 'un push diretto su GitLab non è una notifica');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.notification_reads (user_id) values ('10000000-0000-0000-0000-000000000004')$$,
  'l''utente segna come lette le proprie notifiche');
select throws_ok(
  $$insert into public.notification_reads (user_id) values ('10000000-0000-0000-0000-000000000005')$$,
  '42501', null, 'non per un altro utente');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);
select is((select count(*) from public.notification_reads)::int, 0, 'un utente non vede il "letto" degli altri');
update public.notification_reads set read_at = now() - interval '1 day';
reset role;
select is(
  (select read_at > now() - interval '1 hour' from public.notification_reads
    where user_id = '10000000-0000-0000-0000-000000000004'),
  true, 'un utente non cambia il "letto" degli altri');

-- Letture dei documenti e segni sulle singole notifiche.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select set_config('test.event_id', (select id::text from public.document_events where commit_id = 'n3'), true);
select lives_ok(
  $$insert into public.document_reads (project_id, path)
    values ('20000000-0000-0000-0000-000000000003', 'asdp/functional-analysis/T1.4.md')$$,
  'l''utente registra l''apertura di un documento');
select throws_ok(
  $$insert into public.document_reads (user_id, project_id, path)
    values ('10000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000003', 'asdp/functional-analysis/T1.4.md')$$,
  '42501', null, 'non a nome di un altro utente');
select lives_ok(
  $$insert into public.notification_marks (event_id, unread) values (current_setting('test.event_id')::bigint, true)$$,
  'l''utente segna una notifica che vede');
select throws_ok(
  $$insert into public.notification_marks (user_id, event_id, unread)
    values ('10000000-0000-0000-0000-000000000005', current_setting('test.event_id')::bigint, true)$$,
  '42501', null, 'non a nome di un altro utente');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000005","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.notification_marks (event_id, unread) values (current_setting('test.event_id')::bigint, false)$$,
  '42501', null, 'non si segna un evento di un progetto non proprio');
select is(
  (select count(*) from public.document_reads)::int + (select count(*) from public.notification_marks)::int, 0,
  'un utente non vede letture e segni degli altri');
update public.notification_marks set unread = false;
reset role;
select is(
  (select unread from public.notification_marks where user_id = '10000000-0000-0000-0000-000000000004'),
  true, 'un utente non cambia i segni degli altri');

select * from finish();
rollback;
