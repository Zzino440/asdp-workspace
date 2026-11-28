#!/bin/bash
# Docker e Supabase locale in una sessione cloud di Claude Code, solo su richiesta dell'utente
# (regole nel hook .claude/hooks/session-start.sh). Sul PC non fa nulla: lì Docker e Supabase si
# gestiscono a mano (AGENTS.md, tabella dei comandi). Esito in /tmp/asdp-supabase.log.
set -uo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  echo "Solo nelle sessioni cloud di Claude Code: sul PC usa pnpm exec supabase start." >&2
  exit 1
fi

cd "$(dirname "$0")/.."
log=/tmp/asdp-supabase.log
: >"$log"

# Docker: fino a due tentativi, il primo avvio a volte si chiude da solo.
for attempt in 1 2; do
  docker info >/dev/null 2>&1 && break
  pkill dockerd 2>/dev/null; sleep 2
  (setsid dockerd >/tmp/dockerd.log 2>&1 &)
  for _ in $(seq 1 90); do docker info >/dev/null 2>&1 && break; sleep 1; done
done
if ! docker info >/dev/null 2>&1; then
  echo "DOCKER NON AVVIATO (vedi /tmp/dockerd.log)" | tee -a "$log"
  echo "SUPABASE NON AVVIATO" | tee -a "$log"
  exit 1
fi

# Supabase: si riprova finché il database risponde (limiti di download del registro, avvio lento).
for _ in 1 2 3 4 5; do
  pnpm exec supabase status >/dev/null 2>&1 && break
  pnpm exec supabase start >>"$log" 2>&1 || sleep 10
done
if ! pnpm exec supabase status >/dev/null 2>&1; then
  echo "SUPABASE NON AVVIATO" | tee -a "$log"
  exit 1
fi

# .env.local per pnpm dev/build contro il Supabase locale (non versionato, solo se manca).
if [ ! -f .env.local ]; then
  eval "$(pnpm exec supabase status -o env 2>/dev/null | grep -E "^(API_URL|PUBLISHABLE_KEY)=")"
  printf "NEXT_PUBLIC_SUPABASE_URL=%s\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=%s\n" "$API_URL" "$PUBLISHABLE_KEY" > .env.local
fi
echo "SUPABASE PRONTO" | tee -a "$log"
