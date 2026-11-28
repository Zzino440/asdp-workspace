#!/bin/bash
# Avvio delle sessioni cloud di Claude Code (sul PC non fa nulla): dipendenze pnpm, poi Docker e
# Supabase locale in background, così typecheck, lint, test e test RLS (pgTAP) funzionano.
# Supabase non blocca l'avvio della sessione: stato e log in /tmp/asdp-supabase.log.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# Dipendenze: solo se package.json, il lockfile o questo script sono cambiati.
hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  pnpm install
  sha256sum .claude/hooks/session-start.sh package.json pnpm-lock.yaml > "$hashes" || rm -f "$hashes"
fi

# Docker e Supabase locale, staccati dalla sessione. Se già attivi non fa nulla; se le immagini
# non si scaricano (rete o limiti del registro) la sessione funziona lo stesso, senza database.
if command -v dockerd >/dev/null && ! pnpm exec supabase status >/dev/null 2>&1; then
  nohup setsid bash -c '
    log=/tmp/asdp-supabase.log
    docker info >/dev/null 2>&1 || (setsid dockerd >/tmp/dockerd.log 2>&1 &)
    for _ in $(seq 1 60); do docker info >/dev/null 2>&1 && break; sleep 1; done
    # I container già creati ripartono da soli con Docker: si riprova finché il database risponde.
    : >"$log"
    for _ in 1 2 3 4 5; do
      pnpm exec supabase status >/dev/null 2>&1 && break
      pnpm exec supabase start >>"$log" 2>&1 || sleep 10
    done
    if pnpm exec supabase status >/dev/null 2>&1; then
      # .env.local per pnpm dev/build contro il Supabase locale (non versionato).
      if [ ! -f .env.local ]; then
        eval "$(pnpm exec supabase status -o env 2>/dev/null | grep -E "^(API_URL|PUBLISHABLE_KEY)=")"
        printf "NEXT_PUBLIC_SUPABASE_URL=%s\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=%s\n" "$API_URL" "$PUBLISHABLE_KEY" > .env.local
      fi
      echo "SUPABASE PRONTO" >>"$log"
    else
      echo "SUPABASE NON AVVIATO" >>"$log"
    fi
  ' >/dev/null 2>&1 &
fi
