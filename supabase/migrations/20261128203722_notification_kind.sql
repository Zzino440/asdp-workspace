-- Notifiche: il tipo lo scrive il service layer nelle azioni del flusso (changeApproval,
-- answerQuestion in src/lib/documents/index.ts), non si ricava più dal titolo del commit, che è
-- libero (MCP, messaggi a mano). I push diretti su GitLab non sono notifiche.
alter table public.document_events
  add column kind text check (kind in ('complete', 'approve', 'request_changes', 'revoke', 'answer')),
  add constraint document_events_git_no_kind check (via <> 'git' or kind is null);

-- Eventi già registrati dall'app e dall'MCP: stesso criterio dei titoli usato finora.
update public.document_events set kind = case
    when title like 'Segna come completo %' then 'complete'
    when title like 'Approva %' then 'approve'
    when title like 'Richiede modifiche a %' then 'request_changes'
    when title like 'Revoca l''approvazione di %' then 'revoke'
    when title like 'Risponde a %' then 'answer'
  end
  where via in ('app', 'mcp');

-- Le notifiche leggono solo gli eventi con un tipo, dal più recente.
create index document_events_notifications on public.document_events (project_id, created_at desc)
  where kind is not null;

-- Come prima, e in più: approvare, chiedere modifiche e revocare li registra solo chi approva.
drop policy document_events_insert_editor on public.document_events;
create policy document_events_insert_editor on public.document_events for insert to authenticated
  with check (
    public.document_level(project_id, document_type) >= 'edit'
    and author_id = (select auth.uid())
    and (
      kind is null
      or kind not in ('approve', 'request_changes', 'revoke')
      or public.document_level(project_id, document_type) = 'approve'
    )
  );
