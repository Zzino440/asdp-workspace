-- Test RLS delle frizioni: le segnala ogni membro, le rivede il PM (solo stato, tipo e nota),
-- le vede tutte l'admin, le elimina solo l'admin.
-- Utenti del seed: 01 admin, 02 PM di PFS, 03 TL di PFS, 04 AF di un altro progetto.
-- Progetto 20000000-…-01 = Portale Fornitori (PFS).
begin;
select plan(11);

-- Frizioni già nel DB (dati locali oltre il seed): l'admin le vede tutte, più quella del test.
select set_config('test.frictions_before', (select count(*)::text from public.frictions), true);

set local role authenticated;

-- TL di PFS segnala una frizione.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.frictions (id, project_id, step, what, source)
    values ('90000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
            'Fase 4 · T4.2', 'Il template non prevede il caso X', 'persona')$$,
  'un membro segnala una frizione');
select throws_ok(
  $$insert into public.frictions (project_id, step, what, source, created_by)
    values ('20000000-0000-0000-0000-000000000001', 'Fase 4', 'altro', 'persona',
            '10000000-0000-0000-0000-000000000002')$$,
  '42501', null, 'non si segnala a nome di un altro');
update public.frictions set status = 'valutata' where id = '90000000-0000-0000-0000-000000000001';
select is((select status from public.frictions where id = '90000000-0000-0000-0000-000000000001'), 'aperta',
  'chi non è PM non cambia lo stato');

-- AF di un altro progetto: non vede e non segnala.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select is((select count(*) from public.frictions), 0::bigint, 'chi non è membro non vede le frizioni');
select throws_ok(
  $$insert into public.frictions (project_id, step, what, source)
    values ('20000000-0000-0000-0000-000000000001', 'Fase 4', 'altro', 'persona')$$,
  '42501', null, 'chi non è membro non segnala');

-- PM di PFS: rivede, non riscrive.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$update public.frictions set status = 'valutata', kind = 'lacuna_framework', review_note = 'ok'
    where id = '90000000-0000-0000-0000-000000000001'$$,
  'il PM cambia stato, tipo e nota');
select throws_ok(
  $$update public.frictions set what = 'riscritta' where id = '90000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'il PM non cambia il testo');
delete from public.frictions where id = '90000000-0000-0000-0000-000000000001';
select is((select count(*) from public.frictions), 1::bigint, 'il PM non elimina');

-- Admin: vede tutto ed elimina.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is((select count(*) from public.frictions), current_setting('test.frictions_before')::bigint + 1,
  'l''admin vede le frizioni di tutti i progetti');
select lives_ok(
  $$insert into public.frictions (id, project_id, step, what, source)
    values ('90000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Fase 4', 'altro', 'persona')$$,
  'l''admin segnala anche nei progetti dove non è nel team');
delete from public.frictions where id = '90000000-0000-0000-0000-000000000002';
delete from public.frictions where id = '90000000-0000-0000-0000-000000000001';
select is((select count(*) from public.frictions), current_setting('test.frictions_before')::bigint, 'l''admin elimina');

select * from finish();
rollback;
