# AGENTS.md: Goolakh Maker

Project intent, status and where we stopped: read `PROJECT.md` (sections 0–2 first).
Decisions and rejected options: `DECISIONS.md`.

## Commands
No build step: `app/` is served as is. Run from the repo root unless noted.
- Unit tests (logic, store, backup, feedback queue, service worker): `node --test tests/unit`
- One unit file / one test: `node --test tests/unit/schedule.test.mjs` · `node --test --test-name-pattern="phase rotation" tests/unit`
- Red check for code written before its test (D-006): `bash tests/mutants.sh` (every mutant must print `killed`)
- Server test: `python3 tests/serve_test.py`
- Browser tests (WebKit iPhone 13 + iPhone 8, Chromium for the offline service worker): `cd tests/e2e && npm ci && npx playwright test`
  - one spec / project: `npx playwright test specs/workout.spec.mjs --project=iphone-webkit`
- Validate a plan: `node contract/validate.mjs plan/plan.json`
- Run locally: `python3 scripts/serve.py 8770` → http://127.0.0.1:8770 (serves `app/` + `/plan.json` + the feedback API)
- Mac copy on the tailnet: `scripts/up.sh` (idempotent: serve.py on :8770 in the background, logs in `.logs/`, then
  `tailscale serve --bg --https=8444 http://127.0.0.1:8770`; leaves :443 and :8443 alone). Check: `tailscale serve status`.
  Restart after changing serve.py: `pkill -f "scripts/serve.py 8770"; scripts/up.sh`
- Icons: `python3 scripts/make-icons.py` (writes `app/icons/*.png`)
- Release: bump `APP_VERSION` in `app/config.js` and `VERSION` in `app/sw.js` together (a unit test checks they match);
  push to `main`/`master` → `.github/workflows/pages.yml` validates the plan, runs unit tests, deploys `app/` to Pages.

## Gotchas
- `app/plan.json` is generated and gitignored. `scripts/serve.py` answers `/plan.json` from `plan/plan.json` (fixture
  `contract/fixtures/plan.min.json` when missing; `GK_PLAN` overrides); the Pages workflow copies it at deploy time.
  A plain static server (`python3 -m http.server`) has no plan, so the app shows "Couldn't load the training plan."
- `feedback/` (the inbox) is gitignored: the repo is public. Feedback from Pages goes to the tailnet URL in `app/config.js`.
- Playwright's WebKit has no service workers: the offline test runs in the `chromium-sw` project only.
- A `role=button` row's accessible name includes its children's text: use `exact: true` for buttons inside rows.
- "Log set" ignores a second tap within 600 ms (ui/workout.md); fast e2e steps must go through Skip (which re-arms it).
- Program week counts completed sessions, not calendar weeks (ui/logic-for-ui.md); a phase with its own rotation
  (D-005) starts at its first workout.
