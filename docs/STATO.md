# Stato del lavoro

> Istantanea operativa: dove siamo, cosa viene dopo, cosa resta da provare. Va letta all'inizio
> di ogni sessione e aggiornata alla fine di ogni passo (anche a metà di un piano).
> Cosa è cambiato in ogni versione: `CHANGELOG.md`. Architettura e milestone:
> `docs/ARCHITETTURA.md`. Problemi, debiti e scadenze: `TODO.md`. Priorità: `docs/ROADMAP.md`.
>
> Regola di scrittura: qui solo ciò che serve per ripartire. Niente racconto (sta nel CHANGELOG e nei commit),
> niente elenchi che si ricavano da git, niente copie di altri file. Quando una cosa è fatta e provata esce da
> "Da provare". Le decisioni stanno qui solo se sono vincoli ancora in vigore che il codice non mostra.

**Ultimo aggiornamento**: 2026-12-01 — Lorenzo Belli con Claude Code (pulizia di STATO, ROADMAP e TODO con regole nuove,
ramo `feat/pulizia-stato-2`, non unito; prima: Dashboard per progetto, 0.59.0, in `master`, tag `0.59.0`).

## Dove siamo

- **Versione**: `0.59.0` su `master`, pushata il 2026-12-01. La storia di ogni versione è nel CHANGELOG.
- **Resta della 0.59.0**: riallineare l'artifact del design system a `DESIGN.md` («Gruppo progetto della
  Dashboard» e stato a icona in «Stati dei documenti»), con l'ok di Lorenzo.
- **Cloud di test**: acceso dal 2026-11-30, 40 migrazioni (ultima `20261201121555_document_event_action`). Vercel
  fa il deploy da `master`; non è stato controllato che il deploy sia quello dell'ultimo push. Dati: solo il
  progetto `1234` e un utente; PSW va ricreato per le prove Teams. Usare solo `asdp-workspace.vercel.app`.
- **DB locale**: 40 migrazioni (`migration up`); progetti del seed (PFS, CRM-EN, APA) e PSW (repo
  `asdp-sandbox/psw/adsp`, Lorenzo PM e TL, intervento I02). `admin@asdp.test` non ha un account Microsoft collegato.
- **pgTAP**: in CI passano tutti (job `rls`); in locale falliscono i file che contano righe se ci sono dati oltre
  il seed (ROADMAP voce 14).
- **Rami**: lo sviluppo parte da `master` su un ramo `feat/` proprio; quelli già uniti si eliminano
  (`git branch --merged master`).
- **Plugin `asdp`** in `dst-claude-skills`: `main` a 0.22.0, skill che salvano via MCP verso
  `https://asdp-workspace.vercel.app/api/mcp`; `feature/ai-estimate` ha un commit fuori da `main`.
- **Microsoft/Teams**: in locale solo per Lorenzo; sul cloud ci sono già redirect, variabili e provider `azure`
  per l'accesso con Microsoft, da chiarire con la decisione «Microsoft/Teams solo in locale».

## Prossimi passi

Priorità in [`docs/ROADMAP.md`](ROADMAP.md), idee in `TODO.md`. Qui solo ciò che ha una scadenza:

1. Rinnovare il token GitLab entro il 2026-12-26 (`TODO.md`).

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

Tra parentesi la versione che ha introdotto la funzione. Tutto `master` fino a 0.47.0 è provato da Lorenzo. Le prove
dell'interfaccia in locale (altri ruoli, larghezze, pagina del documento) stanno in ROADMAP voce 13.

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

- **Tag, regola da chiarire**: `AGENTS.md` dice di taggare ogni versione unita in `master`; la decisione di
  Lorenzo del 2026-11-29 era di taggare solo le MINOR. Quali versioni hanno un tag: `git tag`.
- **MCP di sviluppo su 127.0.0.1**: il connettore e gli URL di ritorno (OAuth, Microsoft) che
  puntano a `localhost:4100` ricevono dal proxy una pagina con header Refresh, che i client API
  non seguono: usare `127.0.0.1:4100`.
- **Connettore «ASDP Workspace (sviluppo)»** di Claude Code: il 2026-11-30 rispondeva con i progetti del cloud
  (`1234`, `TMC`), non con il locale.
- **Sessioni cloud di Claude Code**: il hook `.claude/hooks/session-start.sh` gira solo nel cloud
  (`CLAUDE_CODE_REMOTE=true`), fa `pnpm install` e stampa le regole. Docker e Supabase locale non partono da
  soli: solo su richiesta esplicita con `bash scripts/cloud-supabase.sh` (esito in `/tmp/asdp-supabase.log`).
  Finché non sono attivi, un passo che ne ha bisogno (pgTAP, migrazioni, browser) si segnala e si chiede. Le
  prove con documenti veri restano in locale.
- **Supabase, advisor di sicurezza**: `public.rls_auto_enable()` è eseguibile da `anon` e non viene dalle
  migrazioni del repo, da guardare.
- **Segreto dell'app `ASDP` in Entra**: scade 6 mesi dopo la creazione (fine maggio 2027); se il
  login Microsoft dà errore sul segreto, crearne uno nuovo.
- **Claude Desktop in locale**: il pannello Server MCP ottiene l'URL di login ma non apre il
  browser (server OAuth su `http://`). Per Desktop usare il cloud o la Desktop Extension.

## Decisioni prese

Solo i vincoli ancora in vigore che non si leggono dal codice. Le scelte già applicate stanno nel
codice, nella Guida, in `AGENTS.md`, `docs/ARCHITETTURA.md` e `docs/ROADMAP.md`; il perché nei commit e nel CHANGELOG.

- **AI integrata** (2026-11-30, Lorenzo): API lato server, niente ponte con il Claude Code locale; Gemini solo
  su dati di prova (PSW) fino alla DPIA.
- **Riunioni da Fathom** (2026-11-30, Lorenzo): le riunioni con i clienti si registrano con Fathom. Chiave API
  personale di ogni utente, non un account di servizio; l'utente sceglie quali riunioni collegare, niente
  importazione automatica né webhook per ora; la trascrizione sta su GitLab tra i file di supporto
  (`supporto/riunioni/`), non su Teams né solo come link. Si importa solo la trascrizione (riassunti e azioni di
  Fathom sono in inglese). «Già importata» dal frontespizio nell'indice, senza tabella.
- **Nessun vincolo fisso sulle integrazioni** (2026-11-30, Lorenzo): Microsoft, API di Claude nell'app e accesso
  del cliente si valutano proposta per proposta.
- **File di Teams nei file di supporto solo su richiesta** (2026-11-29, Lorenzo): l'MCP può copiare o spostare file
  del cliente da Teams ai file di supporto su GitLab, convertiti in Markdown, solo se l'utente lo chiede in modo
  esplicito (prima era vietato). Da coprire nell'analisi GDPR per l'IT (`TODO.md`).
- **Documenti ASDP solo su GitLab** (2026-11-27): SharePoint come fonte è escluso (GDPR, RLS,
  evidenza). Gli approvati si esportano e si pubblicano su Teams (0.16.0).
- **File Teams come input delle skill solo dal connettore ASDP** (2026-11-26), non dal connettore
  M365 di Claude.
- **Microsoft/Teams solo per Lorenzo in locale** finché l'IT non vede l'analisi GDPR (consenso
  amministratore del 2026-11-26). Riservati in Supabase Storage, mai su SharePoint.
- **Claude solo con il plugin** (2026-11-25): PM e AF lavorano in Claude Desktop (Cowork o chat)
  con il plugin `asdp`, che porta skill, template e connettore; claude.ai senza plugin non si usa.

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
