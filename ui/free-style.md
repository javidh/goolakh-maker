# Free style (D-010, redesigned by D-013, done list D-014)

An exercise buffet: one tap starts a session with no plan, the app suggests **one** next move, you do it (its default sets/reps come with it), then you choose the next move the same way, as long as you like, and you finish when you say so. Group names, which exercises belong to a group, the suggestion rule and each exercise's default sets/reps/rest are coach content from the plan's library (contract/PLAN.md "Places and free style"); this file refers to them abstractly.

~~v0.4.0 design (D-010/D-012): `#/free` picker screen with group chips, multi-select with pick-order circles, preselection from the suggested group, "Start free style · N", and "Add exercise" (multi) mid-workout.~~ Superseded by D-013 (user feedback 2026-12-09-135514: "one button… one suggested next… not a list… when I'm done with that move I choose the next"). Group chips, multi-select, preselection and the "Start · N" button are gone.

## The loop

```
 Today: [Free style]  ──tap──▶  CHOOSE (suggestion + search)  ──pick a move──▶  MOVE (log sets)
                                   ▲                                              │
                                   └────── last default set / "Done with this move" ┘
                                   │
                                   └──"Finish session"──▶ Done summary
```
One session at a time: the Free style button is hidden while any session is in progress (Today shows the live card instead, today.md).

## Entry (Today)

A **Secondary button 52**, full column width minus gutters, 12 under the Next-up card (content flow, not fixed):
```
 [ [free-style] Free style                 [play] ]
```
- Icon `free-style` 24 left, label "Free style" `--fs-body --fw-semi` left-aligned, `play` 20 `--text-2` right (it starts something; no chevron: it does not open a menu). aria "Start free style at Home".
- **One tap starts the session**: create the free session (kind free, place snapshot, startedAt = now) and go to `#/workout`, which shows the Choose step. No intermediate screen.
- Hidden while any session is in progress. Not the fixed Primary: the fixed Start button stays the plan's next workout (rejected: two buttons in the fixed bottom area; a Free style tab: rare use).
- Rect check 375×667: status 56 + 12 + Next-up card capped at 4 rows below 700 high (16+18+4+36+8+160+26+16 = 284) + 12 + 52 = 416 ≤ 447 visible above the fixed Start button.

## Choose step (workout mode, first step and between moves)

Workout mode frame (workout.md): no tab bar, top bar with the session chip "Free style" (README "Modes"), 2px `--accent` top-bar edge.

```
┌─────────────────────────────┐
│ [‹]  (● Free style 12:34) [fb][⋯]│ top bar, session chip centred
│ ● ● ◌                        │ step strip 44: one dot per move done (--success), dashed ring = "next move" (current)
│ DONE · 4            Show all │ done-list header 44 (D-014, §Done list); hidden while 0 moves done
│ ┌─────────────────────────┐ │ done rows 56, oldest → newest, newest right above NEXT MOVE
│ │[tile] Leg press         [+]│ │   tile 40, name --fs-body --fw-semi, set summary --fs-small --text-2
│ │       3 × 10 @ 180 lb      │ │   [+] Icon button 48 = one more set of this move
│ │[tile] Goblet squat      [+]│ │   row tap = review/edit that move
│ │       3 × 8–10 @ 35 lb     │ │
│ └─────────────────────────┘ │
│ NEXT MOVE                    │ caption --fs-caption --fw-semi --text-2, 18
│ ┌─────────────────────────┐ │ suggestion card: --surface-1 r-lg, padding 12, height 120
│ │┌──────┐ Goblet squat  [i]│ │ poster 96×96 r-md (clip poster, else body map at 96 high on --surface-2);
│ ││poster│ [map xs] Legs    │ │   name --fs-title --fw-bold, max 2 lines; group: body map xs + name --fs-small --text-2
│ │└──────┘ [eq] 3 × 8–12    │ │   meta row: eq icons 20 + defaults "3 × 8–12" tabular
│ │         95 lb × 9        │ │   last best set --fs-caption --text-2 (omit if never done)
│ └─────────────────────────┘ │
│ [search] Search moves at Home│ search 48, --surface-2 r-md, sticks under the top bar once scrolled there
│ [map xs] Legs · 12        ⌄ │ group accordion rows 56, suggested group open, others closed
│ │[tile] Split squat       │ │ move rows 64 (48 tile + name + meta), tap row = choose
│ │[tile] Leg press      [✓2]│ │ done this session: check 20 --success + sets count
│ [map xs] Push · 9         › │
│ [map xs] Pull · 8         › │
├─────────────────────────────┤ dock
│ [      [check] Finish session     ]│ Secondary 52
│ [  [play] Start Goblet squat      ]│ Primary --tap-log (64; 56 compact)
└─────────────────────────────┘
```

### Suggestion card
- Exactly **one** suggested move. Rule: logic-for-ui.md "Free-style next move" (contract group ranking, then the contract's group ordering, first fitting move not done this session).
- Card body tap (anywhere but the `[i]`) and the `[i]` Icon 44 (`info`) open the **How-to sheet** without swap footer (learn the move before choosing). The card never starts the move: only the dock Primary does (same rule as Today's Next-up card).
- Dock Primary: `play` + "Start <name>" (name ellipsizes, "Start" never does). Tap → Move step for that exercise.
- When the contract's `allRecovering` flag is set (computed on completed sessions only) and no move is done yet: one line under the card, `info` 16 + "Everything's still recovering. Go light today." `--fs-small --text-2`. Hidden once a move is done.
- Rejected: a list of 3–5 suggestions (user: "just one"); a "shuffle / another idea" button (the search list is the "something else"; a shuffle invites endless browsing); auto-starting the suggestion (the user may be at a busy station).

### Moves list and search (single-select picker, see §Exercise picker)
- No query: **every move that fits the place**, grouped by muscle group in the library's `muscleGroups` order (stable positions, so the user learns where things are). Each exercise appears once, under the group of its first primary muscle; inside a group, the contract's group ordering. Group rows are accordions 56: body map xs + group name `--fs-body --fw-semi` + count `--text-2` + chevron. On entering the step only the suggested move's group is open; open/closed state persists for the session.
- Move row 64: 48 tile (clip poster, else body map xs at 48) = How-to sheet; rest of the row = **choose** (go straight to the Move step, no confirm). Line 2: eq icons 20 + defaults "3 × 8–12", then the last best set if any. Done this session: trailing `check` 20 `--success` + logged set count ("2"), still choosable (choosing again adds a new entry with the defaults).
- Search: placeholder "Search moves at <place>", `search` 20 left, clear × 44 right; `enterkeyhint="search"`; per keystroke. Focusing the field scrolls it under the top bar (the suggestion card scrolls away) so results show above the keyboard. While the query is non-empty, groups collapse into one flat result list. Matching and ranking: D-012 (name/alias → primary → secondary → group/equipment, word-start, accent-insensitive).
- Results that don't fit the place: collapsed accordion **NEEDS OTHER EQUIPMENT (N)** (`alert` 20 `--warn`), rows `--text-3` with the missing items as eq icons 20 `--warn`, still choosable (the checklist may be wrong). A move chosen from here shows the no-fit meta treatment on its card (workout.md §2, `alert` pair).
- No match: empty state in the list, `search` 48, "No match", Ghost "Clear search".
- At a place with nothing ticked: the list is the bodyweight library; every group appears. Never an empty state.

### Done list (D-014)
User feedback 2026-12-09-195903: "after my exercise is done, it should stay at the top, showing a list of exercises that I've already done." The Choose step starts with what this session has done, so the user always sees it between moves (including while the rest timer runs).

- **Position**: first block of the Choose content, directly under the step strip, above NEXT MOVE. It scrolls with the content (not sticky; the search field is the only sticky element). Hidden entirely while no move has a logged set (first Choose step looks as before).
- **Which entries**: every entry of the session with ≥ 1 logged set, in the order chosen (oldest at top, newest at the bottom, right above NEXT MOVE, so the move just finished sits next to the thumb's next decision). The same move chosen twice = two rows. Entries with 0 sets never appear.
- **Header** 44 high: caption "DONE · N" (`--fs-caption --fw-semi --text-2`, N = rows) left; right a Ghost 44 "Show all" / "Show less" (`--fs-small`, `--accent`), only when collapsing applies.
- **Collapse**: visible rows max = **3** (viewport height ≥ 700) or **2** (< 700, compact). More moves than max → show only the newest `max` rows; "Show all" expands to every row in place (no sheet), "Show less" collapses. The expanded/collapsed choice persists for the session; a newly finished move never auto-expands it.
- **Row** 56 (List row group: `--surface-1` r-lg, 1px `--line` dividers inset 16): 40×40 r-sm tile (clip poster, else body map xs on `--surface-2`), 12 gap, line 1 name `--fs-body --fw-semi` one line ellipsized, line 2 set summary `--fs-small --text-2` tabular (components.md "Set summary"), trailing **Icon button 48** `plus` 24 `--text` on a 40 `--surface-2` circle, 4 from the row's right padding edge.
  - Row tap (anywhere but [+]) → **review** that move: its Move step with logged rows (tap a row = edit, workout.md §10); dock = review dock below. No data changes.
  - [+] tap → **one more set**: that entry gets one extra planned set, becomes current, Move step with the dock in logging state, prefilled from its last logged set (a running rest timer keeps running). After logging it → back to Choose (same as "After the last default set").
  - aria: row "Goblet squat, 3 sets, 8 to 10 reps at 35 pounds, review"; button "One more set of Goblet squat".
- **Review dock** (a done move opened from the list or the Exercise list sheet, including one ended early by "Done with this move"; unlogged planned sets of a done entry are not shown as "now"): Ghost 44 `plus` "One more set" above Primary `--tap-log` `free-style` "Next move" (→ Choose). Height 12+44+8+64+12 = 140 + safe area. While rest runs, the rest dock shows instead (as on Choose).
- Moves list rows still carry their `check` + set count (browsing aid); unchanged.
- ~~"One more set" Ghost 44 row "One more set · <name>", shown only right after a move~~: superseded by D-014; the [+] on each done row does it for any move, not just the last.
- Rejected: a sticky done list (eats 150–200 pt above the suggestion and search at 375×667 for something glanced at, not tapped often); newest-first order (the newest would sit at the top, far from the next decision, and rows would shift down under the thumb each move); a separate "Done" sheet or tab (the user asked for it on the page); the list only in the Exercise list sheet (that is a tap away, the user wants it visible); a done list in the Move step (the logging dock needs the space; workout.md "Content above keeps ≥ 300"); an editable inline expansion of rows (sets are edited where they were logged, one place to learn).

### Dock (Choose step)
- Layout: padding 12 top, 16 sides, 12 + safe area bottom; Secondary 52 "Finish session" (`check`), 8 gap, Primary `--tap-log` "Start <name>". Height 12+52+8+64+12 = 148 + safe area (compact 140); not taller than the logging dock (276).
- **Rest running** (you just finished a move): the dock is the normal rest panel (workout.md "Dock: rest state") with "Next: <suggested name>", the Choose content stays fully usable above it. When rest ends or Skip: the Choose dock above. Choosing a move during rest → Move step, rest keeps running there.
- **Finish session** → finish (§Finish). Rejected: Finish only in the ⋯ menu (the user asked for an explicit finish; hiding it makes people abandon sessions); Finish as the Primary (the frequent action is the next move); side-by-side buttons (halves the 64 target).

### Rects
- 375×667 (safe 20/0, compact): top bar 72, dock 140 → content 455. Strip 44 + caption 22 + card 120 + 12 + search 48 + 12 = 258 → 197 left: the open group's header + 2 rows are visible, so the list reads as a list. ~~With the "One more set" row (+44)~~ (D-014). With the done list collapsed at 2 rows (+44 header + 112 rows + 12 = 168): 258 + 168 = 426 ≤ 455, so the search field's top is still on screen without scrolling; the moves list starts below the fold (scroll or search). Rule: at every viewport the **suggestion card is fully visible** with the Choose dock and the done list collapsed.
- 375×667 with rest running (rest dock 252 compact): content 343 = strip 44 + done 168 + caption 22 + card top 109 of 120; the card's name and poster are visible, search after a short scroll. Acceptable: during rest the user reads what was done and what is next, which is this screen's job then.
- 390×844 (safe 47/34): top bar 99, dock 182 → content 563: done list 3 rows (44 + 168 + 12 = 224) + strip 44 + caption 22 + card 120 + 12 + search 48 = 470 → 93 left: the open group's header. Without the done list: card, search, and ≈ 4 rows.
- 430×932: as 390×844 with 88 more for the moves list. 1280×800: centred 480 column, viewport height ≥ 700 → max 3 rows.
- Nothing overlaps the dock; the search field sticks to the top, never to the bottom (rejected: bottom search, iOS keyboard jumps fixed elements).

## Move step

The normal exercise step (workout.md §2) for one exercise, with the library defaults (sets, type, reps, rest, perSide; coach). Target card, suggested weight, delta chip, rep bars, PR hint, How-to, easier/harder swap (when given and fitting) work as in plan workouts; history is keyed by exercise id across both kinds.
- **After the last default set**: the rest panel starts with the move's rest (if > 0) and the content cross-fades to the Choose step (`--dur-base`), with the move as the newest done-list row and a fresh suggestion. No Add-set detour.
- Exercise ⋯ (free style): "How to do it", "Swap for easier/harder" (as plan), "Done with this move" (`check`, ≥ 1 set logged: ends the move with its sets, no rest, → Choose), "Remove this move" (`trash`, 0 sets: deletes the entry, → Choose, no toast), "Add a set", "Remove last set", "Exercise note". No "Skip", no "Pick another for…".
- ‹ (leave) → `#/today`, session alive (Today live card, resume bar elsewhere). Exception: on the Choose step with **0 moves chosen and 0 sets logged**, ‹ deletes the session silently (an accidental Free style tap leaves no trace; no dialog, no toast).

## Step strip and lists (free style)
- The strip stays on the Choose step (same frame on every step; it also opens the Exercise list sheet). The done list is its readable form on Choose; they never disagree (both come from the entries).
- Step strip: one dot per move in the session (done `--success`, current `--accent` 14), then a dashed 10 ring for "next move" (current while on Choose). Tap → Exercise list sheet: rows of moves done (name, set summary as in the done list), current marked; last row "[plus] Next move" → Choose step. ~~First row "[plus] Add exercise" → picker sheet (multi)~~ (D-013).
- Workout ⋯ sheet: "Finish session" (`check`), "Workout note", "Exercise list", "Place: Home", "Discard session" (danger). Same dialogs as workout.md §9 with "session" for "workout".

## Finish
- Entries with 0 sets are dropped silently; a move with fewer sets than its defaults is kept as logged (no "not done" dialog: there is no plan to fall short of). 0 sets in the whole session → the existing "Nothing logged yet" dialog (Danger "Discard" / "Keep going").
- Done screen (workout-done.md): headline "Free style done"; ring = sets logged / planned sets of the moves kept (defaults + any "One more set").

## Exercise picker (shared component)

The moves list + search + NEEDS OTHER EQUIPMENT section above, **single-select only** (row tap = choose; no circles, no counters):
- As a section of the Choose step (free style, above).
- As a 92% bottom sheet "Pick for <planned name>" (place override, places.md §Override), with sections ALTERNATIVES / SAME MUSCLES instead of groups, plus the search.
~~Multi-select mode ("Add exercise", "Add · N")~~: removed by D-013. Sheet rules from components.md.

## History and counting (unchanged from D-010)

- History list row: body map xs of what was done + "Free style" + (if the moves share one group) "· Legs" `--text-2`. Session detail meta row adds `[place] Home`.
- **Free style does not count toward program week, phase or the rotation**; it **does** count for the streak, this-week dots, History activity grid, "Done today", PRs, Progress and suggested weights (logic-for-ui.md).

## Stored data (for the swe; shape is yours)

A free session: kind "free", no workout id, place id + name snapshot, startedAt, entries **appended in the order chosen** (exercise id, source "free", the prescription used: sets incl. extra, type, range, rest, perSide), the current step (an entry index or "choose"), the group accordion state and the done list's expanded flag (D-014). ~~the "one more set" target (last finished entry)~~ (D-014: every done row has its own [+]). The done list and its summaries are derived from the entries, never stored. The suggestion is derived, never stored: compute it when the Choose step opens and keep it until the step is left (it must not change under the user's thumb while the rest timer ticks). ~~suggested group and picked groups~~ (no longer meaningful; History derives "· Legs" from the moves).

## Open question for the coach

The next-move rule counts the in-progress session as if it ended now (logic-for-ui.md), so after one move a group usually becomes "recovering" and the suggestion moves to another group: a full-body tour, one move per group. If the coach wants **2 moves per group before switching** (e.g. using `freestyle.exercisesPerGroup[0]`), that is a new coaching rule for contract/PLAN.md; the UI needs no change beyond the rule.
