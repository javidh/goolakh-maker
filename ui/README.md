# UI spec: Goolakh Maker

Owner: ui-designer (D-001). The swe builds exactly this; when something here is impossible or unclear, ask, do not guess. All values come from [`tokens.md`](tokens.md). Training text (exercise names, steps, tips, phase names) always comes from `plan/plan.json` (D-002); everything else a user reads is app copy and is written in these files.

## Files

| File | Covers |
|---|---|
| [tokens.md](tokens.md) | CSS custom properties: colour, type, spacing, radii, z, motion; base rules; icon list |
| [components.md](components.md) | Top bar, tab bar, resume bar, buttons, stepper, numeric sheet, sheets, dialog, toast, list row, chips, empty state, body map, equipment icon, meta row, ring, rep bars, sparkline, delta chip, clip |
| [first-run.md](first-run.md) | Welcome, iPhone "install first" screen, hand-off into the first workout |
| [today.md](today.md) | Today tab: next workout, week/phase, streak, resume |
| [workout.md](workout.md) | Workout in progress: warm-up, exercise card, set logging dock, rest timer, how-to, swap, skip, notes, cooldown, leaving |
| [exercise-clip.md](exercise-clip.md) | Exercise demo clips (D-007): where they show, autoplay vs tap, Low Power Mode, reduced motion, loading/offline/missing, rect rules |
| [body-map.svg](body-map.svg) | Front/back body map, one `<g data-muscle>` per muscle id (D-008); component rules in components.md |
| [workout-done.md](workout-done.md) | Summary: time, sets, volume, PRs |
| [history.md](history.md) | Session list, session detail, edit, delete |
| [progress.md](progress.md) | Exercise list and per-exercise chart of best set |
| [plan.md](plan.md) | Program, phases, workouts, progression, tips |
| [settings.md](settings.md) | Units, appearance, rest timer, screen awake, backup/restore, storage status, iOS note, reset, about |
| [feedback.md](feedback.md) | Always-available feedback button, overlay, my notes, offline queue, toast |
| [logic-for-ui.md](logic-for-ui.md) | Numbers the UI shows and how they are derived (next workout, week, streak, suggested weight, PRs, volume) |

## Visuals over text (D-008, user rule)

Every screen leads with a picture: clip, body map, equipment icon, ring, bars, sparkline; numbers with icons instead of sentences. Rules:
- A sentence on screen needs a reason: user-written notes, coach text the user asked for (inside a collapsed row or the How-to sheet), dialogs for destructive actions, and at most one short motivating line per screen.
- No caption labels where an icon + unit says it. Captions allowed only as group names (MAIN / HELPS, WEIGHT / REPS in the dock).
- Every visual carries the sentence it replaced as `aria-label` (VoiceOver users lose nothing).
- Units: lb by default, kg as an option (Settings, first run).

## Navigation model

Two modes, never mixed on screen:

1. **Browse mode**: a bottom tab bar with 4 tabs: **Today · History · Progress · Plan**. Each tab keeps its own scroll position and sub-screen stack. Settings is a gear button in the Today top bar (rare use, does not deserve a tab). Sub-screens (session detail, exercise chart) push from the right with a back chevron in the top bar; the tab bar stays visible under them.
2. **Workout mode**: full screen, no tab bar. Owns the bottom third for set logging (the "dock"). Entered from Today's Start/Resume button or the first run. Leaving with the top-left chevron ("Today") keeps the workout alive; Browse mode then shows a **resume bar** above the tab bar on every tab until the workout is finished or discarded.

Routing: hash routes so back/forward and reload work offline without a server: `#/today`, `#/settings`, `#/history`, `#/history/<sessionId>`, `#/progress`, `#/progress/<exerciseId>`, `#/plan`, `#/plan/<workoutId>`, `#/workout`, `#/done/<sessionId>`, `#/welcome`. Sheets and dialogs are not routes; the browser Back gesture closes the top sheet/dialog first (push a history state when one opens).

Boot rules, in order: no settings saved → `#/welcome`. A workout in progress exists → `#/workout` (always resume where the user was, including a running rest timer). Otherwise the route in the URL, default `#/today`.

Rejected: a hamburger/drawer (two taps to anything, top-left is out of thumb reach); 5 tabs with Settings (rarely used, crowds labels at 375pt); swipe between exercises in a workout (accidental swipes while sweaty, conflicts with iOS back-swipe); a separate "start workout" preview screen (one more tap before lifting; the warm-up step already shows what is coming).

## Layout frame (all screens)

- Column: full width up to `--col-max` (480), centred on desktop (1280×800 shows a 480-wide phone-like column on `--bg-outer`). Page side padding `--gutter` + `env(safe-area-inset-left/right)`.
- Top bar: fixed, height `--topbar-h` + `env(safe-area-inset-top)`, `--surface-1`, 1px `--line` bottom border appears only after the content scrolls under it.
- Tab bar (browse mode): fixed bottom, height `--tabbar-h` + `env(safe-area-inset-bottom)`.
- Scroll area: between the bars, with bottom padding = bar heights + `--sp-6` so the last item is never hidden.
- Viewports to check: 390×844, 430×932 (safe areas 47/34), 375×667 (safe areas 20/0), 1280×800.

## Layers (z-order, bottom to top)

| z | Layer | May cover |
|---|---|---|
| `--z-content` 0 | Scroll content | nothing |
| `--z-dock` 10 | Workout dock (stepper / rest panel) | content only; content scrolls above it, never under its controls without padding |
| `--z-bars` 20 | Top bar, tab bar, resume bar | content |
| `--z-sheet` 100 | Bottom sheets + their scrim | everything below; the dock is covered while a sheet is open (sheet is modal) |
| `--z-dialog` 200 | Confirm dialogs + scrim | everything below |
| `--z-toast` 300 | Toast (pointer-events: none) | only the top 64pt band below the safe area; never the bottom 50% of the screen |
| `--z-feedback` 400 | Feedback overlay (full screen) | everything |

Hard rules:
- **Nothing ever overlaps the set-logging dock's controls** (stepper buttons, Log set, rest controls) except a modal sheet/dialog/overlay the user opened. No floating buttons, no toasts, no banners in the bottom half during a workout.
- The feedback button lives in the top bar (right side) on every screen, so it can never collide with the dock or tab bar.
- Only one sheet at a time (opening a sheet from a sheet replaces it). Dialogs may sit over a sheet.

## Global states

- **Plan failed to load** (`plan.json` missing/invalid and no cached copy): full-screen message, `alert` icon, "Couldn't load the training plan." / "Check your connection and try again." / button "Try again" (reload). History and Settings still reachable through a "Open settings" text button (backups must never be locked out).
- **Offline**: no banner. The app works fully offline once loaded. Only feedback shows offline state (queued count).
- **Storage write failed** (quota/private mode): dialog "Couldn't save. Your last set may not be stored." buttons "Email backup now" / "OK". Shown at most once per session.
- **Update available** (service worker has a new version): small pill in the Today top bar under the title, "Update ready · Reload", never during a workout. Tapping reloads.

## Copy voice

Short, second person, playful-motivating, clean. Gym slang welcome, never insults, never body-shaming. "Goolakh" is used as a compliment ("Goolakh behaviour."), at most once per screen. Sentence case everywhere. Numbers with units: `95 lb` (default), `42.5 kg`, `8–12 reps`, `1:30`. Use the en dash for ranges and the multiplication sign for sets: `3 × 8–12`.

## Review

When the build exists, the ui-designer reviews screenshots at the four viewports and reports each break as: screen, viewport, what is wrong, the rule in these files it breaks.
