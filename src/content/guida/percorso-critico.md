Il **Percorso critico** è una scheda del progetto. Per ogni intervento risponde a due domande: quando saranno pronti i documenti, e quali passi decidono quella data. Un giorno in più su un passo critico sposta la fine; gli altri passi hanno un margine.

Il piano copre i documenti dell'intervento, dal kickoff ai piani di lavoro delle Feature. Lo sviluppo del codice non è un passo del piano.

## Leggere il piano

In alto c'è una scheda per ogni intervento aperto, con quattro dati: **Fine prevista**, **Documenti pronti entro**, **Scostamento** e **Passi critici**. Un clic su una scheda apre il piano di quell'intervento.

Sotto, la **catena critica** elenca in ordine i passi senza margine ancora da chiudere. Poi il piano a barre: una riga per passo, con una fascia **Passi comuni** e una fascia per ogni Feature che ha almeno un documento.

| Nel piano | Significato |
|---|---|
| Barra verde | Passo fatto: le date sono quelle reali |
| Barra viola, «Critico» | Passo senza margine: un ritardo sposta la fine prevista |
| Barra grigia | Passo con margine: il riquadro tratteggiato dice di quanto può slittare |
| Barra tratteggiata, «Di I01» | Documento di prodotto che chiude un altro intervento: qui è solo un'attesa |
| Linea puntinata | Il passo è fermo ad aspettare quel documento |
| Linea bianca | Oggi |
| Linea rossa tratteggiata | La data «Documenti pronti entro» |

Un clic su una riga apre a destra il dettaglio del passo: stato, durata, inizio e fine, fine al più tardi, margine, cosa serve prima e cosa sblocca.

## Da dove vengono le date

Le date non si inseriscono: l'app le calcola ogni volta che apri la scheda.

- **Passi fatti**: l'inizio è il primo salvataggio del documento, la fine è quando è stato segnato **Completo**. Se un documento torna In corso (revoca o modifiche richieste), il passo si riapre e vale la chiusura successiva.
- **Passi in corso**: l'inizio è reale; la fine è inizio più durata, mai prima di oggi.
- **Passi da fare**: partono quando sono pronti i passi che servono prima, mai prima di oggi.

Quindi quando un documento viene chiuso, in anticipo o in ritardo, il piano si sposta da solo: non c'è niente da aggiornare a mano.

I giorni sono lavorativi: dal lunedì al venerdì, senza le festività nazionali. Un documento chiuso con un push diretto su GitLab prende come fine il suo ultimo salvataggio; un documento mai passato dall'app risulta fatto con **date non note** e non conta nel ritardo.

## L'ordine dei passi

L'ordine viene dai prerequisiti del framework: per esempio l'Analisi Tecnica di una Feature aspetta Backlog e Architettura. Un passo senza prerequisiti parte dopo quello che lo precede nell'elenco dei documenti (il Verbale dopo il Kickoff Pack, i Requisiti dopo il Verbale). Questa seconda regola vale solo per il piano: nel Percorso quei passi restano liberi.

Un documento facoltativo che non c'è, o segnato **Non serve in questo intervento**, resta fuori dal piano e non blocca nessuno.

Le Feature procedono in parallelo: il piano non sa se le segue la stessa persona.

## Dare le durate

Amministratore, PM e TL danno a ogni passo ancora da chiudere una durata in giorni lavorativi, in due modi:

- trascinando il bordo destro della barra;
- con **−** e **+** nel dettaglio del passo.

Finché non premi **Salva piano** stai solo provando: il piano salvato non cambia, e **Ripristina** annulla le prove. Serve a vedere cosa succede accorciando o allungando un passo.

Un passo che nessuno ha stimato ha una **durata predefinita**, diversa per tipo di documento; la scheda dice quanti ne restano.

La data **Documenti pronti entro** si imposta da **Modifica** nel menu **⋯ Intervento** del Percorso. Senza quella data lo scostamento non si calcola. La **Fine prevista** dell'intervento resta la consegna e non entra nel calcolo.

## Più interventi insieme

Ogni intervento ha il suo piano. L'unico legame sono i documenti di prodotto (Architettura, Contesto tecnico), che sono uno per progetto: finché non sono pronti stanno nel piano dell'intervento aperto col codice più basso, e gli altri interventi li aspettano. Se quella data si sposta, si sposta anche negli altri piani.

## Nel resto dell'app

Nel Percorso i passi sulla catena critica hanno l'etichetta **Critico**. Claude, dal connettore, vede fine prevista, scostamento e passi critici dell'intervento.
