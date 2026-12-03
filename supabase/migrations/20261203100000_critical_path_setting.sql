-- Interruttore del Percorso critico (Amministrazione → Impostazioni): spento, spariscono la scheda,
-- le etichette «Critico» del Percorso e il piano in get_project. Acceso di default.
alter table public.app_settings add column critical_path_enabled boolean not null default true;
