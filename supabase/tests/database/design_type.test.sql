-- Catalogo: Progetto di dettaglio (T2.7), uno per riga della mappa degli approfondimenti della T2.2.
-- Esegui: pnpm exec supabase test db
begin;
select plan(5);

select is(
  (select phase || ':' || folder || ':' || skill_name || ':' || scope from public.document_types where code = 'T2.7'),
  '2:asdp/design:asdp:t2-7-detailed-design:intervento',
  'T2.7 è un documento d''intervento di Fase 2 in asdp/design');

select is(
  (select requires from public.document_types where code = 'T2.7'),
  array['T2.2'],
  'T2.7 richiede l''Architettura');

select is(
  (select string_agg(code, ',' order by sort_order) from public.document_types where phase in (2, 3)),
  'T2.2,T2.4,T2.7,T3.1',
  'T2.7 viene dopo il Contesto Tecnico e prima del Risk Register');

select is(
  (select string_agg(role::text || '=' || level::text, ',' order by role) from public.role_permissions
   where document_type = 'T2.7' and level <> 'view'),
  'tl=approve',
  'scrive e approva il TL, gli altri ruoli vedono');

select is(
  (select optional_for from public.document_types where code = 'T2.7'),
  '{greenfield,evolutiva}'::public.project_nature[],
  'T2.7 è facoltativa: si crea solo se la mappa ha righe');

select * from finish();
rollback;
