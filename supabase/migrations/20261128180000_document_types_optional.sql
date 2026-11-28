-- Percorso per natura del progetto: un tipo può essere facoltativo per alcune nature.
-- Facoltativo = resta nel Percorso e si può creare, ma finché manca non è il prossimo passo,
-- non è arretrato e non conta nell'avanzamento. Decisione del 2026-11-28: in un'evolutiva
-- kickoff (T0.1a, T0.1), architettura (T2.2) e rischi (T3.1) sono facoltativi.
alter table public.document_types
  add column optional_for public.project_nature[] not null default '{}';

update public.document_types set optional_for = '{evolutiva}'
where code in ('T0.1a', 'T0.1', 'T2.2', 'T3.1');
