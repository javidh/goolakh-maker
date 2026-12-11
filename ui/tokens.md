# Design tokens

Copy the CSS block below into `app/` as-is (one `:root`, one light override). Every colour, size, radius and duration in the app comes from these variables; no raw hex or px for these in component CSS, except 1px hairlines.

Units: `px` in CSS = points on iPhone. "pt" in the specs means CSS px.

## CSS

```css
:root {
  color-scheme: dark;

  /* ---- Colour: dark theme (default) ---- */
  --bg:            #0E1013;  /* page */
  --bg-outer:      #07080A;  /* desktop area outside the 480px column */
  --surface-1:     #171A1F;  /* cards, top bar, tab bar */
  --surface-2:     #20242B;  /* stepper wells, inputs, list rows on cards */
  --surface-3:     #2A2F37;  /* pressed state, chips */
  --line:          #2E343D;  /* 1px borders, dividers */
  --line-strong:   #444C57;  /* focused input border (non-accent), unchecked boxes */

  --text:          #F2F4F7;  /* primary text, 15.9:1 on --bg */
  --text-2:        #A9B1BC;  /* secondary text, 8.3:1 on --bg */
  --text-3:        #737C88;  /* hints, disabled labels, 4.6:1 on --bg (only >= 14px) */

  --accent:        #FFB21A;  /* saffron: primary buttons, current set, active tab */
  --accent-press:  #E69A00;
  --accent-soft:   rgba(255,178,26,.14); /* current-set row fill, selected chip */
  --on-accent:     #1A1205;  /* text/icons on --accent, 10.9:1 */

  --success:       #3DD68C;  /* logged set tick, "done" */
  --success-soft:  rgba(61,214,140,.14);
  --pr:            #B98CFF;  /* personal records only */
  --pr-soft:       rgba(185,140,255,.16);
  --danger:        #FF5C5C;  /* delete, reset, errors */
  --danger-soft:   rgba(255,92,92,.14);
  --warn:          #FF8A3D;  /* storage not protected, backup overdue, offline queue */
  --warn-soft:     rgba(255,138,61,.14);
  --info:          #6CB6FF;  /* links, "ask" note kind */

  --scrim:         rgba(0,0,0,.62);  /* behind sheets and dialogs */

  /* ---- Muscles (D-008): body map + the animator's clip glow. Same values in both themes for the clip. ---- */
  --muscle-primary:      #FF8A4C;  /* main movers: bright ember. 6.7:1 on --clip-bg */
  --muscle-primary-edge: #FFE1CF;  /* 1.2px outline on primary shapes (2nd cue besides brightness) */
  --muscle-secondary:    #A8522E;  /* helpers: same hue, ~half the luminance. 2.9:1 on --clip-bg */
  --muscle-neutral:      #2C3139;  /* muscles not worked */
  --muscle-base:         #252930;  /* head, hands, knees, shins, feet, pelvis */
  --muscle-line:         #4A525D;  /* 0.8px outline that draws the silhouette */
  --clip-bg:             #20242B;  /* = --surface-2; the animator's background, so clips sit flush in the player */
  --clip-figure-base:    #6B727C;  /* clips only (anim/look.gd): non-muscle parts of the lighter clip figure */
  --clip-figure-neutral: #78808B;  /* clips only (anim/look.gd): muscles not worked; the body map keeps --muscle-neutral/--muscle-base */
  --chart-line:    var(--accent);
  --chart-grid:    #262B32;

  /* ---- Type ---- */
  --font:      -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-num:  -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif; /* always with font-variant-numeric: tabular-nums */

  --fs-caption: 13px;  --lh-caption: 18px;   /* labels above values, timestamps */
  --fs-small:   15px;  --lh-small:   20px;   /* secondary lines */
  --fs-body:    17px;  --lh-body:    24px;   /* body, buttons, inputs (17 = no iOS focus zoom) */
  --fs-title:   20px;  --lh-title:   26px;   /* card titles, top-bar title */
  --fs-h2:      24px;  --lh-h2:      30px;   /* exercise name in workout */
  --fs-h1:      30px;  --lh-h1:      36px;   /* screen hero (Today workout name, Done headline) */
  --fs-num:     34px;  --lh-num:     40px;   /* stepper values */
  --fs-timer:   72px;  --lh-timer:   76px;   /* rest countdown */
  --fs-stat:    28px;  --lh-stat:    34px;   /* summary stats */

  --fw-regular: 400;
  --fw-medium:  500;
  --fw-semi:    600;
  --fw-bold:    700;
  --fw-heavy:   800;   /* only: brand word, timer, stepper values */

  /* ---- Spacing (4pt grid) ---- */
  --sp-1: 4px;  --sp-2: 8px;  --sp-3: 12px; --sp-4: 16px;
  --sp-5: 20px; --sp-6: 24px; --sp-8: 32px; --sp-10: 40px; --sp-12: 48px;
  --gutter: 16px;            /* left/right page padding (plus safe-area insets) */

  /* ---- Sizes ---- */
  --col-max:      480px;     /* content column max width (desktop centers it) */
  --topbar-h:     52px;      /* + env(safe-area-inset-top) */
  --tabbar-h:     56px;      /* + env(safe-area-inset-bottom) */
  --resume-h:     56px;      /* resume-workout bar above the tab bar */
  --tap-min:      44px;      /* any tappable thing */
  --tap-log:      64px;      /* set-logging controls: stepper buttons, Log set, rest controls */
  --tap-log-compact: 56px;   /* same, when viewport height < 700px */
  --btn-h:        52px;      /* normal primary/secondary buttons */
  --icon:         24px;
  --icon-stroke:  2px;

  /* ---- Radii ---- */
  --r-sm: 8px;  --r-md: 12px;  --r-lg: 16px;  --r-xl: 24px;  --r-pill: 999px;
  --r-sheet: 20px;           /* top corners of bottom sheets */

  /* ---- Elevation (dark theme uses surface steps; shadows only on floating layers) ---- */
  --shadow-float: 0 8px 24px rgba(0,0,0,.45);
  --shadow-sheet: 0 -8px 32px rgba(0,0,0,.5);

  /* ---- Z-order (see README "Layers") ---- */
  --z-content: 0;  --z-dock: 10;  --z-bars: 20;  --z-sheet: 100;  --z-dialog: 200;
  --z-toast: 300;  --z-feedback: 400;

  /* ---- Motion ---- */
  --dur-fast:  120ms;   /* press feedback, chip toggle */
  --dur-base:  200ms;   /* dock morph stepper <-> rest, fades */
  --dur-slow:  320ms;   /* sheet slide, screen push */
  --ease-out:  cubic-bezier(.2,.8,.2,1);
  --ease-in:   cubic-bezier(.4,0,1,1);
  --press-scale: .97;   /* transform on :active for buttons */
  --live-pulse: 1600ms;  /* live dot (README "Modes", D-013): opacity 1 -> .35 -> 1, ease-in-out, infinite */
}

/* Light theme: only when the user picks Light in Settings (html[data-theme="light"]),
   or picks System and the OS is light. Dark is the default. */
html[data-theme="light"] {
  color-scheme: light;
  --bg: #F4F5F7;  --bg-outer: #E6E8EC;
  --surface-1: #FFFFFF;  --surface-2: #EEF0F3;  --surface-3: #E2E5EA;
  --line: #D8DCE2;  --line-strong: #B5BCC6;
  --text: #101317;  --text-2: #4A525D;  --text-3: #6B737E;
  --accent: #F5A300;  --accent-press: #D98F00;  --accent-soft: rgba(245,163,0,.18);  --on-accent: #1A1205;
  --success: #12A564;  --success-soft: rgba(18,165,100,.12);
  --pr: #7A4DDB;  --pr-soft: rgba(122,77,219,.12);
  --danger: #D92D2D;  --danger-soft: rgba(217,45,45,.10);
  --warn: #C85A12;  --warn-soft: rgba(200,90,18,.12);
  --info: #1F6FC4;
  --scrim: rgba(10,12,15,.45);
  --chart-grid: #E2E5EA;
  --muscle-primary: #B83C0A;  --muscle-primary-edge: #5A1C03;  --muscle-secondary: #F0A47C;
  --muscle-neutral: #E8EBEF;  --muscle-base: #F1F3F6;  --muscle-line: #B5BCC6;
  /* --clip-bg stays #20242B: clips are rendered once, on dark; the player keeps a dark box in light theme */
  --shadow-float: 0 6px 20px rgba(16,19,23,.16);
  --shadow-sheet: 0 -6px 24px rgba(16,19,23,.18);
}

@media (prefers-reduced-motion: reduce) {
  :root { --dur-fast: 0ms; --dur-base: 0ms; --dur-slow: 0ms; --press-scale: 1; --live-pulse: 0ms; } /* 0 = static dot */
}

/* Compact phones (375x667 and landscape): shrink set-logging controls only. */
@media (max-height: 699px) {
  :root { --tap-log: var(--tap-log-compact); --fs-timer: 60px; --lh-timer: 64px; }
}
```

## Base rules the engineer applies once

- `html, body { background: var(--bg); color: var(--text); font: var(--fw-regular) var(--fs-body)/var(--lh-body) var(--font); -webkit-text-size-adjust: 100%; }`
- On viewports wider than `--col-max`: `body { background: var(--bg-outer); }` and the app column `#app { max-width: var(--col-max); margin: 0 auto; background: var(--bg); min-height: 100dvh; }`. Fixed bars (top bar, tab bar, dock, toast) are positioned inside the same column width: `left: 50%; transform: translateX(-50%); width: min(100%, var(--col-max));`.
- Every number a user reads or sets (weights, reps, timers, stats, dates in lists) uses `font-family: var(--font-num); font-variant-numeric: tabular-nums;`.
- `button, a, [role=button] { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }` and `:active { transform: scale(var(--press-scale)); transition: transform var(--dur-fast) var(--ease-out); }`.
- Focus ring (keyboard/desktop): `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`.
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`, `<meta name="theme-color" content="#0E1013">` (light: `#F4F5F7`).
- Manifest: `"display": "standalone"`, `"orientation": "portrait"`, `"background_color": "#0E1013"`, `"theme_color": "#0E1013"`.

## Icons

Inline SVG, 24×24 viewBox, `stroke: currentColor; stroke-width: var(--icon-stroke); fill: none; stroke-linecap: round; stroke-linejoin: round`. No icon font, no emoji as icons. Needed set (names used in the specs):
`today` (calendar with dot), `history` (clock with arrow), `progress` (rising line), `plan` (list with checks), `settings` (gear), `feedback` (speech bubble with dot), `close` (×), `back` (chevron left), `more` (three dots horizontal), `minus`, `plus`, `check`, `play`, `pause`, `skip` (forward to bar), `swap` (two arrows), `info` (i in circle), `note` (pencil on lines), `trash`, `edit` (pencil), `flame` (streak), `trophy` (PR), `mic`, `stop` (square), `sound-on`, `sound-off`, `share`, `upload`, `shield` (storage protected), `alert` (triangle), `clock` (duration, rest), `sets` (three stacked bars), `weight` (plate), `arrow-up`, `arrow-down`, `arrow-flat`, `chevron-down`, `place` (map pin, D-010), `search` (magnifier, D-010), `free-style` (compass: circle with a diamond needle, D-013), `keyboard` (rounded rect with 3 key dots and a space bar, D-013).

Equipment icons (D-008, one per plan `equipment` value, same stroke style): `eq-barbell` (bar with two plates each side), `eq-dumbbell` (short bar, one block each end), `eq-machine` (weight stack: 4 stacked rects with a pin), `eq-cable` (pulley circle with a line down to a handle), `eq-bodyweight` (standing figure), `eq-kettlebell` (bell with handle loop), `eq-bench` (flat bench side view), `eq-other` (circle with three dots). Each has an accessible label equal to the equipment word ("Dumbbell").

## Muscle colours: why these values

**Body map** (in-app SVG): checked with the Machado CVD matrices (protan, deutan, tritan) on `--clip-bg`: primary vs secondary ≥ 2.0:1 and secondary vs `--muscle-neutral` ≥ 2.0:1 in normal vision and all three simulations, so the difference is carried by **brightness**, not hue. Primary also gets a light edge (`--muscle-primary-edge`) in the body map and a bloom in clips, a second cue that survives greyscale. Light theme reverses the brightness (more ink = more work): primary vs secondary ≥ 2.5:1 in all simulations.
- ~~The animator renders clips with exactly `--muscle-primary` (emissive glow), `--muscle-secondary` (flat, no glow), `--muscle-neutral` for other muscles, `--muscle-base` for non-muscle parts, on `--clip-bg`.~~ Changed 2026-12-09 (animator lightened the clip figure): clips use exactly `--muscle-primary` (emissive glow), `--muscle-secondary` (flat, no glow), `--clip-figure-neutral` for other muscles, `--clip-figure-base` for non-muscle parts, on `--clip-bg`. Colours never change within a clip.
- **Clip rule** (replaces the 2:1 brightness rule for clips only): primary is the brightest muscle colour, 1.71:1 above `--clip-figure-neutral`, plus the emissive glow and bloom as a second cue that survives greyscale. Secondary is **not** separated by brightness (it is 1.34:1 darker than `--clip-figure-neutral`); it is told apart by **hue**: warm ember brown against the cool grey figure. Muscle names stay readable without colour in the How-to sheet chips and the body map next to the clip, which keep the brightness rule above.
- Rejected: red/green (main/helper) pairs (fail for ~8% of men); hue-only pairs at equal brightness; reusing `--accent` (saffron means "tap me / current set" everywhere else); `--pr` purple (reserved for records).

## Brand mark

The word "Goolakh" in `--fw-heavy`, `letter-spacing: -0.02em`, colour `--accent`; "Maker" in `--fw-semi`, `--text`. No logo image needed in v1; the app icon (192/512 PNG + 180 apple-touch-icon) is a saffron `--accent` rounded square with a dark `--on-accent` dumbbell glyph, swe draws it as SVG and exports.
