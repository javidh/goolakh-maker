#!/bin/bash
# Stop hook: if project files changed after PROJECT.md was last written, send Claude back
# (exit 2) to update section 2 "Resume here" and the Last verified stamp. Silent otherwise,
# so chat-only turns are never interrupted.
input=$(cat)
# Do not block twice in a row: if Claude is already continuing because of this hook, let it stop.
echo "$input" | grep -qE '"stop_hook_active"[[:space:]]*:[[:space:]]*true' && exit 0

cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/..}" || exit 0
[ -f PROJECT.md ] || exit 0

changed=$(find . -type f -newer PROJECT.md \
  -not -path './.git/*' -not -path './.claude/*' -not -path './build/*' \
  -not -path './.godot/*' -not -name 'DECISIONS.md' -not -name 'CHANGELOG.md' \
  -not -name '.DS_Store' 2>/dev/null | head -5)

if [ -n "$changed" ]; then
  echo "Project files changed after PROJECT.md was last updated:" >&2
  echo "$changed" | sed 's/^/  /' >&2
  echo "Before stopping: update PROJECT.md section 2 (Resume here: stopped at / left / next action / parked), section 9 (Scopes) if it exists, and the 'Last verified' stamp. Log any decision made this session in DECISIONS.md." >&2
  exit 2
fi
exit 0
