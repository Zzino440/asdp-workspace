# TODO — ASDP Workspace

> Problemi visti, debiti e scadenze non ancora messi in `docs/ROADMAP.md`.
>
> Regole: solo cose concrete (un problema visto, un debito, una scadenza, una condizione per un passo). Le idee
> stanno in una riga ciascuna, al massimo 5. Una voce spostata in ROADMAP, fatta o scartata **si cancella**, senza
> puntatori. Una decisione «valutato: non ora» non è una voce. A ogni unione in `master` si tolgono le voci chiuse.

## Scadenze

- [ ] **Rinnovare il token GitLab entro il 2026-12-26.** `GITLAB_TOKEN` è il group access token
  `asdp-workspace` del gruppo `asdp-sandbox` (Owner, scope `api` + `read_api`): crearne uno nuovo e sostituirlo
  in `.env.local` e su Vercel.

## Prima di aprire l'app ai colleghi

- [ ] **SMTP per gli inviti sul cloud.** Con l'email predefinita di Supabase (piano free) l'invito parte solo verso
  i membri dell'organizzazione Supabase, con poche email all'ora (`over_email_send_rate_limit`); il template non si
  cambia, quindi l'invito usa il link standard gestito da `/auth/invito`. Serve un SMTP (es. Resend), poi togliere
  l'override `[remotes.test.auth.email.template.invite]` da `supabase/config.toml`.
- [ ] **Membri GitLab dei gruppi creati**: l'app crea gruppo e repo col service account ma non aggiunge le
  persone, che oggi aggiunge a mano chi gestisce GitLab; l'app conosce già team e ruoli.
- [ ] **Analisi GDPR per l'IT**: condizione per Microsoft/Teams, Fathom, AI e Managed Agents fuori dal locale e
  per altri utenti. Deve coprire: flussi e trasferimenti extra UE (Vercel, Anthropic, Google); refresh token
  Microsoft (cifrato a riposo; «Scollega» lo cancella nell'app ma non lo revoca su Microsoft); cartella del canale
  Teams visibile agli ospiti del cliente (pubblicazione degli approvati); copia su richiesta di file del cliente da
  Teams ai file di supporto su GitLab; trascrizioni Fathom (persone del cliente su GitLab e ad Anthropic, chiave
  personale cifrata, Fathom come fornitore); testo dei documenti a Google con le funzioni AI; Managed Agents (niente
  Zero Data Retention, inferenza solo `us` o `global`); registro dei trattamenti, informativa, DPIA per l'AI.

## Quando si va in produzione

- [ ] **Token GitLab per i progetti veri**: oggi vale solo sul gruppo `asdp-sandbox`. Serve un token Maintainer
  sul gruppo dei progetti veri (documenti e webhook) e, per vedere tutte le repo di codice, uno di sola lettura
  (`read_api`) di un utente amministratore.
- [ ] **Anteprime Vercel**: oggi spente; riattivarle (`update_project` con `previewDeploymentsDisabled: false`) e
  mettere le variabili anche sull'ambiente Preview. I domini delle anteprime sono già tra i redirect di Supabase.
- [ ] **Migrazioni al rilascio**: job `migrate` in CI su push a `master` dopo `check` e `rls`, con il deploy di
  Vercel dopo la migrazione; non dal build di Vercel.
- [ ] **Webhook vecchi al cambio di dominio**: «Reindicizza» crea il nuovo ma non toglie il vecchio, da rimuovere
  a mano su GitLab.

## Bug e debiti visti

- [ ] **La pagina documento non ricorda l'intervento** (2026-12-01, su PSW in locale): aprendo un documento di I01
  il cookie `asdp-intervento-<progetto>` resta I02, anche se la pagina monta `RememberIntervention`. Effetto: un
  documento di prodotto (Architettura) mostra nell'elenco a sinistra l'ultimo intervento aperto dal Percorso, non
  dall'ultimo documento. Causa non trovata.
- [ ] **Ctrl+S subito dopo l'ultimo tasto** (2026-11-30, su PSW): a volte non salva e resta «Modifiche non
  salvate». Ipotesi non verificata: il tasto arriva prima che l'editor segnali la modifica (`dirty` ancora falso in
  `document-workspace.tsx`).
- [ ] **Rinomine su GitLab fuori dal webhook**: un reindex completo (o un push con più di 20 commit) tratta la
  rinomina come file nuovo e la storia si perde.
- [ ] **Esito dell'ultima indicizzazione**: oggi un indice non aggiornato dopo un commit finisce solo in
  `console.error`; salvarlo sul progetto e mostrarlo accanto a «Reindicizza».
- [ ] **Indice modificabile da chi ha "edit"**: `documents_update_editor` lascia cambiare `path` e `front_matter`
  di una riga via API, senza GitLab. Danno limitato (il reindex riallinea); si chiude portando i salvataggi sulla
  service role o in funzioni del database.
- [ ] **Codice senza test**: `saveDocument` e `changeApproval` lunghi e senza test (serve un GitLab finto);
  `src/lib/mcp/server.ts` da dividere.
- [ ] **Interfaccia**: `confirm` / `prompt` nativi del browser al posto dei Dialog dell'app; informazioni solo nei
  tooltip `title` (invisibili da tastiera e touch); pagina del documento a 1366 px con circa 500 px al testo e
  un'intestazione che va a capo.
- [ ] **Attività recente con link a file che non ci sono più** (2026-12-01, su PSW): nel Percorso le voci di file
  eliminati o spostati portano a «Pagina non trovata» (`(schede)/page.tsx`; `listActivity` non legge `action`).
- [ ] **«Oggi» in UTC**: scadenze passate e giorni di attesa usano `new Date().toISOString().slice(0, 10)`; tra
  mezzanotte e l'1–2 ora italiana vale ancora ieri (`document-status.ts`, `my-work.ts`, `approvazioni/page.tsx`,
  `progetti/page.tsx`, date di completamento e approvazione in `documents/index.ts`).
- [ ] **Chiamate di troppo**: `get_project` dell'MCP fa una RPC `document_level` per tipo (circa 14);
  `markDocumentRead` ricalcola tutte le notifiche a ogni apertura di documento, oltre al layout.
- [ ] **«Segna come completo» senza avviso**: parte al primo clic anche con D[N] aperte o risposte da applicare,
  e il documento va subito a chi approva (`approval-actions.tsx`).
- [ ] **«Passa alla Fase N» non dice cosa non è approvato**: la fase avanza con documenti Completo che non hanno
  passato il gate, e la finestra di conferma non li elenca (`advance-phase.tsx`).
- [ ] **Rispondere a una D[N] dall'MCP**: `answerQuestion` accetta già `via: "mcp"` ma nessun tool lo espone;
  Claude riscrive l'intero documento con `update_document` per spuntare una casella.

## Idee (al massimo 5, una riga)

- Pallino accanto al progetto nella barra laterale quando lì c'è qualcosa per te.
- Dashboard: attesa di un ruolo vuoto nel team segnata come bloccata, con il link per il PM.
- Fathom: proposta automatica a riunione finita (webhook) e filtro per dominio del cliente.
- Contesto ASDP (T2.4, task T4.3) dove lavora Claude Code, nei repo di codice.
- Promemoria a tempo: notifica per approvazioni ferme da N giorni e per scadenze in arrivo o passate.
