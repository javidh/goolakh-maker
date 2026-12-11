# Places (D-010)

A **place** is where you train (gym, home, hotel) and the equipment it has. The plan adapts to the current place: each planned exercise the place can't do is replaced by the coach's first alternative it can. Training data (equipment list, what each exercise needs, ordered alternatives, the bodyweight library) is coach content from `plan/plan.json`; this file refers to it abstractly and never hard-codes an equipment or exercise id.

Words used below:
- **Equipment list**: the plan's equipment checklist vocabulary (id, display name, optional group, optional "always present" flag, and which `eq-*` icon it draws with; no icon given → `eq-other`).
- **Fits**: an exercise fits a place when everything the plan says the exercise needs is available at that place. Available = ticked in the place, or marked always present in the equipment list, or an equipment id the place has never seen (see "New equipment" below). An exercise that needs nothing (bodyweight) **always fits, at every place, including a place with nothing ticked**.
- **Alternatives**: the plan's ordered substitutions for a planned exercise.

## Defaults and zero places

- There is always at least one place. Zero places can't happen: the store migration (schema 3) and a fresh install create **"Full gym"** with every item of the equipment list ticked, and make it current. Existing users see the same plan as before: nothing is swapped at Full gym.
- Existing global swap preferences ("Use Leg press every time", workout.md §4) move into Full gym's overrides on migration.
- First run asks nothing new (first-run.md stays 2 screens, 2 taps). Rejected: an equipment question at first run (breaks the 2-tap start; most beginners start in a commercial gym, where Full gym is right).

## Presets (one tap)

Two presets exist; both are first-class places once created (editable, deletable, no special status afterwards):

| Preset | Name | Ticked | Created by |
|---|---|---|---|
| Full gym | "Full gym" | every item | migration / fresh install; also "Full gym" button in the place sheet when no place has every item ticked |
| No equipment | "No equipment" | nothing | **one tap**: "No equipment" button in the place sheet (shown while no place with zero ticked items exists) |

- Tapping a preset button creates the place, makes it **current**, closes the sheet, toast "At No equipment · 5 swaps" (swap count for the next workout; "At No equipment" when 0). No editor opens; the user can edit later.
- If the preset name is taken by a different place, append " 2" ("No equipment 2").
- **No equipment is a full bodyweight workout, never an empty state.** Every planned exercise resolves to a bodyweight exercise (the coach's alternatives end in a bodyweight option, see open questions); free style lists the bodyweight library. Nothing in places, Today, Plan, workout or free style may show an empty state or a disabled Start because a place has nothing ticked.

## Picking the current place: place chip + place sheet

**Place chip** (Today status row, right-aligned; also Plan root under the meta row): chip 32 high (44 touch), `--surface-2`, `place` icon 16 + name `--fs-caption --fw-semi --text` + `chevron-down` 16 `--text-3`. Max width 50% of the row, min 96; the name ellipsizes, icons never. aria-label "Place: Home. Change place". It is its own target (does not trigger the status row's tap to `#/plan`).

Tap → **Place sheet** (bottom sheet, height auto, max 92%):
```
 Where are you?                              [×]   sheet header
 ┌──────────────────────────────────────────┐
 │ (◉) Full gym                      [edit] │ rows 64: radio 28 (--accent when on), name --fs-body --fw-semi,
 │     [eq][eq][eq][eq][eq] +9              │   line 2: up to 5 eq icons 20 --text-2 + "+N" caption
 ├──────────────────────────────────────────┤   (nothing ticked: [eq-bodyweight] only)
 │ ( ) Home                          [edit] │ right: Icon button 44 `edit` → editor
 │     [eq-dumbbell][eq-bench]              │
 └──────────────────────────────────────────┘
 [ [eq-bodyweight] No equipment ] [ + New place ]   two Secondary 52, equal width, 8 gap, sticky footer
```
- Row tap (anywhere except `edit`) = pick: radio moves, sheet closes after 150 ms, toast "At Home · 2 swaps". Today/Plan cross-fade (`--dur-base`) to the re-resolved workout. 1 tap to open + 1 tap to pick.
- Order: current place first, then most recently used.
- Footer left slot: "No equipment" while no place has zero items ticked; otherwise "Full gym" (`eq-barbell`) while no place has every item ticked; otherwise the slot is empty and "+ New place" spans the full width. "+ New place" → editor (`#/places/new?from=sheet`); saving there makes the new place current.
- With one place the sheet still opens (the footer is how people discover places).
- Rejected: GPS/geofence auto-switch (permission prompt, indoor accuracy, privacy, battery); a 5th tab (place is rare to change, crowds the bar); places only in Settings (3+ taps at the gym door); a dropdown `<select>` (tiny on iOS, no equipment preview).

## Places list (`#/places`)

From Settings → PLACES → "Places · 2 ›". Top bar: back, "Places", feedback.
- Inset-grouped rows 64, same content as the sheet rows but with a `check` 20 `--accent` on the current one instead of radios, chevron right; tap → editor. No swipe-to-delete (rejected: hidden gesture, easy to trigger with a wet thumb); delete lives in the editor.
- Below: Secondary 52 "+ New place" (from here a new place does **not** become current), Ghost 44 "Add No equipment" (only while none exists).

## Place editor (`#/places/new`, `#/places/<id>`)

```
┌─────────────────────────────┐
│ [‹]   New place        [fb] │ title: "New place" or the place name
│ NAME                        │ caption
│ [ Home, hotel, work gym…  ] │ text input 48, --surface-2, r-md, 17px, maxlength 24
│ [Tick all]  [Clear]         │ two Ghost 44, left-aligned
│ FREE WEIGHTS                │ group caption from the equipment list (no groups → no captions)
│ │[eq-dumbbell] Dumbbells [✓]│ rows 56: eq icon 24, name --fs-body, checkbox 28 right; whole row toggles
│ │[eq-barbell]  Barbell   [ ]│
│ │[eq-bodyweight] Floor   [✓]│ always-present item: checked, checkbox --text-3, row not tappable,
│ ...                         │   aria "Floor, always available"
│ [ Delete place ]            │ Danger 52 at the end of the scroll (existing place, not the last one)
├─────────────────────────────┤ fixed footer --surface-1, top border --line
│ [check]12/14 [swap]2 [eq-bodyweight]  │ fit line 24, meta-row style (below)
│ [          Save           ] │ Primary 52
└─────────────────────────────┘
```
- Footer fixed 12 above the tab bar (Today/Settings stack keeps the tab bar). Scroll padding = footer height + 24.
- **Fit line** (updates on every toggle, over the distinct exercises of the **current phase's** workouts): `[check] 12/14` = planned exercises that fit as planned; `[swap] 2` = replaced by an alternative; `[alert] 1` (`--warn`, only if > 0) = nothing fits. aria "12 of 14 exercises as planned, 2 swapped, 1 with no fit". With nothing ticked the line is still meaningful (e.g. `[check] 4/14 [swap] 10`), never an empty state.
- Name: trimmed, 1–24 chars, unique (case-insensitive). Empty or duplicate → Save disabled; duplicate shows caption `--danger` under the field "You already have Home." Default focus: none (keyboard would cover the list); new place starts with the name field empty and **nothing ticked**, so a new place with only a name is a valid No-equipment-style place.
- Save → back to where the editor was opened from, toast "Saved Home". Back with unsaved changes → dialog "Discard changes?" / Danger "Discard" / Secondary "Keep editing". Back without changes: no dialog.
- **Delete place**: dialog "Delete Home?" / "Your workouts there stay in History." / Danger "Delete" / "Cancel". Not offered for the only place. Deleting the current place makes the most recently used remaining place current (toast "At Full gym"). If a workout is in progress at that place, it keeps running; its session keeps the place name snapshot.
- Rejected: auto-save per toggle (a half-edited checklist would re-swap Today mid-thought); a photo or map per place (no value for the plan, storage cost).

## New equipment in a later plan

The equipment list may grow. Each place stores which ids it has **seen** (all ids shown at its last save). An id not in `seen` counts as **available** (so nothing silently swaps away from a gym when the coach adds an item), and that place's rows in the sheet and list show a `--warn` chip "1 new" until the user opens and saves the editor; the new items are listed first under a caption "NEW".

## How the plan "updates" (resolution)

For each planned exercise, at the current place, in order:
1. The place's **override** for it (user's choice, see below), even if it doesn't fit (the user knows the gym better than a checklist).
2. The planned exercise, if it fits.
3. The **first alternative** in the plan's order that fits.
4. Nothing fits → **no fit** (should be rare: the coach ends each list with a bodyweight option, so a No-equipment place always resolves; the UI still handles it).

No chaining (alternatives of alternatives are not searched). Resolution is a pure function of (plan, place, overrides); screens only render it (logic-for-ui.md).

### Where it shows

| Screen | Swapped by place | No fit | User override |
|---|---|---|---|
| Today, Next-up rows | resolved name, then `swap` 16 `--accent`; aria "Push-up, instead of Bench press: no barbell at Home" | planned name `--text-3` + `alert` 16 `--warn` | same as swapped |
| Plan, workout detail rows | resolved name; sub-line `[swap] for Bench press · no [eq-barbell]` (missing items' icons 20 `--warn`, never words) + trailing Icon 44 `swap` | planned name `--text-3`, sub-line `[alert] no [eq-barbell][eq-bench]`, trailing Icon 44 `swap` | sub-line `[swap] your pick for Bench press` + Ghost 44 "Back to auto" |
| Plan root tiles | chip `[swap] 2` after the meta pairs | chip `[alert] 1` `--warn` | counted in `[swap]` |
| Workout exercise card | first meta pair = `swap` icon 20 `--accent` (no height cost); aria as Today | no-fit step (workout.md §2a) | as swapped |
| History detail | "Push-up (for Bench press at Home)" | "Bench press · no fit" `--text-3` | as swapped |

- Switching place shows a toast with the swap count for the next workout (above). Rejected: a "Plan changed" banner on Today (bottom-half clutter, repeats on every switch); a diff screen (too much reading for a beginner).

### Override ("pick another")

Trailing `swap` Icon in Plan detail, the workout ⋯ "Pick another for Bench press", or the no-fit step → **Exercise picker** in single-select mode (free-style.md §Exercise picker), titled "Pick for Bench press":
- First section **ALTERNATIVES**: the planned exercise, then the plan's alternatives in order, each row marked fits (normal) or not (`--text-3` + missing eq icons `--warn`, still selectable).
- Second section **SAME MUSCLES**: library exercises that fit the place and share a primary muscle with the planned one (the bodyweight ones always appear at a No-equipment place), excluding those above.
- Search box at the top, same rules as free style.
- Footer toggle row "Use every time at Home" (Plan: on and hidden, a Plan pick is always permanent; workout: default off, as in workout.md §4). Permanent → stored as the place's override. "Back to auto" deletes it. Toast "Swapped to Push-up".
- Rejected: global overrides (gym and home need different picks); auto-picking from SAME MUSCLES when no alternative fits (programming quality is the coach's call; the user chooses).

## Changing place during a workout

Workout ⋯ sheet row "Place: Home" (`place` icon) or the Today chip while a workout is in progress → same place sheet. On pick: exercises with 0 logged sets and not skipped re-resolve for the new place; exercises with logged sets stay as they are; the session's place becomes the new one; toast "At Home · 2 swaps". The current step stays put; if the current exercise was re-resolved, the card cross-fades.

## Stored data (for the swe; shape is yours)

Per place: id, name (≤ 24), ticked equipment ids, seen equipment ids, overrides (planned exercise id → chosen exercise id), createdAt, updatedAt, lastUsedAt.
Settings: current place id.
Per session (plan and free style): place id + place name snapshot (History shows the name even after the place is deleted); per exercise, how it was chosen: planned / place (alternative) / override / swap (easier-harder) / free (free style).
Backup and restore carry places, current place and overrides; restoring a backup without places runs the same migration (Full gym + old swap preferences). Reset everything deletes places; the next start recreates Full gym.
