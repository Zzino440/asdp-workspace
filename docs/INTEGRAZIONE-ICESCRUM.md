
# Invio del backlog (T4.1) a iceScrum dall'app

## Contesto

Dopo il gate G1 il framework vuole le User Story del CSV del backlog in iceScrum, con gli ID di iceScrum
riportati nel CSV (`icescrum_id`, `icescrum_uid`). Lo strumento previsto (`asdp-backlog`, DR-007) non esiste.
Sul server DST (`https://icescrum.dstech.info/icescrum`, v7.54) l'App «Excel import» non c'è, quindi
l'unica strada è l'API REST.

Decisioni di Lorenzo (2026-12-04): pulsante nell'app; Feature con il codice nel nome («F01 Ricerca e
prenotazione»); storie pianificate negli sprint. Del framework si fanno `plan` (l'anteprima) e `apply`
(l'invio); il `check` è rimandato (`TODO.md`; disegno in «Passi successivi», A punto 3). Stima e sprint li compila il PM nel CSV prima di inviare: l'app avvisa ma
non blocca. Il server iceScrum è aperto, senza VPN: Vercel lo raggiunge. Da I02 l'intervento entra in tag e
nome della Feature; la stima va in iceScrum anche in giorni. L'integrazione (questa funzione e le prossime)
si accende e si spegne in Amministrazione → Impostazioni, come il Percorso critico.

DR-007 del framework (bozza) lascia aperti lo strumento di PM e la forma (script o skill): qui si sceglie
iceScrum e un pulsante nell'app.

**Fatto quando**: dal CSV del backlog di PSW I01 il PM preme «Invia a iceScrum», vede l'anteprima, invia, e
in `ASDPTEST` trova 7 Feature e 18 storie stimate e pianificate negli sprint 1–5 della release scelta; il CSV
su GitLab ha `icescrum_id` e `icescrum_uid` compilati; un secondo invio non crea niente.

## Cosa dice la prova sull'API (ASDPTEST, 2026-12-04, poi ripulita)

| Operazione | Chiamata | Esito |
|---|---|---|
| Feature | `POST /ws/project/{pkey}/feature` `{feature:{name}}` | 201, restituisce `id`, `uid` |
| Storia | `POST /ws/project/{pkey}/story` `{story:{name, description, notes, feature:{id}, tags:[…], type:0}}` | 201, stato Suggested; i tag `dst:F99-US01` sono accettati |
| Accettare | `POST …/story/{id}/accept` | stato Accepted |
| Stima | `PUT …/story/{id}` `{story:{effort}}` | stato Estimated (l'effort alla creazione viene ignorato) |
| Sprint | `POST …/story/{id}/plan` `{story:{parentSprint:{id}}}` | stato Planned |
| Dipendenza | `PUT …/story/{id}` `{story:{dependsOn:{id}}}` | **una sola** per storia; la storia da cui si dipende deve avere stato ≥ (es. dipendente Planned e dipendenza solo Estimated → 400); l'ordine degli sprint non conta |
| Sprint della release | `GET …/sprint` (`parentRelease`, `orderNumber`) | per mappare il numero del CSV |
| Elenco storie | `GET …/story` (con `tags`) | per ritrovare le storie già inviate |
| Verifica del token | `GET /ws/user/current` | 200 `{user, roles}`; 401 senza token |
| Progetti dell'utente | `GET /ws/project/user` | elenco con `pkey` e `name` (per il menu «Progetto iceScrum»); `GET /ws/project` dà invece tutti i progetti del server |
| Feature e release | `GET …/feature`, `GET …/release` | elenchi; la release ha `id`, `name`, `state`, `orderNumber` |
| Stima fuori serie | `effort` 4 e 0.5 | accettati tutti e due |
| Pianificare con dipendenza | `plan` su una storia che ha già `dependsOn` verso una non pianificata | 400: per questo si pianifica prima e le dipendenze si mettono dopo |
| Nomi doppi | seconda storia o seconda Feature con lo stesso nome nel progetto | 400 «a story with the same name already exists»: la storia si salta e l'invio va avanti |
| Nome lungo | storia con nome di 100 caratteri | accettato (il taglio a 99 resta, per prudenza) |
| Link | campo `permalink` della storia | `https://icescrum.dstech.info/icescrum/p/ASDPTEST-<uid>` |
| Eliminare | `POST …/story/{id}/unPlan`, `DELETE …/story/{id}`, `DELETE …/feature/{id}` | 204 (solo per ripulire le prove) |

Autenticazione: header `x-icescrum-token`, token personale dal profilo iceScrum.

## Regole dell'invio

- **Quando**: solo con il documento del backlog (`T4.1-BACKLOG.md`) Approvato; lo invia admin o PM del progetto.
  Il PM ha «approve» su T4.1, che basta per il commit degli ID sul CSV; il documento resta Approvato.
- **Anteprima** (il `plan` del framework): non scrive nulla. Controlla che l'intestazione del CSV sia quella dello
  Schema v1.0 (se è diversa, errore e niente invio); dice quante Feature e storie creerebbe, quante ne salta e
  gli avvisi. Elenca le storie senza stima o senza sprint.
- **Solo creazione**: una storia già inviata non si aggiorna (dopo il G1 comanda iceScrum).
- **Intervento nella chiave**: ogni intervento ha il suo CSV e gli ID ripartono da `F01-US01`, quindi verso
  iceScrum l'intervento entra nella chiave da I02 in poi, come nei percorsi dei documenti (I01 alla radice, poi
  `interventi/I02/`). Il CSV non cambia. I01: tag `dst:F01-US01`, Feature «F01 Nome». I02: tag
  `dst:I02-F01-US01`, Feature «I02-F01 Nome». Un intervento = una release, scelta nel dialogo.
- **Feature**: si cerca in iceScrum una Feature il cui nome inizia con il codice e uno spazio (`F01 `, da I02
  `I02-F01 `); se manca si crea «codice `feature_nome`».
- **Storia**: nome = `titolo` (tagliato a 99 caratteri, con avviso); descrizione «come … / voglio … / per …»
  (stile già usato in Mercatoria); tag `dst:<us_id>` (da I02 `dst:<intervento>-<us_id>`); note con `note`,
  `uc_ref`, `bn_ref`, MoSCoW, complessità, rischi, unità di stima.
- **Stima**: se `stima` c'è → accept + effort, con qualunque unità (`SP` o `gg`: per iceScrum è un numero);
  l'unità va nelle note e l'anteprima avvisa se il CSV mescola `SP` e `gg`. Senza stima la storia resta
  Accepted e non si pianifica: chi invia così stima e pianifica poi in iceScrum.
- **Sprint**: il numero del CSV è l'ordine dello sprint nella release scelta nel dialogo. Sprint che non
  esiste nella release o storia senza stima → resta nel backlog, segnalata nell'esito.
- **Ordine di creazione**: una storia si crea e si pianifica dopo quella da cui dipende (la prima dipendenza,
  quella che va in `dependsOn`); il resto segue l'ordine del CSV. In iceScrum l'ordine nello sprint è quello di
  pianificazione, e all'attivazione dello sprint le storie vanno in corso in quell'ordine: una storia messa prima
  della sua dipendenza fa rifiutare l'attivazione (400 «invalid dependsOn», visto su `ASDPTEST` il 2026-12-04).
  Vale per le storie create nello stesso invio.
- **Dipendenze**: secondo giro, dopo aver creato e pianificato tutte le storie (il CSV ha dipendenze in
  avanti, es. F01-US01 → F05-US01). Le note le elencano tutte; la prima va anche in `dependsOn`. iceScrum la
  rifiuta se la storia da cui si dipende è rimasta in uno stato precedente (es. senza stima o senza sprint):
  in quel caso resta solo nelle note e l'esito lo dice.
- **Niente doppioni**: si salta una riga con `icescrum_id` già compilato o con il suo tag già
  presente in iceScrum (riprende un invio interrotto e riporta l'ID). Limite: le storie inserite a mano in
  iceScrum non hanno il tag, quindi l'invio non le riconosce e le crea di nuovo.
- **Creazione rifiutata**: iceScrum non accetta due storie (o due Feature) con lo stesso nome nel progetto.
  L'anteprima avvisa dei titoli già usati; l'invio salta quella storia, lo dice nell'esito e va avanti. Lo stesso
  per una stima o uno sprint rifiutati. Solo un errore che non riguarda la singola storia (rete, accesso) ferma
  l'invio.
- **Ritorno degli ID**: alla fine, anche se l'invio si è fermato a metà, un commit sul CSV scrive
  `icescrum_id,icescrum_uid` delle righe create. Si cambiano solo gli ultimi due campi di ogni riga, il resto
  del file resta identico.

## Modifiche

1. **Migrazione** `supabase/migrations/<data>_icescrum.sql`: `projects.icescrum_project_key text` (rinominata
   `tracker_project_key`, con `tracker_kind`, dalla migrazione `<data>_tracker.sql`);
   `icescrum_accounts` (`user_id`, `token` cifrato, `updated_at`), RLS solo la propria riga, come
   `20261130011406_fathom_accounts.sql`; `app_settings.icescrum_enabled` (spento di default). pgTAP in
   `supabase/tests/database/icescrum_accounts.test.sql` e `app_settings.test.sql`.
2. **Client** `src/lib/icescrum.ts` (server-only, come `src/lib/fathom.ts`): `ICESCRUM_URL`; token
   dell'utente cifrato con `ICESCRUM_TOKEN_KEY` (`src/lib/token-crypto.ts`); `connectIceScrum` verifica il
   token con `GET /ws/user/current`. La funzione è attiva con due condizioni, come le Funzioni AI
   (`src/lib/ai.ts`): le due variabili nell'ambiente (`icescrumConfigured`) e l'interruttore «iceScrum» in
   Amministrazione → Impostazioni (`icescrumEnabled`). Spenta: niente pulsante né campo del progetto, e il
   servizio rifiuta; token e codici dei progetti restano. L'interruttore è uno per tutta l'integrazione.
3. **Regole pure** `src/lib/icescrum-backlog.ts` + test Vitest: controllo dell'intestazione; righe del CSV
   (`parseCsv` di `src/lib/attachments.ts`) → piano dell'invio (Feature da creare, storie, sprint, avvisi); testo di
   descrizione e note; riscrittura delle colonne degli ID nel CSV.
4. **Servizio** `src/lib/documents/icescrum.ts`: `previewBacklogExport` e `sendBacklogToIceScrum`
   (controllo di stato e ruolo con il client dell'utente, chiamate iceScrum, commit del CSV con il salvataggio
   del livello documenti e `last_commit_id`).
5. **Interfaccia**:
   - pagina del CSV (`src/app/(app)/progetti/[id]/documenti/[...path]/page.tsx`, accanto a «Scarica»):
     pulsante «Invia a iceScrum» e dialogo: collega il token se manca (come Fathom), release da scegliere,
     anteprima, «Invia», esito con link alle storie;
   - Impostazioni del progetto: campo «Progetto iceScrum» (codice, es. `ASDPTEST`); con il token collegato è
     un menu con i progetti iceScrum dell'utente. La scelta sta qui e non nel dialogo d'invio: un progetto ASDP
     ha un solo progetto iceScrum;
   - Amministrazione → Impostazioni: scheda «iceScrum» con l'interruttore (disattivato se mancano le variabili).
6. **Guida**: `t4-1.md` («Dopo», e via la nota «ancora da realizzare»), `fase-4.md` (checklist e nota
   finale), pagina delle impostazioni del progetto.
7. **Docs e versione**: bump MINOR e `CHANGELOG.md`; `.env.example` (`ICESCRUM_URL`, `ICESCRUM_TOKEN_KEY`);
   riga in `docs/ARCHITETTURA.md` §3 «Chi è fonte di cosa»; `docs/STATO.md`; nessun tool MCP in questo
   passo (i task via MCP sono in «Passi successivi», B).

## Ramo

Ramo nuovo da `master` (es. `feat/icescrum-backlog`).

## Verifica

- `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build`; `supabase migration up` e `supabase test db`.
- Browser su PSW I01 verso `ASDPTEST`, Release 1: anteprima (7 Feature, 18 storie, sprint 1–5, avvisi sulle
  dipendenze multiple); invio; controllo in iceScrum; CSV con gli ID; secondo invio senza creazioni;
  utente AF senza pulsante; CSV con l'intestazione cambiata: errore in anteprima; una storia senza stima:
  avviso e storia nel backlog; test Vitest sul caso I02 (tag `dst:I02-F01-US01`, Feature «I02-F01 …») e su
  una stima in `gg`. Poi pulizia di `ASDPTEST` (unPlan ed eliminazione).
- `ICESCRUM_TOKEN` messo in `.env.local` per la prova si toglie: l'app usa il token di ogni utente.

## Passi successivi

Due passi dopo l'invio, ognuno su un ramo suo e indipendente dall'altro. Tutti e due dipendono dall'invio:
l'aggancio tra una storia di iceScrum e il CSV è `icescrum_id` (o il tag `dst:<us_id>`). Usano lo stesso client
(`src/lib/icescrum.ts`) e lo stesso token dell'utente, e stanno dietro lo stesso interruttore di
Amministrazione → Impostazioni (`icescrumEnabled`).

### A. Lettura da iceScrum

**Stato (0.69.0)**: fatti i punti 1–4, con il token personale: tipo comune `src/lib/tracker.ts`, adattatore
`src/lib/icescrum-status.ts`, lettura `src/lib/documents/tracker.ts` (`loadTracker`, dentro `loadPlanInput`). Prima
è servito che le Feature dell'intervento venissero dal CSV del backlog approvato (`documents.features`), altrimenti
le storie di una Feature senza documenti non avevano una riga. Restano il punto 5 (`check`, in `TODO.md`), la
Dashboard e la cache, da decidere con i tempi misurati.

- **Perché**: dopo il G1 iceScrum comanda su stato e sprint, e l'app non sa a che punto è lo sviluppo di una
  Feature.
- **Un dato, un posto solo**: dai documenti a iceScrum si crea (backlog, task); da iceScrum all'app si legge
  (stato, sprint, date). Nessun campo si modifica da tutti e due i lati, così non serve una sincronizzazione nei
  due sensi. Board dello sprint, cambio di stato, pianificazione, stima, burndown e velocity restano in iceScrum,
  con un link dall'app.
- **Cosa**, in quest'ordine:
  1. stato delle storie per Feature nel Percorso (quante da fare, in corso, fatte), con il link alla storia;
  2. sprint in corso nella scheda del progetto: storie fatte sul totale e giorni rimasti;
  3. inizio e fine dello «Sviluppo» nel Percorso critico ricavati dalle storie della Feature (oggi si segnano a
     mano, `feature_work`);
  4. gli stessi dati in `get_project` dell'MCP;
  5. scostamento dalla baseline: confronto tra il CSV congelato e iceScrum (storie aggiunte, tolte, spostate di
     sprint, stima cambiata). È l'`asdp-backlog check` del framework: l'esito si propone per la sezione
     «Variazioni di scope» della T4.1, non si scrive da solo.
- **Forma: lettura uguale per ogni strumento.** Lo strumento di PM può cambiare (DR-007 è in bozza) e ne
  basteranno due o tre: il progetto dice quale usa (`projects.tracker_kind`, oggi solo `icescrum`, e
  `tracker_project_key`). Ogni strumento ha un adattatore di sola lettura che restituisce lo stesso tipo:
  - per Feature: storie da fare, in corso e fatte; inizio e fine dello sviluppo (possono mancare); link;
  - sprint in corso: storie fatte sul totale e data di fine (può mancare: non tutti gli strumenti hanno sprint).

  Il tipo entra nel loader che alimenta il piano (`PlanInput.work` di `src/lib/critical-path.ts`), così scheda
  «Percorso critico», Percorso e `get_project` restano uguali tra loro. Niente registro né sistema a plugin: una
  funzione che sceglie l'adattatore dal `tracker_kind`. L'invio resta scritto per strumento (la sequenza accetta,
  stima, pianifica di iceScrum non vale altrove), come le tabelle dei token (`icescrum_accounts`) e
  l'interruttore (`icescrum_enabled`).
- **Precedenza**: con uno strumento collegato al progetto le date dello sviluppo si leggono da lì e nell'app non
  si modificano; le date a mano (`feature_work`) valgono solo senza strumento, o per una Feature di cui lo
  strumento non ha date.
- **Come**: `GET …/story` e `GET …/sprint`, funzioni di sola lettura in `src/lib/documents/`. Si legge dal vivo a
  ogni apertura, con una cache breve: niente copia in Supabase. Chi non ha collegato il token vede l'invito a
  collegarlo.
- **Verificato su `ASDPTEST`** (2026-12-04, sola lettura): lo sprint ha `startDate`, `endDate`, `state`,
  `stories_ids`; la storia ha `state`, `feature` (id e nome), `parentSprint`, `inProgressDate`, `doneDate`,
  `effort`.
  Attivato lo sprint 1 (`POST …/sprint/{id}/activate`): lo sprint passa a `state` 2 e le sue storie a In progress
  con `inProgressDate`; `POST …/story/{id}/done` porta la storia a Done con `doneDate`. L'attivazione è rifiutata
  (400 «invalid dependsOn») se una storia dello sprint dipende da un'altra dello stesso sprint che viene dopo
  nell'ordine: dalla 0.69.0 l'invio crea le storie in ordine di dipendenza.
- **Da verificare**: tempo di `GET …/story` su un progetto grande.
- **Da decidere**: token personale (ognuno vede ciò che vede in iceScrum) o token di servizio (vista uguale per
  tutti). Lo sprint in corso in Dashboard viene dopo questa scelta: è una lettura dal vivo su tutti i progetti.
  Altre fonti possibili per le date dello sviluppo: branch e merge request di GitLab; Jira o Azure, con la
  mappatura da verificare sulla loro API.
- **Fatto quando**: su PSW I01, dopo l'invio, il Percorso mostra per ogni Feature lo stato delle storie uguale a
  quello di `ASDPTEST`; spostata una storia in iceScrum, ricaricando l'app si vede; nel Percorso critico lo
  «Sviluppo» di una Feature con storie pianificate ha le date dei suoi sprint e non si modifica a mano.

### B. Task in iceScrum via MCP

- **Perché**: il framework prevede l'«Export task su PM tool» (passo 4.10, prompt P4.5, del TL), oggi senza
  strumento (`fase-4.md`, nota finale). I task nascono dalla skill `t4-3-part-task-scaffold`, una User Story
  alla volta, mentre il TL è già in Claude: lì un tool evita di tornare nell'app.
- **Cosa**: tool MCP `send_tasks_to_icescrum` (progetto, intervento, `us_id`), adattatore sottile con annotazione
  WRITE sopra `sendTasksToIceScrum` in `src/lib/documents/icescrum.ts`. I task li legge l'app dal Task + Scaffold
  della storia (titoli `` ## TASK `F01-US01-T01`: … ``), non li passa Claude: in iceScrum arriva solo ciò che è
  nel documento approvato.
- **Regole**:
  - solo con il Task + Scaffold della storia Approvato (gate G3) e con `icescrum_id` della storia nel CSV;
    altrimenti il tool rifiuta e dice cosa manca;
  - lo lancia chi può modificare il Task + Scaffold (nel framework il TL), controllato con il client dell'utente;
  - task: nome «`F01-US01-T01` titolo» (al massimo 255 caratteri), descrizione da Implement e Files, Definition
    of Done nelle note, stima in ore, `parentStory` = `icescrum_id` (mappa di P4.5);
  - niente doppioni: si salta un task se nella storia ce n'è già uno il cui nome inizia con lo stesso ID. Nessun
    ID da riportare nei documenti.
- **Modifiche**: parser dei task in un modulo puro con test Vitest; servizio; tool in `src/lib/mcp/tools/` e una
  riga nelle istruzioni del server; bump MINOR e `CHANGELOG.md` (regola MCP); Guida (`fase-4.md`, pagina del
  Task + Scaffold); una riga nella skill `t4-3-part-task-scaffold` del plugin `asdp` (dopo il G3 propone il
  tool), con il bump del plugin.
- **Da provare su `ASDPTEST` prima di scrivere**: `POST /ws/project/{pkey}/task` con `parentStory`, stima e note
  (mai chiamata finora); se un task vuole la storia già in uno sprint (in quel caso una storia non pianificata
  dà un errore chiaro); dipendenze tra task (`dependsOn`), altrimenti nelle note.
- **Da decidere**: se serve un'anteprima senza scrittura (il `plan` del framework) o basta l'esito.
- **Fatto quando**: su PSW I01, da Claude, «manda in iceScrum i task di F01-US01» crea in `ASDPTEST` i task del
  documento sotto la storia giusta; una seconda chiamata non crea niente; con il documento non approvato il tool
  rifiuta e dice perché.
