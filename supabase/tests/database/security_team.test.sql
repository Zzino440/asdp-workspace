-- Test della migrazione security_team: una repo documenti per progetto, righe d'indice solo
-- nella cartella dei documenti. Utenti del seed: 02 PM di PFS, 03 TL di PFS.
begin;
select plan(6);

select throws_ok(
  $$update public.projects set gitlab_project_path = 'l.belli/sandbox-test' where code = 'CRM-EN'$$,
  '23505', null, 'due progetti non hanno la stessa repo documenti (percorso)');
update public.projects set gitlab_project_id = 946 where code = 'PFS';
select throws_ok(
  $$update public.projects set gitlab_project_id = 946 where code = 'CRM-EN'$$,
  '23505', null, 'due progetti non hanno la stessa repo documenti (numero)');

set local role authenticated;
-- Il TL di PFS ha edit su SUPPORTO (tutti i ruoli).
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.documents (project_id, path, document_type, last_commit_id)
    values ('20000000-0000-0000-0000-000000000001', 'asdp/supporto/note.md', 'SUPPORTO', 'a')$$,
  'una riga nella cartella dei documenti si inserisce');
select throws_ok(
  $$insert into public.documents (project_id, path, document_type, last_commit_id)
    values ('20000000-0000-0000-0000-000000000001', '.gitlab-ci.yml', 'SUPPORTO', 'a')$$,
  '42501', null, 'niente righe fuori dalla cartella dei documenti');
select throws_ok(
  $$insert into public.documents (project_id, path, document_type, last_commit_id)
    values ('20000000-0000-0000-0000-000000000001', 'asdp/supporto/../../secret.md', 'SUPPORTO', 'a')$$,
  '42501', null, 'niente ".." nel percorso');
select throws_ok(
  $$update public.documents set path = 'README.md' where path = 'asdp/supporto/note.md'$$,
  '42501', null, 'una riga esistente non si sposta fuori dalla cartella');

select * from finish();
rollback;
