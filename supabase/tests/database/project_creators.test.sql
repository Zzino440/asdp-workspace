-- Test della migrazione project_creators: crea progetti l'admin o chi ha «Può creare progetti», che
-- diventa PM del progetto e collega la repo documenti finché non ce n'è una. Utenti del seed:
-- 01 admin, 02 PM di PFS, 04 AF.
begin;
select plan(11);

update public.profiles set can_create_projects = true where id = '10000000-0000-0000-0000-000000000002';

set local role authenticated;

-- AF senza permesso
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select throws_ok($$insert into public.projects (id, code, name, client, nature, framework_version)
    values ('30000000-0000-0000-0000-000000000001', 'ZZAF', 'x', 'x', 'greenfield', '0.8.0')$$,
  '42501', null, 'senza permesso non si crea un progetto');
select ok(not public.project_code_taken('PFS'), 'senza permesso project_code_taken non rivela i codici');
update public.profiles set can_create_projects = true where id = '10000000-0000-0000-0000-000000000004';
select ok(not public.can_create_projects(), 'nessuno si dà il permesso da solo');

-- PM di PFS con il permesso
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok($$insert into public.projects (id, code, name, client, nature, framework_version)
    values ('30000000-0000-0000-0000-000000000002', 'ZZPM', 'x', 'x', 'greenfield', '0.8.0')$$,
  'con il permesso si crea un progetto');
select is((select roles::text from public.project_members
    where project_id = '30000000-0000-0000-0000-000000000002' and user_id = '10000000-0000-0000-0000-000000000002'),
  '{pm}', 'chi lo crea ne diventa PM');
select is((select count(*)::int from public.interventions where project_id = '30000000-0000-0000-0000-000000000002'),
  1, 'il progetto nasce con I01');
select ok(public.project_code_taken('pfs'), 'project_code_taken vede anche i progetti degli altri');
select ok((select count(*) from public.profiles) >= 4, 'chi crea progetti vede tutti gli utenti per PM e TL');
select lives_ok($$update public.projects set gitlab_project_id = 948, gitlab_project_path = 'g/zzpm/adsp' where code = 'ZZPM'$$,
  'collega la repo documenti finché il progetto non ne ha una');
select throws_ok($$update public.projects set gitlab_project_id = 949 where code = 'ZZPM'$$,
  '42501', null, 'poi cambiarla resta dell''admin');

-- Admin: crea senza entrare nel team
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
insert into public.projects (id, code, name, client, nature, framework_version)
  values ('30000000-0000-0000-0000-000000000003', 'ZZAD', 'x', 'x', 'greenfield', '0.8.0');
select is((select count(*)::int from public.project_members where project_id = '30000000-0000-0000-0000-000000000003'),
  0, 'l''admin crea senza entrare nel team');

select * from finish();
rollback;
