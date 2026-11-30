# Analisi dei Managed Agents: skill ASDP avviate dall'app

> Analisi del 2026-11-30 (Lorenzo Belli con Claude Code). Fonte: documentazione dei Claude Managed
> Agents (API in beta, intestazione `managed-agents-2026-04-01`) letta dalla skill `claude-api`,
> confrontata con `docs/ARCHITETTURA.md`, il server MCP dell'app (`src/app/api/mcp/`,
> `src/lib/mcp/`), `src/lib/prompts.ts` e le skill del plugin `asdp` in `dst-claude-skills`.
> **Nessuna prova fatta**: costi, tempi e qualità sono da misurare (passo 0). La voce da fare è in
> `docs/ROADMAP.md` (27).

## L'idea

Avviare dall'app la creazione e la modifica dei documenti ASDP (analisi, applicazione delle risposte
alle D[N], modifiche richieste…) con i Claude Managed Agents: le skill del plugin `asdp` stanno
nell'ambiente cloud di Anthropic e il run parte da un pulsante. Funzione facoltativa, accesa
dall'admin. Dubbio di partenza: nel cloud l'agente non ha il codice, che serve nelle evolutive.

`docs/ARCHITETTURA.md` la prevedeva già (milestone 4), con un disegno del 2026-11-20 che questa
analisi sostituisce: input caricati come file, output scaricati da `/mnt/session/outputs`, commit
fatto dall'app.

## Giudizio

- **Fattibile**: sì, senza infrastruttura nuova.
- **Approccio giusto**: sì per i run di skill lunghi e senza dialogo. No come sostituto di Claude
  Desktop e no per le azioni puntuali, dove basta una chiamata (come «Proponi con AI»).
- **Ne vale la pena**: per un perimetro stretto. Prima di costruire la funzione serve una prova
  che misuri costo, tempo e qualità. Con dati reali solo dopo la DPIA, come le funzioni AI della
  0.48.0.

## Decisioni di Lorenzo (2026-11-30)

- Per ora si registra soltanto: nessuna prova e nessun codice. L'organizzazione Anthropic Console
  c'è, i crediti API arrivano a breve; quando ci sono si parte dal passo 0.
- Prima versione: solo azioni senza dialogo (risposte D[N], modifiche richieste, esito del gate in
  sola lettura). Niente chat nell'app, niente codice nel cloud.
- I run nel cloud affiancano Claude Desktop con il plugin, che resta il canale principale: la
  decisione del 2026-11-25 non cambia.

## Fatti verificati

| Tema | Cosa risulta |
|---|---|
| Plugin | Nei Managed Agents il plugin non esiste come oggetto. Il plugin `asdp` è due cose, entrambe supportate: le skill (caricate con la Skills API e allegate all'agente) e il server MCP dell'app (dichiarato sull'agente, credenziale in un vault) |
| Skill | Già scritte per non fermarsi: le ambiguità di contenuto diventano D[N] nel documento, la skill chiede solo un parametro obbligatorio mancante. Nominano i tool MCP senza prefissi del client e lanciano `scripts/validate_output.py`, che nel sandbox gira (Python e file system ci sono) |
| MCP dell'app | `verifyToken` (`src/app/api/mcp/route.ts`) accetta qualunque JWT Supabase valido di un utente esistente: l'agente agisce come chi lancia il run, con la stessa RLS e le stesse regole di `saveDocument`, campi di approvazione compresi. Nessuna logica di permessi nuova |
| Messaggio iniziale | `src/lib/prompts.ts` (`answersPrompt`, `changesPrompt`, `reviewPrompt`, `stepPrompt`) produce già il testo: «Copia prompt» e il run nel cloud partono dalla stessa frase |
| Fine del run | Webhook firmati di Anthropic (`session.status_idled`, `session.status_terminated`) verso un indirizzo HTTPS pubblico: adatto a Vercel, senza connessioni da tenere aperte. Il webhook si registra solo dalla Console e porta solo gli id: lo stato si rilegge dalla sessione |
| Spesa | Tetto rigido in dollari per sessione (`budget`, solo alla creazione) e costo a listino in `usage.list_cost` |
| Codice | La risorsa repository è solo GitHub: il GitLab DST non si monta. Si può comunque dare il codice con `bash` nel sandbox e un token di sola lettura in vault (`environment_variable`, limitato a `git.dstech.info`) che scarica l'archivio dall'API GitLab, oppure con un sandbox self-hosted in rete DST |
| Interruttore | Lo schema c'è: `app_settings.ai_enabled` più la chiave in env (`src/lib/ai.ts`, Amministrazione → Impostazioni) |

## Critica

1. **Costo doppio.** I posti Claude sono già pagati; l'API si paga a consumo in più. Stima a
   spanne, non misurata: 1–5 $ a run con Opus 5.5, circa la metà con Sonnet 5.5. Non è il vero
   ostacolo, ma serve un tetto.
2. **Dialogo.** Fuori dai casi senza dialogo servirebbe una chat nell'app: sarebbe rifare Claude
   Desktop, peggio. Da non fare.
3. **GDPR.** I Managed Agents non sono idonei a Zero Data Retention, la cronologia di una sessione
   resta finché non la si cancella, l'inferenza si fissa solo su `us` o `global` (nessuna opzione
   UE). Va nella DPIA insieme alle funzioni AI attuali.
4. **Beta.** API in beta e un solo manutentore: più superficie da seguire.
5. **Qualità.** Le skill sono state valutate in Claude Code e Desktop; in un ambiente diverso vanno
   rimisurate. Gli evals in `dst-claude-skills` ci sono già.
6. **Si prova solo sul cloud.** Anthropic non raggiunge l'MCP su `127.0.0.1:4100`: serve il cloud
   di test o un tunnel.
7. **Priorità.** Oggi il collo di bottiglia non è il cloud: il team non è ancora a bordo (ROADMAP 3
   e 5) e manca la DPIA. Il vantaggio concreto: un clic invece di copia e incolla, nessun Claude
   Desktop da collegare per i passi standard, run visibili a tutti nel progetto.
8. **Codice.** Si può dare, ma i documenti che leggono codice (T2.4, T4.2, T4.3) li scrive il TL,
   che ha già Claude Code sul repo. Per la T1.4 di un'evolutiva nel cloud la mappa è la T2.4, con
   qualità più bassa che con il codice davanti; dove serve il codice vero l'agente lo segnala. In
   ogni caso il codice letto arriva ad Anthropic, come già oggi con Claude Code.

## Alternative scartate

| Alternativa | Perché no |
|---|---|
| Una chiamata all'API per ogni azione (AI SDK) | Giusta per le azioni puntuali; una skill con template e più documenti supera la durata di una funzione e non si riprende |
| Ciclo dell'agente scritto da noi su Vercel | Più codice da mantenere, skill da caricare a mano, stesso problema d'identità |
| Solo il ponte verso Claude Desktop (ROADMAP 5) | Costa poco e resta utile, ma non toglie collegamento e copia e incolla |

## Disegno

```
Pulsante nell'app (accanto a «Copia prompt»)
  → server action: interruttore admin + permesso con il client dell'utente
  → sessione: agente «asdp» (skill + MCP dell'app), vault con il token dell'utente,
    messaggio iniziale da src/lib/prompts.ts, tetto di spesa
  → riga skill_runs (stato, costo, chi, documento)
  → l'agente legge e salva dall'MCP come l'utente (commit normale, flusso 1)
  → webhook di Anthropic → aggiorna skill_runs → UI (Realtime)
```

- **Niente file avanti e indietro**: l'agente passa dall'MCP, quindi stesso livello di servizio,
  stessi permessi, stessi commit di Claude Desktop.
- **Identità**: il token di sessione dell'utente come `static_bearer` nel vault. Dura un'ora, basta
  per un run e non lascia segreti a lunga vita fuori dall'app. Se serviranno sessioni più lunghe:
  `mcp_oauth` con refresh e un consenso una tantum, come fa Claude Desktop.
- **Tool MCP ammessi**: elenco chiuso (lettura, `create_document`, `update_document`,
  `read_guide`); niente eliminazioni, file Teams, `create_project`. Su questi la policy è
  `always_allow`: il default dei tool MCP (`always_ask`) fermerebbe un run senza persona davanti.
- **Ambiente**: cloud di Anthropic, rete `limited` con `allow_mcp_servers`, ricerca e lettura web
  spente.
- **Agente e ambiente** si creano una volta e si tengono come file versionati (`ant apply`); a ogni
  run si crea solo la sessione.
- **Fine del run**: il messaggio finale si mostra nell'app. Se Claude chiede qualcosa: un campo
  «Rispondi» (un solo messaggio) oppure «Continua in Claude Desktop» con il prompt.
- **Mai approvazioni**: già garantito da `saveDocument` e dalle skill.
- **Webhook**: non ha un utente, quindi aggiorna `skill_runs` con la service role (regola dei
  webhook in `AGENTS.md`).

## Passi

### Passo 0 — prova tecnica, senza codice di prodotto

Serve: crediti API sull'organizzazione Anthropic Console, cloud di test acceso con PSW.

1. Script in `dst-claude-skills` che pubblica sulla Skills API una skill (`p1-3`), senza `evals/` e
   senza le cartelle `*-workspace`.
2. Agente e ambiente creati una volta, id salvati.
3. Script che prende il token di un utente di prova, crea vault e sessione con `answersPrompt` su un
   documento di PSW, segue gli eventi e stampa costo (`usage.list_cost`) e durata.
4. Stesso documento e stesse risposte da Claude Desktop, per confronto.

**Riuscita se**: il documento salvato passa `validate_output.py`; le D[N] con risposta sono
applicate come da contratto (traccia `→ risolto da D[N]`, tabella «Domande risolte») e quelle
aperte restano; il commit ha come autore l'utente; costo e tempo sono misurati. Le soglie si
decidono dopo i primi numeri.

### Passo 1 — funzione minima, solo se il passo 0 regge

Azioni senza dialogo: «Applica le risposte D[N]», «Applica le modifiche richieste», esito del gate
in sola lettura (è il primo passo di ROADMAP 7 fatto senza Claude Desktop).

- Migrazione: tabella `skill_runs` con RLS e pgTAP; in `app_settings` interruttore e tetto di spesa.
- `src/lib/agents/` (solo server): avvio e riallineamento di un run.
- `src/app/api/anthropic/webhook/route.ts`: firma verificata con l'SDK.
- Pulsante dove oggi ci sono i prompt da copiare; interruttore in Amministrazione → Impostazioni.
- Versione MINOR, CHANGELOG, ARCHITETTURA e STATO aggiornati.

### Passo 2 — creazione dei documenti

P1.3, T0.1, T1.4 di un progetto nuovo, T4.1. Pubblicazione di tutte le skill legata alla versione
del plugin (`projects.framework_version`).

### Passo 3 — codice, solo se l'uso lo chiede

Token GitLab di sola lettura in vault e archivio scaricato nel sandbox. Si decide con la DPIA.

## Verifica

- Passo 0: confronto tra il documento del cloud e quello di Claude Desktop, validatore, commit su
  GitLab, costo nella vista della sessione nella Console Anthropic.
- Passo 1: typecheck, lint, test, build, pgTAP su `skill_runs`; nel cloud di test un run completo
  su PSW con l'interruttore acceso, uno rifiutato con l'interruttore spento, uno fermato dal tetto.

## Da verificare alla prova

- Formato e limiti di una skill caricata con la Skills API (file ammessi, dimensione).
- Se GitLab accetta il token nell'intestazione per scaricare l'archivio (serve solo al passo 3: la
  sostituzione del segreto vale per intestazioni e corpo, non per la Basic auth codificata).
- Come distinguere nei commit un run del cloud da Claude Desktop (oggi entrambi `Via: mcp`).
