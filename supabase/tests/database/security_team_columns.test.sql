-- Test della migrazione security_team_columns: repo documenti collegata solo dall'admin, stato di
-- approvazione nell'indice scritto solo da chi approva. Utenti del seed: 01 admin, 02 PM di PFS,
-- 03 TL di PFS (edit su T3.1, approve su T2.4 nel RACI predefinito).
begin;
select plan(14);

update public.projects set gitlab_project_id = 946 where code = 'PFS';
insert into public.documents (project_id, path, document_type, front_matter, last_commit_id) values
  ('20000000-0000-0000-0000-000000000001', 'asdp/risks/T3.1.md', 'T3.1', '{"stato":"In corso"}', 'a'),
  ('20000000-0000-0000-0000-000000000001', 'asdp/technical-context/T2.4.md', 'T2.4', '{"stato":"Completo"}', 'a');

set local role authenticated;

-- PM di PFS
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok($$update public.projects set name = 'Portale Fornitori 2' where code = 'PFS'$$,
  'il PM aggiorna i dati del progetto');
select lives_ok($$update public.projects set gitlab_project_path = 'l.belli/sandbox-spostata' where code = 'PFS'$$,
  'il PM riallinea il percorso della stessa repo (reindex dopo uno spostamento su GitLab)');
select throws_ok($$update public.projects set gitlab_project_id = 947 where code = 'PFS'$$,
  '42501', null, 'il PM non collega un''altra repo');
select throws_ok($$update public.projects set docs_root = '' where code = 'PFS'$$,
  '42501', null, 'il PM non cambia la cartella dei documenti');
select throws_ok($$update public.projects set gitlab_branch = 'altro' where code = 'PFS'$$,
  '42501', null, 'il PM non cambia il branch');
select lives_ok($$update public.documents set front_matter = '{"stato":"Approvato","approvato_da":"PM"}' where path = 'asdp/risks/T3.1.md'$$,
  'il PM, che approva T3.1, scrive lo stato di approvazione');
update public.documents set front_matter = '{"stato":"In corso"}' where path = 'asdp/risks/T3.1.md';

-- Admin
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok($$update public.projects set gitlab_project_id = 947, docs_root = 'docs/' where code = 'PFS'$$,
  'l''admin collega un''altra repo e cambia la cartella');
update public.projects set docs_root = 'asdp/' where code = 'PFS';

-- TL di PFS: edit su T3.1, approve su T2.4
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select throws_ok($$update public.documents set front_matter = '{"stato":"Approvato"}' where path = 'asdp/risks/T3.1.md'$$,
  '42501', null, 'chi ha solo edit non porta il documento ad Approvato');
select throws_ok($$update public.documents set front_matter = '{"stato":"In corso","approvato_da":"TL"}' where path = 'asdp/risks/T3.1.md'$$,
  '42501', null, 'chi ha solo edit non scrive i dati di approvazione');
select lives_ok($$update public.documents set front_matter = '{"stato":"Completo","titolo":"Rischi"}' where path = 'asdp/risks/T3.1.md'$$,
  'chi ha edit cambia gli altri campi e segna come completo');
select throws_ok($$insert into public.documents (project_id, path, document_type, front_matter, last_commit_id)
    values ('20000000-0000-0000-0000-000000000001', 'asdp/risks/T3.1-bis.md', 'T3.1', '{"stato":"Approvato"}', 'a')$$,
  '42501', null, 'chi ha edit non inserisce una riga già Approvata');
select lives_ok($$update public.documents set front_matter = '{"stato":"Approvato","approvato_da":"TL"}' where path = 'asdp/technical-context/T2.4.md'$$,
  'chi ha approve approva');

-- Preparazione da utente di sistema: il trigger guarda auth.uid() (i claims), non il ruolo, quindi
-- vanno svuotati anche i claims; poi si torna al TL.
reset role;
select set_config('request.jwt.claims', '', true);
update public.documents set front_matter = '{"stato":"Approvato","approvato_da":"PM","approvato_il":"2026-11-29"}' where path = 'asdp/risks/T3.1.md';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok($$update public.documents set front_matter = '{"stato":"Approvato","approvato_da":"PM","approvato_il":"2026-11-29","titolo":"Nuovo"}' where path = 'asdp/risks/T3.1.md'$$,
  'chi ha edit salva un documento Approvato senza toccare l''approvazione');
select lives_ok($$update public.documents set front_matter = '{"stato":"In corso","approvato_da":null,"approvato_il":null}' where path = 'asdp/risks/T3.1.md'$$,
  'chi ha edit ritira l''approvazione (Approvato → In corso con i dati vuoti)');

select * from finish();
rollback;
