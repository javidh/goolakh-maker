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
- Content: left `play` icon, "Workout A in progress" (`--fw-semi`), right side elapsed time `mm:ss` or, when a rest timer is running, "Rest 0:47" counting down. Whole bar tappable → `#/workout`.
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
 WEIGHT · kg per dumbbell                      ← label --fs-caption --text-2, 4pt above
┌────────┬──────────────────────────┬────────┐
│   −    │          42.5            │   +    │  height --tap-log (64)
└────────┴──────────────────────────┴────────┘
   64×64        flexible (tap = type)    64×64
```
- Container `--surface-2`, radius `--r-lg`. Minus/plus: 64×64 (56×56 compact), icon 28, `--text`, pressed `--surface-3`. Value: `--fs-num`/`--fw-heavy`, tabular, centred; unit suffix after it in `--fs-small` `--text-2` ("kg", "lb", "reps", "s").
- Step: weight = exercise `increment` (kg; if 0 or missing, 2.5) shown in kg; in lb mode the step is 5 lb (2.5 lb when the kg increment ≤ 1.25). Reps: 1. Time: 5 s.
- Min 0; max 999 (weight), 99 (reps), 600 (s). At min the minus button is disabled.
- Long-press (400 ms) on − or + auto-repeats at 8 steps/s; release stops. Each step is instant, no animation on the number.
- Tapping the value opens the **Numeric sheet** (below).
- A small "changed" mark: when the value differs from the prefill, the value turns `--accent`.

## Numeric sheet

Bottom sheet, height auto (≈ 300). Title "Weight" / "Reps" / "Seconds". One `<input type="text" inputmode="decimal">` (weight) or `inputmode="numeric"` (reps/seconds), `--fs-num`, centred, pre-selected so typing replaces. Buttons: Secondary "Cancel", Primary "Done" (also Enter). Accept comma or dot as decimal separator. Invalid/empty → Done disabled. Weight rounds to 0.25 kg / 0.5 lb on save.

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

Height 40 (44 touch via padding), `--surface-2` track, selected segment `--surface-3` with `--text`, unselected `--text-2`. Used for kg/lb, Appearance, chart range.

## Chips

Height 32 (touch target padded to 44), radius pill, `--fs-caption`/`--fw-semi`. Variants: neutral (`--surface-3`/`--text-2`), accent (`--accent-soft`/`--accent`), success, pr (`--pr-soft`/`--pr` with `trophy` icon 14), warn.

## Clip thumbnail and clip player

Exercise demo clips (D-007). Thumbnail: poster only, 72 (compact 64) on the workout card with a play badge, 48 in Plan rows, never plays. Player: How-to sheet only, square, autoplay muted loop unless reduced motion or the browser blocks it (then poster + 64 play button). Full spec, states and rect rules: [exercise-clip.md](exercise-clip.md).

## Empty state

Centred in the scroll area: icon 48 `--text-3`, title `--fs-title`, one line `--text-2`, optional Primary button. Copy is per screen.
