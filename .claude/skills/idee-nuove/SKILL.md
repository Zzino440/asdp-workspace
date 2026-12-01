---
name: idee-nuove
description: Cerca nell'app asdp-workspace cose che non vanno, miglioramenti e funzioni nuove o innovative, in generale o in una sezione data come argomento (documento, Percorso, approvazioni, dashboard, MCP, amministrazione…), senza farsi influenzare dalla pipeline già scritta (STATO, ROADMAP, TODO, CHANGELOG, analisi). Guarda codice, schema DB, app nel browser, Guida, server MCP e strumenti simili sul web; alla fine scarta i doppioni con un controllo separato e propone di scrivere in TODO solo le idee scelte. Usala quando l'utente dice "trova cose che non vanno", "idee nuove per l'app", "cosa si può migliorare in <sezione>", "cerca bug e miglioramenti", "proponimi novità", "/idee-nuove", anche se non nomina la skill.
---

# Idee nuove per l'app

Scopo: idee **nuove**, non quelle già messe in lista. Per questo l'ideazione avviene senza leggere la pipeline,
e solo alla fine un controllo separato toglie i doppioni.

## Regola d'isolamento (vale fino al passo 7)

Durante l'ideazione **non leggere**, nemmeno in parte o con Grep:

- `docs/STATO.md`, `docs/ROADMAP.md`, `TODO.md`, `CHANGELOG.md`, `docs/ANALISI-*`;
- le sezioni su milestone e piani futuri di `docs/ARCHITETTURA.md` (leggi solo fonti di verità e flussi);
- `git log`, messaggi di commit, nomi di rami, PR, issue.

Per questa skill la regola prevale su quella di `AGENTS.md` «leggi STATO a inizio sessione». Se quei file sono
già nel contesto di questa conversazione, dillo all'utente e consiglia di lanciare la skill in una sessione
nuova; procedi solo se l'utente conferma.

Argomento facoltativo: la sezione da esaminare. Senza argomento, tutta l'app, con meno profondità per sezione.

## 1. Perimetro

Mappa i file della sezione: pagine in `src/app/(app)/`, logica in `src/lib/` (es. `percorso.ts`,
`document-status.ts`, `documents/`), tool in `src/lib/mcp/tools/`, migrazioni e test in `supabase/`, pagine
della Guida in `src/content/guida/` (indice in `src/lib/guida.ts`). Leggi `DESIGN.md` per le regole di UI.

## 2. Codice e DB

Cerca bug probabili, casi limite non gestiti, permessi RLS incoerenti con l'uso nell'app, errori ingoiati,
codice morto o duplicato, logica lunga senza test. Ogni segnalazione ha una prova (`file:riga` o una query):
niente ipotesi non verificate.

## 3. App nel browser

- Avvia il dev server con `preview_start` (nome da `.claude/launch.json`). Serve Supabase locale attivo: se non
  lo è, dillo e salta il passo (non avviarlo né resettarlo senza ok).
- Accedi con gli utenti del seed (`supabase/seed.sql`: admin, pm, tl, af) e percorri i flussi della sezione da
  ciascun ruolo che la usa: cosa non si capisce, quanti clic servono, testi ambigui, stati vuoti, errori,
  larghezza telefono (375 px).
- Prove che scrivono dati solo su PSW o sui progetti del seed, mai su PFS.

## 4. Guida e MCP

Mettiti nei panni di PM e AF che lavorano in Claude Desktop con il plugin `asdp`: leggi istruzioni del server
(`src/lib/mcp/instructions.ts`) e tool della sezione. Cerca tool mancanti, risposte che obbligano a più
chiamate, descrizioni poco chiare, Guida non allineata a ciò che l'app fa davvero.

## 5. Ricerca esterna

2–4 ricerche web (`mode: "standard"`) su come strumenti vicini risolvono lo stesso problema (gestione progetti,
review e approvazione di documenti, workspace con AI integrata). Nelle query niente nomi di progetti, clienti
o persone. Tieni solo le idee adattabili ad ASDP, citando la fonte.

## 6. Lista grezza

Per ogni idea:

| Campo | Contenuto |
|---|---|
| Titolo | una riga |
| Tipo | bug, miglioramento, novità |
| Dove | file o schermata |
| Perché | il problema per l'utente o il valore |
| Sforzo | S, M, L |
| Prova | cosa hai visto (file:riga, schermata, fonte web) |

## 7. Filtro doppioni

Lancia un subagent `general-purpose` con solo la lista grezza. Gli chiedi di leggere `docs/STATO.md`,
`docs/ROADMAP.md`, `TODO.md` e le prime voci di `CHANGELOG.md`, e di restituire **solo** una tabella
idea → esito, senza riassumere i file:

- `nuova`;
- `già in pipeline` (file e voce);
- `parziale` (voce esistente e cosa aggiunge l'idea);
- `già fatta` (versione del CHANGELOG o prova nel codice).

## 8. Report

In chat, conciso: le idee `nuova` e `parziale`, raggruppate per tipo (bug, miglioramenti, novità) e ordinate per
valore rispetto allo sforzo, con dove e perché in una riga. Per le parziali, cita la voce esistente. In fondo una
riga: quante idee sono state scartate e per quale esito.

## 9. Scelta e scrittura

- Chiedi con AskUserQuestion (multiSelect) quali idee portare in `TODO.md`. Senza scelta non scrivere nulla.
- Scrivile rispettando l'intestazione di `TODO.md`: bug e debiti in «Bug e debiti visti», idee una riga in
  «Idee» (al massimo 5: se si sfora, chiedi quale togliere). Le parziali si aggiungono alla voce esistente.
- Commit sul ramo `feat/` corrente (mai su `master`) solo con l'ok dell'utente, con la riga `Co-Authored-By`
  della sessione. Niente push.
