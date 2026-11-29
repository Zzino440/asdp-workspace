-- Progetto di dettaglio (T2.7, attività 2.2b): uno per riga della «Mappa degli approfondimenti» della
-- T2.2, scritto con la skill asdp:t2-7-detailed-design in asdp/design/T2.7-NOME.md. Documento
-- d'intervento; richiede la T2.2. Facoltativo per entrambe le nature: serve solo se la mappa ha righe,
-- e finché manca non è un passo aperto né un prerequisito. Va dopo il Contesto Tecnico nell'ordine.
update public.document_types set sort_order = sort_order + 1 where sort_order >= 7;

insert into public.document_types (code, name, phase, folder, skill_name, per_feature, sort_order, requires, scope, optional_for) values
  ('T2.7', 'Progetto di dettaglio', 2, 'asdp/design', 'asdp:t2-7-detailed-design', false, 7, array['T2.2'], 'intervento',
   '{greenfield,evolutiva}');

-- Stessa RACI dell'Architettura (il framework non la definisce: scrive e approva il TL).
insert into public.role_permissions (document_type, role, level, default_level)
select 'T2.7', role, level, default_level
from public.role_permissions
where document_type = 'T2.2';
