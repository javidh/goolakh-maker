#!/usr/bin/env bash
# Start the Mac copy (D-003): scripts/serve.py on 127.0.0.1:8770 in the background (idempotent), check the local
# whisper-server on :8178 (voice notes; typing works without it), and expose :8770 tailnet-only at
# https://<mac>.ts.net:8444 with `tailscale serve`. Leaves the other tailscale serve entries (:443, :8443) alone.
# Logs: .logs/serve.log. Usage: scripts/up.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT=8770
HTTPS_PORT=8444
WPORT=8178
LOGS="$ROOT/.logs"
mkdir -p "$LOGS"
up() { curl -s -o /dev/null -m 2 "http://127.0.0.1:$1/"; }

if up "$WPORT"; then echo "up: whisper-server on :$WPORT"; else echo "up: whisper-server NOT on :$WPORT (voice notes will queue text only; start it as P-001's scripts/playtest-up.sh does)" >&2; fi

if up "$PORT"; then
  echo "up: something already serves :$PORT (left as is)"
else
  nohup python3 "$ROOT/scripts/serve.py" "$PORT" >>"$LOGS/serve.log" 2>&1 &
  echo "up: started serve.py (pid $!) on :$PORT, log $LOGS/serve.log"
  for _ in $(seq 1 20); do up "$PORT" && break; sleep 0.25; done
  up "$PORT" || { echo "up: serve.py did not come up; see $LOGS/serve.log" >&2; exit 1; }
fi

if tailscale serve status 2>/dev/null | grep -q ":$HTTPS_PORT"; then
  echo "up: tailscale serve already has :$HTTPS_PORT"
else
  tailscale serve --bg --https="$HTTPS_PORT" "http://127.0.0.1:$PORT"
fi
tailscale serve status
