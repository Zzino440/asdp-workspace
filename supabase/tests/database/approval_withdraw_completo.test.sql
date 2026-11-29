-- Ritiro dell'approvazione verso Completo (migrazione approval_withdraw_completo).
-- Utente del seed: 03 TL di PFS, edit su T3.1 (lo approva il PM).
begin;
select plan(2);

insert into public.documents (project_id, path, document_type, front_matter, last_commit_id) values
  ('20000000-0000-0000-0000-000000000001', 'asdp/risks/T3.1.md', 'T3.1',
   '{"stato":"Approvato","approvato_da":"PM","approvato_il":"2026-11-29"}', 'a');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);

select throws_ok(
  $$update public.documents set front_matter = '{"stato":"Completo","approvato_da":"PM","approvato_il":"2026-11-29"}'
    where path = 'asdp/risks/T3.1.md'$$,
  '42501', null, 'Approvato → Completo con i dati ancora pieni nell''indice: rifiutato');
select lives_ok(
  $$update public.documents set front_matter = '{"stato":"Completo","approvato_da":null,"approvato_il":null}'
    where path = 'asdp/risks/T3.1.md'$$,
  'chi ha edit porta un documento Approvato a Completo con i dati svuotati (skill in aggiornamento)');

select * from finish();
rollback;
