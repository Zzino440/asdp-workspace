# Roadmap — priorità

> Cose **decise**, in ordine: si lavora sulla prima in alto. L'ordine lo decide Lorenzo. I numeri sono ID fissi
> (li citano STATO e i commit), non l'ordine.
>
> Regole: al massimo circa 10 voci attive; una voce fatta e provata **si cancella** (la storia è nel CHANGELOG);
> una voce che non può partire va in «In attesa» con il blocco in una riga. Idee e problemi non decisi stanno in
> `TODO.md`; dove siamo in `docs/STATO.md`.

## Da fare

### 30. [ ] iceScrum: invio del backlog, poi lettura e task

*Decisa con Lorenzo il 2026-12-04. Disegno: `docs/INTEGRAZIONE-ICESCRUM.md`.*

- **Perché**: dopo il gate G1 il framework vuole le User Story in iceScrum con gli ID riportati nel CSV; lo
  strumento previsto (`asdp-backlog`) non esiste.
- **Cosa**: «Invia a iceScrum» dal CSV del backlog approvato (anteprima e invio, il `plan` e l'`apply` del
  framework), con il token personale di chi invia; interruttore dell'integrazione in Amministrazione → Impostazioni.
- **Stato**: invio in `master` (0.68.0). Sul ramo `feat/icescrum-integration-project` (0.69.0, non unito): Feature
  dal backlog approvato e lettura da iceScrum (sprint in corso, storie per Feature, date dello Sviluppo,
  `get_project`). Prove rimaste in `docs/STATO.md`, «Da provare».
- **Poi** (nel documento, «Passi successivi»): `check` contro il CSV congelato e sprint in corso in Dashboard
  (passo A); B. task in iceScrum via MCP dopo il gate G3.
- **Fatto quando**: su PSW I01 il PM invia e in `ASDPTEST` trova 7 Feature e 18 storie negli sprint 1–5, il CSV ha
  gli ID e un secondo invio non crea niente.

### 31. [ ] Backlog nell'app: vista e pianificazione

*Decisa con Lorenzo il 2026-12-04, dopo la 30. Ramo `feat/` suo.*

- **Perché**: lo Schema v1.0 del CSV vuole `stima`, `unita_stima` e `sprint` compilati dal team e dal PM, mai
  dall'IA, e il gate G1 li chiede; oggi nell'app il CSV è solo lettura e l'unica via è chiedere a Claude o
  lavorare il CSV in Excel.
- **Cosa**:
  - vista del CSV: storie raggruppate per Feature, «come… voglio… per…» ricomposto, filtri (Feature, sprint,
    senza stima, senza sprint); riepilogo per sprint (storie, stima totale, avvisi: SP e gg mescolati, più
    storie a rischio di disegno nello stesso sprint, dipendenza pianificata dopo chi ne dipende); «Pronto per
    G1» con quello che manca per il gate;
  - modifica nell'app delle sole colonne umane (`stima`, `unita_stima`, `sprint`, `stato_dor`): pannello per
    storia e «Assegna allo sprint N» sulle righe selezionate; shadcn stock, niente griglia stile Excel;
  - salvataggio: un commit per salvataggio via `src/lib/documents/` → patch per `us_id` che lascia intatti i
    byte non toccati (come `writeBackIds`) → `saveDocument`; se il file è cambiato si riapplica sull'ultima
    versione e si dà conflitto solo sulla stessa cella;
  - regola nel service layer (`planSave` per il CSV T4.1, vale anche per MCP): una riga con `icescrum_id` non si
    modifica più, il ritorno degli ID resta esente; intestazione Schema v1.0 obbligatoria. Bump e CHANGELOG.
- **Fuori**: colonne derivate dall'IA (`titolo`, `as_a…`, `uc_ref`, `moscow`, `complessita`, `dipende_da`), che
  restano alla skill; `note` (va in iceScrum); xlsx dedicato; storie in tabelle Supabase. Le note sulle storie
  per Claude sono la voce 21, con ancora `us_id`.
- **Da decidere poi**: se l'approvazione G1 registra il commit del CSV approvato.
- **Guida**: `t4-1.md` («Inviare il backlog» punto 2, «Errori tipici»), `fase-4.md`, `gate.md`.
- **Fatto quando**: su PSW I01 il PM mette stima e sprint dall'app, il commit è su GitLab, l'anteprima di
  iceScrum non segnala più storie senza stima, e `update_document` su una riga già inviata viene rifiutato.

### 5. [ ] Ponte passo → Claude

*Milestone 2f.*

- **Perché**: PM e AF lavorano in Claude Desktop con il plugin; oggi collegarlo lo sa fare solo
  Lorenzo.
- **Cosa**: pagina «Collega Claude» con le istruzioni passo passo; un prompt MCP per ogni passo
  del Percorso (parte da `next_step` di `get_project` e da `src/lib/prompts.ts`).
- **Fatto quando**: un collega collega Claude da solo e avvia un passo dal prompt.
- **Da valutare** (analisi TaskView, `docs/ANALISI-TASKVIEW.md` F): slash command nel plugin
  `asdp` (es. `/asdp-prossimo-passo`) come complemento ai prompt MCP.

### 19. [ ] «Tocca a me» e link all'app nell'MCP

*Analisi TaskView, D ed E. Proposta: prima della 5, che la usa.*

- **Cosa**: tool `get_my_work` sottile su `src/lib/my-work.ts` con una riga nelle istruzioni del
  server; campo `url` alla pagina del documento in `read_document`, `create_document`,
  `update_document` e `get_my_work`. Bump di versione e CHANGELOG (regola MCP).
- **Fatto quando**: Claude risponde a «cosa devo fare?» con una sola chiamata, uguale alla
  dashboard, e dà il link per aprire il documento.
- **Stato**: in `master` dalla 0.60.0; provata solo sul server MCP locale come PM del seed. Si cancella dopo la
  prova da Claude.

### 3. [ ] RACI e divergenze Guida ↔ plugin, col team

- **Perché**: bloccano la migrazione dei permessi e rendono la Guida nell'app ambigua.
- **Cosa**: una riunione per decidere, più la conferma dei passi facoltativi dell'Evolutiva e del modello a
  interventi:
  - RACI del seed diverso dalla Guida ASDP (`delivery-tech/DST-ASDP-Guida-Framework.md` §4.3): T3.1 per la Guida
    la produce il PM, nel seed ha "edit" il TL; T4.1 per la Guida la produce BA/AF, nel seed AF e TL; T1.4 per la
    Guida la approva il PO cliente dopo la revisione del TL, nel seed il PM;
  - divergenze Guida ↔ plugin `asdp` (le pagine della Guida seguono il plugin e lo dicono in nota): NFR (TL nel
    workshop di Fase 2 per la Guida, AF nel P1.3 per il plugin); MoSCoW (PM nel backlog / T1.4); contratto di
    esecuzione (ogni T4.3-part / una volta nell'INDEX); P1.3 assente nella Guida, T1.6 e T2.3 assorbite dalle
    skill; G1–G6 usati sia per i gate di Fase 4 sia per gli artefatti di governance; il kickoff controlla 5 output
    obbligatori su 9.
- **Fatto quando**: decisioni scritte in `docs/STATO.md` ("Decisioni prese") e migrazione o
  Guida corretta.

### 13. [ ] Test end-to-end minimi

- **Perché**: le prove delle funzioni nuove sono tutte a mano.
- **Cosa**: 3–4 test Playwright sui flussi principali (accesso, apri e salva un documento,
  approva) con gli utenti del seed.

### 12. [ ] Tipi Supabase generati

- **Perché**: oggi le query non sono tipizzate; una migrazione può rompere una query senza che
  `tsc` se ne accorga.
- **Cosa**: `supabase gen types typescript --local` (servono Docker e Supabase) → tipo `Database`
  nei client di `src/lib/supabase/`, via i 13 cast `as unknown as`, controllo in CI che i tipi
  siano allineati.

### 7. [ ] Approvazione assistita da Claude

*Milestone 3, passo 2. Claude prepara, l'approvatore decide.*

- **Cosa**: tool MCP `check_gate` (gate e checklist da `src/lib/gates.ts` più il documento);
  nella finestra Approva l'esito di Claude accanto a ogni voce, da spuntare a mano. Claude non
  approva mai. Accanto a «Nessuna domanda aperta bloccante» (T1.4) il numero di D[N] ancora aperte nei Requisiti
  Consolidati dello stesso intervento, calcolato dall'app senza Claude. Lo stesso numero nella conferma di «Segna
  come completo» della T1.4, che oggi guarda solo le D[N] del documento stesso, sempre zero
  (`document-workspace.tsx:708`).
- **Poi**: tool MCP per i passi del flusso (`changeApproval`; `approve` solo per chi ha "approve" e dopo conferma
  esplicita in chat); evidenza dell'approvazione del cliente caricata in Storage invece del testo libero.
- **Fatto quando**: un approvatore vede l'esito di Claude voce per voce prima di decidere.
- **Vedi anche**: voce 27, dove l'esito può arrivare da un run nel cloud senza Claude Desktop; voce 28: la coerenza
  con i documenti a monte la guarda già `asdp:coherence-review`, da riusare ristretta al documento.

### 28. [ ] Controllo di coerenza tra i documenti

- **Perché**: ogni skill controlla solo il proprio documento e i gate ne guardano uno alla volta; un cambio a monte
  lascia indietro i documenti a valle senza che si veda.
- **Cosa**: skill `asdp:coherence-review` (sola lettura, rapporto in chat, solo discordanze tra due documenti con
  le due citazioni a confronto) e «Controlla la coerenza» nel Percorso e in «Chiedi a Claude».
- **Stato**: in `master` dalla 0.64.0, plugin `asdp` 0.24.0 su `main`. Provata in modalità file su un clone di PSW
  I01 (due esecuzioni): trova le discordanze messe apposta, ignora le esche, trova tre discordanze vere.
- **Resta**: prova da Claude Desktop con il connettore; decidere due regole: lo stato di processo si segnala da solo
  solo se sulla coppia non c'è già un rilievo di contenuto? uno scarto dichiarato senza motivo è un rilievo?
  Chiarire l'azione quando il proprietario del valore e la copia divergono.
- **Da decidere poi**: se salvare il rapporto nel progetto; se portare nell'app, senza AI, il confronto delle
  versioni nella riga Fonte (`TODO.md`); costo (legge tutti i documenti per intero, circa 3 minuti su 7 documenti).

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

### 8. [ ] Ricerca unica nel progetto

- **Cosa**: casella nell'intestazione del progetto che cerca titolo, codice e percorso dei
  documenti nell'indice Supabase; i file Teams in un secondo momento.
- **Fatto quando**: si trova un documento per codice o titolo senza aprire il Percorso.
- **Oggi**: nel Percorso la casella «Cerca un documento» filtra già per nome, codice e titolo; Ctrl K cerca
  pagine, progetti e Guida, non i documenti. Manca la ricerca dalle altre schede: da decidere se serve ancora.

## In attesa

Il dettaglio di ognuna è nella storia di questo file (`git log -p docs/ROADMAP.md`) e nei `docs/ANALISI-*`.

- **23.** Link per il cliente — **in attesa di**: scelte aperte (quale uso, prova d'identità) e analisi GDPR.
- **24.** AI integrata — **in attesa di**: DPIA per usarla su dati reali; «Proponi con AI» c'è dalla 0.48.0.
- **25.** Tarko da Claude — **in attesa di**: le voci attive che servono all'adozione.
- **26.** Tarko nell'app — **in attesa di**: risposta di Akeron (documentazione e chiave della Web API).
- **27.** Skill nel cloud (Managed Agents) — **in attesa di**: crediti API Anthropic, poi DPIA per i dati reali.

## Rimandate di proposito

- Restyling generale, app desktop (Electron), PWA: dopo le priorità funzionali.
- Teams per altri utenti, avvisi nel canale o per email (documento in approvazione, modifiche richieste), D[N] al
  cliente: dopo l'analisi GDPR per l'IT (`TODO.md`).
