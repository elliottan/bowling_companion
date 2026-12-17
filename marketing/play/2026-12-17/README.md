# Google Play graphics, 2026-12-17

The store graphics for Headpin's Google Play listing (the spec is the
"Graphics" section of `docs/PLAY-LISTING.md`). English only. Nothing here
shows the shot tracer or Labs, and nothing is iPhone-only: the screens were
taken with the app told it is the Android app, which hides Labs, under an
Android status bar, in a drawn Android phone with a punch-hole camera.

| File | Size | Notes |
|---|---|---|
| `icon-512.png` | 512 x 512, RGBA (32-bit), 12 KB | Play's app icon, full bleed; Play rounds the corners |
| `feature-graphic.png` | 1024 x 500, RGB (24-bit), 230 KB | Required by Play. Artwork, no screenshot |
| `captioned/01..08-*.png` | 1080 x 1920 (9:16), RGB, 1.3 to 1.6 MB each | The set to upload, in this order |
| `plain/01..08-*.png` | 1080 x 1920 (9:16), RGB, 0.2 to 0.8 MB each | The same screens with no caption or phone, for a press kit |

## The screenshots

| # | File | Screen | Headline | Under it |
|---|---|---|---|---|
| 1 | `01-score` | The scorer in the tenth, the 10 left standing, ball and line beside it | Score every shot. | Tap the pins you left. Unlimited games. |
| 2 | `02-line` | The lane view, the line over 2019 PBA Shark 48 | Remember every line you threw. | Your line drawn over the oil, shot by shot. |
| 3 | `03-arsenal` | The arsenal | Your whole arsenal, in one place. | Every ball you own, with no cap on the bag. |
| 4 | `04-stats` | Stats: average, the trend chart, the first-ball card | Know what's working. | Your average, pocket and spares, over time. |
| 5 | `05-catalog` | A catalog ball's page (Storm Phaze Crimson) | Over 800 balls, one tap. | Specs and photos. Build your bag from them. |
| 6 | `06-pattern` | An oil pattern's page (2019 PBA Shark 48) | See the oil before you throw. | Load tables and the oil drawn on the lane. |
| 7 | `07-layout` | The layout lab as it opens | See a layout before you drill it. | Dual angle and Storm VLS, drawn from your PAP. |
| 8 | `08-pro` | Stats scrolled to the Pro cards (first ball: pocket, carry, strike) | Go deeper with Pro. | Carry, strike, ball by ball, alley by alley. |

The captions are the English App Store ones (`scripts/app-store/captions.mjs`,
the plan in `docs/APP-STORE-LISTING.md`). Number 8 carries the gold Headpin Pro
badge over its caption, as in the App Store set. The App Store set's 9 (Home)
and 10 (History) are left out: Play takes eight.

## How they were made

All from the repo root.

**Icon and feature graphic** (no dev server needed):

```
PLAY_OUT=marketing/play/2026-12-17 node scripts/play/graphics.mjs
```

It runs `scripts/native/icons.mjs` with `ICON_PLAY_OUT=<file>`, which writes
only the 512 icon (the same pin and felt as the launcher icons, pin at 66% of
the height as on the iOS icon) and nothing under `ios/` or `android/`. Then it
renders `scripts/play/feature-graphic.html` in Chromium at 1024 x 500 with that
icon set in it, and saves it without alpha. The feature graphic is the landing
page's hero: night navy `#0b1220`, the mint and amber glows, the drawn lane
with the ball's path into the pocket, the icon, "Headpin" and "Bowling score &
stats". The name and line sit between x 170 and 670 and y 150 and 350, inside
the 15% margins; only the lane, which is decoration, runs to the edge.

**Screenshots** (they drive the real app on the dev server):

```
npm run dev
SHOTS_STATE=/tmp/headpin-state.json SHOTS_DIR=/tmp/shots HELP_DIR=/tmp/shots/help npm run shots
STORE_TARGET=play STORE_STATE=/tmp/headpin-state.json \
  STORE_OUT=marketing/play/2026-12-17 node scripts/app-store/screenshots.mjs
```

`STORE_TARGET=play` is the Play mode of the App Store script: the app is told
it is the Android app (`scripts/play/android.mjs`), the screen is 405 x 720
points at 8/3 (exactly 1080 x 1920) with Android's safe areas and an Android
status bar (clock left; Wi-Fi, signal, battery right), the first eight screens
are taken, the captioned set is drawn by `scripts/play/frame.html` (the App
Store frame scaled to 9:16, with the phone fitted whole under the caption), and
no 6.3 inch copies are written. Without `STORE_TARGET` the script makes the App
Store set exactly as before.

On this machine Playwright's own Chromium was not installed, so these ran with
`SHOTS_CHROMIUM=/opt/pw-browsers/chromium`, and the dev server was on another
port, given as `SHOTS_BASE=http://127.0.0.1:5191` (for `npm run shots`) and
`STORE_BASE=http://127.0.0.1:5191` (for the screenshots). The saved state is
tied to that origin, so both steps must use the same one.
