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

- [ ] **Percorso critico: le Feature risultano in parallelo anche se le segue la stessa persona** (2026-12-03).
  Il piano non conosce il carico: serve almeno un avviso «stesso owner su passi sovrapposti».
- [ ] **Percorso critico: documenti senza eventi hanno «date non note»** (salvati prima del 2026-11-26 o mai
  passati dall'app). Recupero da fare leggendo i commit di GitLab; un file rinominato perde l'inizio reale.
- [ ] **Percorso critico: il piano iniziale non resta** (2026-12-03). Cambiando una durata si perde la stima di
  partenza; il ritardo si misura solo sui passi già stimati quando sono stati chiusi.
- [ ] **Export PDF e Word: i diagrammi Mermaid escono come codice** (2026-12-02, dalla 0.65.0 in lettura si
  vedono disegnati). Il PDF gira con JavaScript spento per sicurezza (`export/pdf.ts`); Word vuole un'immagine.
- [ ] **La pagina documento non ricorda l'intervento** (2026-12-01, su PSW in locale): aprendo un documento di I01
  il cookie `asdp-intervento-<progetto>` resta I02, anche se la pagina monta `RememberIntervention`. Effetto: un
  documento di prodotto (Architettura) mostra nell'elenco a sinistra l'ultimo intervento aperto dal Percorso, non
  dall'ultimo documento. Causa non trovata.
- [ ] **Ctrl+S subito dopo l'ultimo tasto** (2026-11-30, su PSW): a volte non salva e resta «Modifiche non
  salvate». Ipotesi non verificata: il tasto arriva prima che l'editor segnali la modifica (`dirty` ancora falso in
  `document-workspace.tsx`).
- [ ] **Rinomine su GitLab fuori dal webhook**: un reindex completo (o un push con più di 20 commit) tratta la
  rinomina come file nuovo e la storia si perde.
- [ ] **Esito dell'ultima indicizzazione**: dalla 0.60.0 salvataggio e creazione di un documento avvisano (app e
  MCP) se l'indice non si aggiorna; caricamenti, spostamenti ed eliminazioni di file di supporto e le rinomine
  finiscono ancora solo in `console.error`. Salvarlo sul progetto e mostrarlo accanto a «Reindicizza».
- [ ] **Codice senza test**: le regole di `saveDocument` e `changeApproval` sono in `src/lib/save-rules.ts` con
  test; la parte con GitLab e indice (conflitti, permessi letti dal DB) resta senza (serve un GitLab finto).
- [ ] **Interfaccia**: `confirm` / `prompt` nativi del browser al posto dei Dialog dell'app; informazioni solo nei
  tooltip `title` (invisibili da tastiera e touch); pagina del documento a 1366 px con circa 500 px al testo e
  un'intestazione che va a capo.
- [ ] **Scheda al posto del tooltip dove c'è informazione per decidere** (come la scheda delle D risolte; al
  secondo uso estrarre il guscio comune da `resolved-popover.tsx`): motivo delle «Modifiche richieste» nel Percorso
  (`project-map.tsx`); D aperte nel Percorso e nel pannello «Domande» (titolo, stato, opzione scelta); «cosa è
  successo» e nota troncati in Segnalazioni e Frizioni (da valutare una riga che si espande); «Da preparare» e team
  nella tabella Progetti. L'avviso «L'app non ha accesso a questa repo» (`repositories.tsx`) va scritto in chiaro.
- [ ] **Chiamate di troppo**: `get_project` dell'MCP fa una RPC `document_level` per tipo (circa 14);
  `markDocumentRead` ricalcola tutte le notifiche a ogni apertura di documento, oltre al layout.
- [ ] **MCP: ogni revisione copia il documento intero nel contesto** (2026-12-04, T4.2-F05 su PSW: circa 10k token
  a copia, 5 copie per applicare 6 D[N]). `update_document` vuole tutto il file anche per poche righe e
  `read_document` restituisce sempre `content` intero. Servono sostituzioni «vecchio → nuovo testo» con
  `last_commit_id` e una lettura leggera (solo `questions` e `last_commit_id`, o una sezione).
- [ ] **Invio a iceScrum: manca il `check` del framework** (T4.1 «Variazioni di scope»): confronto in sola
  lettura tra il CSV congelato e iceScrum. Dopo l'invio; disegno in `docs/INTEGRAZIONE-ICESCRUM.md`, «Passi
  successivi», A punto 3.
- [ ] **Invio a iceScrum: una dipendenza può bloccare l'attivazione dello sprint** (visto il 2026-12-04 su
  `ASDPTEST`): F01-US01 dipende da F05-US01, stesso sprint ma dopo nell'ordine; all'attivazione iceScrum porta le
  storie in corso una alla volta e rifiuta con 400 «invalid dependsOn». Per attivare si è tolta e rimessa la
  dipendenza a mano. L'invio dovrebbe ordinare le storie dello sprint secondo le dipendenze, o avvisare in anteprima.
- [ ] **Feature uscita dallo scope dopo il G1**: le Feature dell'intervento vengono dal CSV del backlog approvato,
  che è congelato; una Feature tolta resta nel Percorso e nel Percorso critico e tiene aperta la Fase 4. Serve un
  «Non si fa in questo intervento» per Feature, come quello dei tipi di documento.
- [ ] **«Passa alla Fase N» non dice cosa non è approvato**: la fase avanza con documenti Completo che non hanno
  passato il gate, e la finestra di conferma non li elenca (`advance-phase.tsx`).
- [ ] **T1.4: conteggio delle domande del consolidato** (2026-12-01): la riga «N domande dei Requisiti Consolidati
  sono ancora senza risposta» conta tutte le D[N] del P1.3, anche quelle con risposta da applicare
  (`documenti/[...path]/page.tsx:167` usa `questions.length`); devono contare solo aperte e rimandate.
- [ ] **Rispondere a più D[N] in un giro**: oggi ogni risposta è un commit, una notifica «D[N] risposta» e un
  ricaricamento della pagina (`answerQuestion` in `src/lib/documents/index.ts`), e `answer_question` dell'MCP ne
  prende una per chiamata. Serve «prossima domanda» nel dialog con un solo salvataggio, e più risposte nel tool.
- [ ] **Dialog «Rispondi» senza la domanda**: mostra titolo e opzioni, non il testo della domanda né il «Perché
  conta» (`answer-question.tsx`); su telefono il documento sotto è coperto.

## Idee (al massimo 5, una riga)

- Avviso «documento a monte cambiato»: la T1.4 (T4.1, T4.2) segnala se il P1.3 ha una versione più nuova di quella nelle sue Fonti.
- Fathom: proposta automatica a riunione finita (webhook) e filtro per dominio del cliente.
- Contesto ASDP (T2.4, task T4.3) dove lavora Claude Code, nei repo di codice.
- Promemoria a tempo: notifica per approvazioni ferme da N giorni e per scadenze in arrivo o passate.
