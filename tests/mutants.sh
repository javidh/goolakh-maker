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
  run=(node --test "$5"); [[ "$5" == *.py ]] && run=(python3 "$5")
  if "${run[@]}" >/dev/null 2>&1; then echo "SURVIVED: $4"; survived=1; else echo "killed:   $4"; fi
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
mut app/sw.js "if (r.status === 200) return c.put(key, r);" "" "updated clip never replaces the cached one" tests/unit/sw.test.mjs
mut app/sw.js "if (etag) h[\"If-None-Match\"] = etag;" "" "revalidation not conditional" tests/unit/sw.test.mjs
mut app/sw.js "if (checked[key]) return Promise.resolve();" "" "clip revalidated on every range request" tests/unit/sw.test.mjs
mut scripts/serve.py "if fresh:" "if False:" "serve.py never answers 304" tests/serve_test.py
mut app/js/store.js "weight: typeof x.weight === \"number\" ? x.weight / KG_PER_LB : x.weight" "weight: x.weight" "kg data not migrated" tests/unit/store.test.mjs
mut app/js/format.js "return bar ? 2.5 : 5;" "return 5;" "barbell steps 5 lb" tests/unit/format.test.mjs
mut app/js/progression.js "const step = weightStep(base.equipment, \"lb\");" "const step = increment;" "deload rounds to increment" tests/unit/progression.test.mjs
mut app/js/plan.js "throw new PlanError(\`plan version" "if (0) throw new PlanError(\`plan version" "v1 plan not explained" tests/unit/plan.test.mjs
mut app/js/muscles.js "if (!prim.includes(m) && !sec.includes(m)) sec.push(m);" "if (!sec.includes(m)) sec.push(m);" "secondary beats primary in the union" tests/unit/muscles.test.mjs
# D-010/D-011 places + free style (these modules were written test-first; the mutants guard the key rules)
mut app/js/places.js "if (it.alwaysPresent || !seen.has(it.id)) out.add(it.id);" "if (it.alwaysPresent) out.add(it.id);" "unseen items not available" tests/unit/places.test.mjs
mut app/js/places.js "(it.implies || []).forEach((x) => out.add(x));" "" "implies ignored" tests/unit/places.test.mjs
mut app/js/places.js "if (!n.some((x) => avail.has(x))) out.push(n[0]);" "if (!n.every((x) => avail.has(x))) out.push(n[0]);" "any-of treated as all-of" tests/unit/places.test.mjs
mut app/js/places.js "if (chosen) return" "if (false) return" "overrides ignored" tests/unit/places.test.mjs
mut app/js/places.js "if (alt && fits(alt, avail)) return" "if (alt) return" "first alternative even if it doesn't fit" tests/unit/places.test.mjs
mut app/js/places.js "const same = d.type === slot.type && !!d.perSide === !!slot.perSide;" "const same = d.type === slot.type;" "substitute keeps slot reps across perSide" tests/unit/places.test.mjs
mut app/js/freestyle.js "} else if (inGroup(g, ex.secondary || []) && recent) c.sets7 += n * 0.5;" "} else if (inGroup(g, ex.secondary || []) && recent) c.sets7 += n;" "secondary counts full" tests/unit/freestyle.test.mjs
mut app/js/freestyle.js "const recent = now - end <= 7 * 24 * H;" "const recent = true;" "fill counts sets older than 7 days" tests/unit/freestyle.test.mjs
mut app/js/freestyle.js "const ready = cands.filter((c) => c.readyAt <= now)" "const ready = cands.filter(() => true)" "recovery ignored" tests/unit/freestyle.test.mjs
mut app/js/freestyle.js "(a.last ?? -Infinity) - (b.last ?? -Infinity)" "(b.last ?? -Infinity) - (a.last ?? -Infinity)" "newest last hit first" tests/unit/freestyle.test.mjs
mut app/js/freestyle.js "((a.e.level || 1) > phaseNumber) - ((b.e.level || 1) > phaseNumber) ||" "" "levels above the phase not last" tests/unit/freestyle.test.mjs
# D-013 free style one move at a time + feedback auto-record (red first; the mutants keep the key rules guarded)
mut app/js/freestyle.js "const asEnded = live ? [...others, { ...live, endedAt: new Date(now).toISOString() }] : others;" "const asEnded = others;" "next move ignores the live session" tests/unit/freestyle.test.mjs
mut app/js/freestyle.js "find((x) => !inSession.has(x));" "find(() => true);" "next move repeats a move already done" tests/unit/freestyle.test.mjs
mut app/js/freestyle.js "const allRecovering = suggestGroup(plan, place, others, now).allRecovering;" "const allRecovering = suggestGroup(plan, place, asEnded, now).allRecovering;" "allRecovering counts the live session" tests/unit/freestyle.test.mjs
mut app/js/freestyle.js "x.muscles.includes(e.primary[0])" "e.primary.some((m) => x.muscles.includes(m))" "move listed under a later primary's group" tests/unit/freestyle.test.mjs
mut app/js/log.js "if (s.kind === \"free\") return \"choose\";" "" "free last set does not return to Choose" tests/unit/log-places.test.mjs
mut app/js/log.js "return withLive(out, { step: i });" "return withLive(out, { step: \"choose\" });" "One more set stays on Choose" tests/unit/log-places.test.mjs
mut app/js/log.js "return withLive(out, { step: \"choose\", restEndsAt: null });" "return withLive(out, { step: \"choose\" });" "Done with this move keeps a rest" tests/unit/log-places.test.mjs
# D-014 done list (written test-first)
mut app/js/log.js "const more = e.sets.length + 1 - plannedSets(plan, s, i);" "const more = 1;" "one more set after an early end asks for the rest" tests/unit/log-places.test.mjs
mut app/js/freestyle.js "all.slice(-max)" "all.slice(0, max)" "done list collapses to the oldest" tests/unit/freestyle.test.mjs
mut app/js/freestyle.js "const max = compact ? 2 : 3;" "const max = 3;" "done list ignores the compact viewport" tests/unit/freestyle.test.mjs
mut app/js/format.js "const same = loads.every((w) => w === loads[0]);" "const same = true;" "set summary hides differing weights" tests/unit/format.test.mjs
mut app/js/format.js "const loadOf = (set) => (set.weight ? set.weight : null);" "const loadOf = (set) => set.weight;" "set summary treats 0 as a load" tests/unit/format.test.mjs
mut app/js/feedback-rules.js "audioMs < 2000 ? \"close\" : \"ask\"" "audioMs < 20000 ? \"close\" : \"ask\"" "closing drops a real recording" tests/unit/feedback-rules.test.mjs
mut app/js/feedback-rules.js "|| audioMs >= 1000;" "|| audioMs > 0;" "Send enabled with no real audio" tests/unit/feedback-rules.test.mjs
mut app/js/feedback-rules.js "export const shouldAutoStop = (ms) => ms >= MAX_MS;" "export const shouldAutoStop = () => false;" "no auto-stop at 5:00" tests/unit/feedback-rules.test.mjs
mut app/js/freestyle.js "if (q.every((w) => pool.some((x) => x.startsWith(w)))) return r;" "if (q.some((w) => pool.some((x) => x.includes(w)))) return r;" "search not word-start / every word" tests/unit/freestyle.test.mjs
mut app/js/schedule.js "const n = completedPlan(sessions).length;" "const n = completed(sessions).length;" "free style advances the program" tests/unit/schedule.test.mjs
mut app/js/store.js "overrides: { ...overrides }" "overrides: {}" "old swaps lost in migration" tests/unit/store.test.mjs
mut app/js/store.js "  2: (d) => {" "  2: (d) => ({ ...d, schema: 3 }), 99: (d) => {" "no places migration" tests/unit/backup.test.mjs
mut app/js/log.js "if (s.kind === \"free\" || e.sets.length || e.status !== \"todo\") return e;" "if (s.kind === \"free\") return e;" "place change rewrites logged exercises" tests/unit/log-places.test.mjs
mut app/js/log.js "if (s.kind === \"free\") return { kind: \"ok\" };" "" "free style asks about unfinished exercises" tests/unit/log-places.test.mjs
mut app/js/log.js "entries: s.entries.filter((e) => s.kind !== \"free\" || e.sets.length)" "entries: s.entries" "free finish keeps empty exercises" tests/unit/log-places.test.mjs
mut app/js/plan.js "ex.has(a[a.length - 1]) && bodyweight(ex.get(a[a.length - 1]))" "ex.has(a[a.length - 1])" "app validator skips the bodyweight-end rule" tests/unit/plan.test.mjs
exit $survived
