# Feedback

Behaviour mirrors P-001's playtest feedback overlay (`~/hogwartz/P-001-factory-game/scripts/playtest-feedback.js`, header comment) and D-003. This file fixes where it sits in this app and what differs. The feedback module is self-contained (own CSS prefix `gmfb`, own IndexedDB store `gmfb/queue`, no imports from app screens); the app only calls `window.gmFeedback.open({state})` and reads `window.gmFeedback.queued()` for the badge.

## Button (always available)

- An icon button (`feedback` icon, 44×44) in the **top bar of every screen**, including Welcome, Workout and Done. Position: right slot, the left of the two right buttons (or the only one). Colour `--text-2`.
- Never placed in the bottom half, never floating, never in the dock. Rejected: a floating bubble bottom-right like many apps (collides with Log set and the tab bar, and gets hit by sweaty thumbs).
- Badge when notes are queued offline: an 8 diameter `--warn` dot at the icon's top-right (no number).
- Also reachable from Settings → "Send feedback".

## Overlay

Full screen (z `--z-feedback`), `--bg`, safe-area padding, opened instantly. Uses the app tokens instead of P-001's hard-coded colours.

**Opening starts voice recording at once** (D-013, user feedback 2026-12-09-135130: "Feedback mode should enter recording without me clicking that button"). The tap on the feedback button (or Settings → "Send feedback") is the user gesture iOS requires: call `getUserMedia` synchronously inside that tap handler, before any `await`, then build the overlay. ~~Opening does not auto-start the microphone (gym noise, privacy)~~: superseded; the user chose speed, and the red recording state below makes the mic impossible to miss.

### Recording (default state on open)

```
┌─────────────────────────────┐
│ Feedback        [My notes][×]│ title --fs-title; My notes = Secondary 44; close 44
│ ● Recording 0:12    [⌨ Type]│ row 44: dot 12 --danger pulsing (--live-pulse) + "Recording" --fw-semi --danger
│ ▂▃▅▇▅▃▂▁▂▃▅                  │   + time tabular; right: Ghost 44 `keyboard` "Type instead"; level bar 8 high --success
│ ┌─────────────────────────┐ │
│ │ live transcript / text  │ │ textarea 19 px, fills space, --surface-2, r-md; 2px --danger border while recording
│ └─────────────────────────┘ │
│ About: Workout B · Goblet   │ --fs-caption --text-3: the attached state, one line
│ [ Do this               ⌄ ] │ native select 48: "Do this" (do, default) | "What do you think?" (ask; border --warn, text --warn)
│ [ [stop] Stop ] [ Send    ] │ Secondary / Primary, 64 high (--tap-log), equal width, 8 gap
└─────────────────────────────┘
```
- While the iOS permission prompt is up (first use, or each launch for home-screen apps): status "Waiting for the mic…" `--text-2`, dot grey `--text-3`, no pulse; Send disabled until there is audio or text.
- The textarea is **not** focused on open (the keyboard would cover Stop/Send). Live transcript streams in via the Mac's Whisper (`/feedback/transcribe`) when reachable; the user may tap the text and edit while still recording (the transcript then stops overwriting, as P-001).
- **Stop**: ends recording, keeps the audio; the row reads "Recorded 0:12" `--text-2` (dot hidden); the left button becomes `mic` "Record again" (replaces the audio; text stays). Send stays enabled.
- **Send** while recording: stops and sends in one tap (the usual path: open → talk → Send = 2 taps). Send never waits: overlay closes at once, toast "Sending…" → "Sent ✓" / "Saved, will send when online" (toast component, top). Voice-only notes: "Transcribing…" first.
- **Type instead**: stops the mic, **discards** the audio, focuses the textarea (keyboard up). Row reads `keyboard` "Typing" `--text-2`; left button becomes `mic` "Record".
- **Auto-stop** at 5:00 (status "Stopped at 5:00", audio kept) and when the page goes to the background (`visibilitychange` hidden: iOS cuts the mic anyway; on return the row reads "Recorded m:ss").
- Silent-input warning and virtual-mic handling exactly as P-001.
- Rest timer keeps running while the overlay is open (timestamp-based); the end beep still plays (it may end up in the recording; acceptable).

### Mic denied or unavailable
- Permission denied (now or earlier; iOS answers at once without a prompt): no recording. Row: `alert` 20 `--warn` + "Mic is off" `--warn`; under it `--fs-caption --text-2` "Allow it in iOS Settings › Apps › Safari › Microphone." The textarea is focused (typing is the fallback), left button `mic` "Record" (tapping retries `getUserMedia`; a second denial just shows the same row, no loop). Each new open tries once again (the user may have allowed it meanwhile).
- No mic or no MediaRecorder (some desktops): row `keyboard` "Type your note" `--text-2`; Record button hidden, Send full width; textarea focused.

### Mac or Whisper not reachable (offline, Pages without the tailnet, whisper-server down)
- **Recording still starts and works.** ~~"Record (needs the Mac)" disabled~~: superseded (D-013). Status row adds `--fs-caption --text-2` "· text later" after the time; the textarea placeholder reads "Words appear after sending. You can also type."
- Send queues the note **with its audio** (`transcribe:true`) in IndexedDB; the Mac transcribes it on delivery. If the Mac is reachable but Whisper is down, the server stores the audio file with the note (the inbox keeps the `.m4a`), toast "Sent ✓".
- Badge dot on the feedback button while anything is queued (below).

### Closing
- × (or Back gesture) with **< 2 s of audio and no text**: closes at once, audio discarded, no dialog (an accidental open costs nothing).
- × with ≥ 2 s of audio or any text: dialog "Discard this note?" / Danger "Discard" / "Keep recording" (while recording; the mic keeps running under the dialog) or "Keep writing".

### Other
- **Send** is enabled when there is text or ≥ 1 s of audio.
- Attached state (no screenshot in this app, rejected: screenshots of a logging app add little and cost size): `{route, version, build, plan version, session kind, workout id, exercise id, set index, rest running, units, standalone, user agent}`. Never the whole history (privacy; the user sends a backup if needed).
- VoiceOver: on open announce "Recording. Double-tap Stop or Send." (live region); the status row is `role=status`.
- Rejected: a hold-to-talk button (needs a steady thumb; the user asked for zero taps); auto-send on silence (gym noise never goes silent; the user may pause to think); a recording indicator only in the dot (the 2px red textarea border and "Recording" word make it readable at arm's length).

## My notes

Panel over the overlay (same as P-001 D-077/D-080): list of queued notes (`--warn` chip "Waiting to send") and notes still in the server inbox ("Sent"), newest first, each row: kind chip ("Do this" neutral / "Ask" `--info`), first two lines of text, time. Tap → edit (text + kind select, Save / Delete). Editing offline queues an edit record. Back button returns to the compose view. Empty: "No notes yet."

## Transport (from D-003, for the swe)

- Endpoint base: same origin when served from the Mac (`scripts/serve.py`), the tailnet URL when on GitHub Pages. If unreachable: queue in IndexedDB and retry on load, `online`, `visibilitychange` (visible) and every 60 s; delete only after a 200; send with `offline:true` and the original timestamp.
- The Pages copy must not show errors when the tailnet is unreachable; it just queues (badge dot shows).
