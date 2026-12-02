Quando una skill trova qualcosa che le fonti non dicono, non lo inventa: scrive una **domanda aperta**, numerata `D1`, `D2`, `D3`… Le domande stanno nel documento, subito sotto l'elemento che bloccano, e si chiudono scegliendo una risposta. Questa pagina spiega come sono fatte e come si risponde.

## Dove si trovano

Le domande nascono soprattutto in questi documenti:

- **[Requisiti Consolidati](/guida/p1-3)**: i dubbi su bisogni, attori, requisiti, regole e requisiti non funzionali.
- **[Architettura](/guida/t2-2)**: le scelte che le fonti non chiudono, per esempio un vincolo non indicato o una decisione da confermare.
- **[Contesto Tecnico](/guida/t2-4)**: le incoerenze del codice che il TL non ha ancora risolto.
- **[Analisi Tecnica](/guida/t4-2)**: le lacune tecniche di una Feature, per esempio un percorso di file o un dato che manca.
- **[Analisi Funzionale](/guida/t1-4)**: non ne ha. Nei punti aperti elenca, senza caselle, le domande del consolidato ancora senza risposta: si rispondono nei Requisiti Consolidati.

La riga di riepilogo in testa al documento dice quante domande restano: **Domande aperte** nei Requisiti Consolidati, **Punti aperti** negli altri documenti.

In tutti questi documenti le domande hanno lo stesso formato e si rispondono nello stesso modo.

## Come sono fatte

Ogni domanda segue l'elemento incerto, segnato **Da chiarire**. Ha un titolo, il motivo per cui conta, la domanda e alcune opzioni con una casella. Per esempio:

```text
> ❓ Da chiarire — chi può annullare una richiesta già approvata

#### D3 · Annullamento delle richieste approvate

> Perché conta: cambia i permessi del Responsabile e il flusso di approvazione.

Chi può annullare una richiesta già approvata?

- [ ] Solo il Responsabile
- [ ] Il Responsabile e il dipendente che l'ha inviata
- [ ] Da decidere più avanti
- [ ] Altro: ___________
```

## Come si risponde oggi

1. Leggi la domanda nel documento, nell'app, e premi **Rispondi** accanto al suo titolo (lo vede chi può modificare il documento).
2. Scegli **una sola** opzione e premi **Salva la risposta**. Se nessuna opzione va bene, scegli **Altro** e scrivi la risposta. La domanda diventa **Risposta da applicare**; per cambiare idea c'è **Cambia risposta**.
3. L'app spunta la casella e salva il documento: è un commit a tuo nome, visibile in **Cronologia**.

   In alternativa puoi chiedere a Claude collegato di spuntare la casella, per esempio:

   > Nei Requisiti Consolidati del progetto ABC spunta la seconda opzione della D3.
4. Quando hai risposto alle domande che ti servono, rilancia la skill in [aggiornamento](/guida/aggiornare-documento), per esempio:

   > Nel progetto ABC ho risposto ad alcune domande D[N] dei Requisiti Consolidati. Aggiorna il documento con le risposte, senza toccare le domande ancora aperte.

La skill porta ogni risposta dentro l'elemento a cui si riferisce e lascia una traccia, per esempio `→ risolto da D3`. Le domande senza risposta restano come sono.

Nella pagina del documento i punti con la traccia sono evidenziati in verde con l'etichetta **Risolta · D3** (o **Aggiornato su indicazione utente**), così si vede subito cosa è cambiato rispetto al documento di partenza. Passando sull'etichetta si apre una scheda con la domanda, la risposta e la versione in cui è stata applicata; un clic la tiene aperta. Il pannello **Risolte**, sotto le domande, li elenca: passando su una riga compare la stessa scheda, un clic porta al punto. Nel PDF e nel Word pubblicati resta la traccia come testo.

> **Nota:** la casella si spunta anche in **Modifica testo**: fai clic sulla casella dell'opzione e poi **Salva**. Chi lavora sui file in Claude Code o in un editor di testo cambia `- [ ]` in `- [x]`. L'Analisi Funzionale non ha caselle: i suoi punti aperti si rispondono nei Requisiti Consolidati.

Puoi anche rispondere in chat, senza spuntare nulla: "REQ-04 vale solo per gli Operatori". La skill applica l'indicazione e lascia la traccia `→ aggiornato su indicazione utente`. Se l'indicazione è ambigua, prima ti chiede.

## Le regole

- **Una casella per domanda.** Se ne spunti più di una, la skill si ferma e ti chiede di correggere il documento.
- **Nessuna casella**: la domanda resta aperta. **Da decidere più avanti**: la domanda resta nel documento come **Rimandata**, da riprendere quando si sa la risposta (nei documenti vecchi l'opzione si chiama «Da decidere in fase di analisi»).
- **Altro:** risolve la domanda solo se è l'unica casella spuntata e contiene un testo vero.
- **I numeri non cambiano mai.** Una domanda chiusa o ritirata tiene il suo numero, e il numero non si riusa. Lo stesso vale per gli ID dei requisiti (`REQ-04`): i documenti successivi li citano.

## Dove si risolvono

Una domanda si risponde solo nel documento in cui è nata.

| La vedi in | Si risponde in | Poi |
|---|---|---|
| Requisiti Consolidati | Requisiti Consolidati | Rilancia la p1-3 in aggiornamento |
| Analisi Funzionale (elenco dei punti aperti) | Requisiti Consolidati | La p1-3 chiede se aggiornare subito la T1.4 |
| Architettura | Architettura | Rilancia la t2-2 in revisione, prima dell'approvazione |
| Contesto Tecnico | Contesto Tecnico | Rilancia la t2-4 in revisione, prima della validazione |
| Analisi Tecnica | Analisi Tecnica | Rilancia la t4-2, prima del gate G2 |

I requisiti vivono solo nel consolidato, quindi anche le loro domande. Quando la p1-3 ha applicato le risposte e l'Analisi Funzionale esiste già, Claude chiede se aggiornarla subito: i punti aperti e le parti che dipendevano da quelle domande si allineano nella stessa sessione.

Nell'Analisi Tecnica chiudi tutte le domande prima del [gate G2](/guida/gate). Il Piano di lavoro non parte con domande aperte, e una domanda che passa il gate diventa un task rifiutato più avanti, molto più caro da correggere.

> **Nell'app:** nella scheda **Percorso** del progetto ogni documento dice quante domande ha; **Vedi le domande** le elenca con un pallino per lo stato, lo stesso della pagina del documento; un clic su una domanda apre il documento su quella domanda. Per un documento con risposte da applicare, **Applica le risposte** copia la richiesta pronta per rilanciare la skill. Nella pagina dell'Analisi Funzionale, sopra il testo, una riga dice quante domande dei Requisiti Consolidati sono ancora senza risposta, aperte o rimandate, con il link per rispondere lì. Il conteggio si aggiorna quando il documento viene salvato.
