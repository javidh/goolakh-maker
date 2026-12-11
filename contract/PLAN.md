# Contract: training plan data (D-002)

The only link between the coach (`plan/`) and the app (`app/`). The app reads `plan/plan.json` and never hard-codes an exercise, set, rep or tip. The coach never writes app code. A change here is the director's, then each owner adapts.

`plan/plan.json` (UTF-8, valid JSON):

```jsonc
{
  "version": 2,                         // bump when the shape changes (2: lb units, primary/secondary muscles, D-008)
  "minor": 1,                           // optional, default 0. Additive features an older app can ignore. 1: places + free style (D-011)
  "program": {
    "id": "beginner-full-body",
    "name": "string",                   // shown as the program title
    "summary": "string",                // 1–3 sentences, plain language
    "daysPerWeek": 3,
    "weeks": 12,
    "rotation": ["A", "B"],             // workout ids done in order, one per gym day; repeats
    "restDays": "string"                // advice, e.g. "at least one rest day between sessions"
  },
  "phases": [                           // cover weeks 1..program.weeks without gaps, in order
    { "id": "p1", "name": "string", "fromWeek": 1, "toWeek": 4,
      "goal": "string", "notes": ["string"],
      "rotation": ["1A", "1B"] }        // optional (D-005): workouts for this phase, in order; overrides program.rotation in these weeks
  ],
  "workouts": [
    { "id": "A", "name": "string", "minutes": 50,
      "warmup":   [ { "text": "string", "seconds": 300 } ],
      "exercises": [
        { "exerciseId": "goblet-squat",
          "sets": 3,
          "type": "reps",               // "reps" | "time"
          "reps": [8, 12],              // [min, max]; for "time": seconds [min, max]
          "restSeconds": 90,
          "start": "string",            // starting load advice in lb, e.g. "empty 45 lb bar" or "15–25 lb dumbbell"
          "perSide": false }            // optional (D-005): true = reps/seconds are per leg/arm
      ],
      "cooldown": [ { "text": "string", "seconds": 60 } ] }
  ],
  "exercises": [                        // every exerciseId above must exist here; ids are kebab-case, stable
    { "id": "goblet-squat", "name": "string",
      "primary": ["quads", "glutes"],   // muscles doing most of the work; ids from MUSCLES below (D-008)
      "secondary": ["adductors", "abs"],// helpers/stabilisers; same ids; no overlap with primary; may be empty
      "equipment": "dumbbell",          // "barbell" | "dumbbell" | "machine" | "cable" | "bodyweight" | "kettlebell" | "bench" | "other"
      "steps": ["string"],              // how to do it, 3–6 short imperative lines
      "cues": ["string"],               // 1–3 things to think about mid-set
      "mistakes": ["string"],           // 1–3 common beginner mistakes
      "easier": "exercise-id | null",   // swap if too hard / machine busy (must exist or be null)
      "harder": "exercise-id | null",
      "increment": 5,                   // lb added when progression says go up (US gym steps: dumbbells 5, plates 5 or 10 per bar)
      // minor >= 1 (D-011), required on every exercise then, forbidden before:
      "needs": ["barbell", "squat-rack"],   // ALL of these equipmentItems ids; an inner array = ANY ONE of them, e.g. [["dumbbells","kettlebells"]]; [] = bodyweight, fits every place
      "alternatives": ["leg-press", "split-squat"], // ordered best-first substitutes; each works one of this exercise's primary muscles; the LAST one is always bodyweight (needs [])
      "start": "string",                // starting-load text when no workout slot gives one (substitutes, free style)
      "defaults": { "sets": 3, "type": "reps", "reps": [8, 12], "restSeconds": 90, "perSide": false }, // prescription for free style and substitutes
      "kind": "compound",               // "compound" | "isolation"
      "level": 1,                       // 1 learn first · 2 after a few weeks · 3 experienced
      "aliases": ["squat"] }            // extra search words
  ],
  "equipmentItems": [                   // minor >= 1: the checklist a place ticks
    { "id": "adjustable-bench", "name": "Adjustable bench", "icon": "bench", // icon: one of the exercise equipment categories (eq-* icon)
      "group": "racks-benches", "hint": "Tilts up for incline work.",       // optional
      "implies": ["bench"],             // optional: ticking this also makes these available
      "alwaysPresent": false }          // optional, default false (no item in the real plan sets it)
  ],
  "muscleGroups": [                     // minor >= 1: free-style groups, in display order; every MUSCLES id in exactly one group
    { "id": "legs", "name": "Legs", "muscles": ["quads", "adductors", "calves"],
      "recoveryHours": 72,              // don't suggest again sooner than this after it was trained
      "weeklySets": 12 }                // target hard sets in 7 days, for ranking
  ],
  "freestyle": {                        // minor >= 1
    "exercisesPerGroup": [2, 4],        // [preselect, max preselect]
    "warmup": [ { "text": "string", "seconds": 300 } ], "cooldown": [ { "text": "string", "seconds": 120 } ],
    "notes": ["string"] },
  "progression": {
    "rule": "string",                   // the rule in plain language (double progression etc.)
    "deload": "string",                 // what to do after stalls or missed weeks
    "missedSession": "string"
  },
  "tips": [ { "title": "string", "text": "string" } ]   // safety, food, sleep, gym etiquette; short
}
```

Units: lb (US system, D-008), seconds. The app may show kg as a user option; the plan is always lb.

MUSCLES (fixed ids, D-008; the animator's body has one mesh per id):
`chest`, `front-delts`, `side-delts`, `rear-delts`, `biceps`, `triceps`, `forearms`, `traps`, `lats`, `upper-back`, `lower-back`, `abs`, `obliques`, `glutes`, `quads`, `hamstrings`, `adductors`, `calves`. All user-facing text in plain English, second person, short.
Fixture for app tests: `contract/fixtures/plan.min.json` (2 exercises, 1 workout); the real plan must also validate.
Validator: `node contract/validate.mjs <file>` (exit 0 = valid; prints each problem).

## Places and free style (minor 1, D-011)

Household things (floor, wall, a sturdy chair, step or stair, a solid door frame, a towel) are assumed everywhere and are not equipment items: an exercise that needs only those has `needs: []`. Validator guarantees: every `alternatives` list ends with a bodyweight exercise, and every muscle group has a bodyweight exercise, so a place with nothing ticked still resolves every slot and offers every group.

**Available items** at a place = ticked ids ∪ `implies` of ticked ids (one level) ∪ items with `alwaysPresent` ∪ ids the place hasn't seen yet (ui/places.md). **Fits(ex)** = every entry of `ex.needs` is available (an inner array: at least one of its ids is).

**Resolve a workout slot** (pure): planned exercise if it fits; else the first entry of its `alternatives` that fits; no chaining. Prescription of a substitute: `sets` and `restSeconds` from the slot; `type`, `reps`, `perSide` from the slot if the substitute's `defaults` have the same `type` and `perSide` (missing = false), otherwise from the substitute's `defaults`; start text = the substitute's `start`. Progression and history are keyed by the exercise actually done.

**Suggested muscle group** (pure function of completed sessions, plan, place, now):
1. Credit: for every completed session (plan or free style) and every exercise in it with ≥ 1 logged set, for each group G: if the exercise's `primary` has a muscle of G, G gets `n` sets (n = logged sets) and that session's `endedAt` counts as G's last hit; else if its `secondary` has a muscle of G, G gets `n × 0.5` sets (no last hit).
2. `sets7(G)` = credits from sessions with `endedAt` in the last 7 × 24 h. `fill(G) = sets7(G) / G.weeklySets`. `last(G)` = latest primary hit, or never.
3. Candidates = groups with at least one exercise that fits the place and has a primary muscle in G (always all groups, by the bodyweight guarantee, but check).
4. `ready(G)` = never trained, or `now − last(G) ≥ G.recoveryHours`.
5. Rank candidates: ready before not ready. Ready: lowest `fill` first, then oldest `last` (never = oldest), then `muscleGroups` order. Not ready: soonest `last + recoveryHours` first.
6. Suggestion = rank 1. If no candidate is ready, still suggest rank 1 and flag `allRecovering` (UI may say a walk or rest day is a fine choice).

**Exercise list for a group** G at a place: exercises with a primary muscle in G that fit, sorted by (level > current phase number ? 1 : 0), compound before isolation, `level` ascending, then file order; phase number = index of the current phase + 1 (1 with no history). **Preselect**: take the first; then walk the list adding an exercise whose primary adds a muscle of G not yet covered, until `exercisesPerGroup[1]`; if fewer than `exercisesPerGroup[0]`, fill from the top of the list. Free-style sets, reps, rest come from each exercise's `defaults`; warm-up and cool-down from `freestyle.warmup` / `freestyle.cooldown`. **Search** matches, case-insensitive, `name`, `aliases`, muscle ids and names, and equipment item names.

Fixture with these fields: `contract/fixtures/plan.places.json` (9 exercises, 3 groups).
