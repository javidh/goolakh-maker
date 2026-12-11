# Decisions: Goolakh Maker

Append-only. Never delete or rewrite an entry; to reverse one, add a new entry and set the old one's status to `superseded by D-NNN`.
Status values: `proposed` (agent or human suggestion, not yet agreed) · `accepted` · `superseded by D-NNN` · `rejected`.

Entry format:

```
## D-NNN · YYYY-MM-DD · <title>
Status: proposed | accepted | superseded by D-NNN | rejected
Context: 1–3 lines on the situation and forces.
Decision: We will …
Consequences: what becomes easier or harder.
Rejected options: what else was considered and why not.
Confirmation: how we will know the decision is being followed (test, check, review).
```

## D-001 · 2026-12-07 · Three personas, one owner per module
Status: accepted
Context: User rule (orthogonality, personas). User asked for exactly three: SWE, UI designer, coach (2026-12-07).
Decision: We will split work as coach → `plan/`, ui-designer → `ui/`, swe → `app/`, `scripts/`, `tests/`, `.github/`. The director (main session) owns `contract/` and the docs.
Consequences: Training content changes never touch code; layout changes go through ui/ specs.
Rejected options: a separate verifier/test persona (user asked for three; the director runs the gate).
Confirmation: each persona's report lists only files it owns.

## D-002 · 2026-12-07 · Plan data contract
Status: accepted
Context: The app must not hard-code training content; the coach must not write code.
Decision: We will connect coach and app only through `plan/plan.json` in the shape of `contract/PLAN.md`, checked by `node contract/validate.mjs`, with `contract/fixtures/plan.min.json` for app tests.
Consequences: The app can be built and tested before the real plan exists.
Rejected options: plan in JS modules (couples content to code); Markdown plan parsed by the app (fragile).
Confirmation: validator passes on the fixture and the real plan; app tests load only the fixture.

## D-003 · 2026-12-07 · Static PWA on GitHub Pages, local data, Tailscale copy on the Mac
Status: accepted
Context: User: public web app on GH Pages, data in the browser, survives iOS home-screen bookmark, emailable backup, P-001-style feedback, also hosted on the Mac via Tailscale (as P-001 is).
Decision: We will ship `app/` as a no-build static PWA, deployed by GitHub Actions to Pages from a public repo. Data in IndexedDB/localStorage with persist(); backup is a JSON file via the share sheet (Mail) or mailto. The Mac serves the same `app/` plus a feedback API with `scripts/serve.py` on 127.0.0.1:8770, exposed tailnet-only with `tailscale serve --bg --https=8444`. Feedback mirrors P-001 (D-068 there): note + kind do/ask + optional voice (local Whisper on :8178) + app state, offline queue in IndexedDB, "my notes" list; it writes `feedback/inbox/<stamp>.md`. The Pages copy sends feedback to the tailnet URL when the phone is on Tailscale, else queues and retries.
Consequences: No accounts, no server costs. A Safari tab and the home-screen app have separate storage on iOS; the app says so in settings.
Rejected options: a hosted backend (privacy, cost); emailing feedback (loses the inbox workflow).
Confirmation: tests/ checks storage reload, backup round trip, offline load and feedback queueing.

## D-004 · 2026-12-07 · The design persona is the UI/UX designer
Status: accepted
Context: User correction (2026-12-07): "It's ui ux designer not just ui".
Decision: We will name the persona `ui-ux-designer` (`.claude/agents/ui-ux-designer.md`); it owns user flows and experience as well as layout and style. Its folder stays `ui/`. Supersedes the persona name in D-001.
Consequences: none for other modules.
Rejected options: renaming `ui/` to `ux/` (churn while specs are being written).
Confirmation: no `ui-designer` persona file exists.

## D-005 · 2026-12-07 · Per-phase rotation and per-side sets in the plan contract
Status: accepted
Context: Coach request: the 12-week plan changes workouts per phase (1A/1B → 2A/2B → 3A/3B/3C); lunges and rows are per side.
Decision: We will add optional `phases[].rotation` (overrides `program.rotation` in those weeks) and optional `perSide` on workout exercises, both checked by the validator.
Consequences: the app's schedule uses the current phase's rotation; the set logger labels per-side reps.
Rejected options: one global rotation (stuck on phase 1 forever); per-side only in the `start` text (the app can't show it).
Confirmation: `node contract/validate.mjs` checks both; swe unit test for phase rotation.

## D-006 · 2026-12-07 · Test-driven development
Status: accepted
Context: User rule (2026-12-07): "Do TDD".
Decision: We will write each behaviour's failing test first (unit tests in node, screen tests in Playwright WebKit iPhone), see it fail, then make it pass, then refactor. Code written before this rule gets tests that are shown to fail on a broken version.
Consequences: slower first pass; every behaviour has a test.
Rejected options: tests after the fact (user rule).
Confirmation: swe reports show red→green; the director runs the full suite before each deploy.

## D-007 · 2026-12-08 · Exercise animations: Godot renders clips, a 4th persona owns them
Status: accepted
Context: User asked for Godot animations of each move (2026-12-08) and chose: render to video, and a 4th persona (animator), widening D-001's three.
Decision: We will build a Godot 4.7 project in `anim/` (procedural mannequin and props from primitives, keyframed per exercise) that renders one looping 720×720 H.264 clip + poster per exercise into `anim/out/` with a manifest, per `contract/ANIM.md`. The app plays them with `<video muted playsinline loop>`. The coach reviews form; pilot of 3 moves goes to the user before the rest.
Consequences: App stays light and offline-friendly (~35 × ≤400 KB); clips are cached by the service worker on view.
Rejected options: Godot web export inside the app (30–40 MB load, battery, offline caching); downloaded rigged models/mocap (licensing in a public repo); giving it to the swe (user chose a separate owner).
Confirmation: `node contract/validate-anim.mjs` passes; user approves the pilot.

## D-008 · 2026-12-08 · US units, highlighted muscles, coach-verified animation briefs, visuals over text
Status: accepted
Context: User (2026-12-08): highlight engaged muscles, with the generation prompt verified by the coach; the body built from separate muscle groups; too much text, the UI/UX designer replaces text with visuals; use the US system (lb).
Decision: We will (1) bump the plan contract to v2: loads and increments in lb with US gym steps; exercises carry `primary`/`secondary` from a fixed list of 18 muscle ids; (2) build the mannequin from one mesh per muscle id and glow primary/secondary per clip; (3) have the animator write a motion brief per exercise that the coach approves in `plan/anim-review.md` before rendering; (4) have the UI/UX designer redesign screens to show visuals (body map, clips, icons, numbers) instead of paragraphs; (5) make lb the app default (kg stays an option).
Consequences: plan.json, the app's units and progression, clips and ui/ specs all change; the pilot 3 clips are re-rendered.
Rejected options: converting kg to lb in the app (odd numbers like 26.5 lb, wrong increments for US gyms); free-text muscle names (can't map to meshes).
Confirmation: `node contract/validate.mjs` (v2, muscle ids) and `node contract/validate-anim.mjs` (muscles match the plan, approved) pass.

## D-009 · 2026-12-08 · Mannequin from MakeHuman (CC0), muscles as painted regions
Status: accepted
Context: Three rounds of the hand-built primitive mannequin still looked odd (stuck-on muscles, face). User asked for an open-source 3D model and chose MakeHuman (2026-12-08).
Decision: We will make the body in Blender with the MakeHuman MPFB add-on (CC0 output; muscular male, game-engine rig), paint the 18 muscle ids of contract/PLAN.md as regions (vertex colours or an ID mask texture), export glTF to the Godot project, and drive its skeleton from the approved briefs. A shader glows the clip's primary/secondary regions. Supersedes the "build from primitives" line of D-007 and the "one mesh per muscle" line of D-008; the contract's muscle ids, colours and coach sign-off stay.
Consequences: Real human shape and smooth skinning; Blender becomes an authoring tool (not needed to render once the .glb is in the repo). Attribution not required (CC0), but anim/README.md names the source.
Rejected options: Z-Anatomy / BodyParts3D (separate anatomical muscles, but unrigged and CC BY-SA would make the clips share-alike); Mixamo (licence limits redistribution in a public repo); more rounds on the primitive mannequin.
Confirmation: anim/README.md lists the MakeHuman/MPFB version and CC0 licence; validator passes; user approves the pilot.

## D-010 · 2026-12-09 · Places adapt the plan; free-style workouts (UI/UX)
Status: accepted (2026-12-09, user: free style does not advance program week; a place made in Settings does not become current)
Context: User feedback 2026-12-09-055525 (places with equipment that update the plan; a free-style workout with a suggested muscle group, exercise list and search within the place's equipment) and the user's addition that a place with no equipment must give a full bodyweight workout. Coach defines the data in parallel (equipment list, per-exercise needs, ordered alternatives, library, suggestion rule).
Decision: We will (1) always have ≥ 1 place: migration/fresh install creates "Full gym" (all equipment, current), so nothing changes for existing users; "No equipment" is a one-tap preset in the place sheet; a place with nothing ticked is valid and resolves to bodyweight exercises, never an empty state; (2) pick the place from a chip in Today's status row (and Plan root) opening a place sheet (2 taps); (3) resolve each planned exercise as override → planned if it fits → first fitting alternative → no fit, shown as swap/alert icons with the missing equipment as icons in Plan, Today and the workout card; overrides are per place (the old global "use every time" preferences move to Full gym); (4) add a Free style row under Today's Next-up card → `#/free`: suggested group chip, list filtered to the place, search over name/muscle/group with non-fitting matches in a collapsed, still selectable section, then the normal workout screen without warm-up/cool-down and with "Add exercise"; (5) free-style sessions count for streak, dots, PRs, Progress and suggested weight, but not for program week, phase or rotation. Specs: ui/places.md, ui/free-style.md.
Consequences: Store schema 3 (places, current place, per-place overrides; sessions get kind and place snapshot); backup carries places. The plan contract needs the coach's equipment data and library (director). Resolution is a pure, testable function.
Rejected options: GPS/geofence place switching (permissions, indoor accuracy, privacy); an equipment question at first run (breaks the 2-tap start); places only in Settings or as a 5th tab; global overrides; auto-picking a library exercise when no alternative fits (coach curates); hiding or blocking non-fitting search matches; free style counting toward week/rotation (skips planned workouts, early phase jumps); free style as the fixed Primary or a tab; search field at the screen bottom (iOS keyboard jank); auto-save in the place editor.
Confirmation: designer screenshot review at the four viewports (place chip, sheet, editor with nothing ticked, free-style picker and search, no-fit step); swe unit tests for resolution (including a zero-equipment place resolving every planned exercise) and for completedCount ignoring free style.

## D-011 · 2026-12-09 · Places and free style: plan data (coach)
Status: accepted (2026-12-09)
Context: User feedback 2026-12-09 (feedback/inbox/2026-12-09-055525.md): places with their equipment that adapt the plan, and a free-style workout with a suggested muscle group, exercise list and search within the place's equipment; plus a full bodyweight library for places with no equipment. UI in D-010; this is the data and coaching rules.
Decision: We will extend the plan contract additively as **minor 1** (version stays 2): top-level `equipmentItems` (19 tickable items with icon, group, hint, `implies`, optional `alwaysPresent`), `muscleGroups` (7 groups covering the 18 muscle ids once, with `recoveryHours` and `weeklySets`), `freestyle` (preselect count, generic warm-up and cool-down, notes); per exercise `needs` (all-of item ids; an inner array = any-of; [] = bodyweight), ordered `alternatives` that each work one of its primary muscles and always end with a bodyweight move, plus `start`, `defaults` (sets, type, reps, rest, perSide), `kind`, `level`, `aliases`. Household things (floor, wall, chair, step, door frame, towel) are assumed everywhere, never items. Slot resolution = planned, else first fitting alternative, no chaining; the free-style suggestion ranks recovered groups by lowest share of their weekly set target (rule in contract/PLAN.md). The library grows from 35 to 86 exercises (31 bodyweight, every group has a bodyweight easier/harder ladder).
Consequences: the deployed app keeps loading the plan (it ignores unknown fields); the swe mirrors the new checks in app/js/plan.js and builds places/free style from `contract/fixtures/plan.places.json`. 51 new exercises have no clip yet (list in plan/README.md). The animator has a large backlog.
Rejected options: bumping to version 3 (the deployed app and a unit test reject any version other than 2, so the live app would break until redeployed); keeping one `equipment` string per exercise (can't say "barbell + bench + rack"); generic item "machines" (a gym with a leg press may lack a leg curl); alternatives per workout slot (the same exercise would need the same list repeated; the substitution doesn't depend on the slot); chained alternative search (hard to predict, can drift off the muscle); listing every muscle id as its own free-style group (18 choices is too many for a beginner); suggesting only the least-recently-trained group (ignores how much it was trained); a checklist item for "bench is always present" (hotel rooms have none).
Confirmation: `node contract/validate.mjs plan/plan.json` checks that every alternative list ends in a bodyweight move, every muscle group has a bodyweight exercise and every muscle is in one group; the swe's unit tests resolve every slot for a nothing-ticked place against the fixture.

## D-012 · 2026-12-09 · Places/free style: spec vs contract conflicts (director)
Status: accepted
Context: swe found four places where ui/free-style.md (D-010) and contract/PLAN.md (D-011) disagree.
Decision: (1) free style has no warm-up/cool-down (UI wins); `freestyle.warmup`/`cooldown` in the plan stay unused for now. (2) group exercise order follows the contract (level, compound first). (3) search matches the union of both lists (name, aliases, muscles, groups, equipment), ranked name/alias → primary → secondary → group/equipment. (4) preselection from the suggested group on first open, per the contract.
Rejected options: rewriting the UI spec to add a free-style warm-up (user did not ask; keep sessions short).
Confirmation: swe build v0.4.0, tests/unit/freestyle.test.mjs.

## D-013 · 2026-12-09 · Clear session modes, recording feedback, no phase chip on Today, free style as a one-move loop (UI/UX)
Status: accepted (2026-12-09, per user feedback on v0.4.0: 2026-12-09-134928, -135130, -135327, -135514)
Context: Four notes from the user's iPhone: can't tell whether a workout is running on Today; feedback should start recording without pressing Record; the "Learn the moves" thing on Today should go (it is the phase name shown as an accent chip, which reads as a button); free style should start from one button, show one suggested next move plus a search of moves at the place, bring the move's sets/reps, then the next move: "an exercise buffet… as long as I want, with no plan".
Decision: We will (1) define three modes (idle / plan workout / free style in progress) shown by one live dot in exactly three places: a Today **live layout** (live card "IN PROGRESS" + "Back to …" button, replacing Next-up and Free style while live), the resume bar on other browse screens, and a session chip with a 2px accent edge in the workout top bar (ui/README.md "Modes", ui/today.md); (2) start voice recording when the feedback overlay opens (the opening tap is the iOS gesture), with Stop / Send / Type instead, an explicit mic-denied state, and recording that still works and queues audio when the Mac/Whisper is unreachable (ui/feedback.md); (3) remove the phase chip from Today; the phase lives in Plan's phase bar, learning a move stays in the How-to sheet (Plan detail, workout card, free-style card); (4) free style = one tap on Today starts a session in `#/workout`; a Choose step shows one suggested move (contract group ranking with the live session counted as ending now, then the contract's group ordering, first move not yet in the session) plus a single-select moves list grouped by muscle group with search; choosing starts the move with its library defaults; after its last set the rest timer runs over the next Choose step ("One more set" shortcut); the session ends only by "Finish session" (ui/free-style.md, ui/logic-for-ui.md). Supersedes D-010 (4) picker screen with group chips and multi-select, the free-style "Add exercise" multi-picker, D-012 (4) preselection, and the `#/free` route.
Consequences: `freestyle.exercisesPerGroup` / Preselect are unused by the app; the exercise picker is single-select only; session state gains a "choose" step and entries appended over time; feedback.js records on open and no longer disables Record when the Mac is unreachable. Open for the coach: whether to stay in one group for 2 moves before switching (would be a new contract rule).
Rejected options: a list of several suggestions or a shuffle button (user: "just one"); auto-starting the suggested move; Finish only in the ⋯ menu or as the Primary; a 5th Workout tab, whole-screen tinting or a "Browsing" label for modes; a modal "workout in progress" on Today; keeping manual Record (user asked); hold-to-talk; auto-send on silence; a Learn entry on Today.
Confirmation: designer screenshot review at the four viewports (Today idle and live for both kinds, resume bar, workout session chip, Choose step with rest running, feedback recording / denied / offline); swe unit tests for the next-move function (excludes moves in the session, falls through ranked groups, repeat when all done) and e2e: Free style tap → Choose → move → last set → Choose → Finish.

## D-014 · 2026-12-10 · Free style: done list at the top of the Choose step (UI/UX)
Status: accepted (2026-12-10, per user feedback 2026-12-09-195903 on v0.4.0: "after my exercise is done, it should stay at the top, showing a list of exercises that I've already done")
Context: On the free-style Choose step (rest running) the user only saw green dots in the step strip and a "One more set" row for the last move; nothing named what the session had done.
Decision: We will show a "DONE · N" list as the first block of the Choose content, under the step strip, above NEXT MOVE: one 56 row per entry with ≥ 1 logged set, oldest → newest (newest next to the suggestion), tile 40 + name + set summary ("3 × 10 @ 35 lb", components.md "Set summary") + a 48 [+] "one more set" button. Collapsed to the newest 3 rows (2 when the viewport is < 700 high) with "Show all"/"Show less". Row tap reviews/edits that move (review dock: "One more set" / "Next move"). The [+] replaces the single "One more set · <name>" row. The step strip stays. Plan workouts get no on-screen done list; the Exercise list sheet in both kinds shows the set summary on done rows. Spec: ui/free-style.md §Done list.
Consequences: the stored "one more set target" goes away (each row has its own [+]); a done-list expanded flag is session state; at 375×667 the moves list starts below the fold once moves are done (search still visible).
Rejected options: sticky done list (too tall at 375×667); newest-first (rows shift under the thumb, newest far from the next decision); a separate sheet/tab; only in the Exercise list sheet (a tap away; user wants it on the page); done list in the Move step or in plan workouts (logging needs the space; plan order is already visible); inline set editing in the list.
Confirmation: designer screenshot review at 375×667, 390×844, 430×932, 1280×800 (Choose with 0, 2, 5 moves, collapsed/expanded, rest running); swe unit tests for the set summary forms and e2e: finish a move → row appears with summary → [+] logs one more set → row summary updates.
