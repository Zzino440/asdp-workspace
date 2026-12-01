# Stato del lavoro

> Istantanea operativa: dove siamo, cosa viene dopo, cosa resta da provare. Va letta all'inizio
> di ogni sessione e aggiornata alla fine di ogni passo (anche a metà di un piano).
> Cosa è cambiato in ogni versione: `CHANGELOG.md`. Architettura e milestone:
> `docs/ARCHITETTURA.md`. Idee e lavori non pianificati: `TODO.md`. Priorità: `docs/ROADMAP.md`.
>
> Regola di scrittura: qui solo ciò che serve per ripartire. Quando una cosa è fatta e provata
> esce da "Da provare"; il racconto di come è stata fatta sta nel CHANGELOG e nei commit.

**Ultimo aggiornamento**: 2026-12-01 — Lorenzo Belli con Claude Code (Dashboard a righe piatte con attese e
attività recente, 0.59.0, sul ramo `feat/dashboard-per-progetto`: il primo giro, 0.58.1, è committato e pushato, il
secondo non è committato; prima: pulizia di questo file e attività dei file di supporto, 0.58.0, in `master`,
pushate, tag `0.58.0`, migrazione sul cloud).

## Dove siamo

- **Versione**: `0.58.0` su `master`, pushata il 2026-12-01. La storia di ogni versione è nel CHANGELOG.
- **In corso** (0.59.0, ramo `feat/dashboard-per-progetto`): Dashboard per progetto. Primo giro (commit
  `454617e`, pushato, allora 0.58.1): gruppi per intervento e passo che apre il Percorso con la fase isolata
  (`?fase=N`). Secondo giro (non committato): righe piatte con icona di stato, fino a tre righe in vista, colonna
  destra con «In attesa di altri» e «Attività recente», tre riquadri numerici in cima al posto dell'avviso delle
  approvazioni; la 0.58.1 non è mai uscita dal
  ramo e diventa 0.59.0. Controlli e prove nel CHANGELOG. Resta: commit e push, unione in `master` con tag
  `0.59.0`, riallineare l'artifact del design system a `DESIGN.md` («Gruppo progetto della Dashboard» e stato a
  icona in «Stati dei documenti»), con l'ok di Lorenzo.
- **Ultimo lavoro** (0.58.0): vista File | Attività anche nei file di supporto; finestra Rivedi/Dettagli delle
  frizioni più larga. Lasciati fuori di proposito: pallino delle novità sulle cartelle, `action` in
  `list_activity` (MCP invariato). Visto e non toccato: la vista Attività di Teams non è descritta nella Guida;
  nella vista dei file di supporto la radice si chiama «cartella principale» come in Teams.
- **Cloud di test**: acceso dal 2026-11-30. Supabase con tutte le 40 migrazioni (l'ultima,
  `20261201121555_document_event_action`, con `db push` il 2026-12-01). Vercel fa il deploy da `master`; il
  2026-12-01 `/login` risponde, ma non è stato controllato che il deploy sia quello dell'ultimo push. Sul cloud
  ci sono solo il progetto `1234` e un utente; PSW non esiste: va ricreato per le prove Teams. Usare solo
  `asdp-workspace.vercel.app`: da `asdp-workspace-git-master-ds-tech4.vercel.app` il ritorno dal login non è tra
  i redirect ammessi.
- **DB locale**: tutte le 40 migrazioni applicate (`migration up`). Dati: i progetti del seed (PFS, CRM-EN, APA)
  e PSW, ricreato dopo il `db reset` del 2026-11-30 (repo `asdp-sandbox/psw/adsp`, Lorenzo PM e TL, intervento
  I02 «Evolutiva di prova»). PREX non c'è più. `admin@asdp.test` non ha un account Microsoft collegato (visto il
  2026-12-01): la scheda File → Teams chiede di collegarlo.
- **pgTAP**: in CI su DB pulito passano tutti (job `rls`). In locale falliscono i file che contano righe (il
  2026-12-01: `frictions` e `user_preferences`), perché ci sono dati oltre il seed: non dipende dalle
  migrazioni. Per un risultato pulito serve `pnpm exec supabase db reset`, che però cancella PSW (ROADMAP voce 14).
- **Rami**: lo sviluppo nuovo parte da `master`, su un ramo `feat/` proprio. Già in `master`, si possono
  eliminare: in locale `develop`, `feat/attivita-supporto`, `feat/pulizia-stato`, `feat/skeleton-ovunque`,
  `feature/config`, `feature/project-ux-ui`; sul remoto `develop`, `feat/attivita-supporto`, `feature/config`,
  `feature/project-ux-ui`.
- **Tag**: tutti pushati. Quali versioni ne sono senza: «Rischi e problemi aperti».
- **Plugin `asdp`** in `dst-claude-skills`: `main` a 0.22.0, pushato, con le skill che salvano via MCP
  (`.mcp.json` verso `https://asdp-workspace.vercel.app/api/mcp`). `develop`, `feature/asdp-mcp`,
  `feature/percorso-parallelo` e `feature/t2-7-detailed-design` sono già in `main` e si possono eliminare;
  `feature/ai-estimate` ha un commit fuori da `main`.
- **Microsoft/Teams**: in locale solo per Lorenzo (condizione dell'IT). Sul cloud dal 2026-11-30 ci sono il
  redirect in Entra, le variabili `MICROSOFT_*` su Vercel e il provider `azure` su Supabase, messi per l'accesso
  con Microsoft: da chiarire con la decisione «Microsoft/Teams solo in locale» (vedi «Decisioni prese»).

## Prossimi passi

**Lista ordinata delle priorità: [`docs/ROADMAP.md`](ROADMAP.md).** Qui solo cosa resta aperto
fuori da quella lista.

1. Rinnovare il token GitLab entro il 2026-12-26 (`TODO.md`).
2. Prove sul cloud della 0.58.0 e delle altre voci di «Da provare».
3. Analisi GDPR per l'IT: condizione per aprire Microsoft/Teams e le riunioni da Fathom ad altri utenti e al
   cloud (`TODO.md`, «File di progetto da Teams»).
4. Frizioni: concordare con Paolo che il registro sta nell'app; v2 e v3 in `TODO.md`.
5. Eliminare i rami già uniti (elenco in «Dove siamo»).
6. Quando arrivano i crediti API di Anthropic: prova tecnica dei Managed Agents (ROADMAP voce 27, passo 0 di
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

Tra parentesi la versione che ha introdotto la funzione. Tutto `master` fino a 0.47.0 è provato da Lorenzo.

**Sul cloud**
- Vista Attività dei file di supporto; eventi di un push su GitLab, con file rimossi e rinomine (0.58.0: in
  locale il webhook non arriva).
- Frizioni (0.57.0).
- Regione del deployment = `fra1` e tempi di `/dashboard` e di una pagina progetto (0.57.4).
- Login Microsoft, «Collega account» e scheda File, «Reindicizza» su `1234`, MCP cloud con `serverInfo` alla
  versione corrente, webhook, «Nuovo progetto»: il `GITLAB_TOKEN` del cloud deve poter creare gruppi in
  `asdp-sandbox` (0.50.2, Lorenzo).

**Con un account Microsoft collegato, su PSW**
- Vista Attività di Teams: sono cambiati solo i parametri dei link (0.58.0).
- Voce «Teams» sotto il titolo del documento, mai vista nel browser: documento Approvato pubblicato e poi
  modificato (0.57.8).
- «Pubblica su Teams» dal menu «⋯» (0.57.6).

**Da Claude (MCP)**
- Righe «con Claude» nell'Attività dei file di supporto (0.58.0).
- `report_friction`, dopo aver ricollegato il connettore (0.57.0).
- `read_document` con `state` e `changes_requested`, `get_project` dopo i refactor del Percorso (0.55.1–0.56.2).
- `create_project`: note sulle repo (0.51.0) e «crea» con gruppo GitLab nuovo (0.50.0); wizard con `?nota=`.
- «Altri strumenti» vuota in Claude Desktop dopo le annotazioni READ/WRITE/DELETE (0.50.1).
- Al prossimo `db reset`: se `mcp-remote` rifà l'accesso da solo o serve cancellare
  `~/.mcp-auth/mcp-remote-v1/` (0.49.1).

**Altri ruoli (PM, TL, developer)**: Percorso (stepper, fuoco su una fase, menu «Non serve», menu
dell'intervento: 0.56.1–0.57.3), pagina del documento (0.57.6), Frizioni (0.57.0), Attività dei file di
supporto (0.58.0).

**Larghezze**: Percorso sotto 640 e sotto 1024 px (0.57.1–0.57.3); pagina del documento a 1536 px (0.57.6);
lettura e modifica a 1024 px (0.57.7).

**Pagina del documento, con documenti veri**
- Lettura e modifica: ritorno dopo Salva, bozza ripresa, documenti diversi da T4.2-F05 (0.57.7).
- Modifiche richieste, bozza superata, file di supporto (0.56.0, 0.57.6).
- «?» dell'aiuto (0.52.0), titolo della scheda del browser (0.54.0), percorso nella barra in alto, anche in
  Amministrazione (0.55.0).
- Guida, «Pagina del documento»: da rileggere con un documento davanti (0.53.1).

**Altro**
- Dashboard (0.59.0): righe con modifiche richieste, scadenza vicina e passata, documenti Completo in «In attesa
  di altri», gruppi con più di tre righe («Altri N passi per te»), riquadro «Da approvare» a zero, mai visti a schermo (in locale nessun dato
  così); i gruppi di `tl@` nel browser; più di 3 progetti insieme; «Attività recente» con più autori.
  Approvazioni: titolo cliccabile (0.54.0).
- Documenti di prodotto in un intervento dopo I01, «Nessuna modifica per Ixx» (0.55.1): ora in locale PSW ha I02.
- Percorso: Fase 4 isolata con molte Feature (0.57.3).
- Frizioni: finestra Rivedi con un testo lungo (0.58.0).
- Aiuto nelle pagine con un secondo utente e con un utente senza progetti (0.52.0).

## Da fare sul cloud

- **Invito**: nuovo invito di prova; sbloccare `belluzzino@gmail.com` con "Reimposta password" o
  eliminarlo e reinvitarlo.
- **Accesso con Microsoft**: verificare se DST ha domini email oltre `dstech.it` (lista nell'hook
  `before_user_created`).
- **Funzioni AI** (dalla 0.48.0): `GOOGLE_GENERATIVE_AI_API_KEY` non va su Vercel e l'interruttore in
  Amministrazione → Impostazioni resta spento fino alla DPIA.
- **File Teams** (solo dopo l'analisi GDPR): **`MICROSOFT_TOKEN_KEY`** su Vercel come "Sensitive" per
  Production, poi Redeploy. Chiave nuova, diversa da quella locale
  (`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`). Senza, con Microsoft attivo,
  la scheda File dà errore. Non va cambiata dopo: con una chiave nuova gli utenti devono ricollegare l'account
  Microsoft. Su Supabase non serve nulla (cifra l'app).
- **Riunioni da Fathom** (solo quando l'analisi GDPR le copre): **`FATHOM_TOKEN_KEY`**, generata e messa su
  Vercel come `MICROSOFT_TOKEN_KEY`. Senza la variabile la funzione resta nascosta. Non va cambiata dopo: con
  una chiave nuova ognuno deve reinserire la sua chiave API Fathom.
- **PDF dell'export** su Vercel (Chromium).

## Rischi e problemi aperti

- **Token GitLab**: `GITLAB_TOKEN` scade il 2026-12-26 (`TODO.md`).
- **Tag, regola da chiarire**: `AGENTS.md` dice di taggare ogni versione unita in `master`; la decisione di
  Lorenzo del 2026-11-29 era di taggare solo le MINOR. Oggi hanno un tag le MINOR da `0.25.0` a `0.47.0`, poi
  `0.50.0`, `0.56.0`, `0.58.0` e le PATCH `0.37.1`, `0.40.1`, `0.55.1`, `0.56.1`, `0.56.2`. Senza tag: `0.48.0`,
  `0.49.0`, `0.49.1`, da `0.50.1` a `0.55.0`, da `0.57.0` a `0.57.8`; più indietro `0.12.0`, `0.14.0`,
  `0.16.0`–`0.19.2` e `0.21.0`, che non ha un commit suo.
- **MCP di sviluppo su 127.0.0.1**: il connettore e gli URL di ritorno (OAuth, Microsoft) che
  puntano a `localhost:4100` ricevono dal proxy una pagina con header Refresh, che i client API
  non seguono: usare `127.0.0.1:4100`.
- **Connettore «ASDP Workspace (sviluppo)»** di Claude Code: il 2026-11-30 rispondeva con i progetti del cloud
  (`1234`, `TMC`), non con il locale.
- **Prove nel browser via JS**: Next tiene nel DOM, nascoste, le pagine visitate prima; nei
  controlli filtrare gli elementi visibili.
- **Sessioni cloud di Claude Code**: il hook `.claude/hooks/session-start.sh` gira solo nel cloud
  (`CLAUDE_CODE_REMOTE=true`), fa `pnpm install` e stampa le regole. Docker e Supabase locale non partono da
  soli: solo su richiesta esplicita con `bash scripts/cloud-supabase.sh` (esito in `/tmp/asdp-supabase.log`).
  Finché non sono attivi, un passo che ne ha bisogno (pgTAP, migrazioni, browser) si segnala e si chiede. Le
  prove con documenti veri restano in locale.
- **Supabase, advisor di sicurezza**: `public.rls_auto_enable()` è eseguibile da `anon` e non viene dalle
  migrazioni del repo, da guardare.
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
- GitLab: gruppo `asdp-sandbox/prex` del progetto di prova PREX, che nel DB locale non c'è più (Lorenzo aveva
  deciso di tenerlo).
- PSW su SharePoint: `Governance/Agenda Kickoff 12-01-2027.docx` nel cestino del sito; il file di
  prova di Word ha revisioni da accettare o rifiutare.

## Decisioni prese

- **Dashboard** (2026-12-01, Lorenzo, due giri): un gruppo per intervento, i più urgenti in cima. Il passo apre
  il Percorso sulla sua fase, non copia il prompt (l'azione resta in un posto solo). La scheda di benvenuto resta
  in cima. `fase` nell'indirizzo vale solo all'ingresso: lo stepper continua a non scriverlo (decisione del
  2026-11-30). Secondo giro, chiesto per un aspetto più moderno (Notion, Discord, Git come riferimenti): si prende
  il meccanismo, non l'aspetto. Righe piatte alla GitHub al posto dei riquadri, fino a tre in vista e poi «Altri N»
  (sostituisce «una sola riga in vista» del primo giro; modifiche richieste e scadenze passate sempre fuori),
  colonna destra sopra i 1280 px con «In attesa di altri» e «Attività recente» di tutti, compresi i propri
  salvataggi, solo documenti ASDP e una riga per documento. I tre riquadri con i numeri, scartati come aggiunta, entrano al posto
  dell'avviso delle approvazioni (chiesto da Lorenzo: l'avviso occupava una riga per una frase). Scartati: saluto,
  feed grezzo (su PSW quasi solo file di supporto), colori nuovi. Pallino del progetto nella
  barra laterale: dopo, a parte (`TODO.md`).
- **Attività dei file di supporto** (2026-12-01, Lorenzo): uguale alla vista di Teams, con l'azione registrata
  nel database, invece di una versione leggera senza migrazione.
- **Skill nel cloud con i Managed Agents** (2026-11-30, Lorenzo): affiancano Claude Desktop con il plugin, che
  resta il canale principale (la decisione del 2026-11-25 non cambia). Prima versione solo con azioni senza
  dialogo: risposte alle D[N], modifiche richieste, esito del gate in sola lettura; niente chat nell'app e niente
  codice delle repo nel cloud. L'agente agisce come l'utente attraverso l'MCP dell'app. Per ora solo analisi: la
  prova tecnica parte quando ci sono i crediti API, la funzione solo se la prova regge, i dati reali dopo la DPIA.
- **Frizioni** (2026-11-30, Lorenzo): Claude chiede conferma all'utente prima di registrarne una; la vista di
  tutti i progetti è solo dell'amministratore.
- **Percorso e pagina del documento** (2026-11-30, Lorenzo): si ottimizza per chi entra per la prima volta; un
  passo bloccato propone il primo prerequisito fattibile; Prossimo passo prima dello stepper; un clic sullo
  stepper isola una fase, che non sta nell'URL (le schede pure sono scartate: il lavoro sta spesso su più fasi
  insieme). Nella pagina del documento «Chiedi a Claude» resta in vista, le azioni rare stanno nel menu «⋯», in
  modifica c'è una barra sola.
- **Aiuto nelle pagine** (2026-11-30, Lorenzo): niente tour a passi; testi solo dalla Guida; preferenza nel
  database; l'interruttore spegne tutto (la voce Guida resta).
- **Creare progetti** (2026-11-30): il permesso «Può creare progetti» lo dà l'amministratore; il creatore non
  admin diventa PM e collega o crea la repo documenti finché il progetto non ne ha una, poi resta dell'admin.
- **Documenti saltati** (2026-11-30, Lorenzo): «Non serve in questo intervento» solo per admin e PM; P1.3, T1.4,
  T4.1 e T4.2 non si saltano; nessun motivo, solo chi e quando; si salta il tipo intero, non la singola Feature.
- **AI integrata** (2026-11-30, Lorenzo): API lato server, niente ponte con il Claude Code locale; Gemini solo
  su dati di prova (PSW) fino alla DPIA.
- **Riunioni da Fathom** (2026-11-30, Lorenzo): le riunioni con i clienti si registrano con Fathom. Chiave API
  personale di ogni utente, non un account di servizio; l'utente sceglie quali riunioni collegare, niente
  importazione automatica né webhook per ora; la trascrizione sta su GitLab tra i file di supporto
  (`supporto/riunioni/`), non su Teams né solo come link. Si importa solo la trascrizione (riassunti e azioni di
  Fathom sono in inglese). «Già importata» dal frontespizio nell'indice, senza tabella.
- **Link per il cliente rimandato** (2026-11-30, Lorenzo): approvazione di T1.4 e D[N] senza account restano in
  ROADMAP voce 23, con le scelte ancora aperte.
- **Nessun vincolo fisso sulle integrazioni** (2026-11-30, Lorenzo): Microsoft, API di Claude nell'app e accesso
  del cliente si valutano proposta per proposta.
- **T2.7** (Lorenzo): uno stato solo (Approvato = design chiuso), mappa in T2.2 con il solo file, niente recap
  nell'ADR, scope intervento, gate proprio del TL. Versione snella: niente passi per riga della mappa né
  prerequisito della T4.2 nel Percorso finché l'uso reale non lo chiede.
- **Design system su Claude, Stitch abbandonato** (2026-11-29): la fonte è il design system
  "ASDP Workspace" su Claude (https://claude.ai/artifact/H39pAx9J9V8EEgpoeHGu5B); `DESIGN.md` è
  riscritto a mano sul design effettivo dell'app e si allinea a mano all'artifact (flusso in
  AGENTS.md).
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
- **Percorso dell'evolutiva** (2026-11-28, Lorenzo): il profilo è la natura del progetto che c'era
  già (Greenfield / Evolutiva; BugFix più avanti come terzo valore). In un'evolutiva T0.1a, T0.1,
  T2.2 e T3.1 sono facoltativi; P1.3, T1.4, T2.4 e tutta la Fase 4 obbligatori; gate invariati.
  Facoltativo = visibile e creabile, ma non è mai prossimo passo né arretrato finché manca. Da
  confermare col team (ROADMAP voce 3).
- **Documenti ASDP solo su GitLab** (2026-11-27): SharePoint come fonte è escluso (GDPR, RLS,
  evidenza). Gli approvati si esportano e si pubblicano su Teams (0.16.0).
- **File Teams come input delle skill solo dal connettore ASDP** (2026-11-26), non dal connettore
  M365 di Claude.
- **Microsoft/Teams solo per Lorenzo in locale** finché l'IT non vede l'analisi GDPR (consenso
  amministratore del 2026-11-26). Riservati in Supabase Storage, mai su SharePoint.
- **Claude solo con il plugin** (2026-11-25): PM e AF lavorano in Claude Desktop (Cowork o chat)
  con il plugin `asdp`, che porta skill, template e connettore; claude.ai senza plugin non si usa.
- **Niente gestore di file su GitLab** per Word ed Excel; niente app Electron per ora (`TODO.md`).
- **D[N]**: quattro stati come la skill P1.3 (aperta, rimandata, da applicare, da correggere);
  risposta con un clic e "punti di attenzione" generici da valutare dopo la prova.
- **Fase del progetto**: avanti con conferma; indietro solo l'admin (trigger nel DB, per
  estenderlo ad altri ruoli basta cambiare la condizione).
- **Frontespizio**: i campi "array" restano testo separato da virgole, senza chip.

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
| Locale | `pnpm dev` (127.0.0.1:4100; `localhost` viene rimandato a 127.0.0.1 da `src/proxy.ts`, così i cookie di sessione non finiscono su `localhost` e Kong su `localhost:54321` non risponde 400 "Bad request" all'accesso Microsoft); Supabase locale con Docker (`pnpm exec supabase start`), Mailpit su 54324; utenti di test del seed (`admin@`, `pm@`, `tl@`, `af@`, `nessuno@asdp.test`, password in `supabase/seed.sql`). Config Microsoft: `api.external_url = http://localhost:54321`, id e segreto in `supabase/.env` (gitignorato) |
| MCP locale | Server "ASDP Workspace (sviluppo)" in Claude Code Desktop; `asdp` registrato in Claude Code per questa cartella (scope local). Dopo nuovi tool il client va ricollegato |
| Cloud di test | Vercel `ds-tech4/asdp-workspace` (deploy automatico da `master`, anteprime spente, funzioni a `fra1`), Supabase `uirrkpvkrhuvbobthrna` (eu-central-2). **Acceso dal 2026-11-30**. MCP cloud registrato come `asdp-cloud` (scope user) |
| GitLab | https://git.dstech.info, sandbox `asdp-sandbox/sandbox-test` (id 946, branch `main`), gruppo padre dei progetti creati dall'app `asdp-sandbox` (`GITLAB_PROJECTS_GROUP`, anche su Vercel). Token in `GITLAB_TOKEN` (`.env.local`, mai in chat) |
| Microsoft | App registration `ASDP` (tenant DST), redirect `http://localhost:4100/api/microsoft/callback`, `http://localhost:54321/auth/v1/callback` e, dal 2026-11-30, quello del cloud; variabili `MICROSOFT_*` in `.env.local` e su Vercel |
| Progetti di prova | PSW (Prova Setup Workspace, solo in locale, repo `asdp-sandbox/psw/adsp`): per Teams, SharePoint e file MCP. PFS (Portale Fornitori): Team reale con colleghi, solo lettura |

## Spegnere e riaccendere il cloud di test

Stato attuale: **acceso** (dal 2026-11-30). Da spento l'URL risponde `503` e il DB non accetta connessioni;
dati, configurazione Auth, variabili Vercel e webhook GitLab restano dove sono.

**Spegnere**: `pause_project` su entrambi (Supabase: `project_id` `uirrkpvkrhuvbobthrna`; Vercel: gli id del
punto 2), o dalle dashboard (Supabase → Settings → General → Pause project; Vercel → Settings → Pause project).
Aggiornare lo stato qui sopra.

**Riaccendere**: prima Supabase (l'app senza DB non funziona), poi Vercel.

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
   - Torna attivo l'ultimo deploy di produzione: se nel frattempo `master` è andato avanti, Redeploy.
3. **Migrazioni nuove**: `pnpm exec supabase db push --remote` (il CLI è già collegato al progetto) prima che
   arrivi il codice che le usa; se è cambiato il blocco `[remotes.test]` di `supabase/config.toml`,
   `pnpm exec supabase config push`.
4. **Verifica**:
   - https://asdp-workspace.vercel.app/login si apre (non più `503`);
   - login con `l.belli@dstech.it` e apertura del progetto di prova `1234`;
   - MCP: in Claude Code `/mcp` → `asdp-cloud` connesso (se il token è scaduto, Authenticate di
     nuovo).
