# Feedback

Behaviour mirrors P-001's playtest feedback overlay (`~/hogwartz/P-001-factory-game/scripts/playtest-feedback.js`, header comment) and D-003. This file fixes where it sits in this app and what differs. The feedback module is self-contained (own CSS prefix `gmfb`, own IndexedDB store `gmfb/queue`, no imports from app screens); the app only calls `window.gmFeedback.open({state})` and reads `window.gmFeedback.queued()` for the badge.

## Button (always available)

- An icon button (`feedback` icon, 44×44) in the **top bar of every screen**, including Welcome, Workout and Done. Position: right slot, the left of the two right buttons (or the only one). Colour `--text-2`.
- Never placed in the bottom half, never floating, never in the dock. Rejected: a floating bubble bottom-right like many apps (collides with Log set and the tab bar, and gets hit by sweaty thumbs).
- Badge when notes are queued offline: an 8 diameter `--warn` dot at the icon's top-right (no number).
- Also reachable from Settings → "Send feedback".

## Overlay

Full screen (z `--z-feedback`), `--bg`, safe-area padding, opened instantly. Uses the app tokens instead of P-001's hard-coded colours.

```
┌─────────────────────────────┐
│ Feedback        [My notes][×]│ title --fs-title; My notes = Secondary 44; close 44
│ ● Recording… 0:12  [mic name]│ dot --danger pulsing; level bar 8 high --success
│ ┌─────────────────────────┐ │
│ │ live transcript / text  │ │ textarea 17px+ (19 px), fills space, --surface-2, r-md
│ │                         │ │
│ └─────────────────────────┘ │
│ About: Workout B · Goblet   │ --fs-caption --text-3: the attached state, one line
│ squat · set 2 of 3          │
│ [ Do this               ⌄ ] │ native select 48 high: "Do this" (do, default) | "What do you think?" (ask; border --warn, text --warn)
│ [ [mic] Record ] [  Send  ] │ Secondary / Primary, 52 high, equal width
└─────────────────────────────┘
```

- Opening does **not** auto-start the microphone (gym noise, privacy). "Record" starts it (`mic` → `stop`, label "Stop"); the transcript streams into the text box via the Mac's Whisper (`/feedback/transcribe`) when reachable; when not reachable, the button reads "Record (needs the Mac)" disabled and typing works.
- Virtual-mic handling, silent-input warning, live transcript catch-up (`transcribe:true`, `draft:true`) exactly as P-001.
- **Send** is enabled when there is text or a recording. Send never waits: overlay closes at once, toast "Sending…" → "Sent ✓" / "Saved, will send when online" (toast component spec, top of screen). Voice-only notes: "Transcribing…" first.
- Attached state (no screenshot in this app, rejected: screenshots of a logging app add little and cost size): `{route, version, build, plan version, workout id, exercise id, set index, rest running, units, standalone, user agent}`. Never the whole history (privacy; the user sends a backup if needed).
- Rest timer keeps running while the overlay is open (timestamp-based); the end beep still plays.
- Closing with × when there is text: dialog "Discard this note?" / Danger "Discard" / "Keep writing".

## My notes

Panel over the overlay (same as P-001 D-077/D-080): list of queued notes (`--warn` chip "Waiting to send") and notes still in the server inbox ("Sent"), newest first, each row: kind chip ("Do this" neutral / "Ask" `--info`), first two lines of text, time. Tap → edit (text + kind select, Save / Delete). Editing offline queues an edit record. Back button returns to the compose view. Empty: "No notes yet."

## Transport (from D-003, for the swe)

- Endpoint base: same origin when served from the Mac (`scripts/serve.py`), the tailnet URL when on GitHub Pages. If unreachable: queue in IndexedDB and retry on load, `online`, `visibilitychange` (visible) and every 60 s; delete only after a 200; send with `offline:true` and the original timestamp.
- The Pages copy must not show errors when the tailnet is unreachable; it just queues (badge dot shows).
