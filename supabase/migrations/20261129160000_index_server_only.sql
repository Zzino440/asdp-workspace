-- L'indice dei documenti lo scrive il server (analisi del 2026-11-29, «PM e indice»).
-- Prima il PM aveva la scrittura libera di tutto l'indice (documents_write) perché faceva il
-- reindex con il suo client: via API poteva segnare Approvato un tipo che approva un altro ruolo.
-- Ora «Reindicizza» e il primo indice verificano admin o PM con il client dell'utente e scrivono
-- con la service role (reindexProject in src/lib/documents/index.ts). Al PM restano le policy di
-- chi modifica (documents_*_editor), come a ogni altro ruolo.

drop policy documents_write on public.documents;
create policy documents_write on public.documents for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Stato di approvazione nell'indice: stessa regola di 20261129150000_approval_withdraw_completo.sql,
-- senza più l'esenzione del PM (scrive l'indice solo il reindex, con la service role, senza utente).
create or replace function public.check_document_approval()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  fields constant text[] := array['approvato_da', 'approvato_il', 'versione_approvata', 'evidenza_approvazione'];
  prev jsonb := case when tg_op = 'UPDATE' then coalesce(old.front_matter, '{}') else '{}' end;
  cur jsonb := coalesce(new.front_matter, '{}');
  f text;
  changed boolean;
  emptied boolean := true;
begin
  if auth.uid() is null
    or public.is_admin()
    or (new.document_type is not null and public.document_level(new.project_id, new.document_type) >= 'approve') then
    return new;
  end if;

  changed := (prev->>'stato' = 'Approvato') is distinct from (cur->>'stato' = 'Approvato');
  foreach f in array fields loop
    -- Chiave assente e valore null valgono uguale, come in changesApproval.
    if coalesce(prev->f, 'null') is distinct from coalesce(cur->f, 'null') then
      changed := true;
    end if;
    if nullif(btrim(cur->>f), '') is not null then
      emptied := false;
    end if;
  end loop;

  if changed and not (prev->>'stato' = 'Approvato' and cur->>'stato' in ('In corso', 'Completo') and emptied) then
    raise exception 'Solo chi approva il documento ne cambia lo stato di approvazione.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke execute on function public.check_document_approval() from public, anon, authenticated;
