---
name: pulizia-docs
description: Pulisce i file di lavoro di asdp-workspace (docs/STATO.md, docs/ROADMAP.md, TODO.md) togliendo ciò che è fatto, superato, doppio, ricavabile da git o solo un'idea non decisa, così restano corti e non frenano le idee nuove. Propone i tagli, chiede conferma, li applica e fa il commit. Usala quando l'utente dice "pulisci STATO", "pulizia dei docs", "pulisci ROADMAP e TODO", "togli la roba vecchia", "/pulizia-docs", o dopo un'unione in master quando i file si sono gonfiati.
---

# Pulizia dei file di lavoro

Tre file, ognuno con il suo scopo. `docs/ARCHITETTURA.md`, `DESIGN.md`, `CHANGELOG.md`, `README.md` e i
`docs/ANALISI-*` non si toccano.

| File | Scopo | Cosa ci sta |
|---|---|---|
| `docs/STATO.md` | dove siamo, come ripartire | versione e lavoro in corso, cosa resta da provare, cloud da fare, rischi, vincoli in vigore, ambienti |
| `docs/ROADMAP.md` | lavoro deciso, in ordine | voci attive (circa 10), «In attesa» con il blocco in una riga, «Rimandate di proposito» |
| `TODO.md` | concreto non ancora in lista | scadenze, condizioni (aprire ai colleghi, produzione), bug e debiti visti, idee (al massimo 5, una riga) |

Le regole complete sono nell'intestazione di ogni file e in `AGENTS.md` («Work log»): rileggile prima di iniziare.

## 1. Raccogli le prove

Leggi i tre file per intero, poi:

- `git log --oneline -30` e le prime voci di `CHANGELOG.md`: cosa è stato fatto di recente;
- `git branch --merged master` e `git tag --sort=-v:refname | head`: cosa si ricava da git;
- per una voce che sembra fatta, cerca la prova nel codice (Grep) o nel CHANGELOG prima di toglierla.

## 2. Classifica ogni voce

Per ogni voce (riga, punto elenco, sezione) scegli una sola etichetta:

| Etichetta | Esempio | Cosa fare |
|---|---|---|
| **Fatta** | c'è nel CHANGELOG o nel codice | togli |
| **Racconto** | «Ultimo lavoro (0.58.0): …», come è stata fatta una cosa | togli (sta in CHANGELOG e commit) |
| **Da git** | elenchi di rami uniti, tag mancanti | togli, al più una riga col comando |
| **Copia** | la stessa cosa in due file, tabella copiata da ARCHITETTURA | tieni una copia sola, nel file giusto |
| **Puntatore** | «spostato in ROADMAP voce N» | togli |
| **Decisione applicata** | una scelta che il codice, la Guida o AGENTS già mostrano | togli da «Decisioni prese» |
| **Non ora** | «valutato: non ora», «solo se serve» | togli |
| **Idea non decisa** | elenchi di possibilità da un'analisi | una riga in TODO «Idee» se è tra le 5 migliori, altrimenti togli |
| **Nel file sbagliato** | dettaglio di una voce ROADMAP in TODO | sposta dentro la voce giusta |
| **Viva** | scadenza, bug visto, vincolo in vigore, voce decisa e non fatta | tieni, accorciata se serve |

Quando non sei sicuro che una voce sia fatta o superata, mettila tra quelle da chiedere, non tra i tagli.

## 3. Proponi e chiedi

Prima di modificare qualcosa mostra all'utente, in modo conciso:

- quanto pesano oggi i tre file (righe) e quanto peserebbero dopo;
- i tagli raggruppati per etichetta, con le voci nominate in poche parole;
- gli spostamenti (da dove a dove);
- le voci dubbie, come domanda.

Usa AskUserQuestion per i gruppi su cui serve una scelta (per esempio «Decisioni già applicate», «Idee da
togliere»), con l'opzione consigliata per prima. Non togliere niente senza conferma.

## 4. Applica

- Lavora su un ramo `feat/` (mai su `master`); se sei già su un ramo `feat/`, resta lì.
- Cancella, non spostare in «Fatte» o in un archivio: la storia è in git.
- Quando sposti, controlla che il testo arrivi intero e che non resti un puntatore.
- Dopo le modifiche cerca i riferimenti rotti: `grep -rn "voce N\|TODO.md\|STATO.md" docs AGENTS.md README.md`
  per le sezioni e le voci tolte (i numeri delle voci ROADMAP sono ID fissi: non rinumerare).
- Aggiorna «Ultimo aggiornamento» in STATO.
- Commit con un messaggio che elenca cosa è stato tolto e dove è finito ciò che è stato spostato, con la riga
  `Co-Authored-By` richiesta dalla sessione. Non pushare né unire senza che l'utente lo chieda.

## 5. Riferisci

In poche righe: righe prima/dopo per file, cosa è stato tolto, cosa spostato, come recuperare una voce tolta
(`git log -p <file>`), e se le regole nelle intestazioni vanno ritoccate perché la stessa sporcizia continua a
tornare.
