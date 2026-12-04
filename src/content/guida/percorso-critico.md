Il **Percorso critico** è una scheda del progetto. Per ogni intervento risponde a due domande: quando finisce, e quali passi decidono quella data. Un giorno in più su un passo critico sposta la fine; gli altri passi hanno un margine.

Il piano copre i documenti dell'intervento, dal kickoff ai piani di lavoro delle Feature, e in fondo a ogni Feature lo **Sviluppo**.

## Leggere il piano

In alto c'è una striscia con un'etichetta per ogni intervento aperto: codice, nome, natura e scostamento. Un clic su un'etichetta apre il piano di quell'intervento. Sotto, i quattro dati dell'intervento aperto: **Fine calcolata** (quella del piano), **Fine prevista** (quella scritta sull'intervento), **Scostamento** tra le due e **Passi critici**, poi quando saranno pronti i documenti.

Sotto, la **catena critica** elenca in ordine i passi senza margine ancora da chiudere. Poi il piano a barre: una riga per passo, con una fascia **Passi comuni** e una fascia per ogni Feature: dopo l'approvazione del backlog (gate G1) tutte quelle del CSV del backlog, prima solo quelle che hanno già un documento.

| Nel piano | Significato |
|---|---|
| Barra verde | Passo fatto: le date sono quelle reali |
| Barra viola, «Critico» | Passo senza margine: un ritardo sposta la fine prevista |
| Barra grigia | Passo con margine: il riquadro tratteggiato dice di quanto può slittare |
| Barra tratteggiata, «Di I01» | Documento di prodotto che chiude un altro intervento: qui è solo un'attesa |
| Linea puntinata | Il passo è fermo ad aspettare quel documento |
| Linea bianca | Oggi |
| Linea rossa tratteggiata | La fine prevista dell'intervento |
| Linea puntinata verticale | La data «Documenti pronti entro» |
| Linea verticale con la data | L'inizio di una settimana: il calendario conta solo i giorni lavorativi, quindi prima della linea ci sono sabato e domenica e una barra che la attraversa li salta (un passo di 3 giorni che parte giovedì finisce lunedì). Allontanando lo zoom resta una linea ogni 2, 4… settimane |
| Linea verticale tratteggiata | Un festivo infrasettimanale, saltato come il weekend. Si vede quando c'è una linea per ogni settimana |

### Muoversi nel piano

Interventi, catena critica, comandi e date restano in vista mentre scorri la pagina. Per muoverti nel tempo trascina il calendario con il mouse (il cursore diventa una manina), oppure scorri in orizzontale con il trackpad, con Maiusc + rotella o con la barra di scorrimento in fondo, che resta in vista insieme alla legenda. Le colonne Passo, Durata e Margine restano ferme.

Per lo zoom usa **−** e **+** sopra le date, oppure Ctrl (⌘ su Mac) + rotella sul calendario. **Tutto il piano** mostra l'intervento intero, **Oggi** porta in vista la linea di oggi. All'apertura vedi tutto il piano se le date restano leggibili; su un intervento lungo il piano si apre a settimane, con oggi in vista.

Un clic su una riga apre sotto di lei il dettaglio del passo: stato, durata, inizio e fine, fine al più tardi, margine, cosa serve prima e cosa sblocca. Un secondo clic sulla stessa riga lo chiude.

## Da dove vengono le date

Le date non si inseriscono: l'app le calcola ogni volta che apri la scheda.

- **Documenti fatti**: l'inizio è il primo salvataggio del documento, la fine è quando è stato segnato **Completo**. Se un documento torna In corso (revoca o modifiche richieste), il passo si riapre e vale la chiusura successiva.
- **Passi in corso**: l'inizio è reale; la fine è inizio più durata, mai prima di oggi.
- **Passi da fare**: partono quando sono pronti i passi che servono prima, mai prima di oggi.

Quindi quando un documento viene chiuso, in anticipo o in ritardo, il piano si sposta da solo: non c'è niente da aggiornare a mano.

I giorni sono lavorativi: dal lunedì al venerdì, senza le festività nazionali. Un documento chiuso con un push diretto su GitLab prende come fine il suo ultimo salvataggio; un documento mai passato dall'app risulta fatto con **date non note** e non conta nel ritardo.

## Lo sviluppo

Dopo i documenti di una Feature viene il passo **Sviluppo**. Non è un documento, quindi l'app non sa da sola quando parte e quando finisce: nel dettaglio del passo amministratore, PM o TL scrivono **Iniziato il** e **Finito il** e premono **Registra le date**. Finché non è iniziato si comporta come gli altri passi da fare, con la sua durata (dieci giorni se nessuno l'ha stimata).

Se il progetto ha un **Progetto iceScrum** e hai collegato il tuo token, lo Sviluppo di una Feature che in iceScrum ha storie si legge da lì e nell'app non si modifica: niente **Registra le date** né durata da cambiare. Inizia quando la prima storia va in corso e finisce quando tutte le storie sono fatte. Finché non è iniziato, parte dal più tardo tra la fine dei documenti della Feature e l'inizio del suo primo sprint, e dura dal primo all'ultimo sprint delle sue storie: se i documenti tardano, la fine si sposta anche se in iceScrum nessuno ha ripianificato. Una Feature senza storie in iceScrum, o con storie non ancora messe in uno sprint, resta con le date o la durata a mano. Se non hai collegato il token, o iceScrum non risponde, un avviso in cima lo dice e valgono le date a mano.

Finché il backlog non è approvato e nessuna Feature ha un documento, c'è un solo passo Sviluppo per la «Prima Feature»: la fine calcolata è un minimo. Con il backlog approvato il piano ha i documenti e lo Sviluppo di ogni Feature del CSV, e la fine calcolata vale per tutto l'intervento.

## L'ordine dei passi

L'ordine viene dai prerequisiti del framework: per esempio l'Analisi Tecnica di una Feature aspetta Backlog e Architettura. Un passo senza prerequisiti parte dopo quello che lo precede nell'elenco dei documenti (il Verbale dopo il Kickoff Pack, i Requisiti dopo il Verbale). Questa seconda regola vale solo per il piano: nel Percorso quei passi restano liberi.

Un documento facoltativo che non c'è, o segnato **Non serve in questo intervento**, resta fuori dal piano e non blocca nessuno.

Le Feature procedono in parallelo: il piano non sa se le segue la stessa persona.

## Dare le durate

Amministratore, PM e TL danno a ogni passo ancora da chiudere una durata in giorni lavorativi, in due modi:

- trascinando il bordo destro della barra (trascinando il resto del calendario sposti solo la vista);
- con **−** e **+** nel dettaglio del passo.

Quando cambi una durata, sopra le date compaiono **Salva piano** e **Ripristina**. Finché non premi **Salva piano** stai solo provando: il piano salvato non cambia, e **Ripristina** annulla le prove. Serve a vedere cosa succede accorciando o allungando un passo.

Un passo che nessuno ha stimato ha una **durata predefinita**, diversa per tipo di documento; la scheda dice quanti ne restano.

Lo scostamento si misura sulla **Fine prevista** dell'intervento; senza quella data non si calcola. **Documenti pronti entro** è un traguardo intermedio facoltativo: la scheda dice se i documenti lo rispettano. Entrambe le date si impostano da **Modifica** nel menu **⋯ Intervento** del Percorso.

## Più interventi insieme

Ogni intervento ha il suo piano. L'unico legame sono i documenti di prodotto (Architettura, Contesto tecnico), che sono uno per progetto: finché non sono pronti stanno nel piano dell'intervento aperto col codice più basso, e gli altri interventi li aspettano. Se quella data si sposta, si sposta anche negli altri piani.

## Nel resto dell'app

Nel Percorso i documenti sulla catena critica hanno l'etichetta **Critico**. Claude, dal connettore, vede fine prevista, scostamento e passi critici dell'intervento.

L'amministratore può spegnere il Percorso critico in **Amministrazione → Impostazioni**: spariscono la scheda, le etichette **Critico**, il campo **Documenti pronti entro** e il piano che vede Claude. Durate e date salvate restano e tornano quando lo riaccende.
