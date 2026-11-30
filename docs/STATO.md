# Stato del lavoro

> Istantanea operativa: dove siamo, cosa viene dopo, cosa resta da provare. Va letta all'inizio
> di ogni sessione e aggiornata alla fine di ogni passo (anche a metà di un piano).
> Cosa è cambiato in ogni versione: `CHANGELOG.md`. Architettura e milestone:
> `docs/ARCHITETTURA.md`. Idee e lavori non pianificati: `TODO.md`. Priorità: `docs/ROADMAP.md`.
>
> Regola di scrittura: qui solo ciò che serve per ripartire. Quando una cosa è fatta e provata
> esce da "Da provare"; il racconto di come è stata fatta sta nel CHANGELOG e nei commit.

**Ultimo aggiornamento**: 2026-11-30 — Lorenzo Belli con Claude Code (riunioni da Fathom sul ramo
`feat/riunioni-fathom`, staccato da `master` 0.46.2, senza cambio di versione: vedi «Dove siamo»; prima 0.41.0–0.46.0 pagina del documento: modifiche richieste in vista,
Cronologia leggibile, confronto con l'ultima revisione, tabelle, Ctrl+S e link nell'editor, «Chiedi a Claude»,
ripristino di una versione; su `master`, non pushate né taggate; prima 0.40.1 dettaglio progetto più leggibile, su `master` (`2b3f8d1`),
pushata e taggata; prima 0.40.0 altre repo di codice nel
wizard Nuovo progetto, su `master` (`eabc5fb`), non pushata né taggata; prima 0.39.2 Feature richiudibili, su `master`, non pushata né taggata).

## Dove siamo

- **Riunioni da Fathom** (ROADMAP voce 22, ramo `feat/riunioni-fathom` da `master` 0.46.2, pushato, **non unito**;
  versione e CHANGELOG al merge: sarà una MINOR). Nei file di supporto «Importa da Fathom»
  (`fathom-import.tsx`, azioni in `progetti/fathom-actions.ts`): chiave API personale cifrata in `fathom_accounts`
  (migrazione `20261130011406_fathom_accounts.sql`), elenco delle riunioni degli ultimi 30 giorni
  (`src/lib/fathom.ts`), trascrizioni scelte salvate in `supporto/riunioni/` con un commit
  (`importMeetings` in `src/lib/documents/meetings.ts`, testo in `src/lib/meeting-file.ts`); il prompt di T0.1 e
  P1.3 nomina la cartella quando ha file (`meetingsLine` in `src/lib/prompts.ts`). Nessuna modifica a
  `src/lib/mcp/`. Spenta senza `FATHOM_TOKEN_KEY`. Passano test unitari, typecheck, lint e build; **non eseguiti**:
  pgTAP `fathom_accounts.test.sql` e la prova nel browser (in sessione cloud Supabase non era acceso), e
  **nessuna chiamata vera a Fathom** (client scritto sulla reference pubblica). Prova in «Da provare».
  Dalla stessa analisi: ROADMAP voce 23 (link per il cliente, rimandata) e `TODO.md` «Integrazioni».

- **Pagina del documento, serie in corso** (ROADMAP voce 20, sette passi, uno per versione). Fatto il passo 1,
  **0.41.0**: riquadro «Modifiche richieste da … il …» con motivo e «Copia prompt per Claude»
  (`changesRequested` in `[...path]/page.tsx` → `document-workspace.tsx`, `changesPrompt` in `src/lib/prompts.ts`).
  Provato nel browser su PSW: `T4.2-F05` è rimasto In corso con una richiesta di modifiche di prova
  («Prova: chiarire i gruppi Entra ID…»), due commit in più nella repo PSW. Passo 2, **0.42.0**: nella Cronologia
  la vista «Modifiche» dei Markdown mostra il testo formattato a blocchi (aggiunti, tolti, invariati richiusi) e i campi
  del frontespizio cambiati (`ChangesView` in `page.tsx`, `diffBlocks` in `src/lib/markdown-splice.ts`, `readVersion`
  con `previous`). Provato su PSW. Passo 3, **0.43.0**: etichette dei passi di approvazione in Cronologia,
  «Rispetto a» (`compare-select.tsx`, parametro `da`), link «Cosa è cambiato dall'ultima revisione» per chi approva un
  Completo e «da allora» nel riquadro delle modifiche richieste. **Da provare**: il link nell'intestazione su un documento
  Completo con una decisione precedente (visti solo etichette, `da` e selettore). Passo 4, **0.44.0**: comandi di righe e colonne
  nella barra dell'editor quando il cursore è in una tabella (`TABLE_TOOLS` in `milkdown-editor.tsx`; comandi gfm di
  Milkdown più `deleteRow`/`deleteColumn` di `@milkdown/kit/prose/tables`). Provati nell'editor senza salvare; **da
  provare**: salvare una tabella cambiata e guardarla in Cronologia. Passo 5, **0.44.1**: Ctrl+S, nota accanto a Salva,
  finestra del link (`openLink`/`applyLink` in `milkdown-editor.tsx`). **Da provare**: Ctrl+S con un salvataggio vero,
  aggiornare e togliere un link esistente. Passo 6, **0.45.0**: menu «Chiedi a Claude»
  (`ask-claude-menu.tsx`, voci costruite in `page.tsx`; in più rispetto al piano «Prepara la revisione» per chi approva,
  `reviewPrompt`). **Da provare**: «Prepara la revisione» su un documento Completo. Passo 7, **0.46.0**: «Ripristina questo
  testo» in Cronologia (`restoreVersion` in `src/lib/documents/`, `restore-version.tsx`), provato su
  `asdp/supporto/test.md` di PSW (ora ha il testo di una versione vecchia, «Tes»). **Da provare**: ripristino su un
  documento con frontespizio e su uno Approvato. Serie finita nel codice: restano le prove a mano segnate «Da provare»
  qui sopra, poi push e tag. **0.46.1**: in lettura il `<br />` che l'editor scrive per una riga vuota non si legge più come
  testo (`remarkLineBreaks` in `src/components/markdown.tsx`). **0.46.2**: da una versione della Cronologia si torna al testo attuale chiudendo
  la Cronologia, con Esc, dalla riga «← Testo attuale» in cima o dalla voce «Testo attuale» dell'elenco. **Da provare**:
  Esc con «Rispetto a» o «Ripristina» aperti (deve chiudere solo quelli). Dopo: ROADMAP voce 21 (commenti sul testo).

- **0.40.1** (`master`, `2b3f8d1`, pushata e taggata `0.40.1`): dettaglio progetto ridisegnato. Intestazione a tre
  righe con menu «⋯» (`project-menu.tsx`, al posto di `reindex-button.tsx`); riga dell'intervento con selettore a
  tendina (`intervention-bar.tsx`, `intervention-switch.tsx`); stepper delle fasi e link di aiuto in grigio
  (`project-map.tsx`); colonna destra riordinata; scheda File con una riga di controlli; Skeleton nei caricamenti
  (`skeletons.tsx`). Da provare: «Reindicizza da GitLab» dal menu (esito nel toast) e la vista senza permessi (AF).
  Artifact del design system riallineato (README: link di aiuto; card PhaseStepper; Skeleton tra gli stock).

- **0.40.0** (`master`, `eabc5fb`, non pushata né taggata): nel wizard Nuovo progetto «Aggiungi repo» sotto FE/BE, con ruolo, Nuova vuota o
  Esistente (`extra_repos` in `createProject`, `provisionGitLab` con lista `{ name, role }`). Provata nel browser e con
  creazione reale. Il progetto di prova **PREX** nel DB locale e il gruppo GitLab `asdp-sandbox/prex`
  (adsp, fe, mobile) restano (deciso da Lorenzo).

- **0.39.2** (`master`, non pushata né taggata): nella Fase 4 del Percorso ogni Feature è una riga
  richiudibile con pallini di stato e conteggio dei passi pronti (`FeatureGroup` in
  `project-map.tsx`); aperta all'inizio solo la Feature del Prossimo passo. Solo codice Feature,
  niente nome (deciso con Lorenzo). Da provare: «Voci aperte» punto 3.

- **0.39.1** (`master`, `31ed5db`, non pushata né taggata): la card dell'intervento in cima al Percorso
  diventa una riga sottile (natura e date) con il menu «⋯ Intervento» (Modifica, Chiudi/Riapri, Torna
  alla fase per l'admin, Elimina); «Passa alla Fase N+1» nella card del Prossimo passo. Da provare:
  il pulsante di cambio fase con una fase completa e la vista senza permessi (AF).
- **Versione**: `0.39.0` su `master`, pushata e taggata (Progetto di dettaglio T2.7, tipo facoltativo;
  prima 0.38.0, domanda e risposta dei punti risolti). Tutta la pila `feat/*` (0.25.0–0.34.0) e il lavoro della sera
  (0.35.0–0.37.1) sono in `master`; la storia di ogni versione è nel CHANGELOG.
- **T2.7** (0.39.0, mergiato in `master`): tipo T2.7 facoltativo in entrambe le nature, gate del TL, guida, MCP. Insieme alla
  skill `asdp:t2-7-detailed-design` (plugin `asdp` 0.22.0, `asdp-project` 0.2.8, `draft`) su `main`
  di `dst-claude-skills`, senza tag della marketplace. Decisioni prese con Lorenzo: uno
  stato solo (Approvato = design chiuso), mappa in T2.2 con il solo file, niente recap nell'ADR,
  scope intervento, gate proprio del TL. Versione snella per scelta: niente passi per riga della
  mappa né prerequisito della T4.2 nel Percorso finché l'uso reale non lo chiede (la prima versione,
  con parser della mappa, è stata scartata prima del commit).
- **Branch**: `master` (principale) e `develop` (fermo a `0.19.1`, `c62abf0`). I branch `feat/*` e
  `unificazione` sono eliminati in locale e su origin. Lo sviluppo nuovo parte da `master`, su un ramo
  `feat/` proprio: oggi `feat/riunioni-fathom`.
- **Tag**: solo le MINOR da `0.25.0` a `0.37.0` sui commit di `master` che alzano la versione,
  più `0.37.1`. Le PATCH intermedie non hanno tag (decisione di Lorenzo del 2026-11-29).
- **DB locale**: tutte le migrazioni applicate fino a
  `20261129212913_design_type.sql` (branch T2.7). Cloud: fermo alle prime 5 (sezione «Da fare sul cloud»).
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
- **Plugin `asdp`** in `dst-claude-skills`: `main` a 0.19.0 (pushato). `feature/asdp-mcp` ha unito
  `main` (0.20.0, dentro anche `feature/percorso-parallelo`) e ha il registro `Domande risolte`
  (0.21.0); pushato su origin, **non va portato su `main`** finché `.mcp.json` punta al server di prova.
  Backup `backup/asdp-mcp-0.17` da eliminare dopo la verifica.
- **RACI di T3.1, T4.1 e T1.4** fermi: da decidere col team (ROADMAP voce 3).
- **Cloud di test**: spento dal 2026-11-20 (vedi «Come riaccendere il cloud di test»).
- **Integrazione Microsoft/Teams**: attiva solo per Lorenzo in locale (condizione dell'IT).

## Prossimi passi

**Lista ordinata delle priorità: [`docs/ROADMAP.md`](ROADMAP.md).** Qui solo cosa resta aperto
fuori da quella lista.

1. Plugin `asdp`: prova di t1-4 via MCP su PSW (stesso percorso,
   `versione` +1, un solo documento in mappa).
2. Analisi GDPR per l'IT: condizione per aprire Microsoft/Teams ad altri utenti e al cloud
   (`TODO.md`, «File di progetto da Teams»).
3. Riaccendere il cloud di test per la prova completa (sezione «Da fare sul cloud»), poi
   rispegnere.

## Da provare

Funzioni in `master` non ancora provate fino in fondo. Prove con file e Teams **sempre su PSW** (Prova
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

### Voci aperte

Tutte le funzioni in `master` fino a 0.38.0 sono state provate da Lorenzo il 2026-11-29. Da
0.39.0 (T2.7):

1. PSW, I01: in Fase 2 compare «Progetto di dettaglio · Facoltativo». Dopo l'approvazione della T2.2,
   lanciare `asdp:t2-7-detailed-design` su APP-01 (plugin `asdp` 0.22.0):
   deve salvare `asdp/design/T2.7-OUTLOOK-SYNC.md`, riconosciuto come T2.7 e approvabile dal TL con
   il gate «Progetto di dettaglio approvato».
2. Valutare dopo la prova se servono i passi per riga della mappa e il prerequisito della T4.2 nel
   Percorso (versione scartata prima del commit).
3. Da 0.39.2 (Feature richiudibili in Fase 4): provare con più Feature (aperta solo quella del
   Prossimo passo), una Feature completa (spunta al posto del conteggio) e più Task + Scaffold
   nella stessa Feature. PSW I01 ha solo F05.
4. **Riunioni da Fathom** (ramo `feat/riunioni-fathom`). Preparazione: `git switch feat/riunioni-fathom`,
   `pnpm exec supabase migration up`, in `.env.local` `FATHOM_TOKEN_KEY` (già aggiunta il 2026-11-30, non cambiarla), riavvio di
   `pnpm dev`; `pnpm exec supabase test db` per `fathom_accounts.test.sql`. Poi su PSW, scheda File → File di supporto:
   - chiave sbagliata → messaggio d'errore; chiave vera (Fathom → Settings → API Access) → elenco delle riunioni;
   - guardare se l'elenco è completo e in ordine (la reference non dichiara l'ordine: se mancano le più recenti va
     stretta la finestra in `listRecentMeetings`);
   - importare due riunioni → un solo commit a tuo nome in `asdp/supporto/riunioni/`, file leggibili; riaprire →
     «Già importata»; una riunione appena finita → «la trascrizione non è ancora pronta»;
   - «Copia prompt» di T0.1 e P1.3 contiene la riga sulle trascrizioni; da Claude `read_document` le legge (se con
     Microsoft attivo Claude le cerca solo su Teams, va corretta `FILES_INSTRUCTIONS` nel server MCP, con bump);
   - «Scollega» cancella la riga; con un utente senza permesso sui file di supporto il pulsante non c'è; senza
     `FATHOM_TOKEN_KEY` il pulsante non c'è.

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
- **Riunioni da Fathom** (dopo il merge, e solo quando l'analisi GDPR le copre): migrazione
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
| 2d — server MCP | Quasi fatta: tool di lettura, scrittura, file Teams e Office; skill del plugin che salvano dall'MCP (branch `feature/asdp-mcp`). Manca la verifica da Cowork e chat di Claude Desktop sul cloud |
| 2e — Guida nell'app | Fatta (0.3.0); manca la rilettura dei testi da parte del team |
| 2f — ponte passo → Claude | In parte: "Copia prompt", `next_step` in `get_project`. Mancano prompt MCP per passo e pagina "Collega Claude" |
| 3 — gate e approvazioni | Flusso manuale e coda `/approvazioni` fatti; mancano AI/MCP ed evidenza in Storage |
| 3b | Fase modificabile fatta (0.20.0); dashboard «Tocca a me» (0.26.0); percorso dell'evolutiva (0.29.0) e interventi (0.30.0–0.37.1), provati; BugFix da fare |
| 5 | D[N] evidenziate e con stati (0.21.0); risposta con un clic (0.27.0) |
| 6 | Esporta e Pubblica su Teams fatti (0.16.0); login Microsoft fatto in locale |
| 7 — file Teams | 7a, 7b, 7c fatti (tool MCP dei file e Office), solo per Lorenzo in locale |
| 8 — riunioni da Fathom | Fatta nel codice sul ramo `feat/riunioni-fathom`; da provare con una chiave vera |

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
