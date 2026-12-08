#!/bin/bash
# SessionStart hook: print PROJECT.md sections 0-2, recent commits, and the doc check result.
# Plain stdout from a SessionStart hook is added to Claude's context.
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/..}" || exit 0
[ -f PROJECT.md ] || { echo "No PROJECT.md in this project."; exit 0; }

echo "Project context (from PROJECT.md, sections 0-2):"
sed '/^## 3\./q' PROJECT.md | sed '$d' | head -c 8000
echo
if git rev-parse --is-inside-work-tree >/dev/null 2>&1 && git log -1 >/dev/null 2>&1; then
  echo "Recent commits:"
  git log --oneline -5
  echo
fi
bash scripts/doccheck.sh --short
exit 0
