#!/usr/bin/env bash
# Tiny clip fixture for app tests (D-007): tests/fixtures/anim/{manifest.json, goblet-squat.mp4, goblet-squat.jpg}.
# Only goblet-squat has a clip (plank has none), like a partly rendered anim/out/. Usage: bash tests/fixtures/make-anim-fixture.sh
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)/anim"
mkdir -p "$D"
ffmpeg -loglevel error -y -f lavfi -i "testsrc=size=96x96:rate=24:duration=2" -c:v libx264 -pix_fmt yuv420p -profile:v baseline -movflags +faststart -an "$D/goblet-squat.mp4"
ffmpeg -loglevel error -y -f lavfi -i "color=c=0x20242B:size=96x96" -frames:v 1 -q:v 5 "$D/goblet-squat.jpg"
cat > "$D/manifest.json" <<'J'
{ "version": 1,
  "clips": { "goblet-squat": { "mp4": "goblet-squat.mp4", "poster": "goblet-squat.jpg", "seconds": 2.0, "view": "side" } } }
J
ls -la "$D"
