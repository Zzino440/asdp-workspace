-- Test della migrazione index_server_only: il PM non scrive più l'indice a mano (lo fa il reindex
-- con la service role). Utenti del seed: 01 admin, 02 PM di PFS (approve su T1.4, view su T2.4).
begin;
select plan(9);

insert into public.documents (project_id, path, document_type, front_matter, last_commit_id) values
  ('20000000-0000-0000-0000-000000000001', 'asdp/technical-context/T2.4.md', 'T2.4', '{"stato":"Completo"}', 'a'),
  ('20000000-0000-0000-0000-000000000001', 'asdp/functional-analysis/T1.4.md', 'T1.4', '{"stato":"Completo"}', 'a');

set local role authenticated;

-- PM di PFS
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.documents (project_id, path, document_type, front_matter, last_commit_id)
    values ('20000000-0000-0000-0000-000000000001', 'asdp/technical-context/T2.4-bis.md', 'T2.4', '{"stato":"Approvato"}', 'a')$$,
  '42501', null, 'il PM non inserisce righe di un tipo che non modifica');
select lives_ok(
  $$update public.documents set front_matter = '{"stato":"Approvato","approvato_da":"PM"}' where path = 'asdp/technical-context/T2.4.md'$$,
  'l''update del PM su un tipo che non modifica non dà errore...');
select lives_ok(
  $$delete from public.documents where path = 'asdp/technical-context/T2.4.md'$$,
  '...e nemmeno il delete');
select lives_ok(
  $$update public.documents set front_matter = '{"stato":"Approvato","approvato_da":"PM"}' where path = 'asdp/functional-analysis/T1.4.md'$$,
  'il PM approva un tipo che approva');

reset role;
select is((select front_matter->>'stato' from public.documents where path = 'asdp/technical-context/T2.4.md'), 'Completo',
  '...ma la riga di T2.4 non è cambiata');
select is((select count(*)::int from public.documents where path = 'asdp/technical-context/T2.4.md'), 1,
  '...né è stata cancellata');
select is((select front_matter->>'stato' from public.documents where path = 'asdp/functional-analysis/T1.4.md'), 'Approvato',
  'T1.4 approvato dal PM');
set local role authenticated;

-- Admin: scrive tutto l'indice.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$update public.documents set front_matter = '{"stato":"Approvato","approvato_da":"Admin"}' where path = 'asdp/technical-context/T2.4.md'$$,
  'l''admin scrive lo stato');

reset role;
-- Service role / SQL senza utente (webhook e reindex): passa.
select lives_ok(
  $$update public.documents set front_matter = '{"stato":"In corso"}' where path = 'asdp/technical-context/T2.4.md'$$,
  'senza utente (reindex) la riga si scrive');

select * from finish();
rollback;
