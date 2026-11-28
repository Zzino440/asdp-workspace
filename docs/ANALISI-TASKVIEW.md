# Analisi di TaskView: cosa prendere e cosa no

> Analisi del 2026-11-28 (Lorenzo Belli con Claude Code). Fonte: sito taskview.tech e repo
> `github.com/Gimanh/taskview-community` letta in sola lettura, confrontate con
> `docs/ARCHITETTURA.md`, `docs/ROADMAP.md`, `TODO.md` e il codice dell'app.
> Le voci da fare sono in `docs/ROADMAP.md` (16–19); le idee in `TODO.md`.

## Cos'è TaskView

Gestione progetti generica (alternativa self-hosted a Jira/Linear): task, kanban, sprint, time
tracking, automazioni, sync delle issue GitHub/GitLab/Gitea, webhook in uscita, SSO/SCIM, app
mobile, server MCP e plugin per Claude Code. Stack: Express + Drizzle + Postgres + pg-boss,
Vue/Nuxt UI, Capacitor, Docker. Un solo sviluppatore.

**Licenza**: source-available, vieta i prodotti concorrenti. **Si prendono idee, non codice.**

## Giudizio generale

È un prodotto diverso dal nostro: task generici contro flusso documentale ASDP con gate e
approvazioni. Su permessi e accesso siamo **più solidi noi**: TaskView controlla i permessi nel
codice applicativo (`GoalPermissionsChecker`), noi in RLS; il suo MCP usa token API statici, il
nostro OAuth che agisce come l'utente. Le cose utili sono poche e precise.

## Da prendere

| # | Cosa | Tipo | Costo | Voce roadmap |
|---|---|---|---|---|
| A | Test RLS (pgTAP) in CI | Infrastruttura | Basso | 16 (dopo la 14) |
| B | Webhook GitLab che risponde subito (`after()`) + esito dell'ultima indicizzazione | Affidabilità | Basso | 17 (con la 15) |
| C | Refresh token Microsoft cifrato a riposo | Sicurezza / GDPR | Basso | 18 |
| D | Tool MCP `get_my_work` («Tocca a me» per Claude) | Funzionale | Basso | 19 |
| E | Link all'app (`url`) nei risultati MCP | Funzionale | Minimo | 19 |
| F | Slash command nel plugin `asdp` | Funzionale | Da valutare | Nota nella voce 5 |

### A. Test RLS in CI
La RLS è l'unico punto dei permessi, ma i file pgTAP girano solo a mano in locale; TaskView fa
girare in CI i test d'integrazione dei permessi. Job in `.github/workflows/ci.yml` con
`supabase/setup-cli`, `supabase db start`, `supabase test db`. Prima la voce 14 (pgTAP
indipendenti dai dati locali).

### B. Webhook che risponde subito
Oggi `src/app/api/gitlab/webhook/route.ts` reindicizza tutta la repo dentro la richiesta. GitLab
dà timeout a 10 s e disattiva da solo i webhook che falliscono di seguito: l'indice smetterebbe
di aggiornarsi senza avvisi. TaskView mette il lavoro in coda (pg-boss); a noi basta `after()` di
Next con la reindicizzazione dei soli file cambiati (voce 15). Una coda vera (pgmq) non serve
con questi volumi. In più: ultima indicizzazione ed esito salvati sul progetto e mostrati
accanto a «Reindicizza».

### C. Token cifrati
`microsoft_accounts.refresh_token` è in chiaro (già segnalato per l'analisi GDPR). TaskView cifra
i token delle integrazioni con AES-256-GCM e una chiave in env. Da noi: `node:crypto`, chiave
server-only, migrazione nuova per la colonna. Supabase Vault scartato: più complesso con la RLS
per utente.

### D. `get_my_work` nell'MCP
TaskView ha `get_agenda` e lo indica nelle istruzioni del server («per "cosa ho oggi" usa questo,
non girare tutti i progetti»). Noi abbiamo la logica (`src/lib/my-work.ts`, `src/lib/turn.ts`)
ma l'MCP non la espone. Adattatore sottile, una riga nelle istruzioni, bump e CHANGELOG.
Prepara il ponte passo → Claude (voce 5).

### E. Link nei risultati MCP
Regola di TaskView: «usa il campo `url`, non costruire mai un link». I nostri tool non danno il
link alla pagina del documento, quindi Claude non può dire «aprilo qui per approvarlo». Campo
`url` in `read_document`, `create_document`, `update_document`, `get_my_work`; stesso bump di D.

### F. Slash command nel plugin
Il plugin di TaskView porta comandi semplici e chiede URL e token all'installazione. Per i PM,
`/asdp-prossimo-passo` può essere più facile di un prompt MCP. Lavoro in `dst-claude-skills`, da
decidere con la voce 5.

## Idee per dopo (in `TODO.md`)

- **Issue GitLab da T4.1/T4.3 approvati** nella repo di codice: ponte tra documenti e lavoro degli
  sviluppatori. Decisione di processo col team.
- **Promemoria scadenze via email**: dopo l'SMTP; `pg_cron` + Edge Function.
- **Accesso cliente limitato** (D[N], approvazione del PO): già in `TODO.md`, bloccato dal GDPR.
- **Grafo di tracciabilità tra documenti** (`linked_items`): solo quando le skill scriveranno ID.
- **Self-hosting** come ripiego se l'analisi GDPR boccia il cloud.

## Da non prendere

| Cosa | Perché no |
|---|---|
| Kanban, sprint, time tracking, task ricorrenti, analytics, budget | Fuori dallo scopo: l'app gestisce il flusso ASDP, non l'esecuzione |
| Permessi nel codice applicativo | Più debole della RLS; contro `AGENTS.md` |
| Token API statici per l'MCP | L'OAuth agisce come l'utente; i token statici sono segreti in più |
| EventBus + pg-boss + dispatcher | `document_events` è già il registro unico degli eventi; su Vercel non c'è un worker; basta `after()` |
| Webhook in uscita generici, Slack | Nessun consumatore; gli avvisi Teams sono già pianificati (GDPR) |
| Guardia SSRF | Serve solo con URL inseriti dagli utenti, che non abbiamo |
| SSO SAML/OIDC, SCIM | Microsoft Entra copre il tenant DST; team piccolo |
| Docker, monorepo con pacchetti | Vercel + Supabase bastano per un manutentore |
| App mobile Capacitor | Basta il guscio responsive (voce 6) |
| Preferenze notifiche per canale e progetto | Prematuro: un solo canale (in-app) |
| Biome, Drizzle | Nessun guadagno; i tipi generati di Supabase (voce 12) danno lo stesso controllo |
