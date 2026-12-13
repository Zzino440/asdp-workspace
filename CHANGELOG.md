# CHANGELOG — ASDP Workspace

> Registro delle modifiche all'app, in ordine cronologico inverso.
> Aggiungere una entry in cima a ogni rilascio, insieme all'incremento di `version` in
> `package.json`. Regole di versionamento in `AGENTS.md` ("Versions and changelog").

## Formato entry

```markdown
## [X.Y.Z] YYYY-MM-DD — titolo breve

**Autore**: [nome]

### Cosa è cambiato
- Descrizione sintetica, per area (UI, MCP, database, …)

### Migrazioni e configurazione
- Nuove migrazioni Supabase, variabili d'ambiente, impostazioni da fare a mano (o "Nessuna")

### Test eseguiti
- Cosa è stato verificato ed esito
```

---

## Storia

## [0.69.3] 2026-12-13 — Percorso critico: ritocchi; build Vercel saltata per la sola documentazione

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Percorso critico: con lo Sviluppo letto da iceScrum il dettaglio non dice più «si segna qui sotto»; lo
  Sviluppo che aspetta il primo sprint mostra nella riga «Dal primo sprint, <data>» e il dettaglio lo spiega;
  aprendo una riga la pagina scorre perché il dettaglio stia tra la parte ferma in alto e la legenda.
- Vercel: `ignoreCommand` in `vercel.json` salta la build se cambiano solo `docs/`, i `.md` della radice o
  `.claude/` (la Guida in `src/content/guida` fa ancora build).
- Commit del 2026-12-04 arrivati in `master` con la nota STATO della 0.69.2: questa versione li registra.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, unit test e build.

## [0.69.2] 2026-12-13 — MCP: niente stream di sottoscrizione

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- MCP: `subscriptions/listen` (in `POST /api/mcp`) viene rifiutato subito invece di aprire uno stream SSE
  (`maxSubscriptions: 0`). Dopo la 0.69.1 i client tenevano aperto quello: ogni `POST` restava viva fino al
  timeout di 300 s e veniva riaperta, e la memoria provisioned su Vercel saliva anche senza uso dell'app.
  I tool non cambiano.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, unit test e build. Dopo il deploy: log di Vercel senza più timeout di 300 s su `/api/mcp`.

## [0.69.1] 2026-12-11 — MCP: niente stream SSE in GET

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- MCP: `GET /api/mcp` risponde 405 invece di aprire lo stream SSE. Il server non manda notifiche e i client
  tenevano lo stream aperto a vuoto fino al timeout della funzione, poi lo riaprivano: su Vercel la memoria
  provisioned era al 76% del piano Hobby con il 2% delle invocazioni. I tool non cambiano (`POST` come prima).

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, unit test, build
- `GET /api/mcp` in locale risponde 405 con `Allow: POST`

## [0.69.0] 2026-12-04 — Feature dal backlog approvato, lettura da iceScrum, T4.3 facoltativi

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Percorso e Percorso critico: dopo l'approvazione del backlog (gate G1) le Feature dell'intervento sono tutte
  quelle del CSV del backlog, più quelle che hanno già un documento. Prima erano solo quelle con un documento.
  Effetti: la Fase 4 attende l'Analisi Tecnica di ogni Feature, quindi l'avanzamento scende e la fase è completa quando lo sono tutte; il Percorso critico ha lo Sviluppo di ogni
  Feature e la fine calcolata vale per tutto l'intervento. Lo stesso in lista Progetti, Dashboard e `get_project`.
- Lettura da iceScrum (sola lettura, con il token personale di chi guarda; stato, sprint e stime si cambiano in
  iceScrum):
  - intestazione del progetto: sprint in corso con storie fatte sul totale, giorni lavorativi rimasti e link; chi
    non ha collegato il token trova «Collega iceScrum»;
  - Percorso, Fase 4: per ogni Feature le storie da fare, in corso e fatte, con il link alla Feature in iceScrum;
  - Percorso critico: lo Sviluppo di una Feature che in iceScrum ha storie viene da lì e non si modifica a mano.
    Non iniziato, parte dal più tardo tra fine dei documenti e inizio del primo sprint e dura dal primo all'ultimo
    sprint; le Feature senza storie, o con storie non iniziate e fuori dagli sprint, restano con le date a mano. Se iceScrum non risponde la pagina si apre con le
    date a mano e un avviso.
- Invio a iceScrum: le storie si creano e si pianificano in ordine di dipendenza, non più nell'ordine del CSV.
  Prima una storia poteva finire nello sprint davanti a quella da cui dipende, e iceScrum rifiutava l'attivazione
  dello sprint («invalid dependsOn»).
- MCP: `get_project` restituisce `development` (sprint in corso e storie per Feature) e `development_note`; una
  riga nuova nelle istruzioni del server.
- La lettura passa da un tipo comune (`src/lib/tracker.ts`) con un adattatore per strumento (`projects.tracker_kind`,
  oggi solo iceScrum): un altro strumento di PM aggiunge il suo adattatore, senza toccare le schermate.
- Piano di lavoro (T4.3-INDEX) e Task + Scaffold (T4.3-part) sono facoltativi anche nei greenfield, non solo
  saltabili dal PM: nel Percorso hanno l'etichetta «Facoltativo» e, finché mancano, non sono il prossimo passo,
  non sono arretrati, non contano nell'avanzamento e non entrano nel Percorso critico. Senza piano il G2 approva
  la sola Analisi Tecnica; il G3 c'è solo per le storie con il loro Task + Scaffold. Skill allineate nel plugin
  `asdp` 0.24.1.
- Guida: «Percorso», «Percorso critico», «Backlog», «Fase 4», «Gate», «T4.3-INDEX», «T4.3-part», «Come si usa
  questa app», Glossario.

### Migrazioni e configurazione
- Migrazione `20261204154745_document_features.sql`: `documents.features`, compilata dall'indice per il CSV del
  backlog. Per i backlog già approvati serve «Reindicizza da GitLab» sul progetto.
- Migrazione `20261204161910_delivery_t4_3_optional.sql`: T4.3-INDEX e T4.3-part facoltativi per entrambe le nature.

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`: ok. `pnpm test`: 304 test, di cui 5 nuovi (Feature prima e dopo il G1, intervento
  I02, CSV senza elenco, piano con ogni Feature del backlog).
- Altri 8 test sulla lettura: adattatore iceScrum (conteggi per Feature e intervento dal tag, Feature finita, sprint
  in corso), unione con le date a mano, giorni rimasti dello sprint, Sviluppo che non parte prima dello sprint né
  dei documenti. In tutto 312 test; `pnpm build` ok.
- T4.3 facoltativi: test pgTAP del catalogo aggiornato; `tsc`, lint, 313 test e `pnpm build` ok. Non visto nel
  Percorso del browser (nessun progetto locale con una Feature in Fase 4 e l'Analisi Tecnica).
- pgTAP: passano tutti tranne `intervention_rules`, che in locale fallisce per i dati fuori dal seed, come prima.
- Browser, su PSW I01 in locale dopo «Reindicizza da GitLab»: il Percorso mostra F01, F05 e F08 (prima solo F05),
  nessun arretrato nuovo; il Percorso critico ha lo Sviluppo di ogni Feature.
- Browser, su PSW I01 verso `ASDPTEST` con il token collegato: 2, 3 e 2 storie da fare sulle tre Feature, come in
  iceScrum; intestazione «Nessuno sprint in corso» con il link; nel Percorso critico lo Sviluppo di una Feature con
  storie dice «Date e durata vengono dalle storie e dagli sprint di iceScrum», senza − / + né «Registra le date».
- Poi, attivato lo sprint 1 su `ASDPTEST` e segnata fatta una storia: intestazione «Sprint 1 · 1 di 3 storie fatte ·
  8 giorni lavorativi rimasti»; nel Percorso critico lo Sviluppo di F01 e F05 è «In corso» dal 4 dicembre, con fine
  al 16 dicembre (sprint 1) e al 13 gennaio (sprint 3), quello di F08 «Da fare» dal 14 al 27 gennaio (sprint 4).
- Ordine di dipendenza nell'invio: un test nuovo sul backlog di PSW (F05-US01 prima di F01-US01, ogni storia dopo la
  sua dipendenza, ciclo che non blocca); 313 test. Non provato con un invio vero e l'attivazione dello sprint.
- Non provati: Feature con storie fuori dagli sprint, utente senza token, iceScrum che non risponde, `get_project`
  dal connettore. Sono in `docs/STATO.md`, «Da provare».

## [0.68.0] 2026-12-04 — Invio del backlog a iceScrum

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Pagina del CSV del backlog (T4.1): pulsante «Invia a iceScrum» per amministratore e PM, con il backlog Approvato.
  Il dialogo collega il token personale di iceScrum (salvato cifrato), fa scegliere la release, mostra l'anteprima
  (Feature e storie da creare, storie saltate, avvisi) e invia: Feature con il codice nel nome, storie con stima,
  sprint, tag `dst:<us_id>` e prima dipendenza; alla fine riporta `icescrum_id` e `icescrum_uid` nel CSV con un
  commit a nome dell'utente. Solo creazione: un secondo invio crea solo ciò che manca. Dal secondo intervento
  l'intervento entra in tag e nome della Feature.
- Impostazioni del progetto: campo «Progetto iceScrum». Chi ha collegato il token lo sceglie da un menu con i suoi
  progetti in iceScrum; gli altri scrivono il codice.
- Amministrazione → Impostazioni: interruttore «iceScrum», spento di default; vale per tutta l'integrazione.
  Spento, spariscono pulsante e campo e il servizio rifiuta; token e codici dei progetti restano.
- Guida: «Backlog» (nuova sezione «Inviare il backlog a iceScrum»), «Fase 4», «Come si usa questa app», Glossario.
- Disegno e prove sull'API in `docs/INTEGRAZIONE-ICESCRUM.md`. Il `check` del framework (confronto tra CSV congelato
  e iceScrum) non c'è: è in `TODO.md`.

### Migrazioni e configurazione
- Migrazione `20261204143333_icescrum.sql`: `projects.icescrum_project_key`, tabella `icescrum_accounts` (RLS: solo
  la propria riga), `app_settings.icescrum_enabled`.
- Migrazione `20261204152906_tracker.sql`: la colonna diventa `projects.tracker_project_key`, con
  `projects.tracker_kind` (oggi solo `icescrum`), per poter leggere in futuro da un altro strumento di PM.
- Variabili nuove: `ICESCRUM_URL` (indirizzo di iceScrum) e `ICESCRUM_TOKEN_KEY` (chiave per cifrare i token, da
  non cambiare dopo). Senza, l'interruttore resta disattivato.

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm build`: ok. `pnpm test`: 299 test, di cui 16 nuovi sulle regole dell'invio (caso
  PSW I01 con 7 Feature e 18 storie, intervento I02, stima in giorni, intestazione sbagliata, storie senza stima o
  sprint, titoli doppi, secondo invio, invio interrotto, CSV riscritto identico tranne gli ID).
- pgTAP: `icescrum_accounts` (3) e `app_settings` (6) passano; `intervention_rules` fallisce in locale per i dati
  fuori dal seed, come prima di questa versione.
- API di iceScrum provata su `ASDPTEST` con script (dati di prova creati ed eliminati): esiti nella tabella di
  `docs/INTEGRAZIONE-ICESCRUM.md`.
- Browser, su PSW in locale: interruttore in Amministrazione → Impostazioni, campo «Progetto iceScrum» salvato,
  messaggio senza progetto impostato, richiesta del token, anteprima. Invio verso `ASDPTEST` di un CSV ridotto a 5
  storie: 2 Feature, 5 storie pianificate negli sprint 1 e 3 con tag e dipendenze, ID tornati nel CSV; secondo invio
  «niente da inviare»; terzo invio dopo aver aggiunto una Feature con 2 storie: create solo quelle, con la dipendenza
  verso una storia già in iceScrum, ID solo sulle righe nuove. Le prove ancora aperte sono in `docs/STATO.md`.

## [0.67.0] 2026-12-03 — Interruttore del Percorso critico

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Amministrazione → Impostazioni: nuovo interruttore «Percorso critico», acceso di default. Spento, spariscono la
  scheda (il link diretto dà 404), le etichette «Critico» nel Percorso e il campo «Documenti pronti entro» del
  dialog dell'intervento; durate e date salvate restano.
- MCP `get_project`: con l'interruttore spento `plan` è null e i passi non hanno `critical`; descrizione del tool e
  riga delle istruzioni del server aggiornate.
- Guida: «Il percorso critico», «Come si usa questa app».

### Migrazioni e configurazione
- `20261203100000_critical_path_setting`: `app_settings.critical_path_enabled` (default true). Solo DB locale.

### Test eseguiti
- Typecheck, lint, test unitari (283), build, pgTAP `app_settings` (5). `intervention_rules.test.sql` fallisce
  anche senza questa modifica (regola delle fasi sul DB locale), da guardare a parte.
- Browser, PSW: spento → niente scheda, `/percorso-critico` dà «Pagina non trovata», dialog dell'intervento senza
  «Documenti pronti entro»; riacceso → la scheda torna.
- Non provati: etichetta «Critico» spenta su un passo critico vero (PSW non ne mostrava), `get_project` dal
  connettore.

## [0.66.0] 2026-12-03 — Percorso critico dell'intervento

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Progetto: nuova scheda «Percorso critico». Per ogni intervento aperto mostra fine calcolata, fine prevista,
  scostamento e passi critici; sotto, la catena critica e un piano a barre con i passi comuni e una fascia per
  Feature. I passi sono i documenti ASDP e, in fondo a ogni Feature, lo «Sviluppo».
- Le date si calcolano a ogni lettura: inizio dal primo salvataggio del documento, fine da quando è stato segnato
  Completo. Un documento chiuso prima o dopo sposta il piano senza toccarlo. Giorni lavorativi, senza le festività
  nazionali.
- Amministratore, PM e TL danno le durate trascinando il bordo destro della barra o con − e + nel dettaglio del
  passo; le modifiche sono una bozza fino a «Salva piano». Dello sviluppo segnano a mano inizio e fine.
- Più interventi: un documento di prodotto non ancora pronto sta nel piano dell'intervento col codice più basso;
  gli altri lo aspettano («Attende T2.4 di I01»).
- Intervento: nuovo campo «Documenti pronti entro», traguardo intermedio del piano.
- Percorso: etichetta «Critico» sul Prossimo passo e sulle righe dei passi senza margine.
- MCP `get_project`: `plan` per l'intervento e per ogni intervento aperto, `critical` sui passi,
  `docs_due_date` sugli interventi; una riga nelle istruzioni del server.
- Guida: nuova pagina «Il percorso critico», con il «?» della scheda; «Come si usa questa app».
- Design system: regola «Piano a barre» in `DESIGN.md` (solo token esistenti).

### Migrazioni e configurazione
- `20261202233255_critical_path`: `document_types.default_days`, `interventions.docs_due_date`, tabella
  `intervention_step_plans`, vista `document_step_dates`.
- `20261202234735_feature_work`: tabella `intervention_feature_work`.
- Applicate solo al DB locale: sul cloud vanno portate con `supabase db push --remote` prima del deploy.

### Test eseguiti
- Typecheck, lint, test unitari (283), pgTAP delle due migrazioni (17).
- Browser, PSW, prima del passo «Sviluppo»: la scheda si apre con i dati veri, selezione del passo, − e +,
  trascinamento della barra con ricalcolo.
- Non provati: «Salva piano» (sul server di sviluppo aperto dava errore, forse per moduli vecchi lato server),
  date dello sviluppo, etichetta «Critico» nel Percorso, `get_project`, build di produzione. GitLab non era
  raggiungibile.

## [0.65.0] 2026-12-02 — Diagrammi Mermaid disegnati in lettura

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Pagina del documento, Cronologia e Guida: un blocco `mermaid` (flowchart della T2.2, classi e sequenza della
  T2.7) si vede come diagramma, con i colori del tema. «Codice», sotto il diagramma, mostra il testo. Con una
  sintassi sbagliata resta il codice con una riga di errore. Su schermi stretti il diagramma scorre nel riquadro.
- Modifica testo: i blocchi di codice hanno il riquadro come in lettura e l'etichetta del linguaggio; il diagramma
  non si disegna in modifica.
- Nuova dipendenza `mermaid` 12, scaricata solo dalle pagine che hanno un diagramma.
- Guida: «Come si usa questa app», pagina del documento.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test unitari (268) e build.
- Browser, PSW, Architettura T2.2: diagramma in lettura, «Codice» apre e chiude, larghezza 375px, riquadro ed
  etichetta in Modifica testo, console senza errori. Blocchi di prova in una pagina della Guida (poi tolti):
  diagramma delle classi, di sequenza, sintassi sbagliata, blocco di codice normale.
- Build di produzione (porta 4101): diagramma in 1,8 s dal caricamento; nessun codice mermaid tra i file della Dashboard.
- Non provati: Cronologia e confronto tra versioni, salvataggio di un documento con un blocco mermaid.

## [0.64.4] 2026-12-02 — Scheda con domanda e risposta sulle D risolte

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Pagina del documento: l'etichetta verde «Risolta · D[N]» apre una scheda con domanda, risposta e versione in
  cui è stata applicata (dal registro «Domande risolte»). Si apre passando sopra, un clic la tiene aperta, Esc
  o un clic fuori la chiude; funziona da tastiera e touch. Prima c'era solo il tooltip del browser, su una riga.
- Confronto tra versioni e «Le tue modifiche nella bozza»: l'etichetta ha domanda e risposta (prima solo «D[N]»).
- Design system: nuovo componente stock Popover e regola «Scheda di una D risolta» in `DESIGN.md`.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test unitari (268) e build.
- Browser, PSW, Architettura T2.2: scheda al passaggio, fissata con un clic, chiusa con Esc, aperta da tastiera;
  il doppio clic sull'etichetta non apre la modifica; riga del pannello «Risolte» senza scheda, con il salto al
  punto; larghezza 375px; console senza errori.
- Non provati nel browser: confronto tra versioni, «Le tue modifiche nella bozza», etichetta con più D.

## [0.64.3] 2026-12-02 — Scheda File: errori di Microsoft più chiari

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Scheda File: quando Microsoft risponde con un errore a pagina già disegnata (per esempio «Non hai accesso a questa
  cartella su Teams»), sotto compare solo il messaggio; prima la barra dei luoghi si ripeteva sopra il messaggio.
  Valeva anche per la ricerca e per la vista Attività (difetto presente dalla 0.40.1).
- Riga «Microsoft: … · Scollega»: il nome dell'account si legge a parte dai file e compare anche quando i file danno
  errore (prima restava «account collegato»).

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, unit test (268) e build: ok.
- Non visto nel browser: in locale non si riesce a far rispondere Graph con un errore. Da controllare su SIMPOA in
  sviluppo (una sola barra dei luoghi, nome dell'account in fondo).

## [0.64.2] 2026-12-02 — Scheda File più chiara, modale Fathom, toast dei prompt copiati

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Scheda File: un divisore separa le cartelle Teams da «File di supporto» nella barra dei luoghi; sotto la barra di
  una cartella Teams una didascalia dice cosa contiene, come già per i file di supporto.
- Modale «Importa da Fathom»: con il titolo di una riunione molto lungo lista e pulsanti uscivano dal bordo
  destro (la colonna della griglia del dialogo si allargava fino al titolo); ora il titolo si tronca.
- Prompt per Claude: dopo ogni copia (pulsanti «Copia prompt», menu «Chiedi a Claude», link delle D[N]) un toast
  dice «Prompt copiato: incollalo in una nuova chat di Claude e invia.».
- Guida: voce **File** in «Come si usa questa app», «Lanciare una skill».

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, unit test (268) e build: ok.
- Browser: divisore su PSW in locale; correzione della modale Fathom provata sulla modale del cloud aggiungendo la
  classe a mano (titolo lungo troncato, pulsanti dentro i bordi); toast dopo «Copia prompt per Claude» nel Percorso
  di PSW (appunti simulati: il pannello del browser non li concede). Non visti: didascalia di Teams (serve un account
  Microsoft collegato), toast da «Chiedi a Claude» e dalle D[N].

## [0.64.1] 2026-12-02 — Scheda File: cartelle Teams e file di supporto allo stesso livello

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Scheda File del progetto: la barra in alto mostra i luoghi uno accanto all'altro, le cartelle Teams nell'ordine
  di collegamento e poi «File di supporto», con icona (Teams o GitLab) e lo stesso stile per quello aperto. Prima
  c'erano la fonte (Teams | File di supporto), un divisore e le cartelle Teams solo con più di una collegata.
  Con una sola cartella compare il suo nome; senza cartelle resta «Teams», che porta a «Collega una cartella».
  URL invariati (`?file=`, `?fonte=supporto`, `?supporto=`).
- Barra in alto: nelle schede File, Frizioni, Impostazioni e nei documenti il nome del progetto riporta al suo
  Percorso.
- Guida: voce **File** in «Come si usa questa app».
- Skill di progetto `analisi-opportunita` (`.claude/skills/`), solo per lo sviluppo.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, unit test (268) e build: ok.
- Browser in locale: PSW in vista Teams (senza account Microsoft) e File di supporto, PFS senza cartelle
  collegate, link `?supporto=riunioni`, larghezza mobile, console senza errori. Non provato: progetto con due
  cartelle Teams e tabella dei file di Teams con account Microsoft collegato.

## [0.64.0] 2026-12-01 — Controllo di coerenza tra i documenti

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Percorso: accanto a «Fasi e documenti», con almeno due documenti nell'intervento, «Controlla la coerenza» copia
  la richiesta per la skill `asdp:coherence-review` (plugin `asdp` 0.24.0): Claude rilegge i documenti
  dell'intervento e segnala in chat solo le discordanze tra due documenti, senza modificarli.
- Pagina del documento: voce «Controlla la coerenza» in «Chiedi a Claude» (quel documento contro quelli a monte;
  non sul Kickoff Pack).
- `coherencePrompt` in `src/lib/prompts.ts`. Nessuna modifica al server MCP.
- Guida: pagina nuova «Controllare la coerenza»; richiami in «Come si usa questa app», «Lanciare una skill» e
  «Aggiornare un documento».

### Migrazioni e configurazione
- Nessuna. Serve il plugin `asdp` 0.24.0, che porta la skill.

### Test eseguiti
- Typecheck, lint, unit test (2 nuovi su `coherencePrompt`) e build.
- Nel browser su PSW (locale): il pulsante del Percorso e la voce di «Chiedi a Claude» copiano il prompt giusto,
  la pagina della Guida si apre.
- Skill provata due volte in modalità file su un clone locale di PSW I01 (esito nel CHANGELOG del plugin `asdp`
  0.24.0). Da provare da Claude Desktop con il connettore.

## [0.63.0] 2026-12-01 — Sezioni di Amministrazione nella barra laterale

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI: per l'amministratore la voce **Amministrazione** della barra laterale ha una freccia che apre le sue sezioni
  (Utenti, Ruoli e permessi, Impostazioni, Frizioni, Segnalazioni), come «Tutti i progetti». Chiuse di default, si
  aprono da sole dentro una pagina di Amministrazione; la scelta resta nel browser. Il numero delle segnalazioni
  nuove va sulla sezione Segnalazioni, su Amministrazione a elenco chiuso.
- Ricerca rapida (Ctrl+K): per l'amministratore anche le cinque sezioni («Amministrazione → Utenti», …).
- Correzione: in Amministrazione → Frizioni il percorso in alto mostra «Amministrazione › Frizioni», con il link
  ad Amministrazione (prima si fermava ad «Amministrazione», senza link).
- Guida (Come usare l'app, Segnalare un problema) e `DESIGN.md` aggiornati.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, unit test (266) e build: ok.
- Browser in locale: da admin elenco aperto da solo in Frizioni con la voce evidenziata, chiusura e apertura con
  la freccia ricordate dopo cambio pagina e ricarica, badge che passa da Segnalazioni ad Amministrazione, sidebar a
  icone senza sottovoci, Ctrl+K «utenti», console senza errori; da TL sidebar invariata. Non provata la larghezza mobile.

## [0.62.0] 2026-12-01 — Segnalazioni di problemi dell'app

**Autore**: Lorenzo Belli con Claude Code

MINOR: schermata nuova e tool MCP nuovo (`report_bug`).

### Cosa è cambiato
- UI: **Segnala un problema** nel menu utente, da qualsiasi pagina (solo il testo; pagina, progetto, versione e
  browser partono da soli). Voce **Segnalazioni** nel menu: le proprie segnalazioni con stato e risposta. Un numero accanto alla voce avvisa di una risposta nuova e sparisce aprendo la pagina.
- UI: «Segnalazioni» nella ricerca rapida (Ctrl+K) e nel percorso in alto.
- UI, pagina d'errore: «Segnala un problema» accanto a «Riprova», con il codice dell'errore (digest) allegato.
- UI, Amministrazione → Segnalazioni: tutte le segnalazioni, filtro per stato, «Rivedi» per cambiare stato
  (Nuova, In lavorazione, Risolta, Scartata) e rispondere. Accanto ad «Amministrazione» il numero di quelle nuove.
- MCP: tool `report_bug` (problemi dell'app o del connettore, dopo conferma dell'utente) e riga nelle istruzioni
  che lo distingue da `report_friction`.
- Database: tabella `bug_reports` con RLS (ognuno vede le proprie e segna solo «visto»; l'admin vede tutto,
  cambia stato e nota, elimina).
- Guida: pagina «Segnalare un problema dell'app», rimandi da «Come si usa questa app» e «Frizioni del framework».
- Design: `DESIGN.md`, icona Bug e voce «Segnalazioni» nella barra laterale (artifact del design system da
  riallineare).
- Non incluso, per decisione: monitoraggio automatico degli errori (Sentry dopo l'analisi GDPR), screenshot,
  email all'admin.

### Migrazioni e configurazione
- `20261201210718_bug_reports.sql`: sul cloud `pnpm exec supabase db push --remote` prima del deploy.

### Test eseguiti
- Typecheck, lint, unit test (266), build: passano. pgTAP: 232 test, con `bug_reports.test.sql` (11).
- Browser, in locale con l'utente admin: segnalazione da una pagina di PSW (pagina e progetto salvati), contatore
  su «Amministrazione», «Rivedi» → Risolta con risposta, contatore su «Segnalazioni» che sparisce all'apertura;
  segnalazione dalla pagina d'errore (pagina temporanea, poi tolta) con il digest salvato; pagina della Guida e «?».
- Browser, utente non admin (`tl@asdp.test`): segnalazione dal menu utente con la pagina salvata, elenco delle
  proprie, Amministrazione → Segnalazioni non raggiungibile.
- Non provati: `report_bug` da Claude (il connettore va ricollegato); la voce nella ricerca rapida e nel percorso
  in alto (Supabase locale spento al momento della prova).

## [0.61.1] 2026-12-01 — Percorso: dalle domande al punto del documento

**Autore**: Lorenzo Belli con Claude Code

PATCH: ritocco all'elenco «Vedi le domande» del Percorso.

### Cosa è cambiato
- UI, Percorso: in «Vedi le domande» ogni riga è un link che apre il documento sulla domanda. Lo stato è un
  pallino a sinistra con i colori della pagina del documento; a destra resta scritto solo se non è «Aperta».
- UI, pagina documento: aperta con `#d4` nell'indirizzo scorre alla domanda e la fa lampeggiare, come il clic
  nel pannello «Domande» (prima restava in cima).
- Guida: «Domande aperte», nota «Nell'app».

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, unit test (264), build: passano.
- Browser, PSW (Analisi Tecnica F05, 5 aperte e 1 da applicare): clic su D4 nel Percorso apre il documento con la
  D4 sotto l'intestazione; a destra una sola scritta («Risposta da applicare»); a 375 px nessuno scorrimento
  orizzontale. Non provati: stati «Rimandata» e «Da correggere» (nessun documento locale li ha).

## [0.61.0] 2026-12-01 — Domande D[N] in un posto solo: i Requisiti Consolidati

**Autore**: Lorenzo Belli con Claude Code

MINOR: cambiano le istruzioni MCP e `answer_question`, e la T1.4 non ha più D[N] proprie. Va con il plugin `asdp`
0.23.0, che scrive i punti aperti della T1.4 come elenco senza caselle.

### Cosa è cambiato
- Regola: una D[N] si risponde solo nel documento che la contiene. La T1.4 non copia più le D[N] dei Requisiti
  Consolidati: i suoi punti aperti sono un elenco (`- **D4** · titolo — pesa su …`) che l'app non legge come
  domande.
- UI, pagina documento: nella T1.4, al posto di stato dal consolidato, «Chiusa nel consolidato», link «Rispondi nei
  Requisiti Consolidati» e avviso con il prompt, c'è solo una riga «N domande dei Requisiti Consolidati sono ancora
  senza risposta: si risponde lì, non qui» con il link (conta aperte e rimandate). Nel Percorso la riga della T1.4 è
  come quella di ogni documento.
- Effetto da sapere: «Segna come completo» conta le D[N] del documento, quindi su una T1.4 non avvisa più se i
  Requisiti Consolidati hanno ancora domande senza risposta.
- UI: lo stato «Rimandata all'analisi» diventa «Rimandata», anche nel messaggio dopo la risposta. L'opzione si chiama
  «Da decidere più avanti» (anche nel suggerimento AI); il testo vecchio «Da decidere in fase di analisi» vale ancora.
- Codice: tolti `inheritedQuestions`, lo stato `chiusa`, `answeredIn`, `questionStatuses`, `consolidatedPrompt`,
  `MapDoc.inheritedQuestions` e `questionsInherited` (pagina, pannello delle domande, Percorso, Dashboard,
  service layer).
- MCP: istruzioni D[N] aggiornate (rimandata = «Da decidere più avanti»; la T1.4 non ha D[N], i suoi punti aperti
  si rispondono nei Requisiti Consolidati). `answer_question` non rifiuta più la T1.4 a parte: senza D[N] non ha
  domande da rispondere.
- Guida: `domande-aperte`, `come-usare-app`, `collegare-claude`, `t1-4`, `p1-3`.

### Migrazioni e configurazione
- Nessuna migrazione. Le T1.4 con le D[N] copiate (sul cloud solo quella di GRA) vanno aggiornate con la t1-4 del
  plugin 0.23.0: fino ad allora i blocchi copiati si vedono come domande normali.

### Test eseguiti
- Typecheck, lint, test unitari (264: «Da decidere più avanti» e il testo vecchio sono `rimandata`), build.
- Browser su PSW (I02, file di prova):
  - T1.4 con i blocchi copiati: si vedono come domande normali e sopra c'è la riga con il link ai Requisiti.
  - T1.4 portata al formato nuovo: nessun blocco, casella o «Rispondi», e il link porta ai Requisiti.
  - Percorso dopo «Reindicizza»: la riga della T1.4 non conta domande, i Requisiti «1 domanda aperta».
  - Vista a 375 px leggibile.
- Non provato: «Rimandata» su una domanda vera nella pagina, coperto dai test unitari.

## [0.60.1] 2026-12-01 — Caricamento visibile al cambio di intervento

**Autore**: Lorenzo Belli con Claude Code

PATCH: correzione dell'interfaccia. MCP e Guida invariati.

### Cosa è cambiato
- UI, Percorso: scegliendo un altro intervento nel selettore, finché arriva il nuovo intervento il selettore mostra
  una rotellina ed è disattivato, la mappa e la colonna di destra restano visibili attenuate e non cliccabili;
  poi la pagina si aggiorna tutta insieme. Con Ctrl o Maiusc la voce resta un link normale.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test unitari, build.
- Browser su PSW: da I02 a I01 per circa 0,7 s selettore disattivato con la rotellina e due aree attenuate
  (`aria-busy`), poi I01 con tutto di nuovo cliccabile.

## [0.60.0] 2026-12-01 — «Tocca a me» nell'MCP, avviso sull'indice non aggiornato, timeout Microsoft

**Autore**: Lorenzo Belli con Claude Code

MINOR: due tool MCP nuovi (ROADMAP voce 19 e TODO) più correzioni e debiti. Era stata riservata come 0.59.3: la 0.59.3 non
esiste.

### Cosa è cambiato
- MCP: tool `get_my_work`, il «Tocca a me» della Dashboard su tutti i progetti dell'utente (passi da fare, documenti
  da chiudere, attese, numero di approvazioni), con il link `url` di ogni voce; una riga nelle istruzioni del server.
  Campo `url` (pagina del documento nell'app) in `read_document`, `create_document` e `update_document`.
- MCP: tool `answer_question`, la risposta a una D[N] come «Rispondi» nell'app (una sola opzione spuntata, un commit,
  senza riscrivere il documento). Nella T1.4 rifiuta: le D[N] si rispondono nei Requisiti Consolidati, anche nel
  service layer (`answerQuestion`).
- UI, intestazione del progetto: date (inizio e fine previsti) accanto al cliente e descrizione sotto il nome, se ci
  sono (ROADMAP voce 9).
- Guida: «Collegare Claude», righe su «cosa devo fare?» e sulle risposte alle D[N]; «Gate», conferma di «Segna come completo»; «Come usare l'app», intestazione del progetto.
- Salvataggio: se il commit su GitLab riesce ma l'indice di Supabase non si aggiorna, l'app mostra un avviso
  (salvataggio, dettagli, approvazione, risposta a una D[N], ripristino) invece del solo successo.
- MCP: `update_document` e `create_document` restituiscono `warning` nello stesso caso.
- Microsoft: timeout di 30 s sulle chiamate Graph e sul token, 60 s sui download e sui pezzi dei caricamenti; un
  timeout dà «Microsoft non risponde: riprova tra poco» invece di un errore generico.
- Codice: le regole di salvataggio e del flusso di approvazione di `saveDocument` e `changeApproval` stanno in
  `src/lib/save-rules.ts` (pure), con test; comportamento invariato.
- UI, Percorso: nell'«Attività recente» del progetto i file eliminati o spostati non portano più a «Pagina non
  trovata»: la voce resta, senza link, con «(non più qui)».
- UI, pagina documento: «Segna come completo» chiede conferma se il documento ha D[N] aperte o risposte da
  applicare (per la T1.4 con lo stato nei Requisiti Consolidati).
- Accesso: la password scelta da invito o reimpostazione deve avere almeno 10 caratteri, con minuscole, maiuscole e
  cifre; la pagina «Imposta la password» lo dice prima e dopo l'errore.
- Date: «oggi» (scadenze passate, giorni di attesa in Approvazioni, data di approvazione e di completamento,
  approvati recenti) segue il giorno italiano e non più quello UTC, che tra mezzanotte e l'1–2 valeva ancora ieri.
- Codice: le funzioni dei file di supporto del service layer stanno in `src/lib/documents/support.ts`; lint, test e typecheck
  ignorano `.claude/` (worktree di altre sessioni).
- Guida: «Come usare l'app», una riga sull'avviso dell'indice.

### Migrazioni e configurazione
- Nessuna migrazione. `supabase/config.toml`, blocco `[auth]` locale: `minimum_password_length = 10` e
  `password_requirements = "lower_upper_letters_digits"` (vale al prossimo `supabase start`). Cloud non toccato: un
  futuro `supabase config push` porterebbe le stesse regole anche lì.

### Test eseguiti
- Typecheck, lint, test unitari (16 nuovi su `save-rules`, 2 su `romeDay`), build.
- pgTAP in locale: tutti passano anche con i dati oltre il seed (frizioni, eliminazione intervento, preferenze
  resi indipendenti dai dati locali, ROADMAP voce 14).
- `get_my_work` chiamato sul server MCP locale come PM del seed; intestazione del progetto e guscio a 375 px
  provati nel browser.
- Browser su PSW: «Attività recente» con le voci dei file eliminati senza link; «Segna come completo» sulla T4.2
  di F05 apre la conferma con 5 D[N] aperte e 1 da applicare (annullata, nessun commit).

## [0.59.5] 2026-12-01 — Elenco dei documenti per intervento nella pagina documento

**Autore**: Lorenzo Belli con Claude Code

PATCH: riordino di un elenco esistente. MCP invariato.

### Cosa è cambiato
- UI, pagina documento (schermi da 1536 px): l'elenco dei documenti a sinistra mostra solo l'intervento del
  documento aperto e i documenti di prodotto, come il Percorso; per un documento di prodotto vale l'ultimo
  intervento guardato. Con più interventi, in cima l'intervento e i link al Percorso degli altri. Le righe
  portano il nome del tipo («Requisiti Consolidati», «Analisi Tecnica · F05») e il titolo nel tooltip; prima
  c'erano tutti gli interventi mescolati, con «I0N ·» e il titolo troncato.
- Guida: `come-usare-app`.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Build, typecheck, lint e test unitari (244): ok.
- Browser in locale su PSW (I01 e I02, finestra 1700 px): T1.4 di I02 con solo I02 e Architettura e link a
  I01, nessuna riga troncata; T1.4 di I01 con l'albero di I01; Architettura con l'intervento del cookie. Non
  provato un progetto con un solo intervento (in locale solo PSW ha documenti).

## [0.59.4] 2026-12-01 — D[N] dell'Analisi Funzionale chiuse nel consolidato

**Autore**: Lorenzo Belli con Claude Code

PATCH: completa la 0.59.1 e la 0.59.2. La 0.59.3 è riservata a `feat/miglioramenti-autonomi`, non ancora unita.
MCP invariato: `get_project` e `list_documents` restituiscono per la T1.4 le D[N] come sono scritte nel documento.

### Cosa è cambiato
- UI, pagina documento della T1.4: una D[N] che nei Requisiti Consolidati non c'è più (risposta applicata o
  domanda ritirata) è «Chiusa nel consolidato», in verde e senza link; prima tornava «Aperta». La testata la
  conta a parte e in cima alla pagina un avviso dice quante sono, con il link al consolidato e, per chi può
  modificare, il prompt per aggiornare la T1.4 con la skill t1-4.
- UI, Percorso: la riga della T1.4 conta i punti ancora aperti nel consolidato e quelli chiusi da aggiornare;
  «Vedi i punti aperti» mostra lo stato di ognuno nel consolidato.
- Guida: `domande-aperte` e `come-usare-app`.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test unitari (244, uno nuovo per `inheritedQuestions`) e build: ok.
- Browser in locale su PSW I02, con D1 applicata nel consolidato di prova: pagina della T1.4 con D1 «Chiusa nel
  consolidato», testata «1 aperta · 1 chiusa nel consolidato» e avviso; Percorso con «1 punto aperto dal
  consolidato» e «1 chiuso nel consolidato: da aggiornare».
- Dati: su cloud e in locale al massimo un P1.3 per intervento.

## [0.59.2] 2026-12-01 — Conteggio delle D[N] dell'Analisi Funzionale dal consolidato

**Autore**: Lorenzo Belli con Claude Code

PATCH: completa la 0.59.1. MCP e Guida invariati.

### Cosa è cambiato
- UI, pagina documento: nell'Analisi Funzionale (T1.4) anche la riga «Domande» in testa, il link alla prima
  domanda e i pallini del pannello «Domande» (anche ridotto) usano lo stato delle D[N] nei Requisiti Consolidati,
  non quello delle copie nella T1.4.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test unitari (243) e build: ok.
- Browser in locale su PSW I02 (D1 spuntata nel consolidato): testata «1 aperta · 1 da applicare», pallino di D1
  nel colore di «da applicare».

## [0.59.1] 2026-12-01 — D[N] dell'Analisi Funzionale collegate al consolidato

**Autore**: Lorenzo Belli con Claude Code

PATCH: correzione di una schermata che sembrava incompleta. MCP invariato.

### Cosa è cambiato
- UI, pagina documento: nell'Analisi Funzionale (T1.4) le domande D[N], copie di quelle dei Requisiti
  Consolidati, mostrano lo stato che hanno nel consolidato dello stesso intervento e, al posto di «Rispondi»,
  il link «Rispondi nei Requisiti Consolidati» alla stessa domanda. Prima mostravano «Aperta» senza modo di
  rispondere né spiegazione.
- Guida: `domande-aperte` e `come-usare-app` descrivono il link.
- Skill `idee-nuove` e `resoconto-priorita`, voci nuove in TODO e ROADMAP.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test unitari (243) e build: ok.
- Browser in locale su PSW I02 con P1.3 e T1.4 di prova: link alla D[N] del consolidato; spuntata D1 nel
  consolidato e reindicizzato, nella T1.4 il badge passa a «Risposta da applicare».

## [0.59.0] 2026-12-01 — Dashboard per progetto, attese e attività recente

**Autore**: Lorenzo Belli con Claude Code

MINOR: entra una funzione nuova, l'attività recente dei documenti nella Dashboard. Questa voce prende il posto
della 0.58.1 («Dashboard per progetto»), preparata lo stesso giorno sullo stesso ramo e mai unita in `master`.
MCP invariato.

### Cosa è cambiato
- UI, Dashboard: al posto della lista di carte, delle sezioni «In attesa di altri» e «Scadenze» e della tabella
  «I tuoi progetti» c'è un gruppo per ogni intervento aperto in cui l'utente ha qualcosa da fare, i più urgenti
  in cima. Niente riquadri: righe piatte, cliccabili per intero, con un'icona di stato (la parola resta scritta),
  le domande D[N] e la scadenza a destra. La prima riga è quella da cui partire, con l'unico pulsante pieno del
  gruppo. Si vedono fino a tre righe; le altre stanno sotto **Altri N passi per te**, tranne quelle con modifiche
  richieste o scadenza passata, sempre in vista. In testa al gruppo una barra di cinque segmenti dice la fase.
- UI, Dashboard: sopra i 1280 px una colonna a destra (sotto, più in basso) con **In attesa di altri** (gli
  interventi in cui non c'è niente da fare, con il prossimo passo e a chi tocca, e i propri documenti Completo
  con chi li approva) e **Attività recente** (gli ultimi cinque documenti ASDP toccati nei propri progetti:
  cosa è successo, chi, quando; anche i propri salvataggi, non i file di supporto).
- UI, Dashboard: in cima tre riquadri con un numero, **Tocca a te**, **Da approvare** e **In attesa di altri**.
  «Da approvare» apre Approvazioni e si colora quando c'è almeno un documento: prende il posto dell'avviso a
  tutta riga.
- UI, Dashboard: un passo senza documento apre il Percorso con la fase di quel passo già isolata e in vista
  (prima «Apri il Percorso» lasciava in cima, davanti a un altro passo).
- UI, Dashboard: un documento di prodotto da creare o completare (es. Contesto Tecnico) compare una volta sola
  per progetto, non una per intervento aperto. Un documento che è anche un passo è una riga sola.
- UI, Dashboard: l'amministratore che non è in nessun team legge dove trovare i progetti, non «Chiedi al PM».
  Il passo 3 della scheda di benvenuto indica i gruppi sotto.
- UI, Percorso: il parametro `fase` (0-4) nell'indirizzo isola una fase all'ingresso. Lo stepper continua a non
  scrivere l'indirizzo.
- Guida («Come usare l'app», Dashboard) e `DESIGN.md` («Gruppo progetto della Dashboard», stato a icona nelle
  righe dense) aggiornati. `TODO.md`: pallino del progetto nella barra laterale, da fare a parte.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm test` (243 test, 13 in `work-rows.test.ts`), `pnpm build`: passano.
- Browser in locale con l'account di Lorenzo su PSW, a 1440, 1024 e 375 px: a sinistra solo I01 con tre righe
  («Crea Contesto Tecnico» una volta sola, un solo pulsante pieno), «5 domande aperte» e «1 da applicare» a destra
  della riga della F05; I02 in «In attesa di altri» con «tocca ad AF (nessuno nel team)»; «Attività recente» con
  due documenti e nessun file di supporto; sotto i 1280 px una colonna sola, nessuno scorrimento orizzontale a
  375 px; un clic sulla riga «Crea Risk Register» apre il Percorso con la sola Fase 3; i tre riquadri in cima
  dicono 3, 1, 1 e «Da approvare» porta ad Approvazioni.
- Pagina scaricata come `tl@`, `admin@` e `nessuno@` (non nel browser): gruppi di CRM-EN e PFS, «Prossimo
  passo: Requisiti Consolidati, tocca ad AF (nessuno nel team).» su PFS, nessuna colonna destra, testi degli
  stati vuoti invariati.
- Con la 0.58.1, non rifatto: il Percorso con `fase=0` e «Mostra tutte le fasi», il Percorso senza `fase`.
- Non provato a schermo: righe con modifiche richieste, scadenze, documenti in attesa di approvazione nella
  colonna destra e gruppi con più di tre righe (nessun dato così in locale; coperti dai test unitari); i gruppi
  di `tl@` nel browser.

## [0.58.0] 2026-12-01 — Attività dei file di supporto

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, scheda File → File di supporto: accanto a **File** c'è **Attività**, come in Teams. Elenca per giorno chi
  ha aggiunto, modificato, rinominato, spostato o eliminato cosa negli ultimi 30 giorni (app, Claude, push su
  GitLab), con gli stessi filtri: testo, Solo io, azione, periodo. Le righe fatte da Claude dicono «con Claude»;
  più file dello stesso commit sono una voce sola («N file»). Il selettore Teams | File di supporto sta ora
  sulla stessa riga. Corretto anche l'errore di idratazione sul tempo relativo delle righe («questo minuto» sul
  server, «1 minuto fa» nel browser), presente anche nella vista di Teams.
- UI, Frizioni: la finestra **Rivedi** / **Dettagli** è più larga (576 px invece di 384) e, se il testo non sta
  nello schermo, scorre al suo interno.
- Database e servizi: ogni salvataggio registra l'azione (`create`, `edit`, `move`, `delete`) e, per gli
  spostamenti, il percorso di prima. Il webhook di GitLab registra anche i file rimossi e le rinomine fatte con
  un push (prima solo aggiunti e modificati).
- Guida: «Come si usa questa app», sezione File di supporto.

### Migrazioni e configurazione
- `20261201121555_document_event_action`: colonne `action` e `previous_path` su `document_events`; lo storico
  dei file di supporto prende l'azione dal titolo del commit (l'origine degli spostamenti passati resta vuota).

### Test eseguiti
- Typecheck, lint, test (nuovo `support-activity.test.ts`), build; pgTAP di `document_events` (in locale
  falliscono 4 test di `frictions` e `user_preferences` per dati già presenti nel database, non per questa modifica).
- Browser su PSW come amministratore: crea, modifica, rinomina, sposta in una sottocartella, elimina una
  cartella con due file → voci giuste («era …», «da …», «2 file»); filtri per azione e testo; contatore; link
  al file e alla cartella. File di prova eliminati.
- Non provati: vista Attività di Teams (account Microsoft non collegato in locale; cambiano solo i parametri dei
  link), righe «con Claude» da MCP, eventi da push su GitLab (in locale il webhook non arriva).

## [0.57.8] 2026-11-30 — Stato della copia su Teams sotto il titolo

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, pagina del documento: tra i dati sotto il titolo la voce «Teams» dice se la copia è pubblicata (pallino
  verde e data), da ripubblicare (pallino blu) o non ancora pubblicata (solo per chi può pubblicare). Con la
  0.57.6 il pallino verde del pulsante Esporta era sparito e restava solo quello di «da ripubblicare» su «⋯».
- Guida: «Come si usa questa app», pagina del documento.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck e lint. Non provato nel browser (scelta di Lorenzo): serve un documento pubblicato su Teams.

## [0.57.7] 2026-11-30 — Lettura e modifica: il testo resta fermo

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, pagina del documento: passando da lettura a modifica e ritorno il testo resta nello stesso punto dello
  schermo. Prima, per circa un secondo si vedeva un altro punto del documento e poi il testo si spostava.
- L'editor si prepara nascosto e prende il posto della lettura in un colpo solo, insieme all'intestazione.
- Il punto di riferimento è la posizione sullo schermo, non più il bordo dell'intestazione (che in modifica è
  più bassa); è il primo blocco di testo che comincia nello schermo, non uno tagliato in alto né una riga di
  separazione. In cima alla pagina lo spazio che manca si aggiunge sopra l'editor.
- Nell'editor celle di tabella ed elenchi hanno la stessa interlinea della lettura (le tabelle erano più alte
  dell'11% circa).

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test, build.
- Browser su PSW come admin a 1440×900, T4.2-F05: posizione di tre blocchi misurata prima, in modifica e dopo
  Annulla a sette altezze di scorrimento (0, 10, 60, 300, 1500, 4200, 8600 px): spostamento 0 px; doppio clic su
  un paragrafo: blocco fermo e cursore nel punto.
- Resta: un blocco sotto una domanda D[N] in vista si sposta (45 px misurati), perché in modifica il riquadro
  della domanda è più basso (ROADMAP voce 11).
- Non provati: ritorno in lettura dopo Salva, bozza ripresa, 1024 px, altri documenti.

## [0.57.6] 2026-11-30 — Pagina del documento: intestazione più leggera

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, pagina del documento in lettura: accanto al titolo restano Cronologia, Chiedi a Claude, i pulsanti di
  approvazione e Modifica testo; Tutti i dettagli, Segnala frizione, Cos'è questo documento ed Esporta passano
  nel menu «⋯». Dati su una riga: Scadenza e Approvazione solo quando hanno un valore.
- UI, modifica: una barra sola con formato, nota, Annulla e Salva; dati e azioni nascosti mentre si scrive;
  il titolo non si ripete sopra l'editor. Lo strumento «Annulla» dell'editor si chiama «Annulla l'ultima modifica».
- Intestazione fissa su T4.2 di PSW a 1440×900: da 277 a 153 px in lettura, da 283 a 91 px in modifica.
- Corretto: con un documento dal contenuto largo la pagina usciva dallo schermo e il pannello di destra restava
  tagliato (`min-w-0` sul contenuto del layout). L'elenco dei documenti a sinistra compare da 1536 px invece
  che da 1280, così sotto il testo tiene la larghezza di prima.
- Guida: «Come si usa questa app» (pagina del documento), Stati, Frizioni, Lanciare una skill.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test, build.
- Browser su PSW come admin, 1440×900 e 1024×768: T4.2-F05 in lettura e modifica (menu «⋯», dettagli, frizione,
  salvataggio con il pulsante e con Ctrl+S, testo riportato com'era), Architettura approvata senza scorrimento
  orizzontale, Backlog con file collegato, CSV, una versione dalla Cronologia.
- Non provati: PM e TL, documento con modifiche richieste, bozza superata, pubblicazione su Teams dal menu,
  file di supporto, schermi da 1536 px in su.

## [0.57.5] 2026-11-30 — Skeleton al posto di «Caricamento…»

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI: le pagine che aspettano i dati mostrano segnaposto grigi con la forma del contenuto invece del testo
  «Caricamento…» (Dashboard, Progetti, Approvazioni, Notifiche, Preferenze, Amministrazione e sottopagine,
  Guida → Cerca, documento, Nuovo progetto, collega cartella, cronologia versioni dei file).
- Codice: tre modelli condivisi in `src/components/skeletons.tsx` (`HeaderSkeleton`, `ContentSkeleton` con
  `rows`, `CardsSkeleton` nuovo), spostati dalla pagina progetto, che li usava già.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, unit test, build; pagine viste nel browser in locale.

## [0.57.4] 2026-11-30 — Prestazioni: funzioni Vercel in Europa, meno attese nella pagina progetto

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Cloud: le funzioni Vercel giravano a Washington (`iad1`) e il database Supabase è a Zurigo
  (`eu-central-2`): ogni query attraversava l'Atlantico (~100 ms). Ora `vercel.json` le mette a Francoforte (`fra1`).
- Pagina progetto: le letture che dipendono solo dall'id partono insieme (`loadProject` in un solo
  stadio; Percorso e cartelle File insieme al progetto). Da 5 stadi sequenziali a 3. Nessun cambio a query, RLS o permessi.
- Locale: nessuna correzione. La lentezza è di `next dev`: la stessa pagina progetto va da 440–1000 ms
  in sviluppo a 85–115 ms con `pnpm build` + `next start`.

### Migrazioni e configurazione
- Nuovo `vercel.json` (`regions: ["fra1"]`): vale dal prossimo deploy.

### Test eseguiti
- Typecheck, lint, test unitari, build: verdi.
- Tempi misurati dal browser in build di produzione locale, prima e dopo.
- Cloud: da verificare dopo il deploy (regione del deployment e tempi delle pagine).

## [0.57.3] 2026-11-30 — Percorso: una fase alla volta dallo stepper

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, scheda Percorso: un clic su una fase dello stepper mostra solo quella fase, aperta; un secondo clic o
  «Mostra tutte le fasi» torna alla lista completa. Prima il clic apriva la fase, scorreva la pagina e illuminava
  il riquadro per un attimo. «Serve prima» e «Mostra» (documenti rimasti indietro) fanno lo stesso.
- All'ingresso non cambia nulla: le fasi con lavoro restano aperte insieme, perché il lavoro sta spesso su più
  fasi (Puoi anticipare). Le schede pure, con una fase sola sempre, sono state valutate e scartate per questo.
- Sullo stepper il fondo evidenziato va alla fase isolata; la fase del Prossimo passo tiene cerchio, barra ed
  etichetta.
- PATCH e non MINOR: cambia un'interazione che c'era, nessuna funzione nuova.
- Guida («Come usare l'app») e `DESIGN.md` (stepper) allineati.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test unitari (225), build: ok.
- Browser in locale come admin, PSW a 1440 px: ingresso con le fasi 2, 3 e 4 aperte; clic sullo stepper su Fase 0
  e Fase 1 (resta solo quella, intestazione non richiudibile, la pagina non scorre, fondo evidenziato sulla fase
  isolata e Fase 2 ancora «Prossimo passo»); secondo clic e «Mostra tutte le fasi» riportano la lista com'era;
  «Serve prima: Contesto Tecnico» isola la Fase 2; ricerca con «/» da una fase isolata; console senza errori.
  APA: «Mostra» nell'avviso degli arretrati isola la Fase 0.
- Non provati: vista da PM e TL, larghezze sotto 1024 px, Fase 4 isolata con molte Feature.

## [0.57.2] 2026-11-30 — Percorso: gerarchia più chiara

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, scheda Percorso: la ricerca dei documenti passa dalla barra a tutta larghezza tra «Puoi anticipare» e lo
  stepper a una casella accanto al titolo nuovo «Fasi e documenti». Sopra resta cosa fare adesso (Prossimo
  passo, Puoi anticipare), sotto tutto il percorso.
- «Puoi anticipare» più corto: la spiegazione («I documenti che servono sono già pronti. La fase non cambia.»)
  compare una volta sola, ogni voce ha titolo, fase e pulsante.
- All'ingresso sono aperte solo le fasi dove c'è lavoro adesso (Prossimo passo, passo anticipabile, documenti
  già creati ma non pronti); prima erano aperte tutte le fasi non complete.
- Lo stepper fisso ha un bordo sotto: le righe che scorrono non sembrano più tagliate.
- Con la finestra stretta (sotto 1280 px) Area di lavoro, Collegamenti e Team stanno sotto il percorso invece
  che sopra: il Prossimo passo è il primo blocco a ogni larghezza.
- Collegamenti: le repo di codice hanno il nome della repo («Codice BE · api»), così due repo con lo stesso
  ruolo si distinguono.
- Guida («Come usare l'app») e `DESIGN.md` (stepper) allineati.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test unitari (225), build: ok.
- Browser in locale come admin, PSW a 1440 px: ordine dei blocchi, «/» e ricerca («backlog»), clic sullo stepper,
  bordo sotto lo stepper in scorrimento, repo «Codice BE · be» e «Codice BE · fe». PSW a 1000 px: Prossimo passo
  primo blocco. APA (Fase 1): aperte Fase 1 e Fase 2 (anticipabile), chiuse 0, 3 e 4; la Fase 3 si apre dallo
  stepper. Guida riletta.
- Non provati: vista da PM e TL, larghezze sotto 640 px.

## [0.57.1] 2026-11-30 — Stepper delle fasi più chiaro

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, scheda Percorso: lo stepper delle fasi mostra per ogni fase una barra dei documenti pronti su quelli
  attesi («1/2 pronti») e un'etichetta: «Prossimo passo» (fase evidenziata, cerchio e barra in primary),
  «anticipabile», «fase intervento» (con «· può avanzare» quando si può passare alla fase dopo). Prima
  l'evidenza stava sulla fase formale dell'intervento anche quando il lavoro era più avanti, e il blu valeva sia
  per la fase in corso sia per quelle con un passo anticipato. Tolti i trattini tra le fasi.
- Un clic su una fase dello stepper (o su «Mostra» e «Serve prima») evidenzia per un attimo il riquadro della
  fase nella lista, così si vede dove si è arrivati.
- Nella lista delle fasi l'etichetta «attuale» diventa «fase intervento».
- DESIGN.md (Stepper delle fasi) e Guida (Come usare l'app → Le fasi) aggiornati.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, test unitari (225), build: ok.
- Browser su PSW (I01): Fase 0 e 1 complete, Fase 0 «fase intervento · può avanzare», Fase 2 evidenziata con
  «Prossimo passo» e barra a metà, Fase 3 e 4 «anticipabile».

## [0.57.0] 2026-11-30 — Frizioni del framework

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Database: tabella `frictions` (template G-REGISTRO_FRIZIONI). Segnalano i membri del progetto e l'admin; il PM
  (o l'admin) rivede solo stato, tipo e nota (trigger `check_friction_review`); l'admin vede tutti i progetti ed
  elimina. Le frizioni sono dati dell'app e non un `FRIZIONI.md` nella repo, così si leggono tra progetti.
- UI: scheda **Frizioni** del progetto (filtro per stato, Segnala, Rivedi), **Segnala frizione** nella barra della
  pagina del documento (passo, documento e intervento già compilati), **Amministrazione → Frizioni** con tutti i
  progetti.
- MCP: tool `report_friction`; istruzioni del server: ai gate e agli STOP delle skill Claude chiede «Frizione in
  questo passo?» e registra la riga solo dopo la conferma dell'utente.
- Servizio unico `src/lib/frictions.ts` per server action e MCP.
- Guida: nuova pagina «Frizioni del framework»; scheda e pulsante in «Come usare l'app»; riga «Frizioni della fase
  riviste dal PM» nelle checklist di fine fase 0–4.

### Migrazioni e configurazione
- `20261130193147_frictions.sql`.

### Test eseguiti
- pgTAP `frictions.test.sql` (11 test) verde; `user_preferences.test.sql` fallisce in locale anche senza questa
  modifica (riga reale del PM nel DB locale).
- typecheck, lint, unit test (225), build: ok.
- Browser su PSW da admin: segnalazione dalla scheda e dalla pagina di un documento (campi precompilati), revisione
  ad «Valutata», vista in Amministrazione → Frizioni.
- Non provati: `report_friction` da Claude (serve ricollegare il connettore), viste da PM e developer.

## [0.56.2] 2026-11-30 — Percorso e lista Progetti: letture più leggere

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Database: vista `document_last_reviews`, l'ultimo passo del flusso di approvazione di ogni documento (con la RLS
  di `document_events`). Percorso, Dashboard e tool MCP leggono da lì solo i documenti con modifiche richieste
  (`listChangeRequests`), invece di tutta la storia delle approvazioni del progetto a ogni caricamento.
- Lista Progetti: legge approvazioni e «Nessuna modifica» dei soli documenti di prodotto, non di tutti i documenti
  di tutti i progetti.
- Codice: la lista Progetti passa a `derivePath` team, permessi, modifiche richieste e tipi saltati veri, e usa i
  ruoli mancanti del risultato invece di ricalcolarli. Dei documenti legge ancora solo stato e scadenza.
- Nessun cambio di comportamento né di testi. Guida: niente da aggiornare.

### Migrazioni e configurazione
- `20261130191547_document_last_reviews.sql` (solo una vista). Applicata in locale con `migration up`; sul cloud
  va applicata con `db push --remote` prima del deploy, altrimenti le modifiche richieste non compaiono nel Percorso.

### Test eseguiti
- Typecheck, lint, unit test (224), build: ok. pgTAP `document_events.test.sql` con due casi nuovi sulla vista: ok.
- Browser in locale: lista Progetti invariata; Percorso di PSW (I01) con una richiesta di modifiche di prova
  mostra motivo e «Richiede modifiche» (eventi di prova poi rimossi). Non provati: Dashboard con modifiche
  richieste (l'utente della sessione non è nel team di PSW), tool MCP.

## [0.56.1] 2026-11-30 — Percorso: la mappa legge le regole invece di ricalcolarle

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Codice: `derivePath` (`src/lib/percorso.ts`) restituisce anche le fasi della mappa (avanzamento, completa,
  gruppi Feature con i prerequisiti per Feature), la prima fase rimasta indietro, i prerequisiti e il «Non serve»
  di ogni tipo, il primo passo quando la Fase 0 è tutta facoltativa e i ruoli che mancano nel team. La mappa del
  Percorso e la colonna destra li disegnano e basta: prima ricalcolavano le stesse regole sul client.
- Codice: l'azione di un passo (`action`: crea, completa, rivedi) e il suo titolo (`stepTitle`) stanno in un posto
  solo; li usano mappa, Dashboard e `get_project`, che prima la decidevano ognuno per conto suo.
- Codice: la scheda Percorso sceglie l'intervento in un posto solo (`loadPercorso`: URL, cookie, default) e ne
  prende la fase dal Percorso; cosa mostrare a chi guarda (avanza, salta, modifica, torna indietro, elimina) lo
  dice `percorsoActions`, con test. Una lettura di `role_permissions` in meno per pagina.
- Nessun cambiamento visibile; Guida invariata (etichette e passi non cambiano).
- MCP: `get_project` invariato, cambia solo da dove viene `action` (stessa regola, ora con test).

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `tsc`, lint, `pnpm test` (224, nuovi casi su fasi, gruppi Feature, azione e titolo dei passi, `start`,
  `uncovered`, `percorsoActions`), `pnpm build`: ok.
- Browser in locale come admin di test: testo di Dashboard e Percorso di APA, CRM-EN, PFS, PSW identico a
  `master`; menu dell'intervento e «Mostra» degli arretrati su CRM-EN.
- `get_project` su CRM-EN e PFS via curl (utente `tl@`): risposta valida con `action` e `next_step`.
- Scelta dell'intervento su PSW in locale con un I02 di prova: dall'URL, dal cookie, di default, con un codice
  inesistente e dal selettore; menu dell'intervento con Elimina solo su I02.

## [0.56.0] 2026-11-30 — Stato del documento in un posto solo, read_document con stato e modifiche richieste

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Codice: le regole sullo stato di un documento stanno solo in `src/lib/document-status.ts` (`documentStatus`,
  senza I/O, con test): può modificare, può approvare, passi del flusso di approvazione disponibili, modifiche
  richieste, scadenza superata, D[N] della T1.4 che si rispondono nei Requisiti Consolidati. Le usano la pagina
  del documento, i pulsanti del flusso, la mappa del Percorso, la Dashboard e la lista Progetti, che prima le
  riscrivevano ognuna a modo suo. La tabella dei passi del flusso (da quale stato parte Completo, Approva,
  Richiedi modifiche, Revoca) è la stessa per il server (`changeApproval`) e per i pulsanti.
- MCP: `read_document` restituisce anche `state` (stato del documento) e `changes_requested` (chi ha chiesto
  modifiche, perché e quando, se il documento è tornato In corso), come `list_documents` e `get_project`.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `pnpm test` (215 test, nuovi su `documentStatus`, `approvalSteps`, `changesRequested`, `isOverdue`),
  typecheck, lint, build ok.
- Pagina del documento in locale su PSW come amministratore di test: In corso → «Segna come completo»,
  Approvato → «Revoca approvazione», file di supporto senza flusso, nessuna «Nessuna modifica» con il solo I01.
  Non provati: `read_document` sull'MCP (da provare dopo l'autorizzazione del connettore) e un documento con
  modifiche richieste (in locale non ce ne sono).

## [0.55.1] 2026-11-30 — Percorso calcolato in un posto solo

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Codice: le regole del Percorso (passi aperti, prossimo passo, arretrati e passi da anticipare, avanzamento
  della fase, revisione dei documenti di prodotto, a chi tocca, intervento chiuso) stanno solo in
  `src/lib/percorso.ts` (`derivePath`, senza I/O, con test). `src/lib/project-steps.ts` ora carica soltanto i
  dati (`loadPathInput`, una lettura per tutti gli interventi del progetto). Tolti `step-requires.ts` e
  `phase-progress.ts`, assorbiti. Mappa del Percorso, colonna del Percorso, Dashboard, lista Progetti, pagina
  del documento, `get_project` e `list_documents` leggono lo stesso risultato invece di ricomporlo.
- Correzione, modifiche richieste: Percorso, Dashboard e MCP (`changes_requested`) le cercavano negli ultimi
  200 salvataggi del progetto; su un progetto attivo una richiesta più vecchia spariva, mentre la pagina del
  documento la mostrava ancora. Ora si leggono tutti i passi del flusso di approvazione (`listReviews`).
  `changes_requested` ha anche la data (`at`).
- Correzione, documenti di prodotto: la pagina del documento proponeva «Nessuna modifica per Ixx» anche negli
  interventi in cui il tipo è facoltativo per la natura (Architettura in un'evolutiva) o segnato «Non serve in
  questo intervento». Ora usa la stessa regola del Percorso.
- Lista Progetti: avanzamento della fase e ruoli mancanti con la stessa regola del Percorso (un documento di
  prodotto da rivedere nell'intervento non conta come pronto; i ruoli mancanti vengono dai passi aperti),
  sempre con le letture in blocco.
- MCP: `get_project` e `list_documents` caricano i dati del progetto una volta sola anche con più interventi.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `pnpm test` (207 test, nuovi su `derivePath` e `productReviewDue`, con la regressione della revisione di
  prodotto per tipo facoltativo o saltato), typecheck, lint, build ok. La correzione della finestra dei 200
  salvataggi sta nella lettura (`listReviews`) e non ha un test automatico.
- Browser in locale come PM su PFS: lista Progetti, Percorso e Dashboard danno lo stesso stato (fase 2, 0/2,
  prossimo passo Requisiti Consolidati, tocca all'AF che manca). Non provati: un intervento I02 con documenti
  di prodotto (in locale non c'è) e i tool MCP (da provare dopo l'autorizzazione del connettore).

## [0.55.0] 2026-11-30 — Menu moderno, percorso e ricerca rapida

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, menu a sinistra: sidebar shadcn che si riduce a sole icone (pulsante o Ctrl/⌘+B, scelta ricordata in
  un cookie) e su schermi stretti diventa un pannello. Logo «AW» in alto, voci in gruppi (Lavoro, Progetti,
  in fondo Guida e Amministrazione), menu utente in basso con Preferenze, Guida ed Esci al posto dei due
  pulsanti. Il bordo si trascina per allargarla (200–420px, ricordata nel browser) e l'elenco dei miei
  progetti si chiude con una freccia; nome del progetto troncato su una riga con il codice sempre visibile.
- UI, barra in alto: percorso (es. Progetti › Portale Fornitori) e «Cerca… Ctrl K». Tolto il «← Progetti»
  dall'intestazione del progetto, sostituito dal percorso.
- UI, ricerca rapida (Ctrl/⌘+K): pagine, progetti visibili all'utente (anche per codice), pagine della Guida
  e ricerca nel testo della Guida.
  Voce selezionata (tastiera o mouse) evidenziata su `accent` con il cursore a manina: lo stock usava
  `muted`, uguale al fondo `popover`, e `data-selected:` valeva anche per `data-selected="false"`.
- Componenti shadcn aggiunti: sidebar, tooltip, separator, breadcrumb, command (dipendenza `cmdk`),
  input-group; `use-mobile` riscritto con `useSyncExternalStore` per il lint. Testi a schermo dei componenti
  generati tradotti.
- Guida: nuova sezione «Menu, percorso e ricerca» in Come si usa questa app; menu utente e «Tutti i
  progetti» aggiornati. DESIGN.md: layout, voce della sidebar, menu utente, ricerca rapida.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Browser (pm@, PFS): sidebar chiusa a icone e ripristinata dopo il ricaricamento, menu utente, Ctrl K
  (progetto per nome, ricerca nel testo della Guida), percorso su Dashboard, progetto e Guida › Cerca,
  intestazione sticky del progetto, vista mobile 375px (pannello che si chiude cambiando pagina),
  trascinamento del bordo e clic per chiudere/riaprire, elenco progetti chiuso e riaperto, nome lungo
  troncato con il codice visibile.
- Typecheck, lint, unit test e build: ok.
- Non provati: percorso nelle pagine di Amministrazione (serve un admin) e sulla pagina di un documento
  (in locale non ci sono documenti).

## [0.54.2] 2026-11-30 — Aiuto della pagina che si apre dall'inizio

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI: il pannello del «?» si apriva scorso a metà quando la sezione della Guida aveva un link più in basso
  (il Dialog di Base UI dava il focus al primo link, nella Pagina del progetto a ~35 righe). Ora il focus
  iniziale va sull'area del testo, che parte dall'inizio e si scorre anche con le frecce.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Browser: «?» nella pagina del progetto PFS, pannello aperto dall'inizio (scrollTop 0, focus sul testo).
- Typecheck, lint, unit test (196) e build: ok.

## [0.54.1] 2026-11-30 — Percorso più leggibile

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Percorso, riga di un documento che manca: «Non serve in questo intervento» e «Ripristina nel percorso» passano dal
  link accanto a «Come si fa» a un menu ⋯ a destra della riga; un toast conferma e ha «Annulla».
- Stepper delle fasi: il nome va a capo invece di essere troncato, con il conteggio sotto (`DESIGN.md` aggiornato).
- Elenco progetti: il badge «Setup» si chiama «Area di lavoro», come il riquadro nel progetto.
- Impostazioni del progetto: sotto «Versione framework» una riga dice a cosa serve.
- Guida: «Come si usa questa app» (elenco progetti, documento saltato).

### Migrazioni e configurazione
- Nessuna. Artefatto del design system riallineato (schede PhaseStepper e NavItem, versione 8).

### Test eseguiti
- Typecheck, lint, test unitari, build.
- Browser in locale su PFS a 1366 e 1280 px: stepper leggibile; dal menu ⋯ di Kickoff Pack «Non serve in questo
  intervento» → «Saltato» e toast, «Annulla» lo riporta nel percorso, e così «Ripristina nel percorso».

## [0.54.0] 2026-11-30 — Navigazione: titoli delle schede, progetti nel menu, ricerca nella Guida

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Titolo della scheda del browser per pagina («Portale Fornitori · PFS · ASDP Workspace», «Gate · Guida · …»,
  titolo del documento con il codice del progetto): prima era sempre «ASDP Workspace».
- Menu a sinistra: sotto «Progetti» i progetti aperti di cui l'utente fa parte (al massimo 6, poi «e altri N»),
  con un clic al loro Percorso (`src/components/app-sidebar.tsx`, voce descritta in `DESIGN.md`).
- Guida: casella «Cerca nella Guida» in cima all'indice e pagina dei risultati `/guida/cerca?q=…`, che trova pagine
  (titolo e sottotitolo) e sezioni (titolo e testo) con tutte le parole cercate (`searchGuida` in `src/lib/guida.ts`).
- Approvazioni: il titolo del documento è un link, come in Dashboard.
- Guida: «Come si usa questa app» e «Gate».

### Migrazioni e configurazione
- Nessuna. La voce annidata della barra laterale è riportata nell'artefatto del design system con la 0.54.1.

### Test eseguiti
- Typecheck, lint, test unitari (`searchGuida`), build.
- Browser in locale: titolo della scheda su progetto, Guida e ricerca; voce «Portale Fornitori» nel menu, attiva
  dentro il progetto; `/guida/cerca?q=gate+G2`.

## [0.53.1] 2026-11-30 — Guida riallineata all'app

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Guida, «Come si usa questa app» (il testo che il «?» mostra nelle pagine): elenco progetti con ricerca, filtri,
  ordinamento e colonna Attenzione; Area di lavoro che resta come «Area di lavoro pronta»; selettore
  dell'intervento nella riga del Percorso; «Reindicizza da GitLab» nel menu ⋯; team e repository tra colonna
  destra e Impostazioni; pagina del documento riscritta (pannello Domande / Risolte, barra delle azioni con
  «Chiedi a Claude» ed Esporta, doppio clic e Ctrl+S, modifiche richieste, confronto e ripristino in Cronologia).
- Guida, «Gate» e «Lanciare una skill»: posizione dei pulsanti di approvazione, «Valuta» in Approvazioni,
  «Reindicizza da GitLab».

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, test unitari (i titoli di `GUIDA_AIUTO` non cambiano), build; «?» aperto su Progetti e sul
  progetto nel browser in locale.

## [0.53.0] 2026-11-30 — Prossimo passo che si può fare, «Tocca a te» completo, ruoli mancanti

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Percorso: se al passo della fase attuale manca un prerequisito, il **Prossimo passo** è il primo documento che si
  può fare davvero, con «Serve prima di …» (prima proponeva il passo bloccato con il prompt da copiare). Regola in
  `nextStep` (`src/lib/project-steps.ts`), usata anche da Dashboard e MCP.
- Dashboard, «Tocca a te»: oltre al prossimo passo, i passi rimasti indietro («Arretrato») e quelli da anticipare
  («Puoi anticipare») che un ruolo dell'utente può fare subito, e i suoi documenti con domande D[N] aperte, da
  correggere o con risposta da applicare.
- Ruoli mancanti: nel riquadro Team del Percorso e nella colonna Attenzione dell'elenco progetti, oltre a PM e TL,
  i ruoli che servono a un documento ancora da fare e che nessuno ha (es. «Manca AF: serve per Requisiti Consolidati,
  Analisi Funzionale»). `uncoveredRoles` in `src/lib/turn.ts`.
- MCP: `get_project` → `next_step` segue la stessa regola e ha il campo nuovo `leads_to` (tipo del passo della fase
  attuale a cui porta); riga nelle istruzioni del server.
- Guida: «Come si usa questa app» (Dashboard, Pagina del progetto, Prossimo passo).

### Migrazioni e configurazione
- Nessuna. Dopo l'aggiornamento ricollegare il connettore MCP (`serverInfo` 0.53.0).

### Test eseguiti
- Typecheck, lint, test unitari (casi nuovi in `project-steps.test.ts` e `turn.test.ts`), build.
- Browser in locale su PFS (Fase 2, nessun documento): come PM il riquadro propone «Crea Requisiti Consolidati ·
  Serve prima di Architettura», «Manca AF» nel Team e nell'elenco progetti.

## [0.52.0] 2026-11-30 — Aiuto nelle pagine, benvenuto e Preferenze

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- «?» accanto al titolo di Dashboard, Notifiche, Progetti, Nuovo progetto, pagina del progetto, pagina del documento
  e Approvazioni: apre a lato la sezione della Guida che spiega la pagina, con «Apri nella Guida»
  (`src/components/page-help.tsx`). Il testo è quello di `src/content/guida/`: la mappa pagina → sezione è
  `GUIDA_AIUTO` in `src/lib/guida.ts`, un test fallisce se una sezione viene rinominata solo nella Guida.
- Dashboard: scheda di benvenuto con i primi tre passi (metodo, collegare Claude, aprire il progetto), finché
  l'utente non preme «Ho capito».
- Nuova pagina personale **Preferenze** (link in fondo al menu, accanto a «Esci»): interruttore «Mostra aiuti e
  suggerimenti» che toglie i «?» e la scheda di benvenuto, e «Rivedi il benvenuto». Vale per l'utente su ogni
  dispositivo.
- Guida «Come si usa questa app»: sezione «Aiuto nelle pagine e Preferenze».
- `AGENTS.md`: regola «The Guida is part of every change» (la Guida si aggiorna nello stesso cambiamento che tocca
  app o framework) e righe della Guida e di Preferenze nel Layout.

### Migrazioni e configurazione
- `20261130162031_user_preferences.sql`: tabella `user_preferences` (una riga per utente, RLS solo la propria).
  Applicata in locale con `migration up`; **non** applicata al cloud di test.

### Test eseguiti
- Typecheck, lint, test unitari (nuovo `guida.test.ts`), build e pgTAP `user_preferences.test.sql`: ok.
- Browser in locale: vedi `docs/STATO.md`.

## [0.51.0] 2026-11-30 — Collegare repo: indirizzo incollato e messaggi chiari

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Campi «repo GitLab» (wizard, Impostazioni, collegamento repo di codice): si può incollare l'indirizzo copiato da
  GitLab (pagina della repo, clone https o SSH) e resta il percorso (`repoPath` in `src/lib/repo-path.ts`, applicato
  anche sul server e quindi a `create_project`). Sotto il campo una riga spiega che si collegano anche le repo che
  l'app non vede.
- Repo di codice che l'app non vede: non più un avviso rosso ma una nota grigia che dice che è normale e che il
  collegamento vale. L'avviso rosso resta per il caso certo: repo visibile ma branch inesistente, con il nome del
  branch predefinito (`checkRepository` in `src/lib/documents/`).
- Elenco delle repo del progetto: scritta fissa «non verificabile dall'app» su quelle che l'app non ha mai visto
  (`gitlab_project_id` nullo). Una repo visibile collegata prima di questa versione la perde con «Reindicizza».
- Wizard e `create_project`: una repo di codice esistente che l'app vede viene collegata sul suo branch predefinito
  (prima sempre `main`) e con il suo numero GitLab; le altre restano su `main`.
- MCP `create_project`: nuovo campo `notes` nel risultato (informazioni, non errori), separato da `warnings`;
  descrizione aggiornata. MINOR perché il risultato dello strumento ha un campo nuovo.
- Guida «Come usare l'app»: paragrafo sul collegamento delle repository.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, test unitari (nuovi casi di `repoPath`) e build: ok.
- Browser in locale su PSW, Impostazioni › Repository: vedi `docs/STATO.md`.

## [0.50.2] 2026-11-30 — File Teams anche sul cloud

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Microsoft: l'URI di ritorno di «Collega account» (`src/lib/microsoft.ts`) non è più fisso su `localhost:4100`:
  su Vercel usa l'URL di produzione del progetto (`VERCEL_PROJECT_PRODUCTION_URL`). In locale non cambia nulla.

### Migrazioni e configurazione
- Entra, app `ASDP`: redirect URI `https://asdp-workspace.vercel.app/api/microsoft/callback`.
- Vercel: `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID`, `MICROSOFT_TOKEN_KEY` (chiave
  nuova, diversa dalla locale).

### Test eseguiti
- Typecheck, lint, test unitari e build. Da provare sul cloud: «Collega account» e scheda File.

## [0.50.1] 2026-11-30 — Strumenti MCP nelle sezioni giuste

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- MCP: tutti i 27 strumenti hanno le annotazioni `readOnlyHint`/`destructiveHint`, così Claude li mostra nella
  sezione giusta del connettore invece che in «Altri strumenti»: 11 di sola lettura, 14 di scrittura, 2 di
  eliminazione (`delete_document`, `delete_project_file`, con `destructiveHint`). Gli `edit_*`, `move_project_file`
  e `create_project_upload_link` non sono più segnati come distruttivi.
- MCP: `src/lib/mcp/server.ts` (1200 righe) diviso per area: `tools/projects.ts`, `tools/documents.ts`,
  `tools/support-files.ts`, `tools/teams-files.ts`, più `shared.ts`, `instructions.ts`, `errors.ts`. Nomi,
  descrizioni, parametri e istruzioni invariati; cambia solo l'ordine dell'elenco degli strumenti.
- PATCH e non MINOR: nessuno strumento nuovo, rimosso o con parametri diversi, solo metadati.

### Migrazioni e configurazione
- Nessuna. Nei client va riconnesso il connettore per rileggere l'elenco degli strumenti.

### Test eseguiti
- Elenco strumenti (nome, titolo, descrizione, schema JSON dei parametri) e istruzioni del server confrontati
  prima e dopo il refactor, strumenti Teams compresi: identici, cambiano solo le annotazioni.
- Typecheck, lint, 172 test unitari, build.

## [0.50.0] 2026-11-30 — Creare un progetto da Claude

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Permessi: oltre all'admin crea progetti chi ha il permesso «Può creare progetti», che l'admin attiva nella
  pagina dell'utente (Amministrazione › Utenti). Chi crea senza essere admin entra nel team come PM, vede tutti
  gli utenti per scegliere PM e TL, ha i suggerimenti delle repo GitLab e collega o crea la repo documenti
  finché il progetto non ne ha una (anche dopo, con «Crea su GitLab»); cambiarla resta dell'admin. Il
  controllo del codice libero nel wizard vale anche per i progetti che non vede.
- MCP: nuovo tool `create_project` (stessi permessi del wizard): progetto con I01, repo documenti nuova o
  esistente, repo di codice esistenti o nuove nel gruppo, PM e TL per email. Pensato anche per migrare
  nell'app un progetto che esiste già; poi il materiale esterno va nei file di supporto con `upload_support_files`.
  Canale Teams e fase dell'intervento restano nell'app. Istruzioni del server aggiornate.
- Wizard: la creazione è ora una funzione condivisa con l'MCP (`createProjectWithSetup` in `src/lib/workspace.ts`).
- Correzione: con «Collega una repo esistente» i documenti vengono indicizzati subito; prima l'indice restava
  vuoto fino a «Reindicizza» o al primo push.

### Migrazioni e configurazione
- `20261130104407_project_creators.sql`: `profiles.can_create_projects`, funzioni `can_create_projects()` e
  `project_code_taken()`, policy `projects_insert` (al posto di `projects_admin_insert`) e
  `profiles_select_creator`, trigger `projects_add_creator`, `check_project_repository` aggiornata.

### Test eseguiti
- Typecheck, lint, 172 test unitari, build.
- pgTAP: nuovo `project_creators.test.sql` (11 test) e tutti gli altri, 204 test ok. `admin.test.sql` ora
  confronta i profili visti dal PM con il totale reale invece che con i 5 del seed (falliva con utenti in più).
- MCP sul server locale: errori (codice doppio, senza permesso, email sconosciuta, new_repositories con
  collega); con il permesso il PM del seed crea un progetto, ne diventa PM con il TL scelto e lo vede in
  `list_projects` (progetto di prova poi eliminato).
- MCP dal connettore di Claude Desktop: PSW ricreato collegando `asdp-sandbox/psw/adsp` e le repo be/fe;
  12 documenti indicizzati subito, team e repo corretti in `get_project`.
- Browser: interruttore «Può creare progetti» salvato dalla pagina utente; il PM con il permesso vede
  «Nuovo progetto» e il wizard. `project_code_taken` riconosce un codice di un progetto che il PM non vede.

## [0.49.1] 2026-11-30 — Token MCP di sessioni non più valide

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Server MCP: oltre a firma e scadenza del JWT, `verifyToken` controlla con Supabase Auth che utente e sessione
  esistano ancora. Il token di un utente eliminato, di una sessione revocata o di un DB locale resettato riceve
  401 e il client MCP rifà l'accesso; prima riceveva 200 con risultati vuoti.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Chiamata `tools/list` con il token di `pm@asdp.test`: 200; dopo aver eliminato la sua sessione in
  `auth.sessions`: 401.

## [0.49.0] 2026-11-30 — Documenti saltati in un intervento

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Percorso: «Non serve in questo intervento» sulla riga di un tipo di documento non ancora creato (admin o PM,
  intervento aperto). Il tipo diventa «Saltato» e vale come facoltativo: niente prossimo passo né arretrato, non
  conta tra gli attesi della fase e non blocca i passi che lo richiedono (es. Task + Scaffold senza Contesto
  Tecnico). «Ripristina» lo annulla; se lo si crea conta come gli altri. P1.3, T1.4, T4.1 e T4.2 non si saltano.
- Lista Progetti: l'avanzamento della fase tiene conto dei tipi saltati.
- MCP `get_project`: campo `skipped` (by, at) nei tipi di documento; un tipo saltato ha `optional = true`.
- Guida «Come usare l'app»: paragrafo sui documenti saltati.

### Migrazioni e configurazione
- Migrazione `intervention_skipped_types`: colonna `document_types.skippable` e tabella dei tipi saltati per
  intervento (vede il team; aggiungono e tolgono admin e PM su un intervento aperto).

### Test eseguiti
- `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test` (172), `pnpm build`: ok.
- pgTAP: tutti i 28 file su DB appena resettato, con il nuovo `intervention_skipped_types.test.sql` (7): ok.
- Browser: non ancora provato.

## [0.48.0] 2026-11-30 — AI integrata: proposta di risposta alle D[N]

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Pagina del documento, dialog di risposta a una D[N]: «Proponi con AI» con indicazioni facoltative. L'AI legge
  il documento, sceglie una delle opzioni (o «Altro» con un testo) e spiega perché; l'opzione è solo
  preselezionata, si salva con «Salva la risposta» come prima.
- Amministrazione → Impostazioni (nuova): interruttore «Funzioni AI», solo per l'admin.
- Vercel AI SDK (`ai`, `@ai-sdk/google`): provider Gemini per le prove, cambiabile in una riga.
- Nessuna modifica al server MCP.

### Migrazioni e configurazione
- Migrazione `app_settings` (una riga, `ai_enabled` spento; legge chiunque, cambia l'admin).
- `GOOGLE_GENERATIVE_AI_API_KEY` (chiave da Google AI Studio): senza, le funzioni AI restano spente. Solo in
  locale e su dati di prova finché non c'è la DPIA.

### Test eseguiti
- `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test` (172, con `answer-suggestion.test.ts`), `pnpm build`: ok.
- pgTAP `app_settings.test.sql` (4): lettura per tutti, modifica solo admin, nessuna seconda riga: ok.
- Browser: interruttore in Amministrazione → Impostazioni salvato nel DB; «Proponi con AI» su PSW `T4.2-F05`,
  preselezione con motivo e salvataggio della risposta, provato da Lorenzo: ok.

## [0.47.0] 2026-11-30 — Riunioni da Fathom

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- File di supporto: «Importa da Fathom». L'utente collega la sua chiave API di Fathom (provata con una
  chiamata, poi salvata cifrata), sceglie tra le riunioni degli ultimi 30 giorni e le trascrizioni diventano
  file Markdown in `supporto/riunioni/` con un solo commit a suo nome; una riunione già importata è segnata
  come tale.
- Prompt di T0.1 e P1.3: una riga nomina la cartella delle riunioni quando contiene file.
- Guida nell'app: come importare le riunioni e usarle con le skill.
- Nessuna modifica al server MCP: Claude legge le trascrizioni con `read_document`.

### Migrazioni e configurazione
- Migrazione `20261130011406_fathom_accounts.sql` (chiave per utente, RLS sulla propria riga).
- Variabile `FATHOM_TOKEN_KEY` (in `.env.example`): senza, la funzione resta nascosta. Sul cloud una chiave
  diversa per ogni ambiente, solo dopo l'analisi GDPR.

### Test eseguiti
- Sul ramo: test unitari (`fathom`, `meeting-file`, `prompts`, `token-crypto`), typecheck, lint e build.
- Prove a mano di Lorenzo il 2026-11-30 con una chiave vera, pgTAP `fathom_accounts.test.sql` compreso.

## [0.46.2] 2026-11-30 — Cronologia: tornare al testo attuale

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Uscire da una versione**: chiudere la Cronologia (la «X» del pannello o il pulsante «Cronologia») riporta al testo
  attuale; prima nascondeva solo l'elenco. Anche Esc, se non c'è una finestra, un menu o una tendina aperti.
- **Riga in cima alla versione**: «← Testo attuale» con la freccia a sinistra e «Stai guardando la versione del … di …».
  Sostituisce il pulsante «Torna al testo attuale» in fondo alla fila.
- **Elenco della Cronologia**: prima voce «Testo attuale», evidenziata quando non c'è una versione aperta. L'ultimo
  salvataggio resta una versione come le altre (senza «· attuale»), così si vedono ancora le sue modifiche.
- **Intestazione**: su una versione, stato, owner, scadenza e approvazione (che sono quelli attuali) sono attenuati.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, unit test e build.
- Browser, PSW, `T4.2-F05`: riga in cima e intestazione attenuata; Esc, «X» e pulsante «Cronologia» riportano al testo
  attuale; «Testo attuale» evidenziato nell'elenco. Non provato: Esc con la tendina «Rispetto a» o la finestra
  «Ripristina» aperte.

## [0.46.1] 2026-11-30 — Lettura: niente «<br />» scritto nel testo

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Documento in lettura**: la riga vuota lasciata nell'editor (salvata nel Markdown come `<br />`) si leggeva come
  testo «<br />». Ora è uno spazio vuoto; un `<br>` dentro un testo o una cella di tabella è un a capo
  (`remarkLineBreaks` in `src/components/markdown.tsx`). Il file salvato non cambia.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, unit test e build.
- Browser, PSW, `T4.2-F05`: tra «Note TL» e «Test» c'è un paragrafo vuoto, nessun «<br» nel testo.

## [0.46.0] 2026-11-30 — Ripristina il testo di una versione

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Cronologia**: nella barra di una versione precedente «Ripristina questo testo», con conferma. Il testo di allora
  diventa una versione nuova a nome di chi ripristina; le versioni successive restano. Il frontespizio resta quello
  attuale (stato, scadenza, dettagli); un documento Approvato torna In corso come per ogni modifica al testo. Solo con
  il permesso di modifica.
- Codice: `restoreVersion` in `src/lib/documents/` (passa da `saveDocument`: stessi permessi e conflitti),
  `restoreVersionAction`, `restore-version.tsx`.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, unit test e build.
- Browser, PSW, file di supporto `supporto/test.md`: ripristinata una versione precedente, il testo torna quello di
  allora con una versione nuova in cima. Non provato: un documento con frontespizio e uno Approvato.

## [0.45.0] 2026-11-30 — «Chiedi a Claude» nel documento

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Pagina del documento**: menu «Chiedi a Claude» nell'intestazione, per i documenti con una skill. Ogni voce copia
  la richiesta pronta da incollare in Claude; compaiono solo quelle che hanno senso per stato e permessi:
  «Applica le modifiche richieste», «Applica le risposte alle domande» (D[N] con risposta da applicare), «Porta a
  Completo» (documento Da fare o In corso) e, per chi approva un documento Completo, «Prepara la revisione» (esito voce
  per voce della checklist del gate, senza modificare il documento: nuovo `reviewPrompt` in `src/lib/prompts.ts`).

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, unit test e build.
- Browser, PSW, `T4.2-F05` In corso con modifiche richieste e una D[N] da applicare: il menu mostra le tre voci attese.
  Non vista dal vivo: «Prepara la revisione» su un documento Completo.

## [0.44.1] 2026-11-30 — Editor: Ctrl+S, nota accanto a Salva, finestra del link

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Salvataggio**: in modifica Ctrl+S (Cmd+S) salva. «Nota sulla modifica» è nell'intestazione, accanto ad Annulla e
  Salva (prima era in fondo al documento).
- **Link**: una finestra al posto della richiesta del browser. Su un link esistente mostra l'indirizzo, lo aggiorna o
  lo toglie; senza testo selezionato inserisce l'indirizzo come testo del link. Il pulsante «Link» è anche nella barra
  fissa.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, unit test e build.
- Browser, PSW, `T4.2-F05`, senza salvare: nota nell'intestazione; link inserito su una parola selezionata dalla
  finestra. Non provati: Ctrl+S con un salvataggio vero, aggiornare e togliere un link esistente.

## [0.44.0] 2026-11-30 — Editor: righe e colonne delle tabelle

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Editor del documento**: con il cursore in una tabella la barra mostra «Riga sopra», «Riga sotto», «Colonna a
  sinistra», «Colonna a destra», «Elimina riga», «Elimina colonna». Sono spenti i comandi che romperebbero la tabella
  Markdown (riga sopra i titoli, eliminare la riga dei titoli o l'unica riga sotto).
- **Barra dell'editor**: aggiunto «Tabella» (prima solo dal menu «/»).

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, unit test e build.
- Browser, PSW, `T4.2-F05`, senza salvare: riga sotto (6 → 7 righe), colonna a destra (2 → 3), elimina riga (7 → 6),
  elimina colonna (3 → 2). Non provato: il salvataggio di una tabella cambiata e il suo aspetto nella Cronologia.

## [0.43.0] 2026-11-30 — Confronto con l'ultima revisione

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Cronologia**: le versioni che sono un passo dell'approvazione hanno un'etichetta (Completo, Approvato, Modifiche
  richieste, Revocato).
- **«Rispetto a»** nella barra della versione aperta: si sceglie con quale versione più vecchia confrontarla (di base la
  precedente). Il confronto scelto sta nell'indirizzo (`?v=…&da=…`).
- **«Cosa è cambiato dall'ultima revisione»** nell'intestazione, per chi approva un documento Completo già approvato o
  rimandato indietro in passato: apre il confronto tra il testo attuale e la versione di quella decisione. Nel riquadro
  delle modifiche richieste lo stesso link è «Cosa è cambiato da allora», quando ci sono salvataggi successivi.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, unit test e build.
- Browser, PSW, `T4.2-F05`: etichette in Cronologia; versione attuale confrontata con la prima (`da`) con tutte le
  modifiche sommate; selettore «Rispetto a». Non visto dal vivo: il link nell'intestazione su un documento Completo.

## [0.42.0] 2026-11-30 — Cronologia: modifiche leggibili

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Cronologia, vista «Modifiche»** dei documenti Markdown: al posto del diff di Git si legge il testo formattato,
  blocco per blocco. I blocchi aggiunti hanno il fondo verde, quelli tolti il fondo rosso e il testo barrato; i tratti
  invariati sono richiusi in «N blocchi invariati» (si aprono con un clic) e sopra ogni modifica c'è la sezione in cui
  cade.
- **Dettagli cambiati**: sopra il testo, i campi del frontespizio cambiati nella versione («Stato: In corso → Completo»).
  Una versione che cambia solo i dettagli lo dice.
- I file non Markdown (es. il CSV del backlog) tengono il diff di GitLab.
- Codice: `diffBlocks` in `src/lib/markdown-splice.ts`; `readVersion` legge anche la versione di confronto.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, unit test (2 nuovi su `diffBlocks`) e build.
- Browser, PSW, `T4.2-F05`: versione «Risponde a D4» (blocco delle opzioni tolto e aggiunto, 81 blocchi invariati
  richiusi) e «Segna come completo» (solo Stato e Completato il).

## [0.41.0] 2026-11-30 — Modifiche richieste in vista nel documento

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Pagina del documento**: se chi approva ha chiesto modifiche e il documento è ancora In corso, sopra il testo c'è un
  riquadro con chi le ha chieste, quando e il motivo (prima si leggeva solo in dashboard, Percorso e Cronologia).
- **Prompt per Claude**: nel riquadro «Copia prompt per Claude» (`changesPrompt` in `src/lib/prompts.ts`), che rilancia
  la skill del documento partendo dal motivo. Solo per chi può modificare il documento.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, unit test e build.
- Browser, PSW, `T4.2-F05`: Segna come completo → Richiedi modifiche con un motivo → il riquadro compare con autore,
  data, motivo e pulsante del prompt.

## [0.40.1] 2026-11-30 — Dettaglio progetto più leggibile

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Intestazione del progetto**: tre righe (ritorno a «Progetti», titolo con codice, stato e cliente, schede). Solo dati
  del progetto: l'intervento esce dall'intestazione. «Reindicizza da GitLab» passa nel menu «⋯» in alto a destra
  (admin e PM), con l'esito in un toast.
- **Percorso, riga dell'intervento**: una riga sola con l'intervento (menu a tendina se sono più di uno), natura, fase,
  date, «Nuovo intervento» e «⋯ Intervento».
- **Percorso, stepper delle fasi**: le cinque fasi in una riga fissa sotto l'intestazione, con stato e conteggio; un
  clic apre la fase e la porta in vista.
- **Percorso, righe**: i link alla Guida («Come si fa», «Cosa si fa», «Perché») sono in grigio sottolineato, il viola
  resta al Prossimo passo; tolto il nome della skill dalle righe «Da creare»; l'avviso dei documenti rimasti indietro
  è un riquadro con il pulsante «Mostra».
- **Percorso, colonna destra**: ordine Area di lavoro, Collegamenti, Team, Attività; i salvataggi di fila dello stesso
  documento stanno in una voce sola (massimo 5 voci). Sugli schermi stretti la colonna sta sopra la mappa, senza
  l'attività.
- **Scheda File**: una riga di controlli (Teams | File di supporto a sinistra, File | Attività a destra); le pillole
  delle cartelle collegate compaiono solo se sono più di una.
- **Caricamenti**: segnaposto (Skeleton) al posto del testo «Caricamento…» in intestazione e schede.
- **Design system**: `DESIGN.md` descrive il link di aiuto, lo stepper delle fasi e lo Skeleton.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test` (147 test), `pnpm build`: tutti passati.
- Browser in locale come admin: PFS (un intervento) e PSW (tre interventi) a 900 e 1600 px; cambio intervento dal
  menu, salto di fase dallo stepper, scheda File (Teams e File di supporto).
- Non provati: «Reindicizza da GitLab» dal menu e la vista di un utente senza permessi di gestione.

## [0.40.0] 2026-11-30 — Altre repo di codice nel wizard Nuovo progetto

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **UI**: al passo Repository del wizard, sotto Frontend e Backend, «Aggiungi repo» aggiunge altre repo di codice:
  per ognuna ruolo (Altro, Backend, Frontend), Nuova vuota (nome nel gruppo, solo con Crea su GitLab) o Esistente
  (percorso GitLab), X per toglierla. Nel riepilogo una riga per repo. Nomi già presi nel gruppo (adsp, fe/be nuove,
  doppioni) bloccati prima di andare avanti.
- **Server**: `createProject` riceve le repo in più (`extra_repos`) e rifiuta i nomi già presi anche lato server;
  `provisionGitLab` crea una lista di repo `{ nome, ruolo }` invece delle sole fe/be.
- **Guida**: «Come usare l'app» descrive «Aggiungi repo».

### Migrazioni e configurazione
- Nessuna (il ruolo `altro` esisteva già)

### Test eseguiti
- typecheck, lint, unit test (147), build: ok.
- Browser: nomi doppi bloccati, cambio di ruolo, passaggio a «Collega» che porta le nuove a Esistente, «Avanti» fermo
  con percorso vuoto, riepilogo. Creazione reale del progetto di prova PREX su `asdp-sandbox`: `prex/fe` (fe) e
  `prex/mobile` (altro) create su GitLab e registrate nel progetto.

## [0.39.2] 2026-11-30 — Feature richiudibili nel Percorso

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **UI**: nella Fase 4 del Percorso ogni Feature è una riga che si apre, come le fasi: codice, un pallino di stato per
  documento di Analisi Tecnica, Piano di lavoro e Task + Scaffold (vuoto se manca) e il conteggio dei passi pronti.
  All'inizio è aperta solo la Feature del Prossimo passo (o l'unica Feature); dentro, le righe sono quelle di prima.
- **Guida**: «Come usare l'app» descrive la riga della Feature.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm test` (147 test) e `pnpm build`: ok.
- Browser su PSW (I01, una Feature F05): riga aperta all'inizio con riepilogo 0/3, chiusura e riapertura, righe
  interne invariate. Nessun errore in console.
- Non provato dal vivo: più Feature insieme (aperta solo quella del Prossimo passo), Feature completa con la spunta,
  più Task + Scaffold nella stessa Feature, vista stretta.

## [0.39.1] 2026-11-29 — Riga dell'intervento nel Percorso

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **UI**: in cima al Percorso la card dell'intervento diventa una riga sottile con natura e date (codice, nome e fase
  restano nell'intestazione, senza doppioni). Modifica, Chiudi/Riapri, Torna alla fase precedente (admin) ed Elimina
  (in rosso, separata) passano nel menu **⋯ Intervento**, con le stesse finestre di conferma.
- **UI**: «Passa alla Fase N+1» si sposta nella card del Prossimo passo, quando la fase corrente è completa.
- **Guida**: «Come usare l'app» e «Percorso» dicono dove stanno le azioni dell'intervento.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm test` (147 test) e `pnpm build`: ok.
- Browser su PSW da admin: I02 aperto con riga sottile e menu a 4 voci, ognuna apre la sua finestra e Annulla/Esc la
  chiude senza effetti; I03 chiuso con badge e solo Riapri/Elimina; I01 senza Elimina. Nessun errore in console.
- Non provato dal vivo: «Passa alla Fase N+1» nel Prossimo passo (nessun intervento di PSW ha la fase corrente
  completa) e la vista di un utente senza permessi di gestione.

## [0.39.0] 2026-11-29 — Progetto di dettaglio (T2.7)

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Catalogo**: nuovo tipo T2.7 «Progetto di dettaglio» (Fase 2, `asdp/design`, skill
  `asdp:t2-7-detailed-design` del plugin `asdp` 0.22.0), d'intervento, richiede la T2.2, dopo il Contesto Tecnico.
  Facoltativo in entrambe le nature: se ne crea uno per riga della «Mappa degli approfondimenti» della T2.2, e se la
  mappa non ha righe non serve. Stessa RACI dell'Architettura (scrive e approva il TL). Gate «Progetto di dettaglio
  approvato» con checklist.
- **MCP**: istruzioni del server e descrizioni di `get_project` e `create_document` con la T2.7.
- **Guida**: pagina «T2.7 · Progetto di dettaglio»; percorso, ruoli, gate, Fase 2 e lanci delle skill aggiornati.
- Volutamente non fatto, finché l'uso reale non lo chiede: un passo per riga della mappa nel Percorso e la T2.7 come
  prerequisito della T4.2 delle Feature citate (oggi lo controlla la skill `t4-2`).

### Migrazioni e configurazione
- `20261129212913_design_type.sql`: tipo T2.7 e permessi; `sort_order` di T3.1 e successivi +1.

### Test eseguiti
- `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test` (caso T2.7 in `document-type.test.ts`), `pnpm build`.
- `pnpm exec supabase migration up` in locale e `pnpm exec supabase test db`: nuovo `design_type.test.sql` e
  `document_types_optional.test.sql` aggiornato ok; falliscono solo i conteggi dovuti ai dati locali oltre il seed
  (PSW, PFS), nessuno su catalogo o T2.7.

## [0.38.0] 2026-11-29 — Domanda e risposta dei punti risolti

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Documenti**: le skill `asdp` 0.21.0 lasciano in fondo ai documenti il registro `## Domande risolte` (ID, domanda,
  risposta, dove è applicata, versione). L'app lo legge (`resolvedOf` in `src/lib/questions.ts`):
  - l'etichetta «Risolta · D1» nel testo ha come tooltip la domanda e la risposta;
  - nel pannello Risolte c'è una riga per D (domanda → risposta) che porta al primo punto; la freccia apre i punti
    che ha cambiato. Senza registro (documenti di prima) la riga dice solo l'ID.
- **Pannello di destra**: Domande, Risolte e In questa pagina si aprono e chiudono dal titolo, che dice anche quante
  voci ci sono. Lo stato resta in questo browser per tutti i documenti (`asdp:pannello-gruppi`); di default Risolte è
  chiuso. Il conteggio «N risolte» in testata conta le domande, non più i punti cambiati.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- `pnpm test` (nuovo test di `resolvedOf`), `tsc --noEmit`, `pnpm lint`, `pnpm build`: ok.
- Browser su PSW (T2.2 con D1 aggiunta a mano al registro): tooltip delle 3 etichette; Risolte chiuso al primo
  caricamento, una riga per D1 con i 3 punti dalla freccia; stato dei gruppi salvato; indice che si richiude e riapre.

## [0.37.2] 2026-11-29 — Codici degli interventi eliminati non riusati

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Interventi**: il codice di un intervento eliminato non torna disponibile. Prima, eliminato l'ultimo (es. I04),
  «Nuovo intervento» ricreava I04: trovava su Teams le copie rimaste in `ASDP/I04/` e su GitLab lo storico di
  `interventi/I04/` si mescolava con quello nuovo. Ora il nuovo prende I05.
- **Database**: tabella `retired_intervention_codes` scritta solo da `delete_intervention`, leggibile dai membri del
  progetto; un trigger rifiuta un intervento con un codice ritirato (anche via API).
- **Documentazione**: `docs/STATO.md` riscritto dopo il merge della pila in `master` (tolte le sezioni dei branch
  `feat/*`, una sola lista «Da provare», controllo delle repo condivise prima del `db push` sul cloud); voci
  «[da numerare]» del CHANGELOG con la versione con cui sono uscite; `docs/ROADMAP.md` allineata.

### Migrazioni e configurazione
- `20261129193000_intervention_codes_retired.sql`: `pnpm exec supabase migration up`. Gli interventi eliminati prima
  di questa migrazione non sono registrati: se ne hai eliminato uno, il suo codice si può ancora riusare.

### Test eseguiti
- pgTAP `intervention_codes_retired.test.sql` 5/5 e `intervention_delete.test.sql` ok; `tsc`, lint e
  `pnpm test` (22 file, 145 test) ok.
- **Test**: in Vitest l'alias `"@/"` non scattava mai (Vite vuole una `/` dopo la chiave), quindi
  `project-steps.test.ts` e `documents/export/index.test.ts` non si caricavano; ora la chiave è `"@"`. Il pgTAP
  dei codici ritirati usa come «fuori dal progetto» un utente creato nel test, non l'04 del seed.

## [0.37.1] 2026-11-29 — «Nuovo intervento» nell'intestazione

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **+ Nuovo intervento** spostato dalla card dell'intervento selezionato all'intestazione del progetto, in fondo ai
  chip degli interventi (con un solo intervento dopo la riga del progetto): è un'azione del progetto, non
  dell'intervento che si sta guardando, e resta visibile in tutte le schede. Pulsante discreto (`ghost`); la card
  tiene solo Modifica, Chiudi, Elimina e il cambio di fase.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `tsc`, lint OK. Browser in locale: su PSW il pulsante sta in linea dopo i chip, su Portale Fornitori (solo I01)
  sotto la riga del progetto; la finestra «Nuovo intervento» si apre dall'intestazione; nella card non c'è più.

## [0.37.0] 2026-11-29 — Eliminare un intervento

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Elimina intervento** nella card dell'intervento (admin e PM del progetto, mai I01, aperto o chiuso): conferma
  scrivendo il codice; un commit a nome dell'utente cancella `<docs_root>interventi/<codice>/` su GitLab (resta nello
  storico), poi la funzione `delete_intervention` toglie in una transazione l'intervento, le righe d'indice, attività,
  notifiche e conferme «Nessuna modifica», pubblicazioni e letture dei suoi documenti. Le copie su Teams restano.
  Service layer `deleteIntervention` in `src/lib/documents/`, permesso controllato prima di toccare GitLab.
- Guida («Come usare l'app»): differenza tra Chiudi ed Elimina.

### Migrazioni e configurazione
- `20261129185324_intervention_delete.sql` (funzione `delete_intervention`, nessuna policy di delete sugli interventi).

### Test eseguiti
- pgTAP `intervention_delete.test.sql` (9 casi: TL e chi è fuori rifiutati, I01 rifiutato, PM elimina I02 con indice,
  attività, conferme e letture; I01 intatto) e `security_definer_execute` OK; migrazione applicata in locale.
- `tsc`, lint, build OK; Vitest 136/136 (i 2 file `project-steps` ed `export` non si caricano, come prima).
- Browser in locale su PSW come admin: creato I04 con un P1.3 via MCP; «Elimina intervento» assente su I01; con
  «I03» il pulsante resta disabilitato, con «I04» elimina e torna a I02; su GitLab commit «Elimina intervento I04 ·
  Prova eliminazione (1 file)» a nome dell'utente e cartella `asdp/interventi/I04/` assente; DB senza righe di I04;
  `list_documents` con I04 risponde «Intervento I04 non trovato». Non provato nel browser come TL o PM.

## [0.36.1] 2026-11-29 — Intervento corrente sempre visibile e ricordato

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Intestazione del progetto**: con più interventi, selettore I01 · I02… con fase, sempre visibile scorrendo;
  quello evidenziato è l'intervento che si sta guardando, ogni chip porta al suo Percorso (anche da File e
  Impostazioni). La riga di chip nella card dell'intervento è tolta (resta il dettaglio, con «Nuovo intervento»).
- **Ultimo intervento ricordato** per progetto (cookie `asdp-intervento-<id>`, scritto dal Percorso e dalla pagina
  di un documento): tornando dalla lista Progetti o dalla barra laterale si riapre quello, non più sempre l'aperto
  più recente. Un `?intervento=` nel link vince; un codice che non c'è più torna al default. Regola unica
  `pickIntervention` in `src/lib/interventions.ts` per intestazione e Percorso; l'URL del Percorso prende sempre
  `?intervento=`.
- **Prossimo passo**: con più interventi mostra il codice (es. «Prossimo passo · I02 · Fase 4 · …»).
- Guida («Come usare l'app») allineata.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `tsc`, lint, build OK; Vitest 136/136 (nuovi casi `pickIntervention`); i 2 file `project-steps` ed `export` non
  si caricano (alias `@/lib/documents`), come già prima di questa modifica.
- Browser in locale su PSW (I01, I02, I03): chip attivo visibile in fondo alla mappa; I02 → Dashboard → Progetti →
  PSW riapre I02; documento di I01 → Dashboard → Progetti → PSW riapre I01; cookie `I99` → default; scheda File e
  chip I01 → Percorso di I01; Portale Fornitori (solo I01) senza selettore; console senza errori.

## [0.36.0] 2026-11-29 — File di supporto come la scheda Teams, MCP a lotti

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **File di supporto** (scheda File): trascinamento di file e intere cartelle dal computer (solo `.md` e `.txt`,
  che diventa `.md`; gli altri rifiutati con messaggio), **Carica**, **Nuova cartella** (provvisoria: diventa reale
  col primo file), **Sostituisci / Mantieni entrambi**, tasto destro e ⋯ su file e cartelle (Apri, Copia link, Apri
  in GitLab, Rinomina, Sposta, Elimina), selezione multipla con Sposta ed Elimina. Cartelle rinominate, spostate o
  eliminate con tutto il contenuto. Ogni operazione è un solo commit a nome dell'utente.
- **Ricerca** nei file di supporto (cartella aperta e sottocartelle): nome del file dall'indice e contenuto con la
  ricerca di GitLab (`searchBlobs` in `src/lib/gitlab.ts`, `searchSupportFiles` nel service layer); se GitLab non
  risponde cerca solo nei nomi. Stesso campo di ricerca di Teams (`FileSearch`, ora generico).
- **Scarica** e **Copia link** sulla riga (e Scarica nel tasto destro): il file `.md` così com'è, col suo nome
  (export Markdown di `/api/documents/export`).
- **Codice condiviso**: i pezzi del navigatore (caricamento e trascinamento, menu della riga, selezione, dialoghi)
  stanno in `src/components/file-browser.tsx` e li usano sia Teams (`file-manager.tsx`) sia i file di supporto
  (`support-actions.tsx`). Service layer: `uploadSupportFiles`, `moveSupportFiles`, `deleteSupportFiles` in
  `src/lib/documents/` (lotti in un commit con `commitActions` di `src/lib/gitlab.ts`); `moveDocument` e
  `deleteDocument` ci si appoggiano; commit, errori di GitLab e attività dei lotti in un solo punto
  (`supportBatch`). Calcoli puri in `src/lib/support-paths.ts`. Lato server le due tabelle usano gli stessi pezzi
  di `src/components/file-table.tsx` (percorso, link, ordinamento cartelle prima, colonne Cartella e Modificato,
  pulsanti Scarica e Copia link); `CopyLinkButton` spostato in `src/components/`.
- **Teams**: le cartelle trascinate ora si caricano con le sottocartelle (prima venivano saltate).
- **MCP**: nuovo tool `upload_support_files` (fino a 50 file e 4 MB in un commit, sottocartelle, `on_existing`
  fail/replace/keep); `move_document` e `delete_document` valgono anche per una cartella, `last_commit_id`
  facoltativo. Istruzioni: caricare una cartella del computer; copiare file da Teams nei file di supporto solo su
  richiesta esplicita, convertiti in Markdown (prima era vietato; vedi STATO, «Decisioni prese»).
- Guida («Come usare l'app» → File di supporto) aggiornata.

### Migrazioni e configurazione
- Nessuna (le policy `documents_*_editor` coprono già le scritture a lotti).

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm build`: ok. Vitest: nuovi test di `support-paths.ts` ok; 2 file
  (`project-steps.test.ts`, `documents/export/index.test.ts`) non partono in locale per l'alias `@/lib/documents`,
  uguale senza queste modifiche.
- pgTAP `support_files.test.sql`: i due casi nuovi (lotti di upsert ed eliminazioni) passano; il caso 2 fallisce in
  locale solo per i dati oltre il seed (noto).
- Browser su PSW (`admin@`): caricamento di `.md` + `.txt` + `.pdf` (PDF rifiutato), stesso nome → Mantieni
  entrambi, drop sulla tabella, Nuova cartella → file caricati dentro, tasto destro → Rinomina cartella, selezione
  multipla → Sposta ed Elimina (cartella compresa), file con frontespizio `stato: Approvato` caricato e poi
  sostituito, ⋯ → Elimina. Scheda Teams: si apre e il tasto destro è come prima.
- Indice: i file caricati non portano stato e dati di approvazione (il trigger `documents_approval` rifiuterebbe
  la riga a un membro che non approva, lasciando il file su GitLab ma fuori dalla lista); i file sostituiti non
  toccano `front_matter`. Provato solo come admin (escluso dal trigger): da riprovare con un membro semplice.
- Ricerca, Scarica e il riordino delle tabelle (anche quella di Teams) dopo il commit `23ffb72`: solo controlli
  statici (tsc, lint, Vitest con `childOf`, build), da provare nel browser.
- **Non provati**: trascinamento reale di una cartella con sottocartelle (il browser di prova non simula le
  cartelle), caricamento su Teams, tool MCP (serve ricollegare il connettore).

## [0.35.0] 2026-11-29 — Notifiche lette all'apertura del documento, letta/non letta su ognuna

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Notifiche**: aprire un documento, da qualunque punto, ne segna come lette le notifiche e il contatore
  della barra laterale scende subito (prima contava solo «Segna tutte come lette»).
- Ogni notifica ha **Segna come letta** / **Segna come non letta**. Regola unica: vince l'ultima azione tra
  evento, «Segna tutte», apertura del documento e segno manuale (`isUnread` in `src/lib/notifications.ts`);
  una notifica rimessa non letta torna letta riaprendo il documento, un evento nuovo torna Nuova.
- Pagina Notifiche: sezioni **Nuove** (con «Segna tutte come lette») e **Lette**, ricerca (documento,
  dettaglio, progetto, autore) e filtri Progetto e Tipo, in memoria e salvati nell'URL. Aggiunto a 0.35.0, non
  ancora rilasciata e sullo stesso tema, invece di una versione nuova.
- Guida («Come usare l'app»): testo delle notifiche allineato (diceva ancora che aprire la pagina segna tutto come letto).

### Migrazioni e configurazione
- `20261129174138_notification_marks.sql`: tabelle `document_reads` (ultima apertura di un documento per
  utente) e `notification_marks` (segno su un evento di `document_events`), RLS sul solo proprio utente; i segni
  solo su eventi visibili.

### Test eseguiti
- `pnpm exec tsc --noEmit`, `pnpm lint`: ok.
- `pnpm test`: casi di `isUnread` in `notifications.test.ts` ok; `project-steps.test.ts` e
  `documents/export/index.test.ts` non si caricano (`@/lib/documents` non risolto da Vitest), già così prima.
- pgTAP `notifications.test.sql` sul DB locale con i dati oltre il seed: i 7 casi nuovi passano; 6 e 7
  (approvazione dell'admin) falliscono già prima della modifica (`admin@asdp.test` non è più admin in locale).
- `pnpm build`: ok.
- Browser in locale, `admin@asdp.test` su PSW (9 nuove): «Segna come letta» 9→8, «non letta» 8→9; aperto il
  Verbale dalla notifica → 2 (le sue 7 lette, compresa quella rimessa non letta); riaperto: nessun refresh;
  una rimessa non letta poi «Segna tutte» → 0; console pulita. Non provato nel browser: un evento nuovo dopo
  la lettura che torna Nuova (coperto dal test di `isUnread`).

## [0.34.0] 2026-11-29 — Percorso con passi in parallelo, Guida via MCP, CSV del backlog (unione di feat/percorso-parallelo)

**Autore**: Lorenzo Belli con Claude Code

Unisce in `unificazione` il branch `feat/percorso-parallelo` (27-28/11, rimasto fuori dalla pila). Le sue
versioni 0.26.0–0.28.1 non sono mai state rilasciate e i numeri erano già usati dalla pila: il contenuto
entra tutto qui.

### Cosa è cambiato
- **Percorso: prerequisiti e passi da anticipare** (ex 0.26.0/0.26.1):
  - nuova colonna `document_types.requires`, i tipi da avere pronti (Completo o Approvato) prima; l'ordine
    consigliato resta `sort_order`. Backlog ← Analisi Funzionale; Risk Register ← Analisi Funzionale e
    Architettura; Analisi Tecnica ← Backlog e Architettura; Piano di lavoro ← Analisi Tecnica; Task + Scaffold
    ← Piano di lavoro e Contesto Tecnico;
  - mappa: riquadro **Puoi anticipare** sotto il Prossimo passo (passi di fasi successive con i prerequisiti
    pronti, es. il Backlog dopo l'Analisi Funzionale; la fase dell'intervento non cambia) e **Serve prima** sui
    documenti con prerequisiti mancanti, senza Copia prompt;
  - con gli interventi: un tipo facoltativo per la natura (in un'evolutiva Architettura e Risk Register) che manca
    non è un prerequisito; un documento di prodotto da rivedere nell'intervento conta come pronto (decisione del
    2026-11-29); un intervento chiuso non ha passi da anticipare; le revisioni di prodotto non sono «da anticipare».
- **MCP**:
  - `get_project`: `parallel_steps`, `requires_missing` su ogni passo, `requires` su ogni tipo; istruzioni del
    server: proporre il passo consigliato e citare i paralleli come alternativa;
  - nuovo tool `read_guide` (ex 0.27.0): indice della Guida o testo di una pagina con chi scrive, chi approva,
    input e skill; le istruzioni dicono di usarlo per le domande sul framework. I testi di `src/content/guida/`
    sono inclusi nella route `/api/mcp` (`next.config.ts`);
  - `get_project` e `list_documents` elencano anche i file collegati ai documenti (il CSV del backlog), per le
    skill T4.2 e T4.3.
- **Il CSV del backlog non blocca più T4.1** (ex 0.27.1): solo i Markdown contano come documenti di un passo,
  anche nell'avanzamento dell'elenco Progetti. Il bug c'era ancora nella pila.
- **File collegati a un documento** (ex 0.28.0): un file non Markdown con lo stesso nome di un documento
  (`T4.1-BACKLOG.csv` accanto a `T4.1-BACKLOG.md`) sta dentro il documento: niente voce a sé in mappa, «Altri
  file» e albero; nel Backlog il pulsante «Tabella US (CSV)»; la pagina del CSV ha il link al documento, Scarica e
  la tabella in sola lettura. Nel codice si chiamano `attachments`: non sono la cartella Allegati (tipo `ALLEGATI`).
- **Domande D[N]** (ex 0.28.1): niente «copia prompt» sulle D[N] della T1.4 (si rispondono nei Requisiti
  Consolidati); la Guida «Domande aperte» copre anche T2.2 e T2.4. Va con il plugin `asdp` 0.19.0.
- **Sviluppo locale solo su 127.0.0.1**: `pnpm dev` parte su `127.0.0.1:4100` e `src/proxy.ts` rimanda
  `localhost` a `127.0.0.1` (header Refresh). I cookie di sessione su `localhost` arrivavano anche a Supabase
  (`localhost:54321`) e Kong rispondeva 400 «Bad request» all'accesso Microsoft.

### Migrazioni e configurazione
- `20261127213601_document_type_requires.sql` (nome originale, già applicata al DB locale dal branch; viene prima
  delle migrazioni della pila e non le tocca).
- Plugin `asdp` 0.19.0 su `main` di `dst-claude-skills`: committato, non pushato.
- Corretta `20261129110000_security_team.sql` (della pila, mai applicata prima): il controllo delle repo documenti
  duplicate falliva con «must appear in the GROUP BY clause»; ora il percorso della repo è aggregato con `max()`.

### Test eseguiti
- `pnpm exec tsc --noEmit` (dopo `next typegen`), `pnpm lint`, `pnpm build`: OK.
- `pnpm test`: 115 test OK, compresi i nuovi su facoltativi e revisioni in `step-requires.test.ts`. 2 file
  (`project-steps.test.ts`, `documents/export/index.test.ts`) non partono su Windows: Vitest non risolve l'alias
  `@/lib/documents` (cartella con `index.ts`). Non dipende dall'unione: succede anche a `export/index.test.ts`, che non tocca.
- `pnpm exec supabase migration up` in locale: le 12 migrazioni della pila applicate dopo la correzione di
  `20261129110000`; `document_types.requires` invariato.
- `pnpm exec supabase test db` sul DB locale con dati oltre il seed (PSW, TES, `admin@asdp.test` non più admin):
  8 file OK, 14 con fallimenti su conteggi e permessi dell'admin. Da rifare dopo un `db reset`.
- CI su DB pulito: pgTAP 21 file su 22 OK; corretto `security_team_columns.test.sql` (claims del TL rimasti
  durante la preparazione), poi 14/14 in locale.
- Non provati: browser, MCP, accesso Microsoft su 127.0.0.1.

## [0.33.0] 2026-11-29 — Sicurezza e bug noti prima del team

**Autore**: Lorenzo Belli con Claude Code (branch `feat/sicurezza-bug`, sopra `feat/skill-completo`;
numero subito perché cambia il server MCP)

### Cosa è cambiato
- **Indice scritto solo dal server**: «Reindicizza» e il primo indice verificano admin o PM con il
  client dell'utente e scrivono con la service role leggendo GitLab (`reindexProject`). Il PM non
  ha più la scrittura libera delle righe d'indice: prima via API poteva segnare Approvato un tipo
  che approva un altro ruolo.
- **Consenso OAuth**: l'azione «Consenti» ricontrolla che il client sia ammesso;
  `authorization_id` codificato nei redirect; il nome mostrato viene dall'indirizzo di ritorno
  («Claude», «Claude Code da terminale»), quello dichiarato nella registrazione dinamica solo come
  dettaglio.
- **Cartelle Teams**: percorsi con `.` o `..` rifiutati per tutte le chiamate a Graph (prima solo
  dall'MCP).
- **Amministrazione**: `/amministrazione` solo per l'admin; link «← Utenti» nella pagina di un utente.
- **Token Microsoft cifrato** nel database (AES-256-GCM, chiave `MICROSOFT_TOKEN_KEY`).
- **File Teams aperti in Office**: rinomina, sposta ed elimina non scavalcano più il blocco senza
  avviso. Sul file bloccato l'app chiede conferma («Procedi comunque»); MCP: parametro facoltativo
  `force` su `move_project_file` e `delete_project_file`, da usare solo dopo la conferma
  dell'utente.
- **File rinominati su GitLab** (`git mv` e push): il webhook riconosce le rinomine dal
  confronto di GitLab e sposta riga d'indice, attività, conferme «Nessuna modifica» e pubblicazioni
  sul nuovo percorso (prima si perdevano e la revisione di T2.4 si riapriva). Non vale per un
  reindex completo né per i push con più di 20 commit.
- **Teams, documenti per Feature**: T4.2/T4.3 pubblicati con il nome del file
  (`T4.3-F01-US02 – Titolo.docx`), così due Feature con lo stesso titolo non si sostituiscono.
- **Intervento chiuso**: nome, natura e date non si cambiano più (va riaperto); «Modifica»
  nascosto.
- **Sposta un file di supporto**: la riga d'indice cambia percorso con un solo update (prima
  insert e delete separati).
- **Notifiche**: codice dell'intervento anche per i documenti di I01, solo nei progetti con più
  interventi.

### Migrazioni e configurazione
- `20261129160000_index_server_only.sql`: `documents_write` solo admin, trigger dello stato di
  approvazione senza l'esenzione del PM.
- `20261129170000_intervention_closed.sql`: trigger `interventions_closed`.
- Variabile nuova **`MICROSOFT_TOKEN_KEY`** (`openssl rand -base64 32`) dove è attivo Microsoft;
  i token già salvati in chiaro valgono e vengono riscritti cifrati al primo rinnovo.

### Test eseguiti
- In cloud: typegen, `tsc`, lint, Vitest (113 test, nuovi su client OAuth, cifratura dei token,
  rinomine e nome dei file pubblicati), `pnpm build`.
- Non eseguiti (Docker e Supabase spenti): migrazioni, pgTAP (nuovi `index_server_only`,
  `intervention_closed`, un caso in più in `support_files`), prove nel browser, MCP, webhook.
  Istruzioni in `docs/STATO.md`.

## [0.32.3] 2026-11-29 — Skill su un documento Approvato: Completo ammesso

**Autore**: Lorenzo Belli con Claude Code (branch `feat/skill-completo`, sopra `feat/rifiniture-ux`;
numero subito perché cambia il server MCP)

### Cosa è cambiato
- **Skill che aggiorna un documento Approvato**: con il testo cambiato può riportarlo In corso
  **o Completo** (subito in approvazione, con notifica a chi approva). Prima Completo era
  rifiutato a chi non approva (`approval_fields`) e chi lavorava con Claude non capiva perché.
- **Dati di approvazione lasciati dalla skill**: se `approvato_da`, `approvato_il`,
  `versione_approvata` ed `evidenza_approvazione` restano come erano, il server li svuota (con
  `gate`) invece di rifiutare il salvataggio; scriverne di diversi resta riservato a chi approva.
  Senza cambi al testo, togliere l'approvazione resta una revoca (pulsante Revoca).
- **MCP**: istruzioni del server aggiornate (stato: Completo nel frontespizio per rimandare in
  approvazione).
- `vitest.config.ts` → `vitest.config.mts` (avviso di Vite sul formato ESM).

### Migrazioni e configurazione
- `20261129150000_approval_withdraw_completo.sql`: il trigger `documents_approval` ammette anche
  Approvato → Completo con i dati di approvazione vuoti.

### Test eseguiti
- `next typegen` + `tsc --noEmit`, `pnpm lint`, `pnpm test` (99, nuovi su ritiro verso Completo,
  dati lasciati, `clearedApproval`), `pnpm build`: ok.
- Simulato il salvataggio di una skill (frontespizio con commenti → regole → frontespizio salvato →
  notifica): accettato, dati svuotati, commenti intatti, notifica `complete`.
- Non eseguiti: pgTAP (nuovo `approval_withdraw_completo.test.sql`), skill vera via MCP.

## [0.32.2] 2026-11-29 — Rifiniture dei flussi: Kickoff, accesso, wizard, notifiche

**Autore**: Lorenzo Belli con Claude Code (branch `feat/rifiniture-ux`, sopra `feat/test-copertura`;
patch chiesta da Lorenzo. Punti urgenti rimasti dall'analisi del 2026-11-29)

### Cosa è cambiato
- **Area di lavoro**: in un'evolutiva (Fase 0 tutta facoltativa) l'ultimo passo non è più
  «Lancia il Kickoff» ma «Crea <primo documento> con Claude», con la pagina della Guida del passo.
- **Scollega** una cartella Teams chiede conferma e dice com'è andata (prima nessun messaggio,
  errori ignorati).
- **Accesso con Microsoft non riuscito**: il login tiene la pagina di ritorno, così il secondo
  tentativo torna dove si voleva andare (es. il consenso OAuth di Claude).
- **Chi ha già fatto l'accesso** e apre `/login` va alla pagina di ritorno o alla dashboard.
- **Percorsi pubblici del proxy** confrontati esattamente (`/loginX` non è più pubblico).
- **Nuovo progetto**:
  - il codice già usato si segnala al primo passo, non alla creazione;
  - «collega l'account» Microsoft si apre in un'altra scheda e «aggiorna l'elenco dei Team»
    rilegge i Team senza perdere i dati inseriti.
- **Notifiche**: aprire la pagina non segna più tutto come letto; c'è «Segna tutte come lette».
- **Chiuso**: Impostazioni spiega che lo stato Chiuso vale per tutto il progetto; la chiusura di un
  intervento dice che il progetto resta aperto.
- **Sospendi** un utente chiede conferma.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- `next typegen` + `tsc --noEmit`, `pnpm lint`, `pnpm test` (95), `pnpm build`: ok.
- Non eseguiti: browser (Supabase spento).

## [senza numero, uscito con 0.32.2] 2026-11-29 — Test sui moduli Office, sul prossimo passo e sull'export

**Autore**: Lorenzo Belli con Claude Code (branch `feat/test-copertura`, sopra `feat/ux-coerenza`;
numero al merge, l'app non cambia. Blocco 6 dell'analisi di frizioni e incoerenze del 2026-11-29)

### Cosa è cambiato
- **Test unitari nuovi** (da 76 a 95):
  - `src/lib/office/word.test.ts`: lettura a blocchi, sostituzione con la formattazione del primo
    run, revisioni (testo cancellato e inserito con autore), celle, trova e sostituisci tra più
    run, stili, errori;
  - `src/lib/office/excel.test.ts`: nomi di colonna, foglio nuovo con intestazione, numeri,
    formule e testo con caratteri speciali, nomi di foglio non validi;
  - `src/lib/office/powerpoint.test.ts`: presentazione dalla scaletta riletta, duplica, sposta ed
    elimina slide;
  - `src/lib/project-steps.test.ts`: `nextStep` (prossimo passo e arretrati);
  - `src/lib/documents/export/index.test.ts`: nome dei file esportati e cartella della fase.
- **`vitest.config.ts`**: alias `@/` e `server-only` (modulo vuoto di Next), così si testano
  anche i moduli solo server.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- `next typegen` + `tsc --noEmit`, `pnpm lint`, `pnpm test` (95), `pnpm build`: ok.
- Rimandati alla prova al PC: tipi Supabase generati (`supabase gen types`, servono Docker e
  Supabase), pgTAP di tutta la pila.

## [0.32.1] 2026-11-29 — Interfaccia più chiara e coerente

**Autore**: Lorenzo Belli con Claude Code (branch `feat/ux-coerenza`, sopra `feat/indice-robusto`;
numero subito perché cambia il server MCP. Blocco 5 dell'analisi di frizioni e incoerenze del
2026-11-29)

### Cosa è cambiato
- **Invito scaduto o già usato**: il login lo spiega e dice di chiedere un nuovo invito (prima
  si arrivava al login senza messaggio, senza una password da usare).
- **Nuovo progetto**: chi non è admin lo sa subito, non dopo i quattro passi del wizard.
- **Conferme**: toast dopo apertura, modifica, chiusura e riapertura di un intervento, cambio di
  fase e salvataggio dei permessi; «Ripristina default framework» chiede conferma prima di
  riportare tutta la matrice ai valori predefiniti.
- **Testi**: «Amministrazione → Utenti» e «Amministrazione → Ruoli e permessi» come nella barra
  laterale; nella pagina del documento «Non ancora in approvazione» invece di «Da approvare» per i
  documenti Da fare o In corso; in Approvazioni il pulsante è «Valuta» («Rivedi» resta solo per la
  revisione dei documenti di prodotto).
- **Esito di un'approvazione** (`?esito=`) tolto dall'indirizzo dopo averlo mostrato: ricaricando
  non ricompare.
- **Consenso OAuth** (collegamento di Claude): Consenti e Rifiuta disattivati durante l'invio.
- **MCP**: il codice del progetto si confronta senza jolly (`P_S` non trova più PFS).
- Rimosso `coming-soon.tsx`, non usato.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- `next typegen` + `tsc --noEmit`, `pnpm lint`, `pnpm test` (76), `pnpm build`: ok.
- Non eseguiti: browser e MCP (Supabase spento).

## [senza numero, uscito con 0.32.1] 2026-11-29 — Indice e notifiche più robusti

**Autore**: Lorenzo Belli con Claude Code (branch `feat/indice-robusto`, sopra
`feat/interventi-rifiniture`; numero al merge, l'MCP non cambia. Blocco 4 dell'analisi di
frizioni e incoerenze del 2026-11-29)

### Cosa è cambiato
- **Webhook GitLab**: risponde subito e lavora dopo la risposta (`after`), così non supera i 10
  secondi di GitLab; rilegge solo i file aggiunti o modificati dal push e toglie quelli rimossi
  (prima: tutta la cartella a ogni push, e i rimossi restavano finché un reindex non li puliva);
  reindex completo solo se il push ha più di 20 commit o nessun commit; un progetto che fallisce
  non ferma gli altri; JSON non valido → 400.
- **Attività recuperata**: se dopo un salvataggio dall'app o dall'MCP la registrazione
  dell'attività fallisce, il webhook la scrive dal commit (prima la scartava).
- **Reindex**: letture da GitLab a gruppi di 8 invece che tutte insieme; righe dei file
  cancellati tolte per data del reindex, non più con l'elenco di tutti i percorsi nell'URL (che
  con molti file falliva e lasciava l'indice sporco).
- **Notifiche**: gli eventi si leggono a pagine e si filtrano per destinatario prima del limite
  di 100; prima gli eventi per altri ruoli potevano coprire quelli dell'utente.
- **Coda delle approvazioni** (pagina Approvazioni, dashboard, contatore della barra laterale):
  due chiamate al database invece di una per progetto e tipo di documento.

### Migrazioni e configurazione
- `20261129140000_approvable_types.sql`: funzione `my_approvable_types()` e indice
  `documents (project_id, indexed_at)`.

### Test eseguiti
- `next typegen` + `tsc --noEmit`, `pnpm lint`, `pnpm test` (76), `pnpm build`: ok.
- Non eseguiti: pgTAP (nuovo `approvable_types.test.sql`), webhook reale, browser (Supabase spento).

## [0.32.0] 2026-11-29 — Interventi e Percorso: rifiniture

**Autore**: Lorenzo Belli con Claude Code (branch `feat/interventi-rifiniture`, sopra
`feat/approvazione-unica`; numero subito perché cambia il server MCP. Blocco 3 dell'analisi di
frizioni e incoerenze del 2026-11-29)

### Cosa è cambiato
- **Interventi chiusi**: niente più «Prossimo passo», «Tocca a te» e arretrati nel Percorso e in
  `get_project`; `create_document` su un intervento chiuso è rifiutato (`intervention_closed`);
  i loro documenti Completo escono da Approvazioni e dal contatore (anche quelli dei progetti
  chiusi); la fase di un intervento chiuso non si cambia (va riaperto).
- **Fase completa con una sola regola** (`phaseComplete` in `src/lib/phase-progress.ts`) per
  barra degli interventi, mappa e lista Progetti: una fase di soli documenti facoltativi è
  completa (prima, in un'evolutiva, la Fase 0 restava «indietro» e «Torna alla Fase» puntava lì);
  in Fase 4 senza Feature il T4.2 della prima Feature è atteso (prima la fase risultava completa
  col solo backlog).
- **Fasi**: chi non è admin passa avanti una fase alla volta (controllo nel database); I01 di un
  progetto nuovo Evolutiva parte dalla Fase 1, come gli interventi aperti dopo.
- **Intervento scelto che resta**: le schede del progetto portano `?intervento=`; «torna al
  progetto» dalla pagina del documento apre il Percorso del suo intervento.
- **Codice dell'intervento** nelle righe di Dashboard, Approvazioni e Notifiche.
- **Dashboard**: con tutti gli interventi chiusi dice che non ci sono interventi aperti (prima:
  «non fai parte di nessun progetto»).
- **Revisione dei documenti di prodotto**: «Tocca a te» va a chi li approva (chi può usare
  «Nessuna modifica»), non a chi li modifica.
- **Lista Progetti**: «in approvazione» e «scaduti» contano solo gli interventi aperti.
- **Pubblicazione su Teams**: i documenti degli interventi dopo I01 vanno in `ASDP/<Ixx>/<Fase>/`
  e non sostituiscono più la copia dell'intervento precedente.

### Migrazioni e configurazione
- `20261129130000_intervention_rules.sql`: trigger `interventions_phase` (una fase alla volta,
  indietro solo l'admin, niente cambi su un intervento chiuso) al posto di
  `interventions_phase_back`; I01 dalla Fase 1 per le evolutive nuove.

### Test eseguiti
- `next typegen` + `tsc --noEmit`, `pnpm lint`, `pnpm test` (76, nuovi su `phaseComplete`,
  `phaseProgress` per-feature, `interventionLabelOfPath`), `pnpm build`: ok.
- Non eseguiti: pgTAP (nuovo `intervention_rules.test.sql`), browser, MCP (Supabase spento).

## [0.31.0] 2026-11-29 — Approvazione con un solo binario: app e MCP allineati

**Autore**: Lorenzo Belli con Claude Code (branch `feat/approvazione-unica`, sopra
`feat/sicurezza-team`; numero subito perché cambia il server MCP. Blocco 2 dell'analisi di
frizioni e incoerenze del 2026-11-29)

### Cosa è cambiato
- **Notifiche anche dai salvataggi normali**: un salvataggio che porta un documento a Completo
  (skill via MCP, editor dell'app) vale come «Segna come completo» e notifica chi approva; da
  Completo a In corso, se lo fa chi approva, vale come «Richiedi modifiche» (motivo = messaggio
  del commit). Prima solo i pulsanti dell'app generavano notifiche.
- **Approvazione e revoca solo dai pulsanti dell'app**, anche per chi approva: un salvataggio
  normale (editor, `update_document`, `create_document`) che cambia lo stato Approvato o i dati di
  approvazione viene rifiutato. Prima un approvatore poteva scrivere `stato: Approvato` via MCP
  saltando checklist del gate ed evidenza del PO, o lasciare dati di approvazione vecchi su un
  documento Completo. Resta ammesso il ritiro (testo cambiato, Approvato → In corso).
- **Modifiche richieste** nel Percorso e in `get_project` (`changes_requested`) lette dal tipo
  dell'evento, non più dal titolo del commit.
- **Interventi**: un documento di prodotto (T2.4) da rivedere si chiude con una nuova
  approvazione o con «Nessuna modifica», non più con il solo Completo (come da
  `docs/ANALISI-INTERVENTI.md`).
- **MCP**: descrizione di `update_document`, istruzioni del server e messaggio d'errore
  `approval_fields` aggiornati.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- `next typegen` + `tsc --noEmit`, `pnpm lint`, `pnpm test` (test nuovi su `workflowKind` e sulla
  revisione del prodotto), `pnpm build`: ok.
- Non eseguiti: prova nel browser e dall'MCP (Supabase spento).

## [0.30.0] 2026-11-29 — Interventi: più evolutive sullo stesso progetto

**Autore**: Lorenzo Belli con Claude Code (branch `feat/interventi`, sopra `feat/notifiche`;
numero subito perché cambia il server MCP. Design e decisioni in `docs/ANALISI-INTERVENTI.md`)

### Cosa è cambiato
- **Interventi**: un progetto è il prodotto del cliente e il lavoro si fa per interventi, cicli
  ASDP completi dentro il progetto (I01 sviluppo iniziale o prima evolutiva, poi I02, I03…), con
  nome, natura, fase, stato (aperto/chiuso) e date propri; più interventi possono essere aperti
  insieme. Repo, team, Teams e file di supporto restano del progetto.
- **Percorso**: in cima la barra degli interventi (`?intervento=I02`), con natura, fase e date
  dell'intervento scelto; **Nuovo intervento**, **Modifica**, **Chiudi/Riapri intervento** (con
  l'elenco dei passi ancora aperti, che non bloccano) e **Passa alla Fase N** per admin, PM e TL;
  tornare indietro di fase solo admin. La mappa mostra i documenti dell'intervento scelto.
- **Documenti di prodotto** (T2.2, T2.4, etichetta «Prodotto»): uno per progetto. In ogni
  intervento dopo I01 un documento di prodotto pronto torna «da rivedere» (prossimo passo
  «Rivedi»): si chiude portandolo di nuovo a Completo/Approvato nell'intervento oppure con
  **Nessuna modifica per I02** nella pagina del documento (chi lo approva). T2.2 in un'evolutiva
  resta facoltativo e non va rivisto.
- **Cartelle su GitLab**: i documenti di un intervento dopo I01 stanno in
  `<docs_root>interventi/<codice>/…` con le stesse cartelle; quelli di I01 restano dove sono, così
  i progetti esistenti non spostano niente. Tipo e intervento si riconoscono anche lì
  (`src/lib/interventions.ts`, `detectType`).
- **Intestazione, Progetti, Dashboard**: l'intestazione elenca gli interventi aperti con la loro
  fase; la lista Progetti mostra natura e fase dell'intervento aperto più recente; la Dashboard
  ha una riga per intervento aperto e porta al Percorso di quell'intervento.
- **Impostazioni**: natura e fase escono dai dati del progetto (stanno sugli interventi); il
  wizard chiede la natura del primo intervento.
- **Prompt da copiare**: indicano progetto e intervento e chiedono di passare `intervention` a
  `create_document`.
- **MCP**: `list_projects` restituisce `interventions` al posto di `nature` e `current_phase`;
  `get_project` accetta `intervention` (di default l'aperto più recente), restituisce
  `intervention`, `interventions` (con `next_step` per gli aperti), `scope` per ogni tipo,
  `action: review` per i documenti di prodotto da rivedere, e non ha più `nature` e
  `current_phase` del progetto; `list_documents` accetta `intervention` e dice l'intervento di
  ogni documento; `create_document` accetta `intervention` e mette il file nella cartella
  dell'intervento (restituisce il `path` usato), con errore che elenca gli aperti se ne servono
  più di uno. Istruzioni del server aggiornate (interventi, documenti di prodotto, AS-IS dal
  codice). MINOR e non MAJOR perché `MAJOR` è 0; i client che leggevano `nature` o
  `current_phase` del progetto devono passare a `intervention`.
- **Notifiche**: le conferme dei documenti di prodotto non sono notifiche.
- **Guida**: «Progetto e interventi» in Come usare l'app; natura dell'intervento nel percorso
  dell'evolutiva.

### Migrazioni e configurazione
- `20261129100000_interventions.sql`: tabella `interventions` con RLS (lettura al team; apertura,
  modifica e chiusura ad admin, PM e TL), trigger della fase indietro solo admin, un I01 per ogni
  progetto esistente (natura, fase, date e stato del progetto) e trigger che crea I01 a ogni
  progetto nuovo; `document_types.scope` (prodotto per T2.2, T2.4, SUPPORTO, ALLEGATI);
  `documents.intervention` (I01 per i documenti d'intervento esistenti); `document_events`
  con `intervention` e `kind = 'confirm'` (solo chi approva, con l'intervento obbligatorio).
- `projects.nature` e `projects.current_phase` restano nel database ma l'app non li usa più
  (natura del primo intervento al wizard): da togliere in un rilascio successivo.
- Dopo la migrazione conviene **Reindicizza** sui progetti, per scrivere l'intervento anche
  sui file senza tipo.

### Test eseguiti
- `next typegen`, `tsc --noEmit`, lint, Vitest (65 test, 14 nuovi tra `interventions.test.ts`,
  `document-type.test.ts`, `phase-progress.test.ts`, `notifications.test.ts`), build: ok.
- **Non eseguiti** (Docker e Supabase locale spenti): `supabase db reset`, `supabase test db`
  (nuovo `interventions.test.sql`, 13 controlli), prova nel browser e via MCP.

## [senza numero, uscito con 0.30.0] 2026-11-28 — Notifiche nell'app

**Autore**: Lorenzo Belli con Claude Code (branch `feat/notifiche`, sopra `feat/profilo-progetto`;
numero al merge in `master`, il server MCP non cambia)

### Cosa è cambiato
- **Notifiche**: voce «Notifiche» con campanella e numero delle nuove nella barra laterale e
  pagina `/notifiche` con gli eventi degli ultimi 30 giorni. Chi approva un tipo sa quando un
  documento è segnato Completo; chi ci lavora (stessa regola di «Tocca a me») sa di
  approvazioni, modifiche richieste (con il motivo), approvazioni revocate e risposte alle D[N].
  Le proprie azioni non si notificano.
- Aprire la pagina segna tutto come letto ("letto fino a"): il numero si azzera, le nuove restano
  evidenziate finché si resta sulla pagina.
- Le notifiche si calcolano in lettura da `document_events` (`src/lib/notifications.ts`,
  `src/lib/my-notifications.ts`). Il tipo (`kind`) lo scrive il service layer solo nei passi del
  flusso (`changeApproval`, `answerQuestion`), non si ricava dal titolo del commit: un messaggio
  scritto a mano (es. «Approva …» dall'MCP) non genera notifiche false, e i push diretti su GitLab
  non sono notifiche. Il limite di 100 eventi conta solo le notifiche, non i salvataggi normali,
  che prima potevano far sparire quelle più vecchie.
- **Guida**: sezione «Notifiche» in Come usare l'app.

### Migrazioni e configurazione
- `20261128200000_notifications.sql`: colonna `document_events.author_id` (default
  `auth.uid()`, la policy di insert ora la impone) e tabella `notification_reads` con RLS sulla
  propria riga.
- `20261128203722_notification_kind.sql`: colonna `document_events.kind` (con i valori
  ricavati dai titoli per gli eventi già registrati dall'app e dall'MCP), indice parziale per le
  notifiche, vincolo che la vieta sui push diretti (`via = 'git'`); la policy di insert permette
  approva, richiedi modifiche e revoca solo a chi approva il tipo.

### Test eseguiti
- `tsc --noEmit`, lint, Vitest (51 test, 6 in `notifications.test.ts`), build: ok.
- `supabase db reset` e `supabase test db`: 14 file pgTAP ok, compreso il nuovo
  `notifications.test.sql` (11 test, 4 sul tipo: Completo da chi modifica, Approva solo da chi
  approva, mai sui push diretti) (con la correzione di `20261128150000_support_files.sql` su `feat/file-supporto`).
- Nel browser con il seed: l'AF vede modifiche richieste e risposta a D2 di un altro utente, non i
  propri eventi né i salvataggi normali; il numero si azzera aprendo la pagina.

## [0.29.0] 2026-11-28 — Percorso ridotto per le evolutive

**Autore**: Lorenzo Belli con Claude Code (branch `feat/profilo-progetto`, sopra `feat/file-supporto`:
numero dato subito perché cambia il server MCP)

### Cosa è cambiato
- **Percorso per natura del progetto**: la natura (Greenfield / Evolutiva) decide il percorso. In
  un'evolutiva Kickoff Pack (T0.1a), Verbale Kickoff (T0.1), Architettura (T2.2) e Risk Register
  (T3.1) sono **facoltativi**; Requisiti, Analisi Funzionale, Contesto Tecnico e tutta la Fase 4
  restano obbligatori. Gate invariati. Un greenfield è uguale a prima.
- Un passo facoltativo resta nel Percorso con l'etichetta «Facoltativo» e si può creare; finché
  manca non è il prossimo passo, non è arretrato e non conta nell'avanzamento (mappa, lista
  Progetti, dashboard «Tocca a me»). Creato, vale come gli altri.
- **MCP**: `get_project` riporta `optional` per ogni tipo di documento; descrizione e istruzioni
  del server aggiornate.
- Wizard: il testo della natura spiega il percorso. **Guida**: sezione «Il percorso di
  un'evolutiva» nel Percorso, note in Fase 0, 2, 3, Contesto Tecnico e Come usare l'app.

### Migrazioni e configurazione
- `20261128180000_document_types_optional.sql`: colonna `document_types.optional_for`
  (`project_nature[]`) e i quattro tipi facoltativi per `evolutiva`. Va applicata in locale e sul
  cloud di test.

### Test eseguiti
- `tsc --noEmit`, lint, Vitest (nuovo `phase-progress.test.ts`), build: ok.
- pgTAP `document_types_optional.test.sql` scritto, da lanciare in locale (`supabase test db`):
  nel container non c'è Docker.

## [0.28.0] 2026-11-28 — File di supporto nella repo documenti

**Autore**: Lorenzo Belli con Claude Code (branch `feat/file-supporto`, sopra
`feat/skill-approvati-t43`: numero dato subito perché cambia il server MCP; se i due branch
entrano insieme in `master`, le correzioni «da numerare» qui sotto escono con 0.28.0)

### Cosa è cambiato
- **File di supporto**: Markdown liberi (note, checklist, verbali) in `asdp/supporto/` nella repo
  documenti, fuori dal flusso ASDP: niente stato, approvazione, gate o D[N]. Li modifica ogni
  membro del progetto (permesso `edit` a tutti i ruoli, cambiabile in Amministrazione → Permessi).
- Scheda **File** del progetto: due fonti, Teams e **File di supporto**. Il navigatore dei file
  di supporto ha cartelle, ordinamento per nome e data, **Nuovo file** (anche in sottocartelle),
  **Rinomina o sposta** ed **Elimina** (commit a nome dell'utente) e Apri in GitLab. Senza
  Microsoft configurato la scheda c'è lo stesso, con i soli file di supporto.
- Pagina del documento: per i file fuori dal flusso (supporto, allegati) l'editor è lo stesso,
  senza stato, approvazione, pubblicazione e Rispondi sulle D[N]; dai file di supporto il
  percorso in testa torna alla scheda File.
- Percorso: i file di supporto non compaiono più tra gli «Altri file».
- MCP: nuovi tool `move_document` e `delete_document` (solo file di supporto);
  `create_document`, `update_document`, `list_documents` e le istruzioni del server spiegano i
  file di supporto.
- Codice: icona e intestazione ordinabile dei navigatori in `src/components/file-table.tsx`;
  `detectType` riconosce `supporto/` prima del prefisso del nome.

### Migrazioni e configurazione
- `20261128150000_support_files.sql`: tipo `SUPPORTO`, permessi `edit` per tutti i ruoli,
  policy di eliminazione della riga d'indice solo per i file di supporto.
- I file già presenti in `asdp/supporto/` prendono il tipo con «Reindicizza» o al prossimo push.

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm test` (42 test), `pnpm build`: ok.
- Nuovo test pgTAP `support_files.test.sql`: scritto, non eseguito (Supabase locale non si
  avvia in questa sessione). Non provato nel browser.

## [senza numero, uscito con 0.28.0] 2026-11-28 — Correzioni: skill sui documenti approvati, file T4.3 per User Story

**Autore**: Lorenzo Belli con Claude Code (branch `feat/skill-approvati-t43`; numero di versione
al merge in `master`)

### Cosa è cambiato
- Salvataggio (app e MCP): una skill in aggiornamento su un documento **Approvato**, che lo
  riporta a In corso con i dati di approvazione vuoti e cambia il testo, non viene più rifiutata
  a chi non ha il permesso Approva (`approval_fields`). Ha lo stesso effetto del ritorno
  automatico a In corso che c'era già; il commit lo dice («Approvazione annullata»). Senza cambi
  al testo, o con i dati di approvazione ancora pieni, resta riservato a chi approva. Regole in
  `src/lib/approval-fields.ts`.
- Indice: i file Task + Scaffold per User Story (`T4.3-F02-US01.md`) sono riconosciuti come
  `T4.3-part` anche senza `template_origine` nel frontespizio. Prima finivano in «Altri file», e
  la Fase 4 del Percorso, il Prossimo passo e la Dashboard non li contavano. Regole del tipo in
  `src/lib/document-type.ts`.

### Migrazioni e configurazione
- Nessuna. Nei progetti che hanno già file `T4.3-F…-US…` va lanciato «Reindicizza» (o basta il
  prossimo push sulla repo documenti).

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm test` (39 test, nuovi `approval-fields.test.ts` e
  `document-type.test.ts`), `pnpm build`: ok.

## [0.27.0] 2026-11-28 — Risposta alle D[N] con un clic

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Pagina del documento, in lettura: accanto all'etichetta di ogni D[N] c'è **Rispondi**
  (**Cambia risposta** se la risposta è già da applicare), per chi può modificare il documento.
  Apre una finestra con le opzioni della domanda; si sceglie una sola opzione (per «Altro» si
  scrive il testo) e l'app spunta quella casella, toglie le altre e salva con un commit a nome
  dell'utente («Risponde a D3 · titolo», con l'opzione scelta). Conflitti come negli altri
  salvataggi (chi e quando, pulsante Aggiorna).
- Il resto del file resta identico: cambiano solo le righe delle opzioni della domanda (anche con
  a capo `\r\n`). Le regole sono quelle della skill: una sola casella, «Altro» con testo.
- Nell'Analisi Funzionale (T1.4) il pulsante non c'è: le domande copiate dal consolidato si
  rispondono nei Requisiti Consolidati.
- Servizio: `answerQuestion` in `src/lib/documents/` (passa da `saveDocument`, quindi stessi
  permessi "edit" e stessi controlli), funzione pura in `src/lib/questions.ts`. MCP invariato.
- Guida «Rispondere alle domande D[N]» aggiornata.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm test` (30 test, nuovi `optionsOf` e `answerQuestion`),
  `pnpm build`: ok.
- Non provata nel browser: da provare su PSW (risposta, Altro, Cambia risposta, conflitto con un
  salvataggio da un'altra scheda).

## [0.26.0] 2026-11-28 — Dashboard «Tocca a me»

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Dashboard (`/dashboard`, prima un segnaposto) e pagina d'arrivo dopo l'accesso (anche da
  invito, password e Microsoft) al posto di Progetti. Sui progetti aperti di cui l'utente fa
  parte mostra:
  - **Tocca a te**: documenti con «Richiede modifiche» ancora In corso (chi e motivo, letti
    dall'attività già registrata) e prossimi passi che spettano a un ruolo dell'utente;
  - **In attesa di altri**: suoi documenti Completo, con chi li approva;
  - **Scadenze**: suoi documenti non pronti con scadenza passata o entro 7 giorni;
  - **I tuoi progetti**: fase, pronti/attesi nella fase, prossimo passo, a chi tocca;
  - avviso con il numero dei documenti da approvare e link ad Approvazioni (la coda resta lì).
- «A chi tocca» in un modulo unico (`src/lib/turn.ts`) usato da Dashboard e Prossimo passo del
  Percorso, che quindi dicono la stessa cosa; servizio della Dashboard in `src/lib/my-work.ts`.
- Guida «Come usare l'app»: nuova sezione Dashboard.
- Sviluppo: CI su GitHub Actions (`.github/workflows/ci.yml`: typegen, tsc, lint, test, build a
  ogni push e pull request).

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm test` (24 test, nuovo `turn.test.ts`), `pnpm build`: ok.
- Non provata nel browser con dati veri: nella sessione cloud le immagini Docker di Supabase
  non si scaricano. Da provare in locale con gli utenti del seed (vedi `docs/STATO.md`).

## [0.25.0] 2026-11-27 — Punti risolti evidenziati nel documento

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Pagina del documento, in lettura: i punti con la traccia `→ risolto da D[N]` o
  `→ aggiornato su indicazione utente` prendono la tinta verde (`--state-approved`, lo stato
  che segue «Risposta da applicare») e la traccia diventa l'etichetta «Risolta · D1» o
  «Aggiornato su indicazione utente». Si evidenzia il blocco più vicino: voce d'elenco,
  paragrafo (anche nelle note in citazione) o cella di tabella.
- Pannello destro: gruppo «Risolte» sotto le domande, con salto e lampeggio verde (anche in
  modifica); la colonnina ridotta ha i trattini verdi; il riepilogo «Domande» conta le risolte.
- Solo nell'app: export PDF/Word, Markdown salvato, skill e MCP invariati.
- Guida «Rispondere alle domande D[N]» aggiornata.
- Versione solo nel frontespizio (con il plugin `asdp` 0.17.0): l'istruzione MCP sugli
  aggiornamenti non cita più `revision_save_mode` e dice che i nomi dei file non contengono la
  versione. Guide «Aggiornare un documento» (solo due modalità locali, entrambe sullo stesso file;
  corretto l'avviso sui documenti approvati, che l'app riporta da sola a In corso) e «P1.3».

### Migrazioni e configurazione
- Nessuna. Nei progetti con file `-vX.Y` va tenuto solo il più recente, rinominato senza versione.

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm test` (19 test, nuovo `tracesOf`), `pnpm build`: ok.
- Browser su PSW, P1.3 v0.5 (solo lettura, nessun salvataggio): 7 tracce evidenziate su voci
  d'elenco, nota «Dipendenze dirette» in citazione e cella NFR, D1 e D2 ripetute su più punti;
  pannello «Risolte» con salto e lampeggio in lettura e in modifica; console pulita.

## [0.24.0] 2026-11-27 — A chi tocca il passo, conferme e conflitti più chiari

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Percorso del progetto: la scheda «Prossimo passo» dice a chi tocca. «Tocca a te» se hai un
  ruolo con permesso di modifica su quel tipo di documento (Amministrazione → Permessi; se
  nessun ruolo ha la modifica, chi approva); altrimenti le persone del team con quel ruolo, o
  l'avviso che nel team manca. Solo nell'app: `next_step` dell'MCP non cambia.
- Pagina del documento: conferme a comparsa (toast) dopo il salvataggio del testo, dei
  dettagli, «Segna come completo» e la revoca dell'approvazione. Gli errori restano nella
  pagina. Nuova dipendenza `sonner` (il toast di shadcn), montata nel layout dell'area riservata.
- Conflitti di salvataggio (testo, dettagli, flusso di approvazione): il messaggio dice chi ha
  salvato la versione nuova, da dove (app, Claude, GitLab) e quando. Dettagli e approvazione
  hanno il pulsante «Aggiorna» al posto di «Ricarica la pagina e riprova».
- MINOR e non PATCH: comportamento nuovo nella mappa e una dipendenza nuova.

### Migrazioni e configurazione
- Nessuna (`pnpm install` per `sonner`)

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm test` (18 test), `pnpm build`: ok.
- Browser: PSW mostra «Tocca a AF: nessuno nel team ha questo ruolo», Portale Fornitori (seed)
  «Tocca a Giulia Ferri (TL)». «Tocca a te» non provato con un utente non admin.
- Browser su PSW, file di prova `asdp/allegati/PROVA-conflitto.md` (poi cancellato): commit
  concorrente dal clone e salvataggio dei dettagli → «Lorenzo Belli ha salvato una nuova
  versione da GitLab il 27 novembre alle ore 21:22…» con «Aggiorna»; poi toast «Dettagli
  salvati.» e «Segnato come completo».

## [0.23.0] 2026-11-27 — Editor: menu "/" e menu sulla selezione

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Editor dei documenti: scrivendo "/" a inizio riga o dopo uno spazio si apre un menu per
  inserire titoli (2, 3, 4), elenco puntato, numerato, di controllo, citazione, blocco di
  codice, tabella e separatore. Il testo dopo la "/" filtra le voci; frecce, Invio/Tab per
  scegliere, Esc per chiudere. Plugin `slash` di Milkdown, già nel pacchetto `@milkdown/kit`.
- Editor dei documenti: selezionando del testo compare un menu sopra la selezione per
  trasformare il blocco (testo, titoli, elenchi, citazione) e per grassetto, corsivo, barrato,
  codice e link.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm test` (18 test), `pnpm build`: ok.
- Browser, documento di PSW in modifica (bozza annullata, niente salvato): menu "/" con filtro,
  frecce, Invio ed Esc; elenco di controllo e titolo 4 creati; menu sulla selezione con
  grassetto, barrato, corsivo, codice, titolo 3 e ritorno a testo; nessun errore in console.

## [0.22.3] 2026-11-27 — Consolidamento: errori gestiti, frontespizio robusto, test

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Documenti: un frontespizio YAML non valido (es. chiave duplicata) o un file con BOM non
  bloccano più l'indice di tutto il progetto. Il file si indicizza senza frontespizio,
  «Reindicizza da GitLab» lo elenca, la pagina del documento mostra l'errore e non permette la
  modifica. Salvataggio e creazione rifiutano un YAML non valido.
- Documenti: rifiutato il salvataggio che toglie il frontespizio a un documento che lo aveva
  (es. testo troncato passato da Claude).
- Editor: se il testo non si può salvare solo nelle parti cambiate, si chiede conferma prima di
  salvarlo riscritto per intero (prima avveniva in silenzio).
- UI: pagine «Pagina non trovata» e «Qualcosa non ha funzionato» (con Riprova) in italiano al
  posto di quelle inglesi di Next; errore del layout principale gestito.
- GitLab: timeout di 30 s su ogni chiamata, così una pagina non resta in caricamento all'infinito.
- MCP: `read_document` aggiunge `front_matter_error` quando il YAML non è valido;
  `update_document` e `create_document` hanno i nuovi errori `invalid_front_matter` e
  `missing_front_matter`.
- Sviluppo: test unitari con Vitest (`pnpm test`) su salvataggio a blocchi, frontespizio, D[N] e
  gate; `splitFrontMatter` spostato in `src/lib/front-matter.ts`.

### Migrazioni e configurazione
- Nessuna. Nuova dipendenza di sviluppo `vitest`.

### Test eseguiti
- `pnpm test` (18 test), typecheck, lint e build; nel browser pagina 404 su un progetto
  inesistente e pagina documento di PSW che si apre come prima.

## [0.22.2] 2026-11-27 — Barra laterale: tolte le sottovoci di Progetti

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, barra laterale: «Progetti» torna una voce semplice, evidenziata anche dentro un progetto.
  Tolte le sottovoci (progetti del team più quello aperto): la regola sembrava casuale e la
  lista, letta nel layout, restava vecchia fino al ricaricamento della pagina.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint e build; barra laterale controllata nel browser.

## [0.22.1] 2026-11-27 — Editor: elenchi e caselle come in lettura

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, editor del documento: elenchi puntati e caselle delle domande hanno la stessa spaziatura
  della lettura (prima ogni voce aveva lo spazio di un paragrafo).

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint e build.
- Browser in locale, PSW P1.3 in modifica: voce di elenco 42 px (lettura 40), casella 22 px
  (lettura 20, prima 47).

## [0.22.0] 2026-11-27 — Documento: indice sincronizzato e pannello riducibile

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, documento: "In questa pagina" segue il testo mentre lo modifichi (titoli aggiunti, rinominati
  o tolti compaiono subito).
- UI, pannello a destra: si può ridurre a una colonnina di trattini (titoli e domande colorate per
  stato); passando sopra si apre il pannello completo sopra il testo, senza spostarlo. La scelta
  resta salvata nel browser. Tra 1024 e 1280 px la colonnina c'è sempre (prima l'indice spariva).
- Corretto: aprendo un documento dopo un altro l'indice poteva risultare vuoto o doppio, e salti e
  punto di lettura potevano usare il testo del documento precedente (Next lo tiene nascosto nella
  pagina).

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint e build.
- Browser in locale, PSW P1.3: navigazione Kickoff → Requisiti (indice con 20 titoli, niente
  doppioni), pannello ridotto e aperto al passaggio del mouse sopra l'intestazione, salto da una
  voce e chiusura all'uscita del mouse, titolo aggiunto in modifica che compare nell'indice;
  1440 px e 1100 px.

## [0.21.2] 2026-11-27 — Documento: stesso punto tra lettura e modifica

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, documento: passando da lettura a modifica (e ritorno con Annulla o Salva) il blocco in cima
  allo schermo resta nello stesso punto, anche sotto la barra dell'editor.
- UI, documento: doppio clic su un blocco del testo apre la modifica con il cursore in quel punto.
- UI, pannello a destra: domande e "In questa pagina" restano anche in modifica (il testo non
  cambia larghezza); il clic porta al titolo o alla domanda nell'editor, sotto la barra.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint e build.

## [0.21.1] 2026-11-27 — MCP: aggiornamento dei documenti sullo stesso file

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- MCP, istruzioni del server: quando una skill aggiorna un documento esistente lo salva sullo
  stesso file con `update_document` e porta `versione` da vX.Y a vX.Y+1, senza chiedere la
  modalità di salvataggio; `revision_save_mode` vale solo per il salvataggio locale. Allineato
  alle skill `p1-3` e `t1-4` del plugin `asdp` 0.16.2.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck e lint.

## [0.21.0] 2026-11-27 — Domande D[N] evidenziate nel documento e nell'MCP

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- Domande D[N] con quattro stati, gli stessi della skill P1.3: Aperta (nessuna spunta),
  Rimandata all'analisi ("Da decidere in fase di analisi"), Risposta da applicare, Da correggere
  (più spunte o "Altro:" senza testo).
- UI, lettura del documento: ogni domanda D[N] è un riquadro colorato con il suo stato (giallo,
  grigio, blu, rosso) e le note "❓ Da chiarire" sono evidenziate e unite alla domanda che segue.
  Vale per ogni documento con D[N], anche nella guida.
- UI, intestazione del documento: riepilogo delle domande per stato, con link alla prima da
  correggere o aperta.
- UI, Percorso: conteggi e stato di ogni domanda con i quattro stati.
- UI, documento: l'etichetta "Risposta da applicare · copia prompt" copia la richiesta per Claude
  che applica le risposte, la stessa di "Applica N risposte" del Percorso.
- UI, pannello a destra: sezione "Domande" con lo stato di ognuna. Il clic porta alla domanda
  (con il suo "Da chiarire") appena sotto l'intestazione e la fa lampeggiare.
- MCP: `read_document` restituisce `questions`; ogni domanda ha `status` (aperta, rimandata,
  da_applicare, da_correggere) e, se da applicare, `answer` con l'opzione spuntata. Le istruzioni
  del server dicono cosa fare in ogni stato. `status` e `answer` compaiono anche in `get_project`
  e `list_documents`, per ogni documento dal suo prossimo salvataggio. `answered` resta com'era.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint e build.
- Browser in locale: Requisiti Consolidati di PFS e PSW (riquadri, contatore, pannello, salto e
  lampeggio a 800px e 1440px), Architettura di PFS senza D[N] invariata.
- Parser sui quattro stati (sei casi, compreso "Altro:" con e senza testo).
- MCP di sviluppo: `read_document` su PSW e PFS restituisce stato e risposta corretti.
- Browser: clic su "copia prompt" in D4 dei Requisiti di PSW, etichetta "Prompt copiato".

## [0.20.0] 2026-11-27 — Cambio di fase con conferma e ritorno indietro (admin)

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, intestazione del progetto: "Passa alla Fase N" chiede conferma prima di cambiare fase.
- Nuovo "Torna alla Fase N-1" nell'intestazione, solo per l'admin, con conferma: nessun
  documento viene toccato, cambia solo la fase attuale e il prossimo passo.
- Percorso: quando un documento di una fase precedente non è più pronto (es. approvazione
  revocata), l'admin vede accanto all'avviso "Torna alla Fase X".
- Impostazioni › Generale: nella select "Fase corrente" le fasi precedenti sono disabilitate per
  chi non è admin.
- Database: il trigger `projects_phase_back` rifiuta il ritorno a una fase precedente a chi non è
  admin (prima lo poteva fare anche il PM dalle Impostazioni).

### Migrazioni e configurazione
- `20261127170350_phase_back_admin_only.sql` (da applicare sul cloud).

### Test eseguiti
- Typecheck, lint, build ok.
- pgTAP `project_phase.test.sql` ok (PM non torna indietro, PM va avanti, admin torna indietro).
  Gli altri test pgTAP falliscono sul DB locale per i dati in più rispetto al seed (conteggi),
  non per questa modifica.
- Browser (locale, PSW, admin): Fase 1 → "Torna alla Fase 0" con conferma; "Passa alla Fase 1"
  con Annulla (fase invariata) e conferma; avviso del Percorso con "Torna alla Fase 0" simulando
  nell'indice locale un documento di Fase 0 In corso (poi ripristinato). Non provato con un
  utente PM nel browser.

## [0.19.3] 2026-11-27 — Stessa intestazione in ogni stato del documento

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, pagina del documento: Esporta e Teams in un solo menu (Scarica PDF/Word/Markdown; Su Teams:
  Apri il PDF/Word, Vedi nei File, Pubblica o Ripubblica su Teams). Un pallino sul pulsante dice
  se il documento è su Teams (verde) o se la copia va ripubblicata.
- "Su Teams" esce dalla riga dei dati: l'intestazione ha la stessa forma In corso, Completo e
  Approvato (Cronologia · Esporta · passo del flusso · Modifica testo).

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, build ok.
- Browser (locale, PSW, admin): Kickoff Pack Approvato e pubblicato (menu con sezione Teams,
  finestra Ripubblica aperta e annullata) e Verbale In corso con la stessa intestazione.

## [0.19.2] 2026-11-27 — Intestazione del documento più ordinata

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- UI, pagina del documento: titolo e azioni sulla stessa riga (con un titolo lungo va a capo il
  titolo, non i pulsanti); tutte le azioni in un solo gruppo (Cronologia, Esporta, Segna come
  completo / Richiedi modifiche / Approva / Revoca, Pubblica su Teams, Modifica testo);
  stato, owner, scadenza, approvazione, versione e "Tutti i dettagli" su righe compatte.
  L'intestazione fissa è più bassa.
- Il titolo non si ripete nel testo quando il titolo del frontespizio aggiunge un suffisso al
  primo titolo del testo (es. "(TEST)").
- "Cos'è questo documento" nel percorso è un link discreto con icona.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, build ok.
- Browser (locale, PSW T0.1 Verbale Kickoff, utenti admin e PM): intestazione a 1600px e 768px
  senza sbordi, intestazione fissa scorrendo, indice delle sezioni ok, titolo non ripetuto.

## [0.19.1] 2026-11-27 — File bloccati da Office per il web

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **File Teams, scritture**: dopo che un file è stato aperto in Word/Excel/PowerPoint per il web,
  SharePoint lo teneva bloccato per minuti anche dopo la chiusura e ogni scrittura (edit_*,
  caricamento, eliminazione, spostamento, rinomina) riceveva 423. Ora le richieste a Graph
  mandano `Prefer: bypass-shared-lock`, come fa l'interfaccia di SharePoint: il blocco rimasto
  dopo la chiusura non ferma più le scritture; un file ancora aperto in modifica resta rifiutato.
- **MCP**: `web_url` dei file apre in sola lettura (`action=view`), così guardare un file non lo
  blocca; il messaggio del file bloccato dice di chiuderlo e che gli altri tool non aggirano il
  blocco.
- **Scheda File**: messaggio del file bloccato più chiaro.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Su PSW con `edit_word_file`: file aperto in Word per il web → 423; subito dopo la chiusura →
  salvato. Senza l'intestazione il blocco era rimasto oltre 10 minuti dopo la chiusura (non
  ripetuto come prova di controllo).
- Typecheck, lint, build.

## [0.19.0] 2026-11-27 — Novità e attività nella scheda File

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Scheda File, novità**: pallino accanto ai file aggiunti o modificati nell'ultima ora e
  alle cartelle che contengono novità dell'ultima ora (con il numero nel tooltip).
- **Scheda File, colonna Modificato** come su SharePoint: "Pochi secondi fa", "12 minuti fa",
  "3 ore fa", "Ieri alle 14:32", "Lunedì alle 09:10" nell'ultima settimana, poi "20 novembre"
  (con l'anno se diverso); data e ora complete nel tooltip (`modifiedLabel` in `src/lib/time.ts`).
  Per le cartelle data e autore sono quelli dell'ultima modifica al contenuto (sottocartelle
  comprese, dall'attività degli ultimi 30 giorni), con il nome dell'elemento nel tooltip; anche
  l'ordinamento per "Modificato" usa questa data.
- **Scheda File, vista Attività** per ogni cartella collegata (interruttore File | Attività, con
  il numero di attività degli ultimi 7 giorni): chi ha aggiunto, modificato, spostato,
  rinominato o eliminato cosa, anche direttamente da Teams/SharePoint. Raggruppata per giorno,
  con ricerca (file, cartella, persona) e filtri Tutti/Solo io, tipo di azione e periodo (oggi,
  7, 30 giorni). Ogni riga apre il file in Office web o la cartella nella vista File.
- Dati dall'API `activities` di Microsoft Graph (v1.0) sulla cartella collegata e sulle
  sottocartelle: nessuna tabella nuova, si vede solo ciò a cui l'utente ha accesso. Salvataggi
  ripetuti dello stesso file entro un'ora diventano una riga sola.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, build.
- Nel browser su PSW: vista Attività con creazioni, modifiche ed eliminazioni reali (anche di
  cartelle), filtri "Eliminati" e periodo; pallini sulle cartelle con novità e sui file aggiunti.
  Prova su PSW con un file di test creato, rinominato, spostato in `Consegne` ed eliminato:
  spostamento ("da cartella principale") ed eliminazione visibili; creazione e rinomina di un
  file poi eliminato non arrivano da Graph (l'elemento non esiste più). Paginazione di Graph
  verificata (fino a 5 pagine lette). Non provati: rinomina di un file che resta, "Solo io" con
  un secondo utente.

## [0.18.0] 2026-11-27 — Ripiego sulle skill locali per i file Teams

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **MCP, nuovi tool**: `get_project_file_link` (link temporaneo per scaricare il file originale,
  con etag) e `create_project_upload_link` (link di caricamento: con etag una nuova versione del
  file, rifiutata se nel frattempo è cambiato; senza etag un file nuovo, rifiutato se il nome
  esiste). I byte vanno e vengono con `curl` direttamente da SharePoint, senza passare dal modello.
- **MCP, istruzioni del server**: prima i tool strutturati (`read_project_file`, `edit_*`,
  `create_office_file`); se non bastano e c'è una shell, scarica, lavora con le skill locali
  (docx, pptx, xlsx, pdf) e ricarica. Senza shell lo dice all'utente.
- **AGENTS.md**: ogni modifica al server MCP alza `version` nella stessa modifica.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint, build ok.
- Su PSW, `Input cliente/T2.2 – Architettura — Portale Fornitori.docx`: download con il link,
  riga nuova nella tabella §1 in revisione con la skill docx (validazione ok), caricamento con
  etag (HTTP 200, etag 3 → 4), rilettura con `read_project_file` ok; caricamento con etag vecchio
  rifiutato (conflitto), file nuovo con nome esistente rifiutato.
- Stesso file, prima della modifica: `edit_word_file` con `find_replace`, `set_cell`,
  `insert_after` e `track_changes` (etag 2 → 3) e rilettura ok.

## [0.17.0] 2026-11-27 — Word, Excel e PowerPoint via MCP nelle cartelle Teams

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **MCP, `read_project_file`**: Word a blocchi numerati (titoli, stili, tabelle con righe e
  colonne), PowerPoint per slide (forme con id, paragrafi, note), Excel per foglio dall'API
  Workbook (celle per riga, formule, tabelle; `sheet` e `range` opzionali). Restituisce l'`etag`.
  Gli altri formati come prima.
- **MCP, nuovi tool**: `create_office_file` (.docx da Markdown, .xlsx da fogli e righe con
  formule, .pptx da scaletta con grafica di base); `edit_word_file` (sostituisci/inserisci/elimina
  blocchi, celle, trova e sostituisci; `track_changes` per le revisioni di Word a nome
  dell'utente); `edit_powerpoint_file` (testi delle forme, note, duplica/sposta/elimina slide,
  sezioni tenute in ordine); `edit_excel_file` (intervalli, formule, fogli, righe di tabella, sul
  file aperto). Word e PowerPoint si salvano solo se l'`etag` è ancora quello letto (nuova
  versione su SharePoint).
- **MCP, `copy_project_file`**: `new_name` per creare un file nuovo da uno esistente; attende la
  fine della copia e restituisce il file; rifiuta un nome già presente nella destinazione.
- Limite di Word e PowerPoint portato a 50 MB (altri formati 10 MB).
- Codice in `src/lib/office/` (pacchetti OOXML con fflate e xmldom, Excel con Graph);
  `src/lib/project-files.ts` e `src/lib/mcp/server.ts` come adapter. Export Word: costruttore
  senza frontespizio condiviso (`markdownDocx`).
- Tutto solo con la funzione Microsoft attiva (oggi solo Lorenzo in locale).

### Migrazioni e configurazione
- Nessuna migrazione. Dipendenze nuove: `@xmldom/xmldom`, `pptxgenjs`, `fflate` (prima solo
  indiretta).

### Test eseguiti
- Typecheck, lint, build.
- Moduli Office in locale (script fuori repo): .docx generato, letto, modificato in modo diretto e
  con revisioni; .pptx generato, testi/note cambiati, slide duplicata, spostata, eliminata; .xlsx
  generato con formula. Tutti aperti con LibreOffice (revisioni visibili, slide corrette) e con
  Word, PowerPoint ed Excel desktop via COM senza errori (8 revisioni riconosciute, formula
  calcolata).
- **Da fare**: prova end to end via MCP sulla cartella Teams di PSW (Excel dall'API Workbook,
  etag e conflitti, file reali con stili e logo, apertura in Office per il web).

## [0.16.0] 2026-11-27 — Esporta e Pubblica su Teams i documenti ASDP

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Documento → Esporta**: scarica il documento in PDF, Word o Markdown. PDF e Word hanno
  un'intestazione leggibile (progetto, cliente, versione, stato, approvazione) al posto del
  frontespizio YAML e la scritta "Bozza – non approvato" se il documento non è Approvato; il
  Markdown è il file sorgente così com'è. Non usa Microsoft: vale per tutti, anche sul cloud.
- **Documento Approvato → Pubblica su Teams** (solo con livello "approve", funzione Microsoft
  attiva e una cartella Teams collegata): copie nei formati scelti in `ASDP/Fase N - …/` della
  cartella del progetto, con nome stabile. Ripubblicare sostituisce i file (stesso link, versioni
  su SharePoint). Sotto il titolo, "Su Teams" con i link ai file e "Da ripubblicare" quando il
  documento è cambiato dopo la pubblicazione.
- Motore unico in `src/lib/documents/export/` (registro dei formati), pubblicazione in
  `src/lib/documents/publish.ts`, route `GET /api/documents/export`.
- **Documento → ritorno al progetto**: sopra il titolo un pulsante «← Nome progetto» al posto del
  link grigio; breadcrumb con separatori più chiari e il tipo di documento evidenziato.
- **Barra laterale → I miei progetti**: sotto «Progetti» i progetti non chiusi in cui sei nel team,
  più quello aperto, evidenziato anche dentro documenti e file; un clic porta al Percorso.
- Decisione: i documenti ASDP restano su GitLab (spostarli su SharePoint è bloccato dal GDPR,
  rompe i permessi RLS e l'evidenza delle approvazioni); su Teams vanno solo copie.

### Migrazioni e configurazione
- Migrazione `20261127114831_document_publications.sql` (tabella `document_publications`, RLS:
  lettura come l'indice, scrittura con "approve"): applicata in locale, da applicare sul cloud.
- Dipendenze nuove: `remark-rehype`, `rehype-stringify`, `docx`, `puppeteer-core`,
  `@sparticuz/chromium` (+ `@types/mdast`). PDF con Chromium headless: su Vercel quello di
  `@sparticuz/chromium` (`outputFileTracingIncludes` in `next.config.ts`), in locale il Chrome
  installato (`CHROME_PATH` per un percorso diverso).

### Test eseguiti
- Typecheck, lint, build ok; pgTAP `document_publications` 5/5.
- Esporta in locale (pm@, sandbox): T2.2 e T3.1 in PDF, Word e Markdown, risposta 200 con tipo e
  nome file giusti. Apertura dei file da verificare da Lorenzo.
- Pubblica su Teams: **non provata** (serve un Team di test).

## [0.15.0] 2026-11-27 — File Teams: sostituire con una nuova versione

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **File del progetto, Carica**: se un file scelto ha lo stesso nome di uno nella cartella, l'app
  chiede **Sostituisci** (nuova versione dello stesso file: nome e link restano, SharePoint tiene
  la precedente nella cronologia delle versioni) o **Mantieni entrambi** (copia "nome 1.docx",
  come prima). Una scelta per tutto il gruppo di file.
- **Menu ⋯ di un file → Carica nuova versione**: il file scelto dal computer sostituisce il
  contenuto; serve la stessa estensione.
- **Trascina per caricare**: i file trascinati dal computer sulla card della cartella aperta si
  caricano lì, con lo stesso flusso di Carica (avanzamento, Sostituisci / Mantieni entrambi).
  Mentre si trascina, la card mostra un overlay con la cartella di destinazione ("Trascina qui",
  poi "Rilascia per caricare"); fuori dalla card il rilascio è bloccato. Le cartelle trascinate
  sono saltate con un avviso. Non attivo nei risultati di ricerca.
- **Menu ⋯ di un file → Cronologia versioni**: pannello laterale con le versioni del file come su
  SharePoint (numero, autore, ora, dimensione), raggruppate per giorno; l'attuale si apre in
  Office web, le precedenti si scaricano. Solo consultazione. Graph: `listVersions`, `downloadUrl`
  con la versione, azione `fileVersions` (controlla con `itemInFolder`); componente shadcn `Sheet`.
- **Tasto destro su un file o una cartella**: menu come su SharePoint con Apri (file in Office web,
  cartella nella card), Scarica e Copia link (solo file) e le stesse azioni del ⋯. Le voci sono
  definite una volta e condivise tra i due menu (`ItemRow` in `file-manager.tsx`); componente
  shadcn `ContextMenu`. Agisce sull'elemento cliccato, non sulla selezione.
- Graph: `createUploadSession` con `conflictBehavior` `rename` o `replace`; nuova azione
  `startNewVersion` (controlla con `itemInFolder` che il file sia nella cartella collegata).
- Il tool MCP di caricamento non cambia (con un nome già presente fallisce).

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- Typecheck, lint e build ok (il lint globale falliva per i file generati nel worktree
  `microsoft-registration-integration-6c1a37`, rimosso perché già in `master`).
- Non provato nel browser con SharePoint: da provare su una cartella di test.
- Trascinamento: overlay provato nel browser con eventi simulati (entrata nella finestra, sopra la
  card, uscita); rilascio reale dal computer e caricamento non provati.
- Cronologia versioni: provata nel browser su un .docx reale di PFS (10 versioni, confrontabili
  con SharePoint); "Scarica" di una versione vecchia risponde col redirect di Graph.
- Tasto destro: provato nel browser su file e cartella di PFS (menu, Cronologia versioni, Apri
  cartella) e il ⋯ ancora funzionante; Rinomina, Sposta, Elimina dal menu non eseguiti (Team reale).

## [0.14.0] 2026-11-26 — Percorso: stati, domande D[N] e attività recente

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Scheda Percorso, righe dei documenti**: owner e scadenza (rossa se passata e il documento non è
  pronto), numero di domande D[N] aperte e con risposta da applicare, badge "Modifiche richieste"
  (motivo al passaggio del mouse).
- **Domande D[N]** sotto la riga del documento ("Vedi le domande"): aperte o con risposta, e
  "Applica le risposte" che copia la richiesta per rilanciare la skill in aggiornamento. Nella T1.4
  le D[N] copiate dal consolidato si mostrano come "punti aperti dal consolidato", senza pulsante:
  si rispondono nei Requisiti Consolidati.
- **Modifiche richieste**: se il documento del Prossimo passo è stato rimandato, il motivo del
  revisore compare nella card.
- **Attività recente** nella colonna destra: ultimi salvataggi dei documenti (chi, cosa, quando,
  "con Claude" se via MCP), con la stessa visibilità dei documenti.
- Indice: le D[N] si ricavano dal testo (`src/lib/questions.ts`) a ogni indicizzazione e salvataggio.
  Ogni commit di app e MCP finisce in `document_events`; il webhook GitLab registra i push diretti
  (commit senza trailer `Via:`).
- Guida, "Rispondere alle domande D[N]": dice dove si vedono le domande nell'app.
- **MCP**: `get_project` dà anche descrizione e date, skill e `per_feature` per ogni tipo, `next_step`
  (il prossimo passo come nella mappa, con la skill) e `behind` (passi arretrati); per ogni documento
  owner, scadenza, domande D[N] e `changes_requested`. `list_projects` dà descrizione e date.
  `list_documents` ha gli stessi dati dei documenti. `list_versions` dà il messaggio completo del
  commit (es. il motivo di una richiesta di modifiche). Nuovo tool `list_activity` (ultimi
  salvataggi del progetto). Istruzioni del server aggiornate. Il calcolo dei passi è in
  `src/lib/project-steps.ts`, usato dalla mappa e dall'MCP.
- **Progetti, colonna Team** (prima "Persone"): PM e TL per nome, numero di persone e i tuoi
  ruoli ("Tu: Designer"); al passaggio del mouse tutto il team con i ruoli. Prima mostrava solo il
  PM e i tuoi ruoli come badge senza etichetta.

### Migrazioni e configurazione
- `20261126224116_percorso_activity.sql`: colonna `documents.questions`, tabella
  `document_events` con RLS (lettura come `documents`, inserimento con "edit" sul tipo). Da
  applicare sul cloud; dopo, "Reindicizza" sui progetti per riempire le domande. L'attività parte
  dai salvataggi successivi alla migrazione.

### Test eseguiti
- Typecheck, lint, build ok.
- pgTAP: `document_events.test.sql` 5/5; gli altri fallimenti (7) sono quelli già noti dei dati
  locali in più rispetto al seed.
- Parser D[N] su casi di prova: nessuna casella, "Da decidere", "Altro" vuoto e più caselle →
  aperta; opzione o "Altro" con testo → con risposta.
- Browser con `pm@asdp.test` su PFS (sandbox): owner e scadenza nelle righe,
  "Richiedi modifiche" sul T3.1 → badge e voce in Attività, poi riportato a Completo; riquadro D[N]
  con dati simulati nell'indice locale (azzerati da Reindicizza).
- Webhook locale con push simulato: commit diretto registrato come "git", commit con `Via: app`
  saltato.
- MCP locale (`admin@asdp.test`): `create_document` di un P1.3 di prova con D[N] su PFS (indice e
  Attività "via mcp" ok); `get_project`, `list_documents`, `list_activity`, `list_versions`: prossimo
  passo e arretrati uguali alla mappa, motivo della richiesta di modifiche in `list_versions`.

## [0.13.0] 2026-11-26 — Nuovo progetto a passi, portafoglio progetti e file in blocco

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Nuovo progetto a passi**: Progetto → Repository → Persone e Teams → Riepilogo, con riepilogo
  dal vivo a destra (da `lg`). Alla creazione si scelgono anche descrizione e date, repo FE/BE
  (nessuna, nuova o esistente), PM/TL e il Team per il canale. Descrizione e date si modificano in
  Impostazioni › Generale.
- **Pagina Progetti come portafoglio**: colonne Progetto (cliente · natura), Stato, Fase con barra
  "pronti/attesi", Attenzione (scaduti, in approvazione, manca PM/TL, Setup per admin/PM),
  Persone, Fine (rossa se passata). Ricerca, filtro stato (default Attivi), "Solo i miei",
  ordinamento, riga cliccabile, filtri nell'URL; titolo e filtri sticky, tabella con intestazione
  fissa. Calcolo dell'avanzamento in `src/lib/phase-progress.ts`, condiviso con la mappa.
- **Pagina del progetto**: intestazione e schede sticky; la colonna destra (da `xl`) si ancora
  sotto.
- **Scheda File**: tabella con altezza limitata e intestazione fissa; selezione multipla con
  checkbox (seleziona tutto, Maiuscolo+clic per un intervallo) e barra di gruppo con Sposta ed
  Elimina su più elementi (max 100, errori parziali riportati). Ricerca mentre si digita
  (debounce 300 ms, minimo 2 caratteri) e solo sui nomi dei file (Graph `search` è full-text).

### Migrazioni e configurazione
- `20261126211145_project_details.sql`: colonne `description`, `start_date`, `end_date` su
  `projects` (con controllo fine ≥ inizio). Applicata in locale, da applicare sul cloud.

### Test eseguiti
- `tsc --noEmit`, `lint`, `build` ok.
- Nuovo progetto a passi provato in locale con admin (evolutiva con BE esistente e PM/TL).
  Pagina Progetti provata nel browser con admin (filtri, ordinamento, ritorno indietro).
- Non provati: "Crea su GitLab" dal wizard, canale Teams (serve un Team di test), azioni di gruppo
  sui file e ricerca con un account Microsoft reale, viste con `pm@`/`tl@`. pgTAP non rilanciato:
  7 test falliscono per i dati locali in più rispetto al seed (serve un `db reset`).

## [0.12.0] 2026-11-26 — Creazione guidata del progetto e preparazione dell'area di lavoro

**Autore**: Lorenzo Belli con Claude Code

### Cosa è cambiato
- **Nuovo progetto**: form in tre sezioni (progetto, repository, dopo la creazione), codice
  suggerito dal nome. Con "Crea su GitLab" l'app crea il gruppo del progetto sotto
  `GITLAB_PROJECTS_GROUP` con la repo documenti `adsp` (README con le cartelle del framework) e,
  a scelta, `fe` e `be` vuote, registrate come repo di codice; poi webhook. "Collega una repo
  esistente" resta come prima.
- **Pagina del progetto**: scheda "Prepara l'area di lavoro" per admin e PM con i passi mancanti
  (repo documenti, repo di codice, canale Teams, PM e TL, collegamento di Claude con i comandi di
  clone per il TL, primo passo Kickoff). Ogni passo è idempotente; la scheda sparisce quando è
  tutto pronto e, dopo la Fase 0, compare solo se manca la repo documenti. Repo su GitLab solo
  dall'admin; una repo documenti già collegata non si cambia, e non si collega da qui una repo
  che ha già dei file o che è di un altro progetto.
- **Teams** (solo con `MICROSOFT_CLIENT_ID`): nella pagina di collegamento, scelto il Team,
  "Crea il canale del progetto" crea (o riusa) il canale, le cartelle Input cliente, Verbali e
  trascrizioni, Governance, Consegne e lo collega; poi "Gestisci team" si apre con i membri del
  Team che hanno un account nell'app.
- **MCP**: `get_project` restituisce `setup` (`teams_folder`, `missing`); le istruzioni del server
  dicono di segnalare all'utente la repo documenti mancante (l'unico passo che blocca il
  salvataggio) e di citare gli altri solo se servono.
- **Repo per numero**: le repo GitLab si identificano dal numero (`gitlab_project_id`), che non
  cambia se la repo viene spostata o rinominata. Il percorso resta per i link: "Reindicizza" lo
  riallinea da GitLab, per la repo documenti e per le repo di codice, e compila il numero dei
  progetti esistenti. Il webhook riconosce la repo dal numero (dal percorso solo se il numero
  manca). Le repo create dall'app salvano subito il numero.
- **Modifica progetto**: admin e PM possono cambiare la repo documenti. L'app la verifica su
  GitLab (repo, branch, non già di un altro progetto), ricrea il webhook e reindicizza; il
  webhook sulla repo vecchia va tolto a mano.
- **Pagina del progetto a schede**: intestazione compatta con le schede Percorso, File e
  Impostazioni (URL `/progetti/[id]`, `/file`, `/impostazioni`). In Percorso la mappa sta al centro
  e una colonna destra (da 1280 px; sotto, una riga da tre) mostra area di lavoro (solo passi aperti),
  team e collegamenti. Le modifiche (dati del progetto, che prima erano nel dialog Modifica, team,
  repository, cartelle Teams) sono tutte in Impostazioni. File mostra solo i file.
- **Percorso come timeline**: tutte le fasi in un elenco, chiuse quelle complete (con i pallini di
  stato dei documenti), aperte le altre; niente più caselle da selezionare. "Copia prompt per
  Claude" nel Prossimo passo e sulle righe da creare (richiesta pronta con progetto, skill e
  connettore; se il browser non permette gli appunti il prompt si apre per copiarlo a mano).
  L'avviso dei documenti arretrati apre la prima fase da finire; `/` porta sulla ricerca;
  Reindicizza è nel menu ⋯ accanto al nome del progetto.
- **MCP, file Teams del progetto** (solo con `MICROSOFT_CLIENT_ID`, oggi solo in locale): nuovi tool
  `list_project_files`, `search_project_files`, `read_project_file` (testo; PDF e Office estratti
  come testo), `create_project_folder`, `upload_project_file` (solo file di testo, non
  sovrascrive), `move_project_file` (anche rinomina), `copy_project_file`, `delete_project_file`
  (cestino SharePoint). Agiscono con l'account Microsoft collegato dall'utente nell'app e solo
  dentro le cartelle collegate al progetto (percorsi relativi, `..` rifiutato). `get_project.setup`
  restituisce anche `teams_folders` (etichetta, link, sottocartelle base); le istruzioni del server
  dicono dove cercare gli input del cliente e di spostare o eliminare solo su richiesta esplicita.
  Servizio in `src/lib/project-files.ts`; nuova dipendenza `unpdf`.
- **Prompt con le cartelle Teams**: con una cartella Teams collegata, "Copia prompt" di Kickoff
  Pack, Verbale Kickoff e Requisiti Consolidati indica a Claude le cartelle da leggere (Input
  cliente; Verbali e trascrizioni; entrambe).
- **Suggerimenti delle repo**: nei campi del percorso GitLab (Nuovo progetto, Impostazioni ›
  Generale, aggiunta di una repo di codice) mentre scrivi compaiono le repo che l'app vede
  (ricerca di GitLab). Resta possibile scrivere il percorso a mano.
- **Indice**: una repo documenti senza la cartella `asdp/` vale come vuota (prima Reindicizza dava
  errore); repo o branch inesistenti restano un errore.
- **Guida**: sezione "Creare e preparare un progetto" in "Come si usa questa app".

### Migrazioni e configurazione
- `20261126190851_gitlab_project_id.sql`: colonna `gitlab_project_id` su `projects` e
  `project_repositories`. Da applicare sul cloud, poi "Reindicizza" sui progetti esistenti.
- Nuova variabile `GITLAB_PROJECTS_GROUP` (gruppo padre GitLab). Il token GitLab deve poter creare
  sottogruppi e project sotto quel gruppo. Senza variabile si può solo collegare una repo esistente.

### Test eseguiti
- `tsc --noEmit`, `lint`, `build` ok; `supabase test db` 52/52.
- Repo per numero: Reindicizza su PFS (sandbox spostata in `asdp-sandbox/sandbox-test`) → numero
  946 salvato, 4 documenti; su PSW → 952 per adsp, 953 e 954 per fe e be. Nel dialog un percorso
  inesistente viene rifiutato con "Repo non trovata su GitLab o non accessibile all'app".
- Schede: provate con build di produzione su `localhost:4102` (admin) a 1440 e 1100 px su PSW
  (Fase 0, area di lavoro 3/5) e PFS (Fase 2, senza area di lavoro): scheda attiva, File,
  Impostazioni; la pagina documento resta senza schede. Non provate con `pm@` e `tl@`.
- In locale con `admin@asdp.test` e gruppo padre di test `asdp-sandbox`: creato il progetto PSW
  con fe e be. Su GitLab ci sono `asdp-sandbox/psw/{adsp,fe,be}` privati su `main`, il README con
  autore l'utente e le repo collegate nell'app. Scheda con i passi 1–2 fatti; Reindicizza su repo
  senza `asdp/` → 0 file, nessun errore. Scheda assente su PFS (Fase 2, repo collegata), presente
  su APA (Fase 1, senza repo).
- Non provati: creazione del canale Teams e proposta dei membri (serve un Team di test; la pagina
  di collegamento restava su "Caricamento…" anche con il codice di prima), vista con `pm@`/`tl@`,
  `get_project` via MCP.

## [0.11.1] 2026-11-26 — Permessi delle funzioni security definer

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **Database**: le funzioni helper della RLS (`is_admin`, `is_project_member`, `has_project_role`,
  `shares_project_with`, `is_any_project_pm`, `document_level`) si possono eseguire solo da
  utenti autenticati, non più da `anon`; le funzioni di trigger (`handle_new_user`,
  `handle_user_invited`, `handle_user_sign_in`, `sync_user_ban`) da nessun ruolo dell'API.
  Risolve gli avvisi dell'advisor di sicurezza di Supabase.

### Migrazioni e configurazione
- `20261126161428_security_definer_execute.sql`: da applicare sul cloud
  (`supabase db push --remote`).

### Test eseguiti
- `supabase test db`: 7 file, 52 test, tutti verdi (nuovo `security_definer_execute.test.sql`).
- Trigger su `auth.users` come `supabase_auth_admin`: il profilo viene creato.
- Typecheck, lint, build.

## [0.11.0] 2026-11-26 — Gestione dei file di progetto (7b)

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **UI, progetto**: nella card File di progetto **Carica** (più file insieme, con avanzamento) e
  **Nuova cartella**; su ogni file e cartella il menu "…" con **Rinomina**, **Sposta** (scelta
  della cartella di destinazione navigando) ed **Elimina** (nel cestino del sito SharePoint).
- **Microsoft Graph**: si agisce come l'utente, quindi SharePoint decide chi può scrivere; l'app
  limita il dove: solo dentro la cartella collegata al progetto (ogni elemento è riletto e
  controllato). Il caricamento usa una sessione di Graph: i byte vanno dal browser direttamente
  a SharePoint, senza passare dall'app. Con un nome già presente SharePoint crea una copia
  rinominata, non sovrascrive.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, build; nel browser in locale: barra e dialoghi nella card.

## [0.10.1] 2026-11-26 — Account Microsoft nella card, via la pagina di prova

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **UI**: tolte la pagina di prova `/file-microsoft` e la voce "File Microsoft" (WIP) del menu.
  I file si vedono ora solo nel progetto, e solo quelli delle cartelle collegate.
- **UI, progetto**: in fondo alla card File di progetto compare "Microsoft: nome · **Scollega**",
  anche quando Microsoft dà errore. Scollega cancella il token salvato dall'app; non lo revoca su
  Microsoft (il consenso si toglie da myapps.microsoft.com o lo toglie l'IT).
- Il login Microsoft senza pagina di ritorno porta a `/progetti`.
- PATCH e non MINOR: chiude una prova e completa il collegamento che c'era già.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- Typecheck, lint, build; nel browser in locale: menu senza voce, `/file-microsoft` 404, riga
  dell'account nella card, Scollega.

## [0.10.0] 2026-11-26 — File di progetto da Teams nella pagina del progetto

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **UI, progetto**: card **File di progetto** (milestone 7a, sola lettura). Mostra le cartelle
  Teams/SharePoint collegate al progetto come schede: percorso navigabile, ricerca nella cartella
  e nelle sottocartelle, colonne Nome / Modificato da / Modificato / Dimensione, icone per tipo,
  apertura in Office per il web, **Scarica**, **Copia link**, **Apri in SharePoint**. Senza
  account Microsoft collegato propone "Collega account Microsoft"; un errore di Microsoft resta
  nella card e non blocca la pagina.
- **UI, collegamento**: pagina **Collega una cartella di Teams** (PM e admin): Team → canale
  (anche privati e condivisi) → sottocartella, con un nome nel progetto. **Scollega** toglie la
  cartella dal progetto senza toccare Teams.
- **Microsoft Graph**: i token chiedono `.default`, cioè i permessi approvati dall'IT; la ricerca
  tiene solo i file dentro la cartella collegata (SharePoint cerca in tutta la raccolta); il login
  torna alla pagina di partenza (`next`, solo percorsi interni).
- Tutto resta visibile solo dove c'è `MICROSOFT_CLIENT_ID` (oggi solo in locale).

### Migrazioni e configurazione
- Migrazione `20261126153839_project_file_locations.sql`: cartelle collegate al progetto (le
  vedono i membri, le cambiano PM e admin, via RLS).

### Test eseguiti
- Typecheck, lint, build; test RLS pgTAP (`project_file_locations.test.sql` compreso).
- In locale con un account DST reale: collegamento Team → canale → cartella, card con le
  cartelle, sottocartella e percorso, ricerca con colonna Cartella, download (redirect al file).

## [0.9.0] 2026-11-26 — Pagina del progetto più chiara e modificabile

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **Intestazione del progetto**: sotto il nome cliente, natura, fase corrente (con nome) e
  versione del framework; pulsante "Modifica" per admin e PM.
- **Modifica progetto** (nuova): nome, cliente, natura, stato, fase corrente e versione del
  framework si cambiano da un dialog (prima non si potevano cambiare dall'app). Repo documenti,
  branch e cartella restano fissi.
- **Passa alla fase successiva**: quando tutti i documenti della fase corrente sono Completo o
  Approvato, admin e PM vedono "Passa alla Fase N+1" nell'intestazione.
- **Team**: elenco delle persone con i ruoli per tutti; la matrice dei ruoli si apre da
  "Gestisci team" (admin e PM). Avviso compatto se manca PM o TL.
- **Repository**: una card con la repo documenti (percorso, branch, cartella) e le repo di
  codice, con link a GitLab; "Collega repository" in un dialog. Al collegamento l'app controlla
  su GitLab che repo e branch esistano e, se non li trova, avvisa senza bloccare.
- Tolta la card "Dati del progetto": i dati sono ora nell'intestazione e nella card Repository.
  Team e Repository affiancati sotto il Percorso ASDP, che resta invariato.

### Migrazioni e configurazione
- Nessuna (la RLS `projects_update` permetteva già la modifica ad admin e PM).

### Test eseguiti
- `tsc --noEmit`, `pnpm lint`, `pnpm build`: ok.
- In locale (seed, utente PM su PFS): Modifica → Fase 3 → intestazione e prossimo passo
  aggiornati, compare "Passa alla Fase 4"; clic → Fase 4; riportato a Fase 2. Collegata una repo
  inesistente con GitLab non raggiungibile → salvata con avviso entro 5 s, poi scollegata.
  "Gestisci team" → Salva senza modifiche → il dialog si chiude.
- Non provati: utente senza ruolo PM (solo lettura) e link a GitLab (GitLab non raggiungibile).

## [0.8.1] 2026-11-26 — Prova nascosta del collegamento Microsoft

**Autore**: Lorenzo Belli

PATCH e non MINOR: la funzione è nascosta (fuori dal menu e disattivata senza variabili), nessun
cambiamento visibile per gli utenti.

### Cosa è cambiato
- **Microsoft Graph** (milestone 7, in sospeso per il consenso dell'IT): "Collega account
  Microsoft" con OAuth (state e PKCE) e pagina di prova `/file-microsoft`, che mostra i Team
  dell'utente e i file dei canali in sola lettura e li apre in Office per il web.
  Pagina e route rispondono 404 se manca `MICROSOFT_CLIENT_ID`.

### Migrazioni e configurazione
- Migrazione `20261125231607_microsoft_accounts.sql`: tabella `microsoft_accounts` (refresh
  token per utente, RLS solo la propria riga).
- Variabili facoltative `MICROSOFT_TENANT_ID`, `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`
  (oggi solo in `.env.local`; sul cloud non vanno messe finché la funzione è in sospeso).

### Test eseguiti
- Typecheck, lint, build.
- Test RLS pgTAP (`supabase test db`), compreso `microsoft_accounts.test.sql`.
- In locale: la pagina mostra "Collega account Microsoft" e Microsoft accetta la richiesta di
  login; con l'account DST compare "L'approvazione è necessaria" (consenso dell'IT da chiedere).
- Senza `MICROSOFT_CLIENT_ID`: `/file-microsoft` e `/api/microsoft/login` rispondono 404.

## [0.8.0] 2026-11-25 — Approvazioni più funzionali

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **UI, Approvazioni**: due schede.
  - **Da approvare**: documenti divisi per progetto (in alto i progetti con scaduti o attese più
    lunghe), filtri per progetto e gate, ordinamento per attesa, scadenza o tipo. Ogni riga:
    gate, da quanti giorni aspetta (da `completato_il`, altrimenti dall'ultimo salvataggio),
    scadenza in rosso se passata, autore, pulsante **Rivedi**. Analisi Tecnica e Piano di lavoro
    della stessa Feature, entrambi Completo, su una riga sola (G2).
  - **Approvati**: ultimi 30 giorni, con chi ha approvato, data e versione.
- **UI**: numero dei documenti da approvare accanto alla voce **Approvazioni** del menu.
- **UI**: dopo **Approva** o **Richiedi modifiche**, la pagina del documento propone il prossimo
  documento da approvare (o dice che la coda è vuota).
- **Documenti**: `listApproved` nel service layer; `featureOf` spostato in `src/lib/features.ts`.
- **Guida**, `TODO.md`, ARCHITETTURA: confine tra Approvazioni (decisioni di gate) e la futura
  Dashboard (panoramica personale).

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build`: ok.
- In locale sulla sandbox: come TL coda con il solo T2.2 e badge 1; come admin due documenti,
  badge 2, filtro per gate, Approva sul T2.2 → proposto il Risk Register, Richiedi modifiche sul
  Risk Register → "Non hai altri documenti da approvare" e badge sparito; scheda Approvati con
  T2.2 e Verbale kickoff.
- Non provato: riga unica del G2 (nessun T4.2/T4.3-INDEX sulla sandbox).

## [0.7.0] 2026-11-25 — Coda delle approvazioni

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **UI**: la voce **Approvazioni** del menu non è più un segnaposto. Elenca i documenti Completo
  che l'utente può approvare, in tutti i suoi progetti: titolo con link al documento, progetto,
  gate, autore, data di completamento.
- **Documenti**: `listToApprove` nel service layer (indice filtrato dalla RLS, tenuti i documenti
  dove l'utente ha "approve").
- **Guida**: Gate e Come usare l'app citano la coda.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build`: ok.
- In locale come `tl@asdp.test`: il T2.2 Completo di Portale Fornitori compare con link e gate.
- Non provato: utente senza "approve" (coda vuota).

## [0.6.0] 2026-11-25 — Flusso di approvazione manuale

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **UI**: nella pagina del documento, accanto a **Tutti i dettagli**, i pulsanti del flusso di
  approvazione. Completo vale come "in approvazione".
  - **Segna come completo** (chi ha Modifica, da Da fare o In corso; valorizza `completato_il`).
  - **Approva** (chi ha Approva, da Completo): finestra con il gate del tipo di documento e la sua
    checklist obbligatoria; scrive `stato`, `approvato_da` (nome e ruolo), `approvato_il`,
    `versione_approvata`, `gate` ed `evidenza_approvazione` (di default `commit <id>`; per T1.4
    obbligatoria e scritta, è l'approvazione del PO cliente). Il commit elenca le voci spuntate.
  - **Richiedi modifiche** (da Completo) e **Revoca approvazione** (da Approvato): stato In corso,
    motivo obbligatorio nel messaggio di commit; la revoca svuota i dati di approvazione.
  - Sotto il titolo, per un documento Completo, "In attesa di" e l'approvatore.
  - Nell'editor di un documento Approvato, avviso che salvando torna In corso.
- **Documenti**: `saveDocument` applica la regola GUIDA-FRONT: se il testo di un documento
  Approvato cambia, il salvataggio lo riporta In corso e svuota i dati di approvazione (app e MCP,
  istruzioni MCP aggiornate). Nuovo `changeApproval` nel service layer; gate e checklist in
  `src/lib/gates.ts`; scrittura del frontespizio che conserva i commenti in
  `src/lib/front-matter.ts`, condivisa con «Tutti i dettagli».
- **Fix**: compilando un campo vuoto con commento (es. `gate:   # ...`) il valore non resta più
  attaccato al `#`.
- **Guida**: Gate, Stati e frontespizio, Come usare l'app aggiornate. Componente Textarea di
  shadcn aggiunto (non descritto in DESIGN.md).

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build`: ok.
- In locale sulla sandbox GitLab, come `tl@asdp.test` su T2.2: revoca → segna come completo →
  approva (pulsante disabilitato finché la checklist non è completa) → modifica del testo
  (torna In corso, dati di approvazione svuotati) → richiedi modifiche. Frontespizio e messaggi
  di commit controllati su GitLab. Come `pm@asdp.test` (solo lettura su T2.2) nessun pulsante.
- Non provati: MCP `update_document` su un Approvato, evidenza obbligatoria di T1.4.

## [0.5.0] 2026-11-25 — Approvazione da «Tutti i dettagli»

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **UI**: in **Tutti i dettagli** chi ha il permesso Approva sul tipo di documento può scegliere
  lo stato **Approvato** e compilare Approvato da, Approvato il (con selettore data), Versione
  approvata ed Evidenza approvazione; può anche cambiare lo stato di un documento già Approvato.
  Per chi ha solo Modifica non cambia nulla: quei campi restano in sola lettura. Il controllo
  lato server (`saveDocument`) c'era già.
- **Guida**: pagine Stati e frontespizio, Gate e Come usare l'app allineate.

### Migrazioni e configurazione
- Nessuna

### Test eseguiti
- `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build`: ok.
- Prova nel browser con utenti approvatore e non approvatore: non fatta.

## [0.4.1] 2026-11-25 — Caselle spuntabili nell'editor visuale

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **UI**: in **Modifica testo** le voci `- [ ]` / `- [x]` (le opzioni delle domande D[N])
  mostrano una casella che si spunta con un clic, come in Notion o Typora. Invio su una voce con
  casella ne crea un'altra; Annulla annulla anche la spunta. Gli altri elenchi non cambiano.
  La casella ha lo stesso aspetto del Checkbox dell'app (bordo, sfondo e spunta con i token).
- **UI**: al salvataggio la riga `Altro: ___________` non diventa più `Altro: \_\_\_…`.
- **UI**: "In questa pagina" (documenti e Guida) evidenzia la sezione come nelle documentazioni:
  l'ultimo titolo salito sopra una linea sotto l'intestazione; negli ultimi pixel di scorrimento
  la linea scende fino al fondo dello schermo, così anche gli ultimi titoli si accendono uno alla
  volta, in ordine. Un clic su una voce la evidenzia finché non si scorre di nuovo. Prima a fine
  pagina restava ferma su una sezione precedente, perché gli ultimi titoli non arrivavano mai
  nella fascia in alto.
- **UI**: la barra laterale dell'app resta ferma mentre si scorre la pagina (prima scorreva via
  con il contenuto). In Modifica testo la barra dei pulsanti resta ancorata sotto l'intestazione
  del documento (prima la card con `overflow-hidden` la portava via).
- **Guida**: Rispondere alle domande D[N] dice che la casella si spunta anche da Modifica testo.
  PATCH: toglie un limite dichiarato nella Guida, senza nuove API.

### Migrazioni e configurazione
- Nessuna.

### Test eseguiti
- `tsc`, lint, build.
- In locale sulla T1.4 della sandbox (senza salvare): caselle visibili, spunta e Annulla, nella
  bozza solo la riga spuntata passa a `- [x]` e la lunghezza del testo resta uguale, `___` non
  viene più scappato, Invio crea una nuova casella, gli elenchi puntati restano uguali.
- Indice sull'Architettura della sandbox: scorrendo dall'alto al fondo a passi di 10–30 px le
  sezioni si accendono tutte in ordine (1 → 9, ADR-001 compreso); il clic su "8. Rischi tecnici"
  la evidenzia anche a fine pagina, la rotella torna a seguire lo scorrimento.
- A fine pagina la barra laterale dell'app resta visibile; in Modifica testo la barra dei
  pulsanti resta a filo sotto l'intestazione mentre si scorre.

## [0.4.0] 2026-11-25 — Creazione dei documenti dal connettore

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **MCP**: nuovo tool `create_document` (progetto, percorso, testo, messaggio facoltativo). Crea
  il file nella repo documenti con un commit a nome dell'utente (`Via: mcp`) e lo aggiunge
  subito all'indice. Il tipo si ricava come nell'indice (nome file, `template_origine`,
  cartella); serve il permesso di modifica su quel tipo. Rifiuta percorsi fuori da `docs_root` o
  non `.md`/`.csv`, tipi non riconosciuti, file già esistenti (rimanda a `update_document`) e,
  per chi non approva, documenti già Approvati o con i campi di approvazione pieni. I template
  restano nel plugin `asdp`.
- **MCP**: le istruzioni del server dicono di leggere e salvare di norma dal server quando una
  skill ASDP scrive un file `asdp/...`; su file locale solo se lo chiede l'utente o se la
  cartella è un clone della repo documenti (poi il push e l'indicizzazione).
- **Guida**: Collegare Claude descrive Claude Desktop (Cowork o chat) con il plugin `asdp`, che
  porta skill e connettore; Lanciare una skill e Aggiornare un documento dicono che con il
  connettore il documento, nuovo o esistente, di norma finisce nell'app, e che resta possibile
  lavorare sui file con il push e la reindicizzazione.

### Migrazioni e configurazione
- `20261125211201_document_create.sql`: chi ha il permesso di modifica su un tipo può inserire la
  riga d'indice di quel tipo (prima solo PM e admin). Da applicare sul cloud con
  `pnpm exec supabase db push --remote`.
- Va insieme al plugin `asdp` 0.15.0 (skill che salvano dal connettore).

### Test eseguiti
- `tsc`, lint, build; `supabase test db` (37 test, nuovo `document_create.test.sql`).
- In locale via MCP HTTP sulla sandbox: creazione da PM (commit "Crea …", in indice e in
  Cronologia), rifiuto per chi ha solo la lettura, per un non membro, per un percorso fuori,
  un tipo ignoto, un file esistente e, da TL con solo modifica su T0.1a, per un documento
  Approvato. File di prova poi rimossi dalla sandbox.
- Non provato: Cowork e chat di Claude Desktop con il plugin (serve il cloud di test).

## [0.3.0] 2026-11-26 — Guida al framework

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **Guida** (nuova voce della barra laterale, al posto di "Libreria framework"): 27 pagine in
  stile documentazione, con indice a sinistra, "In questa pagina" a destra e
  Precedente/Successivo. Sezioni: Inizia qui (cos'è ASDP, come si usa l'app, il percorso), le
  5 fasi, una pagina per ogni documento (con riquadro Fase, Chi scrive, Chi approva, Input,
  Skill, Output), Lavorare con Claude (collegare Claude, lanciare una skill, domande D[N],
  aggiornare un documento), Riferimento (ruoli, stati e frontespizio, gate, glossario). Dove la
  Guida del framework e le skill divergono, le pagine descrivono il funzionamento con le skill e
  lo segnalano in una nota.
- **Pagina progetto**: "Come si fa" accanto alla skill nel prossimo passo e nei documenti da
  creare; "Cosa si fa in questa fase" sopra l'elenco della fase.
- **Documento**: "Cos'è questo documento" nel percorso in alto.
- Roadmap "usare il framework al meglio" in `docs/STATO.md` e `docs/ARCHITETTURA.md`.

### Migrazioni e configurazione
- Nessuna. I testi sono in `src/content/guida/`, il registro delle pagine in `src/lib/guida.ts`.

### Test eseguiti
- `tsc --noEmit`, `lint`, `build` ok; le 27 pagine della guida sono prerenderizzate.
- Browser in locale: navigazione tra le pagine con l'indice "In questa pagina" aggiornato, link
  "Come si fa" dalla mappa del progetto PFS, link interni dei testi tutti verso pagine esistenti.

## [0.2.0] 2026-11-25 — Mappa del progetto e documento in vista unica

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **Pagina progetto**: in cima c'è la mappa del percorso ASDP per fasi 0–4. Mostra i documenti
  attesi, anche quelli ancora da creare (con la skill che li produce), lo stato e il prossimo
  passo. Si possono filtrare. "Reindicizza" ora sta nel menu `⋯`.
- **Documento**: lettura, modifica e versioni stanno nella stessa pagina. Le pagine separate
  "Modifica" e "Versioni" non ci sono più.
  - Editor visuale (Milkdown) con una barra essenziale.
  - Salvando si riscrivono solo i blocchi cambiati: le parti non toccate restano identiche nel
    commit, compresi commenti, tabelle e domande D[N].
  - Layout a tre colonne, come GitBook e Confluence:
    - a sinistra l'albero dei documenti del progetto per fase, con pallino di stato e i
      documenti ancora da creare in grigio;
    - al centro il testo;
    - a destra «In questa pagina», l'indice delle sezioni che evidenzia quella corrente.
  - Intestazione fissa con percorso (progetto › fase › tipo), titolo mostrato una volta sola e
    una riga con stato, versione, autore e ultimo aggiornamento.
  - Sotto il titolo, sempre visibili: stato, owner, scadenza (in rosso se scaduta) e
    approvazione.
  - «Tutti i dettagli» apre una finestra con il frontespizio completo, a schede per tema (stato e
    date, responsabilità, approvazione, identità, dati tecnici), etichette in italiano e campi data.
    Ha un «Salva» suo che cambia solo il frontespizio, senza entrare in modifica del testo. Un
    campo svuotato diventa `null`, come nei template.
  - Pannello «Cronologia» con le versioni; cliccandone una, il diff compare al posto del testo.
- **Modifiche non salvate**: indicatore e conferma prima di uscire dalla pagina. La bozza resta
  nel browser e si può riprendere. Se qualcuno ha salvato nel frattempo, si apre la versione
  nuova e a fianco compaiono le parti cambiate nella bozza, da riportare: le modifiche degli altri
  non vengono cancellate.
- Il messaggio di commit diventa una "nota sulla modifica" facoltativa.

### Migrazioni e configurazione
- Nessuna migrazione.
- Dipendenze aggiunte: `@milkdown/kit`, `unified`, `remark-parse`.
- Dipendenze tolte: `@uiw/react-codemirror`, `@codemirror/lang-markdown`.

### Test eseguiti
- Round-trip dell'editor su 24 documenti (template delle skill `asdp` e output reali delle
  skill):
  - senza modifiche, 24/24 identici al byte;
  - con una modifica, 24/24 con diff limitato al blocco toccato.
- In locale con `pm@asdp.test` sul progetto Portale Fornitori (sandbox GitLab):
  - mappa del progetto;
  - modifica e salvataggio del T1.4: diff di una riga, tabella intatta;
  - conferma all'uscita con modifiche;
  - bozza ripresa dopo l'uscita e salvata, con la sandbox riportata al testo di partenza;
  - conflitto con due schede: salvataggio rifiutato, bozza conservata, versione nuova con le
    proprie modifiche a fianco, quelle dell'altra scheda intatte;
  - finestra dei dettagli del T3.1: `gate` impostato e svuotato, diff di una riga ciascuno.
- `tsc --noEmit`, `eslint . --ignore-pattern ".claude/**"` e `pnpm build` ok. `pnpm lint` da
  solo fallisce perché analizza anche i worktree di Claude in `.claude/worktrees/`.

## [0.1.0] 2026-11-20 — Prima versione

**Autore**: Lorenzo Belli

### Cosa è cambiato
- **Base**: login con Supabase Auth, area autenticata con barra laterale, tema scuro dal design
  system Stitch.
- **Amministrazione**: utenti su invito (email, imposta password, sospensione), progetti, team con
  ruoli ASDP, matrice ruoli e permessi per tipo di documento con ripristino dei default del
  framework.
- **Documenti da GitLab**: repo documenti e cartella per progetto, repo di codice collegate,
  indice dei documenti (webhook GitLab e bottone "Reindicizza"), elenco per fase con stato,
  vista del documento con frontespizio e Markdown.
- **Modifica**: editor sorgente (CodeMirror) con anteprima e frontespizio come form, commit a
  nome dell'utente con trailer `Via: app`, conflitti rilevati con `last_commit_id`.
- **Versioni**: storico di ogni documento con autore e canale (App, MCP, Git) e diff rispetto alla
  versione precedente.
- **Server MCP** (`/api/mcp`): login OAuth tramite Supabase Auth con pagina di consenso nell'app;
  tool `list_projects`, `get_project`, `list_documents`, `read_document`, `list_versions`,
  `update_document`, con gli stessi permessi della UI (RLS).
- **Regole**: solo chi ha "approve" può mettere o togliere lo stato Approvato e cambiare i campi
  di approvazione del frontespizio, da UI e da MCP.
- Versione dell'app mostrata nella barra laterale e comunicata ai client MCP.

### Migrazioni e configurazione
- Migrazioni `20261120000000_core` → `20261122000000_document_edit`.
- Variabili d'ambiente: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `GITLAB_URL`, `GITLAB_TOKEN`, `GITLAB_WEBHOOK_SECRET`.
- Supabase: server OAuth attivo con registrazione dinamica dei client (`[auth.oauth_server]` in
  locale, dalla dashboard in cloud); template email di invito da copiare in cloud.

### Test eseguiti
- Test RLS pgTAP (amministrazione, documenti, modifica dell'indice).
- Verifica nel browser di amministrazione, documenti, editor, conflitti e versioni sulla sandbox
  GitLab `l.belli/sandbox-test`.
- MCP da Claude Code da terminale: login OAuth, lettura e salvataggio di documenti, rifiuti per
  permessi, campi di approvazione e conflitti. Esito soddisfacente.
- Limite noto: da Claude Code nell'app desktop il login all'MCP in locale non apre il browser;
  da verificare con un URL `https` (deploy di prova).
