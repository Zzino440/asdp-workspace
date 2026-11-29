-- Interventi: I01 creato per ogni progetto, aperture e chiusure di PM e TL, fase indietro solo
-- all'admin, conferma dei documenti di prodotto. Esegui: pnpm exec supabase test db
-- Utenti del seed: 01 admin, 02 PM di PFS, 03 TL di PFS, 04 AF di APA (fuori da PFS).
-- Progetti: 01 PFS (greenfield, Fase 2), 02 CRM-EN (evolutiva).
begin;
select plan(13);

select is(
  (select count(*)::int from public.projects p where not exists (
    select 1 from public.interventions i where i.project_id = p.id and i.code = 'I01')),
  0, 'ogni progetto ha I01');

select is(
  (select nature::text || ':' || current_phase from public.interventions
   where project_id = '20000000-0000-0000-0000-000000000002' and code = 'I01'),
  'evolutiva:4', 'I01 prende natura e fase del progetto');

select is(
  (select scope from public.document_types where code = 'T2.4'),
  'prodotto', 'T2.4 è un documento di prodotto');

set local role authenticated;

-- TL di PFS: apre un intervento e lo chiude
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000003","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.interventions (project_id, code, name, nature)
    values ('20000000-0000-0000-0000-000000000001', 'I02', 'Evolutiva Pagamenti', 'evolutiva')$$,
  'il TL apre un intervento');

with u as (
  update public.interventions set status = 'chiuso'
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I02' returning 1
) select is(count(*)::int, 1, 'il TL chiude un intervento') from u;

select throws_ok(
  $$insert into public.interventions (project_id, code, name, nature)
    values ('20000000-0000-0000-0000-000000000001', 'I02', 'Doppione', 'evolutiva')$$,
  '23505', null, 'il codice è unico nel progetto');

-- PM di PFS: apre, va avanti di fase, non torna indietro
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000002","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.interventions (project_id, code, name, nature, current_phase)
    values ('20000000-0000-0000-0000-000000000001', 'I03', 'Evolutiva Report', 'evolutiva', 1)$$,
  'il PM apre un intervento');

with u as (
  update public.interventions set current_phase = 2
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I03' returning 1
) select is(count(*)::int, 1, 'il PM passa alla fase successiva') from u;

select throws_ok(
  $$update public.interventions set current_phase = 1
    where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I03'$$,
  '42501', null, 'il PM non riporta l''intervento a una fase precedente');

-- AF di APA: non vede né apre gli interventi di PFS
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000004","role":"authenticated"}', true);

select is(
  (select count(*)::int from public.interventions where project_id = '20000000-0000-0000-0000-000000000001'),
  0, 'chi non è nel progetto non vede gli interventi');

select throws_ok(
  $$insert into public.interventions (project_id, code, name, nature)
    values ('20000000-0000-0000-0000-000000000001', 'I09', 'Intruso', 'evolutiva')$$,
  '42501', null, 'chi non è PM o TL non apre interventi');

-- Admin: torna indietro di fase
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

with u as (
  update public.interventions set current_phase = 0
  where project_id = '20000000-0000-0000-0000-000000000001' and code = 'I03' returning 1
) select is(count(*)::int, 1, 'l''admin riporta l''intervento a una fase precedente') from u;

-- La conferma di un documento di prodotto vuole l'intervento
select throws_ok(
  $$insert into public.document_events (project_id, path, document_type, commit_id, author_name, via, title, kind)
    values ('20000000-0000-0000-0000-000000000001', 'asdp/technical-context/T2.4-CONTESTO.md', 'T2.4',
            'confirm:I03', 'Admin', 'app', 'Nessuna modifica', 'confirm')$$,
  '23514', null, 'la conferma senza intervento è rifiutata');

select * from finish();
rollback;
