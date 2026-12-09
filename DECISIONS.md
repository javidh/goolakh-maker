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
