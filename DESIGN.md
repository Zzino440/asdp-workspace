---
name: ASDP Workspace
# Fonte: design system "ASDP Workspace" su Claude (https://claude.ai/artifact/H39pAx9J9V8EEgpoeHGu5B).
# I nomi dei colori sono quelli delle variabili CSS in src/app/globals.css (--<nome>).
colors:
  background: '#141218'
  foreground: '#e7e0e9'
  card: '#211f25'
  card-foreground: '#e7e0e9'
  popover: '#2b292f'
  popover-foreground: '#e7e0e9'
  primary: '#d0bcff'
  primary-foreground: '#37265e'
  secondary: '#4a4359'
  secondary-foreground: '#e9def9'
  muted: '#2b292f'
  muted-foreground: '#cac4d0'
  accent: '#36343a'
  accent-foreground: '#e7e0e9'
  destructive: '#ffb4ab'
  border: '#49454f'
  input: '#49454f'
  ring: '#d0bcff'
  chart-1: '#d0bcff'
  chart-2: '#ccc2dc'
  chart-3: '#efb8c8'
  chart-4: '#8dd8a1'
  chart-5: '#f5bf48'
  sidebar: '#1d1b21'
  sidebar-foreground: '#e7e0e9'
  sidebar-primary: '#d0bcff'
  sidebar-primary-foreground: '#37265e'
  sidebar-accent: '#2b292f'
  sidebar-accent-foreground: '#e7e0e9'
  sidebar-border: '#49454f'
  sidebar-ring: '#d0bcff'
  state-todo: '#36343b'
  state-todo-foreground: '#e6e0e9'
  state-todo-border: '#49454f'
  state-progress: '#004a77'
  state-progress-foreground: '#a8c7fa'
  state-progress-border: '#00639b'
  state-complete: '#534200'
  state-complete-foreground: '#ffe082'
  state-complete-border: '#f5bf48'
  state-approved: '#0f5223'
  state-approved-foreground: '#8dd8a1'
  state-approved-border: '#8dd8a1'
typography:
  display-lg:
    fontFamily: Roboto Flex
    fontSize: 57px
    fontWeight: '400'
    lineHeight: 64px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: Roboto Flex
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: 0px
  headline-md:
    fontFamily: Roboto Flex
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: 0px
  headline-sm:
    fontFamily: Roboto Flex
    fontSize: 24px
    fontWeight: '500'
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: Roboto Flex
    fontSize: 22px
    fontWeight: '500'
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: Roboto Flex
    fontSize: 16px
    fontWeight: '500'
    lineHeight: 24px
    letterSpacing: 0.15px
  title-sm:
    fontFamily: Roboto Flex
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: Roboto Flex
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0.5px
  body-md:
    fontFamily: Roboto Flex
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0.25px
  body-sm:
    fontFamily: Roboto Flex
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0.4px
  label-lg:
    fontFamily: Roboto Flex
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: Roboto Flex
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.5px
  label-sm:
    fontFamily: Roboto Flex
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.5px
  code-md:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0px
  code-sm:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.2px
# Solo --radius sta in globals.css; il resto della scala lo calcola @theme inline (radius × fattore).
rounded:
  DEFAULT: 1rem
  sm: 0.6rem
  md: 0.8rem
  lg: 1rem
  xl: 1.4rem
  2xl: 1.8rem
  3xl: 2.2rem
  4xl: 2.6rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-desktop: 1.5rem
  margin: 1.5rem
  margin-desktop: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Stile

ASDP Workspace è lo strumento con cui DST gestisce i progetti col framework ASDP: progetti,
interventi, documenti versionati su GitLab, approvazioni. L'interfaccia è tecnica, prevedibile
e discreta: si fa da parte per mostrare lo stato dei documenti, il prossimo passo e le scadenze.

Tema solo scuro, palette Material 3 dark, componenti shadcn/ui su Base UI e Tailwind 4. Vale il
componente stock più semplice; i valori vengono sempre dai token.

## Contenuti e tono

- Tutto in italiano, frase con iniziale maiuscola: "Invita utente", "Prossimo passo",
  "Ultimo commit", "Ruoli e permessi". Mai Title Case.
- Seconda persona quando l'utente deve agire ("Tocca a te", "Puoi anticipare"), altrimenti
  nominale e asciutto ("Scadenza", "Modificato da", "Repo documenti").
- Errori senza tecnicismi né colpe: "Qualcosa non ha funzionato", "Pagina non trovata".
- Pulsanti col verbo ("Scarica", "Rifiuta"). Niente punti esclamativi, niente emoji.
- Codici del framework come sono (T2.2, P1.3, I01, D[N]); codici e percorsi in `code-md`.

## Colori

### Superfici
Le superfici a livelli separano i piani; le ombre servono solo ai pannelli che galleggiano.
- `background`: pagina (livello 0).
- `card`: card, tabelle dentro card (livello 1).
- `popover` / `muted`: menu, dialog, sheet, hover di ghost e outline, voce di nav attiva (livello 2).
- `accent`: hover nelle liste e nei menu (livello 3).
- `sidebar` con `sidebar-foreground`: fondo della sidebar; `sidebar-accent` per hover e voce attiva,
  `sidebar-border` per il bordo.

### Testo
- `foreground` per il contenuto, `muted-foreground` per descrizioni, metadati, placeholder e voci
  di nav inattive. Entrambi superano 4.5:1 su ogni superficie.

### Azione ed errore
- `primary` con `primary-foreground`: azione principale della vista (una per vista), badge
  contatore, link, checkbox selezionata.
- `secondary` con `secondary-foreground`: azioni di supporto.
- Link di aiuto verso la Guida dentro liste e righe («Come si fa», «Cosa si fa»): `muted-foreground`
  sottolineato, `foreground` in hover. Non usano `primary`, che resta all'azione della vista.
- `destructive`: rosa chiaro, come testo e icona; come fondo solo al 10–20%.
- `ring`: focus (bordo `ring` più anello di 3px al 50%).

### Bordi
- `border` e `input` (#49454f) sono a 2.0:1 sul fondo, sotto il 3:1: non sono mai l'unico segnale
  di un controllo (label obbligatoria, focus visibile).

### Grafici
- `chart-1` … `chart-5` in ordine; `chart-4` e `chart-5` coincidono con Approvato e Completo.

### Stati dei documenti
Pillola (`rounded-full`, bordo 1px, `px-2 py-0.5`, `text-xs` peso 500) con la parola sempre scritta.

| Stato | Fondo | Testo | Bordo |
|---|---|---|---|
| Da fare | `state-todo` | `state-todo-foreground` | `state-todo-border` |
| In corso | `state-progress` | `state-progress-foreground` | `state-progress-border` |
| Completo (pronto per l'approvazione) | `state-complete` | `state-complete-foreground` | `state-complete-border` |
| Approvato | `state-approved` | `state-approved-foreground` | `state-approved-border` |

Stato sconosciuto: come Da fare. Nessuno stato: "—" in `muted-foreground`.

Nelle righe dense della Dashboard la pillola è sostituita da un'icona 16px nel colore `state-*-foreground` con la
parola scritta accanto in `muted-foreground` (vedi «Gruppo progetto della Dashboard»).

## Tipografia

- **Roboto Flex** (`--font-sans`) per l'interfaccia, **JetBrains Mono** (`--font-mono`) per percorsi,
  SHA, branch, versioni, codici. Entrambi da `next/font/google` in `src/app/layout.tsx`.
- Corrispondenze con le classi Tailwind usate nel codice: `body-md` = `text-sm` (testo di default),
  `body-sm`/`label-md` = `text-xs`, `label-lg` = pulsanti `text-sm font-medium`, `title-md` =
  `CardTitle` `text-base font-medium`, `headline-sm` = titolo di pagina `text-2xl`.
- `display-lg` e `headline-lg` solo per dashboard e panoramiche.

## Layout e spaziatura

- Griglia di 8px con sotto-griglia di 4px (`space-xs` … `space-xl`).
- Sidebar shadcn a sinistra, larga 256px, richiudibile a sole icone (48px) con il pulsante in alto o
  Ctrl/⌘+B; lo stato resta in un cookie. Il bordo destro si trascina (cursore `col-resize`, linea
  `sidebar-border` in hover) tra 200 e 420px, larghezza salvata nel browser; un clic sul bordo la apre
  o la chiude. Sotto i 768px diventa un pannello (Sheet) che si apre dallo
  stesso pulsante. In alto il logo (quadrato `primary` 28px con «AW») e il nome "ASDP Workspace"
  (`text-sm` semibold) con la versione in mono; in basso il menu utente.
- Barra in alto nell'area principale, alta 48px con `border-b`, che scorre con la pagina: pulsante
  della sidebar, percorso (Breadcrumb) fino al progetto o alla pagina della Guida, a destra «Cerca…
  Ctrl K».
- Area principale fluida con padding 32px (`p-8`, = `margin-desktop`).
- Densità medio-compatta: `space-sm` tra badge e azioni in linea, `space-md` nel corpo delle card,
  `space-lg` tra blocchi.

## Elevazione

- Livelli 0–1: nessuna ombra; card con anello di 1px in `foreground` al 10%.
- Menu, select, context menu, toolbar flottanti: `popover`, `rounded-lg`, `shadow-md` più anello
  `foreground` al 10%. Sheet e sottomenu: `shadow-lg`.

## Forme

- Raggio base `--radius` = 1rem.
- `rounded-lg` (1rem): pulsanti, input, textarea, alert, menu.
- `rounded-md` (0.8rem): voci della sidebar.
- `rounded-xl` (1.4rem): card.
- `rounded-4xl` (2.6rem): badge; `rounded-full`: badge di stato documento.
- Checkbox: 4px.

## Stati di interazione

- Hover: ghost e outline su `muted`; primary all'80%; righe di tabella su `muted` al 50%.
- Focus: bordo `ring` più anello di 3px in `ring` al 50%.
- Disabilitato: opacità 50%, niente puntatore. Pressione: il pulsante scende di 1px.
- Invalido (`aria-invalid`): bordo `destructive` più anello `destructive` al 20%.

## Iconografia

- lucide-react a tratto, 16px (`size-4`) accanto al testo, 12–14px nei pulsanti piccoli, colore
  ereditato.
- Navigazione: LayoutDashboard (Dashboard), Bell (Notifiche), FolderKanban (Progetti),
  CheckSquare (Approvazioni), BookOpen (Guida), Bug (Segnalazioni), Settings (Amministrazione).
- Nessun logo: il nome si scrive in testo semplice.

## Componenti

Fonte: `src/components/ui/` (shadcn su Base UI, senza `asChild`; per un link si usa `render`).

### Button
- Varianti: `default` (`primary`, hover all'80%), `outline` (bordo `border`, fondo `background`),
  `secondary`, `ghost`, `destructive` (`destructive` al 10%, hover 20%), `link` (`primary`,
  sottolineato in hover).
- Taglie: `default` h 32px `px-2.5`; `xs` h 24px; `sm` h 28px; `lg` h 36px; `icon` 32×32 e le
  varianti `icon-xs`/`icon-sm`/`icon-lg`. Testo `text-sm` peso 500, raggio `rounded-lg`.

### Badge
- h 20px, `px-2`, `text-xs` peso 500, `rounded-4xl`. Varianti `default` (contatori della sidebar,
  con `aria-label`), `secondary`, `outline`, `destructive`, `ghost`, `link`.

### DocumentStateBadge
- Vedi "Stati dei documenti".

### Card
- `card`, `rounded-xl`, anello `foreground` al 10%, padding 16px (`size="sm"`: 12px), testo
  `text-sm`. Header con titolo, descrizione (`muted-foreground`) e azione a destra (di norma lo
  stato del documento); footer con `border-t` e `muted` al 50%.

### Input e Textarea
- Input h 32px, `px-2.5`, `rounded-lg`, bordo `input`, fondo trasparente, `text-sm`,
  placeholder `muted-foreground`. Textarea alta almeno 64px, `py-2`, si allunga col contenuto.

### Checkbox
- 16×16px, raggio 4px, bordo `input`; selezionata: fondo e bordo `primary`, segno
  `primary-foreground` 14px.

### Alert
- `card`, bordo, `rounded-lg`, `px-2.5 py-2`, `text-sm`, icona 16px a sinistra; titolo peso 500,
  descrizione `muted-foreground`. Variante `destructive`: testo `destructive`.

### Table
- `text-sm`; intestazione h 40px, `px-2`, `foreground` peso 500, sticky su `background` con
  linea `border` sotto nelle liste lunghe; celle `p-2`, senza a capo; righe con `border-b` e hover
  `muted` al 50%. Celle vuote: "—"; SHA e percorsi in mono `muted-foreground`.

### Voce della sidebar
- `SidebarMenuButton` stock: h 32px, `rounded-md`, `text-sm`, icona 16px, gap 8px, testo
  `sidebar-foreground`; hover e attiva su `sidebar-accent`, l'attiva anche peso 500. A sidebar chiusa
  resta l'icona, con il nome in un Tooltip. Contatore a destra come Badge `default` (`primary`,
  `rounded-4xl`).
- Gruppi con etichetta `text-xs` `muted`: «Lavoro» (Dashboard, Notifiche, Approvazioni), «Progetti»
  (Tutti i progetti e sotto, rientrati, i progetti aperti dell'utente: al massimo 6, poi «e altri N»;
  una riga sola, nome troncato con i puntini e codice in mono `text-xs` `muted-foreground` sempre
  intero; l'elenco si chiude con la freccia accanto a «Tutti i progetti»), in fondo senza etichetta Guida,
  Segnalazioni e Amministrazione (le ultime due con contatore: risposte nuove, segnalazioni nuove). Dentro un progetto è attiva la sua voce, non «Tutti i progetti».
  Amministrazione ha le sue sezioni rientrate come i progetti, chiuse con la freccia (aperte da sole dentro
  una pagina di Amministrazione); il contatore va sulla sezione Segnalazioni, su Amministrazione a elenco chiuso.

### Menu utente
- In fondo alla sidebar: iniziali in un cerchio 32px su `sidebar-accent`, nome (peso 500) ed email
  (`text-xs` `muted-foreground`). Al clic, un DropdownMenu verso l'alto con Preferenze, Guida, Segnala un problema (apre il Dialog sulla pagina corrente) ed Esci.

### Ricerca rapida (Command)
- shadcn Command in un Dialog, aperta con Ctrl/⌘+K o con «Cerca…» nella barra in alto. Gruppi: Vai a,
  Progetti (codice in mono a destra), Guida e, se c'è del testo, «Cerca … nel testo della Guida».

### Stepper delle fasi
- Riga con le cinque fasi sopra la lista delle fasi, fissa sotto l'intestazione del progetto su `background`
  con `border-b`, così le righe che scorrono sotto non sembrano tagliate.
  Dice due cose: quanto è avanti ogni fase e dove si agisce.
- Ogni passo è un pulsante `rounded-lg` `px-2 py-1.5` `text-sm`, in colonna con gap 6px:
  - cerchio 24px col numero (bordo `border`; avviata: token `state-progress`; fase del Prossimo passo:
    `primary` pieno; completa: token `state-approved` con la spunta) e, a fianco, il nome della fase
    (va a capo, mai troncato);
  - barra 6px `rounded-full` su `muted`, riempita per documenti pronti/attesi: `state-approved-border`
    se completa, `primary` nella fase del Prossimo passo, altrimenti `state-progress-border`. Le barre
    affiancate fanno da linea del percorso;
  - riga `text-xs` `muted-foreground`: «N/M pronti» e al più un'etichetta: «Prossimo passo» (`primary`),
    «anticipabile» (fase con un passo che si può anticipare), «fase intervento» (con «· può avanzare»
    quando la fase è completa e si può passare alla successiva).
- Un solo passo su `muted` in `foreground` peso 500: la fase isolata se c'è, altrimenti la fase del Prossimo
  passo (senza, la fase dell'intervento). Le altre `muted-foreground`; hover su `muted`. La fase del Prossimo
  passo tiene sempre cerchio e barra `primary` e l'etichetta.
- Un clic isola la fase: nella lista resta solo lei, aperta (`aria-pressed`). Un secondo clic sulla stessa
  fase, o il pulsante ghost `sm` «Mostra tutte le fasi» sotto lo stepper, torna a tutte le fasi.

### Piano a barre (Percorso critico)
- Card `rounded-xl` a tutta larghezza. In cima una parte fissa (`sticky` sotto l'intestazione del progetto, su
  `card`), divisa da `border`: striscia degli interventi, catena critica (Badge `primary` in `font-mono` uniti da
  ChevronRight; Badge `outline` per un passo di un altro intervento), barra dei comandi, riga delle date. Sotto,
  la tabella dei passi e, fissa in fondo allo schermo (`sticky` su `card`, `border-t`), la barra di scorrimento
  orizzontale con la legenda `text-xs` `muted-foreground`: la barra propria della tabella è nascosta.
- Striscia degli interventi: un link `rounded-full` con bordo per intervento (codice `font-mono`, nome peso 500,
  Badge `secondary` della natura, scostamento `text-xs`, `destructive` se in ritardo); quello aperto ha bordo e
  anello `primary`. A destra l'aiuto «?». Sotto, in riga, i quattro dati dell'intervento (etichetta `text-xs`
  `muted-foreground`, valore peso 500) e la frase sui documenti in `text-xs`.
- Barra dei comandi: `outline` `icon-sm` − e + per lo zoom, `outline` `sm` «Tutto il piano» e «Oggi»; con
  durate non salvate, a destra, `ghost` «Ripristina» e «Salva piano».
- Tabella a quattro colonne (passo 18rem, durata 4.5rem, margine 6.5rem, asse del tempo largo giorni × scala).
  Le prime tre restano ferme (`sticky`, fondo opaco, bordo destro sulla terza) quando al calendario restano
  almeno 26rem; sotto scorrono con lui. La riga delle date sta nella parte fissa e segue lo scorrimento
  orizzontale. Fascia di gruppo su `muted` («Passi comuni», poi una per Feature). Ogni riga è un pulsante alto
  56px: hover `muted` al 50%, riga aperta su `accent` (`aria-expanded`).
- Il calendario si trascina (cursore `grab`, `grabbing` mentre si sposta); Ctrl/⌘ + rotella fa lo zoom.
- Asse in giorni lavorativi: la tacca `border` al 60% cade ogni 5, 10, 20, 40… giorni, la più fitta con almeno
  48px tra due tacche, etichettata con la data in `text-xs`. Scala da 2 a 40px al giorno, mai sotto quella di «Tutto il piano» (il calendario non è mai più stretto della
  vista); all'apertura tutto il
  piano se una settimana ha almeno 44px, altrimenti 10px al giorno con oggi in vista.
- Dettaglio del passo: sotto la riga aperta, su `background` con `border` sopra, largo quanto la parte visibile
  del piano. Quattro colonne da 1280px (`xl`), due da 768px: passo e stato; durata con − e + `outline`
  `icon-sm`, nota `text-xs` (`primary` se critico) e date dello sviluppo; date del passo; «Prima servono» e
  «Sblocca» con etichetta `text-xs` `muted-foreground`.
- Barra alta 20px `rounded-sm`: passo fatto `state-approved` con bordo `state-approved-border`; passo critico
  `primary`; passo con margine `secondary`; passo di un altro intervento solo bordo tratteggiato
  `muted-foreground`. Il margine è un riquadro tratteggiato `muted-foreground` alto 16px dopo la barra;
  l'attesa di un altro intervento una linea puntinata `muted-foreground`.
- Linee verticali: oggi 2px `foreground`; fine prevista 2px tratteggiata `destructive`; «Documenti pronti entro»
  2px puntinata `foreground` al 60%.
- Maniglia sul bordo destro delle barre modificabili: area 16×32px con cursore di ridimensionamento e un segno
  4×12px `rounded-full` (`primary-foreground` sulla barra critica, `foreground` sulle altre). La stessa durata
  si cambia da tastiera con i pulsanti `outline` `icon` − e + del dettaglio.
- «Critico» è sempre anche scritto (colonna Margine in `primary` peso 500): il colore da solo non basta.

### Gruppo progetto della Dashboard
- In cima tre riquadri in riga (`grid-cols-3`, gap 12px), a tutta larghezza: `card`, `rounded-lg`, `px-4 py-3`,
  etichetta `text-xs` `muted-foreground` e numero `text-2xl` peso 500. «Tocca a te», «Da approvare», «In attesa
  di altri». Solo «Da approvare» è un link (hover su `muted`): con un numero sopra lo zero ha fondo `primary` al
  10% e anello `primary` di 1px.
- Due colonne da 1280px (`xl`): a sinistra i gruppi, a destra una colonna larga 288px (18rem) con «In attesa di
  altri» e «Attività recente»; sotto, una colonna sola. Senza contenuto a destra i gruppi usano tutta la larghezza.
- Un gruppo per intervento con qualcosa da fare, senza riquadro né bordi, in colonna con gap 24px.
- Intestazione `px-2.5`: nome del progetto peso 500 (link al Percorso), codice e intervento in mono `text-xs`
  `muted-foreground`; a destra la barra delle fasi e «Fase N · nome» `text-xs` `muted-foreground`.
- Barra delle fasi: cinque segmenti `h-1 w-4 rounded-full` con gap 2px; fasi passate `state-approved-border`,
  fase attuale `primary`, le altre `muted`. Dice solo dove si è: l'avanzamento è nello Stepper delle fasi.
- Riga: tutta un link, `rounded-lg px-2.5 py-2 text-sm`, hover su `muted`. A sinistra l'icona di stato (vedi
  sotto), poi il titolo e, in `text-xs` `muted-foreground`, stato, «Arretrato» o «Puoi anticipare», fase (solo
  se diversa da quella dell'intervento), chi approva; Feature in mono accanto al titolo. A destra i contatori
  delle domande (`text-xs` con icona 14px: aperte in `foreground`, da correggere in `destructive`, da applicare
  in `primary`), la scadenza (`destructive` peso 500 se passata) e una freccia ChevronRight `muted-foreground`.
- Icona di stato 16px, con la parola sempre scritta accanto: CircleArrowRight `primary` (Prossimo passo, scritto
  in `primary`), CircleDashed `muted-foreground` (documento da creare), CircleDot `state-progress-foreground`
  (In corso), CircleCheck `state-complete-foreground` (Completo) o `state-approved-foreground` (Approvato),
  CircleAlert `destructive` con Badge `destructive` «Modifiche richieste». Sostituisce la pillola di stato solo
  in queste righe dense.
- Una sola riga in evidenza per gruppo, la prima: fondo `card`, titolo peso 500, dettagli su una seconda riga e,
  al posto della freccia, l'unico Button `default` `sm` del gruppo.
- In vista fino a tre righe; le altre in un `<details>` nativo con sommario `text-sm` `muted-foreground`
  «Altri N passi per te». Le righe con modifiche richieste o scadenza passata restano sempre fuori.
- Se il prossimo passo non è tra le righe, sotto l'intestazione una riga `text-sm` `muted-foreground` dice qual è
  e a chi tocca.
- Colonna destra: titoli di sezione `text-xs` `muted-foreground`; voci link `rounded-lg px-2.5 py-2`, hover su
  `muted`, con un cerchio 28px per le iniziali (`muted`, `text-xs` peso 500; bordo tratteggiato `border` e testo
  `muted-foreground` per un ruolo che nel team non ha nessuno) e tre righe: titolo `text-sm`, cosa succede o a
  chi tocca in `text-xs` `muted-foreground`, codice del progetto in mono con la barra delle fasi o il tempo
  trascorso.

### Menu (DropdownMenu, ContextMenu, Select)
- `popover`, `rounded-lg`, padding 4px, `shadow-md` più anello `foreground` al 10%.

### Scheda di una D risolta (Popover)
- Popover stock (`popover`, `rounded-lg`, `shadow-md` più anello `foreground` al 10%), largo 320px, padding 12px.
  Si apre passando sull'etichetta «Risolta · D[N]» nel testo; un clic la tiene aperta. Le righe del pannello
  «Risolte» non la usano: lì coprirebbe le righe vicine.
- Per ogni D: pallino 8px `state-approved-border`, «D[N] · Risolta» peso 500 e, a destra, la versione `text-xs`
  `muted-foreground`; poi «Domanda» e «Risposta» come etichette `text-xs` `muted-foreground` sopra il testo
  `text-sm` (la risposta peso 500).

### Altri componenti stock
- Dialog, Sheet, Popover, Switch, Toggle, ToggleGroup, Sonner, Label, Skeleton, Tooltip, Breadcrumb, Separator:
  shadcn senza modifiche di stile.
  Skeleton (`muted` che pulsa) sostituisce il testo «Caricamento…» dove il contenuto arriva in streaming.
