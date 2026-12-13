# Stato del lavoro

> Istantanea operativa: dove siamo e cosa viene dopo. Va letta all'inizio
> di ogni sessione e aggiornata alla fine di ogni passo (anche a metà di un piano).
> Cosa è cambiato in ogni versione: `CHANGELOG.md`. Architettura e milestone:
> `docs/ARCHITETTURA.md`. Problemi, debiti e scadenze: `TODO.md`. Priorità: `docs/ROADMAP.md`.
>
> Regola di scrittura: qui solo ciò che serve per ripartire. Niente racconto (sta nel CHANGELOG e nei commit),
> niente elenchi che si ricavano da git, niente copie di altri file. Le decisioni stanno qui solo se sono vincoli ancora in vigore che il codice non mostra.

**Ultimo aggiornamento**: 2026-12-04 — Lorenzo Belli con Claude Code (0.69.0 unito in `master`, pushato con tag;
migrazioni sul cloud).

## Dove siamo

- **Versione**: `0.69.0` su `master` (Feature dal backlog approvato, lettura da iceScrum, T4.3 facoltativi). La
  storia di ogni versione è nel CHANGELOG. 0.68.0 non ha tag.
- **iceScrum (ROADMAP 30)**: invio e lettura in `master` (disegno in `docs/INTEGRAZIONE-ICESCRUM.md`, passo A).
  Restano le prove in «Da provare»; poi `check`, Dashboard e passo B, su un ramo `feat/` nuovo.
  - Decisioni: token personale; niente Dashboard; Sviluppo non iniziato = non prima dei documenti né del primo
    sprint, durata dal primo all'ultimo sprint; con lo strumento collegato le date non si modificano a mano.
  - T4.3 facoltativi (2026-12-04, decisione di Lorenzo): non visto nel Percorso del browser.
  - Da vedere con Lorenzo: dopo il G1 «Puoi anticipare» nel Percorso elenca una riga per Feature (tre su PSW,
    sette con il backlog intero); ogni apertura di Percorso e Percorso critico aspetta due letture da iceScrum
    (al massimo 8 secondi), senza cache.
- **iceScrum, ambiente di prova**: progetto `ASDPTEST` su `https://icescrum.dstech.info/icescrum`, Release 1 con 6
  sprint. Contiene 3 Feature e 7 storie create dalle prove nel browser; dal 2026-12-04 lo sprint 1 è attivo, con
  F01-US01 e F01-US02 in corso e F05-US01 fatta (prova della lettura); il CSV T4.1 di PSW I01 è ridotto a 7 righe (con
  la Feature di prova F08) e ha i loro ID. Pulizia di entrambi solo con l'ok di Lorenzo. In `.env.local` servono
  `ICESCRUM_URL` (con `/icescrum` in fondo) e `ICESCRUM_TOKEN_KEY`;
  `ICESCRUM_TOKEN` (token personale di Lorenzo, usato solo dagli script di prova) va tolto a prove finite.
- **Percorso critico (0.66.0–0.67.0, in `master`)**: `DESIGN.md` allineato; l'artifact del design system no (scheda
  del componente «Piano a barre»), con l'ok di Lorenzo. Manca la prova su un intervento lungo (vista a settimane).
- **Percorso critico, bug UX (ramo `feat/percorso-critico-ux`)**: trascinamento senza apertura del dettaglio (in
  `511a9ce`, commit misto con STATO e Vercel, ereditato anche da `feat/backlog-interactive`), frase iceScrum, attesa
  del primo sprint («Dal primo sprint, …») e dettaglio portato in vista. Provati nel browser su PSW I01. Versione e
  CHANGELOG da fare prima del merge. Restano da decidere spazio fisso e larghezze (consigliata «zona ferma compatta»).
- **Percorso critico, valori da confermare con Lorenzo**: durate predefinite per tipo (`document_types.default_days`:
  T1.4 8, P1.3 5, T2.2 5, T4.2 4, gli altri 1–3; sviluppo 10 in `critical-path.ts`) e 4 ottobre tra le festività
  dal 2026 (`workdays.ts`).
- **Controllo di coerenza (0.64.0, ROADMAP 28)**: skill `asdp:coherence-review` (`draft`) nel plugin `asdp` 0.24.0 su
  `main`. Provata due volte in modalità file su un clone locale di PSW I01: trova le discordanze messe apposta e
  ignora le esche. Aperti: lettura dal connettore MCP non provata; due regole da decidere (ROADMAP 28).
- **PSW I01, discordanze vere tra i documenti** trovate dalla skill, da sistemare o tenere come casi di prova:
  regione Azure (Requisiti «West Europe», Architettura «Italy North»); permessi Graph (Requisiti «solo delegati»,
  Architettura «applicativi»); conversione planimetrie di Milano (decisa nel Verbale, «da assegnare» in Architettura).
- **Pannello «Risolte»**: resta il tooltip, senza scheda (decisione di Lorenzo: la scheda intralcia la navigazione).
- **Resta della 0.63.0**: riallineare l'artifact del design system (sottovoci di
  Amministrazione nella regola della barra laterale).
- **Resta della 0.62.0**: artifact
  del design system da riallineare (voce «Segnalazioni» con icona Bug nella barra laterale e nel menu utente).
- **Password più forti, solo locale**: `[auth]` di `supabase/config.toml` (10 caratteri, minuscole, maiuscole,
  cifre) vale dal prossimo `supabase start`; il cloud non è stato toccato, ma un `supabase config push` ci
  porterebbe le stesse regole (blocco ereditato da `[remotes.test]`). Il controllo nella pagina «Imposta la password» è
  codice: dalla 0.60.0 vale anche per gli inviti sul cloud.
- **Resta della 0.59.0**: riallineare l'artifact del design system a `DESIGN.md` («Gruppo progetto della
  Dashboard» e stato a icona in «Stati dei documenti»), con l'ok di Lorenzo.
- **Cloud di test**: acceso dal 2026-11-30, 48 migrazioni (ultima `20261204161910_delivery_t4_3_optional`, spinte il
  2026-12-04, prima del push di `master` 0.69.0). Nessun backlog sul cloud: «Reindicizza da GitLab» non serve. Vercel
  fa il deploy da `master`; non è stato controllato che il deploy sia quello dell'ultimo push. Dati: solo il
  progetto `1234` e un utente; PSW va ricreato per le prove Teams. Usare solo `asdp-workspace.vercel.app`.
- **Vercel Hobby, Functions Storage all'80% (2026-12-04)**: la occupavano i deployment READY conservati (~130 MB
  l'uno). Cancellati il 2026-12-04 con la CLI (116), restano gli ultimi 5 READY. Ramo `feat/vercel-build-ignorato`:
  `ignoreCommand` in `vercel.json` salta la build se cambiano solo `docs/`, i `.md` della radice o `.claude/` (la
  Guida in `src/content/guida` fa ancora build). Resta a mano: Deployment Retention Policy dalla dashboard.
- **Vercel, memoria provisioned (0.69.2, 2026-12-13)**: la consumavano solo gli stream MCP `subscriptions/listen`
  (POST aperte 300 s da ogni client). Dopo il deploy le POST su `/api/mcp` durano < 1,3 s. Da controllare il
  2026-12-14 nel grafico Fluid Provisioned Memory che il giorno crolli (prima 20–30 h al giorno).
- **DB locale**: 48 migrazioni (`migration up`); progetti del seed (PFS, CRM-EN, APA) e PSW (repo
  `asdp-sandbox/psw/adsp`, Lorenzo PM e TL, intervento I02). `admin@asdp.test` non ha un account Microsoft collegato.
- **pgTAP**: passano tutti, in CI e in locale anche con i dati oltre il seed.
  Il 2026-12-03 in locale `intervention_rules.test.sql` fallisce (anche il 2026-12-04): PFS I01 è alla Fase 0 nel DB locale,
  il test lo vuole alla Fase 2 del seed. Non dipende dai rami in corso.
- **PSW, file di prova**: in `asdp-sandbox/psw/adsp` intervento I02 restano `PSW-RequirementsConsolidated-TEST.md`
  (D2 aperta) e `PSW-FunctionalAnalysis-TEST.md` (punti aperti nel formato senza caselle); da eliminare quando non servono.
- **Rami**: lo sviluppo parte da `master` su un ramo `feat/` proprio; quelli già uniti si eliminano
  (`git branch --merged master`).
- **Plugin `asdp`** in `dst-claude-skills`: `main` a 0.24.1 (T4.3 facoltativi nelle skill t4-1, t4-2, t4-3-*),
  pushato con tag `0.24.1`; prima 0.24.0 (con `coherence-review`), skill che salvano via MCP verso
  `https://asdp-workspace.vercel.app/api/mcp`; `feature/ai-estimate` ha un commit fuori da `main`. `main` a 0.23.0
  (T1.4 senza D[N], opzione «Da decidere più avanti», p1-3 che propone di aggiornare la T1.4), pushato con tag.
  Il `main` locale ha le cartelle eval cancellate e non committate: per decisione di Lorenzo restano così, fuori dai
  commit. I grader t1-4 che citano le D[N] copiate non sono aggiornati (patch pronta, non applicata).
- **D[N] solo nei Requisiti (0.61.0)**: la T1.4 non ha D[N]; i suoi punti aperti sono un elenco. La T1.4 di GRA sul
  cloud è già convertita (v0.2).
- **Microsoft/Teams**: in locale solo per Lorenzo; sul cloud ci sono già redirect, variabili e provider `azure`
  per l'accesso con Microsoft, da chiarire con la decisione «Microsoft/Teams solo in locale».

## Prossimi passi

Priorità in [`docs/ROADMAP.md`](ROADMAP.md), idee in `TODO.md`. Qui solo ciò che ha una scadenza:

1. Rinnovare il token GitLab entro il 2026-12-26 (`TODO.md`).

## Da provare

Funzioni in `master` o sul ramo in corso non ancora provate fino in fondo, con la versione tra parentesi. Prove con file e Teams sempre
su PSW, mai su PFS. Una voce provata si cancella.

- Invio a iceScrum (0.68.0, ramo `feat/icescrum-backlog`), su PSW I01 verso `ASDPTEST`, come `admin@asdp.test`:
  interruttore spento (niente pulsante né campo, azione rifiutata) e disattivato senza variabili; utente AF senza
  pulsante; intestazione del CSV cambiata; una storia senza stima; righe già in iceScrum ma senza ID nel CSV (ID
  ritrovati dal tag); invio delle 18 storie intere; un intervento I02 (provato solo con i test unitari). Dopo i
  commit `7d7917c` e `cc23fc8` (menu dei progetti, storie per sprint nell'anteprima) tsc, lint, test e build non sono
  stati rilanciati. Poi pulizia di `ASDPTEST` e del CSV di PSW, con l'ok di Lorenzo.
- Ordine di dipendenza nell'invio a iceScrum (0.69.0): inviare storie nuove con una dipendenza «in avanti» nello
  stesso sprint (come F01-US01 → F05-US01) e attivare lo sprint in iceScrum: non deve dare «invalid dependsOn».
  Serve uno sprint non attivo di `ASDPTEST` e storie nuove nel CSV di PSW, con l'ok di Lorenzo.
- Lettura da iceScrum (0.69.0), su PSW I01 verso `ASDPTEST`: una Feature
  con storie fuori dagli sprint (resta con «Registra le date»: su PSW sono tutte pianificate, provato solo con i
  test); utente senza token («Collega iceScrum» e avviso nel Percorso critico); `ICESCRUM_URL` sbagliato (pagina che
  si apre con l'avviso); interruttore spento e PFS identici a prima; `get_project` dal connettore locale
  (`development` uguale alla scheda).
- Percorso critico (0.66.0, in `master`), su PSW: «Salva piano» dopo aver cambiato una durata
  (il 2026-12-03 sul server di sviluppo già aperto dava «Cannot read properties of undefined (reading 'apply')» e un
  errore di idratazione sulle schede: ipotesi non confermata, moduli vecchi lato server; riprovare dopo un riavvio
  di `pnpm dev`); ricarica e durata salvata; «Registra le date» dello sviluppo; segnare un documento Completo e
  vedere la barra verde e la fine spostata, poi revocare; I02 con «Attende T2.4 di I01»; etichetta «Critico» nel
  Percorso; utente senza permesso (niente maniglie né − / +); «Documenti pronti entro» dal form dell'intervento;
  `get_project` dal connettore locale (`plan` uguale alla scheda); `pnpm build`.
- Diagrammi Mermaid (0.65.0): in Cronologia e nel confronto tra versioni il diagramma deve disegnarsi; salvare un
  documento con un blocco `mermaid` da «Modifica testo» non deve cambiare il blocco. Sul cloud, dopo il deploy, la T2.2.
- Scheda delle D risolte (0.64.4): nel confronto tra versioni (Cronologia) e in «Le tue modifiche nella bozza»
  l'etichetta deve aprire la scheda con domanda e risposta; un'etichetta con più D («Risolta · D1, D2») le elenca tutte.
- Scheda File con i luoghi (0.64.1–0.64.2): con l'account Microsoft collegato, su un progetto con due cartelle Teams
  (es. GRA sul cloud dopo il deploy): luogo attivo, divisore, didascalia di Teams, tabella e passaggio a File di supporto.
- Errori di Microsoft nella scheda File (0.64.3): su SIMPOA in sviluppo, una sola barra dei luoghi e il nome
  dell'account nella riga in fondo.
- Toast dei prompt copiati (0.64.2): dal menu «Chiedi a Claude» e dal link «Risposta da applicare» delle D[N].
- Controllo di coerenza (0.64.0, plugin 0.24.0): da Claude Desktop con il connettore locale, su PSW, incollare il
  prompt di «Controlla la coerenza» del Percorso: deve partire `asdp:coherence-review` e leggere dal connettore.
- `report_bug` (0.62.0): da provare da Claude col connettore locale ricollegato (la riga deve comparire in
  Amministrazione → Segnalazioni con fonte «Claude»). «Segnalazioni» nella ricerca rapida (Ctrl+K) e nel percorso in alto:
  aggiunte con Docker spento, non viste nel browser.
- `get_my_work` e `url` nei tool dei documenti (0.60.0): da provare da
  Claude col connettore locale («cosa devo fare?» deve dire lo stesso della Dashboard).
- `answer_question` (0.60.0): da provare su PSW con una D[N] dei Requisiti Consolidati (spunta
  l'opzione, poi «Risposta da applicare» nella pagina). In locale i progetti del seed non hanno D[N]: provati solo
  i casi d'errore.
- p1-3 del plugin 0.23.0: dopo aver applicato le risposte deve chiedere se aggiornare la T1.4 dell'intervento; t1-4
  deve scrivere i punti aperti come elenco senza caselle (prova su PSW).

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
- **iceScrum** (dalla 0.68.0; migrazioni già sul cloud dal 2026-12-04): su Vercel `ICESCRUM_URL` (`https://icescrum.dstech.info/icescrum`) e **`ICESCRUM_TOKEN_KEY`** come
  "Sensitive", chiave nuova diversa da quella locale e da non cambiare dopo (altrimenti ognuno reinserisce il
  token); poi accendere l'interruttore «iceScrum» in Amministrazione → Impostazioni.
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
