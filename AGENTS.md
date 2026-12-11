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
  - on a busy machine (e.g. clip renders running) use `--workers=3`: more workers time out on page load
- Validate a plan: `node contract/validate.mjs plan/plan.json`
- Run locally: `python3 scripts/serve.py 8770` → http://127.0.0.1:8770 (serves `app/`, `/plan.json`, `/anim/` from `anim/out/`, the feedback API)
- Clip test fixture (D-007): `bash tests/fixtures/make-anim-fixture.sh` (ffmpeg; writes `tests/fixtures/anim/`, never `anim/`)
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
- The iPhone Playwright projects block service workers (requests a worker answers bypass `page.route()`); the worker
  is covered by `tests/unit/sw.test.mjs` and the `chromium-sw` project.
- Clips (D-007): `anim/out/` is served at `/anim/` (serve.py, with HTTP byte ranges: iOS plays video only from 206
  responses; the Pages workflow copies it to `app/anim/`, gitignored). No manifest = no clips, the UI as before.
  The service worker caches clips on view (cache `goolakh-clips`, kept across versions), answers Range requests with 206
  slices, and revalidates each cached clip once per worker lifetime (If-None-Match/If-Modified-Since; serve.py and
  Pages send ETag + Last-Modified): a re-render under the same name shows on the view after next. Keep the validators.
- In `app/js/app.js`, `history` is the History screen module: use `window.history` there.
- Units (D-008): stored weights are **lb** (store schema 2; schema 1 kg data is converted on load). kg is display only
  (`format.js` toDisplay/fromDisplay). Stepper steps come from equipment (5 lb, barbell 2.5), not the plan's increment.
- `app/body-map.svg` is a copy of `ui/body-map.svg` (a unit test fails when they differ): re-copy after the designer edits it.
- Playwright's iPhone 13 viewport is 390×664 (Safari chrome), i.e. compact (< 700) for height rules like the done list's
  2/3 rows; tests of the home-screen layout set 390×844 explicitly.
- A `role=button` row's accessible name includes its children's text: use `exact: true` for buttons inside rows.
- "Log set" ignores a second tap within 600 ms (ui/workout.md); fast e2e steps must go through Skip (which re-arms it).
- Places (D-010): pure logic in `places.js` (resolution) and `freestyle.js` (suggestion, search); store schema 3.
  A place with `ticked: null` = every item (migrated/fresh "Full gym"). e2e specs needing places/free style call
  `usePlacesPlan(page)` (routes `/plan.json` to `contract/fixtures/plan.places.json`); the default fixture is minor 0.
- Closing a sheet and opening another in the same tick races `history.back()`: open the next one after `afterPops()`
  (actionSheet rows already do).
- Program week counts completed **plan** sessions (free style never advances week/phase/rotation, D-010), not calendar weeks (ui/logic-for-ui.md); a phase with its own rotation
  (D-005) starts at its first workout.
- Free style (D-013) is a session on step `"choose"` with no entries until a move is chosen; ‹ on an empty one deletes
  it silently, so e2e that needs a live free session must choose a move first. The Choose suggestion is cached in
  `ctx.ui.choose` per entry count, so it stays put while the rest timer re-renders.
- Feedback opens recording at once: `getUserMedia` must stay synchronous in `open()`/Record clicks (iOS gesture rule).
  Playwright WebKit has no mic: `specs/feedback-rec.spec.mjs` fakes getUserMedia + MediaRecorder with an init script.
- Waiting on a render: `until ! pgrep -f "render.sh X"` matches its own shell and never ends (animator hung ~30 h on 2026-12-09). Wait on the PID (`wait`/`kill -0 $pid`) or a done-file instead.
