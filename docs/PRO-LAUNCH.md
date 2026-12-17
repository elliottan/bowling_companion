# Headpin Pro: the launch plan

The plan for ADR-154: a free app with one Pro unlock (US$9.99, one-time), sold
only through the store apps, with no accounts and no server. The iOS app ships
first. The app is free to download; Pro is one purchase inside it, tied to the
bowler's Apple ID, not an account or a second app. Its button can read "Unlock
everything" where "Pro" might sound like a subscription. This file is a plan, not a record. When the work is delivered it moves to
`archive/`, and what it settled lives in ADR-154, the code and the changelog.

## The rule behind the split

1. **Recording is free.** Anything a bowler enters can be entered without Pro:
   every shot, ball, line, lane, pattern and note. A bowler who buys Pro later
   finds their whole history already analysed.
2. **Reading deeper is Pro.** Pro is the analysis that turns those records into
   a decision: which ball, which line, which leave costs the most.
3. **Nothing a bowler has is ever locked.** History, backup and export are free
   forever, and a Pro screen never hides data, only the analysis of it.
4. **The catalog and patterns are free everywhere,** photos and sheets included
   (ADR-154, ADR-061).
5. **Whatever travels is free to see.** Share cards and shared links are how new
   bowlers find the app, so making and sending one is never behind Pro, and a
   link opens for anyone, on the web or in the app. Without Pro the sandbox and
   the layout lab open to read: the line or layout, shared or not, is drawn in
   full with its numbers, and it can be shared on. Moving the line or changing
   the layout's three numbers is Pro; the lab's PAP, hand, grip, core and
   notation stay free (ADR-170). Turning the drawn ball to look at it is reading, so it
   stays free. Neither screen saves anything, so there is no copy to keep.

## Free and Pro, feature by feature

A proposal for the owner to confirm before the gating is built. Everything here
is built and free today, so with no bowlers yet nothing is taken from anyone.

| Area | Feature | Free | Pro | Why |
|---|---|---|---|---|
| Scoring | Pin-by-pin scoring, the 10th frame, fouls, undo, fixing a shot in a finished game | ✓ | | Table stakes in every app |
| Scoring | Sessions with alley, lane, pattern and type; score first, file later | ✓ | | Recording |
| Scoring | Ball, stance, target and breakpoint on each shot, strike-ball moves | ✓ | | Recording, and what Pro later reads |
| Scoring | Spare lines: the shot a leave opens with, and lines that follow your moves | ✓ | | Part of entering a shot, not analysis |
| Scoring | The game on the iPhone's Lock Screen, Dynamic Island and Apple Watch (ADR-221, ADR-227) | | ✓ | A convenience of the iPhone app, not part of keeping score: every ball is still entered and read without it (ADR-244) |
| History | Every session and game, filters, reopening a game | ✓ | | The bowler's own data |
| History | Backup, export and import | ✓ | | Never gate the bowler's data |
| Stats | Average, high game and series, game count, score trend chart | ✓ | | What every free app shows |
| Stats | Pocket %, on the First ball card and the chart (ADR-201) | ✓ | | The bowler enters it at every frame |
| Stats | Spare %, every leave, leave shares and spare conversion by leave, on Stats, Spare lines and a leave's sheet (ADR-201) | ✓ | | Core to every bowler; given away |
| Stats | Carry %, strike %, strike on strike, first-ball pins, most strikes in a row: on the First ball card and as chart metrics (ADR-201) | | ✓ | The read of what the first ball does, beyond where it went |
| Stats | Your best ball's row, and its details in View all | ✓ | | A taste (ADR-167, ADR-174) |
| Stats | Every other ball's row and details | | ✓ | Equipment depth |
| Stats | The chart of the average, the pocket and the spare, by session and by game slot (ADR-201) | ✓ | | The free numbers, over time |
| Home | Tonight, profile, first run, guides | ✓ | | Getting started |
| Game plan | What you'd average with your best ball there | ✓ | | A taste (ADR-167) |
| Game plan | What you'd average with each other ball there | | ✓ | Reads across sessions, the deepest read in the app. Its lines (best lines, the last session, line changes) are off the screen for now (ADR-163) |
| Lane | A shot's line drawn on the lane, behind its info button | ✓ | | Seeing what you entered |
| Lane | Dragging a shot's line on that lane, from score entry | | ✓ | Same as the sandbox (ADR-165). Typing the boards stays free |
| Lane | The sandbox, read-only: any line drawn on the lane, its pattern, the other hand | ✓ | | Seeing a line, the best preview of Pro |
| Lane | The sandbox: moving the line, quick moves, its hook shape | | ✓ | A tool for planning, not recording |
| Lane | Lane notes | ✓ | | Recording |
| Arsenal | Your balls, unlimited, retiring a ball and keeping its history | ✓ | | Some apps cap the arsenal, but a cap gates the bowler's own data |
| Arsenal | A ball's name, weight, catalog link, and setting or reading its layout's numbers (ADR-193) | ✓ | | Recording |
| Arsenal | View layout: a ball's own layout drawn in the lab (ADR-193) | | ✓ | Seeing your own layout drawn is what a free layout field would otherwise give away |
| Layout lab | Reading a layout: the drilled ball, both notations, what it will do, turning the ball to look | ✓ | | Seeing a layout, the best preview of Pro |
| Layout lab | Your PAP, hand and grip, the core, and which notation to read (ADR-170) | ✓ | | Trying the drawn layout against your own hand is the taste |
| Layout lab | Changing the three numbers: the sliders and the presets | | ✓ | Equipment depth (the Paddock and BowlSheet sell this alone) |
| Catalog | Every ball, its specs and photo, search and filters, asking for a missing ball | ✓ | | ADR-154: nobody pays for the data |
| Patterns | Every pattern, its load table, the oil on the lane, its original sheet, asking for one | ✓ | | Same |
| Sharing | Night, line and layout share cards, and the links they carry | ✓ | | How new bowlers find the app |
| Sharing | Opening a shared line or layout to read | ✓ | | A link opens for anyone, and is the best preview of Pro |
| Sharing | Changing a shared line or layout (moving it, turning the ball) | | ✓ | That is the sandbox and the layout lab |
| Shot tracer | One trace, to see what it does (ADR-282) | ✓ | | A taste |
| Shot tracer | Every trace after the first: the line and readings from a video (ADR-282) | | ✓ | The deepest read of a shot, and costly to build; not in the Android app yet |
| Appearance | Light, dark and the Felt accent | ✓ | | Everyone |
| Appearance | Four more accent colors (Ocean, Sunset, Grape, Rose) | | ✓ | Looks only, so it takes nothing away (ADR-164) |

The deeper reads come from the same records, so they need nothing new stored.

## One web address

The web app is `headpin.app/app`: the landing page, guides and shared links all
open it, and a home screen install from it opens it. The owner's copy at
`headpin.app/score`, which opened with Pro, is gone, and the address redirects
to `/app` (ADR-190). Pro is tested in the iPhone app, with a purchase. On the
dev server only, `/app?pro` opens Pro, for the e2e suite and the screenshot
scripts; a build drops it (`devProUnlock` in `src/lib/pro.ts`).

Until the app is listed, `/app` shows the locked app too, so the free tier can be
checked on the web before an iPhone rebuild (`LOCK_FREE_WEB` in
`src/lib/appStore.ts`, ADR-166). The Pro page's button then says the app is not in
the App Store yet. The Android app sells Pro through Google Play (ADR-277).

## How Pro shows where it is locked

On the web always, and in the app before purchase. It follows
`docs/DESIGN-LANGUAGE.md` and invents no new chrome.

- **A locked card is a teaser** (ADR-163, ADR-173): its first lines, lightly
  blurred and fading out, with a lock on them, and the whole teaser is the tap. A screen
  with several says what Pro adds once, in a banner at its foot with the one
  button: "Get Headpin Pro" in the app, "Get the app" on the web.
- **A locked list is a taste** (ADR-167): its first rows in full, then one row
  blurred under the mark, and nothing after: the best ball on Stats and on the
  Game plan. Every leave is free (ADR-201).
- **A locked chart metric keeps its chip** (ADR-201), with a lock beside its
  name, and a tap goes to Pro rather than plotting. The First ball card shows
  the pocket in full and blurs the rest under one lock.
- **Locked controls stay in place** (ADR-167, ADR-170, ADR-202, ADR-203): the
  layout lab's three sliders, drawn as they are, and the lane's peg fields,
  lightly blurred, stay where they are, out of reach, under the lock alone;
  each point of the line on the lane carries a lock too. The values they hold stay readable
  (on the notation boxes above the lab's sliders, on the lane's own labels),
  since reading is free.
- **Every one of those opens the Pro page first** (ADR-164): what Pro adds, in a
  picture and a sentence each (ADR-176), and then the one button that
  charges, with Restore purchase. Nothing charges from a tap on a card.
- **A standing banner on Home** for a bowler without Pro, which locks nothing and
  opens that page. It is the free app's one visible ad for Pro.
- **Pro has its own mark** (ADR-167): the pin on graphite, gold bands, "PRO"
  under it. It heads the Pro page, sits on the Home banner, the Stats banner and
  the Settings row that open it, and replaces the app's mark on Home once Pro is
  owned. A bowler who bought it also gets a small "Pro" label beside their name
  in Settings and the extra accent colors in Appearance. The app's home screen
  icon is not changed yet: an alternate icon needs the mark drawn at the store's
  sizes and a native call.
- **No popups, no counters, no nags.** Nothing appears during scoring, nothing
  repeats on a timer, and a card the bowler has seen stays quiet.
- **The card may show the bowler's own count** ("Your 214 leaves, by pin") but
  not the analysis.
- **No timed trial.** A free period that ends is the complaint bowlers raise most
  ("worked for eight weeks, then asked for money").
- On the web, Android gets "Get the app" only once the Play listing exists, and
  until then the card names the iPhone app.

## Catalog and pattern updates without a connection

Nothing needs a connection to work. A connection only brings new balls and
patterns.

- **The web app today** fetches `catalog/catalog-manifest.json` whenever it is
  online and reloads the catalog when the version moved
  (`src/services/ballCatalogRepository.ts`). The service worker keeps the last
  copy for offline. Patterns ride the same bargain (ADR-104).
- **The store apps** ship a snapshot of `catalog.json` (about 1 MB) and
  `patterns.json` (about 0.3 MB), so a fresh install works offline. When online,
  they run the same version check against `https://headpin.app` and keep the
  newer copy on the device. A new ball reaches app users without an app release.
- **Photos and sheets are not bundled.** About 53 MB of photos and 57 MB of sheets
  live in `public/catalog/` today, and Capacitor would ship them by default. The
  app loads each one from headpin.app the first time it is needed and keeps it,
  as the web app does. The arsenal's photos are fetched ahead, as
  `warmArsenalImages` does on the web. A takedown is a server edit, with no app
  release.
- **What the spike found:** the iOS web view runs no service worker for the
  app's own scheme, so nothing Workbox keeps is kept. The catalogs need no store
  of their own: the ball catalog already lives in IndexedDB, and every catalog
  pattern is already a row of the bowler's own (ADR-105), so the snapshot only
  has to answer when headpin.app does not (ADR-155). The photos are what is
  left: the web view's HTTP cache, or a store of their own (IndexedDB or the
  Capacitor filesystem) if a device shows that cache does not hold offline.

## Moving games from the web to the app

Games bowled on the web live in that browser. The app's first run asks "Bowled
with Headpin on the web?" and gives the steps:

1. On headpin.app, open Settings, then Backup & restore, and export the file.
2. In the app, open Settings, then Backup & restore, import, and pick the file
   from Files.

The import is the existing merge (ADR-038). The web app tells a bowler the same
when they tap "Get the app", so the steps are in front of them before they
switch.

## Phases

### 0. Owner admin (before any build reaches review)

- [x] Apple Developer Program, as an individual (US$99 a year), team
      `CQ6FS6P6H2`.
- [x] Apply to the App Store Small Business Program before the first sale, or
      Apple takes 30% instead of 15%. Applied 2026-10-27.
- [x] Paid Apps agreement, bank account (SGD, Singapore) and tax forms in App
      Store Connect. Done by 2026-10-30.
- [x] App record ("Headpin: Bowling Score & Stats", SKU `headpin-ios`) and the
      one non-consumable product, `app.headpin.pro`, at US$9.99. Its image and
      review screenshot are in `marketing/app-store/`.
- [ ] Tell MOTIV the app now sells Pro (ADR-061).

### 1. The iOS shell (a spike first)

- [x] Capacitor around the Vite build, with photos and sheets kept out of the
      bundle (ADR-155, `npm run build:ios`). Xcode Cloud builds it:
      `ios/App/ci_scripts/ci_post_clone.sh` installs Node and runs
      `npm ci` and `npm run build:ios` first, since the plugins are Swift
      packages in `node_modules` and `App/public` is not committed.
- [ ] Read `docs/VIEWPORT-BUG.md` in full before touching the shell: safe areas,
      rotation and the keyboard behave differently in the iOS web view. iPhone
      is portrait only; safe areas and the keyboard wait on a device.
- [ ] Back and the edge swipe through history (ADR-041), checked in the web view.
      WebKit's own swipe skipped Headpin's entries, so the app's own edge pan
      calls `history.back()` (`HeadpinViewController`, ADR-157).
- [x] Catalog, pattern and photo loading from `https://headpin.app`, with the
      built-in snapshot when offline (ADR-155).
- [x] Photos kept on the device (ADR-162), and the arsenal's fetched to it
      ahead of any screen (ADR-218). Not yet seen offline on a phone.
- [ ] Umami counts from the app (ADR-120), and the privacy label to match.
- [x] Universal links on iPhone, so a shared headpin.app link opens in the app
      when it is installed and in the web app when it is not (ADR-159). Checked
      on a phone on 2026-10-27: the entitlement is signed into every build
      (ADR-213), and the app hands the link to the page itself (ADR-214).
- [ ] Universal links on Android: `/.well-known/assetlinks.json` (needs the
      Play signing key's SHA-256).
- [ ] A shared line or layout opens read-only without Pro, with the locked
      controls locked as "How Pro shows where it is locked" describes.

### 2. Pro itself

- [x] One module that answers "is Pro open": `src/lib/pro.ts` and
      `useProAccess`. The web half is built, and points at the App Store since
      `APP_STORE_URL` was set (0.123.0, id6827599111). The store apps read the
      receipt (`proStore.ts`).
- [x] A purchase plugin with Restore purchases: the app's own, on StoreKit 2
      (`HeadpinStorePlugin.swift`, ADR-158), product `app.headpin.pro`. Try it
      in the simulator from Xcode, with `Headpin.storekit` (the `App` scheme
      selects it).
- [x] The locked card, `components/ui/ProLock`, on Stats and Game plan.
- [x] The sandbox and the layout lab: read-only without Pro, shared links
      included, with their controls blurred in place under `ProVeil` (ADR-167).

### 3. Native work and cleanup

- [x] Share sheet for cards, links and backups, which saves to Files (ADR-156).
- [x] Haptics on the pin deck, no rubber band, no pinch zoom (ADR-160). Apple
      rejects a repackaged website (4.2).
- [x] The game in progress on the Lock Screen and in the Dynamic Island, a
      Live Activity from a widget extension of the iPhone app (ADR-221), seen
      working on a phone. Its Apple Watch layout (ADR-227) is not yet built or
      seen.
- [x] The first-run import steps.
- [x] Remove the donation link and the retailer link (ADR-119), their usage
      count, and their words on the legal page.
- [x] The legal page and privacy policy say what the app stores and what the
      store does.

### 4. App Store submission

- [x] The app's icon and launch screen (`scripts/native/icons.mjs`), a privacy
      manifest, arm64, iPhone only for 1.0 (ADR-160), and no export
      compliance question (`ITSAppUsesNonExemptEncryption`).

- [x] Screenshots, keywords and a description written for store search
      (`docs/APP-STORE-LISTING.md`, `marketing/app-store/2026-10-27/`).
- [x] Review notes that explain the app works offline and what Pro unlocks.
- [x] 1.0 submitted for review, 2026-10-27, with Headpin Pro attached to it.
      The build in review predates ADR-214, so a shared link opens the app
      without its screen until the next build ships.
- [ ] Offer codes for bowling creators and league friends at launch.

### 5. Android (after iOS is live)

- [ ] Google Play account (US$25 once), and 12 or more testers opted in for 14
      days in a row. The order is "Testing before production" in
      `docs/PLAY-LISTING.md`.
- [x] Release signing: an upload key kept off git, `npm run bundle:android`
      for a signed `.aab`, and a versionCode from `package.json`
      (`docs/DEPLOYMENT.md`, "The Android app"). The key itself is the
      owner's to make.
- [x] The Play listing and its policy forms drafted (`docs/PLAY-LISTING.md`).
      The feature graphic and Play-sized screenshots are not made yet.
- [x] The Android shell, from the same build (ADR-155, `npm run build:android`):
      portrait, edge to edge, and the back button through history. Walked on
      an emulator by `android-device-check.yml`; not yet on a phone.
- [x] Play Billing for the same product (ADR-277, `HeadpinStorePlugin.java`):
      buy, restore, acknowledge, and Play's rating prompt. Builds; not yet
      tried against Play Console, which needs `app.headpin.pro` as a one-time
      product and a build on a testing track.
- [ ] The web's "Get the app" gains Android, once the Play listing exists.

### 6. After approval

In this order. Launch first, then being found, then other languages.

- [ ] **1.1 straight after 1.0.** 1.0 was built from about 0.69, and the
      landing page and the reel are taken from 0.104.0, the store set from
      0.104.5. Submit the next build with the `2026-11-10/` set and its review screenshot, and
      turn on `APP_STORE_URL` and run the reel only once the store holds that
      build ("Which set goes with which build" in `APP-STORE-LISTING.md`).
- [x] **A rating prompt** (ADR-218). Ratings weigh heavily in store search, and a new
      app with none ranks low. Apple's own prompt (`AppStore.requestReview`,
      which Apple shows at most three times a year), after a good moment such
      as a finished game or a new high game, never during scoring. It needs a
      small native call, and it keeps to "No popups, no counters, no nags"
      above because Apple, not the app, decides when it shows.
- [ ] **Keywords from real searches.** Two to four weeks after launch, read
      App Store Connect's Analytics for the searches that bring people in, and
      swap out keywords that bring nothing (`docs/APP-STORE-LISTING.md`).
- [ ] **Promotional text as news.** It changes without a build: a new pattern
      pack, a new season, a new ball line.
- [ ] **The store listing in other English storefronts.** United Kingdom,
      Australia and Canada take the listing as it is, and each gives keyword
      room of its own. Check Apple's current rules on which storefronts read
      which listing before counting on the extra keywords.
- [ ] **Content rights.** Written permission from the ball makers and pattern
      publishers whose photos and sheets the app shows (ADR-039, ADR-119,
      ADR-136), so the App Store's content rights answer holds for all of
      them, not only MOTIV (ADR-061). The fallback is a placeholder in the
      store app for any source that has not agreed.
- [x] **Photos offline on a phone.** The arsenal's photos are saved to the
      phone ahead of time (ADR-218), not left to the web view's HTTP cache.
      Still to check on a device: airplane mode after a fresh install and one
      online launch.

Later, when the numbers ask for it:

- [x] **The app in other languages.** Shipped ahead of the numbers: eight
      languages through Lingui (ADR-220, ADR-224), with the store listing and
      screenshots drafted in each (0.78.0). What is left, a native speaker's
      read and the pages still in English, is under "The next languages" in
      `ROADMAP.md`.
- [ ] **Promoting Headpin Pro on the product page.** The App Store can show
      the purchase as a tile of its own, but only once the app handles a
      purchase begun in the store (StoreKit 2's `PurchaseIntent`, in
      `HeadpinStorePlugin.swift`), which takes a new version.
- [ ] **Family Sharing for Pro.** Off at launch. It can be turned on later in
      App Store Connect but never off again, and one purchase would then
      cover up to six people. Decide on real sales.

## Still open

- How the version rule maps onto store builds (ADR-154, Consequences).
- Whether a creator's offer code needs anything beyond Apple's own.
