# Exercise clip (D-007, `contract/ANIM.md`)

Some exercises have a looping demo clip: square 720×720 mp4 (2–5 s, no audio, ≤ 400 KB) and a jpg poster (start position). The primary/secondary muscles of the exercise glow in `--muscle-primary` / `--muscle-secondary` (tokens.md, D-008), matching the body map next to it. The app reads `anim/manifest.json`; **no manifest entry = no clip**: no empty boxes; the body map and the text steps (expanded) carry the how-to.

Where it shows (and nowhere else: not History, Progress, Today, Done):

| Place | Size (pt) | Plays? |
|---|---|---|
| Workout exercise card (workout.md §2) | thumbnail 72×72 (64×64 when height < 700), left of the body map | never; poster only |
| How-to sheet (workout.md §3) | square, side = min(content width, 40% of viewport height) | autoplay muted loop when allowed, else poster + play button |
| Plan workout detail rows (plan.md) | 48×48 | never; poster only |

The only place a clip moves is the How-to sheet, which the user opened on purpose.

## Thumbnail (card and plan rows)

- `<img>` of the poster, `object-fit: cover`, radius `--r-md` (card) / `--r-sm` (plan row), background `--surface-2` while loading, poster fades in `--dur-base`.
- Accessible name of the player: "<exercise> demo, muscles highlighted".
- Card thumbnail carries a play badge: 28 circle, `--scrim` fill, `play` icon 16 white, inset 4 from its bottom-right corner. It tells the user "there is a moving demo inside", nothing plays here.
- Tap target: the thumbnail itself (≥ 64, so above `--tap-min`). Tap → How-to sheet. Accessible name: "How to do <exercise name>, video".
- Poster failed to load (offline and not cached): keep the box, `--surface-2`, `info` icon 24 `--text-3` centred. Still tappable.
- Loading: `loading="lazy"`, `decoding="async"`; poster only. The thumbnail never loads the mp4.

## Player (How-to sheet only)

```
┌────────────────────────────┐  square, radius --r-lg, --surface-2 behind
│                            │
│     poster / video         │
│          ( ▶ )             │  play button: 64 circle --scrim, play icon 32 white
│                            │  only when not playing
└────────────────────────────┘
```
- `<video muted playsinline loop preload="none" poster=…>`, no native controls, no audio UI.
- **Autoplay rule**: after the sheet's slide-in finishes, call `play()` only if `prefers-reduced-motion` is not `reduce`. If the promise rejects (iOS Low Power Mode, data saver, any policy), show the poster + play button, no error text. Never retry autoplay on its own.
- **Reduced motion**: never autoplay. Poster + play button. A tap plays the loop (user chose it); it does not carry over to the next sheet open.
- Tap anywhere on the player toggles play/pause; play button shows while paused. Accessible names "Play demo" / "Pause demo".
- Pause when: the sheet closes, `visibilitychange` → hidden, a swap replaces the exercise (the player then loads the new exercise's poster, stopped). The video element is removed on sheet close so it never decodes in the background.
- Buffering after play: a 32 spinner over the poster, shown only after 400 ms (fast loads show nothing).
- **Video failed** (offline and not cached, decode error): poster stays (or `--surface-2` if it failed too), centre shows `alert` 24 `--text-2` and "Clip not available offline." `--fs-small` `--text-2` plus Ghost "Try again". Same rect, no layout jump. The text steps below stay readable; the clip is never required.
- Data: one clip is fetched only when the sheet opens (autoplay) or on the play tap; the service worker caches it on view (D-007).

## Rect rules

- ~~Card: thumbnail top-right of a text header~~ (D-008): the card header row is thumbnail 72 + 8 + body map 72 high + 12 + name/meta column; row height = max(72, text column). Long names may wrap to 2 lines (+30). No clip → thumbnail absent, the row is body map + text.
- At 375×667 the content area between step strip and dock is ≈ 299 pt. After every log and on step entry, the current ("now") set row's rect must lie fully inside it (existing auto-scroll). The dock's height and top edge never change because of a clip.
- Nothing about the clip may be inside or over the dock. The thumbnail is in scroll content (`--z-content`).
- Sheet player: top edge directly under the sticky sheet header + 8; at 375×667 (sheet 92% ≈ 613) side = 267, leaving ≥ 280 for steps; at 390×844 side = 338. Desktop: side = min(448, 40vh).

## Rejected

- Autoplaying the loop on the workout card: battery over a 45 min session with Wake Lock on, motion in peripheral vision while resting, and one video per card decoding for nothing.
- Expanding the thumbnail inline on the card: pushes the "now" set row under the dock at 375×667.
- Full-width clip on the card: ≈ 343 pt tall, the set rows leave the screen at every viewport.
- Prefetching all clips at install: ~14 MB on cellular for clips the user may never open.
- Slow-motion toggle and native video controls: extra targets for sweaty thumbs; clips are 2–5 s loops already.
- A Settings switch for autoplay: Low Power Mode and reduced motion already cover battery and motion; revisit if users ask.
