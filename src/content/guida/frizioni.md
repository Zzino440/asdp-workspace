Una **frizione** è un punto in cui il metodo non ha retto: un template che non prevede il caso, un prompt o una skill che porta fuori strada, un passo che non è stato seguito. Le frizioni si raccolgono mentre si lavora, non si ricostruiscono dopo: servono a migliorare il framework.

Un problema dell'app (un errore, una pagina che non si carica) non è una frizione: si segnala con **Segnala un problema**, nel menu che si apre dal tuo nome, vedi [Segnalare un problema](/guida/segnalazioni).

## I due tipi

| Tipo | Quando |
|---|---|
| **Lacuna del framework** | Il processo, il template, il prompt o la skill non prevedevano il caso |
| **Errore di esecuzione** | Il framework lo prevedeva, ma non è stato seguito oppure l'input era sbagliato |

Se non è chiaro, si lascia il tipo vuoto: lo decide il PM nella revisione.

## Segnalare una frizione

Le frizioni le segnala chiunque sia nel team del progetto, in tre modi:

- dalla **pagina del documento**, con **Segnala frizione** nel menu **⋯** accanto al titolo: il passo e il documento sono già compilati;
- dalla scheda **Frizioni** del progetto, con **Segnala frizione**, per un passo senza documento (per esempio un gate o una riunione);
- da **Claude**: ai gate e ai punti di arresto delle skill Claude chiede «Frizione in questo passo?». Se rispondi, o se Claude ha dovuto fare un'assunzione per un input mancante, ti mostra la riga e la registra solo dopo la tua conferma.

Una riga dice il passo, cosa è successo, il costo (tempo perso, rifacimento, rischio) e, se c'è, una proposta. Si scrive il fatto osservato, non un giudizio.

## Rivedere le frizioni

A fine fase il PM apre la scheda **Frizioni** e rivede le righe aperte: con **Rivedi** sceglie lo stato, il tipo e scrive una nota.

| Stato | Significato |
|---|---|
| **Aperta** | Appena segnalata |
| **Valutata** | Il PM l'ha letta e classificata |
| **Applicata** | Il framework l'ha recepita: la nota dice in quale versione |
| **Scartata** | Non porta a un cambiamento: la nota dice perché |

Il testo di una frizione non si modifica: il PM cambia solo stato, tipo e nota. L'amministratore vede le frizioni di tutti i progetti in **Amministrazione → Frizioni**, da cui nascono le modifiche al framework.

> **Nota:** nel framework il registro delle frizioni è un file del progetto (`FRIZIONI.md`). Nell'app le frizioni stanno nell'app, così si leggono insieme tra progetti; i campi sono gli stessi.
