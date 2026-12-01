# Stato del lavoro

> Istantanea operativa: dove siamo, cosa viene dopo, cosa resta da provare. Va letta all'inizio
> di ogni sessione e aggiornata alla fine di ogni passo (anche a metà di un piano).
> Cosa è cambiato in ogni versione: `CHANGELOG.md`. Architettura e milestone:
> `docs/ARCHITETTURA.md`. Idee e lavori non pianificati: `TODO.md`. Priorità: `docs/ROADMAP.md`.
>
> Regola di scrittura: qui solo ciò che serve per ripartire. Quando una cosa è fatta e provata
> esce da "Da provare"; il racconto di come è stata fatta sta nel CHANGELOG e nei commit.

**Ultimo aggiornamento**: 2026-12-01 — Lorenzo Belli con Claude Code (attività dei file di supporto, 0.58.0, unito in `master`, tag `0.58.0`, migrazione sul cloud; prima: stato della copia su Teams sotto il titolo, 0.57.8, su `master`, committato, non provato nel browser; prima: lettura e modifica: il testo resta fermo, 0.57.7, su `master`, committato in `0ad62d6`; prima: pagina del documento: intestazione più leggera, 0.57.6, su `master`, committato in `e0f122f`; prima: skeleton al posto di «Caricamento…» in tutte le pagine, 0.57.5, ramo `feat/skeleton-ovunque`, committato; prima: prestazioni: funzioni Vercel a `fra1` e meno stadi nella pagina progetto, 0.57.4, ramo `feature/config`, committato in `a089329`; prima: Percorso: una fase alla volta dallo stepper, 0.57.3, ramo `feature/project-ux-ui`, committato; prima: Percorso: gerarchia più chiara, 0.57.2, committato in `27306c7`; prima: frizioni del framework v1, 0.57.0, ramo `feature/frictions`, committato; prima: letture del Percorso più leggere, 0.56.2, committato in `10743ff`, vista anche sul cloud; prima: Percorso più profondo sul ramo `feat/percorso-profondo`, 0.56.1, committato in `183c2a2`; prima: Percorso e stato del documento in un posto solo sul ramo `feat/percorso-unico`, 0.55.1 e 0.56.0; prima: miglioramenti UX per i colleghi nuovi sul
ramo `feat/aiuto-contestuale`, quattro passi fatti e committati, 0.54.1; poi 0.54.2: pannello del «?» che si apre dall'inizio; 0.55.0: menu moderno, percorso e Ctrl+K; aiuto nelle pagine 0.52.0 sullo stesso ramo;
collegamento repo 0.51.0 in `master` con `5f74374`).

## Dove siamo

- **Attività dei file di supporto** (0.58.0, ramo `feat/attivita-supporto` unito in `master` il 2026-12-01, tag
  `0.58.0`; migrazione applicata sul cloud con `db push` lo stesso giorno).
  Richiesta di Lorenzo: la vista File | Attività di Teams anche nei file di supporto; scelta la versione uguale a
  Teams. Fatto: migrazione `20261201121555_document_event_action` (`action`, `previous_path` su
  `document_events`, storico riempito dal titolo), `recordEvent` e `supportBatch().record` con l'azione, webhook
  che registra anche rimossi e rinomine, modulo puro `src/lib/support-activity.ts` (eventi → voci della vista,
  con test), `FileActivityList` riusata (props `keep` e `folderParam`), interruttore in `support-files.tsx`.
  Lasciati fuori di proposito: pallino delle novità sulle cartelle, `action` in `list_activity` (MCP invariato).
  Visto e non toccato: la vista Attività di Teams non è descritta nella Guida; nella vista dei file di supporto
  la radice si chiama «cartella principale» come in Teams. Provato: typecheck, lint, test, build, pgTAP di
  `document_events`, browser su PSW come admin (crea, modifica, rinomina, sposta, elimina cartella; filtri,
  contatore, link). Migrazione applicata in locale con `migration up`. **Non provati**: Attività di Teams
  (account Microsoft non collegato in locale), righe «con Claude» da MCP, eventi da push Git (webhook), PM e
  developer. **Da provare sul cloud dopo il deploy**: vista Attività, eventi da push Git, Attività di Teams. In locale `supabase test db` fallisce su `frictions` e
  `user_preferences` per dati già presenti (non per questa modifica).
  Sullo stesso ramo, committato: finestra Rivedi/Dettagli delle frizioni più larga (`sm:max-w-xl`) e con
  scorrimento interno (`frictions.tsx`), chiesto da Lorenzo; vista nel browser su PSW con un testo corto, non
  con uno lungo. Stessa versione 0.58.0 (non ancora unita), riga aggiunta alla sua voce del CHANGELOG.

- **Stato della copia su Teams sotto il titolo** (0.57.8, su `master`, committato). Con il menu «⋯» della
  0.57.6 era sparito il pallino verde di «pubblicato su Teams». Ora tra i dati sotto il titolo c'è la voce
  «Teams»: pubblicato con data (verde), da ripubblicare (blu), non pubblicato (solo se si può pubblicare).
  Solo `document-workspace.tsx` e Guida. Provato: typecheck e lint. **Non provato nel browser** (scelta di
  Lorenzo): va guardato su PSW con un documento Approvato pubblicato e poi modificato.

- **Lettura e modifica: il testo resta fermo** (0.57.7, su `master`, committato). Segnalato da Lorenzo
  dopo la 0.57.6: passando in modifica il testo si spostava. Cause trovate misurando nel browser: per circa 1 s
  la pagina si accorciava (lettura tolta prima che l'editor fosse pronto) e mostrava un altro punto; il punto di
  riferimento era legato al bordo dell'intestazione, che in modifica è 50 px più alta sullo schermo; tabelle ed
  elenchi nell'editor erano più alti. Fatto: `editorReady` in `document-workspace.tsx` (editor montato nascosto,
  scambio con `flushSync` in `onReady`), `scroll-anchor.ts` riscritto sulla posizione sullo schermo,
  interlinea ereditata per `li p`, `td p`, `th p` in `milkdown-editor.tsx`. Misurato su T4.2-F05 a 1440×900: 0 px
  a sette altezze, anche con il doppio clic. Guida: nessuna modifica («nel punto in cui stavi leggendo» resta
  vero). **Non provati**: ritorno dopo Salva, bozza ripresa, 1024 px, altri documenti. Resta lo spostamento
  dei blocchi sotto una D[N] in vista (ROADMAP voce 11).

- **Pagina del documento: intestazione più leggera** (0.57.6, su `master`, committato).
  Analisi UX con Lorenzo sulla pagina vera (PSW): intestazione fissa di 277 px, 10 controlli, comandi di modifica
  su due barre. Scelte di Lorenzo dopo il prototipo: «Chiedi a Claude» resta in vista, le azioni rare nel menu
  «⋯» (`document-more-menu.tsx`: Tutti i dettagli, Segnala frizione, Cos'è questo documento, Esporta e Teams);
  in modifica una barra sola (nota, Annulla, Salva dentro la barra di `MilkdownEditor`, prop `actions`), dati
  nascosti; albero dei documenti da `2xl` (1536 px) invece che da `xl`. Corretto il bug di larghezza: `min-w-0`
  su `SidebarInset` in `(app)/layout.tsx` (prima il contenuto largo allargava la pagina e il pannello di destra
  usciva dallo schermo). Misure su T4.2-F05 a 1440×900: 153 px in lettura, 91 in modifica. Diverso dal piano:
  Esporta è un gruppo del menu «⋯» e non un sottomenu; in modifica il titolo si toglie dall'intestazione (resta
  la prima riga dell'editor) invece di nasconderlo nell'editor, dove il tasto Backspace lo avrebbe unito al
  paragrafo. Guida aggiornata (come-usare-app, stati, frizioni, lanciare-skill); DESIGN.md e artefatto del
  design system: nessuna modifica (nessun token né regola di componente). Provato: typecheck, lint, test, build,
  browser su PSW come admin a 1440×900 e 1024×768. **Non provati**: PM e TL, modifiche richieste, bozza superata,
  Pubblica su Teams dal menu, file di supporto, schermi da 1536 px. Visto e non toccato: Ctrl+S premuto subito
  dopo l'ultimo tasto a volte non salva (`TODO.md`, «Interfaccia»).

- **Skeleton ovunque** (0.57.5, ramo `feat/skeleton-ovunque` da `master`, committato). I fallback
  `<Suspense>` con «Caricamento…» sostituiti dai modelli di `src/components/skeletons.tsx` (`HeaderSkeleton`,
  `ContentSkeleton`, `CardsSkeleton`), scelti per forma del contenuto. Restano i testi di avanzamento degli upload.
  Guida: nessuna pagina parla del caricamento, nessuna modifica.

- **Prestazioni** (0.57.4, ramo `feature/config`, committato in `a089329`). Diagnosi: sul cloud le funzioni
  Vercel erano a `iad1` (USA) e Supabase è a `eu-central-2` (Zurigo), ~100 ms a query e ~28 query in 5 stadi
  per la pagina progetto; in locale la lentezza è solo di `next dev` (in build di produzione la pagina progetto
  sta in ~100 ms). Fatto: `vercel.json` con `regions: ["fra1"]`, letture della pagina progetto in parallelo
  (`project-data.ts`, `(schede)/page.tsx`). Per provare la velocità vera in locale: `pnpm build` e
  `pnpm exec next start -p 4101 -H 127.0.0.1`. **Da provare sul cloud dopo il deploy**: regione del deployment
  = `fra1` e tempi di `/dashboard` e di una pagina progetto. Lasciate fuori perché non servono con il DB
  vicino: letture doppie (`project_members` e `projects` 3 volte, `is_admin` 2), cache dei dati.

- **Percorso: una fase alla volta dallo stepper** (0.57.3, ramo `feature/project-ux-ui`, committato). Idea
  di Lorenzo: stepper come schede. Valutata con un prototipo sui dati di PSW; le schede pure (sempre una fase
  sola) scartate perché il lavoro sta spesso su più fasi insieme e si perde la mappa dei documenti. Scelta di
  Lorenzo: fuoco su richiesta. Fatto: un clic sullo stepper, su «Serve prima» o su «Mostra» isola la fase nella
  lista (stato `only` in `project-map.tsx`), secondo clic o «Mostra tutte le fasi» torna a tutte; via
  l'evidenza temporanea, lo scorrimento resta solo se la fase è fuori vista. Il fuoco non sta nell'URL: tornando
  da un documento si rivede la lista completa. Guida, DESIGN.md e artefatto del design system (scheda
  PhaseStepper) allineati. Provato: typecheck, lint, test, build, browser su PSW e APA come admin. **Non
  provati**: PM e TL, sotto 1024 px, Fase 4 isolata con molte Feature.

- **Percorso: gerarchia più chiara** (0.57.2, ramo `feature/project-ux-ui` da `feature/stepper`, committato in `27306c7`). Analisi UX del dettaglio
  progetto con Lorenzo (2026-11-30): problema «non si capisce dove guardare». Scelte: solo ritocchi al Percorso,
  Prossimo passo prima dello stepper, fasi aperte solo dove c'è lavoro. Fatto: ricerca accanto al titolo «Fasi e
  documenti», «Puoi anticipare» con la spiegazione una volta sola, fasi aperte all'ingresso = Prossimo passo,
  anticipabili o con documenti creati, bordo sotto lo stepper fisso, colonna destra sotto il percorso sotto `xl`,
  nome della repo nei Collegamenti. File: `project-map.tsx`, `(schede)/page.tsx`, Guida, DESIGN.md; artefatto del
  design system riallineato (versione 14, scheda PhaseStepper). Provato:
  typecheck, lint, test, build, browser su PSW e APA come admin. **Non provati**: PM e TL, sotto 640 px. Lasciati
  fuori di proposito: righe documento con lo stato sempre nella stessa colonna, fase ripetuta in riga intervento.

- **Stepper delle fasi più chiaro** (0.57.1, ramo `feature/stepper` da `feature/frictions`, committato in `6a7d513`). Barra pronti/attesi per
  fase, evidenza sulla fase del Prossimo passo, etichette «Prossimo passo» / «anticipabile» / «fase intervento ·
  può avanzare» (decisione di Lorenzo: avanzamento + dove agire, fase formale come etichetta discreta). Solo
  `project-map.tsx`, DESIGN.md, Guida. Provato: typecheck, lint, test, build, browser su PSW. **Non provato**:
  larghezze strette (sotto `lg` i nomi si nascondono come prima).

- **Frizioni del framework v1** (0.57.0, ramo `feature/frictions` da `master`, committato; nato dal confronto
  app ↔ plugin `asdp-project` di Paolo del 2026-11-30). Tabella `frictions` (migrazione `20261130193147`, applicata
  solo in locale con `migration up`; la policy di insert, poi estesa all'admin, è stata riapplicata a mano in
  locale), servizio `src/lib/frictions.ts`, tool MCP `report_friction` con regola nelle istruzioni (Claude chiede
  conferma prima di registrare), scheda Frizioni del progetto, Segnala frizione nella pagina documento,
  Amministrazione → Frizioni (solo admin), pagina della Guida. Decisioni di Lorenzo: conferma dell'utente prima di
  registrare da Claude, vista trasversale solo admin. Provato: pgTAP, typecheck, lint, test, build, browser su PSW da
  admin (segnala dalla scheda e dal documento, rivedi, vista admin). **Non provati**: `report_friction` da Claude
  (ricollegare il connettore), viste da PM e developer, cloud (`db push` da fare). Restano v2/v3 in `TODO.md` e da
  concordare con Paolo che il registro sta nell'app.

- **Letture del Percorso più leggere** (0.56.2, ramo `feat/percorso-profondo`, committato in `10743ff`; dopo l'analisi
  critica dei due refactor del Percorso, 2026-11-30). Vista `document_last_reviews` (migrazione
  `20261130191547`, applicata in locale con `migration up` e sul cloud con `db push` il 2026-11-30): il Percorso legge i soli documenti con
  modifiche richieste (`listChangeRequests`) invece di tutta la storia delle approvazioni; la lista Progetti legge
  gli eventi dei soli documenti di prodotto e passa a `derivePath` un input vero (team, permessi, modifiche
  richieste, saltati). Provato: typecheck, lint, test, build, pgTAP di `document_events`, lista Progetti e
  Percorso di PSW nel browser. **Non provati**: Dashboard con modifiche richieste, tool MCP. In `master`; tag `0.55.1`, `0.56.0`, `0.56.1`, `0.56.2` creati in locale, da pushare con `master` (`git push origin master --tags`). Rimasti dall'analisi, non fatti: Dashboard che rilegge
  `role_permissions` per ogni progetto, `get_project` che legge due volte interventi e membri, pagina del
  documento di prodotto che carica tutto il Percorso per «Nessuna modifica».

- **Percorso più profondo** (0.56.1, ramo `feat/percorso-profondo` da `master`, committato in `183c2a2`; seconda review
  dell'architettura del 2026-11-30, solo la scheda Percorso, piano in due passi deciso con Lorenzo).
  1. **Fatto**: la mappa non ricalcola più le regole: `derivePath` dà `phases` (avanzamento, gruppi Feature con
     `missing` per Feature), `behindPhase`, `MapType.missing` e `skipToggle`, `start`, `uncovered`, `NextStep.action`
     e `stepTitle` (usati da mappa, Dashboard, `get_project`).
  2. **Fatto**: `loadPercorso` (in `progetti/[id]/document-list.tsx`) unico posto che sceglie l'intervento della
     scheda; `percorsoActions` per i flag di cosa mostrare; `InterventionBar` e `DocumentList` ricevono i dati
     dalla pagina. Lasciata di proposito la doppia lettura di membri e interventi (`loadProject` e `loadPathInput`):
     unirla allargherebbe `loadPathInput`, che serve anche a MCP e Dashboard.
  Provato: test, lint, build; testo di Dashboard e Percorso dei 4 progetti locali identico a `master` (admin);
  `get_project` risponde (CRM-EN, PFS). Creato in locale su PSW l'intervento I02 «Evolutiva di prova» (evolutiva,
  dall'app come admin) per provare `loadPercorso`: intervento dall'URL, dal cookie, di default senza cookie,
  codice inesistente → cookie, selettore I02 → I01; menu dell'intervento su I01 senza Elimina, su I02 con Elimina.
  **Non provati**: vista da PM e da TL nel browser (menu «Non serve», voci del menu dell'intervento; i flag sono
  coperti dai test di `percorsoActions`). Resta: PR verso `master`, tag `0.56.1`.

- **Percorso e stato del documento in un posto solo** (ramo `feat/percorso-unico` da `master`, dopo la review
  dell'architettura del 2026-11-30; piano in due commit, deciso con Lorenzo).
  1. **Fatto (0.55.1)**: regole del Percorso solo in `src/lib/percorso.ts` (`derivePath`, puro, testato),
     caricamento in `project-steps.ts` (`loadPathInput`). Corrette le modifiche richieste perse oltre i 200
     salvataggi e «Nessuna modifica per Ixx» proposto dove il tipo è facoltativo o saltato; lista Progetti con la
     stessa regola (scelta di Lorenzo). Provato nel browser su PFS come PM. **Non provati**: I02 con documenti di
     prodotto (in locale non c'è), tool MCP.
  2. **Fatto (0.56.0)**: `src/lib/document-status.ts` (`documentStatus`, passi di approvazione condivisi con
     `changeApproval`, scadenza, regola T1.4) usato da pagina del documento, workspace, approval-actions,
     project-map, Dashboard, lista Progetti; `read_document` con `state` e `changes_requested`. Provata la
     pagina del documento su PSW come admin di test. **Non provati**: tool MCP, documento con modifiche richieste.
  Resta: PR verso `master`, tag `0.55.1` e `0.56.0` dopo il merge.

- **Miglioramenti UX per i colleghi nuovi** (ramo `feat/aiuto-contestuale`, lo stesso dell'aiuto nelle pagine:
  un ramo solo per tutti questi sviluppi, deciso da Lorenzo; un commit per passo). Analisi del
  2026-11-30 con Lorenzo su navigabilità, chiarezza e framework; piano in quattro passi:
  1. **Fatto (0.53.0)**: Prossimo passo che risale al primo prerequisito fattibile (`nextStep`, anche Dashboard e
     MCP con `leads_to`); «Tocca a te» con arretrati, passi da anticipare e D[N]; ruoli mancanti nel Team e in
     Progetti (`uncoveredRoles`). Provato nel browser su PFS come `pm@` e `tl@`, e `get_project` sull'MCP locale
     via curl. **Non provati**: schede «Domande» e «Modifiche richieste» in Dashboard (in locale non ci sono
     documenti).
  2. **Fatto (0.53.1)**: sezioni vecchie di `come-usare-app.md`, `gate.md` e `lanciare-skill.md` riallineate
     all'app (soprattutto «Pagina del documento»). Il testo della pagina del documento è scritto dal codice:
     da rileggere con un documento vero davanti.
  3. **Fatto (0.54.0)**: titolo della scheda del browser per pagina, i miei progetti nella barra laterale, ricerca
     nella Guida (`/guida/cerca`), titolo cliccabile in Approvazioni. **Non provati**: titolo della scheda sulla
     pagina del documento e link in Approvazioni (servono documenti).
  4. **Fatto (0.54.1)**: «Non serve in questo intervento» in un menu ⋯ con toast e Annulla, «Setup» → «Area di
     lavoro», stepper delle fasi con il nome a capo, spiegazione di «Versione framework». Provato nel browser.
  5. **Fatto (0.54.2)**: il pannello del «?» si apriva scorso a metà (focus sul primo link della sezione);
     ora il focus va sul testo (`initialFocus` in `page-help-sheet.tsx`). Provato nel browser su PFS.
  6. **Fatto (0.55.0)**: sidebar shadcn richiudibile a icone (Ctrl+B, cookie `sidebar_state` letto sul client
     perché il guscio è statico), gruppi, menu utente, barra in alto con percorso (non sticky: il documento
     usa lo scroll della finestra) e ricerca rapida Ctrl+K (`command-menu.tsx`, dipendenza `cmdk`); poi bordo trascinabile
     (`SidebarResizeRail`, larghezza in localStorage), elenco progetti richiudibile e nome troncato. Scelte
     di Lorenzo. **Non provati**: percorso in Amministrazione e sulla pagina del documento.
  Artefatto del design system riallineato (versione 10: README con layout, sidebar e icone; scheda NavItem e
  `bundle.css` sulla sidebar shadcn; tokens invariati). Resta:
  unire il ramo in `master` con tag `0.53.0` e `0.54.0`. Il resto dell'analisi è in `TODO.md` («Interfaccia»).
  Decisioni di Lorenzo: si ottimizza per chi entra per la prima volta; un passo bloccato propone il primo
  prerequisito; la pagina del documento si riguarda con documenti veri (PSW in locale). Nota: il connettore
  «ASDP Workspace (sviluppo)» di Claude Code risponde con i progetti del cloud (`1234`, `TMC`), non con il locale.

- **Aiuto nelle pagine, benvenuto e Preferenze** (0.52.0, ramo `feat/aiuto-contestuale`, committato, da unire a `master`): «?»
  accanto ai titoli che apre la sezione della Guida (`PageHelp`, mappa `GUIDA_AIUTO` in `src/lib/guida.ts`), scheda
  di benvenuto in Dashboard, pagina `/preferenze` con «Mostra aiuti e suggerimenti» (tabella `user_preferences`,
  migrazione `20261130162031` applicata in locale e, il 2026-11-30, sul cloud con `db push`). Regola nuova in
  `AGENTS.md`: la Guida si aggiorna insieme a ogni modifica di app o framework. Decisioni con Lorenzo: niente tour
  a passi né etichette on/off; testi solo dalla Guida; preferenza nel database; l'interruttore spegne tutto (la
  voce Guida resta). Typecheck, lint, test, build, pgTAP del file nuovo ok. Provato nel browser in locale come
  Marco Rinaldi: «?» su Dashboard, Progetti, Approvazioni, progetto PFS (pannello lungo che scorre), presente su
  Notifiche e Nuovo progetto; interruttore spento → niente «?» né benvenuto, riacceso → tornano; «Ho capito» e
  «Rivedi il benvenuto». **Non provati**: «?» nella pagina del documento (PFS in locale non ha documenti),
  secondo utente, utente senza progetti. Seguiti in `TODO.md` («Interfaccia»).

- **Skill nel cloud con i Managed Agents: solo analisi** (2026-11-30, nessun codice e nessuna prova):
  `docs/ANALISI-MANAGED-AGENTS.md`, ROADMAP voce 27, ARCHITETTURA §4 flusso 3 riscritto (l'agente passa dall'MCP
  dell'app come l'utente, niente file avanti e indietro). Si riparte dal passo 0 dell'analisi quando ci sono i
  crediti API. Non committato: i cinque file di documentazione su `master`.
- **Collegare repo: indirizzo incollato e messaggi chiari** (0.51.0, in `master` con `5f74374`): `repoPath` (`src/lib/repo-path.ts`) nei campi repo e sul server; `checkRepository` distingue
  nota (repo che l'app non vede, grigia) e avviso (branch inesistente, rosso); scritta «non verificabile
  dall'app» nell'elenco; wizard e `create_project` usano il branch predefinito delle repo visibili e
  restituiscono `notes`. Typecheck, lint, test, build ok. Provato nel browser in locale da Impostazioni ›
  Repository (su PFS: l'utente della sessione, Marco Rinaldi, non vede PSW; repo di prova scollegate):
  indirizzo incollato → percorso, avviso rosso con «master», nota grigia ed etichetta su una repo inventata.
  **Non provati**: wizard (`?nota=`) e `create_project` (serve un progetto usa e getta). Token GitLab: scade
  il 2026-12-26, vedi `TODO.md`.
- **Cloud di test riacceso e allineato a `master`** (2026-11-30, 0.50.2): Supabase con tutte le 36 migrazioni
  (`db push --remote`), Vercel con deploy di `2ba27bd`, `GITLAB_PROJECTS_GROUP=asdp-sandbox` su Vercel, `master`
  e tag pushati. Sul cloud c'è solo il progetto `1234` e un utente. Microsoft: redirect in Entra e variabili
  `MICROSOFT_*` su Vercel messi da Lorenzo, `supabase config push` fatto (provider `azure`, hook
  `before_user_created`, `enable_signup`, `site_url` = `https://asdp-workspace.vercel.app`); `/authorize` di
  Supabase rimanda a Microsoft. Usare solo `asdp-workspace.vercel.app`: da
  `asdp-workspace-git-master-ds-tech4.vercel.app` il ritorno dal login non è tra i redirect ammessi.
  **Da provare** (Lorenzo): login Microsoft, «Collega account» e scheda File, «Reindicizza» su `1234`, MCP cloud
  con `serverInfo` 0.50.2, webhook, «Nuovo progetto» (il `GITLAB_TOKEN` del cloud deve poter creare gruppi in
  `asdp-sandbox`). PSW sul cloud non esiste: va ricreato per le prove Teams.
  Advisor di sicurezza: solo avvisi; `public.rls_auto_enable()` è eseguibile da `anon` e non viene dalle
  migrazioni del repo, da guardare.
- **MCP riordinato** (0.50.1, su `master`, da committare e taggare): `src/lib/mcp/server.ts` diviso in `tools/` per
  area + `shared.ts`/`instructions.ts`/`errors.ts`; annotazioni READ/WRITE/DELETE su tutti i 27 strumenti (in
  Claude Desktop la UI ha solo «sola lettura» e «scrittura/eliminazione»: le eliminazioni si distinguono con
  `destructiveHint`). Typecheck, lint, test, build ok; elenco strumenti identico salvo annotazioni. Da provare:
  riconnettere il connettore di sviluppo e controllare che «Altri strumenti» sia vuota.
- **Creare progetti: anche i PM abilitati, e da Claude** (0.50.0, in master con la PR #1, tag 0.50.0; migrazioni NON applicate al cloud (disattivato); migrazione
  `20261130104407_project_creators` applicata SOLO in locale con `migration up`):
  - Permesso «Può creare progetti» (`profiles.can_create_projects`), attivato dall'admin nella pagina utente.
    Il creatore non admin diventa PM (trigger) e collega/crea la repo documenti finché il progetto non ne ha
    una; poi resta dell'admin.
  - Tool MCP `create_project` sopra `createProjectWithSetup` (`src/lib/workspace.ts`), usata anche dal wizard.
    Con repo documenti esistente il wizard ora indicizza subito.
  - Provati: pgTAP, MCP via curl (errori e creazione riuscita come PM abilitato, progetto di prova eliminato),
    interruttore e wizard nel browser. PSW ricreato in locale con `create_project` dal connettore di Lorenzo
    (collega `asdp-sandbox/psw/adsp`, be e fe, Lorenzo PM e TL): 12 documenti indicizzati subito. Da fare
    nell'app: canale Teams di PSW e I01 a Fase 2. Non provato: «crea» (gruppo GitLab nuovo).
- **Token MCP** (0.49.1, in master): `verifyToken` in `src/app/api/mcp/route.ts` chiede ad Auth se utente e
  sessione esistono (`getUser`), così un token di un utente eliminato o di un DB resettato riceve 401. Da
  provare al prossimo reset: se `mcp-remote` rifà l'accesso da solo o serve ancora cancellare
  `~/.mcp-auth/mcp-remote-v1/`.
- **Documenti saltati** (0.49.0, in master): «Non serve in questo intervento»
  nel Percorso (admin/PM), tabella `intervention_skipped_types`, tipo saltato = facoltativo nel calcolo dei passi.
  Decisioni con Lorenzo: solo admin e PM; portanti P1.3/T1.4/T4.1/T4.2 non saltabili; nessun motivo, solo chi e quando;
  si salta il tipo intero, non la singola Feature. Typecheck, lint, test, build, pgTAP ok; prova nel browser da fare.
  **Attenzione**: il 2026-11-30 la sessione ha lanciato `supabase db reset` in locale e ha cancellato PSW, PREX,
  l'utente di Lorenzo e i dati non del seed (i documenti su GitLab restano). Da ricreare.

- **AI integrata** (0.48.0, ramo `feat/ai-proponi-dn`, committato): «Proponi con AI» nel dialog di risposta
  a una D[N] (`src/lib/documents/suggest.ts`, `src/lib/answer-suggestion.ts`), Vercel AI SDK con Gemini
  `gemini-3.5-flash-lite` (free tier; `gemini-flash-latest` dava 503, `gemini-3.8-flash` non rispondeva), interruttore
  admin in Amministrazione → Impostazioni (`app_settings`, migrazione applicata in locale e già accesa). Decisioni:
  niente ponte con il Claude Code locale, API lato server, Gemini solo su dati di prova (PSW) fino alla DPIA.
  Provato tutto, anche il giro completo su PSW da Lorenzo (2026-11-30). Manca: merge in `master` e tag.

- **Versione**: `0.47.0` su `master` (riunioni da Fathom, unite il 2026-11-30), commit e tag in locale, da
  pushare. Tutto `master` fino a 0.47.0 è provato da Lorenzo (2026-11-29 e 2026-11-30); la storia di ogni
  versione è nel CHANGELOG.
- **Riunioni da Fathom** (0.47.0, ROADMAP voce 22 fatta): «Importa da Fathom» nei file di supporto, chiave API
  personale cifrata in `fathom_accounts` (`FATHOM_TOKEN_KEY`), trascrizioni scelte in `supporto/riunioni/` con un
  commit (`src/lib/documents/meetings.ts`, `src/lib/meeting-file.ts`), riga nel prompt di T0.1 e P1.3. Spenta senza
  `FATHOM_TOKEN_KEY`; fuori dal locale solo dopo l'analisi GDPR. Seguiti in `TODO.md` («Integrazioni»).
- **Pagina del documento** (0.41.0–0.46.2, ROADMAP voce 20 fatta): modifiche richieste in vista con prompt per
  Claude, Cronologia leggibile a blocchi e confronto con l'ultima revisione, righe e colonne delle tabelle, Ctrl+S e
  finestra del link, menu «Chiedi a Claude», ripristino di una versione. Prossimo passo: ROADMAP voce 21 (commenti
  sul testo).
- **Dettaglio progetto** (0.39.1–0.40.1): riga dell'intervento con menu «⋯», Feature richiudibili in Fase 4,
  altre repo di codice nel wizard, intestazione compatta con menu del progetto e stepper delle fasi. Il progetto di
  prova **PREX** nel DB locale e il gruppo GitLab `asdp-sandbox/prex` restano (deciso da Lorenzo).
- **T2.7** (0.39.0, mergiato in `master`): tipo T2.7 facoltativo in entrambe le nature, gate del TL, guida, MCP. Insieme alla
  skill `asdp:t2-7-detailed-design` (plugin `asdp` 0.22.0, `asdp-project` 0.2.8, `draft`) su `main`
  di `dst-claude-skills`, senza tag della marketplace. Decisioni prese con Lorenzo: uno
  stato solo (Approvato = design chiuso), mappa in T2.2 con il solo file, niente recap nell'ADR,
  scope intervento, gate proprio del TL. Versione snella per scelta: niente passi per riga della
  mappa né prerequisito della T4.2 nel Percorso finché l'uso reale non lo chiede (la prima versione,
  con parser della mappa, è stata scartata prima del commit).
- **Branch**: `master` (principale). `develop`, `feat/riunioni-fathom` e i rami locali `feature/*` sono già
  tutti in `master`: si possono eliminare. Lo sviluppo nuovo parte da `master`, su un ramo `feat/` proprio.
- **Tag**: solo le MINOR (da `0.25.0` a `0.47.0`, sui commit che alzano la versione), più `0.37.1` e `0.40.1`.
  Le PATCH intermedie non hanno tag (decisione di Lorenzo del 2026-11-29). I tag da `0.40.0` a `0.47.0` sono
  in locale, da pushare con `git push --tags`.
- **DB locale**: resettato il 2026-11-30, solo dati del seed; tutte le migrazioni applicate fino a
  `20261130101219_intervention_skipped_types.sql`. Cloud: tutte le 36 applicate il 2026-11-30.
- **pgTAP**: in CI su DB pulito passano tutti (job `rls`, dal run #42 con `security_team_columns`
  corretto). In locale falliscono i file che contano righe, perché ci sono dati oltre il seed
  (PSW, `admin@asdp.test` non più admin): non dipende dalle migrazioni. Per un risultato pulito
  serve `pnpm exec supabase db reset`, che però cancella PSW (ROADMAP voce 14).
- **Interventi** (0.30.0–0.37.1): I01, I02… dentro il progetto con natura, fase e documenti
  propri; documenti di prodotto T2.2/T2.4 da rivedere o confermare; intervento corrente nel
  selettore dell'intestazione e ricordato in un cookie; eliminazione (admin e PM, mai I01). Design
  in `docs/ANALISI-INTERVENTI.md`. Il codice di un intervento eliminato non si riusa
  (`retired_intervention_codes`).
- **Notifiche** (0.35.0): campanella e `/notifiche` con sezioni Nuove/Lette, filtri, letta
  all'apertura del documento e segno manuale.
- **File di supporto** (0.28.0, 0.36.0): Markdown in `asdp/supporto/` con navigatore come la
  scheda Teams (trascinamento, Carica, ricerca, Scarica); MCP `upload_support_files`.
- **Sicurezza prima del team** (0.33.0): indice scritto solo dal server, repo documenti solo
  dall'admin, refresh token Microsoft cifrato (`MICROSOFT_TOKEN_KEY` in `.env.local`).
- **Plugin `asdp`** in `dst-claude-skills`: `main` a 0.22.0, pushato, con le skill che salvano via MCP
  (`.mcp.json` verso `https://asdp-workspace.vercel.app/api/mcp`). `develop`, `feature/asdp-mcp`,
  `feature/percorso-parallelo` e `feature/t2-7-detailed-design` sono già in `main` e si possono eliminare;
  `feature/ai-estimate` ha un commit fuori da `main`.
- **RACI di T3.1, T4.1 e T1.4** fermi: da decidere col team (ROADMAP voce 3).
- **Cloud di test**: acceso dal 2026-11-30 (prima voce di questa sezione).
- **Integrazione Microsoft/Teams**: attiva solo per Lorenzo in locale (condizione dell'IT).

## Prossimi passi

**Lista ordinata delle priorità: [`docs/ROADMAP.md`](ROADMAP.md).** Qui solo cosa resta aperto
fuori da quella lista.

1. Push di `master` e dei tag (`git push origin master --tags`).
2. Analisi GDPR per l'IT: condizione per aprire Microsoft/Teams ad altri utenti e al cloud
   (`TODO.md`, «File di progetto da Teams»).
3. Riaccendere il cloud di test per la prova completa (sezione «Da fare sul cloud»), poi
   rispegnere.
4. Quando arrivano i crediti API di Anthropic: prova tecnica dei Managed Agents (ROADMAP voce 27, passo 0 di
   `docs/ANALISI-MANAGED-AGENTS.md`).

## Da provare

Funzioni in `master` non ancora provate fino in fondo. Prove con file e Teams **sempre su PSW** (Prova
Setup Workspace), mai su PFS. Quando una voce è provata si toglie da qui.

### Preparazione al PC

1. `git pull` su `master`, `pnpm install`.
2. Docker acceso, `pnpm exec supabase start`, poi `pnpm exec supabase migration up` (tiene PSW;
   `db reset` dà un DB pulito ma cancella PSW e gli account Microsoft collegati).
3. `pnpm exec supabase test db` (in locale i fallimenti sui conteggi sono noti, vedi «Dove siamo»).
4. `pnpm exec next typegen && pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build`.
5. `pnpm dev` (127.0.0.1:4100), utenti del seed `admin@`, `pm@`, `tl@`, `af@`, `nessuno@`
   (dominio `asdp.test`). Dopo una migrazione che tocca l'indice: «Reindicizza» sui progetti.
6. MCP: ricollegare Claude al server locale; `serverInfo` deve dire la versione di
   `package.json`. Con la Desktop Extension di `mcpb/`, se i tool non compaiono reinstallarla.

### Voci aperte

Nessuna: tutto `master` fino a 0.47.0 è provato da Lorenzo (2026-11-30).

## Da fare sul cloud (alla prossima riaccensione)

- **Ordine**: prima Supabase e le migrazioni, poi Vercel. `master` non funziona con lo
  schema del cloud, e Vercel alla ripresa riattiva l'ultimo deploy di produzione.
- **Migrazioni**: sul cloud ci sono solo le prime 5 (fino a `20261122000000_document_edit.sql`).
  Applicare tutte le successive con `pnpm exec supabase db push --remote`, poi "Reindicizza" su
  ogni progetto (serve per `documents.questions`, il numero GitLab delle repo, gli interventi e i
  file di supporto).
- **Prima del `db push`**: `20261129110000_security_team.sql` si ferma se due progetti hanno la
  stessa repo documenti (sul cloud i progetti di prova potrebbero usare tutti
  `asdp-sandbox/sandbox-test`). Controllo in SQL Editor:
  `select coalesce(gitlab_project_path, gitlab_project_id::text) repo, string_agg(code, ', ') from projects where gitlab_project_id is not null or gitlab_project_path is not null group by 1 having count(*) > 1;`
  Se esce una riga: scollegare la repo dai progetti in più (o eliminarli) e poi lanciare il push.
- **Ultimo deploy**: controllare che sia `master` attuale (Vercel era in pausa durante alcuni
  push); se no, Redeploy.
- **Invito**: nuovo invito di prova; sbloccare `belluzzino@gmail.com` con "Reimposta password" o
  eliminarlo e reinvitarlo.
- **Accesso con Microsoft** (solo dopo avviso all'IT): redirect
  `https://uirrkpvkrhuvbobthrna.supabase.co/auth/v1/callback` in Entra, `config push` con
  `MICROSOFT_CLIENT_ID/SECRET` nell'env della shell; verificare se DST ha domini email oltre
  `dstech.it` (lista nell'hook `before_user_created`).
- **Funzioni AI** (dalla 0.48.0): `GOOGLE_GENERATIVE_AI_API_KEY` non va su Vercel e l'interruttore in
  Amministrazione → Impostazioni resta spento fino alla DPIA.
- **File Teams** (solo dopo l'analisi GDPR): URI di produzione nell'app registration
  (`REDIRECT_URI` oggi fisso su localhost in `src/lib/microsoft.ts`), variabili `MICROSOFT_*` su
  Vercel.
  - Tra queste **`MICROSOFT_TOKEN_KEY`** (dalla 0.33.0): chiave nuova, diversa da quella locale
    (`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`), su Vercel come
    "Sensitive" per Production, poi Redeploy. Senza, con Microsoft attivo, la scheda File dà errore.
    Non va cambiata dopo: con una chiave nuova gli utenti devono ricollegare l'account Microsoft.
    Su Supabase non serve nulla (cifra l'app).
- **Riunioni da Fathom** (solo quando l'analisi GDPR le copre): migrazione
  `fathom_accounts` con il `db push`; **`FATHOM_TOKEN_KEY`** da generare per ogni ambiente cloud (Vercel o
  qualunque altro hosting), chiave nuova diversa da quella locale
  (`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`), come "Sensitive" per
  Production, poi Redeploy. Senza la variabile la funzione resta nascosta. Non va cambiata dopo: con una
  chiave nuova ognuno deve reinserire la sua chiave API Fathom. Su Supabase non serve nulla (cifra l'app).
- **Altro**: `GITLAB_PROJECTS_GROUP` su Vercel e token di gruppo GitLab; PDF dell'export su Vercel
  (Chromium); regione delle funzioni `fra1` invece di `iad1`.

## Rischi e problemi aperti

- **Tag mancanti**: le versioni `0.12.0`, `0.14.0`, `0.16.0`–`0.19.2` sono su `master` senza tag
  (e `0.21.0`, che non ha un commit suo). Da decidere se taggarle sui commit di rilascio.
- **MCP di sviluppo su 127.0.0.1**: il connettore e gli URL di ritorno (OAuth, Microsoft) che
  puntano a `localhost:4100` ricevono dal proxy una pagina con header Refresh, che i client API
  non seguono: usare `127.0.0.1:4100`.
- **Prove nel browser via JS**: Next tiene nel DOM, nascoste, le pagine visitate prima; nei
  controlli filtrare gli elementi visibili.
- **Sessioni cloud di Claude Code** (regole del 2026-11-28): il hook
  `.claude/hooks/session-start.sh` gira solo nel cloud (`CLAUDE_CODE_REMOTE=true`; sul PC, con
  Claude Code locale o dal terminale, esce subito). Fa `pnpm install` e stampa le regole, che
  entrano nel contesto solo delle sessioni cloud: per questo non stanno in `AGENTS.md`. Docker e
  Supabase locale **non partono più da soli**: si avviano solo su richiesta esplicita con
  `bash scripts/cloud-supabase.sh` (esito in `/tmp/asdp-supabase.log`, `.env.local` creato se
  manca; sul PC lo script si rifiuta). Finché non sono attivi Claude non li usa, e se un passo ne
  ha bisogno (pgTAP, migrazioni, browser) lo segnala e chiede. Le prove con documenti veri
  restano in locale. Il hook è in `master`, quindi vale per tutte le sessioni.
- **Segreto dell'app `ASDP` in Entra**: scade 6 mesi dopo la creazione (fine maggio 2027); se il
  login Microsoft dà errore sul segreto, crearne uno nuovo.
- **Vercel**: un deploy è finito una volta `BLOCKED` ("Vercel Account Unavailable"), poi è passato.
  Se ricapita: collegare l'account GitHub all'account Vercel `lbelli-3732`.
- **Claude Desktop in locale**: il pannello Server MCP ottiene l'URL di login ma non apre il
  browser (server OAuth su `http://`). Per Desktop usare il cloud o la Desktop Extension.
- **Dev server**: se sulla 4100 resta un `node.exe` appeso, chiuderlo prima di `pnpm dev`.

## Residui delle prove da pulire

- Sandbox GitLab (`asdp-sandbox/sandbox-test`): `asdp/requirements/PFS-RequirementsConsolidated-v0.1.md`
  (P1.3 di prova, commit `49bc8bc`); commenti GUIDA-FRONT tolti da
  `asdp/risks/T3.1-RISK_REGISTER.md` dal commit `3b4ecf38`, da ripristinare se servono; T2.2 e
  T3.1 lasciati In corso.
- GitLab: gruppo di test `asdp-sandbox/psw` creato nelle prove di 0.12.0.
- PSW su SharePoint: `Governance/Agenda Kickoff 12-01-2027.docx` nel cestino del sito; il file di
  prova di Word ha revisioni da accettare o rifiutare.

## Decisioni prese

- **Skill nel cloud con i Managed Agents** (2026-11-30, Lorenzo): affiancano Claude Desktop con il plugin, che
  resta il canale principale (la decisione del 2026-11-25 non cambia). Prima versione solo con azioni senza
  dialogo: risposte alle D[N], modifiche richieste, esito del gate in sola lettura; niente chat nell'app e niente
  codice delle repo nel cloud. L'agente agisce come l'utente attraverso l'MCP dell'app. Per ora solo analisi: la
  prova tecnica parte quando ci sono i crediti API, la funzione solo se la prova regge, i dati reali dopo la DPIA.
- **Riunioni da Fathom** (2026-11-30, Lorenzo): le riunioni con i clienti si registrano con Fathom. Chiave API
  personale di ogni utente, non un account di servizio; l'utente sceglie quali riunioni collegare, niente
  importazione automatica né webhook per ora; la trascrizione sta su GitLab tra i file di supporto
  (`supporto/riunioni/`), non su Teams né solo come link. Si importa solo la trascrizione (riassunti e azioni di
  Fathom sono in inglese). «Già importata» dal frontespizio nell'indice, senza tabella.
- **Link per il cliente rimandato** (2026-11-30, Lorenzo): approvazione di T1.4 e D[N] senza account restano in
  ROADMAP voce 23, con le scelte ancora aperte.
- **Nessun vincolo fisso sulle integrazioni** (2026-11-30, Lorenzo): Microsoft, API di Claude nell'app e accesso
  del cliente si valutano proposta per proposta.
- **Design system su Claude, Stitch abbandonato** (2026-11-29): la fonte è il design system
  "ASDP Workspace" su Claude (https://claude.ai/artifact/H39pAx9J9V8EEgpoeHGu5B); `DESIGN.md` è
  riscritto a mano sul design effettivo dell'app e si allinea a mano all'artifact (flusso in
  AGENTS.md). Tolti `pnpm design:sync`, `scripts/sync-design.mjs` e il server MCP `stitch`
  (`.mcp.json`). Non committato: diff su `master` (AGENTS.md, DESIGN.md, package.json,
  globals.css solo commento, ARCHITETTURA, file rimossi); nessun cambio di versione, solo doc e
  tooling.
- **Codici degli interventi mai riusati** (2026-11-29): un intervento eliminato lascia il codice in
  `retired_intervention_codes`; il prossimo intervento prende il numero dopo il più alto, eliminati
  compresi.
- **Prerequisiti del Percorso** (2026-11-29): un tipo facoltativo che manca non è un prerequisito;
  un documento di prodotto da rivedere conta come pronto (non blocca T4.2/T4.3).

- **File di Teams nei file di supporto solo su richiesta** (2026-11-29, Lorenzo): l'MCP può copiare o spostare file
  del cliente da Teams ai file di supporto su GitLab, convertiti in Markdown, solo se l'utente lo chiede in modo
  esplicito (prima era vietato). Da coprire nell'analisi GDPR per l'IT (`TODO.md`).
- **File di supporto**: si caricano solo `.md` e `.txt`; «Nuova cartella» è provvisoria (git non tiene cartelle
  vuote), niente `.gitkeep` (2026-11-29, Lorenzo).
- **Indice scritto solo dal server** (2026-11-29, Lorenzo): «Reindicizza» e il primo indice usano
  la service role dopo il controllo admin/PM con il client dell'utente; il PM non ha più la
  scrittura libera delle righe (`documents_write` solo admin). Regola aggiornata in `AGENTS.md`.
- **Repo documenti collegata solo dall'admin** (2026-11-29): il PM non la cambia più (Impostazioni
  in sola lettura, trigger `projects_repository`); chi la cambia decide quali file legge il token
  dell'app.
- **Stato di approvazione nell'indice solo da chi approva** (2026-11-29): trigger
  `documents_approval`, stessa regola di `changesApproval`; admin e PM esclusi perché fanno il reindex.
- **Documenti ASDP solo su GitLab** (2026-11-27): SharePoint come fonte è escluso (GDPR, RLS,
  evidenza). Gli approvati si esportano e si pubblicano su Teams (0.16.0).
- **Claude solo con il plugin** (2026-11-25): PM e AF lavorano in Claude Desktop (Cowork o chat)
  con il plugin `asdp`, che porta skill, template e connettore; claude.ai senza plugin non si usa.
- **File Teams come input delle skill solo dal connettore ASDP** (2026-11-26), non dal connettore
  M365 di Claude.
- **Microsoft/Teams solo per Lorenzo in locale** finché l'IT non vede l'analisi GDPR (consenso
  amministratore del 2026-11-26). Riservati in Supabase Storage, mai su SharePoint.
- **Niente gestore di file su GitLab** per Word ed Excel; niente app Electron per ora (`TODO.md`).
- **D[N]**: quattro stati come la skill P1.3 (aperta, rimandata, da applicare, da correggere);
  risposta con un clic e "punti di attenzione" generici da valutare dopo la prova.
- **Fase del progetto**: avanti con conferma; indietro solo l'admin (trigger nel DB, per
  estenderlo ad altri ruoli basta cambiare la condizione).
- **Frontespizio**: i campi "array" restano testo separato da virgole, senza chip.
- **Percorso dell'evolutiva** (2026-11-28, Lorenzo): il profilo è la natura del progetto che c'era
  già (Greenfield / Evolutiva; BugFix più avanti come terzo valore). In un'evolutiva T0.1a, T0.1,
  T2.2 e T3.1 sono facoltativi; P1.3, T1.4, T2.4 e tutta la Fase 4 obbligatori; gate invariati.
  Facoltativo = visibile e creabile, ma non è mai prossimo passo né arretrato finché manca. Da
  confermare col team (ROADMAP voce 3).

## Milestone

Tabella completa in `docs/ARCHITETTURA.md` §7.

| # | Stato |
|---|---|
| 0, 1, 2a, 2b, 2c | Fatte |
| 2d — server MCP | Quasi fatta: tool di lettura, scrittura, file Teams e Office; skill del plugin che salvano dall'MCP (su `main` di `dst-claude-skills`). Manca la verifica da Cowork e chat di Claude Desktop sul cloud |
| 2e — Guida nell'app | Fatta (0.3.0); manca la rilettura dei testi da parte del team |
| 2f — ponte passo → Claude | In parte: "Copia prompt", `next_step` in `get_project`. Mancano prompt MCP per passo e pagina "Collega Claude" |
| 3 — gate e approvazioni | Flusso manuale e coda `/approvazioni` fatti; mancano AI/MCP ed evidenza in Storage |
| 3b | Fase modificabile fatta (0.20.0); dashboard «Tocca a me» (0.26.0); percorso dell'evolutiva (0.29.0) e interventi (0.30.0–0.37.1), provati; BugFix da fare |
| 5 | D[N] evidenziate e con stati (0.21.0); risposta con un clic (0.27.0) |
| 6 | Esporta e Pubblica su Teams fatti (0.16.0); login Microsoft fatto in locale |
| 7 — file Teams | 7a, 7b, 7c fatti (tool MCP dei file e Office), solo per Lorenzo in locale |
| 8 — riunioni da Fathom | Fatta (0.47.0), solo in locale fino all'analisi GDPR; dopo: proposta automatica a riunione finita, filtro per cliente |

## Ambienti

| Ambiente | Dettagli |
|---|---|
| Locale | `pnpm dev` (127.0.0.1:4100; `localhost` viene rimandato a 127.0.0.1 da `src/proxy.ts`, così i cookie di sessione non finiscono su `localhost` e Kong su `localhost:54321` non risponde 400 "Bad request" all'accesso Microsoft); Supabase locale con Docker (`pnpm exec supabase start`), Mailpit su 54324; utenti di test del seed (`admin@`, `pm@`, `tl@`, `af@`, `nessuno@asdp.test`, password in `supabase/seed.sql`). `admin@asdp.test` ha collegato l'account Microsoft di Lorenzo. Config Microsoft: `api.external_url = http://localhost:54321`, id e segreto in `supabase/.env` (gitignorato) |
| MCP locale | Server "ASDP Workspace (sviluppo)" in Claude Code Desktop; `asdp` registrato in Claude Code per questa cartella (scope local). Dopo nuovi tool il client va ricollegato |
| Cloud di test | Vercel `ds-tech4/asdp-workspace` (deploy automatico da `master`, anteprime spente), Supabase `uirrkpvkrhuvbobthrna` (eu-central-2). **In pausa dal 2026-11-20**. MCP cloud registrato come `asdp-cloud` (scope user) |
| GitLab | https://git.dstech.info, sandbox `asdp-sandbox/sandbox-test` (id 946, branch `main`), gruppo padre dei progetti creati dall'app `asdp-sandbox` (`GITLAB_PROJECTS_GROUP`). Token in `GITLAB_TOKEN` (`.env.local`, mai in chat) |
| Microsoft | App registration `ASDP` (tenant DST), redirect `http://localhost:4100/api/microsoft/callback` e `http://localhost:54321/auth/v1/callback`; variabili `MICROSOFT_*` solo in `.env.local` |
| Progetti di prova | PSW (Prova Setup Workspace, locale, con canale Teams di test): per Teams, SharePoint e file MCP. PFS (Portale Fornitori): Team reale con colleghi, solo lettura |

## Come riaccendere il cloud di test

Stato attuale: **spento** (in pausa dal 2026-11-20). L'URL risponde `503` e il DB non accetta
connessioni. Dati, configurazione Auth, variabili Vercel e webhook GitLab restano dove sono.

**Ordine**: prima Supabase (l'app senza DB non funziona), poi Vercel.

1. **Supabase** (`asdp workspace`, ref `uirrkpvkrhuvbobthrna`, organizzazione
   `iecnfhegsjtzgtffniyk`):
   - dashboard: https://supabase.com/dashboard/project/uirrkpvkrhuvbobthrna → **Restore
     project**;
   - oppure da un agente con l'MCP di Supabase: `restore_project` con `project_id`
     `uirrkpvkrhuvbobthrna`, poi `get_project` finché lo `status` è `ACTIVE_HEALTHY` (qualche
     minuto).
   - Piano free: un progetto in pausa si ripristina entro 90 giorni; dopo si possono solo
     scaricare i dati.
2. **Vercel** (team `ds-tech4`, progetto `asdp-workspace`, id `prj_EXSnu1hQSKrCZYYjcPpOLDo6GYZr`):
   - dashboard: https://vercel.com/ds-tech4/asdp-workspace → Settings → in fondo alla pagina
     generale, **Resume project** (o il banner "Project paused");
   - oppure da un agente con l'MCP di Vercel: `unpause_project` con `projectId`
     `prj_EXSnu1hQSKrCZYYjcPpOLDo6GYZr` e `teamId` `team_JrZrmmOJdQsgGH4Lg2vCfimm`.
   - Non serve un nuovo deploy: torna attivo l'ultimo deploy di produzione.
3. **Verifica**:
   - https://asdp-workspace.vercel.app/login si apre (non più `503`);
   - login con `l.belli@dstech.it` e apertura del progetto di prova `1234`;
   - MCP: in Claude Code `/mcp` → `asdp-cloud` connesso (se il token è scaduto, Authenticate di
     nuovo).
4. Finiti i test, **rispegnere**: `pause_project` su entrambi (Supabase: `project_id`
   `uirrkpvkrhuvbobthrna`; Vercel: stessi id del punto 2), o dalle dashboard (Supabase →
   Settings → General → Pause project; Vercel → Settings → Pause project). Aggiornare lo stato
   qui sopra.

Se nel frattempo ci sono migrazioni nuove: dopo il restore lanciare
`pnpm exec supabase db push --remote` (il CLI è già collegato al progetto) e, se è cambiato il
blocco `[remotes.test]` di `supabase/config.toml`, `pnpm exec supabase config push`. Il codice
nuovo arriva su Vercel con il merge su `master`.
