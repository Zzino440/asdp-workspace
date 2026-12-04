-- Piano di lavoro (T4.3-INDEX) e Task + Scaffold (T4.3-part) facoltativi per entrambe le nature
-- (decisione del 2026-12-04): restano nel Percorso e si possono creare, ma finché mancano non sono
-- il prossimo passo, non sono arretrati, non contano nell'avanzamento e non sono prerequisiti.
-- Il gate G2 su una Feature senza Piano di lavoro riguarda solo l'Analisi Tecnica; il G3 c'è solo
-- dove si fa il Task + Scaffold.
update public.document_types set optional_for = '{greenfield,evolutiva}'
where code in ('T4.3-INDEX', 'T4.3-part');
