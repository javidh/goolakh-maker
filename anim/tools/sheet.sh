#!/usr/bin/env bash
# Contact sheet (one row per clip: start, mid, end; this ffmpeg has no drawtext, so no labels) from rendered frames (run render.sh first; frames stay in out/tmp/<id>/).
#   tools/sheet.sh out.png id:start:mid:end [id:start:mid:end ...]   (frame numbers, 24 fps)
set -euo pipefail
cd "$(dirname "$0")/.."
out=$1; shift
FF=/opt/homebrew/bin/ffmpeg
rows=()
for spec in "$@"; do
  IFS=: read -r id a b c <<<"$spec"
  ins=(); i=0; fl=""
  for f in $a $b $c; do ins+=(-i "$(printf "out/tmp/%s/f%08d.png" "$id" "$f")"); done
  for lbl in start mid end; do
    fl+="[$i]scale=${TILE:-480}:${TILE:-480}:flags=lanczos[v$i];"
    i=$((i+1))
  done
  "$FF" -v error -y "${ins[@]}" -filter_complex "${fl}[v0][v1][v2]hstack=inputs=3" "out/tmp/row-$id.png"
  rows+=(-i "out/tmp/row-$id.png")
done
"$FF" -v error -y "${rows[@]}" -filter_complex "vstack=inputs=$#" "$out"
echo "$out"
