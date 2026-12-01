I documenti di un intervento formano una catena: ognuno cita quelli a monte per ID e per versione. Cambiano in momenti diversi, e dopo ogni modifica nessuno rilegge tutta la catena. Il **controllo di coerenza** lo fa Claude, con la skill `asdp:coherence-review`: rilegge i documenti e ti dice dove due documenti non dicono più la stessa cosa.

Lavora in **sola lettura**: non modifica nessun documento e non cambia nessuno stato. Il risultato è un rapporto in chat.

## Quando serve

- Hai cambiato un documento a monte (per esempio i Requisiti Consolidati) e vuoi sapere cosa aggiornare a valle.
- Stai per mandare un documento in approvazione, o per approvarlo, e vuoi sapere se regge ancora con quelli che cita.
- Riprendi un intervento dopo un po' e vuoi sapere se i documenti sono allineati.

## Come lanciarlo

- **Tutto l'intervento**: nel Percorso, accanto a **Fasi e documenti**, **Controlla la coerenza** copia la richiesta pronta. Compare quando l'intervento ha almeno due documenti.
- **Un documento solo**: nella pagina del documento, **Chiedi a Claude** → **Controlla la coerenza**. Claude confronta quel documento con quelli a monte che cita.

Incolla la richiesta in Claude con il plugin `asdp`. Puoi anche scriverla tu:

> Controlla la coerenza dei documenti del progetto ABC, intervento I02.

> Nel progetto ABC il backlog è ancora allineato all'Analisi Funzionale?

## Cosa segnala

Solo discordanze tra due documenti. Ogni rilievo riporta le due citazioni a confronto: se Claude non può mostrare i due testi, il rilievo non c'è.

| Categoria | Esempio |
|---|---|
| ID rotto | Il backlog cita `F02-UC05`, che nell'Analisi Funzionale non esiste più |
| Valore discordante | `NFR-02` ha target 2 s nei Requisiti Consolidati e 5 s nell'Architettura |
| Decisione non propagata | D3 è risolta nei Requisiti Consolidati, ma l'Analisi Funzionale la elenca ancora tra i punti aperti |
| Contraddizione di contenuto | Analisi Funzionale: approvazione a due livelli; Architettura: flusso a un solo passo |
| Copertura mancante | Un requisito non è servito da nessun caso d'uso; un rischio dell'Architettura non è ripreso nel Risk Register |
| Stato di processo | Il backlog è Approvato, ma l'Analisi Funzionale è cambiata dopo in un punto che lo tocca |

## Cosa non segnala

- **Problemi dentro un solo documento**: contraddizioni interne, sezioni mancanti, voci della checklist del gate. Sono compito della skill che scrive quel documento.
- **Stile e qualità**: testo poco chiaro, suggerimenti di miglioramento.
- **Una Fonte rimasta a una versione vecchia**, se il cambio a monte non tocca il documento: finisce in una riga in fondo al rapporto, **Fonte da aggiornare**.
- **Ciò che manca in un documento In corso**: su una bozza segnala solo gli errori già scritti.

## Leggere il rapporto

Le discordanze sono numerate (R1, R2…), al massimo 15, a partire dal documento più a monte: correggere a monte spesso risolve anche quello che segue. Per ognuna trovi:

- le **due citazioni**, con documento, versione e sezione;
- l'**azione**: quale documento aggiornare e con quale skill. Quando i due documenti sono in disaccordo e nulla dice quale vale, Claude non sceglie: lo decidi tu.

In fondo ci sono i prompt pronti per i rilanci. Se non trova nulla scrive **Nessuna discordanza trovata**, con l'elenco delle coppie di documenti controllate.

> **Nota:** il controllo non corregge. Per correggere, rilancia la skill del documento indicato in [aggiornamento](/guida/aggiornare-documento). Un valore si cambia solo nel documento che lo definisce: un requisito nei Requisiti Consolidati, la priorità MoSCoW nell'Analisi Funzionale, la valutazione di un rischio nel Risk Register.

> **Attenzione:** è un aiuto alla rilettura, non un gate. Un rapporto senza discordanze non sostituisce la revisione di chi approva.
