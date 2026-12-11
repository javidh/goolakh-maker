# Workout done (`#/done/<sessionId>`)

Shown right after Finish. It is not linked from History (the session detail shows the same data in its own layout). Reloading `#/done/<id>` still renders it (route is stable). No tab bar; top bar with feedback only (no back: the way out is the button).

```
┌─────────────────────────────┐
│                       [fb]  │
│ [check 48 --success]        │
│ Workout B done              │ --fs-h1
│ Goolakh +1.                 │ --fs-title --text-2 (rotates, see copy): the only sentence
│ ┌──────┬──────┬──────┐      │ 3 tiles --surface-1 r-lg, equal width, 8 gap, height 104
│ │(12/12)│[clock]│[weight]│  │ tile 1: ring 56 sets logged / planned; tile 2: clock icon 24
│ │      │  47  │ 9,520│      │   + minutes --fs-stat; tile 3: weight icon + volume (lb) --fs-stat
│ └──────┴──────┴──────┘      │ no text labels: icons + units carry meaning, aria-labels spell it out
│ ┌─────────┐                 │ workout body map md (120), muscles of exercises actually done
│ │ map md  │  [trophy] 2     │ right of it: PR count chip (only if >= 1)
│ └─────────┘                 │
│ [▣] Goblet squat  [trophy]  │ one row per exercise: 32 tile, name --fs-small,
│     95 lb ▆▆▅  12 11 9      │   rep bars (components.md), PR bar --pr
│ [▣] Push-up  BW ▆▅▅ 10 8 8  │
│ [▣] Plank   [skip]          │ skipped: --text-3 + skip icon
│ [note]                      │ Icon button 44 "Workout note"; shows the note text once saved
│ ─ bottom third ──────────── │
│ [     Back to Today      ]  │ Primary 64, fixed 24 above safe-area bottom
└─────────────────────────────┘
```

- Free style (D-010, D-013): headline "Free style done"; ring = sets logged / planned sets of the moves kept (defaults + "One more set"; free-style.md §Finish).
- Headline copy rotates (pick by session count mod 4): "That's how goolakhs are made.", "Another brick in the wall.", "Strong work. Eat, sleep, repeat.", "Goolakh +1." With ≥ 1 PR the line is always "New PR. Goolakh behaviour."
- Volume tile with 0 volume (only bodyweight/time) shows `eq-bodyweight` + exercise count instead. ~~Footnote "Volume counts weighted sets only."~~ removed (D-008); the tile's aria-label says it.
- ~~"NEW PRs" section with sentences ("heaviest", "most reps at 40 kg")~~: PRs are the `--pr` bars and trophy chips; the PR type is in the row's aria-label.
- Enter animation: tick scales .6 → 1 over `--dur-slow`; ring fills; rows fade in 80 ms apart. Reduced motion: none.
- If this session completed the last week of the program, add a `--pr-soft` row above the button: `trophy` + "12/12 weeks".
- "Back to Today" replaces the route (`location.replace`) so Back does not return here.
