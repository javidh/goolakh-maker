#!/usr/bin/env bash
# Preview frames of one clip as a sheet: tools/preview.sh <id> <frame> [frame ...] -> out/tmp/<id>-preview.png
set -euo pipefail
cd "$(dirname "$0")/.."
id=$1; shift
d=out/tmp/$id; rm -rf "$d"; mkdir -p "$d"
max=0; for f in "$@"; do (( f > max )) && max=$f; done
/opt/homebrew/bin/godot --path . --write-movie "$d/f.png" --fixed-fps 24 --quit-after $((max + 1)) -- "$id" 2>&1 | grep -E "WARN|ERROR|SCRIPT" | sort | uniq -c | head -20 || true
ins=(); fl=""; i=0
for f in "$@"; do ins+=(-i "$(printf "$d/f%08d.png" "$f")"); fl+="[$i]"; i=$((i+1)); done
if (( $# > 1 )); then
  /opt/homebrew/bin/ffmpeg -v error -y "${ins[@]}" -filter_complex "${fl}hstack=inputs=$#,scale=$((540*$#)):-1" "out/tmp/$id-preview.png"
else cp "$(printf "$d/f%08d.png" "$1")" "out/tmp/$id-preview.png"; fi
echo "out/tmp/$id-preview.png"
