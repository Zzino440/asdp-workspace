#!/bin/bash
# Avvio delle sessioni cloud di Claude Code. Sul PC (Claude Code locale, terminale) non fa nulla.
# Nel cloud: dipendenze pnpm, poi le regole per Docker e Supabase, che si avviano solo su
# richiesta con scripts/cloud-supabase.sh. Quello che lo script stampa entra nel contesto della
# sessione: le regole valgono solo nel cloud e non toccano AGENTS.md.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# Dipendenze: solo se package.json, il lockfile o questo script sono cambiati.
hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  pnpm install >&2
  sha256sum .claude/hooks/session-start.sh package.json pnpm-lock.yaml > "$hashes" || rm -f "$hashes"
fi

if docker info >/dev/null 2>&1 && pnpm exec supabase status >/dev/null 2>&1; then
  state="Docker e Supabase locale sono ATTIVI (avviati su richiesta in questa sessione): si possono usare."
else
  state="Docker e Supabase locale NON sono attivi."
fi

cat <<MSG
Regole della sessione cloud (solo cloud, da .claude/hooks/session-start.sh):
- $state
- Docker e Supabase locale si avviano solo se l'utente lo chiede esplicitamente:
  \`bash scripts/cloud-supabase.sh\` in background (esito in /tmp/asdp-supabase.log, «SUPABASE PRONTO»
  o «SUPABASE NON AVVIATO»).
- Finché non sono attivi non usarli né avviarli di tua iniziativa: niente docker, supabase start,
  db reset, test db, migration up, né pnpm dev/build contro un database locale.
- Se un passo ne ha bisogno (test RLS pgTAP, prova di una migrazione, prova nel browser), dillo
  all'utente: cosa serve, cosa resta non verificato, e chiedi se avviarli. Nel resoconto finale
  indica come «non eseguiti» i passi saltati per questo.
- Senza database funzionano: pnpm exec next typegen (prima di tsc), pnpm exec tsc --noEmit,
  pnpm lint, pnpm test, pnpm build.
MSG
