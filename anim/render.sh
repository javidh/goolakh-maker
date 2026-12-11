#!/usr/bin/env bash
# Render exercise clips per contract/ANIM.md.
#   anim/render.sh                 every exercise in anim/exercises/ (except base.gd)
#   anim/render.sh goblet-squat    just these ids
# Writes anim/out/<id>.mp4, anim/out/<id>.jpg and merges the entry into anim/out/manifest.json.
# Godot opens a small window while it renders (Movie Maker needs a GPU; it cannot run --headless).
set -euo pipefail
cd "$(dirname "$0")"
GODOT=${GODOT:-/opt/homebrew/bin/godot}
FFMPEG=${FFMPEG:-/opt/homebrew/bin/ffmpeg}
MAX_MP4=400000
MAX_JPG=60000

ids=("$@")
if [ ${#ids[@]} -eq 0 ]; then
  for f in exercises/*.gd; do b=$(basename "$f" .gd); [ "$b" = base ] || ids+=("$b"); done
fi
mkdir -p out/tmp
"$GODOT" --headless --path . --import >/dev/null 2>&1 || true

for id in "${ids[@]}"; do
  # contract/ANIM.md: only briefs the coach approved in plan/anim-review.md are rendered
  # a brief changed after review ("Needs coach re-approval") or a new one ("Needs coach review") renders for review
  # but stays approved: false until plan/anim-review.md says "<id>: approved"
  pending=0
  if ! grep -qx "$id: approved" ../plan/anim-review.md 2>/dev/null; then
    grep -q "Needs coach re-approval\|Needs coach review" "briefs/$id.md" 2>/dev/null && pending=1; fi
  if ! grep -qx "$id: approved" ../plan/anim-review.md 2>/dev/null && [ $pending = 0 ]; then
    echo "$id: brief not approved in plan/anim-review.md, skipped" >&2; continue; fi
  info=$("$GODOT" --headless --path . -- "$id" --info 2>&1 | grep '^FRAMES=' || true)
  [ -n "$info" ] || { echo "$id: no exercise script (anim/exercises/$id.gd)" >&2; exit 1; }
  frames=$(sed 's/.*FRAMES=\([0-9]*\).*/\1/' <<<"$info")
  seconds=$(sed 's/.*SECONDS=\([0-9.]*\).*/\1/' <<<"$info")
  view=$(sed 's/.*VIEW=\([a-z-]*\).*/\1/' <<<"$info")
  d=out/tmp/$id; rm -rf "$d"; mkdir -p "$d"
  echo "$id: $frames frames ($seconds s loop, $view view)"
  log=$("$GODOT" --path . --write-movie "$d/f.png" --fixed-fps 24 --quit-after "$frames" -- "$id" 2>&1)
  if grep -q "WARN\|SCRIPT ERROR" <<<"$log"; then grep "WARN\|SCRIPT ERROR" <<<"$log" | sort | uniq -c | head >&2; fi
  # contract: first frame = last frame (both fall in a hold, so the repeat at the seam is invisible)
  n=$frames
  for crf in 18 20 22 24 26 28 30; do
    "$FFMPEG" -v error -y -framerate 24 -i "$d/f%08d.png" -frames:v "$n" \
      -vf "scale=720:720:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -tune animation -crf "$crf" \
      -movflags +faststart -an "out/$id.mp4"
    size=$(stat -f %z "out/$id.mp4")
    [ "$size" -le "$MAX_MP4" ] && break
  done
  for q in 3 4 5 6 8 10; do
    "$FFMPEG" -v error -y -i "$d/f00000000.png" -vf "scale=720:720:flags=lanczos" -q:v "$q" "out/$id.jpg"
    [ "$(stat -f %z "out/$id.jpg")" -le "$MAX_JPG" ] && break
  done
  secs=$(python3 -c "print(round($n / 24, 2))")
  approved=$([ $pending = 0 ] && echo 1 || echo 0)
  python3 - "$id" "$secs" "$view" "$approved" <<'EOF'
import json, sys, os
id_, secs, view = sys.argv[1], float(sys.argv[2]), sys.argv[3]
ex = next(e for e in json.load(open("../plan/plan.json"))["exercises"] if e["id"] == id_)
p = "out/manifest.json"
m = json.load(open(p)) if os.path.exists(p) else {"version": 1, "clips": {}}
m["clips"][id_] = {"mp4": f"{id_}.mp4", "poster": f"{id_}.jpg", "seconds": secs, "view": view,
                   "muscles": {"primary": ex.get("primary", []), "secondary": ex.get("secondary", [])},
                   "approved": sys.argv[4] == "1"}
m["clips"] = dict(sorted(m["clips"].items()))
json.dump(m, open(p, "w"), indent=2)
open(p, "a").write("\n")
EOF
  echo "  out/$id.mp4 $(stat -f %z "out/$id.mp4") B (crf $crf), out/$id.jpg $(stat -f %z "out/$id.jpg") B"
done
