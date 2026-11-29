# Stato del lavoro

> Istantanea operativa: dove siamo, cosa viene dopo, cosa resta da provare. Va letta all'inizio
> di ogni sessione e aggiornata alla fine di ogni passo (anche a metà di un piano).
> Cosa è cambiato in ogni versione: `CHANGELOG.md`. Architettura e milestone:
> `docs/ARCHITETTURA.md`. Idee e lavori non pianificati: `TODO.md`.
>
> Regola di scrittura: qui solo ciò che serve per ripartire. Quando una cosa è fatta e provata
> esce da "Da provare"; il racconto di come è stata fatta sta nel CHANGELOG e nei commit.

**Ultimo aggiornamento**: 2026-11-28 — Lorenzo Belli con Claude Code (2026-11-29: `unificazione` unita in `master` e pushata, tag MINOR 0.25.0–0.37.0 e 0.37.1, branch `feat/*` eliminati in locale e su origin, vedi «Branch»; 2026-11-29 sera: file di supporto come Teams e MCP a lotti, 0.36.0, commit 23ffb72, non pushato; 2026-11-29 sera: **`unificazione`** = tutta la pila + `feat/percorso-parallelo` (0.34.0), migrazioni locali applicate, vedi «Unificazione»; 2026-11-29: sicurezza e bug noti su **`feat/sicurezza-bug`** (0.33.0), da provare al PC con la sezione «Prova al PC di `feat/sicurezza-bug`»; analisi di frizioni e incoerenze, piano a 6 blocchi; skill su Approvato su **`feat/skill-completo`** (0.32.3); rifiniture su **`feat/rifiniture-ux`** (0.32.2); blocco 6 su **`feat/test-copertura`**; blocco 5 su **`feat/ux-coerenza`** (0.32.1); blocco 4 su **`feat/indice-robusto`**; blocco 3 su **`feat/interventi-rifiniture`** (0.32.0); blocco 2 su **`feat/approvazione-unica`** (0.31.0); blocco 1 sicurezza su **`feat/sicurezza-team`**, sopra `feat/interventi`, «[da numerare]», da provare; **interventi** fatti in 0.30.0 su `feat/interventi`, solo controlli statici, da provare; design in `docs/ANALISI-INTERVENTI.md`, voce 1 della roadmap; nuovo branch **`feat/interventi`** sopra `feat/notifiche`, per ora solo documentazione; analisi di TaskView in `docs/ANALISI-TASKVIEW.md`, voci 16–19 aggiunte in fondo alla roadmap da ordinare, idee in `TODO.md`; notifiche nell'app su **`feat/notifiche`**, sopra `feat/profilo-progetto`, numero al merge, migrazioni `20261128200000_notifications.sql` e `20261128203722_notification_kind.sql` (tipo della notifica scritto dal service layer, non più dal titolo del commit); corretta `20261128150000_support_files.sql` (0.28.0), che non si applicava: commit su `feat/file-supporto` portato con un merge nei branch sopra)

## Dove siamo

- **Nuovo intervento nell'intestazione** (2026-11-29, su `unificazione`, 0.37.1, non pushato): pulsante spostato
  dalla card dell'intervento in fondo ai chip dell'intestazione. Provato nel browser.
- **Elimina intervento** (2026-11-29, su `unificazione`, 0.37.0, committato con la 0.36.1 qui sotto, non pushato):
  admin e PM, mai I01, conferma scrivendo il codice; commit su GitLab che cancella `interventi/<codice>/`, poi la
  funzione `delete_intervention` (migrazione `20261129185324_intervention_delete.sql`, **applicata in locale, cloud
  no**) toglie riga, indice, attività, pubblicazioni e letture. Provato come admin su PSW (I04 di prova creato ed
  eliminato) e con pgTAP; da provare nel browser come PM (pulsante presente) e TL (assente). Le copie su Teams
  restano: da togliere a mano.
- **Intervento corrente visibile e ricordato** (2026-11-29, su `unificazione`, 0.36.1, committato, non pushato): selettore
  degli interventi nell'intestazione fissa (`intervention-switch.tsx`), ultimo intervento guardato in un cookie per
  progetto (`remember-intervention.tsx`, scritto da Percorso e pagina documento), regola unica `pickIntervention`
  (URL → cookie → default), codice nel Prossimo passo. Nessuna migrazione. Provato nel browser su PSW (vedi
  CHANGELOG 0.36.1). Nota per le prove nel browser: Next tiene nel DOM, nascoste, le pagine visitate prima; nei
  controlli via JS filtrare gli elementi visibili.
- **File di supporto come Teams** (2026-11-29, su `unificazione`, 0.36.0, commit 23ffb72, non pushato): trascinamento di file e
  cartelle, Carica, Nuova cartella provvisoria, Sostituisci/Mantieni entrambi, tasto destro, selezione multipla;
  ricerca (nome e contenuto via GitLab) e Scarica; pezzi UI condivisi in `src/components/file-browser.tsx` e, per le
  tabelle, in `src/components/file-table.tsx` (non committato: ricerca, Scarica e riordino, da provare nel browser
  anche su Teams); MCP `upload_support_files`, cartelle in
  `move_document`/`delete_document`. Nessuna migrazione. Provato nel browser su PSW (vedi CHANGELOG). **Da provare**:
  trascinare una vera cartella con sottocartelle (supporto e Teams), Carica/trascina su Teams, MCP dopo aver
  ricollegato il connettore (`serverInfo` 0.36.0): «carica la cartella X del mio PC nei file di supporto di PSW»,
  `on_existing` replace/keep, sposta/elimina una cartella, «copia da Teams il file Y nei file di supporto»; un
  membro non admin né PM che carica un `.md` con `stato: Approvato` (deve comparire in lista). Limiti noti: una
  cartella provvisoria non si sceglie in «Sposta» (si usa Rinomina con `cartella/nome`); su Teams trascinando una
  cartella che esiste già i file uguali dentro non chiedono Sostituisci (Graph crea copie numerate).
- **Notifiche lette** (2026-11-29, su `unificazione`, 0.35.0, commit 6a87962, non pushato): una notifica diventa letta aprendo
  il documento, con il suo pulsante «Segna come letta» / «Segna come non letta» o con «Segna tutte»; vince
  l'ultima azione (`isUnread` in `src/lib/notifications.ts`). Poi sezioni Nuove/Lette, ricerca e filtri
  Progetto/Tipo in `notification-list.tsx` (solo client, in memoria e nell'URL). Migrazione `20261129174138_notification_marks.sql`
  (`document_reads`, `notification_marks`) applicata in locale con `migration up`; cloud no. Provato nel browser
  in locale (vedi CHANGELOG 0.35.0); manca la prova con due utenti, dove un evento nuovo torna Nuova.
- **Unificazione** (2026-11-29, branch `unificazione`, non unito in `master`, non pushato): contiene tutta la
  pila `feat/*` fino a `feat/sicurezza-bug` (0.33.0) e, con un merge, `feat/percorso-parallelo` (0.34.0:
  prerequisiti e «Puoi anticipare», `read_guide`, CSV del backlog, file collegati, D[N] della T1.4, dev su
  127.0.0.1). Nessun altro branch è fuori (`git branch -a --no-merged unificazione`: solo
  `feat/percorso-parallelo` e il suo remoto, ora uniti). Unita in `master` il 2026-11-29; i branch `feat/*` sono eliminati.
  - Regola decisa: un tipo facoltativo che manca non è un prerequisito; un documento di prodotto da rivedere
    conta come pronto (non blocca T4.2/T4.3).
  - **DB locale**: tutte le migrazioni applicate fino a `20261129170000` (corretta `20261129110000`, che non si
    applicava). pgTAP: 14 file su 22 falliscono per i dati locali oltre il seed (`admin@asdp.test` non è più
    admin): da rifare dopo `pnpm exec supabase db reset`, che però cancella PSW.
  - **Cloud**: fermo alle prime 5 migrazioni; `db push --remote` le applica tutte in ordine (sezione «Da fare sul cloud»).
  - Da fare: prova nel browser e via MCP (checklist delle sezioni «Prova al PC» e «Prova in locale», più i punti
    0.34.0 del CHANGELOG), poi merge in `master` e tag su indicazione. Plugin `asdp` 0.19.0 su `dst-claude-skills`
    `main` ancora da pushare.
  - Rimasti da `feat/percorso-parallelo` (0.28.1, flusso D[N] uniforme): riscrivere D1–D4 di
    `asdp/architecture/PSW-Architecture.md` nel formato giusto (`#### D[N]` fuori dalla citazione); provare il
    ciclo spunta → blu → rilancio t2-2 → verde. In `dst-claude-skills` `feature/asdp-mcp` usa già `asdp` 0.18.0
    in locale: quando unirà `main` passerà a una versione sopra la 0.19.0.
  - pgTAP in CI su DB pulito (run #42): 21 file su 22 OK; `security_team_columns.test.sql` faceva `reset role`
    lasciando i claims del TL, e il trigger (che guarda `auth.uid()`) lo bloccava. Test corretto (claims svuotati
    durante la preparazione), 14/14 in locale. I fallimenti in locale degli altri file sono solo dati oltre il seed.
  - Prova con `pnpm dev` su 127.0.0.1: il connettore MCP di sviluppo e gli URL di ritorno (OAuth, Microsoft) che
    puntano a `localhost:4100` ricevono dal proxy una pagina con header Refresh, che i client API non seguono.
- **Versione**: `0.22.3` su `master` (blocco 1 dell'analisi del 2026-11-27: errori gestiti,
  frontespizio robusto, Vitest), unita da `consolidamento`. `master` e tag `0.22.2`, `0.22.3`
  pushati il 2026-11-27.
- **0.24.0** su `master` (da `feedback-azioni`, unito ed eliminato): punto 1 della UX
  dell'analisi: «Tocca a te» nel prossimo passo, toast di conferma (`sonner`), conflitti con chi e
  quando. Tag `0.23.0` e `0.24.0` creati e pushati con `master` il 2026-11-27.
- **0.25.0** su `master` (commit `ae90628`, pushato): punti risolti evidenziati nella pagina del
  documento; istruzione MCP e guide allineate alla versione solo nel frontespizio.
- **Tag** (2026-11-29, pushati): solo le MINOR da `0.25.0` a `0.37.0` sui commit di `master` che
  alzano la versione, più `0.37.1` (HEAD). Le PATCH intermedie non hanno tag (decisione dell'utente).
- **Base della pila** (da `master` `ae90628`, unita in `master`; il vecchio branch `ccr-88cd4cbd-ityukw`
  non c'è più), un commit per sviluppo:
  - CI GitHub Actions (`.github/workflows/ci.yml`): typegen, tsc, lint, test, build a ogni push;
  - **0.26.0** Dashboard «Tocca a me», pagina d'arrivo dopo l'accesso; «a chi tocca» in
    `src/lib/turn.ts` (lo usa anche il Prossimo passo del Percorso);
  - **0.27.0** risposta alle D[N] con un clic («Rispondi» nel riquadro della domanda).
  Da fare: prova nel browser (vedi "Da provare"). Merge in `master` e tag `0.26.0`/`0.27.0` fatti.
- **Branch impilati `feat/`** (decisione del 2026-11-28): ogni sviluppo nuovo su un branch che
  parte dal precedente, pushato, senza merge in `master`; versione e numero del CHANGELOG al
  merge (voce «[da numerare]»), tranne per l'MCP. Pila attuale:
  `master` → **`feat/skill-approvati-t43`** (CI, 0.26.0, 0.27.0 e poi: le skill in aggiornamento
  su un documento Approvato non vengono più rifiutate a chi non approva; file `T4.3-F…-US…`
  riconosciuti come `T4.3-part`) → **`feat/file-supporto`** (**0.28.0**, numero subito perché
  cambia l'MCP: file di supporto Markdown in `asdp/supporto/`, navigatore nella scheda File,
  tool MCP `move_document` / `delete_document`; migrazione `20261128150000_support_files.sql`)
  → **`feat/profilo-progetto`** (**0.29.0**, numero subito perché cambia l'MCP: in un'evolutiva
  T0.1a, T0.1, T2.2 e T3.1 facoltativi; migrazione `20261128180000_document_types_optional.sql`)
  → **`feat/notifiche`** («[da numerare]»: voce «Notifiche» con contatore e pagina `/notifiche`;
  migrazioni `20261128200000_notifications.sql`, colonna `document_events.author_id` e tabella
  `notification_reads`, e `20261128203722_notification_kind.sql`, colonna `document_events.kind`
  scritta solo da changeApproval e answerQuestion; i push diretti su GitLab non sono notifiche)
  → **`feat/interventi`** (**0.30.0**, numero subito perché cambia l'MCP: interventi I01, I02… dentro
  il progetto con natura, fase e documenti propri, documenti di prodotto T2.2/T2.4 da rivedere o
  confermare, cartelle `asdp/interventi/<codice>/`; migrazione `20261129100000_interventions.sql`;
  design e differenze in `docs/ANALISI-INTERVENTI.md`). Non provato: niente db reset, pgTAP,
  browser né MCP (Docker e Supabase spenti); dopo la migrazione serve «Reindicizza».
  → **`feat/sicurezza-team`** («[da numerare]», PATCH: blocco 1 dell'analisi del 2026-11-29):
  redirect `next` con `src/lib/safe-next.ts` (niente `/\`), richieste remote bloccate nell'export
  PDF, migrazione `20261129110000_security_team.sql` (una repo documenti per progetto, righe
  d'indice solo sotto `docs_root`; si ferma ed elenca i progetti se due hanno già la stessa repo),
  test `security_team.test.sql`, job `rls` in CI con `supabase test db`. Non provato: pgTAP e
  migrazione mai eseguiti (Supabase spento), job CI da vedere al primo push. Secondo commit
  (decisioni del 2026-11-29): migrazione `20261129120000_security_team_columns.sql`, repo documenti
  (`gitlab_*`, `docs_root`) cambiata solo dall'admin (il PM riallinea solo il percorso della stessa
  repo), campo in Impostazioni in sola lettura per il PM, suggerimenti delle repo solo all'admin;
  stato di approvazione nell'indice scritto solo da chi approva (admin e PM esclusi: fanno il
  reindex), test `security_team_columns.test.sql`.
  → **`feat/approvazione-unica`** (**0.31.0**, numero subito perché cambia l'MCP; blocco 2):
  salvataggi normali che portano a Completo (o da Completo a In corso, da chi approva) generano
  le notifiche come i pulsanti; approvazione e revoca solo dai pulsanti dell'app, anche per chi
  approva (via MCP rifiutate); «modifiche richieste» dal tipo dell'evento; revisione del
  prodotto chiusa solo da approvazione o «Nessuna modifica». Solo controlli statici, da provare.
  → **`feat/interventi-rifiniture`** (**0.32.0**, numero subito perché cambia l'MCP; blocco 3):
  interventi chiusi senza prossimo passo e fuori da Approvazioni, `create_document` rifiutato su un
  intervento chiuso, «fase completa» con una sola regola, fasi una alla volta (migrazione
  `20261129130000_intervention_rules.sql`), `?intervento=` tra le schede e dal documento, codice
  dell'intervento nelle liste, cartella Teams `ASDP/<Ixx>/<Fase>/`. Solo controlli statici.
  → **`feat/indice-robusto`** («[da numerare]», blocco 4): webhook che risponde subito e rilegge
  solo i file del push (rimossi compresi), reindex a gruppi di 8 e pulizia per data, attività
  recuperata dal webhook se manca, notifiche filtrate prima del limite, coda delle approvazioni in
  due chiamate (migrazione `20261129140000_approvable_types.sql`). Solo controlli statici; da
  provare con un push vero sulla sandbox (`maxDuration` 60 s su Vercel).
  → **`feat/ux-coerenza`** (**0.32.1**, numero subito perché cambia l'MCP; blocco 5): messaggio per
  l'invito scaduto, wizard fermo subito per chi non è admin, toast su interventi, fasi e permessi,
  conferma di «Ripristina default», testi allineati, `?esito=` tolto dopo l'uso, consenso OAuth
  senza doppio clic, codice progetto MCP senza jolly. Solo controlli statici.
  → **`feat/test-copertura`** («[da numerare]», blocco 6): 19 test unitari nuovi su Word, Excel,
  PowerPoint, `nextStep` ed export; `vitest.config.ts` con alias `@/` e `server-only`.
  **Da fare al PC stasera** (decisione di Lorenzo del 2026-11-29): `supabase migration up` delle
  migrazioni nuove della pila (`20261129110000_security_team.sql`,
  `20261129120000_security_team_columns.sql`, `20261129130000_intervention_rules.sql`,
  `20261129140000_approvable_types.sql`, `20261129150000_approval_withdraw_completo.sql`), `supabase test db` (nuovi `security_team`,
  `security_team_columns`, `intervention_rules`, `approvable_types`), tipi generati
  (`supabase gen types typescript --local`, poi i cast `as unknown as` da togliere) e prova nel
  browser dei blocchi 1–5.
  → **`feat/rifiniture-ux`** (**0.32.2**, patch): Kickoff nelle evolutive, conferma di «Scollega»,
  pagina di ritorno dopo un accesso Microsoft fallito, `/login` per chi è già dentro, codice
  duplicato al primo passo del wizard, collegamento Microsoft in un'altra scheda, «Segna tutte
  come lette», Chiuso di progetto e intervento spiegati, conferma di «Sospendi». Solo controlli
  statici; resto dell'analisi in `TODO.md` («Dall'analisi del 2026-11-29»).
  → **`feat/skill-completo`** (**0.32.3**): una skill su un documento Approvato può riportarlo
  Completo (con il testo cambiato), i dati di approvazione lasciati li svuota il server; migrazione
  `20261129150000_approval_withdraw_completo.sql`. Da provare con una skill vera via MCP su PSW
  (documento Approvato → aggiornamento → Completo → notifica a chi approva).
  → **`feat/sicurezza-bug`** (**0.33.0**, numero subito perché cambia l'MCP): sicurezza e bug noti
  di `TODO.md`. Indice scritto solo dal server (`reindexProject` con la service role dopo il
  controllo admin/PM; migrazione `20261129160000_index_server_only.sql`), consenso OAuth
  ricontrollato e nome del client dall'indirizzo di ritorno, `.`/`..` rifiutati nei percorsi
  Graph, `/amministrazione` solo admin, refresh token Microsoft cifrato (`MICROSOFT_TOKEN_KEY`),
  conferma prima di scavalcare il blocco di Office (parametro MCP `force`), rinomine GitLab
  seguite dal webhook, nomi Teams per Feature, intervento chiuso non modificabile (migrazione
  `20261129170000_intervention_closed.sql`), `moveDocument` atomico, I01 nelle notifiche. Solo
  controlli statici e build: prove nella sezione «Prova al PC di `feat/sicurezza-bug`».
- **Punto 3 dei funzionali urgenti fermo** (decisione del 2026-11-28): RACI di T3.1, T4.1 e T1.4
  (seed o Guida ASDP?) da decidere col team prima della migrazione dei permessi.
- **Branch** (2026-11-29): `master` (principale), `develop` (fermo a `0.19.1`, `c62abf0`), `unificazione` (unita in
  `master`, si può eliminare). I branch `feat/*` (tutti uniti in `master`) sono eliminati in locale e su origin;
  le sezioni qui sotto che li citano sono storia: le prove si fanno ora su `master`.
- **0.23.0** su `master`: editor con menu "/" e menu sulla selezione.
- **Ultimo lavoro** (0.21–0.22, pagina del documento): domande D[N] con quattro stati e riquadri
  colorati, pannello Domande, salto e lampeggio; punto di lettura che resta fermo tra lettura e
  modifica, doppio clic per modificare; indice sincronizzato con l'editor e pannello destro
  riducibile; editor con la spaziatura della lettura.
- **Cloud di test**: spento dal 2026-11-20 (vedi "Come riaccendere il cloud di test").
- **Integrazione Microsoft/Teams**: attiva solo per Lorenzo in locale (condizione dell'IT).

## Prossimi passi

**Lista ordinata delle priorità: [`docs/ROADMAP.md`](ROADMAP.md)** (dal 2026-11-28; prima voce il
profilo progetto Nuovo/Evolutiva). Qui sotto il dettaglio dei lavori già avviati.

0. **Consolidamento** (analisi indipendente del codice del 2026-11-27). Blocco 1 fatto in 0.22.3,
   prossimo passo per persona e feedback delle azioni in 0.24.0 (toast solo nella pagina del
   documento; le altre schermate hanno ancora il testo accanto ai pulsanti), dashboard «Tocca a
   me» in 0.26.0 e risposta alle D[N] con un clic in 0.27.0 (branch da unire). Poi da valutare:
   notifiche (approvatore e autore), mobile; tipi Supabase generati; reindex più leggero.
   Prima di dare l'app al team: fatti su `feat/sicurezza-team`, da provare: redirect `next`,
   immagini remote nel PDF, repo unica per progetto, percorsi d'indice solo sotto `docs_root`,
   repo documenti solo dall'admin, stato di approvazione nell'indice solo da chi approva.
1. Provare a mano la pagina del documento 0.21–0.22 (pannello ridotto, editor) e decidere se fare
   i riquadri D[N] e "Da chiarire" anche in modifica (plugin di decorazioni ProseMirror, senza
   toccare il Markdown salvato). Lampeggio a velo e riquadri tondi sono già in `master`. Con i
   riquadri in modifica andrebbe valutata anche l'evidenza dei punti risolti (0.25.0).
2. Plugin `asdp` in `dst-claude-skills`:
   - `main`: **asdp 0.17.0** e asdp-project 0.2.7 (versione solo nel frontespizio, nomi file senza
     `-vX.Y`, revisioni sullo stesso file, niente Change log nei template), unite da
     `feature/versione-frontespizio` (`b81ba4d`). Pushato con il tag `0.14.0` della marketplace il
     2026-11-27.
   - `feature/asdp-mcp`: lavoro sul server MCP (0.14.0–0.16.2) con `main` unito, **asdp 0.18.0**
     (`58cdf7b`); il merge futuro in `main` è pulito. Non pushato e **non va portato su `main`**
     finché `.mcp.json` punta al server di prova. Backup del commit prima della separazione:
     branch `backup/asdp-mcp-0.17`, da eliminare dopo la verifica.
   - Da provare: t1-4 via MCP su PSW (stesso percorso, `versione` +1, un solo documento in
     mappa). Nella sandbox GitLab resta `asdp/requirements/PFS-RequirementsConsolidated-v0.1.md`
     (`asdp-sandbox/sandbox-test`): da rinominare o cancellare a mano.
3. Riaccendere il cloud di test per la prova completa: migrazioni (vedi "Da fare sul cloud"),
   nuovo invito di prova, plugin da Claude Desktop (Cowork e chat), poi rispegnere.
4. Analisi GDPR per l'IT: è la condizione per aprire la parte Microsoft/Teams ad altri utenti e al
   cloud (punti in `TODO.md`, "File di progetto da Teams").
5. Roadmap funzionale (ordine deciso il 2026-11-25): ponte passo → Claude (prompt MCP per passo,
   pagina "Collega Claude"), approvazione assistita da AI/MCP. Risposta alle D[N] con un clic e
   dashboard «Tocca a me» fatte il 2026-11-28 (0.26.0–0.27.0). Da allineare prima del ponte: le
   skill in aggiornamento svuotano l'approvazione e il server rifiuta il salvataggio a chi non
   approva (`TODO.md`, "Framework e permessi"). Dettagli in `docs/ARCHITETTURA.md` §7.

## Prova in locale della pila feat/

Da fare al PC per provare tutta la pila fino a `feat/interventi`, poi le prove di "Da provare".

1. **Branch**: `git fetch && git switch feat/interventi && git pull` (contiene anche
   `feat/notifiche`, `feat/profilo-progetto`, `feat/file-supporto` e `feat/skill-approvati-t43`, con
   CI, 0.26.0, 0.27.0, 0.28.0, 0.29.0, 0.30.0). Se `feat/interventi` non c'è ancora sul PC:
   `git switch -c feat/interventi origin/feat/interventi`.
2. **Dipendenze**: `pnpm install`.
3. **Database** (Docker acceso): `pnpm exec supabase start`, poi una delle due:
   - `pnpm exec supabase migration up`: applica solo le migrazioni nuove
     (`20261128150000_support_files.sql`, corretta il 2026-11-28 perché falliva sempre,
     `20261128180000_document_types_optional.sql`, `20261128200000_notifications.sql`,
     `20261128203722_notification_kind.sql` e `20261129100000_interventions.sql`) e **tiene i dati locali** (PSW, account Microsoft
     collegati). Consigliato.
   - `pnpm exec supabase db reset`: database pulito con il solo seed; **cancella PSW** e gli altri
     dati locali.
4. **Test RLS**: `pnpm exec supabase test db` (ci sono i nuovi `support_files.test.sql`,
   `document_types_optional.test.sql`, `notifications.test.sql` e `interventions.test.sql`, mai
   eseguito; i 14 file precedenti passano su un database pulito, provato nel cloud il 2026-11-28). Con i dati
   locali in più 7 test falliscono per i conteggi: è noto, non dipende dalle migrazioni.
5. **Controlli**: `pnpm exec next typegen && pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`,
   `pnpm build`.
6. **App**: `pnpm dev`, accesso con gli utenti del seed `admin@`, `pm@`, `tl@`, `af@`, `nessuno@`
   (dominio `asdp.test`).
7. **Reindicizza** su ogni progetto con file (PSW compreso): i file `T4.3-F…-US…` diventano
   `T4.3-part`, quelli in `asdp/supporto/` prendono il tipo `SUPPORTO` e ogni documento il suo
   intervento.
8. **MCP**: ricollegare Claude al server locale; `serverInfo` deve dire **0.30.0** e devono
   esserci i tool `move_document` e `delete_document`. Con la Desktop Extension di `mcpb/`, se i
   tool non compaiono reinstallarla.
9. **Prove**, in quest'ordine, con le voci di "Da provare" qui sotto: Dashboard (0.26.0), Rispondi
   alle D[N] (0.27.0), skill su un documento Approvato e file T4.3 per User Story
   (`feat/skill-approvati-t43`), file di supporto (0.28.0), percorso dell'evolutiva (0.29.0),
   notifiche (`feat/notifiche`, su PSW con due utenti dello stesso team, uno che modifica il tipo
   e uno che lo approva, in due browser o una finestra anonima: «Segna come completo» → a chi
   approva compaiono numero e notifica; «Richiedi modifiche» → a chi modifica, con il motivo;
   aprire `/notifiche` azzera il numero; le proprie azioni non compaiono; un salvataggio dall'MCP
   con il messaggio «Approva …» non genera notifiche), interventi (0.30.0, voce in "Da provare").
   Prove con file e Teams solo su PSW.
10. **Dopo**: un problema si corregge sul branch della pila che lo contiene e si porta con un merge
    nei branch sopra; se va tutto bene, merge in `master` e tag (`0.25.0` mancante, poi `0.26.0`,
    `0.27.0`, `0.28.0`, `0.29.0`, poi il numero delle notifiche, `0.30.0`).

## Prova al PC di `feat/sicurezza-bug`

Branch in cima alla pila (contiene tutti quelli sotto). Fatto nel cloud il 2026-11-29: typegen,
`tsc`, lint, Vitest (113), build. **Mai eseguiti**: migrazioni, pgTAP, browser, MCP, webhook.

1. **Branch**: `git fetch && git switch feat/sicurezza-bug` (la prima volta:
   `git switch -c feat/sicurezza-bug origin/feat/sicurezza-bug`), poi `pnpm install`.
2. **Chiave dei token Microsoft**: in `.env.local` aggiungere
   `MICROSOFT_TOKEN_KEY=<output di openssl rand -base64 32>` (senza openssl:
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`). Senza, con Microsoft attivo,
   la scheda File dà errore. Il token già salvato in chiaro funziona e al primo uso viene riscritto
   cifrato. Se un giorno la chiave cambia, basta ricollegare l'account Microsoft.
3. **Migrazioni** (Docker acceso, `pnpm exec supabase start`): `pnpm exec supabase migration up`
   applica quelle mancanti della pila; le due nuove di questo branch sono
   `20261129160000_index_server_only.sql` e `20261129170000_intervention_closed.sql`. In
   alternativa `pnpm exec supabase db reset` (cancella PSW e i dati locali).
4. **pgTAP**: `pnpm exec supabase test db`. Nuovi: `index_server_only.test.sql`,
   `intervention_closed.test.sql`; un caso in più in `support_files.test.sql`. Con i dati locali
   in più 7 test noti falliscono per i conteggi.
5. **Controlli**: `pnpm exec next typegen && pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`,
   `pnpm build`.
6. **Prove a mano** (`pnpm dev`, utenti del seed, file e Teams solo su PSW):
   - **Reindicizza** come `pm@` su Portale Fornitori e come `admin@`: funziona come prima. Come
     `tl@` il pulsante non c'è (o, se chiamato, dà «Solo l'amministratore o il PM…»).
   - **PM via API** (facoltativo): con il token di `pm@`, un `PATCH` PostgREST su `documents` di
     un T2.4 non cambia niente; lo copre già il pgTAP.
   - **Consenso OAuth**: ricollegare Claude al server locale; la pagina dice «Autorizza Claude» (o
     «Claude Code da terminale»), «Consenti» porta a termine il collegamento.
   - **Cartelle Teams**: «Nuova cartella» e «Sposta» funzionano come prima. Un percorso con `..`
     non si ottiene dall'interfaccia: lo coprono il controllo nel codice e la revisione.
   - **`/amministrazione`** con `pm@`: pagina 404; con `admin@` le due schede. Pagina di un
     utente: link «← Utenti».
   - **Token cifrato**: dopo aver aperto la scheda File di PSW, in Studio
     (`http://127.0.0.1:54323`) `microsoft_accounts.refresh_token` inizia con `v1:`.
   - **Blocco di Office**: aprire un .docx di PSW in Word per il web, poi dall'app Rinomina,
     Sposta ed Elimina: compare l'avviso con «Procedi comunque» / «Sposta comunque» / «Elimina
     comunque», che completa l'azione. Con il file chiuso da tempo: nessun avviso. Lo stesso con
     la selezione multipla. MCP: `serverInfo` **0.33.0**; `delete_project_file` sul file aperto
     risponde «aperto in modifica…», con `force: true` lo elimina.
   - **Rinomina su GitLab** (sandbox, con il webhook attivo verso l'app, quindi sul cloud o con
     un tunnel): `git mv` di un documento con attività e pubblicazione, push; nell'app il documento
     ha lo stesso stato, la Cronologia/Attività e la pubblicazione restano. In locale senza webhook:
     non provabile, «Reindicizza» tratta la rinomina come file nuovo (limite noto).
   - **Teams per Feature**: pubblicare due T4.3-part con lo stesso titolo: due file diversi
     (`T4.3-F01-US01 – …`, `T4.3-F01-US02 – …`). I T4.2/T4.3 già pubblicati prima, ripubblicati,
     creano un file col nome nuovo: quello vecchio va tolto a mano dalla cartella.
   - **Intervento chiuso**: chiudere I02 di «Evolutiva di prova»: «Modifica» sparisce; «Riapri» e
     poi «Modifica» funzionano.
   - **Sposta un file di supporto** (`riunioni/kickoff` → `archivio/kickoff`): compare una sola
     volta nella scheda File, al percorso nuovo.
   - **Notifiche**: in un progetto con I01 e I02, una notifica su un documento di I01 mostra «I01»;
     in un progetto con il solo I01 nessun codice.
7. **Dopo**: problemi corretti su `feat/sicurezza-bug`; se va tutto bene, merge della pila in
   `master` e tag come da «Prova in locale della pila feat/» (punto 10), più `0.33.0`.

## Da provare

Funzioni committate ma non provate fino in fondo. Prove con file e Teams **sempre su PSW**
(Prova Setup Workspace), mai su PFS.

- **Interventi** (0.30.0, `feat/interventi`), su PSW:
  - dopo la migrazione ogni progetto ha I01 con la sua natura e fase; Percorso, intestazione,
    lista Progetti e Dashboard come prima;
  - con `tl@` aprire «Evolutiva di prova» (I02): il Percorso passa a I02 dalla Fase 1 (kickoff
    facoltativo), T2.4 Approvato compare «da rivedere» come prossimo passo; «Nessuna modifica per
    I02» nella pagina di T2.4 lo chiude e resta in Attività recente; con `af@` il pulsante non c'è;
  - via MCP «crea i Requisiti Consolidati per l'intervento I02»: il file va in
    `asdp/interventi/I02/requirements/…` e compare solo nella mappa di I02; senza `intervention`,
    con I01 e I02 aperti, l'errore elenca gli interventi; `get_project` con e senza `intervention`;
  - «Chiudi intervento» con passi aperti (avviso, non blocca), «Riapri», «Modifica»; con `pm@`
    «Torna alla Fase» non c'è, con `admin@` sì; Dashboard con una riga per I01 e una per I02;
  - un progetto nuovo dal wizard nasce con I01 della natura scelta.

- **Dashboard** (0.26.0): con `af@`, `tl@`, `pm@` del seed controllare le quattro sezioni (Tocca a
  te, In attesa di altri, Scadenze, I tuoi progetti) e che «Tocca a te» coincida con il badge del
  Prossimo passo; un «Richiedi modifiche» deve comparire con motivo a chi scrive il documento;
  utente senza progetti (`nessuno@`): messaggio vuoto; accesso che arriva su `/dashboard`.
- **Rispondi alle D[N]** (0.27.0) su PSW: risposta semplice, «Altro» con testo, «Cambia
  risposta», «Da decidere» (rimandata), conflitto con un salvataggio da un'altra scheda; diff in
  Cronologia solo sulle righe delle opzioni; pulsante assente nella T1.4 e per chi ha solo "view".
- **CI**: primo run su GitHub dopo il push del branch.
- **Skill su un documento Approvato** (`feat/skill-approvati-t43`): con `af@` aggiornare via MCP i
  Requisiti Consolidati approvati (stato In corso, approvazione vuota, testo cambiato): il
  salvataggio passa e il commit ha «Approvazione annullata». Lo stesso senza cambi al testo deve
  essere rifiutato.
- **File T4.3 per User Story** (`feat/skill-approvati-t43`): un `T4.3-F01-US01.md` senza
  `template_origine`, dopo «Reindicizza», compare nella Fase 4 sotto Task + Scaffold.
- **File di supporto** (0.28.0, `feat/file-supporto`), dopo `supabase db reset` e su PSW:
  scheda File → File di supporto con e senza Microsoft attivo; Nuovo file `riunioni/kickoff`
  (crea `asdp/supporto/riunioni/kickoff.md` e apre l'editor); modifica con `af@` senza pulsanti
  di approvazione né stato; Rinomina o sposta in `archivio/kickoff.md`, Elimina (commit su
  GitLab a nome dell'utente, indice e attività aggiornati); percorso in testa al file che torna
  alla cartella; il file non compare più tra gli «Altri file» del Percorso. MCP:
  `create_document` / `update_document` / `move_document` / `delete_document` su un file di
  supporto; `move_document` su una T1.4 rifiutato. pgTAP `support_files.test.sql` da eseguire.
- **Percorso dell'evolutiva** (0.29.0, `feat/profilo-progetto`): un progetto Evolutiva senza
  documenti ha come Prossimo passo i Requisiti Consolidati (P1.3); T0.1a, T0.1, T2.2 e T3.1 hanno
  l'etichetta «Facoltativo», non contano come arretrati né nell'avanzamento (mappa, lista Progetti,
  dashboard). Creata una T2.2, entra nel conteggio della Fase 2. Cambiando la natura in
  Impostazioni il Percorso si aggiorna. Un Greenfield è uguale a prima. MCP: `get_project` con
  `optional` per tipo, `next_step` che salta i facoltativi. Guida: pagina Percorso. pgTAP
  `document_types_optional.test.sql` da eseguire.

- **«Tocca a te»** (0.24.0): con un utente del seed che ha il ruolo del passo (es. TL su Portale
  Fornitori) la scheda «Prossimo passo» mostra il badge.
- **Ruoli diversi da admin**: cambio di fase come PM (0.20.0); pagina Progetti con `pm@`
  (0.13.0); creazione progetto vista da `pm@` e `tl@` (0.12.0); utente senza ruolo PM e link
  GitLab (0.9.0).
- **File Teams (PSW)**: eliminazione e spostamento di un file appena chiuso in Word per il web e
  link `action=view` (0.19.1); rinomina di un file che resta e filtro "Solo io" con un secondo
  utente nella vista Attività (0.19.0); selezione multipla con Sposta/Elimina (0.13.0);
  sostituzione con nuova versione e trascinamento reale di file (0.15.0); dialog "Pubblicato su
  Teams" e chip "Documento ASDP" nella scheda File (0.18.0); Ripubblica (0.19.3).
- **MCP Office (PSW, cartella `Prova MCP Office`)**: PowerPoint ed Excel, conflitto di etag, file
  reali con stili e sezioni (0.17.0–0.18.0). Word è provato.
- **MCP**: attività "con Claude" nella scheda Percorso (0.14.0); `get_project.setup` via MCP
  (0.12.0).
- **Creazione progetto**: "Crea su GitLab" dal wizard e canale Teams su un Team di test (0.12.0).
- **Accesso con Microsoft**: collegamento a un utente email già esistente con la stessa email; MCP
  locale dopo il cambio di `api.external_url`.
- **Desktop Extension di sviluppo** (`mcpb/`): installazione in Claude Desktop, login con un
  utente del seed, tool visibili (server del plugin disattivato).
- **Editor**: come appaiono i commenti HTML del corpo (in lettura sono nascosti).
- **Consolidamento (0.22.3)**: conferma del salvataggio non a blocchi; pagina «Qualcosa non ha
  funzionato» con GitLab irraggiungibile. Provati su PSW il 2026-11-27: YAML rotto (Reindicizza,
  pagina con avviso, MCP `read_document`) e rifiuto MCP senza frontespizio o con YAML rotto.
- **pgTAP**: rilanciare dopo un `supabase db reset` (con i dati locali in più 7 test falliscono
  per i conteggi, non per le migrazioni).

## Da fare sul cloud (alla prossima riaccensione)

- **Migrazioni**: sul cloud ci sono solo le prime 5 (fino a `20261122000000_document_edit.sql`).
  Applicare tutte le successive con `pnpm exec supabase db push --remote`, poi "Reindicizza" su
  ogni progetto (serve per `documents.questions` e il numero GitLab delle repo). Tra queste
  `20261127170350_phase_back_admin_only.sql` (solo l'admin torna a una fase precedente) e
  `20261128150000_support_files.sql` (file di supporto) e
  `20261128180000_document_types_optional.sql` (tipi facoltativi per l'evolutiva).
- **Ultimo deploy**: controllare che sia `master` attuale (Vercel era in pausa durante alcuni
  push); se no, Redeploy.
- **Invito**: nuovo invito di prova; sbloccare `belluzzino@gmail.com` con "Reimposta password" o
  eliminarlo e reinvitarlo.
- **Accesso con Microsoft** (solo dopo avviso all'IT): redirect
  `https://uirrkpvkrhuvbobthrna.supabase.co/auth/v1/callback` in Entra, `config push` con
  `MICROSOFT_CLIENT_ID/SECRET` nell'env della shell; verificare se DST ha domini email oltre
  `dstech.it` (lista nell'hook `before_user_created`).
- **File Teams** (solo dopo l'analisi GDPR): URI di produzione nell'app registration
  (`REDIRECT_URI` oggi fisso su localhost in `src/lib/microsoft.ts`), variabili `MICROSOFT_*` su
  Vercel.
  - Tra queste **`MICROSOFT_TOKEN_KEY`** (dalla 0.33.0): chiave nuova, diversa da quella locale
    (`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`), su Vercel come
    "Sensitive" per Production, poi Redeploy. Senza, con Microsoft attivo, la scheda File dà errore.
    Non va cambiata dopo: con una chiave nuova gli utenti devono ricollegare l'account Microsoft.
    Su Supabase non serve nulla (cifra l'app).
- **Altro**: `GITLAB_PROJECTS_GROUP` su Vercel e token di gruppo GitLab; PDF dell'export su Vercel
  (Chromium); regione delle funzioni `fra1` invece di `iad1`.

## Rischi e problemi aperti

- **Blocco dei file di Word per il web**: dalla 0.33.0 (`feat/sicurezza-bug`) rinomina, sposta ed
  elimina provano senza scavalcare il blocco e chiedono conferma sul 423 (`force` nell'MCP). Da
  provare (sezione «Prova al PC di `feat/sicurezza-bug`»).
- **Tag mancanti**: le versioni `0.12.0`, `0.14.0`, `0.16.0`–`0.19.2` sono su `master` senza tag
  (e `0.21.0`, che non ha un commit suo); manca anche `0.25.0` (`ae90628`). Da decidere se
  taggarle sui commit di rilascio.
- **Sessioni cloud di Claude Code** (regole del 2026-11-28): il hook
  `.claude/hooks/session-start.sh` gira solo nel cloud (`CLAUDE_CODE_REMOTE=true`; sul PC, con
  Claude Code locale o dal terminale, esce subito). Fa `pnpm install` e stampa le regole, che
  entrano nel contesto solo delle sessioni cloud: per questo non stanno in `AGENTS.md`. Docker e
  Supabase locale **non partono più da soli**: si avviano solo su richiesta esplicita con
  `bash scripts/cloud-supabase.sh` (esito in `/tmp/asdp-supabase.log`, `.env.local` creato se
  manca; sul PC lo script si rifiuta). Finché non sono attivi Claude non li usa, e se un passo ne
  ha bisogno (pgTAP, migrazioni, browser) lo segnala e chiede. Le prove con documenti veri
  restano in locale. Vale per le sessioni che partono da un branch che contiene il hook (oggi
  `feat/notifiche`; per tutte, dopo il merge in `master`).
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
| 2d — server MCP | Quasi fatta: tool di lettura, scrittura, file Teams e Office; skill del plugin che salvano dall'MCP (branch `feature/asdp-mcp`). Manca la verifica da Cowork e chat di Claude Desktop sul cloud |
| 2e — Guida nell'app | Fatta (0.3.0); manca la rilettura dei testi da parte del team |
| 2f — ponte passo → Claude | In parte: "Copia prompt", `next_step` in `get_project`. Mancano prompt MCP per passo e pagina "Collega Claude" |
| 3 — gate e approvazioni | Flusso manuale e coda `/approvazioni` fatti; mancano AI/MCP ed evidenza in Storage |
| 3b | Fase modificabile fatta (0.20.0); dashboard «Tocca a me» fatta (0.26.0, da unire); percorso dell'evolutiva fatto (0.29.0, da provare e unire); BugFix da fare |
| 5 | D[N] evidenziate e con stati (0.21.0); risposta con un clic fatta (0.27.0, da unire) |
| 6 | Esporta e Pubblica su Teams fatti (0.16.0); login Microsoft fatto in locale |
| 7 — file Teams | 7a, 7b, 7c fatti (tool MCP dei file e Office), solo per Lorenzo in locale |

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
