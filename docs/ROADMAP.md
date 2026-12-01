# Roadmap — priorità

> Cose **decise**, in ordine: si lavora sulla prima in alto. L'ordine lo decide Lorenzo. I numeri sono ID fissi
> (li citano STATO e i commit), non l'ordine.
>
> Regole: al massimo circa 10 voci attive; una voce fatta e provata **si cancella** (la storia è nel CHANGELOG);
> una voce che non può partire va in «In attesa» con il blocco in una riga. Idee e problemi non decisi stanno in
> `TODO.md`; dove siamo in `docs/STATO.md`.

## Da fare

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

### 6. [ ] Guscio responsive

- **Perché**: la barra laterale resta larga 240 px anche sul telefono (a 375 px restano circa
  100 px di contenuto); approvare e rispondere alle D[N] sono azioni da telefono.
- **Cosa**: barra laterale a scomparsa sotto `md` e padding più piccolo in
  `src/app/(app)/layout.tsx`.
- **Fatto quando**: dashboard, documento e approvazioni si usano a 375 px.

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

### 12. [ ] Tipi Supabase generati

- **Perché**: oggi le query non sono tipizzate; una migrazione può rompere una query senza che
  `tsc` se ne accorga.
- **Cosa**: `supabase gen types typescript --local` (servono Docker e Supabase) → tipo `Database`
  nei client di `src/lib/supabase/`, via i 13 cast `as unknown as`, controllo in CI che i tipi
  siano allineati.

### 14. [ ] pgTAP indipendenti dai dati locali

- **Cosa**: oggi in locale falliscono i file che contano righe se ci sono dati oltre il seed (dopo
  le prove su PSW, la maggior parte dei file). Conteggi
  filtrati sugli id del seed, così il risultato vale senza `db reset`.

### 7. [ ] Approvazione assistita da Claude

*Milestone 3, passo 2. Claude prepara, l'approvatore decide.*

- **Cosa**: tool MCP `check_gate` (gate e checklist da `src/lib/gates.ts` più il documento);
  nella finestra Approva l'esito di Claude accanto a ogni voce, da spuntare a mano. Claude non
  approva mai.
- **Poi**: tool MCP per i passi del flusso (`changeApproval`; `approve` solo per chi ha "approve" e dopo conferma
  esplicita in chat); evidenza dell'approvazione del cliente caricata in Storage invece del testo libero.
- **Fatto quando**: un approvatore vede l'esito di Claude voce per voce prima di decidere.
- **Vedi anche**: voce 27, dove l'esito può arrivare da un run nel cloud senza Claude Desktop.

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

### 9. [ ] Descrizione e date nell'intestazione del progetto

- **Cosa**: mostrare i dati di `project_details` (già in `get_project` dell'MCP) in testa al
  progetto. Lavoro piccolo.

## In attesa

Il dettaglio di ognuna è nella storia di questo file (`git log -p docs/ROADMAP.md`) e nei `docs/ANALISI-*`.

- **23.** Link per il cliente — **in attesa di**: scelte aperte (quale uso, prova d'identità) e analisi GDPR.
- **24.** AI integrata — **in attesa di**: DPIA per usarla su dati reali; «Proponi con AI» c'è dalla 0.48.0.
- **25.** Tarko da Claude — **in attesa di**: le voci attive che servono all'adozione.
- **26.** Tarko nell'app — **in attesa di**: risposta di Akeron (documentazione e chiave della Web API).
- **27.** Skill nel cloud (Managed Agents) — **in attesa di**: crediti API Anthropic, poi DPIA per i dati reali.

## Rimandate di proposito

- Restyling generale, app desktop (Electron), PWA: dopo le priorità funzionali.
- Teams per altri utenti, avvisi nel canale, D[N] al cliente: dopo l'analisi GDPR per l'IT (`TODO.md`).
