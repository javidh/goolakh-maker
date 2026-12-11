# Goolakh Maker

`P-002 · Status: Active · Appetite: TBD · Last verified: 2026-12-10 @ c53f6d8 + uncommitted v0.4.0`

## 1. Bottom line [human]
TODO(human): one-sentence pitch, then 2–4 sentences on where it stands, in your own words.

## 2. Resume here [agent]
- **Stopped at:** v0.3.0 + 35 exercise clips live on https://javidh.github.io/goolakh-maker/ (lb units, visual UI, body map; MakeHuman CC0 body rendered in Godot, muscles glow, every brief coach-approved; D-007..D-009). Personas: coach, ui-ux-designer, swe, animator. Gate: 106 unit, server, 33 Playwright, both validators.
- **Left:** user's first real workout on iPhone; serve.py running again after the reboot (2026-12-09; whisper-server not started, so voice notes queue as text only); feedback inbox `feedback/inbox/` (processed notes in `feedback/processed/<date>/`).
- **In flight (2026-12-09):** feedback `processed/2026-12-09/` routed; all three agents DONE, nothing committed. animator: lighter figure, 35 clips re-rendered (awaiting user OK). designer: ui/places.md, ui/free-style.md, D-010 proposed. coach: plan minor 1 (86 exercises, 31 bodyweight, equipmentItems, muscleGroups, freestyle), D-011 proposed, fixture contract/fixtures/plan.places.json. Validator + 106 unit green.
- **Building (2026-12-09):** user said yes to all three (D-010, D-011 accepted; figure lightness OK). swe DONE: places + free style, v0.4.0, gate green (166 unit, 46 mutants killed, serve, 41 e2e with --workers=3), conflicts settled in D-012. animator: 51 new clips + briefs, still running. Nothing committed.
- **Feedback round 2 (v0.4.0 on Mac copy):** 4 notes (Today mode unclear, feedback auto-record, remove Learn the moves from Today, free style = one move at a time "buffet") → designer DONE (D-013: modes, auto-record, phase chip removed, free style one move at a time; supersedes D-010(4), D-012(4)); swe DONE on top of v0.4.0 (177 unit, 55 mutants killed, 47 e2e; minor spec gaps listed by swe, accepted). Live on the Mac copy :8444 now (network-first SW).
- **Feedback round 3 (2026-12-10): DONE.** SW clips now stale-while-revalidate (serve.py sends ETag/304); free-style done list (D-014; [+] on an early-ended move = one more set to log, director OK). Gate: 187 unit, 64 mutants killed, 41 serve, 52 e2e.
- **Animator (2026-12-10):** all 51 new clips rendered 2026-12-09 10:10 (86 in manifest); agent hung on a self-matching `pgrep -f` wait loop, killed. validate-anim fails only on "not approved by the coach" for new clips.
- **Next action:** v0.4.0 ready, full gate green 2026-12-10 (validators 86/86, 187 unit, 64 mutants, serve, 52 e2e); all 86 clips coach-approved. Ask user to commit + push (deploys to Pages).
- **Parked:** clip secondary muscles now differ from neutral by hue only (1.34:1; body map beside the clip carries it; add outline/texture cue if colour-blind check fails); glute-bridge glutes show only in profile (accepted); spec simplifications (hold timer one beep, History "Show more", no PR fade); human sections 1, 3–7.

## 3. Why [human]
TODO(human): the problem as one concrete story, and who it's for.

## 4. Done looks like [human]
TODO(human): a short future-dated "release note" of the finished thing, plus 3–5 success criteria.

## 5. Pillars [human]
TODO(human): 3–5 design pillars that every decision is filtered through.

## 6. Appetite and constraints [human]
TODO(human): time budget per phase and what happens when it runs out; hard constraints (platform, budget, licenses).

## 7. No-gos [human]
TODO(human): plausible things you are deliberately NOT doing, each with a one-line reason.
