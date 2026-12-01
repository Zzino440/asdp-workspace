-- Vista «Attività» dei file di supporto: cosa ha fatto il salvataggio e, per uno spostamento o una
-- rinomina, da dove veniva il file. Li scrivono il service layer e il webhook; restano vuoti per gli
-- eventi che non toccano un file (passi di approvazione, risposte, conferme).
alter table public.document_events
  add column action text check (action in ('create', 'edit', 'move', 'delete')),
  add column previous_path text;

-- Storico dei file di supporto: l'azione si ricava dal titolo dato dall'app (i messaggi scritti a
-- mano restano "edit"). L'origine degli spostamenti passati non si recupera.
update public.document_events set action = case
  when title like 'Carica %' or title like 'Crea %' then 'create'
  when title like 'Sposta %' then 'move'
  when title like 'Elimina %' then 'delete'
  else 'edit'
end
where document_type = 'SUPPORTO';
