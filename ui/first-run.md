# First run

Goal: from opening the app to the first warm-up item in **at most 2 screens and 2 taps** (3 on an iPhone Safari tab). No account, no questionnaire, no tour.

Shown when no settings record exists. No tab bar, no top bar except the feedback button (top-right, same position as everywhere).

## Screen 1: Welcome (`#/welcome`)

```
┌─────────────────────────────┐
│                       [fb]  │
│                             │
│   Goolakh Maker             │  brand mark, --fs-h1 (36/42 on ≥390 wide: use --fs-h1)
│   Every set you log is a    │  --fs-title --text-2
│   brick. Let's build.       │
│                             │
│   ┌───────────────────────┐ │
│   │ <program.name>        │ │  card --surface-1 r-lg, from plan.json
│   │ [today]3/wk [clock]12wk│ │  meta pairs: daysPerWeek, weeks (summary sentence dropped, D-008)
│   └───────────────────────┘ │
│                             │
│   Show weights in           │  --fs-caption --text-2
│   [   lb   |   kg   ]       │  segmented, default lb (D-008)
│                             │
│ ─ bottom third ──────────── │
│   [   Start workout A   ]   │  Primary, 64 high
│   Your data stays on this   │  --fs-caption --text-3, centered
│   phone. Back it up in      │
│   Settings.                 │
└─────────────────────────────┘
```

- Primary label: "Start <workouts[rotation[0]].name>" (e.g. "Start Workout A"). Bottom edge = 24pt above safe-area bottom.
- On tap (this is a user gesture, so do these here): save settings `{units, createdAt}`, call `navigator.storage.persist()` (result stored for Settings), then:
  - iPhone/iPad Safari, **not** standalone (`navigator.standalone !== true` and not `display-mode: standalone`) → Screen 2.
  - Otherwise → `#/workout` starting at the warm-up step of the first rotation workout.
- Units can be changed later in Settings; no other question is asked (rejected: goal, experience level, bodyweight: the plan is one beginner program, and none of these change it).

## Screen 2: Install first (iOS Safari tab only)

```
┌─────────────────────────────┐
│                       [fb]  │
│  Put it on your Home Screen │  --fs-h1
│                             │
│  It opens full screen and   │  --fs-body --text-2
│  works without signal.      │
│                             │
│  1 [share] Tap Share        │  numbered rows, icon 24 inline
│  2 [+]     Add to Home Scr. │
│  3         Open it from     │
│            your Home Screen │
│                             │
│  ┌ alert card (--warn-soft)┐│
│  │ Safari and the Home     ││
│  │ Screen app keep separate││
│  │ data. Log in one only.  ││
│  └─────────────────────────┘│
│ ─ bottom third ──────────── │
│  [ Done, I'll open it there ] Secondary 52
│  [   Keep going in Safari   ] Ghost 44
└─────────────────────────────┘
```

- "Done, I'll open it there": shows text "Now open Goolakh Maker from your Home Screen." in place of the buttons (nothing else to do in this tab). A Ghost "Keep going in Safari" stays below.
- "Keep going in Safari" → `#/workout` (warm-up). Settings remembers `installHintShown: true`; never shown again in this context.
- In the home-screen app the welcome flow runs again (separate storage), and skips Screen 2 automatically.

## Exit of first workout

When the first workout ends (Done summary → "Back to Today") the user lands on Today. If they leave the workout early, Today shows its live layout and the resume bar shows on other tabs (README "Modes"). No coach marks anywhere.
