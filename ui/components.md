# Components

Shared building blocks. Screens refer to these by name. Sizes in CSS px (= pt).

## Top bar

```
┌──────────────────────────────────────────────┐  ← env(safe-area-inset-top) above
│ [‹ Back]      Title (centered)      [fb][⚙/⋯]│  52pt
└──────────────────────────────────────────────┘
```
- Height `--topbar-h` (52) + safe-area top. Background `--surface-1`. Title `--fs-title`/`--fw-semi`, centred, single line, ellipsis.
- Left slot: 44×44 back chevron (sub-screens), close × (workout leave) or empty. Right slot: up to two 44×44 icon buttons, 4pt apart, the **feedback button always the left one of the two** (so its x-position is stable: right edge of feedback = column right − gutter − 48 when a second button exists, else column right − gutter). Icons `--text-2`, pressed `--surface-3` circle.
- Tab root screens show a large title in the content instead (Today shows the brand; History/Progress/Plan show `--fs-h1` title as first content line); the bar title appears (fades in, `--dur-base`) once that large title scrolls under the bar.

## Tab bar

- 4 equal items: Today (`today`), History (`history`), Progress (`progress`), Plan (`plan`). Each item: icon 24 over label `--fs-caption`/`--fw-medium`, whole cell tappable (≥ 97 wide at 390, 93 at 375; height 56).
- Inactive `--text-3`, active `--accent` (icon + label). No badges.
- Tapping the active tab pops its stack to root, then a second tap scrolls to top.

## Resume bar

- Shown in browse mode while a workout is in progress. Fixed directly above the tab bar, full column width minus gutters, height `--resume-h` (56), radius `--r-lg`, background `--accent`, text `--on-accent`, 8pt gap above tab bar.
- Content: ~~left `play` icon, "Workout A in progress"~~ (D-013) left the **live dot** (8, `--on-accent`, pulsing as README "Modes"), then the session name "Workout A" / "Free style" (`--fw-semi`), then `--fs-small` "in progress"; right side elapsed time `mm:ss` or, when a rest timer is running, "Rest 0:47" counting down; then `chevron` 20. Whole bar tappable → `#/workout`. aria "Workout A in progress, 12:34. Open".
- Shown on every browse screen **except Today**, which shows the live card instead (today.md).

## Session chip (D-013)

Workout-mode top bar title. Pill height 32, `--r-pill`, `--accent-soft` fill, padding 0 12, centred in the bar, max width = bar − 2 × 104 (the side slots). Content: live dot 8 `--accent`, 8 gap, name `--fs-small --fw-semi --text` ("Workout B" / "Free style", ellipsis), 6 gap, elapsed `--fs-small` tabular `--text-2`. Not tappable (the ⋯ menu holds the session actions). aria "Workout B in progress, 12:34". The workout-mode top bar always has a 2px `--accent` bottom edge (instead of the scroll-in 1px `--line`).
- Scroll areas add `--resume-h + --sp-2` to bottom padding while it shows.

## Buttons

| Kind | Height | Look | Use |
|---|---|---|---|
| Primary | `--btn-h` 52 (log controls: `--tap-log` 64) | `--accent` fill, `--on-accent` text `--fw-bold` `--fs-body`, radius `--r-md` | one per screen max |
| Secondary | 52 | `--surface-2` fill, `--text`, 1px `--line` | other actions |
| Ghost | 44 | no fill, `--accent` text `--fw-semi` | low-weight actions ("Skip warm-up") |
| Danger | 52 | `--danger-soft` fill, `--danger` text | delete/reset (always behind a dialog) |
| Icon | 44×44 | icon 24 centred | top bar, rows |

Full-width buttons span the column minus gutters. Disabled: opacity .4, no press scale. Labels are verbs ("Log set", "Start workout"), never "OK" except in plain info dialogs.

## Stepper (set logging)

```
 WEIGHT · lb each                              ← label --fs-caption --text-2, 4pt above
┌────────┬──────────────────────────┬────────┐
│   −    │           45             │   +    │  height --tap-log (64)
└────────┴──────────────────────────┴────────┘
   64×64        flexible (tap = type)    64×64
```
- Container `--surface-2`, radius `--r-lg`. Minus/plus: 64×64 (56×56 compact), icon 28, `--text`, pressed `--surface-3`. Value: `--fs-num`/`--fw-heavy`, tabular, centred; unit suffix after it in `--fs-small` `--text-2` ("kg", "lb", "reps", "s").
- ~~Step: weight = exercise `increment` (kg; if 0 or missing, 2.5) shown in kg; in lb mode the step is 5 lb (2.5 lb when the kg increment ≤ 1.25).~~ Superseded by D-008 (lb default, plan in lb): **lb mode (default): 5 lb; 2.5 lb when equipment is `barbell`** (plate-loaded: a 1.25 lb plate each side). kg mode: 2.5 kg; 1.25 kg for `barbell`. The stepper step is independent of the plan's `increment` (that is only the progression jump). Reps: 1. Time: 5 s.
- Min 0; max 999 (weight), 99 (reps), 600 (s). At min the minus button is disabled.
- Long-press (400 ms) on − or + auto-repeats at 8 steps/s; release stops. Each step is instant, no animation on the number.
- Tapping the value opens the **Numeric sheet** (below).
- A small "changed" mark: when the value differs from the prefill, the value turns `--accent`.

## Numeric sheet

Bottom sheet, height auto (≈ 300). Title "Weight" / "Reps" / "Seconds". One `<input type="text" inputmode="decimal">` (weight) or `inputmode="numeric"` (reps/seconds), `--fs-num`, centred, pre-selected so typing replaces. Buttons: Secondary "Cancel", Primary "Done" (also Enter). Accept comma or dot as decimal separator. Invalid/empty → Done disabled. Weight rounds to 0.5 lb / 0.25 kg on save.

## Bottom sheet

- Slides up `--dur-slow` `--ease-out`; scrim `--scrim` fades. Top corners `--r-sheet`; background `--surface-1`; grab handle 36×5 `--line-strong` radius pill, 8pt from top.
- Max height: 92% of viewport (minus safe-area top). Content scrolls inside; sheet header (title `--fs-title` + close × 44) sticks; footer actions stick at the bottom with safe-area padding.
- Close: ×, tap scrim, swipe down on handle/header (> 80pt or fast flick), browser Back.

## Action sheet

A bottom sheet whose body is a list of 56pt rows (icon 24 + label `--fs-body`), dividers `--line`, destructive rows `--danger`. Last row "Cancel" separated by 8pt. Used for the exercise ⋯ menu and the workout ⋯ menu.

## Dialog

Centred card, width min(column − 48, 340), `--surface-1`, radius `--r-xl`, padding 24. Title `--fs-title`/`--fw-semi`, body `--fs-body` `--text-2`, buttons stacked full width (destructive on top as Danger, then Secondary "Cancel"). Scrim tap = Cancel. Used only for destructive or irreversible choices.

## Toast

- Fixed at top: `top: calc(env(safe-area-inset-top) + 8px)`, centred, max width column − 32, min height 40, padding 8×16, `--surface-3`, radius `--r-pill`, `--fs-small`/`--fw-semi`, `--shadow-float`, z `--z-toast`, `pointer-events: none` (except toasts with an Undo action, which accept taps on the Undo label only).
- Shows 2.5 s (with Undo: 5 s), fades `--dur-base`. One at a time; a new toast replaces the old one.
- It may cover the top bar briefly; it never appears in the bottom half.

## List row

Min height 56, padding 12×16, `--surface-1` group with `--r-lg` corners (iOS inset-grouped style), 1px `--line` dividers inset 16. Left: title `--fs-body` + optional subtitle `--fs-small` `--text-2`. Right: value `--text-2` and/or chevron `--text-3`. Whole row tappable when it navigates.

## Toggle

iOS-style switch 51×31 inside a list row; on = `--accent` track, knob white. The whole row toggles.

## Segmented control

Height 40 (44 touch via padding), `--surface-2` track, selected segment `--surface-3` with `--text`, unselected `--text-2`. Used for lb/kg, Appearance, chart range.

## Chips

Height 32 (touch target padded to 44), radius pill, `--fs-caption`/`--fw-semi`. Variants: neutral (`--surface-3`/`--text-2`), accent (`--accent-soft`/`--accent`), success, pr (`--pr-soft`/`--pr` with `trophy` icon 14), warn.

## Body map (D-008)

Source: [body-map.svg](body-map.svg) (viewBox 0 0 200 210: front figure x 0–100, back figure x 100–200). Inline it once as a `<template>`, clone per use. Each of the 18 MUSCLES ids from `contract/PLAN.md` is one `<g class="m" data-muscle="<id>">` holding all its paths in both views (`data-view="front|back"`); non-muscle parts are in `<g class="base">`. The swe may smooth the polygons into curves but must keep one group per id, the same ids, and the silhouette proportions.

- State: set `data-state="primary"` or `"secondary"` on a group; no attribute = neutral. Fills come from the `--muscle-*` tokens (the SVG's own fallbacks match the dark values). If an id is in both lists, primary wins.
- Sizes (height; width = height × 200/210, both views always shown side by side):

| Use | Height | Views |
|---|---|---|
| `xs` list/row (History rows, Progress rows, plan workout tiles) | 32 | front + back |
| `sm` exercise card header, Today card | 72 | front + back |
| `md` Done summary, plan workout detail header | 120 | front + back |
| `lg` How-to sheet | 168 | front + back |

- Workout map (Today, Plan, Done, History): union over the workout's exercises (primary if primary in any exercise, else secondary if secondary in any).
- No legend box. Where muscles are named (How-to sheet only) the **muscle chips** act as the legend: chip with a 10 dot in the muscle colour, primary chips `--text --fw-semi`, secondary `--text-2`.
- Accessibility: `role="img"`, `aria-label="Works quads and glutes; helps adductors and abs"` (names from the table below). Not tappable except where a screen says so.
- Rejected: realistic anatomy art (heavy, licensing, unreadable at 32), front view only (hides glutes, lats, hamstrings: half the plan), a 3D body in the app (D-007).

Muscle display names (app copy): chest Chest · front-delts Front shoulders · side-delts Side shoulders · rear-delts Rear shoulders · biceps Biceps · triceps Triceps · forearms Forearms · traps Traps · lats Lats · upper-back Upper back · lower-back Lower back · abs Abs · obliques Obliques · glutes Glutes · quads Quads · hamstrings Hamstrings · adductors Inner thighs · calves Calves.

## Equipment icon

`eq-*` icon from tokens.md, 20 inline in meta rows (`--text-2`), 24 in rows. Always with its accessible label; never with a visible word next to it.

## Meta row

Icon + number pairs instead of sentences: `[eq-dumbbell] [sets] 3 × 8–12 [clock] 1:30`. Icons 20 `--text-2`, numbers `--fs-body` tabular `--text`, 12 between pairs, 4 between icon and number. Wraps as whole pairs. Each pair has an `aria-label` ("3 sets of 8 to 12 reps", "rest 1 minute 30").

## Set summary (D-014)

One line that says what was logged for one exercise entry, `--fs-small` tabular, used by the free-style done list (free-style.md §Done list) and done rows of the Exercise list sheet (workout.md §7). Weights in display units (format.js), "–" is an en dash, "×" the multiplication sign, `@` with spaces.
- All logged sets same weight and reps: `3 × 10 @ 35 lb` (one set: `1 × 10 @ 35 lb`).
- Same weight, reps differ: `3 × 8–10 @ 35 lb` (min–max of logged reps).
- Weights differ: `3 sets · top 40 lb × 8` (heaviest set; tie → more reps).
- No weight (bodyweight, no added load): `3 × 12` / `3 × 10–12`. Added load counts as a weight.
- Time type: `2 × 40 s` / `2 × 30–40 s`.
- Ellipsizes at the end only if the row is too narrow (never at 375 with a 40 tile and a 48 button: longest form ≈ 190 of 231 available).
- aria spells it out: "3 sets, 8 to 10 reps at 35 pounds".

## Ring

SVG circle progress. Sizes 56 (Today, Done tiles) and 32 (rows). Track `--surface-3`, arc `--accent` (or `--success` when full), stroke 6 (56) / 4 (32), round caps, starts at 12 o'clock. Centre: number `--fs-title --fw-bold` tabular, optional small denominator `--fs-caption --text-2` ("3/12"). Fill animates `--dur-slow` once on screen entry; reduced motion: none.

## Rep bars

Mini bar chart for a set list (last time, done summary, history). One bar per set, 12 wide, 4 gap, max height 32; height = reps / reps[1] (capped at 1), time type uses seconds. A band behind the bars marks the target range reps[0]–reps[1] (`--surface-3`). Bars `--text-3`; bars reaching reps[1] `--success`; PR set `--pr`. Rep count above each bar `--fs-caption` tabular. Weight once, left of the bars ("40 lb"), not per bar unless it changed (then per bar, caption).

## Sparkline

64×24, last 8 best sets (logic-for-ui.md), 2 px `--chart-line`, no axes, last point 6 dot. 1 point: just the dot.

## Delta chip

Chip with `arrow-up` + "+5 lb" (`--success-soft`/`--success`), `arrow-flat` + "same" (neutral), `arrow-down` + "−10%" (neutral, never red). Replaces the "Up 5 lb" sentences.

## Clip thumbnail and clip player

Exercise demo clips (D-007; muscles glow in the `--muscle-*` colours, D-008). Thumbnail: poster only, 72 (compact 64) on the workout card with a play badge, 48 in Plan rows, never plays. No clip → the body map `sm`/`xs` takes the same slot. Player: How-to sheet only, square, autoplay muted loop unless reduced motion or the browser blocks it (then poster + 64 play button). Full spec, states and rect rules: [exercise-clip.md](exercise-clip.md).

## Place chip, place sheet, exercise picker (D-010)

Place chip and place sheet: [places.md](places.md). Exercise picker (list + search + sections, single select only since D-013, as the free-style Choose section or a 92% sheet): [free-style.md](free-style.md#exercise-picker-shared-component). Radio (place sheet): 28 circle, 2px `--line-strong`; on = `--accent` ring + 12 `--accent` dot.

## Empty state

Centred in the scroll area: icon 48 `--text-3`, title `--fs-title`, one line `--text-2`, optional Primary button. Copy is per screen.
