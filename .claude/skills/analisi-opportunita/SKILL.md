---
name: analisi-opportunita
description: Analisi strategica di cosa aggiungere ad asdp-workspace - integrazioni con altre app, funzioni nuove di peso, idee prese da strumenti simili - partendo da dove l'app si ferma rispetto al framework ASDP e da ciò che è già deciso, per trovare quello che è sfuggito. Produce un documento da discutere (in breve, copertura del framework, idee con attrito, cosa, «preso da», sforzo e dipendenze, cosa sconsiglio, ordine e domande), senza modificare file. Usala quando l'utente dice "analisi delle integrazioni", "che integrazioni potrebbero servire", "funzioni nuove che migliorano l'app", "idee da app simili", "cosa mi sono perso", "ragioniamo su dove portare l'app", "/analisi-opportunita", o chiede in modo aperto dove far crescere l'app o cosa aggiungere di significativo, anche se non nomina la skill. Per bug e miglioramenti di una sezione c'è `idee-nuove`.
---

# Analisi delle opportunità

Scopo: idee **di peso che mancano**, cioè integrazioni, funzioni nuove, pezzi di framework senza casa nell'app.
Non bug né rifiniture (skill `idee-nuove`), non l'ordine di ciò che è già deciso (skill `resoconto-priorita`).

Differenza da `idee-nuove`: lì l'ideazione è isolata dalla pipeline e i doppioni si tolgono alla fine. Qui la
pipeline si legge **subito**, perché l'analisi si costruisce sopra le decisioni prese e deve dire in modo
esplicito cosa lascia fuori.

**Sola lettura**: nessun file modificato, nessun commit, nessuna scrittura su sistemi esterni (Tarko, GitLab,
Teams, cloud) finché Lorenzo non sceglie.

Argomento facoltativo: un tema (es. «integrazioni», «dopo la Fase 4», «per i PM»). Senza argomento, tutta l'app.

## 1. Cosa è già deciso (lista di esclusione)

Leggi `docs/STATO.md` (soprattutto «Decisioni prese»), `docs/ROADMAP.md` (anche «In attesa» e «Rimandate»),
`TODO.md`, `docs/ANALISI-*` (con i loro «Da non prendere») e le analisi precedenti che l'utente o la
conversazione indicano (documenti, thread). Tieni una lista: cosa è già proposto, deciso, scartato, bloccato e
da cosa (GDPR/DPIA, crediti API, decisioni col team, fornitori).

Una voce di quella lista non si ripropone. Si può **costruirci sopra**, dicendolo («si aggancia alla voce 7»).
Il motivo: Lorenzo conosce già la sua pipeline, e un'analisi che gliela ripete gli fa perdere tempo e nasconde
le poche idee davvero nuove.

## 2. Cosa copre davvero l'app

Dal codice, non dai documenti: tipi di documento (`supabase/migrations`, `src/lib/document-type.ts`), tabelle,
pagine in `src/app/(app)/`, tool in `src/lib/mcp/tools/`, integrazioni in `src/lib/` (GitLab, Microsoft,
Fathom, AI), «Chi è fonte di cosa» e i flussi di `docs/ARCHITETTURA.md`.

Annota anche ciò che c'è e **non viene sfruttato**: dati già raccolti (es. `document_events`), funzioni dello
stack non usate (Supabase Realtime, `pgvector`, `pg_cron`), connettori e MCP che l'utente ha già.

## 3. Dove si ferma rispetto al framework

È il passo che dà le idee migliori: l'app esiste per portare il framework ASDP, quindi ogni parte del framework
senza casa nell'app è un'opportunità già giustificata, non un'idea presa dal nulla. Leggi la Guida del framework
(`../delivery-tech/DST-ASDP-Guida-Framework.md`; se la cartella non è raggiungibile chiedila, e intanto usa
`src/content/guida/`) e confrontala con il passo 2, sezione per sezione. Cerca:

- fasi, template e artefatti di governance senza un posto nell'app;
- sezioni marcate «in costruzione» e decisioni (`decisions/DR-LOG.md`) ancora in bozza;
- metriche e promesse dei livelli di adozione che nessuno misura;
- prompt e script (`prompts/`, `sub-processes/`, `*.py`) che fanno a mano ciò che l'app potrebbe fare;
- passaggi in cui le persone escono dall'app (copia e incolla, Excel, mail) leggendo le `viste/` per ruolo.

Risultato: una tabella «parte del framework · nell'app · cosa manca».

## 4. Cosa fanno gli strumenti simili

Per ogni buco del passo 3, chiediti quale categoria di strumento lo risolve già e come: gestione dei requisiti
(baseline, impatto, tracciabilità), revisione e approvazione di documenti, gestione progetti e portafoglio,
test e UAT, registrazione delle riunioni, agenti che scrivono codice, wiki con AI. 2–4 ricerche web
(`mode: "standard"`) solo dove la memoria non basta o serve un fatto recente; nelle query niente nomi di
progetti, clienti o persone. Si prendono idee, non codice.

## 5. Idee

Tieni solo idee che reggono a tre domande: quale attrito concreto tolgono e a chi; cosa riusano di ciò che c'è
già; perché non sono nella lista del passo 1. Punta a 8–12 idee, raggruppate per tema. Per ognuna:

| Campo | Contenuto |
|---|---|
| Attrito | cosa succede oggi, con il riferimento (sezione della Guida, file, tabella) |
| Cosa | la funzione in concreto: pulsante, tipo di documento, tool MCP, skill; cosa riusa |
| Preso da | gli strumenti che fanno già qualcosa di simile |
| Sforzo | in giorni, tarato sulle versioni fatte (una MINOR media ≈ 1–2 giorni con Claude) |
| Dipendenze | blocchi veri: DPIA, crediti, decisioni col team, voci di roadmap, documenti del framework |

Per ogni idea decidi **dove** farla: nel plugin `asdp` (skill sopra l'MCP: poco costo, niente cloud, buona per
provare) o nell'app (vale per tutti, ma chiede cloud, segreti e spesso GDPR). Preferisci il plugin quando
l'utente è il PM e il risultato è un documento o una bozza.

Esempio di idea scritta bene (dall'analisi del 2026-12-02):

> **Baseline a ogni gate**
> - **Attrito**: «cosa avevamo approvato a marzo?» oggi si ricostruisce dalla cronologia di ogni singolo file.
>   Un'approvazione è un commit su un file, non una fotografia dell'insieme.
> - **Cosa**: quando un gate passa, l'app crea un tag sulla repo documenti (`baseline/I01-G1`) e un pacchetto con
>   indice, versione e hash di ogni documento, PDF, chi ha approvato e quando.
> - **Preso da**: le baseline di Jama e Polarion, i «release» di GitHub.
> - **Sforzo**: basso, 1 giorno. Tag API di GitLab ed export PDF esistono già.
> - **Dipendenze**: nessuna.

Ogni affermazione su ciò che manca va verificata con una ricerca nel codice («nessun tipo T6», «nessun uso di
Realtime»): niente «mi sembra che». Un'idea costruita su un buco che non c'è fa perdere fiducia in tutte le altre.

## 6. Cosa sconsigli

3–5 cose che verrebbe naturale proporre e che non convengono, con il motivo in una riga (terza fonte dei dati,
costo contro beneficio, vincoli GDPR, alternativa più economica tra le idee).

## 7. Documento

Scrivi un documento da discutere (Claude Doc se il connettore c'è, altrimenti un file `.md` fuori dalla repo),
in italiano, con questa struttura:

1. **In breve**: dove sta il buco in una frase, le tre idee che consigli con il perché, e cosa non ripeti
   (lista del passo 1, in una riga).
2. **Dove l'app si ferma oggi**: la tabella del passo 3.
3. **Le idee**: per gruppo, con i campi del passo 5. Alla prima scelta aggiungi «perché è la prima».
4. **Cosa sconsiglio**.
5. **Ordine che propongo**: una tabella con idea, valore, sforzo, dove (app o plugin), bloccata da; prima le
   idee senza blocchi e con più valore per giorno. Sotto, al massimo tre domande: solo quelle la cui risposta
   cambia l'ordine o la forma di un'idea, ognuna con la tua preferenza.

Stile: frasi brevi, numeri e nomi invece di aggettivi, riferimenti precisi (voce di roadmap, § della Guida,
tabella). In chat solo poche righe: il buco trovato, le tre idee consigliate, il link al documento.

## 8. Dopo la scelta

Solo quando Lorenzo sceglie: le idee decise vanno in `docs/ROADMAP.md` nella posizione che indica lui, quelle da
tenere d'occhio in `TODO.md` («Idee», una riga, al massimo 5: se si sfora chiedi quale togliere). Commit su un
ramo `feat/`, mai su `master`, con il suo ok. Niente codice prima.
