#!/usr/bin/env bash
# Rebuild anim/body/body.glb from MakeHuman/MPFB (D-009). Needs MPFB installed in anim/vendor/blender-user (README).
set -euo pipefail
cd "$(dirname "$0")/../.."
BLENDER_USER_RESOURCES="$PWD/anim/vendor/blender-user" "${BLENDER:-/opt/homebrew/bin/blender}" --background \
  --python anim/blender/build_body.py -- "$@"
