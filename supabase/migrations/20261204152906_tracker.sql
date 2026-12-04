-- Strumento di PM del progetto (docs/INTEGRAZIONE-ICESCRUM.md, «Passi successivi», A): il codice del
-- progetto non porta più il nome di iceScrum e tracker_kind dice quale strumento è. Oggi solo iceScrum.
alter table public.projects rename column icescrum_project_key to tracker_project_key;
alter table public.projects add column tracker_kind text check (tracker_kind in ('icescrum'));
update public.projects set tracker_kind = 'icescrum' where tracker_project_key is not null;
