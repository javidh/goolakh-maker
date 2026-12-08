#!/bin/bash
# Doc rot check.
# 1. Backticked file paths in PROJECT.md / AGENTS.md that no longer exist.
# 2. "Last verified: YYYY-MM-DD" stamps older than MAX_AGE_DAYS.
# Usage: doccheck.sh [--short]   (--short prints one line, for the SessionStart hook)
MAX_AGE_DAYS=30
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/..}" || exit 0

problems=()

for doc in PROJECT.md AGENTS.md; do
  [ -f "$doc" ] || continue
  # Backticked tokens with no spaces that look like paths: contain "/" or end in a file extension.
  while IFS= read -r tok; do
    case "$tok" in
      http*|*'<'*|*'{{'*|-*|@*|D-[0-9]*|P-[0-9]*) continue ;;
    esac
    p="${tok/#\~/$HOME}"
    p="${p%%:*}"           # strip :line suffixes like file.cpp:42
    p="${p%/}"
    [ -e "$p" ] || problems+=("$doc: missing path \`$tok\`")
  done < <(grep -oE '`[^` ]+`' "$doc" | tr -d '`' | grep -E '(/|\.[A-Za-z0-9]{1,5}$)' | sort -u)
done

if [ -f PROJECT.md ]; then
  now=$(date +%s)
  while IFS= read -r d; do
    t=$(date -j -f %Y-%m-%d "$d" +%s 2>/dev/null || date -d "$d" +%s 2>/dev/null) || continue
    age=$(( (now - t) / 86400 ))
    [ "$age" -gt "$MAX_AGE_DAYS" ] && problems+=("PROJECT.md: 'Last verified' stamp is $age days old ($d); re-verify it")
  done < <(grep -oE 'Last verified: [0-9]{4}-[0-9]{2}-[0-9]{2}' PROJECT.md | awk '{print $3}')
fi

if [ ${#problems[@]} -eq 0 ]; then
  echo "doccheck: OK"
elif [ "$1" = "--short" ]; then
  echo "doccheck: ${#problems[@]} problem(s): ${problems[0]}$([ ${#problems[@]} -gt 1 ] && echo ' (run scripts/doccheck.sh for all)')"
else
  echo "doccheck: ${#problems[@]} problem(s):"
  printf '  - %s\n' "${problems[@]}"
  exit 1
fi
exit 0
