# Workout done (`#/done/<sessionId>`)

Shown right after Finish. It is not linked from History (the session detail shows the same data in its own layout). Reloading `#/done/<id>` still renders it (route is stable). No tab bar; top bar with feedback only (no back: the way out is the button).

```
┌─────────────────────────────┐
│                       [fb]  │
│ [check 48 --success]        │
│ Workout B done              │ --fs-h1
│ That's how goolakhs are made│ --fs-title --text-2 (rotates, see copy)
│                             │
│ ┌──────┬──────┬──────┐      │ 3 stat tiles, --surface-1 r-lg, equal width, 8 gap
│ │ 47   │ 12   │4,320 │      │ value --fs-stat --fw-bold tabular
│ │ min  │ sets │ kg   │      │ label --fs-caption --text-2 ("min", "sets", "kg volume")
│ └──────┴──────┴──────┘      │
│                             │
│ NEW PRs                     │ caption --pr; section only if ≥ 1 PR
│ [trophy] Goblet squat       │ rows 56, --pr-soft fill r-md
│          45 kg × 9 · heaviest│ --fs-small: "heaviest" | "most reps at 40 kg" | "most reps" | "longest hold"
│                             │
│ EXERCISES                   │ caption
│ Goblet squat   45 × 12,11,9 │ one row each: name, best weight × reps list, tabular, --text-2
│ Push-up        BW × 10,8,8  │
│ Plank          skipped      │ --text-3
│                             │
│ [note] Add a workout note   │ Ghost; shows the note text once saved
│ ─ bottom third ──────────── │
│ [     Back to Today      ]  │ Primary 64, fixed 24 above safe-area bottom
└─────────────────────────────┘
```

- Headline copy rotates (pick by session count mod 4): "That's how goolakhs are made.", "Another brick in the wall.", "Strong work. Eat, sleep, repeat.", "Goolakh +1." With ≥ 1 PR the line is always "New PR. Goolakh behaviour."
- Volume tile with 0 volume (only bodyweight/time) shows the count of exercises instead: "4 / exercises".
- Footnote under the tiles only if bodyweight/time sets exist: "Volume counts weighted sets only." `--fs-caption --text-3`.
- Enter animation: tick scales .6 → 1 over `--dur-slow`; PR rows fade in 80 ms apart. Reduced motion: none.
- If this session completed the last week of the program, add a `--pr-soft` card above the button: "You finished all 12 weeks. Big goolakh energy."
- "Back to Today" replaces the route (`location.replace`) so Back does not return here.
