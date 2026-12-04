# ASDP Workspace — Architettura

Stato: bozza v0.1 · 2026-11-20 · owner: Lorenzo Belli

## 1. Scopo

App web per gestire i progetti DST con il framework ASDP (plugin `asdp` della marketplace
`dst-claude-skills`, fasi 0–4 + delivery per Feature). Ogni persona vede i documenti che il suo
ruolo nel progetto le permette, li modifica a mano o con l'AI, li porta ai gate e li approva.

Problemi che risolve (call Lorenzo–Denis del 2026-11-18):

| Problema | Risposta |
|---|---|
| PM senza Git e senza accesso al repository | Solo browser; l'app scrive su GitLab con un service account |
| Skill da installare sul PC | Le skill partono dall'app (cloud) oppure da Claude Code in locale, a scelta |
| Framework copiato in ogni progetto | Una sola fonte versionata (plugin `asdp`); ogni progetto dichiara la versione |
| Documenti ASDP da trovare anche in Teams | GitLab resta la fonte (decisione del 2026-11-27: spostarli su SharePoint è bloccato dal GDPR e rompe permessi RLS ed evidenza delle approvazioni); "Pubblica su Teams" mette copie degli approvati (PDF, Word, .md) nella cartella del progetto; "Esporta" scarica gli stessi formati |
| File di progetto sparsi tra Teams, OneDrive e GitLab | Navigatore unico per progetto: documenti ASDP da GitLab, gli altri file (Word, Excel, PDF…) dalla cartella Teams/SharePoint del progetto via Microsoft Graph, i file di supporto in Markdown (note, checklist) da `asdp/supporto/` su GitLab |
| File sensibili (`reserved`) | Area Riservati fuori da Git, mai inviata all'AI |
| Troppe domande sparse nei documenti | Vista unica delle `D[N]` di progetto, risposte in blocco, rigenerazione in aggiornamento |

## 2. Stack

| Livello | Scelta | Perché |
|---|---|---|
| App | Next.js 16 (App Router, TypeScript, Cache Components) | Un linguaggio e un repo per UI e backend; tipi condivisi; deploy nativo su Vercel; lo stack che gli agenti AI conoscono meglio |
| UI | Tailwind 4 + shadcn/ui (Base UI) + lucide | Componenti nel repo, modificabili; stile dal design system su Claude (DESIGN.md) |
| Dati e auth | Supabase: Postgres + RLS, Auth, Storage, Realtime | Permessi per ruolo applicati nel DB; login con Microsoft (Entra, tenant DST) o email e password su invito |
| Documenti | GitLab DST, un Project `adsp` per progetto | Unica copia, versioning, già usato dal team tecnico |
| AI | Anthropic Managed Agents (skill avviate dall'app, non ancora fatte: `docs/ANALISI-MANAGED-AGENTS.md`) + Messages API (modifiche puntuali). Funzioni AI nell'app con Vercel AI SDK (`ai`), indipendente dal provider: Gemini (free tier) per le prove su dati di prova, Anthropic come destinazione (decisione del 2026-11-30, `src/lib/documents/suggest.ts`) | Nessuna infrastruttura per eseguire le skill; sessioni lunghe asincrone; il provider si cambia in una riga |
| Deploy | Vercel | Preview per branch, zero configurazione |
| Validazione | Zod | Input di form e webhook |

Scelta rispetto a Spring Boot + Angular: Java su Vercel gira solo come container (avvii a freddo
lenti), servirebbero due repo e due deploy, e il backend userebbe Supabase con la service role
perdendo la RLS. Con un solo manutentore che sviluppa con agenti AI, TypeScript end-to-end costa
meno.

## 3. Componenti

```
 Browser (PM, TL, AF, …)    Claude desktop / Code (MCP)    Claude Code locale (git, opzionale)
        │ HTTPS                       │ MCP /api/mcp (OAuth)          │ git push su adsp
        ▼                             ▼                               ▼
 ┌──────────────────────── Vercel: Next.js ────────────────┐   ┌──────────────┐
 │ UI (RSC + client)  │ Route handlers / Server actions    │◀──│ GitLab DST   │ webhook push
 │                    │  - docs: read/commit via GitLab API │──▶│ Project adsp │ (unica copia)
 │                    │  - indexer (webhook GitLab)         │   └──────────────┘
 │                    │  - skill runs (start/resume/webhook)│──▶ Anthropic Managed Agents
 │                    │  - "Modifica con AI" (Messages API) │    (skill asdp via Skills API,
 │                    │  - server MCP (stessi servizi)      │◀── che leggono e salvano dall'MCP)
 │                    │  - riunioni (trascrizioni)          │──▶ Fathom API (chiave dell'utente)
 └────────────────────┴─────────────────────────────────────┘
        │ supabase-js (JWT utente → RLS)
        ▼
 Supabase: Auth · Postgres (indice + dati app, RLS) · Storage (riservati, evidenze) · Realtime
```

### Progetti e repository

- Ogni progetto ha **una repo documenti dedicata** (`projects.gitlab_project_path`), separata dal
  codice: funziona uguale con una o più repo di codice (BE, FE, …).
- Le repo si identificano dal numero GitLab (`gitlab_project_id`), che resta lo stesso se la repo
  viene spostata; il percorso serve per i link e "Reindicizza" lo riallinea.
- `projects.docs_root` (default `asdp/`) è la cartella dei documenti; per i progetti esistenti
  con i documenti dentro una repo di codice si punta a quella repo e cartella.
- `<docs_root>supporto/` contiene i **file di supporto**: Markdown liberi fuori dal flusso ASDP
  (tipo `SUPPORTO`, senza fase né skill, `edit` a tutti i ruoli). Si leggono e si modificano
  con lo stesso editor e livello servizi dei documenti; solo loro si rinominano, spostano ed
  eliminano dall'app e dall'MCP (`moveDocument`, `deleteDocument`).
- Le repo di codice sono registrate in `project_repositories` (percorso, ruolo, branch): servono
  alle skill che leggono il codice e all'MCP per indicare a Claude quali repo aprire.

### Canali di accesso

| Chi | Canale | Cosa fa |
|---|---|---|
| PM, AF, chiunque | Browser | Legge, modifica, gate, approvazioni |
| PM, AF, chiunque | Claude Desktop (Cowork o chat) con il plugin `asdp`, che porta skill e MCP dell'app | Lancia le skill, legge gli input e salva gli output via MCP; interroga lo stato del progetto |
| TL, sviluppatori | Claude Code nella cartella del codice + MCP dell'app (+ plugin `asdp`) | Analizza il codice in locale, legge gli input e salva gli output via MCP |
| Chi preferisce git | Clone della repo documenti + push | Resta supportato: il webhook reindicizza |

UI e MCP sono due adattatori sullo **stesso livello di servizio** (`src/lib/documents/`): stessi
permessi, stessi commit.

### Chi è fonte di cosa

| Dato | Fonte | Note |
|---|---|---|
| Contenuto e stato dei documenti | GitLab, repo documenti del progetto (`adsp`) nella cartella `docs_root` | Il frontespizio GUIDA-FRONT contiene stato, versione e approvazione |
| Codice | Repo BE/FE del progetto (`project_repositories`) | L'app non ci scrive; le skill che leggono codice le usano come input |
| Indice documenti, `D[N]` estratte | Supabase (derivato) | Ricostruito dall'indexer a ogni push; non si modifica a mano |
| Utenti, ruoli per progetto, permessi, gate, run, commenti, risposte `D[N]` | Supabase | Dati che esistono solo nell'app |
| File riservati, evidenze di approvazione | Supabase Storage | Fuori da Git; i riservati non vanno mai all'AI. Restano qui e non su SharePoint: lì li leggerebbero Copilot e i connettori M365 |
| File di progetto non ASDP (Word, Excel, PDF, verbali…) | SharePoint, cartella del canale Teams del progetto | L'app li sfoglia, carica e sposta via Microsoft Graph con l'account Microsoft dell'utente; si aprono in Office per il web (co-editing e versioni di SharePoint). Mai copiati su GitLab, salvo su richiesta esplicita dell'utente dal connettore (decisione del 2026-11-29) |
| Trascrizioni delle riunioni | Fathom; la copia importata sta su GitLab, `<docs_root>supporto/riunioni/` | File di supporto in Markdown creati da «Importa da Fathom» (`src/lib/documents/meetings.ts`), uno per riunione scelta dall'utente. Il frontespizio porta `fathom_recording_id`: da lì l'indice sa quali riunioni sono già nel progetto, senza tabelle in più. Riassunti e azioni di Fathom non si importano (sono solo in inglese) |
| Frizioni del framework | Supabase, `frictions` | Una riga per frizione (template G-REGISTRO_FRIZIONI), segnalata dall'app o da Claude (`report_friction`, dopo conferma dell'utente). Dati dell'app e non un file `FRIZIONI.md` nella repo, così si leggono tra progetti (decisione del 2026-11-30, diverge dal template: da concordare con Paolo). RLS: membri segnalano e vedono, PM rivede solo stato, tipo e nota, admin vede tutto |
| Segnalazioni di problemi dell'app | Supabase, `bug_reports` | Una riga per segnalazione, inviata dall'app, dalla pagina d'errore (con il digest) o da Claude (`report_bug`, dopo conferma dell'utente); pagina, versione e browser salvati da soli. RLS: ognuno vede le proprie e segna solo «visto», l'admin vede tutto e cambia stato e nota. Avvisi con i contatori della barra laterale, non con le notifiche dei documenti. Nessun monitoraggio automatico degli errori (decisione del 2026-12-01: Sentry si valuta dopo l'analisi GDPR) |
| Chiave Fathom collegata | Supabase, `fathom_accounts` | Chiave API personale, cifrata con `FATHOM_TOKEN_KEY`; RLS: solo la propria riga |
| User Story dopo il gate G1 (priorità, stato, sprint) | iceScrum, progetto indicato in `projects.tracker_project_key` (`tracker_kind` = `icescrum`) | Le crea «Invia a iceScrum» dal CSV del backlog approvato (`src/lib/documents/icescrum.ts`), una volta: dopo comanda iceScrum e l'app non le aggiorna. Il CSV su GitLab resta la base congelata, con `icescrum_id` e `icescrum_uid`; il legame è anche il tag `dst:<us_id>` della storia. Si accende in Amministrazione → Impostazioni (`app_settings.icescrum_enabled`). Disegno: `docs/INTEGRAZIONE-ICESCRUM.md` |
| Stato dello sviluppo (sprint in corso, storie per Feature, date dello Sviluppo) | Strumento di PM del progetto (`projects.tracker_kind`, oggi iceScrum) | Sola lettura, dal vivo e senza copia in Supabase, con il token dell'utente: `loadTracker` (`src/lib/documents/tracker.ts`) restituisce il tipo comune di `src/lib/tracker.ts`; ogni strumento ha il suo adattatore (`src/lib/icescrum-status.ts`). Nel Percorso critico vale sulle date a mano (`intervention_feature_work`) per le Feature che lì hanno storie |
| Feature dell'intervento | GitLab, CSV del backlog approvato; `documents.features` ne è l'indice | Dopo il gate G1 sono quelle del CSV più quelle con documenti (`src/lib/percorso.ts`); prima solo quelle con documenti |
| Token iceScrum collegato | Supabase, `icescrum_accounts` | Token personale, cifrato con `ICESCRUM_TOKEN_KEY`; RLS: solo la propria riga |
| Copie pubblicate su Teams | SharePoint, `ASDP/Fase N - …/` nella cartella collegata; cosa è stato pubblicato in Supabase, `document_publications` | Copie, non fonte: ereditano i permessi del canale. Ripubblicare sostituisce i file; "Da ripubblicare" se il documento cambia dopo |
| Account Microsoft collegato | Supabase, `microsoft_accounts` | Refresh token dell'utente per Graph; RLS: solo la propria riga |
| Cartelle Teams collegate al progetto | Supabase, `project_file_locations` | Etichetta, drive e cartella SharePoint; le vedono i membri, le cambiano PM e admin. I file restano su SharePoint |
| Framework (skill `asdp`) | repo `dst-claude-skills` | Versione fissata per progetto, pubblicata sulla Skills API |

## 4. Flussi

1. **Salva documento.** Server action → GitLab Commits API con il `last_commit_id` del file
   aperto (concorrenza ottimistica). In caso di conflitto: banner "modificato su GitLab" con
   Ricarica/Confronta. Commit fatto dal service account con `author_name`/`author_email`
   dell'utente.
2. **Indicizzazione.** Webhook push di GitLab (verificato con `X-Gitlab-Token`) → per ogni `.md`
   cambiato sotto `asdp/`: lettura, parsing del frontespizio, estrazione delle `D[N]` → upsert su
   `documents` e `open_questions`. Le modifiche fatte da Claude Code in locale entrano così senza
   integrazioni. Il webhook lo crea l'app (creazione del progetto e "Reindicizza") sulla repo
   documenti, verso `https://$VERCEL_PROJECT_PRODUCTION_URL/api/gitlab/webhook`: serve che il
   token GitLab sia Maintainer della repo. In locale non viene creato (GitLab non raggiunge il PC).
3. **Skill in cloud** (non ancora fatto; disegno e passi in `docs/ANALISI-MANAGED-AGENTS.md`,
   ROADMAP voce 27). Funzione facoltativa, accesa dall'admin, che affianca Claude Desktop. Avvio
   asincrono dalla UI → sessione Managed Agents con le skill `asdp` (caricate con la Skills API) e
   il server MCP dell'app, con il token dell'utente in un vault → messaggio iniziale da
   `src/lib/prompts.ts` → l'agente legge gli input e salva gli output dall'MCP come l'utente
   (flusso 1, stessi permessi di Claude Desktop) → il webhook di Anthropic aggiorna `skill_runs`
   (Realtime verso la UI). Prima versione: solo azioni senza dialogo (risposte alle D[N],
   modifiche richieste, esito del gate in sola lettura). Il montaggio di repository e la scoperta
   di `.claude/skills` dei Managed Agents funzionano solo con GitHub: le skill si caricano in modo
   esplicito e il codice su GitLab non è disponibile all'agente.
4. **Skill in locale.** Claude Desktop (Cowork o chat) o Claude Code sulla cartella del codice,
   con il plugin `asdp` e l'MCP dell'app; con l'MCP collegato le skill di norma leggono gli input
   (`read_document`) e salvano gli output (`create_document` / `update_document` → flusso 1).
   Su richiesta dell'utente, in un clone della repo documenti o senza MCP: file → push → flusso 2.
5. **Gate.** Invio → checklist → decisione. L'approvazione è un commit che aggiorna nel
   frontespizio `stato`, `approvato_da`, `approvato_il`, `versione_approvata`, `gate`; l'hash del
   commit è l'evidenza. L'approvazione del PO cliente si registra come esterna, con upload
   dell'evidenza.
6. **Modifica con AI.** Una chiamata Messages API sulla selezione → testo proposto → diff in UI →
   Accetta = salvataggio normale (flusso 1).
7. **Preparazione del progetto.** "Nuovo progetto" (admin o `profiles.can_create_projects`, che
   l'admin attiva per utente; il creatore non admin entra nel team come PM e collega o crea la
   repo documenti finché il progetto non ne ha una) crea la riga e, con "Crea su
   GitLab", il gruppo del progetto sotto `GITLAB_PROJECTS_GROUP` con `adsp` (solo README) e le
   repo di codice scelte, come §18.4.3 della Guida; poi webhook. La scheda "Prepara l'area di
   lavoro" (admin e PM) mostra i passi mancanti, ricavati dai dati esistenti (nessuna tabella):
   repo, canale Teams (creato in un Team esistente con quattro cartelle e collegato), PM e TL,
   Claude, Kickoff. Ogni passo è idempotente. Codice in `src/lib/workspace.ts`; il permesso si
   controlla col client dell'utente prima di usare il token GitLab. L'MCP vede solo lo stato
   (`get_project.setup`), non crea nulla.
8. **MCP.** Il server MCP dell'app (`/api/mcp`, Streamable HTTP) agisce come l'utente: token
   OAuth → JWT Supabase → RLS e `document_level()`. Tool: `list_projects`, `get_project` (team,
   repo, e per ogni tipo di documento livello dell'utente e documenti presenti), `list_documents`,
   `read_document` (testo esatto in `content`), `list_versions`, `update_document`,
   `create_document` (tipo ricavato come nell'indice, serve "edit"), `create_project` (chi può creare progetti,
   stessa funzione del wizard `createProjectWithSetup`, senza canale Teams), `report_friction` (frizioni del
   framework, servizio `src/lib/frictions.ts`, non un commit), `report_bug` (problemi dell'app, servizio
   `src/lib/bug-reports.ts`); con `MICROSOFT_CLIENT_ID`
   anche i tool dei file Teams del progetto (`*_project_file(s)`, `create_project_folder`,
   servizio `src/lib/project-files.ts`), con l'account Microsoft dell'utente e solo dentro le
   cartelle in `project_file_locations`; con le milestone successive domande aperte, invio in approvazione, avvio
   skill. Le regole minime (leggere prima di salvare, modifiche minime, stati, campi di
   approvazione) arrivano al client come istruzioni del server; le regole dettagliate e i template
   restano nel plugin `asdp`, senza copie nell'app. Ogni scrittura è un commit
   (flusso 1) con trailer `Via: mcp`; i riservati non sono esposti.
   Login: Supabase Auth fa da server OAuth 2.1 (registrazione dinamica dei client, PKCE). Il
   client trova Supabase dai metadati `/.well-known/oauth-protected-resource/api/mcp`, l'utente
   fa login nell'app e autorizza nella pagina `/oauth/consent`, che accetta solo i ritorni verso
   claude.ai, `claude://` (app desktop) e localhost (Claude Code da terminale). Collegamento da
   Claude Code: `claude mcp add --transport http asdp <url-app>/api/mcp`, poi `/mcp` → Authenticate.
9. **Riunioni da Fathom.** Scheda File → File di supporto → «Importa da Fathom». L'utente collega una
   volta la sua chiave API di Fathom (provata con una chiamata, poi salvata cifrata). L'app elenca le
   sue riunioni degli ultimi 30 giorni (`GET /meetings`, al massimo 50) e segna quelle già nel
   progetto; per quelle scelte (al massimo 10 per volta) legge la trascrizione
   (`GET /recordings/{id}/transcript`) e salva un file per riunione in `supporto/riunioni/` con un
   solo commit a nome dell'utente (flusso 1, `uploadSupportFiles`). Dal browser arrivano solo i
   numeri delle registrazioni: titolo, data e testo si rileggono da Fathom. Il prompt copiato per
   T0.1 e P1.3 nomina la cartella quando contiene file, e Claude li legge con `list_documents` e
   `read_document`: nessun tool MCP in più. Niente webhook di Fathom né importazione automatica.

## 5. Modello dati

Già nello schema (`supabase/migrations/`):

| Tabella | Contenuto |
|---|---|
| `profiles` | Utente (1:1 con `auth.users`), `is_admin`, `can_create_projects`, stato (invitato → attivo al primo accesso; sospeso = ban in Auth), ultimo accesso |
| `projects` | Codice, nome, cliente, stato progetto, versione framework, repo documenti e `docs_root` (`nature` e `current_phase` restano solo per compatibilità: dalla 0.30.0 stanno sugli interventi) |
| `interventions` | Interventi del progetto (I01, I02…): cicli ASDP con nome, natura, fase, stato aperto/chiuso e date; I01 nasce con il progetto. Documenti d'intervento in `<docs_root>interventi/<codice>/` (quelli di I01 alla radice); design in `docs/ANALISI-INTERVENTI.md` |
| `project_repositories` | Repo di codice del progetto: percorso GitLab, ruolo (be, fe, altro), branch |
| `documents` | Indice derivato da GitLab: path, tipo, intervento (null per i documenti di prodotto e di supporto), frontespizio, ultimo commit |
| `project_members` | Ruoli ASDP della persona nel progetto (`asdp_role[]`: pm, tl, af, designer, developer, qa) |
| `document_types` | Catalogo dei documenti ASDP con cartella, skill che li produce, ordine consigliato (`sort_order`), prerequisiti (`requires`: tipi che devono essere pronti prima; dicono cosa si può avviare in parallelo e cosa serve prima, calcolati in `src/lib/percorso.ts`; un tipo facoltativo per la natura che manca non è un prerequisito; lo stesso vale per un tipo saltato dal PM in un intervento, `intervention_skipped_types`, «Non serve in questo intervento», mai per i portanti con `skippable = false`) e `scope` (prodotto: T2.2, T2.4, uno per progetto e rivisto a ogni intervento; intervento: uno per intervento). La T2.7 Progetto di dettaglio è facoltativa in entrambe le nature (una per riga della mappa degli approfondimenti della T2.2); che sia approvata prima della T4.2 delle Feature citate lo controlla la skill `t4-2` |
| `role_permissions` | Livello `none/view/edit/approve` per ruolo e tipo documento; `default_level` dal RACI per "Ripristina default framework" |
| `document_events` | Attività dei documenti: un salvataggio (commit) per riga, con autore (`author_id`, vuoto per i push diretti su GitLab), canale e tipo di notifica (`kind`, solo per i passi del flusso e le risposte alle D[N] fatti da app o MCP); da qui la scheda Attività e le notifiche |
| `notification_reads` | Notifiche lette: una data "letto fino a" per utente. Le notifiche si calcolano in lettura da `document_events` (`src/lib/notifications.ts`) |
| `document_last_reviews` (vista) | Ultimo passo del flusso di approvazione di ogni documento, con la RLS di `document_events`: il Percorso ci legge i documenti con modifiche richieste (`listChangeRequests`) |

Nelle milestone: `open_questions`, `gates`, `skill_runs`, `comments`,
`framework_versions`, `reserved_files`, `audit_log`.

## 6. Sicurezza

- **RLS è l'unico punto dei permessi.** Il codice usa il client con il JWT dell'utente; funzioni
  `is_admin()`, `can_create_projects()`, `is_project_member()`, `has_project_role()`, `shares_project_with()`. Un utente con
  più ruoli ottiene l'unione dei permessi.
- **Segreti solo lato server** (token GitLab, chiave Anthropic, service role Supabase): mai con
  prefisso `NEXT_PUBLIC_`.
- **Service role Supabase** solo per i webhook (indexer, eventi delle skill), che non hanno un
  utente, per l'invito utenti (`auth.admin.inviteUserByEmail`), dopo aver verificato
  `is_admin()` con il client dell'utente, e per «Reindicizza» (`reindexProject`), dopo aver
  verificato admin o PM: l'indice lo scrive solo il server leggendo GitLab, il PM non ha più la
  scrittura libera delle righe (dal 2026-11-29).
- **MCP**: agisce sempre come l'utente autenticato (mai service role); stessi permessi della UI.
- **Commit dei documenti**: col token del service account GitLab, con `author` = l'utente
  (nome ed email dal profilo) e trailer `Via: app|mcp`. Prima del commit `saveDocument` controlla
  `document_level() >= edit`; GitLab rifiuta il commit se il file è cambiato dopo l'ultimo
  `last_commit_id` visto (conflitto → l'utente ricarica). La riga d'indice la aggiorna chi ha
  "edit" sul tipo (policy `documents_update_editor`).
- **Campi di approvazione**: `saveDocument` rifiuta, a chi non ha "approve", ogni modifica che
  mette o toglie `stato: Approvato` o cambia `approvato_da`, `approvato_il`, `versione_approvata`,
  `evidenza_approvazione` (confronto con la versione di partenza, `last_commit_id`). Vale per UI e MCP.
  Se invece cambia il testo di un documento Approvato, `saveDocument` lo riporta In corso e svuota
  quei campi (regola GUIDA-FRONT), anche per chi ha solo "edit". I passi del flusso
  (`changeApproval`) richiedono "approve", tranne Segna come completo ("edit").
- **Webhook firmati**: GitLab con secret token, Anthropic con verifica HMAC.
- **Riservati**: bucket privato con policy per persona; esclusi da ogni input AI.
- **File di progetto su SharePoint**: deroga voluta alla regola "permessi solo in RLS". L'app
  chiama Graph con il token delegato dell'utente, quindi decide SharePoint chi vede e modifica;
  la RLS decide solo quale cartella è collegata al progetto e chi può cambiarla.
- **Fathom**: quali riunioni si vedono lo decide Fathom dalla chiave personale dell'utente (le sue e
  quelle condivise con lui); chi può portarle in un progetto lo decide la RLS (livello "edit" sul
  tipo `SUPPORTO`). La chiave è cifrata nel database (`src/lib/token-crypto.ts`), non arriva mai al
  browser dopo l'inserimento e non entra in log o messaggi d'errore. La funzione esiste solo dove è
  impostata `FATHOM_TOKEN_KEY`.
- **Accesso con Microsoft o su invito**: provider `azure` di Supabase Auth (app registration
  `ASDP`, solo tenant DST), ritorno su `/auth/callback`. La registrazione di Auth è aperta
  (`enable_signup = true`, serve al primo accesso con Microsoft), ma chi può creare un account lo
  decide l'hook `before_user_created` (`public.hook_before_user_created`): Microsoft con email di un
  dominio DST, oppure email/password solo se l'azione Invita ha scritto l'email in
  `signup_invites` (l'evento dell'hook non distingue un invito da una registrazione pubblica).
  Un utente eliminato che rientra con Microsoft viene ricreato senza ruoli: per bloccarlo si usa
  Sospendi. L'email di invito porta a `/auth/confirm` (token verificato lato server), poi a
  `/imposta-password`; in produzione il template `supabase/templates/invite.html` va copiato
  nella dashboard Supabase.
- **Sospensione**: lo stato `sospeso` (modificabile solo dall'admin, via RLS) imposta
  `auth.users.banned_until`; login e refresh vengono rifiutati, il JWT già emesso resta valido
  fino alla scadenza (1 h).

## 7. Milestone

| # | Contenuto |
|---|---|
| 0 | **Fatto**: scaffold, login, layout, schema base con RLS, elenco progetti |
| 1 | **Fatto**: progetti, team, utenti con invito, ruoli e matrice permessi (amministrazione) |
| 2a | **Fatto**: lettura e indice: repo collegate, indexer (webhook + Reindicizza), elenco e vista documenti |
| 2b | **Fatto**: modifica e commit: editor visuale (Milkdown) nella stessa pagina della lettura, salvataggio a blocchi che lascia identico il Markdown non toccato (`src/lib/markdown-splice.ts`), frontespizio come form, concorrenza ottimistica con bozza locale |
| 2c | **Fatto**: versioni (commit del file con autore e canale App/MCP/Git) e diff rispetto alla versione precedente |
| 2d | **In corso**: server MCP con login OAuth, tool di lettura e scrittura, `create_document`, file Teams e Office (fatto); skill del plugin `asdp` che salvano dall'MCP (fatto, su `main` di `dst-claude-skills`); verifica da Cowork e chat di Claude Desktop (sul cloud di prova) |
| 2e | **Fatto** (0.3.0): Guida al framework nell'app (`/guida`): fasi, documenti, ruoli, stati, gate, lavoro con Claude; link dalla mappa e dal documento. Manca la rilettura del team |
| 2f | **In parte**: ponte passo → Claude. Fatti "Copia prompt" (0.12.0) e `next_step` in `get_project` (0.14.0); mancano prompt MCP per passo e pagina "Collega Claude" |
| 3 | **In corso**: gate e approvazioni. Fatto il flusso manuale nella pagina del documento (Completo = in approvazione, checklist del gate da `src/lib/gates.ts`, `changeApproval`) e coda `/approvazioni` (`listToApprove`); mancano AI/MCP, evidenza esterna in Storage |
| 3b | Fase modificabile **fatta** (0.20.0: avanti con conferma, indietro solo admin). Dashboard «Tocca a me» **fatta** (0.26.0: prossimi passi e modifiche richieste che toccano all'utente, suoi documenti in attesa di altri, scadenze, avanzamento; per le approvazioni solo un contatore verso `/approvazioni`; regola «a chi tocca» in `src/lib/turn.ts`). Percorso per natura **fatto** (0.29.0: in un'evolutiva T0.1a, T0.1, T2.2, T3.1 facoltativi, `document_types.optional_for`). Progetto di dettaglio T2.7 **fatto** (0.39.0: tipo facoltativo, gate «Progetto di dettaglio approvato»; passi per riga della mappa e prerequisito nel Percorso rimandati all'uso reale). Da fare: profilo BugFix |
| 4 | Skill in cloud con i Managed Agents, facoltative e senza dialogo nella prima versione; sincronizzazione versioni framework → Skills API. Analisi fatta il 2026-11-30 (`docs/ANALISI-MANAGED-AGENTS.md`), nessun codice: si parte dalla prova tecnica quando ci sono i crediti API |
| 5 | Modifica con AI, Domande aperte di progetto. **Fatto** (0.21.0): D[N] con quattro stati nel documento, nel Percorso e nell'MCP; (0.27.0) risposta con un clic nella pagina del documento (spunta la casella con un commit, la skill la applica poi) |
| 6 | Riservati, login Microsoft Entra, deploy Vercel. **Fatto** (0.16.0): Esporta (PDF, Word, .md; motore in `src/lib/documents/export/`) e Pubblica su Teams degli approvati (`src/lib/documents/publish.ts`) |
| 7 | **In corso**, solo in locale per Lorenzo finché l'IT non vede l'analisi GDPR. 7a fatta (0.10.0): card "File di progetto" e pagina di collegamento. 7b fatta (0.11.0): carica, nuova cartella, rinomina, sposta, elimina, solo dentro la cartella collegata. 7c fatta (0.12.0, 0.17.0, 0.18.0): tool MCP dei file e di Word, Excel, PowerPoint. File di progetto da Teams/SharePoint (Graph, account Microsoft dell'utente): 7a sfoglia e apri in Office per il web; 7b carica, cartelle, sposta, rinomina; 7c file come input delle skill; la pubblicazione degli approvati (6) scrive nella stessa cartella. La prova `/file-microsoft` (0.8.1) è stata tolta in 0.10.1 |
| 8 | Riunioni da Fathom. **Fatto** (0.47.0): chiave personale, elenco delle riunioni recenti, trascrizioni nei file di supporto, riga nel prompt di T0.1 e P1.3; solo in locale fino all'analisi GDPR. Dopo: proposta automatica a riunione finita (webhook), filtro per dominio del cliente |

## 8. Punti aperti

- Skill in cloud (`docs/ANALISI-MANAGED-AGENTS.md`): skill che chiedono input oltre alle D[N], da
  verificare sul primo run reale; costo di un run (token più runtime di sessione), solo stimato;
  qualità rispetto a Claude Desktop da misurare con gli evals delle skill; codice delle repo
  GitLab non montabile (conta nelle evolutive); la prova si fa solo sul cloud, perché Anthropic non
  raggiunge l'MCP locale.
- Managed Agents e dati personali: non idonei a Zero Data Retention, cronologia della sessione
  conservata finché non si cancella, inferenza solo `us` o `global`. Da coprire nella DPIA prima
  di usarli con dati reali.
- MCP da Claude desktop (pannello Server MCP del tab Code): in locale l'app ottiene l'URL di
  login ma non apre il browser, probabilmente perché il server OAuth è su `http://`. Da
  riprovare con un URL `https` (tunnel o deploy di prova); ripiego: token come header.
- Server OAuth di Supabase in beta; la registrazione dinamica è aperta a chiunque (mitigata dalla
  lista di ritorni ammessi nella pagina di consenso).
- Teams esce dal giro dei documenti ASDP (diverge dalla Guida §18.4.3, va deciso con il team);
  rientra per i file non ASDP (milestone 7, decisione di Lorenzo del 2026-11-26).
- Riunioni da Fathom e dati personali: una trascrizione porta nomi e parole delle persone del cliente
  su GitLab e, quando Claude la legge dal connettore, ad Anthropic. Va coperta dall'analisi GDPR per
  l'IT prima di impostare `FATHOM_TOKEN_KEY` fuori dal locale; nel frontespizio (che finisce
  nell'indice su Supabase) non ci sono nomi né email. Eliminare il file lo toglie dall'app ma non
  dalla storia di Git.
- File di progetto: clienti esterni (guest SharePoint, ruolo nell'app) da decidere.
- File di progetto: app registration `ASDP` su Entra del tenant DST (fatta da Lorenzo, permessi
  già aggiunti). Il tenant non permette il consenso degli utenti: serve il consenso
  amministratore dell'IT, una volta per tutti i permessi delegati previsti: `openid`, `profile`,
  `email`, `offline_access`, `User.Read` (login Entra, milestone 6), `User.ReadBasic.All` (scelta
  delle persone), `Team.ReadBasic.All`, `Channel.ReadBasic.All` (Team e canale del progetto),
  `Files.ReadWrite.All`, `Sites.ReadWrite.All` (file e pubblicazione degli approvati),
  `ChannelMessage.Send` (avvisi nel canale, se servono). Nessun permesso applicativo: tutto
  agisce come l'utente.
- Guida del framework e plugin `asdp` divergono su alcuni punti (RACI di T3.1 e T4.1, chi definisce
  gli NFR, G1/G2/G3 usati sia per i gate di Fase 4 sia per gli artefatti di governance): la Guida
  nell'app descrive come funziona con le skill e segnala la differenza; da decidere col team.
