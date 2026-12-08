# Contract: training plan data (D-002)

The only link between the coach (`plan/`) and the app (`app/`). The app reads `plan/plan.json` and never hard-codes an exercise, set, rep or tip. The coach never writes app code. A change here is the director's, then each owner adapts.

`plan/plan.json` (UTF-8, valid JSON):

```jsonc
{
  "version": 1,                         // bump when the shape changes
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
          "start": "string",            // starting load advice, e.g. "empty bar" or "8–12 kg dumbbell"
          "perSide": false }            // optional (D-005): true = reps/seconds are per leg/arm
      ],
      "cooldown": [ { "text": "string", "seconds": 60 } ] }
  ],
  "exercises": [                        // every exerciseId above must exist here; ids are kebab-case, stable
    { "id": "goblet-squat", "name": "string",
      "muscles": ["quads", "glutes"],   // lowercase plain words
      "equipment": "dumbbell",          // "barbell" | "dumbbell" | "machine" | "cable" | "bodyweight" | "kettlebell" | "bench" | "other"
      "steps": ["string"],              // how to do it, 3–6 short imperative lines
      "cues": ["string"],               // 1–3 things to think about mid-set
      "mistakes": ["string"],           // 1–3 common beginner mistakes
      "easier": "exercise-id | null",   // swap if too hard / machine busy (must exist or be null)
      "harder": "exercise-id | null",
      "increment": 2.5 }                // kg added when progression says go up
  ],
  "progression": {
    "rule": "string",                   // the rule in plain language (double progression etc.)
    "deload": "string",                 // what to do after stalls or missed weeks
    "missedSession": "string"
  },
  "tips": [ { "title": "string", "text": "string" } ]   // safety, food, sleep, gym etiquette; short
}
```

Units: kg, seconds. All user-facing text in plain English, second person, short.
Fixture for app tests: `contract/fixtures/plan.min.json` (2 exercises, 1 workout); the real plan must also validate.
Validator: `node contract/validate.mjs <file>` (exit 0 = valid; prints each problem).
