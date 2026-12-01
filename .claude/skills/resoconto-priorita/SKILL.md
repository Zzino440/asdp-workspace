---
name: resoconto-priorita
description: Legge i file di lavoro di asdp-workspace (docs/STATO.md, docs/ROADMAP.md, TODO.md) e fa un resoconto per priorità di cosa c'è da fare - lavoro in corso, scadenze, voci in ordine, voci bloccate, bug che pesano, incoerenze - e propone un ordine diverso solo se c'è un motivo, senza modificare i file. Usala quando l'utente dice "cosa c'è da fare", "resoconto delle priorità", "a che punto siamo con la roadmap", "cosa faccio adesso", "riepilogo di ROADMAP e TODO", "/resoconto-priorita", anche se non nomina la skill.
---

# Resoconto delle priorità

Fotografia di cosa c'è da fare, dai file di lavoro. **Non modifica nessun file**: l'ordine della ROADMAP lo
decide Lorenzo. Per togliere voci fatte o superate c'è la skill `pulizia-docs`.

## 1. Leggi

- `docs/STATO.md`, `docs/ROADMAP.md`, `TODO.md` per intero (regole nelle loro intestazioni);
- `git branch --show-current`, `git status --short`, `git log --oneline -20`;
- le prime voci di `CHANGELOG.md` e `version` in `package.json`.

## 2. Verifica

Per ogni voce che sembra già fatta o avviata, cerca la prova nel codice (Grep) o nel CHANGELOG. Una voce fatta
ma ancora in lista va tra le incoerenze, non nel resoconto delle cose da fare.

## 3. Resoconto

In chat, conciso, in quest'ordine:

1. **Adesso**: lavoro in corso da STATO (ramo non unito, «Resta della …», cose non committate) e prima voce
   attiva della ROADMAP.
2. **Scadenze**: data, giorni che mancano (da oggi) e cosa serve fare.
3. **Da fare in ordine**: voci attive della ROADMAP con ID, una riga ciascuna, dipendenze e sforzo stimato
   (S/M/L).
4. **Bloccate**: voci «In attesa» con il blocco e chi o cosa lo sblocca.
5. **Bug e debiti**: quelli di TODO che pesano di più sugli utenti o sui rilasci, con il motivo.
6. **Condizioni**: cosa serve prima di aprire l'app ai colleghi e prima della produzione, in breve.
7. **Incoerenze**: dipendenze dichiarate contro l'ordine (es. «prima della N» messa dopo), voci fatte ancora in
   lista, «Da provare» o «Da fare sul cloud» fermi, più di ~10 voci attive o più di 5 idee.

## 4. Proposta d'ordine

Solo se c'è un motivo concreto (dipendenza, scadenza, bug che blocca l'adozione): l'ordine proposto e, per ogni
spostamento, il perché in una riga. Se non c'è motivo, dillo in una riga. Se ci sono voci da pulire, suggerisci
`pulizia-docs`. Non applicare niente.
