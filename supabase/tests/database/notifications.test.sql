-- Test RLS delle notifiche: autore degli eventi e "letto fino a".
-- Utenti del seed: 04 AF di APA (edit su T1.4), 05 senza progetti.
begin;
select plan(7);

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

select * from finish();
rollback;
