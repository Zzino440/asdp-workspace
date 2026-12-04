ASDP Workspace è il posto dove vivono i documenti ASDP dei tuoi progetti. Qui li trovi, li leggi, li modifichi e vedi a che punto è ogni fase. Questa pagina spiega le schermate principali e cosa l'app fa oggi.

## Menu, percorso e ricerca

Il menu a sinistra divide le voci in **Lavoro** (Dashboard, Notifiche, Approvazioni) e **Progetti** (Tutti i progetti e, sotto, i tuoi progetti aperti); in fondo ci sono **Guida**, **Segnalazioni** (i problemi dell'app che hai segnalato, con stato e risposta, vedi [Segnalare un problema](/guida/segnalazioni)) e, per l'amministratore, **Amministrazione**: la freccia accanto apre le sue sezioni (Utenti, Ruoli e permessi, Impostazioni, Frizioni, Segnalazioni) per andarci direttamente, e l'elenco si apre da solo quando sei in una di esse. Il pulsante in alto a sinistra, o **Ctrl+B** (⌘+B su Mac), lo riduce a sole icone per lasciare più spazio alla pagina: passando su un'icona ne vedi il nome, e l'app ricorda la scelta. Per allargarlo o stringerlo trascina il suo bordo destro; la freccia accanto a **Tutti i progetti** nasconde o mostra l'elenco dei tuoi progetti. Su uno schermo stretto il menu è nascosto e lo apre lo stesso pulsante.

Nella barra in alto il **percorso** dice dove sei, per esempio Progetti › Portale Fornitori: un clic su una voce ti riporta lì. A destra, **Cerca…** o **Ctrl+K** (⌘+K) apre la ricerca rapida: scrivi parte del nome di una pagina, di un progetto (anche il codice) o di una pagina della Guida e premi Invio; l'ultima voce cerca le parole nel testo della Guida.

## Aiuto nelle pagine e Preferenze

Al primo accesso la Dashboard mostra una scheda di **benvenuto** con i primi passi: resta finché non premi **Ho capito**. Accanto al titolo delle pagine principali c'è un **?**: apre a lato la parte di questa guida che spiega la pagina in cui sei, senza lasciarla. Nella Guida, la casella **Cerca nella Guida** in cima all'indice trova pagine e sezioni: scrivi una o più parole e premi Invio.

In fondo al menu c'è il tuo nome: un clic apre **Preferenze**, **Guida**, **Segnala un problema** ed **Esci**. **Segnala un problema** si apre sulla pagina in cui sei, senza lasciarla (vedi [Segnalare un problema](/guida/segnalazioni)). **Preferenze** raccoglie le scelte che valgono solo per te, su ogni dispositivo. Con **Mostra aiuti e suggerimenti** spento spariscono i ? e la scheda di benvenuto; la voce Guida del menu resta sempre. Da lì puoi anche rimettere la scheda di benvenuto dopo averla chiusa.

## Dashboard

È la prima pagina dopo l'accesso e risponde a una domanda: cosa tocca a me? In cima tre riquadri con un numero: **Tocca a te** (le righe su cui puoi agire), **Da approvare** (i documenti che aspettano la tua approvazione: un clic apre Approvazioni, e il riquadro si colora quando ce n'è almeno uno) e **In attesa di altri**. Sotto, a sinistra c'è quello che puoi fare tu, a destra quello che aspetta altri e quello che è successo di recente (su uno schermo stretto la parte destra scende sotto).

**A sinistra** c'è un gruppo per ogni intervento aperto in cui hai qualcosa da fare, i più urgenti in cima. In testa al gruppo ci sono il progetto (un clic apre il suo Percorso), l'intervento e la fase attuale, con una barra di cinque segmenti che dice a che punto è. Sotto, una riga per ogni cosa da fare:

- **La prima riga**, su fondo più chiaro e con il pulsante, è il punto da cui partire in quel progetto: di norma il **Prossimo passo**, se tocca a te. Se il prossimo passo tocca a qualcun altro, una riga sopra dice a chi, e sotto trovi cosa puoi fare tu intanto.
- Le altre righe sono i passi rimasti indietro (**Arretrato**), quelli di fasi successive (**Puoi anticipare**) e i tuoi documenti con domande D[N]. Non ci sono i passi che aspettano un altro documento.
- L'icona a sinistra dice lo stato (freccia: prossimo passo; cerchio tratteggiato: documento da creare; cerchio col punto: In corso; cerchio con la spunta: Completo; punto esclamativo: modifiche richieste) e la parola è scritta accanto. A destra della riga ci sono le domande D[N] aperte, da correggere o con una risposta da applicare, e la scadenza se è nei prossimi 7 giorni o passata.
- Si vedono fino a tre righe per gruppo; le altre stanno sotto **Altri N passi per te** (o **Altre N voci per te**). **Restano sempre in vista** i documenti per cui ti hanno chiesto **modifiche** (con chi l'ha chiesto e il motivo) e quelli con la **scadenza passata**.

Tutta la riga si clicca: apre il documento se c'è già, altrimenti ti porta nel Percorso con la fase di quel passo già aperta da sola, dove trovi il prompt da copiare per Claude. Il pulsante della prima riga dice quale delle due: **Apri documento** o **Apri il passo**. Un documento di prodotto da creare (per esempio il Contesto Tecnico) compare una volta sola, anche se il progetto ha più interventi aperti.

**A destra**:

- **In attesa di altri**: gli interventi in cui ora non hai niente da fare, con il prossimo passo e a chi tocca (un cerchio tratteggiato con il ruolo vuol dire che nel team quel ruolo non ce l'ha nessuno), e i tuoi documenti Completo che aspettano l'approvazione, con chi li approva.
- **Attività recente**: gli ultimi cinque documenti ASDP toccati nei tuoi progetti, con l'ultima cosa successa (aggiornato, da approvare, approvato, modifiche richieste…), chi l'ha fatta, anche tu, e quando. Un clic apre il documento. I file di supporto non ci sono: la loro attività è nella scheda File del progetto.

Un documento è "tuo" quando il tuo ruolo nel progetto può modificarne il tipo (se nessun ruolo può modificarlo, vale chi lo approva). È la stessa regola di «Tocca a te» nel Prossimo passo.

## Notifiche

La voce **Notifiche** del menu, con la campanella e il numero di quelle nuove, raccoglie cosa è successo negli ultimi 30 giorni ai documenti che ti riguardano:

- se approvi un tipo di documento, quando un documento di quel tipo viene segnato **Completo** e aspetta la tua approvazione;
- se ci lavori (la stessa regola di «tuo» della Dashboard), quando viene **approvato**, quando ti chiedono **modifiche** (con il motivo), quando l'approvazione viene **revocata** e quando qualcuno **risponde a una domanda D[N]**.

Le tue azioni non ti arrivano come notifica, e nemmeno i salvataggi fatti direttamente su GitLab, fuori dall'app e da Claude. Una notifica diventa letta quando apri il suo documento (dalla notifica, da Approvazioni o da qualunque altro punto), con il suo pulsante **Segna come letta** o con **Segna tutte come lette**; il numero nel menu scende di conseguenza. Con **Segna come non letta** la rimetti tra le nuove, come promemoria, finché non riapri il documento. Le nuove stanno in alto, le lette sotto; la casella di ricerca e i filtri per progetto e tipo restringono l'elenco e restano quando torni indietro da un documento. Per ora le notifiche sono solo nell'app: niente email né Teams.

## Elenco progetti

La pagina **Progetti** elenca i progetti di cui fai parte (l'amministratore li vede tutti). Per ognuno vedi cliente e natura, stato, fase con i documenti pronti su quelli attesi, PM e TL con il numero di persone del team e la data di fine prevista. La colonna **Attenzione** raccoglie ciò che chiede un intervento: documenti scaduti, documenti in approvazione, ruoli che mancano e, per amministratore e PM, l'**Area di lavoro** ancora da preparare.

In alto cerchi per nome, codice o cliente e filtri per stato: di base si vedono i progetti non chiusi. Chi vede anche progetti di cui non fa parte ha l'interruttore **Solo i miei**. Un clic sull'intestazione di Progetto, Fase, Attenzione o Fine ordina l'elenco. Ricerca, filtri e ordinamento restano quando torni indietro da un progetto. Se non vedi un progetto, chiedi al PM di aggiungerti al team.

I progetti aperti di cui fai parte sono anche nel menu a sinistra, sotto **Tutti i progetti**: un clic apre il loro Percorso.

Crea un progetto nuovo l'amministratore, oppure chi ha il permesso **Può creare progetti**, che l'amministratore attiva nella pagina dell'utente in Amministrazione → Utenti (di solito ai PM). Chi crea un progetto senza essere amministratore ne diventa PM.

## Creare e preparare un progetto

**Nuovo progetto** è una procedura in quattro passi. Si va avanti con **Avanti** e si torna a un passo già visto cliccandolo in alto:

1. **Progetto**: nome, codice, cliente e natura (Greenfield o Evolutiva: in un'evolutiva kickoff, Architettura e Risk Register sono facoltativi, vedi [il percorso di un'evolutiva](/guida/percorso)); se vuoi anche una breve descrizione e le date di inizio e fine previste.
2. **Repository**: come avere la repo documenti e le repo di codice.
   - **Crea su GitLab**: l'app crea un gruppo per il progetto con la repo documenti `adsp`. È la scelta normale per un progetto nuovo.
   - **Collega una repo esistente**: per un'evolutiva o quando i documenti stanno già in una repo.
   - Per frontend e backend scegli **Nessuna**, **Nuova vuota** (solo con Crea su GitLab) oppure **Esistente**, indicando il percorso GitLab.
   - Con **Aggiungi repo** metti altre repo di codice (ad esempio un'app mobile o un secondo backend): per ognuna scegli il ruolo (Altro, Backend o Frontend) e se è **Nuova vuota**, con il nome che avrà nel gruppo, oppure **Esistente**. La X la toglie.
3. **Persone e Teams**: il PM e il TL del progetto e, dove disponibile, il Team in cui creare il canale del progetto. Puoi anche lasciare tutto per dopo.
4. **Riepilogo**: controlli le scelte, le correggi con **Modifica** e crei il progetto.

Se un passo non riesce, ad esempio GitLab o Teams non rispondono, il progetto viene creato lo stesso e un avviso dice cosa manca. Con una repo documenti esistente i documenti compaiono subito.

La repo documenti si sceglie alla creazione (o dopo con **Crea su GitLab**, finché il progetto non ne ha una); cambiarla in seguito spetta all'amministratore.

Chi può creare progetti può anche chiedere a Claude, con il connettore, di creare il progetto: è comodo per migrare nell'app un progetto che esiste già. Ad esempio: «crea il progetto ABC per il cliente X, evolutiva, documenti in gruppo/abc/docs, backend in gruppo/abc/be, frontend in gruppo/abc/fe, PM mario@…; poi carica nei file di supporto questi file». Claude riepiloga i dati e crea il progetto dopo la tua conferma. Il canale Teams e la fase dell'intervento si impostano poi dall'app.

Nella pagina del progetto, a destra del percorso, compare poi **Area di lavoro**, visibile all'amministratore e al PM. Elenca i passi di preparazione: repo, canale Teams (dove disponibile), PM e TL, primo passo del percorso (il Kickoff). Quelli fatti hanno la spunta e un riepilogo; quelli che mancano sono link al posto dove si fanno. Ogni passo si può rifare senza creare doppioni. Quando è tutto pronto, o dopo la Fase 0 con la repo documenti collegata, si riduce a una riga (**Area di lavoro pronta**) che si riapre con un clic.

Il canale Teams si crea in un Team che esiste già, con le cartelle Input cliente, Verbali e trascrizioni, Governance e Consegne. I documenti ASDP restano su GitLab. Subito dopo l'app propone come team del progetto i membri del Team che hanno un account nell'app. Gli altri li invita l'amministratore da Amministrazione → Utenti.

## Pagina del progetto

Accanto al nome del progetto ci sono codice, stato, cliente e, se fissate in **Impostazioni**, le date del progetto; sotto, la descrizione. Se il progetto ha un **Progetto iceScrum**, sotto c'è anche lo **sprint in corso**: storie fatte sul totale, giorni lavorativi rimasti e il link **Apri iceScrum**. L'app lo legge con il tuo token di iceScrum: se non l'hai ancora collegato trovi lì **Collega iceScrum**. Board, stato delle storie e pianificazione restano in iceScrum. Poi ci sono cinque schede:

- **Percorso**: la mappa dei documenti al centro; a destra l'area di lavoro, il team e i collegamenti (repo su GitLab, cartelle Teams, come collegare Claude).
- **Percorso critico**: per ogni intervento, quando finisce e quali passi decidono quella data (vedi [Il percorso critico](/guida/percorso-critico)). Non c'è se l'amministratore l'ha spento.
- **File**: i file della cartella Teams del progetto, dove disponibile, e i **File di supporto** della repo documenti (vedi sotto). In alto una riga elenca, uno accanto all'altro, le cartelle Teams collegate e, dopo un divisore, **File di supporto**: un clic apre quello che ti serve. A destra **File** e **Attività** scelgono cosa vedere del luogo aperto.
- **Frizioni**: dove il metodo non ha retto, segnalato da persone e da Claude; il PM le rivede (vedi [Frizioni del framework](/guida/frizioni)).
- **Impostazioni** (amministratore e PM): dati del progetto, team, repository e cartelle Teams. Natura e fase stanno sugli interventi, nel Percorso. Se l'amministratore ha acceso l'integrazione con iceScrum, qui c'è anche **Progetto iceScrum**: il progetto a cui inviare il backlog e da cui l'app legge sprint e stato delle storie (vedi [Inviare il backlog a iceScrum](/guida/t4-1)).

Il **Percorso** è la mappa dei documenti dell'intervento scelto.

Sotto il team un avviso rosso segnala i ruoli che mancano: PM e TL sempre, gli altri quando nessuno nel team può scrivere un documento ancora da fare (per esempio «Manca AF: serve per Requisiti Consolidati, Analisi Funzionale»). Lo stesso avviso è nella colonna **Attenzione** dell'elenco progetti.

### Progetto e interventi

Un progetto è il prodotto del cliente e dura nel tempo: repo, team, cartelle Teams e file di supporto sono del progetto. Il lavoro si fa per **interventi**, cicli ASDP completi dentro il progetto: **I01** è lo sviluppo iniziale (o la prima evolutiva, se il progetto nasce così), poi **I02**, **I03**… per le evolutive successive. Ogni intervento ha nome, natura (Greenfield o Evolutiva), fase, date e documenti suoi; più interventi possono essere aperti insieme.

- Quando il progetto ha più interventi, la riga in cima al Percorso ha un selettore: mostra l'intervento che stai guardando e, aperto, li elenca tutti con la loro fase; scegline un altro per vederne la mappa. Tornando al progetto si riapre l'ultimo intervento che hai guardato (anche dalla pagina di un suo documento); la prima volta, l'intervento aperto più recente.
- In cima al Percorso una riga riporta natura e date dell'intervento; accanto, il menu **⋯ Intervento** raccoglie **Modifica**, **Chiudi intervento**, **Torna alla Fase N** ed **Elimina intervento**, ognuno visibile solo a chi può usarlo. **Passa alla Fase N** compare nel Prossimo passo quando la fase corrente è completa.
- **Nuovo intervento**, **Modifica**, **Chiudi intervento** e **Passa alla Fase N** li usano l'amministratore, il PM e il TL. Chiudere un intervento con passi aperti è possibile: l'app li elenca prima di confermare. Tornare a una fase precedente lo fa solo l'amministratore.
- **Elimina intervento** (amministratore e PM, mai I01) serve per un intervento aperto per sbaglio o che non si fa più: toglie dall'app l'intervento, i suoi documenti, l'attività e le notifiche, e su GitLab cancella la cartella `asdp/interventi/<codice>/` (i file restano nello storico). Per confermare si scrive il codice dell'intervento. Le copie già pubblicate su Teams vanno tolte a mano. Il codice non si riusa: dopo aver eliminato I04 il prossimo intervento è I05. Un intervento concluso invece si chiude: resta consultabile.
- I documenti di un intervento dopo I01 stanno su GitLab in `asdp/interventi/I02/…`, con le stesse cartelle; quelli di I01 restano dove sono. Claude li salva nella cartella giusta se nella richiesta c'è l'intervento: il prompt copiato dall'app lo indica già.
- **Documenti di prodotto**: Architettura (T2.2) e Contesto tecnico (T2.4) sono uno per progetto, con l'etichetta **Prodotto**. In ogni intervento dopo I01 il Contesto tecnico torna da rivedere: il TL lo aggiorna e lo riporta a Completo, oppure, se l'evolutiva non lo cambia, sceglie **Nessuna modifica per I02** nella pagina del documento. L'Architettura in un'evolutiva è facoltativa e si rivede solo se serve.
- **Progetti di dettaglio (T2.7)**: facoltativi, in Fase 2. Se ne crea uno per ogni riga della mappa degli approfondimenti dell'Architettura (se la mappa non ha righe, nessuno). Una volta creati contano come gli altri documenti della fase.
- Nelle evolutive l'Analisi Funzionale parte dai Requisiti Consolidati dell'intervento e dal codice attuale, che l'analista legge sul clone delle repo; i documenti degli interventi precedenti servono a capire il perché delle scelte.

### Prossimo passo

In alto c'è il riquadro **Prossimo passo**: il primo documento non ancora pronto, a partire dalla fase attuale dell'intervento. Può dire tre cose:

- **Crea** un documento che non esiste ancora: **Copia prompt per Claude** copia una richiesta pronta (progetto, skill, documenti da leggere dal connettore) da incollare in Claude con il plugin `asdp`.
- **Completa** un documento che esiste ma non è ancora Completo: **Apri documento**, oppure **Copia prompt** per farlo completare a Claude.
- **Rivedi** un documento di prodotto per l'intervento: aggiornalo o conferma che non cambia (vedi sopra).

Se al primo documento della fase attuale serve un documento non ancora pronto, il riquadro propone quello, e sotto scrive **Serve prima di** con il documento a cui porta. Per esempio, in Fase 2 senza Analisi Funzionale propone i Requisiti Consolidati, che servono prima dell'Analisi Funzionale e quindi dell'Architettura. La fase dell'intervento non cambia.

Il Prossimo passo segue l'ordine consigliato del percorso. Se un passo di una fase successiva ha già tutto quello che gli serve, sotto compare **Puoi anticipare**: per esempio il Backlog, appena l'Analisi Funzionale è pronta. Anticiparlo non cambia la fase, che avanza solo con **Passa alla Fase N**; i documenti delle fasi intermedie restano da fare (vedi [Cosa si può anticipare](/guida/percorso)).

Se documenti di fasi precedenti non sono pronti, sotto il riquadro compare un avviso: restano nel percorso; **Mostra** fa vedere solo la prima fase con documenti da finire.

### Le fasi

Accanto al titolo **Fasi e documenti**, quando l'intervento ha almeno due documenti, **Controlla la coerenza** copia la richiesta per far rileggere a Claude i documenti dell'intervento e trovare dove non concordano (vedi [Controllare la coerenza](/guida/controllo-coerenza)).

In Fase 4, dopo l'invio del backlog a iceScrum, la riga di ogni Feature dice quante storie sono **da fare, in corso e fatte**, come in iceScrum in quel momento; aprendo la Feature trovi il link per vederla lì. Contano le storie inviate dall'app (con il tag `dst:`), non quelle inserite a mano in iceScrum.

Sopra la lista, una riga fissa riassume le cinque fasi. Per ogni fase una barra si riempie con i documenti pronti su quelli attesi ("1/2 pronti"); sotto, un'etichetta dice cosa c'è da sapere:

- **Prossimo passo**: la fase dove si agisce adesso, evidenziata. È quella del riquadro Prossimo passo.
- **anticipabile**: la fase ha un passo che puoi già fare (vedi **Puoi anticipare**).
- **fase intervento**: la fase in cui si trova formalmente l'intervento. Con **può avanzare** la fase è completa: passa alla successiva con **Passa alla Fase N** nel Prossimo passo.

Clicca una fase per vedere solo quella: nella lista sotto restano i suoi documenti e le altre fasi spariscono. Per tornare a tutte, clicca di nuovo la stessa fase oppure **Mostra tutte le fasi**. La fase del Prossimo passo resta riconoscibile dal cerchio colorato e dall'etichetta.

Sotto ci sono tutte e cinque le fasi, una sotto l'altra. Ogni fase mostra quanti documenti sono pronti su quelli attesi, per esempio "2/3". Un documento è pronto quando è **Completo** o **Approvato** (vedi [Stati e frontespizio](/guida/stati)). **fase intervento** indica dove si trova l'intervento; un segno di spunta indica una fase completa.

All'ingresso sono aperte solo le fasi dove c'è lavoro adesso: quella del Prossimo passo, quelle con un passo che puoi anticipare e quelle con documenti già creati ma non ancora pronti. Le altre sono chiuse, con un pallino colorato per lo stato di ogni documento. Clicca il nome di una fase per aprirla o chiuderla.

Per ogni tipo di documento della fase vedi il documento, con versione e stato, se esiste; se manca, la skill da usare e **Copia prompt**. Se per crearlo serve prima un altro documento, compare **Serve prima** con il documento mancante: cliccalo per vedere solo la sua fase. Finché manca, il prompt non c'è.

Se un documento non ancora creato non serve in questo intervento, o non serve per ora (per esempio il Contesto Tecnico o il Risk Register), l'amministratore o il PM apre il menu **⋯** sulla sua riga e sceglie **Non serve in questo intervento**: un messaggio conferma e lascia annullare subito. Il documento diventa **Saltato**: esce dal prossimo passo e dagli arretrati, non conta tra i documenti attesi della fase e non blocca più i passi che lo richiedono. Si può crearlo lo stesso con **Copia prompt**, e da quel momento conta come gli altri, oppure annullare con **Ripristina nel percorso**, nello stesso menu. Requisiti Consolidati, Analisi Funzionale, Backlog e Analisi Tecnica non si saltano.

Nella [Fase 4](/guida/fase-4) l'Analisi Tecnica, il Piano di lavoro e i Task + Scaffold sono raggruppati per Feature: ogni Feature è una riga che si apre, con un pallino di stato per documento e il conteggio dei passi pronti.

### Ricerca e altri file

La casella **Cerca un documento**, accanto al titolo **Fasi e documenti**, filtra per nome, codice o titolo; premi **/** per andarci subito. **Reindicizza da GitLab** è nel menu **⋯** in alto a destra, sulla riga del nome del progetto (amministratore e PM). Se dopo un salvataggio compare l'avviso che l'indice dell'app non si è aggiornato, il testo è già su GitLab: stato e domande si riallineano con il webhook o con **Reindicizza da GitLab**. In fondo, **Altri file nella cartella del progetto** raccoglie i file che non corrispondono a un tipo di documento ASDP (tranne i file di supporto, che stanno nella scheda File).

### File di supporto

Nella scheda **File** → **File di supporto** ci sono note, checklist, verbali e appunti in Markdown, salvati su GitLab nella cartella `asdp/supporto/` della repo documenti. Sono fuori dal flusso ASDP: non hanno stato, approvazione né domande D[N], e non contano nelle fasi. Li può modificare ogni membro del progetto.

Funziona come la scheda Teams:

- Le cartelle si aprono con un clic; **Nuovo file** crea un file `.md` nella cartella corrente (con «/» nel nome crei anche le sottocartelle, per esempio `riunioni/kickoff`).
- **Carica**, o trascina sulla tabella file e intere cartelle dal computer: si caricano i `.md` e i `.txt` (che diventano `.md`), con le sottocartelle; gli altri file vanno su Teams. Se un nome esiste già scegli **Sostituisci** (la versione precedente resta nello storico di GitLab) o **Mantieni entrambi** (copia con un numero nel nome).
- **Nuova cartella** ti porta dentro una cartella vuota: diventa reale quando ci crei o trascini il primo file (git non conserva le cartelle vuote).
- **Cerca in questa cartella** trova i file della cartella aperta e delle sottocartelle per nome e per contenuto.
- Un clic sul file lo apre con lo stesso editor dei documenti ASDP: **Modifica testo**, **Cronologia**, salvataggio con commit a tuo nome.
- Sulla riga di un file **Scarica** (il `.md` così com'è) e **Copia link**.
- **Tasto destro** o **⋯** su file e cartelle: Apri, Scarica, Copia link, Apri in GitLab, **Rinomina**, **Sposta**, **Elimina**. Una cartella si rinomina, sposta o elimina con tutto il contenuto.
- **Selezione multipla** con le caselle (Maiusc+clic per un intervallo): **Sposta** o **Elimina** tutti insieme.
- Ogni operazione è un solo commit a tuo nome; un file eliminato resta nello storico di GitLab.
- **Attività**, in alto a destra accanto a **File**, elenca per giorno chi ha aggiunto, modificato, rinominato, spostato o eliminato cosa negli ultimi 30 giorni: dall'app, da Claude (la riga dice «con Claude») o con un push su GitLab. Il numero accanto conta gli ultimi 7 giorni. Si filtra per testo, **Solo io**, tipo di azione e periodo. Un'operazione su più file (una cartella spostata o eliminata, un caricamento) è una voce sola. Il nome del file apre il file se c'è ancora, la cartella apre la cartella.
- Claude li legge e li scrive con il connettore, come i documenti: per esempio «salva questi appunti come file di supporto del progetto PFS», «carica nei file di supporto di PFS la cartella Verbali del mio computer» o, solo se lo chiedi, «copia nei file di supporto il verbale che sta su Teams».

### Riunioni da Fathom

Dove la funzione è attiva, tra i file di supporto c'è **Importa da Fathom**: porta nel progetto le trascrizioni delle riunioni registrate con Fathom, senza scaricarle e ricaricarle a mano.

1. La prima volta collega il tuo account: in Fathom apri **Settings** → **API Access**, genera una chiave e incollala nella finestra. L'app la salva cifrata e la usa solo per leggere le riunioni che vedi già su Fathom (le tue e quelle condivise con te). **Scollega** la cancella dall'app.
2. Scegli le riunioni tra quelle degli ultimi 30 giorni, al massimo 10 per volta. Quelle già nel progetto sono segnate **Già importata**.
3. **Importa**: ogni trascrizione diventa un file nella cartella `riunioni` dei file di supporto, con data e titolo nel nome, in un solo commit a tuo nome. Nel file ci sono i partecipanti e chi ha detto cosa, con l'ora; il riassunto di Fathom non viene importato.

Da quel momento **Copia prompt per Claude** di [Verbale Kickoff](/guida/t0-1) e [Requisiti Consolidati](/guida/p1-3) dice a Claude di leggere le trascrizioni da quella cartella. Vale anche per una trascrizione caricata a mano in `riunioni`.

> **Attenzione:** una trascrizione contiene nomi e parole delle persone del cliente. Importa solo le riunioni del progetto, e ricorda che un file eliminato resta nello storico di GitLab.

### Dati del progetto, team e repository

Nella colonna destra del Percorso (sotto il percorso, se la finestra è stretta) trovi il **Team** con i ruoli di ogni persona e i **Collegamenti** alle repo su GitLab e alle cartelle Teams. Dati del progetto, team, **repository di codice** (backend, frontend, altro) e cartelle Teams si gestiscono nella scheda **Impostazioni**, che vedono il PM e l'amministratore. Le repository servono alle skill che leggono il codice.

Per collegare una repository incolla il suo indirizzo copiato da GitLab, oppure scrivi il percorso (`gruppo/progetto/be`). Si può collegare anche una repository che l'app non vede su GitLab: nell'elenco compare la scritta «non verificabile dall'app». Non è un errore, il collegamento vale lo stesso; in quel caso l'app non controlla percorso e branch, quindi apri il link per verificare che sia quella giusta. Un avviso rosso compare solo quando l'app vede la repository ma il branch indicato non esiste.

## Pagina del documento

### Lettura

In alto c'è il percorso (progetto, fase, tipo di documento). Sotto il titolo vedi i dati chiave: lo **stato**, l'**Owner** e, se il documento ne ha, le **Domande** con il loro conteggio. **Scadenza** (in rosso se scaduta) e **Approvazione** compaiono solo quando hanno un valore: la scadenza se è stata fissata, l'approvazione da quando il documento è Completo. Dove Teams è attivo, **Teams** dice se il documento ha una copia pubblicata: pallino verde e data se è aggiornata, pallino blu e «Da ripubblicare» se il documento è cambiato dopo, «Non pubblicato» se puoi pubblicarlo e non l'hai ancora fatto.

A destra un pannello ha tre gruppi: **Domande** (le D[N] del documento, con un pallino per lo stato), **Risolte** (i punti cambiati da una risposta) e **In questa pagina** (le sezioni). Un clic porta al punto. Con il pulsante in alto nel pannello lo riduci a una colonnina, che si riapre passandoci sopra. A sinistra, sugli schermi molto larghi (da 1536 px), c'è l'elenco degli altri documenti del progetto, per fase e con il nome del tipo (il titolo compare passandoci sopra). Mostra l'intervento del documento aperto e i documenti di prodotto; se il progetto ha più interventi, in cima ci sono l'intervento e i link al Percorso degli altri. Per un documento di prodotto vale l'ultimo intervento che hai guardato.

Nel riquadro di una domanda aperta **Rispondi** apre le opzioni: vedi [Rispondere alle domande D[N]](/guida/domande-aperte). L'Analisi Funzionale non ha domande da rispondere: sopra il testo una riga dice quante domande dei **Requisiti Consolidati** sono ancora senza risposta, aperte o rimandate, con il link per rispondere lì.

### Barra delle azioni

Accanto al titolo, secondo lo stato del documento e i tuoi permessi:

- **Cronologia**: le versioni del documento (vedi sotto).
- **Chiedi a Claude**: richieste pronte da incollare in Claude, cioè applicare le modifiche richieste, applicare le risposte alle domande, portare il documento a Completo, per chi approva preparare la revisione voce per voce, e controllare la coerenza con i documenti a monte (vedi [Controllare la coerenza](/guida/controllo-coerenza)). Scegliere una voce copia il prompt.
- I pulsanti dell'approvazione (vedi sotto) e **Modifica testo**.
- **⋯** (Altre azioni), con le azioni che servono più di rado:
  - **Tutti i dettagli**: i dati del frontespizio (vedi sotto).
  - **Segnala frizione**: registra un punto in cui il metodo, il template o la skill di questo documento non ha retto (vedi [Frizioni del framework](/guida/frizioni)).
  - **Cos'è questo documento**: apre la pagina della Guida sul tipo di documento.
  - **Esporta**: scarica il documento in PDF, Word o Markdown. Dove Teams è attivo, chi approva può pubblicare su Teams un documento Approvato; lo stato della copia si legge sotto il titolo, alla voce **Teams**, e un pallino sul pulsante **⋯** ricorda che è da ripubblicare.

Se il documento ha un file collegato, per esempio la tabella delle User Story del Backlog, un pulsante lo apre.

Un diagramma scritto in Mermaid, come «Componenti e flussi» dell'[Architettura](/guida/t2-2) o il modello del [Progetto di dettaglio](/guida/t2-7), si vede disegnato. **Codice**, sotto il diagramma, mostra il testo da cui nasce. In **Modifica testo** e nei file esportati in PDF e Word resta il testo.

### Modifica del testo

**Modifica testo**, o un doppio clic su un paragrafo, apre un editor visuale nella stessa pagina, nel punto in cui stavi leggendo. Mentre scrivi resta in vista una barra sola: a sinistra gli strumenti di formato, a destra la nota sulla modifica (facoltativa), **Annulla** per uscire senza salvare e **Salva** (o Ctrl+S). I dati sotto il titolo e le altre azioni tornano quando esci dalla modifica. Ogni salvataggio crea una nuova versione. Modificare il testo di un documento Approvato lo riporta In corso: va approvato di nuovo.

Le modifiche non salvate restano nel browser come bozza. Se nel frattempo qualcuno ha salvato una versione nuova, l'app non sovrascrive il suo lavoro: ti mostra le tue modifiche accanto alla versione nuova, da riportare dove servono.

### Tutti i dettagli

**Tutti i dettagli**, nel menu **⋯** accanto al titolo, apre i dati del frontespizio, divisi per tema: stato e date, responsabilità, approvazione, identità. Da qui cambi lo stato tra **Da fare**, **In corso** e **Completo**; chi ha il permesso Approva sceglie anche **Approvato** e compila i dati di approvazione. Il salvataggio crea una versione nuova senza toccare il testo.

### Approvazione

Accanto al titolo trovi i pulsanti del flusso di approvazione: **Segna come completo** per chi scrive, **Approva** e **Richiedi modifiche** per chi approva un documento Completo, **Revoca approvazione** su un documento Approvato. Come funziona: [Gate](/guida/gate).

Quando chi approva chiede modifiche, in cima al documento compare un riquadro con chi le ha chieste e il motivo, **Copia prompt per Claude** per farle applicare e **Cosa è cambiato da allora**. Chi approva, su un documento tornato Completo, trova **Cosa è cambiato dall'ultima revisione**.

### Cronologia

**Cronologia** elenca le versioni del documento con autore, data e canale (App, MCP cioè Claude, Git); le versioni che sono un passo dell'approvazione hanno la loro etichetta. Aprendo una versione vedi cosa è cambiato rispetto alla precedente, blocco per blocco: in verde le parti aggiunte, in rosso e barrate quelle tolte. **Testo completo** mostra il testo di allora; **Rispetto a** cambia la versione di confronto. **Ripristina questo testo** riporta il testo a quella versione con una versione nuova a tuo nome: le successive restano in Cronologia. **Testo attuale**, o Esc, torna al documento.

## Cosa fa l'app e cosa no

L'app conserva i documenti, le versioni e lo stato. **Le skill non partono dall'app**: si lanciano da Claude. Collegato all'app, Claude può leggere i documenti del progetto da usare come input e salvare quelli che produce.

- Per collegare Claude: [Collegare Claude](/guida/collegare-claude).
- Per usare una skill: [Lanciare una skill](/guida/lanciare-skill).

La voce **Approvazioni** del menu, con il numero dei documenti che ti aspettano, raccoglie quelli da approvare divisi per progetto, con filtri, e quelli approvati negli ultimi 30 giorni. Dettagli in [Gate](/guida/gate).

## Permessi per ruolo

Tutti i membri del team vedono tutti i documenti del progetto. Chi può modificare e approvare dipende dal ruolo. Questi sono i permessi predefiniti del framework; l'amministratore può cambiarli da Amministrazione → Ruoli e permessi, e allora valgono quelli impostati lì.

| Documenti | Modifica | Approva |
|---|---|---|
| [Kickoff Pack](/guida/t0-1a), [Verbale Kickoff](/guida/t0-1) | TL | PM |
| [Requisiti Consolidati](/guida/p1-3), [Analisi Funzionale](/guida/t1-4) | AF | PM |
| [Architettura](/guida/t2-2), [Contesto Tecnico](/guida/t2-4), [Progetto di dettaglio](/guida/t2-7) | — | TL |
| [Risk Register](/guida/t3-1) | TL | PM |
| [Backlog](/guida/t4-1) | AF, TL | PM |
| [Analisi Tecnica](/guida/t4-2), [Piano di lavoro](/guida/t4-3-index), [Task + Scaffold](/guida/t4-3-part) | — | TL |

Chi può approvare può anche modificare. Se hai più ruoli nel progetto, valgono tutti i permessi insieme.

> **Attenzione:** solo chi ha il permesso di approvare può impostare o togliere lo stato Approvato e i dati di approvazione, anche quando salva da Claude.
