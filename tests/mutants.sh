#!/usr/bin/env bash
# Red check for code written before its tests (D-006): break one line per mutant, the named test file must fail,
# then restore. Usage: bash tests/mutants.sh   (exit 1 if a mutant survives)
set -uo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
survived=0
mut() { # file old new label testfile
  cp "$1" "$TMP/orig"
  python3 -c "import sys;p,a,b=sys.argv[1:4];s=open(p).read();assert a in s,'mutant target missing: '+a;open(p,'w').write(s.replace(a,b,1))" "$1" "$2" "$3" || { cp "$TMP/orig" "$1"; survived=1; return; }
  if node --test "$5" >/dev/null 2>&1; then echo "SURVIVED: $4"; survived=1; else echo "killed:   $4"; fi
  cp "$TMP/orig" "$1"
}
mut app/js/schedule.js "ph && Array.isArray(ph.rotation) && ph.rotation.length ? ph.rotation : plan.program.rotation" "plan.program.rotation" "schedule ignores phase rotation" tests/unit/schedule.test.mjs
mut app/js/schedule.js "own && !pos.finished ? (ph.fromWeek - 1) * plan.program.daysPerWeek : 0" "0" "phase rotation not restarted" tests/unit/schedule.test.mjs
mut app/js/schedule.js "Math.floor(n / daysPerWeek) + 1" "Math.floor(n / daysPerWeek)" "week off by one" tests/unit/schedule.test.mjs
mut app/js/progression.js "round(lastWeight + increment)" "lastWeight" "progression never adds increment" tests/unit/progression.test.mjs
mut app/js/progression.js "sets.length >= slot.sets && " "" "progression ignores missing sets" tests/unit/progression.test.mjs
mut app/js/progression.js "noneAtMin(last.sets) && noneAtMin(before.sets)" "noneAtMin(last.sets)" "deload after one bad session" tests/unit/progression.test.mjs
mut app/js/backup.js "schema: SCHEMA, data: state" "schema: SCHEMA, data: { ...state, sessions: [] }" "backup drops sessions" tests/unit/backup.test.mjs
mut app/js/backup.js "if (problems.length) return { ok: false, problems };" "" "restore skips validation" tests/unit/backup.test.mjs
mut app/js/store.js "while (v < SCHEMA)" "while (false)" "no migration" tests/unit/store.test.mjs
mut app/js/log.js "sets: [...e.sets, clean]" "sets: e.sets" "logSet loses the set" tests/unit/log.test.mjs
mut app/js/log.js "now - (s.live.lastLogAt || 0) < DOUBLE_TAP_MS" "false" "no double-tap guard" tests/unit/log.test.mjs
mut app/js/stats.js "set.weight > Math.max(...ew.map((s) => s.weight))" "set.weight >= Math.max(...ew.map((s) => s.weight))" "ties count as PRs" tests/unit/stats.test.mjs
mut app/js/stats.js "if (!earlier.length) return null;" "" "first session counts as PR" tests/unit/stats.test.mjs
mut app/js/feedback-queue.js "if (r.ok) { await store.del(it.id); sent++; }" "await store.del(it.id); sent++;" "queue deletes before a 200" tests/unit/feedback-queue.test.mjs
mut app/js/feedback-queue.js "const { id, type, ...rest } = it;" "const { id, type, ...rest } = it; rest.ts = 0;" "flush loses the original ts" tests/unit/feedback-queue.test.mjs
mut app/js/feedback-queue.js $'r = await tryCall(() => post({ ...rest, offline: true }));\n      }\n      if' $'r = await tryCall(() => post({ ...rest }));\n      }\n      if'  "flush without offline flag" tests/unit/feedback-queue.test.mjs
mut app/js/feedback-queue.js "if (!running) running" "running = null; if (!running) running" "concurrent flushes double-send" tests/unit/feedback-queue.test.mjs
mut app/js/clips.js "if (!c || !SAFE.test(c.mp4 || \"\") || !SAFE.test(c.poster || \"\")) continue;" "if (!c) continue;" "clips accept unsafe paths" tests/unit/clips.test.mjs
mut app/js/clips.js "if (!r.ok) return NO_CLIPS;" "" "404 manifest still parsed" tests/unit/clips.test.mjs
mut app/sw.js "status: 206" "status: 200" "sw answers ranges with 200" tests/unit/sw.test.mjs
mut app/sw.js "if (hit) return hit;" "" "clips not cache-first" tests/unit/sw.test.mjs
mut app/js/store.js "weight: typeof x.weight === \"number\" ? x.weight / KG_PER_LB : x.weight" "weight: x.weight" "kg data not migrated" tests/unit/store.test.mjs
mut app/js/format.js "return bar ? 2.5 : 5;" "return 5;" "barbell steps 5 lb" tests/unit/format.test.mjs
mut app/js/progression.js "const step = weightStep(base.equipment, \"lb\");" "const step = increment;" "deload rounds to increment" tests/unit/progression.test.mjs
mut app/js/plan.js "throw new PlanError(\`plan version" "if (0) throw new PlanError(\`plan version" "v1 plan not explained" tests/unit/plan.test.mjs
mut app/js/muscles.js "if (!prim.includes(m) && !sec.includes(m)) sec.push(m);" "if (!sec.includes(m)) sec.push(m);" "secondary beats primary in the union" tests/unit/muscles.test.mjs
exit $survived
