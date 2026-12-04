---
name: rilascio
description: Rilascia il ramo feat/ corrente di asdp-workspace - controlli, versione e CHANGELOG, commit, push del ramo, merge in master, migrazioni sul cloud di test se ce ne sono, tag, push di master e controllo del deploy su Vercel. Si lancia solo a mano con "/rilascio".
disable-model-invocation: true
---

# Rilascio del ramo corrente

Lanciare `/rilascio` è il via libera a tutto il giro: commit, push del ramo, merge in `master`, migrazioni sul
cloud di test, tag e push di `master` (che fa partire il deploy su Vercel). Si chiede all'utente solo nei casi
indicati qui sotto. Al primo errore ci si ferma e si dice dove: niente `--force`, niente `--no-verify`, niente
`git reset --hard`.

Regole di riferimento: `AGENTS.md` («Versions and changelog», «The Guida is part of every change», file di
lavoro) e l'intestazione di `docs/STATO.md`, `docs/ROADMAP.md`, `TODO.md`.

## 1. Punto di partenza

- `git branch --show-current`: deve iniziare con `feat/`. Su `master` o su un altro ramo ci si ferma.
- `git fetch`, `git status --short`, `git log --oneline master..HEAD`, `git diff --stat master...HEAD`.
- Leggi `docs/STATO.md`: stato del cloud (se è **spento** ci si ferma prima del merge: le migrazioni non si
  possono spingere), test che falliscono già per motivi noti.
- File da non committare (`.env*`, `supabase/.env`, `.claude/settings.local.json`, credenziali): se sono tra le
  modifiche, fermati e chiedi.

## 2. Controlli

In ordine, tutti: `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build`. Se il ramo tocca
`supabase/` e Supabase locale è acceso, anche `pnpm exec supabase migration up` e `pnpm exec supabase test db`;
un fallimento già annotato in `STATO.md` come noto non blocca, va solo riportato. Un controllo nuovo che fallisce
ferma il rilascio.

**Guida**: se il diff cambia schermate, etichette, flussi, permessi, stati, tipi di documento o tool MCP
(`src/app/`, `src/components/`, `src/lib/`, `supabase/migrations/`) e non tocca `src/content/guida/`, cerca nella
Guida le etichette toccate; se manca un aggiornamento, fermati e dillo.

## 3. Versione e CHANGELOG

- Se il ramo tocca solo documenti di lavoro e strumenti (`docs/`, `TODO.md`, `.claude/`, `AGENTS.md`), senza
  `src/`, `supabase/` o `package.json`: niente bump, niente voce di CHANGELOG e niente tag (passi 3 e 8 senza
  versione). Dillo nel resoconto.
- Confronta `version` di `package.json` sul ramo con quella di `master` e con `git tag`.
  - Uguale a `master` o già taggata: serve un bump. Scegli il livello con le regole di `AGENTS.md` (PATCH fix e
    testi, MINOR funzioni nuove o cambi incompatibili finché MAJOR è 0; nel dubbio il più basso) e dillo nel
    resoconto.
  - Già più alta di `master` e senza tag: va bene così.
- La prima voce di `CHANGELOG.md` deve essere questa versione, nel formato del file, con «Migrazioni e
  configurazione» se il ramo ha migrazioni e i test eseguiti (quelli del passo 2). Se manca o non copre tutti i
  commit di `master..HEAD`, scrivila o completala da commit e diff.

## 4. File di lavoro

Prima del merge (regola di `AGENTS.md`):

- `docs/ROADMAP.md` e `TODO.md`: le voci chiuse da questa versione (fatte e provate) si cancellano; quelle
  avanzate dicono in una riga cosa resta.
- `docs/STATO.md`: versione in `master`, il ramo non più «in corso», migrazioni nuove tra «Da fare sul cloud»
  finché non sono spinte. Le prove non fatte restano in «Da provare».

## 5. Commit e push del ramo

- Aggiungi i file per nome (non `git add -A` alla cieca: controlla prima `git status`). Messaggio in italiano,
  come i commit recenti, con le righe di attribuzione richieste dalla sessione.
- `git push -u origin <ramo>`.

## 6. Merge in master

- `git switch master`, `git pull --ff-only`.
- `git merge --no-ff <ramo> -m "Merge <ramo> in master (X.Y.Z)"`. Con conflitti: `git merge --abort`, torna sul
  ramo e riporta i file in conflitto.

## 7. Migrazioni sul cloud (prima del push di master)

Vercel fa il deploy da `master`: il codice nuovo non deve arrivare prima delle migrazioni che legge.

- `pnpm exec supabase db push --remote --dry-run`.
- Nessuna migrazione: salta al passo 8.
- Altrimenti leggi ogni file elencato. Se contiene `drop`, `truncate`, `delete from` o cambi di tipo su colonne
  con dati, mostralo e chiedi. Se no, `pnpm exec supabase db push --remote --yes`.
- Se il ramo cambia il blocco `[remotes.test]` di `supabase/config.toml`, chiedi prima di
  `pnpm exec supabase config push`.
- Se il CHANGELOG chiede un'azione dopo la migrazione (es. «Reindicizza da GitLab»), guarda sul cloud se serve
  (MCP Supabase, `execute_sql` in sola lettura, progetto `uirrkpvkrhuvbobthrna`) e riportalo.

## 8. STATO, tag e push di master

- Aggiorna `docs/STATO.md` su `master`: numero e ultima migrazione del cloud, «Da fare sul cloud» senza le
  migrazioni appena spinte, data dell'ultimo aggiornamento. Commit.
- `git tag -a X.Y.Z -m "X.Y.Z"` sull'ultimo commit di `master`.
- `git push origin master` e `git push origin X.Y.Z`.

## 9. Deploy su Vercel

- MCP Vercel `list_deployments` con `projectId` `prj_EXSnu1hQSKrCZYYjcPpOLDo6GYZr`, `teamId`
  `team_JrZrmmOJdQsgGH4Lg2vCfimm`, `target` production: il deploy deve avere lo SHA appena pushato.
- Aspetta che sia `READY` (attesa in background, non polling stretto). Se va in `ERROR`, leggi i log della build
  e riportali: non si tenta un fix dentro il rilascio.

## 10. Pulizia

- `git branch -d <ramo>`; se il ramo esiste su `origin`, `git push origin --delete <ramo>`. Se `-d` rifiuta,
  non forzare: riportalo.

## Resoconto

Poche righe: versione e tag, migrazioni spinte (o nessuna), deploy (URL e stato), controlli con l'esito, cosa
resta da fare a mano (variabili su Vercel, reindicizzazione, prove in «Da provare»).
