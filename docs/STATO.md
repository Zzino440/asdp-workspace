# Stato del lavoro

> Istantanea operativa: dove siamo, cosa viene dopo, cosa resta da provare. Va letta all'inizio
> di ogni sessione e aggiornata alla fine di ogni passo (anche a metà di un piano).
> Cosa è cambiato in ogni versione: `CHANGELOG.md`. Architettura e milestone:
> `docs/ARCHITETTURA.md`. Idee e lavori non pianificati: `TODO.md`. Priorità: `docs/ROADMAP.md`.
>
> Regola di scrittura: qui solo ciò che serve per ripartire. Quando una cosa è fatta e provata
> esce da "Da provare"; il racconto di come è stata fatta sta nel CHANGELOG e nei commit.

**Ultimo aggiornamento**: 2026-11-29 notte — Lorenzo Belli con Claude Code (registro «Domande
risolte»: app 0.38.0, plugin asdp 0.21.0 su `feature/asdp-mcp`).

## Dove siamo

- **Versione**: `0.38.0` su `master`, non pushata (domanda e risposta dei punti risolti, dal
  registro `## Domande risolte` che scrivono le skill); `0.37.2` pushata. Tutta la pila `feat/*` (0.25.0–0.34.0) e il lavoro della sera
  (0.35.0–0.37.1) sono in `master`; la storia di ogni versione è nel CHANGELOG.
- **Branch**: `master` (principale) e `develop` (fermo a `0.19.1`, `c62abf0`). I branch `feat/*` e
  `unificazione` sono eliminati in locale e su origin. Lo sviluppo nuovo parte da `master`.
- **Tag**: solo le MINOR da `0.25.0` a `0.37.0` sui commit di `master` che alzano la versione,
  più `0.37.1`. Le PATCH intermedie non hanno tag (decisione di Lorenzo del 2026-11-29).
- **DB locale**: tutte le migrazioni applicate fino a `20261129185324_intervention_delete.sql`
  (da applicare: `20261129193000_intervention_codes_retired.sql`, vedi «Da provare»). Cloud: fermo
  alle prime 5 (sezione «Da fare sul cloud»).
- **pgTAP**: in CI su DB pulito passano tutti (job `rls`, dal run #42 con `security_team_columns`
  corretto). In locale falliscono i file che contano righe, perché ci sono dati oltre il seed
  (PSW, `admin@asdp.test` non più admin): non dipende dalle migrazioni. Per un risultato pulito
  serve `pnpm exec supabase db reset`, che però cancella PSW (ROADMAP voce 14).
- **Interventi** (0.30.0–0.37.1): I01, I02… dentro il progetto con natura, fase e documenti
  propri; documenti di prodotto T2.2/T2.4 da rivedere o confermare; intervento corrente nel
  selettore dell'intestazione e ricordato in un cookie; eliminazione (admin e PM, mai I01). Design
  in `docs/ANALISI-INTERVENTI.md`. Il codice di un intervento eliminato non si riusa
  (`retired_intervention_codes`, da applicare).
- **Notifiche** (0.35.0): campanella e `/notifiche` con sezioni Nuove/Lette, filtri, letta
  all'apertura del documento e segno manuale.
- **File di supporto** (0.28.0, 0.36.0): Markdown in `asdp/supporto/` con navigatore come la
  scheda Teams (trascinamento, Carica, ricerca, Scarica); MCP `upload_support_files`.
- **Sicurezza prima del team** (0.33.0): indice scritto solo dal server, repo documenti solo
  dall'admin, refresh token Microsoft cifrato (`MICROSOFT_TOKEN_KEY` in `.env.local`).
- **Plugin `asdp`** in `dst-claude-skills`: `main` a 0.19.0 (pushato). `feature/asdp-mcp` ha unito
  `main` (0.20.0, dentro anche `feature/percorso-parallelo`) e ha il registro `Domande risolte`
  (0.21.0); non pushato, **non va portato su `main`** finché `.mcp.json` punta al server di prova.
  Backup `backup/asdp-mcp-0.17` da eliminare dopo la verifica.
- **RACI di T3.1, T4.1 e T1.4** fermi: da decidere col team (ROADMAP voce 3).
- **Cloud di test**: spento dal 2026-11-20 (vedi «Come riaccendere il cloud di test»).
- **Integrazione Microsoft/Teams**: attiva solo per Lorenzo in locale (condizione dell'IT).

## Prossimi passi

**Lista ordinata delle priorità: [`docs/ROADMAP.md`](ROADMAP.md).** Qui solo cosa resta aperto
fuori da quella lista.

1. Le prove di «Da provare» qui sotto, partendo da quelle delle versioni 0.30.0–0.37.1.
2. Plugin `asdp`: prova di t1-4 via MCP su PSW (stesso percorso,
   `versione` +1, un solo documento in mappa).
3. Analisi GDPR per l'IT: condizione per aprire Microsoft/Teams ad altri utenti e al cloud
   (`TODO.md`, «File di progetto da Teams»).
4. Riaccendere il cloud di test per la prova completa (sezione «Da fare sul cloud»), poi
   rispegnere.

## Da provare

Funzioni in `master` non provate fino in fondo. Prove con file e Teams **sempre su PSW** (Prova
Setup Workspace), mai su PFS. Quando una voce è provata si toglie da qui.

### Preparazione al PC

1. `git pull` su `master`, `pnpm install`.
2. Docker acceso, `pnpm exec supabase start`, poi `pnpm exec supabase migration up` (tiene PSW;
   `db reset` dà un DB pulito ma cancella PSW e gli account Microsoft collegati).
3. `pnpm exec supabase test db` (nuovo `intervention_codes_retired.test.sql`; in locale i
   fallimenti sui conteggi sono noti, vedi «Dove siamo»).
4. `pnpm exec next typegen && pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build`.
5. `pnpm dev` (127.0.0.1:4100), utenti del seed `admin@`, `pm@`, `tl@`, `af@`, `nessuno@`
   (dominio `asdp.test`). Dopo una migrazione che tocca l'indice: «Reindicizza» sui progetti.
6. MCP: ricollegare Claude al server locale; `serverInfo` deve dire la versione di
   `package.json`. Con la Desktop Extension di `mcpb/`, se i tool non compaiono reinstallarla.

### Registro «Domande risolte» (0.38.0, skill asdp 0.21.0)

1. Su PSW, T2.2: rispondere a D2–D4 e rilanciare `t2-2-architecture` dal plugin di
   `feature/asdp-mcp`: ogni D applicata deve togliere il blocco, lasciare `→ risolto da` e una riga
   in `## Domande risolte` (ultima sezione). La riga di D1 è stata aggiunta a mano (titolo
   «Regione Azure» ricostruito, non copiato dalla v0.1).
2. Nell'app: tooltip delle etichette «Risolta · Dn»; Risolte con una riga per D e la freccia per i punti;
   gruppi del pannello richiudibili, con lo stato che resta dopo un ricaricamento.

### Interventi (0.30.0–0.37.1)

- Ogni progetto ha I01 con la sua natura e fase; Percorso, intestazione, lista Progetti e
  Dashboard come prima; un progetto nuovo dal wizard nasce con I01 della natura scelta.
- Con `tl@` aprire «Evolutiva di prova» (I02): il Percorso parte dalla Fase 1 (kickoff
  facoltativo), T2.4 Approvato compare «da rivedere» come prossimo passo; «Nessuna modifica per
  I02» lo chiude e resta in Attività recente; con `af@` il pulsante non c'è.
- Via MCP «crea i Requisiti Consolidati per l'intervento I02»: il file va in
  `asdp/interventi/I02/requirements/…` e compare solo nella mappa di I02; senza `intervention`, con
  I01 e I02 aperti, l'errore elenca gli interventi; `get_project` con e senza `intervention`.
- «Chiudi intervento» con passi aperti (avviso, non blocca): «Modifica» sparisce; «Riapri» e poi
  «Modifica» funzionano. Con `pm@` «Torna alla Fase» non c'è, con `admin@` sì.
- **Elimina intervento**: pulsante presente con `pm@`, assente con `tl@`. Eliminato l'ultimo
  intervento (es. I04), «Nuovo intervento» crea I05, non di nuovo I04.
- Notifiche in un progetto con I01 e I02: una notifica su un documento di I01 mostra «I01»; con
  il solo I01 nessun codice.

### Notifiche (0.35.0)

- Due utenti dello stesso team su PSW, in due browser: «Segna come completo» → a chi approva
  compaiono numero e notifica; «Richiedi modifiche» → a chi modifica, con il motivo; le proprie
  azioni non compaiono; una notifica letta torna Nuova con un evento nuovo sullo stesso documento.
- Un salvataggio dall'MCP con il messaggio «Approva …» non genera notifiche.

### File di supporto (0.28.0, 0.36.0)

- Trascinare una vera cartella con sottocartelle, sia nei file di supporto sia su Teams;
  Carica/trascina su Teams.
- MCP: «carica la cartella X del mio PC nei file di supporto di PSW», `on_existing`
  replace/keep, sposta/elimina una cartella, «copia da Teams il file Y nei file di supporto»;
  `move_document` su una T1.4 rifiutato.
- Un membro non admin né PM che carica un `.md` con `stato: Approvato`: il file compare in lista.
- Sposta un file (`riunioni/kickoff` → `archivio/kickoff`): compare una sola volta, al percorso
  nuovo.
- Limiti noti: una cartella provvisoria non si sceglie in «Sposta» (si usa Rinomina con
  `cartella/nome`); su Teams trascinando una cartella che esiste già i file uguali dentro non
  chiedono Sostituisci (Graph crea copie numerate).

### Sicurezza e bug noti (0.33.0)

- **Reindicizza** come `pm@` su Portale Fornitori e come `admin@`: funziona; come `tl@` il
  pulsante non c'è.
- **Consenso OAuth**: la pagina dice «Autorizza Claude» (o «Claude Code da terminale»),
  «Consenti» porta a termine il collegamento.
- **`/amministrazione`** con `pm@`: 404; con `admin@` le due schede; pagina di un utente con link
  «← Utenti».
- **Token cifrato**: dopo aver aperto la scheda File di PSW, in Studio
  (`http://127.0.0.1:54323`) `microsoft_accounts.refresh_token` inizia con `v1:`.
- **Blocco di Office**: un .docx di PSW aperto in Word per il web, poi Rinomina, Sposta ed
  Elimina dall'app: avviso con «Procedi comunque», che completa l'azione; con il file chiuso da
  tempo nessun avviso; lo stesso con la selezione multipla. MCP: `delete_project_file` sul file
  aperto risponde «aperto in modifica…», con `force: true` lo elimina.
- **Rinomina su GitLab** (serve il webhook verso l'app: cloud o tunnel): `git mv` di un documento
  con attività e pubblicazione, push; stato, Cronologia e pubblicazione restano. In locale senza
  webhook «Reindicizza» tratta la rinomina come file nuovo (limite noto).
- **Teams per Feature**: due T4.3-part con lo stesso titolo diventano due file diversi; i T4.2/T4.3
  ripubblicati creano un file col nome nuovo, quello vecchio va tolto a mano.

### Approvazione e skill (0.31.0, 0.32.3)

- Skill su un documento Approvato via MCP (con `af@`, Requisiti Consolidati): testo cambiato e
  stato In corso → passa, commit con «Approvazione annullata»; stato Completo → passa e notifica
  a chi approva (provato via MCP su PSW il 2026-11-29); senza cambi al testo → rifiutato.
- Approvazione e revoca via MCP rifiutate anche per chi approva.

### Percorso e dashboard (0.24.0–0.29.0, 0.34.0)

- **Dashboard** con `af@`, `tl@`, `pm@`: quattro sezioni; «Tocca a te» coincide con il badge del
  Prossimo passo; `nessuno@` vede il messaggio vuoto; l'accesso arriva su `/dashboard`.
- **Rispondi alle D[N]** su PSW: risposta semplice, «Altro» con testo, «Cambia risposta», «Da
  decidere», conflitto con un salvataggio da un'altra scheda; pulsante assente nella T1.4 e per
  chi ha solo "view". Ciclo spunta → blu → rilancio t2-2 → verde; D1–D4 di
  `asdp/architecture/PSW-Architecture.md` da riscrivere nel formato giusto (`#### D[N]` fuori
  dalla citazione).
- **Evolutiva**: un progetto Evolutiva senza documenti ha come Prossimo passo P1.3; T0.1a, T0.1,
  T2.2 e T3.1 «Facoltativo», fuori da arretrati e avanzamento; cambiando la natura il Percorso si
  aggiorna; un Greenfield è uguale a prima.
- **File T4.3 per User Story**: un `T4.3-F01-US01.md` senza `template_origine`, dopo
  «Reindicizza», compare nella Fase 4 sotto Task + Scaffold.

### Prove più vecchie ancora aperte

- **Ruoli diversi da admin**: cambio di fase come PM (0.20.0); pagina Progetti con `pm@`
  (0.13.0); creazione progetto vista da `pm@` e `tl@` (0.12.0).
- **File Teams (PSW)**: eliminazione e spostamento di un file appena chiuso in Word per il web
  (0.19.1); filtro "Solo io" con un secondo utente (0.19.0); sostituzione con nuova versione
  (0.15.0); dialog "Pubblicato su Teams" (0.18.0); Ripubblica (0.19.3).
- **MCP Office** (PSW, cartella `Prova MCP Office`): PowerPoint ed Excel, conflitto di etag
  (0.17.0–0.18.0). Word è provato.
- **MCP**: attività "con Claude" nella scheda Percorso (0.14.0); `get_project.setup` (0.12.0).
- **Creazione progetto**: "Crea su GitLab" dal wizard e canale Teams su un Team di test (0.12.0).
- **Accesso con Microsoft**: collegamento a un utente email già esistente con la stessa email.
- **Desktop Extension di sviluppo** (`mcpb/`): installazione, login con un utente del seed.
- **Editor**: come appaiono i commenti HTML del corpo; conferma del salvataggio non a blocchi.
- **Pagina del documento 0.21–0.22** (pannello ridotto, editor): serve per decidere la ROADMAP
  voce 11.

## Da fare sul cloud (alla prossima riaccensione)

- **Ordine**: prima Supabase e le migrazioni, poi Vercel. `master` (0.37.1) non funziona con lo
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

- **Blocco dei file di Word per il web**: dalla 0.33.0 rinomina, sposta ed elimina provano senza
  scavalcare il blocco e chiedono conferma sul 423 (`force` nell'MCP). Da provare («Da provare»,
  Sicurezza e bug noti).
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
| 2d — server MCP | Quasi fatta: tool di lettura, scrittura, file Teams e Office; skill del plugin che salvano dall'MCP (branch `feature/asdp-mcp`). Manca la verifica da Cowork e chat di Claude Desktop sul cloud |
| 2e — Guida nell'app | Fatta (0.3.0); manca la rilettura dei testi da parte del team |
| 2f — ponte passo → Claude | In parte: "Copia prompt", `next_step` in `get_project`. Mancano prompt MCP per passo e pagina "Collega Claude" |
| 3 — gate e approvazioni | Flusso manuale e coda `/approvazioni` fatti; mancano AI/MCP ed evidenza in Storage |
| 3b | Fase modificabile fatta (0.20.0); dashboard «Tocca a me» (0.26.0); percorso dell'evolutiva (0.29.0) e interventi (0.30.0–0.37.1), da provare; BugFix da fare |
| 5 | D[N] evidenziate e con stati (0.21.0); risposta con un clic (0.27.0, da provare) |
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
