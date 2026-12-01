# Roadmap — priorità

> Lista ordinata delle cose da fare, una alla volta, dalla prima in alto. L'ordine lo decide
> Lorenzo. Quando una voce è fatta **e provata** si spunta (`[x]`) e si sposta in "Fatte" con
> versione e data.
>
> Gli altri file: `docs/STATO.md` dice dove siamo e cosa resta da provare; `TODO.md` raccoglie
> le idee non ancora messe in lista; `docs/ARCHITETTURA.md` §7 ha le milestone.
>
> Lista nata dall'analisi del 2026-11-28 (sicurezza e cloud esclusi).

## Da fare

### 3. [ ] RACI e divergenze Guida ↔ plugin, col team

- **Perché**: bloccano la migrazione dei permessi e rendono la Guida nell'app ambigua.
- **Cosa**: una riunione per decidere RACI di T3.1, T4.1, T1.4 e i punti di `TODO.md`
  ("Framework e permessi"), più la conferma dei passi facoltativi dell'Evolutiva e del modello a
  interventi (ex voce 1, codice fatto e provato).
- **Fatto quando**: decisioni scritte in `docs/STATO.md` ("Decisioni prese") e migrazione o
  Guida corretta.

### 5. [ ] Ponte passo → Claude

*Milestone 2f.*

- **Perché**: PM e AF lavorano in Claude Desktop con il plugin; oggi collegarlo lo sa fare solo
  Lorenzo.
- **Cosa**: pagina «Collega Claude» con le istruzioni passo passo; un prompt MCP per ogni passo
  del Percorso (parte da `next_step` di `get_project` e da `src/lib/prompts.ts`).
- **Fatto quando**: un collega collega Claude da solo e avvia un passo dal prompt.
- **Da valutare** (analisi TaskView, `docs/ANALISI-TASKVIEW.md` F): slash command nel plugin
  `asdp` (es. `/asdp-prossimo-passo`) come complemento ai prompt MCP.

### 6. [ ] Guscio responsive

- **Perché**: la barra laterale resta larga 240 px anche sul telefono (a 375 px restano circa
  100 px di contenuto); approvare e rispondere alle D[N] sono azioni da telefono.
- **Cosa**: barra laterale a scomparsa sotto `md` e padding più piccolo in
  `src/app/(app)/layout.tsx`.
- **Fatto quando**: dashboard, documento e approvazioni si usano a 375 px.

### 7. [ ] Approvazione assistita da Claude

*Milestone 3, passo 2. Claude prepara, l'approvatore decide.*

- **Cosa**: tool MCP `check_gate` (gate e checklist da `src/lib/gates.ts` più il documento);
  nella finestra Approva l'esito di Claude accanto a ogni voce, da spuntare a mano. Dettagli e
  passi successivi (tool per `changeApproval`, evidenza in Storage) in `TODO.md`.
- **Fatto quando**: un approvatore vede l'esito di Claude voce per voce prima di decidere.
- **Vedi anche**: voce 27, dove l'esito può arrivare da un run nel cloud senza Claude Desktop.

### 8. [ ] Ricerca unica nel progetto

- **Cosa**: casella nell'intestazione del progetto che cerca titolo, codice e percorso dei
  documenti nell'indice Supabase; i file Teams in un secondo momento.
- **Fatto quando**: si trova un documento per codice o titolo senza aprire il Percorso.

### 9. [ ] Descrizione e date nell'intestazione del progetto

- **Cosa**: mostrare i dati di `project_details` (già in `get_project` dell'MCP) in testa al
  progetto. Lavoro piccolo.

### 10. [ ] Toast di conferma in tutte le schermate

- **Cosa**: oggi i toast (`sonner`) ci sono solo nella pagina del documento; le altre schermate
  mostrano un testo accanto ai pulsanti. Uniformare.

### 11. [ ] Riquadri D[N] e "Da chiarire" anche in modifica

- **Cosa**: plugin di decorazioni ProseMirror che riusa `questionsOf`, senza toccare il Markdown
  salvato. **Solo se** la prova della pagina del documento conferma che serve.

### 12. [ ] Tipi Supabase generati

- **Perché**: oggi le query non sono tipizzate; una migrazione può rompere una query senza che
  `tsc` se ne accorga.
- **Cosa**: `supabase gen types typescript --local` (servono Docker e Supabase) → tipo `Database`
  nei client di `src/lib/supabase/`, via i 13 cast `as unknown as`, controllo in CI che i tipi
  siano allineati.

### 13. [ ] Test end-to-end minimi

- **Perché**: le prove di "Da provare" in `docs/STATO.md` sono tutte a mano.
- **Cosa**: 3–4 test Playwright sui flussi principali (accesso, apri e salva un documento,
  approva) con gli utenti del seed.
- **Prove a mano ancora aperte** (spostate da `docs/STATO.md` il 2026-12-01; tra parentesi la versione):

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

### 14. [ ] pgTAP indipendenti dai dati locali

- **Cosa**: oggi in locale falliscono i file che contano righe se ci sono dati oltre il seed (dopo
  le prove su PSW, la maggior parte dei file). Conteggi
  filtrati sugli id del seed, così il risultato vale senza `db reset`.

### 19. [ ] «Tocca a me» e link all'app nell'MCP

*Analisi TaskView, D ed E. Proposta: prima della 5, che la usa.*

- **Cosa**: tool `get_my_work` sottile su `src/lib/my-work.ts` con una riga nelle istruzioni del
  server; campo `url` alla pagina del documento in `read_document`, `create_document`,
  `update_document` e `get_my_work`. Bump di versione e CHANGELOG (regola MCP).
- **Fatto quando**: Claude risponde a «cosa devo fare?» con una sola chiamata, uguale alla
  dashboard, e dà il link per aprire il documento.

### 21. [ ] Commenti sul testo del documento

*Decisa con Lorenzo il 2026-11-30, dopo la voce 20 (fatta; riusa il confronto con l'ultima revisione e il riquadro
«Modifiche richieste»). Come i commenti sugli artifact di Claude.*

- **Perché**: «Richiedi modifiche» è un solo campo di testo, chi rivede deve descrivere a parole dove intervenire.
  Serve anche da soli: si annota mentre si rilegge un documento scritto da Claude, poi Claude applica i commenti.
- **Cosa**:
  - tabella Supabase con RLS e pgTAP (dati dell'app: nessun commit su GitLab, nessun effetto su approvazione ed
    export); ogni commento ricorda il commit su cui è nato;
  - ancoraggio al blocco (paragrafo, riga di tabella, titolo) con la frase selezionata e la sezione; se il blocco è
    cambiato il commento resta nel pannello come «il testo è cambiato dopo il commento», con citazione e link alla
    versione;
  - in lettura: selezione → «Commenta», gruppo «Commenti» nel pannello di destra (aperti / risolti); niente
    commenti dentro l'editor;
  - «Richiedi modifiche» elenca i commenti aperti e il motivo diventa facoltativo; «Approva» avvisa se ne restano;
  - MCP: `read_document` restituisce i commenti aperti, tool nuovo per segnarli risolti (bump MINOR), una riga
    nelle skill del plugin `asdp`.
- **Regola**: le D[N] sono decisioni con opzioni e stanno nel documento; i commenti sono note di revisione e stanno
  fuori.
- **Fuori**: risposte annidate, menzioni, tempo reale, suggerimenti da accettare o rifiutare, evidenziazione
  dell'esatto intervallo di caratteri.
- **Da verificare**: aggancio alle notifiche, che oggi nascono dai commit (`document_events`).
- **Fatto quando**: chi rivede commenta un punto, chi corregge lo trova lì e Claude lo applica e lo segna risolto.

### 23. [ ] Link per il cliente: approvazione e domande senza account

*Dall'analisi delle integrazioni del 2026-11-30: scelta da Lorenzo come priorità insieme alle riunioni, poi rimandata.
Posizione in lista da confermare.*

- **Perché**: l'approvazione del PO del cliente su T1.4 passa per email e il PM ricopia l'evidenza a mano; lo stesso
  per le D[N] che spettano al cliente.
- **Cosa**: il PM genera un link personale (lungo, con scadenza, revocabile) per una versione precisa del documento;
  il PO apre una pagina senza account, legge quella versione e preme Approvo o Chiedo modifiche con una nota. L'app
  registra chi, quando e quale versione, e il PM approva con l'evidenza già compilata. Secondo uso dello stesso
  meccanismo: il PM gira al cliente alcune D[N], che risponde con un clic; il PM conferma e le risposte entrano nel
  documento come oggi.
- **Da decidere**: da quale dei due usi partire; quanto deve essere forte la prova d'identità (solo link personale
  mandato dal PM, oppure link più codice via email, che richiede prima un servizio SMTP); dati personali e GDPR
  (il cliente entra nell'app per la prima volta).
- **Fatto quando**: un PO approva la T1.4 dal link e nell'app resta l'evidenza senza ricopiare niente.

### 24. [ ] AI integrata nell'app

*Decisa con Lorenzo il 2026-11-30: API lato server con Vercel AI SDK, Gemini free tier per le prove su PSW,
niente ponte con il Claude Code locale.*

- **Fatto in 0.48.0** (ramo `feat/ai-proponi-dn`, da provare): «Proponi con AI» nel dialog di risposta a una D[N],
  con indicazioni facoltative; interruttore in Amministrazione → Impostazioni.
- **Poi**: risposta a parole su più D[N] insieme; «Modifica con AI» sulla selezione (flusso 6); chat di progetto
  con componenti chat standard.
- **Fatto quando**: su PSW la proposta preseleziona un'opzione sensata e la conferma salva come oggi.

### 25. [ ] Tarko da Claude: stato della commessa accanto al progetto

*Dall'analisi delle integrazioni del 2026-11-30 con Lorenzo. Primo passo di Tarko (commesse, fasi e ore DST); il
secondo è la voce 26. Solo lettura.*

- **Perché**: il PM tiene il progetto ASDP nell'app e la commessa in Tarko; per sapere se una fase sta sforando
  confronta a mano ore previste ed effettive, e il controllo effort/budget di Fase 5 è un foglio a parte.
- **Cosa**: una skill nel plugin `asdp` (`dst-claude-skills`) che usa insieme l'MCP dell'app (`get_project`) e l'MCP
  Tarko di Lorenzo (repo `tarko-mcp`, Desktop Extension `.mcpb`, credenziali di ciascuno) e risponde a «come sta la
  commessa?»: ore previste, effettive e programmate per fase, accanto allo stato dei documenti. Il legame
  progetto ↔ commessa per ora lo dà l'utente (codice tipo `COM_DST_26/0039`). Base anche per il SAL settimanale
  preparato da Claude.
- **Regole**: solo i tool di lettura di Tarko (`fasi`, `registro_ore`, `voci_agenda`, `giornate`); la skill non usa mai
  `crea_voci_agenda`, `modifica_voce_agenda`, `elimina_voci_agenda`, `pianifica_fasi`. Nessun codice nell'app e nessun
  segreto sul server.
- **Fuori**: pianificazione delle fasi dopo G2 (scrittura sulle agende dei colleghi), campo «Commessa» nel progetto.
- **Fatto quando**: un PM con il plugin e l'MCP Tarko chiede lo stato di un progetto e riceve documenti e ore per fase
  in una risposta.

### 26. [ ] Tarko nell'app con la Web API ufficiale

*Secondo passo dopo la voce 25. Bloccata finché Akeron non risponde.*

- **Perché**: la voce 25 vale solo per chi ha l'MCP Tarko in Claude; nell'app le ore servirebbero a tutti (PM,
  direzione) senza Claude.
- **Stato al 2026-11-30** (verifiche in sola lettura): l'istanza DST (`dstech-me.akeroncloud.com/BTOWEBNET`) ha una
  Web API ASP.NET (`/BTOWEBNET/api/`) e uno Swagger UI (`/BTOWEBNET/swagger`, chiave `api_key` in query), ma le
  definizioni `swagger/docs/v1` e `v2` danno 500 (manca `BtowebNet.xml` sul server di Akeron). Il sito di Tarko cita
  API, server MCP e connettori senza documentazione pubblica. L'MCP di Lorenzo non usa questa API: fa il login sul form
  e chiama le API interne delle pagine (`nubFormApi`), cosa da non portare sul server.
- **Primo passo (non codice)**: chiedere ad Akeron, tramite chi amministra Tarko in DST, la documentazione della Web
  API (Swagger sistemato), una chiave o un utente di servizio in sola lettura su commesse, fasi e ore, e se il loro
  server MCP è disponibile per l'istanza DST.
- **Poi**: campo «Commessa Tarko» nel progetto e riquadro «Ore» per fase, letto dal server con la chiave in env.
- **Fatto quando**: nel dettaglio progetto si vedono ore previste ed effettive per fase senza Claude e senza password
  personali sul server.

### 27. [ ] Run delle skill nel cloud (Managed Agents)

*Milestone 4. Analisi del 2026-11-30 con Lorenzo: `docs/ANALISI-MANAGED-AGENTS.md` (giudizio, critica, disegno,
passi). Posizione in lista da confermare. Nessun codice finora.*

- **Perché**: per applicare le risposte alle D[N] o le modifiche richieste oggi si copia un prompt e lo si incolla in
  Claude Desktop, che va prima collegato; chi fa solo passi standard potrebbe farli con un clic dall'app, con il run
  visibile a tutto il team.
- **Cosa**: funzione facoltativa accesa dall'admin. Un pulsante accanto a «Copia prompt» avvia una sessione dei Claude
  Managed Agents con le skill `asdp` e l'MCP dell'app; l'agente legge e salva come l'utente che l'ha lanciato, con un
  tetto di spesa per run.
- **Perimetro deciso**: solo azioni senza dialogo (risposte alle D[N], modifiche richieste, esito del gate in sola
  lettura, che copre il primo passo della voce 7). Affianca Claude Desktop, non lo sostituisce.
- **Primo passo**: la prova tecnica (passo 0 dell'analisi): uno script, una skill, un run su PSW nel cloud di test,
  confronto con Claude Desktop; misura costo, tempo e qualità. La funzione si costruisce solo se la prova regge.
- **Bloccata finché**: non ci sono i crediti API sull'organizzazione Anthropic Console. Con dati reali solo dopo la
  DPIA (`TODO.md`, «Analisi GDPR per l'IT»).
- **Fuori**: chat nell'app; codice delle repo nel cloud (T2.4, T4.2, T4.3 restano al TL in Claude Code); creazione
  dei documenti da zero, che è il passo 2 dell'analisi.
- **Fatto quando**: su PSW nel cloud di test una risposta a una D[N] viene applicata da un run avviato dall'app, con
  commit a nome dell'utente e costo visibile; con l'interruttore spento il pulsante non c'è.

## Rimandate di proposito

- Restyling generale, app desktop (Electron), PWA: dopo le priorità funzionali.
- Teams per altri utenti, avvisi nel canale, D[N] al cliente: dopo l'analisi GDPR per l'IT
  (`TODO.md`, "File di progetto da Teams").

## Fatte

- [x] **Riunioni da Fathom** (ex voce 22): «Importa da Fathom» nei file di supporto, trascrizioni in
  `supporto/riunioni/`, riga nel prompt di T0.1 e P1.3 (0.47.0); provata da Lorenzo e unita il 2026-11-30.
  Seguiti (webhook, filtro per cliente) in `TODO.md`.
- [x] **Pagina del documento: revisione, editor, ponte con Claude** (ex voce 20): modifiche richieste in
  vista, Cronologia leggibile e confronto con l'ultima revisione, tabelle, Ctrl+S e link, «Chiedi a Claude»,
  ripristino di una versione (0.41.0–0.46.2); provata da Lorenzo il 2026-11-30.

- [x] **Profilo progetto: Nuovo / Evolutiva** (ex voce 1): natura del progetto con passi
  facoltativi nell'evolutiva (0.29.0) e interventi I01, I02… (0.30.0–0.37.2), progettati in
  `docs/ANALISI-INTERVENTI.md`; provati da Lorenzo il 2026-11-29. La conferma col team è nella
  voce 3; BugFix come terzo profilo resta per dopo.
- [x] **Reindicizzazione più leggera** e **webhook GitLab che risponde subito** (ex voci 15 e
  17): risposta immediata con `after()` e rilettura dei soli file del push; provati il
  2026-11-29. L'esito dell'ultima indicizzazione accanto a «Reindicizza» è in `TODO.md`.
- [x] **Notifiche nell'app** (ex voce 4): campanella con contatore e `/notifiche` con Nuove/Lette e
  filtri (0.30.0, 0.35.0); provate da Lorenzo il 2026-11-29. Email e avvisi su Teams restano in
  `TODO.md`.
- [x] **Refresh token Microsoft cifrato a riposo** (ex voce 18): AES-256-GCM con
  `MICROSOFT_TOKEN_KEY` (0.33.0); provato da Lorenzo il 2026-11-29.
- [x] **Provare e unire la pila `feat/`** (ex voce 2): provata da Lorenzo e unita in `master` il
  2026-11-29 con `unificazione`; tag MINOR 0.25.0–0.37.0 e 0.37.1 pushati, branch `feat/*`
  eliminati.
- [x] **Test RLS (pgTAP) in CI** (ex voce 16): job `rls` in `.github/workflows/ci.yml`; al run #42
  ha fermato un test rotto (`security_team_columns`), poi corretto. 2026-11-29.
