# Interventi: più evolutive sullo stesso progetto

> Proposta del 2026-11-28 (Lorenzo Belli con Claude Code), decisa da Lorenzo lo stesso giorno (§9).
> Nasce dalla voce 1 di `docs/ROADMAP.md` («evolutive successive sullo stesso prodotto»). Fonti:
> `docs/ARCHITETTURA.md` e il codice dell'app (`src/lib/project-steps.ts`, `src/lib/features.ts`,
> `src/lib/document-type.ts`, `src/lib/mcp/server.ts`).
>
> **Stato (2026-11-29)**: codice fatto in **0.30.0** su `feat/interventi` (CHANGELOG), da provare.
> Differenze dal design, per tenere il codice semplice:
> - `documents.intervention` è il **codice** (I02), non un id: si ricava dal percorso anche per
>   cartelle di interventi non ancora creati, senza chiave esterna;
> - niente gruppo «Prodotto» separato in cima al Percorso: T2.2 e T2.4 restano nella Fase 2 con
>   l'etichetta «Prodotto» e la riga «da rivedere»;
> - il selettore degli interventi e i pulsanti (nuovo, modifica, chiudi, fase) stanno in una barra
>   in cima alla scheda Percorso, non nella testata: la testata elenca solo gli interventi aperti;
> - nessuna card «Interventi» in Impostazioni; nessun tool MCP per la conferma «Nessuna modifica»,
>   che si fa nell'app;
> - `projects.nature` e `projects.current_phase` restano scrivibili (non più usati dall'app).
> Non fatto, fuori da questa repo: la riga «passa `intervention`» e la sezione «AS-IS della parte
> toccata» nelle skill del plugin `asdp` (`dst-claude-skills`).

## Il problema

Oggi un progetto è un solo percorso: natura e fase stanno su `projects` (`nature`,
`current_phase`), P1.3, T1.4, T2.4 e T4.1 sono un documento per progetto (solo T4.2/T4.3 sono per
Feature) e la fase torna indietro solo con l'amministratore. Finita la prima evolutiva, la seconda
può solo rivedere gli stessi file sullo stesso progetto, oppure diventare un progetto nuovo, che
vuole una sua repo documenti e non riusa T2.4 e T1.4. Il limite vale sia per «progetto nuovo e poi
evolutive» sia per «evolutiva e poi altra evolutiva».

## 1. Modello: Progetto = prodotto, Intervento = ciclo di lavoro

- **Progetto**: il sistema del cliente, che dura nel tempo.
  - Ha la repo documenti, le repo di codice, il team, Teams e i file di supporto.
  - Ha i **documenti di prodotto**, che vivono e si rivedono a ogni intervento.
- **Intervento**: un ciclo ASDP completo dentro il progetto.
  - Esempi: «Sviluppo iniziale», «Evolutiva 1 – Pagamenti», «Evolutiva 2 – Reportistica».
  - Ognuno ha codice (`I01`, `I02`…), nome, **natura** (nuovo / evolutiva, più avanti bugfix), **fase**, stato (aperto / chiuso), date e i suoi **documenti d'intervento**.
- I due casi dell'utente diventano:
  - progetto nuovo → `I01` Nuovo, poi `I02` Evolutiva, `I03` Evolutiva…;
  - progetto nato come evolutiva → `I01` Evolutiva, `I02` Evolutiva…
- Più interventi possono essere aperti insieme: ad esempio `I02` in analisi mentre `I01` è in delivery.

Perché questo modello e non «un progetto per ogni evolutiva»:
- team, permessi RLS, repo, webhook e canale Teams restano uno solo;
- i documenti di prodotto (T2.4, l'architettura) si riusano senza letture tra un progetto e l'altro;
- nell'elenco Progetti resta una riga per cliente o prodotto.

## 2. Quali documenti sono di prodotto e quali d'intervento

Deciso da Lorenzo il 2026-11-28:

| Livello | Tipi | Comportamento |
|---|---|---|
| Prodotto | T2.2 Architettura, T2.4 Contesto tecnico | Un file per progetto. Ogni intervento lo rivede (nuova versione nel frontespizio, stesso file). |
| Intervento | T0.1a, T0.1, P1.3, T1.4, T3.1, T4.1 | Uno per intervento. In un'evolutiva T0.1a, T0.1 e T3.1 restano facoltativi (`optional_for` della 0.29.0). |
| Intervento, per meccanismo | T2.7 Progetto di dettaglio | Facoltativa in entrambe le nature: una per riga della mappa degli approfondimenti della T2.2 (di prodotto), in `design/` dell'intervento che la crea (0.39.0). |
| Intervento + Feature | T4.2, T4.3-INDEX, T4.3-part | Per Feature dentro l'intervento. Le Feature ripartono da F01 in ogni intervento. |
| Fuori flusso | SUPPORTO, ALLEGATI | Di progetto, come oggi. |

Nel catalogo serve una colonna `document_types.scope` (`prodotto` / `intervento`), seed con la tabella sopra.

**AS-IS funzionale: la fonte è il codice attuale** (deciso da Lorenzo il 2026-11-28). Niente
funzionale di prodotto consolidato da mantenere:
- l'analisi dell'evolutiva (T1.4) la fa l'AF, che ha il clone del codice (Claude Code o Cowork
  sulle repo), partendo dai Requisiti consolidati (P1.3) dell'intervento;
- il T1.4 apre con una sezione **«AS-IS della parte toccata»**, ricavata dal codice e verificata
  col TL: il PO del cliente vede il punto di partenza solo per ciò che cambia;
- T2.4 (documento di prodotto) fa da mappa tecnica per sapere dove guardare nelle repo;
- i T1.4 e le D[N] degli interventi precedenti restano consultabili per il *perché* (accordi,
  alternative scartate), non per ricostruire lo stato attuale.

Ne viene una modifica alla skill T1.4 del plugin `asdp` (`dst-claude-skills`): sezione AS-IS nel
template e lettura del codice nelle repo di `get_project`. Nell'app nessun tipo nuovo.

## 3. Dove stanno i file in GitLab

- **Prodotto**: `<docs_root>architecture/`, `<docs_root>technical-context/`, le stesse cartelle di oggi.
- **Intervento**: `<docs_root>interventi/I02/<cartella del tipo>/…`, ad esempio `asdp/interventi/I02/functional-analysis/T1.4-….md` e `asdp/interventi/I02/delivery/F01/T4.3-F01-US01.md`.
- **Compatibilità**: i documenti d'intervento che oggi stanno alla radice appartengono a `I01`. Non si sposta nessun file e i progetti esistenti continuano a funzionare.
- L'intervento si ricava dal percorso, come la Feature: una funzione `interventionOf(path)` accanto a `featureOf`, con la regola «radice = I01». Si salva nell'indice `documents` come colonna `intervention_id`, calcolata durante l'indicizzazione (`src/lib/documents/`).

## 4. Dati (una migrazione nuova)

- **Tabella `interventions`**: `id`, `project_id`, `code` (I01…), `name`, `nature`, `current_phase`, `status` (aperto / chiuso), `start_date`, `end_date`, `created_at`.
  - RLS: lettura ai membri; apertura (insert), modifica e chiusura ad admin, PM e TL del progetto (`has_project_role(project_id, '{pm,tl}')`).
  - La fase torna indietro solo con l'admin: il trigger di `projects` passa sulla nuova tabella.
- **Migrazione dei dati**: un `I01` per ogni progetto esistente, con nome «Sviluppo iniziale» o «Evolutiva», `nature` e `current_phase` copiati dal progetto.
- **Colonne vecchie**: `projects.nature` e `projects.current_phase` restano in sola lettura per un rilascio, poi si tolgono.
- **Altre colonne**: `documents.intervention_id` (nullable: null per i documenti di prodotto e di supporto) e `document_types.scope`.
- **`document_types.optional_for`** (0.29.0) continua a valere: la natura che conta è quella dell'**intervento**.
- **Test pgTAP**: RLS di `interventions` e trigger della fase.

## 5. Logica (si riusa quella che c'è)

- **`projectSteps`** (`src/lib/project-steps.ts`) prende un `interventionId`. Filtra i tipi d'intervento per quell'intervento, mostra quelli di prodotto in un gruppo «Prodotto» e legge `optional` dalla natura dell'intervento.
- **`nextStep`**: invariato, con la fase dell'intervento.
- **Documenti di prodotto** (deciso da Lorenzo il 2026-11-28): un documento di prodotto Approvato in un
  intervento precedente è, nel nuovo intervento, un **passo aperto «da rivedere»** del TL, nella sua
  fase come oggi. Si chiude in due modi:
  - **aggiornandolo**: nuova versione dentro l'intervento (ultimo commit dopo l'apertura
    dell'intervento) e approvazione come sempre;
  - con **«Nessuna modifica per questo intervento»**: un clic del TL, senza nuova versione, che
    scrive un evento `document_events` di tipo «confermato» legato all'intervento (chi e quando).

  Come gli altri passi non blocca l'avanzamento di fase; «Chiudi intervento» lo segnala se è
  rimasto aperto. Vale per T2.4; T2.2 in un'evolutiva resta facoltativo (`optional_for` della
  0.29.0, natura dell'intervento) e quindi non è un passo, ma se il TL lo rivede la revisione vale
  come per gli altri documenti. Nell'app serve il pulsante di conferma sulla pagina del documento
  di prodotto e `projectSteps` che conta l'evento «confermato» come passo chiuso.
- **`turn.ts`, dashboard «Tocca a me», notifiche**: girano su tutti gli interventi aperti. Ogni voce mostra l'intervento, ad esempio «PFS · I02 Evolutiva Pagamenti · T1.4».
- **Gate** (`src/lib/gates.ts`): invariati, sono per documento.

## 6. Interfaccia

- **Testata del progetto**: al posto di «Fase N» c'è un **selettore dell'intervento**, con default il più recente aperto. La fase e «Avanza fase» sono dell'intervento selezionato.
- **Percorso**: il gruppo **Prodotto** (T2.2, T2.4) in alto, poi le fasi dell'intervento. Gli interventi chiusi si consultano dal selettore, in sola lettura nel Percorso; i documenti si aprono come sempre.
- **«Nuovo intervento»**: un dialog per admin, PM e TL in Impostazioni o nella testata, con nome, natura e date. La fase parte da 0, o da 1 se T0.x sono facoltativi.
- **«Chiudi intervento»**: per admin, PM e TL, segna come chiuso. Avvisa se ci sono passi aperti, ma non blocca.
- **Wizard Nuovo progetto**: la scelta della natura diventa quella di `I01`. Il resto non cambia.
- **Guida nell'app** (`/guida`): una sezione «Progetto e interventi».

## 7. MCP (cambio MINOR, bump subito come dice AGENTS.md)

- **`get_project`**: restituisce `interventions` (codice, nome, natura, fase, stato e `next_step` per ciascuno aperto) e `product_documents`.
- **`list_documents`**: parametro facoltativo `intervention`.
- **`create_document`**: parametro facoltativo `intervention` (codice).
  - Se c'è e il tipo è d'intervento, il server mette il file sotto `interventi/<codice>/`. Le skill continuano a passare il percorso di oggi.
  - Senza il parametro, con un solo intervento aperto si usa quello; con più interventi aperti l'MCP risponde con un errore che elenca gli interventi aperti.
- **Istruzioni del server**: «prima di creare un documento d'intervento chiedi o deduci l'intervento da `get_project`».
- **Plugin `asdp` in `dst-claude-skills`**: nessun cambio obbligatorio. Conviene una riga nelle skill: «passa `intervention` se il progetto ne ha più di uno aperto».

## 8. Ordine di lavoro proposto (dopo la decisione del team)

1. Migrazione, `interventionOf`, indicizzazione e test (unit e pgTAP).
2. `projectSteps` e `nextStep` per intervento, gruppo Prodotto, «Tocca a me» e notifiche con l'intervento.
3. Selettore nella testata, «Nuovo intervento», «Chiudi intervento», wizard.
4. MCP, con versione e CHANGELOG.
5. Guida nell'app e riga nelle skill del plugin.

Un branch `feat/interventi` sopra la pila, un commit per passo o uno solo, come da prassi della pila.

## 9. Decisioni per il team

1. ~~Documenti di prodotto~~: **solo T2.2 e T2.4**; T3.1 è d'intervento e resta **facoltativo** in un'evolutiva (`optional_for` della 0.29.0 invariato), deciso da Lorenzo il 2026-11-28.
2. ~~AS-IS funzionale~~: **dal codice attuale**, analisi dell'AF col clone a partire da P1.3, sezione «AS-IS della parte toccata» nel T1.4 (§2), deciso da Lorenzo il 2026-11-28.
3. ~~Documento di prodotto non aggiornato~~: **passo aperto** del TL, chiuso da una nuova versione o da «Nessuna modifica per questo intervento» (§5), deciso da Lorenzo il 2026-11-28.
4. ~~Nome~~: **«Intervento»**, deciso da Lorenzo il 2026-11-28.
5. ~~Chi apre e chiude~~: **PM e TL** (oltre all'admin), deciso da Lorenzo il 2026-11-28.
