#!/usr/bin/env bash
# Contact sheet of every rendered clip: one row per id (start, mid, end), from out/tmp/<id>/ (run render.sh first).
#   tools/contact.sh [out.png]   (default out/contact-sheet.png)
set -euo pipefail
cd "$(dirname "$0")/.."
out=${1:-out/contact-sheet.png}
specs=()
for f in exercises/*.gd; do
  id=$(basename "$f" .gd); [ "$id" = base ] && continue
  [ -d "out/tmp/$id" ] || continue
  keys=$(/opt/homebrew/bin/godot --headless --path . -- "$id" --info 2>/dev/null | sed -n 's/.*KEYS=\([0-9,]*\).*/\1/p')
  specs+=("$id:${keys//,/:}")
done
TILE=${TILE:-240} tools/sheet.sh "$out" "${specs[@]}"
