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
