# App Store listing drafts

Draft text for the iPhone app's App Store Connect page, for the owner to review
and paste. It is copy, not code: nothing reads this file. The free and Pro split
it describes is `docs/PRO-LAUNCH.md` and `src/lib/pro.ts` (ADR-154); the voice
is `docs/DESIGN-LANGUAGE.md` section 8 (sentence case, contractions, one word
per thing, no exclamation marks, no em dashes).

The same listing in every language the app speaks, which App Store Connect
localization each goes in, and an English (U.K.) keyword set is in
[APP-STORE-LISTING-TRANSLATED.md](./APP-STORE-LISTING-TRANSLATED.md).

Every limit below is Apple's, and each count was measured on the text as
written here. Recount after any edit; the counts are in the headings.

Claims stay inside what the app does today. A feature that is not built is not
in the listing, and "hundreds of balls" is used where an exact catalog count
would go out of date with the next catalog update.

## App name (30 of 30)

```
Headpin: Bowling Score & Stats
```

## Subtitle (25 of 30)

```
Every shot, ball and line
```

The name already carries "bowling", "score" and "stats", and Apple indexes both
fields, so none of them is repeated in the keywords. Apple also joins words
across the fields, so "keeper" in the keywords answers a search for "score
keeper".

## Promotional text (164 of 170)

Editable at any time without a new build.

```
Know where your pins are going. Track every ball, see your line over the oil, and find the ball and the spares that make the difference. Works offline at any alley.
```

## Keywords (100 of 100)

Comma separated, no spaces after commas. Words already in the name and subtitle
are left out, and so is "Headpin".

```
league,pins,strike,spare,oil pattern,arsenal,average,tracker,layout,pap,usbc,lane,notes,leave,keeper
```

## Description (2,306 of 4,000)

```
Everything you need to understand your game and bowl better, in one app:

1. Scoring
2. Line Visualizer
3. Layouts Visualizer
4. Bowling Ball Arsenal
5. Stats & Charts
6. Spare Lines
7. Oil Patterns
8. Your Games, Your Phone

---

1. Scoring

Keep score the easy way, and turn every game into something you can learn from. Each ball you bowl, with the ball you threw and where you played it, builds a record of your game across the whole season.

---

2. Line Visualizer

See exactly how you're playing the lane. Your line is drawn over the oil, from your feet to the pocket, so when the lanes change you know where to move, and the next time you see that pattern you'll remember what worked.

---

3. Layouts Visualizer

See a layout before you drill it. Dual angle and Storm VLS layouts are drawn on the ball from your own PAP, so you know what you're getting before it goes to the pro shop.

---

4. Bowling Ball Arsenal

Know your bag. Browse over 800 bowling balls with specs and photos, build your arsenal, and see which ball is really scoring for you.

---

5. Stats & Charts

Find out where your pins are going. Your average, your pocket and spare percentages, and the leaves that cost you the most, charted over time so you can watch yourself improve.

---

6. Spare Lines

Make more spares. Headpin remembers how you shoot every leave, so the right line is ready the moment it comes up, and it moves with you as the lanes break down.

---

7. Oil Patterns

Walk in knowing the shot. Look up PBA and Kegel patterns, see the oil laid out on the lane, and plan your line before your first ball.

---

8. Your Games, Your Phone

Your games live on your phone and work offline at any alley, with no account to create. Back up whenever you like and bring your whole history to a new phone.

---

Headpin Pro

Go deeper with one purchase and no subscription. See what's behind your strikes with carry and strike rates, compare every ball in your bag, find the ball you average best with at each alley, fine-tune lines and layouts to see what changes, and follow your game on the Lock Screen and in the Dynamic Island. Everything you record stays free, forever.

Headpin is independent and isn't affiliated with any ball manufacturer or bowling organization. Ball names and images belong to their owners.
```

## What's new in 1.0 (under 4,000)

```
The first release of Headpin for iPhone.

Score every shot, keep the ball and your line with it, and see what's working. Everything stays on your phone and works without a signal.

If you've bowled with Headpin on the web, export a backup there and import it here from Settings, Backup & restore.
```

## What's new in 1.1 (draft, under 4,000)

For the build after 1.0, made from 0.104.0 or later. Every line is in that
build and not in 1.0; recheck against the commit the build is made from.

```
A bigger Headpin, in eight languages.

- Compare up to eight balls side by side at the weight you throw, and on a map beside your own bag.
- A calendar on History, so you can find any night by its date.
- Search everything from Home: balls, patterns, alleys and your own nights.
- Every bowling term on one page, with pictures.
- A new Home, and controls that look and feel like your phone's own.
- Headpin in Spanish, Japanese, Korean, Chinese, Bahasa Indonesia and Bahasa Melayu.
- Text that follows your phone's text size, at every size.
- With Headpin Pro, your game in progress on the Lock Screen and in the Dynamic Island.
```

The description's Headpin Pro paragraph, review note 1 and review note 7 name
the Live Activity, which is Pro since 0.88.0 (ADR-244) and is not in 1.0, so
the text here is for 1.1 and later. 1.0 went to review without those words.

## Support and privacy URLs

- Support: `mailto:hello@headpin.app` is the contact the app uses
  (`FEEDBACK_EMAIL`). App Store Connect wants a URL, so use
  `https://headpin.app`.
- Privacy policy: `https://headpin.app/legal`. The app shows the same page's
  text in Settings (ADR-181), so the two cannot differ. The page carries
  the iPhone app's storage and purchase wording, drafted in the same pull
  request, and has to be reviewed before submission.

## Review notes (3,959 of 4,000)

Apple's guideline 2.1 request for the first submission asked for seven answers,
in the Resolution Center and in the Notes field of App Review Information, for
every later submission too. This is that text, numbered as Apple numbered it.
The screen recording goes with it as an attachment; its shot list is in
"Before submission". Every claim was checked against the code: the usage
counts (ADR-120) report only from the host `headpin.app`, and the app's page
is `localhost`, so the app sends none.

```
1. Screen recording
Attached, recorded on an iPhone running the latest iOS with the submitted build. It starts at launch and shows first run, scoring a game, the line drawn on the lane, the ball catalog and arsenal, oil patterns, stats, buying Headpin Pro with a sandbox account, the unlocked features, the Live Activity, Restore purchase, and backup export.
The app has no accounts, no registration and no login, so there is no account creation or deletion flow. It has no user-generated content: nothing one user creates is shown to another, so no reporting or blocking applies.

2. Purpose and audience
Headpin is a score keeper and game tracker for tenpin bowlers, mainly league and tournament bowlers who want to improve. Most score apps record only the score. Headpin records each shot: which ball was thrown, where it was played on the lane, and which pins were left. It then shows the bowler what is working: their line drawn over the oil pattern, pocket and spare percentages, the leaves that cost them most, and which ball scores best for them. It also includes a reference catalog of bowling balls and oil patterns, and a layout visualizer for planning a ball's drilling. It works fully offline, because bowling alleys often have no signal.

3. Setup and access
No login, credentials or sample files are needed. Launch the app, tap Start fresh, choose a hand (grip and name are optional), tap Next, and start a session from Home. Tap the pins left standing to score each ball. Stats, Arsenal (your balls and the ball catalog), oil patterns and the line sandbox are reached from the tab bar and Home. Settings has Backup & restore, which exports a file through the system share sheet and imports one. Pro is reached as described in 7. Use a sandbox tester account to purchase.

4. External services
- Apple StoreKit / In-App Purchase, for the one Pro unlock and Restore purchase.
- headpin.app (our own static website, hosted on Vercel), from which the app downloads ball photos, oil pattern sheets and catalog updates when online, and keeps them on the device. No user data is sent.
- The system share sheet and Mail, used only when the user chooses to export a backup or send feedback.
There is no backend, no authentication service, no AI service, no advertising, and no analytics or tracking SDK in the app. All scores and records are stored only on the device.

5. Regional differences
None. The app works the same in all regions. It is in English, Spanish, Japanese, Korean, Chinese (Simplified and Traditional), Indonesian and Malay, chosen from the device's language or in Settings, and the In-App Purchase uses App Store pricing for each storefront.

6. Regulated industry and third-party material
The app is not in a regulated industry. The ball catalog lists the manufacturers' published specifications, with product photos to identify each ball, and the oil patterns are the published PBA and Kegel specifications. The description and the app state that Headpin is independent and not affiliated with any manufacturer or bowling organization, and that ball names and images belong to their owners.

7. In-App Purchase
One non-consumable: "Headpin Pro", product ID app.headpin.pro, US$9.99. It is a one-time unlock with no subscription and no trial. Pro adds deeper analysis of what the bowler records: carry, strike and first-ball stats; rates for every ball in the arsenal; per-ball averages in Game plan; moving and shaping lines in the line sandbox; changing layouts in the layout lab; the game in progress on the Lock Screen and in the Dynamic Island (a Live Activity); and extra accent colors. Recording, history, backup, the catalogs and the core stats are free.
To reach it: tap any lock icon, "Get Headpin Pro" at the foot of Stats, the banner on Home, or Settings > Headpin Pro. Each opens the Headpin Pro page, whose button opens the purchase sheet. Restore purchase is on that page and in Settings.

Contact: hello@headpin.app
```

## The Headpin Pro in-app purchase

- Promotional image: none. Version 1.2 was turned down under Guideline 2.3.2
  ("Your promotional image is a screenshot taken from the app") while the image
  was the Pro mark tile, which the Pro page draws exactly, so it was deleted in
  App Store Connect. It is only needed to promote the purchase on the product
  page or for offer codes. If one is added again, it must be artwork made for
  the store: nothing the app shows, no words to translate, no price.
- Review Information screenshot (for App Review only, never on the store):
  `marketing/app-store/headpin-pro-review.png`, the Headpin Pro page as a free
  download sees it, with Get Headpin Pro and Restore purchase.

## Screenshots

Apple takes up to 10 per size. App Store Connect asks for the 6.3 inch iPhone
(1206 by 2622) as well as the 6.9 inch (1320 by 2868), so the script writes both. Headpin is portrait only, so every shot is
portrait.

The sets are built, one per language: `marketing/app-store/2026-11-10/<locale>/`
(`en`, `es`, `ja`, `ko`, `zh-Hans`, `zh-Hant`, `id`, `ms`), as of 0.104.5, made by
`scripts/app-store/screenshots.mjs` from the real app running in that
language. In each, `captioned/` (6.9 inch) and `captioned-6.3/` are the sets
to upload to that language's localization (which localization takes which set
is the table in APP-STORE-LISTING-TRANSLATED.md); a localization left without
its own shows the English ones. They are for the build after 1.0, not for 1.0
itself: see "Which set goes with which build" below. `marketing/app-store/2026-11-02/`
is the set as of 0.78.0, and `marketing/app-store/2026-10-27/` the English set
as of 0.69.1, the build 1.0 was submitted with, kept for its `plain/` shots (the
same screens with no caption, for a press kit).

To take them again, with the dev server running and the saved bowler from
`npm run shots` (SHOTS_STATE), once per language:

```
STORE_STATE=/tmp/headpin-state.json STORE_LOCALE=ja STORE_FORMAT=jpeg \
  STORE_OUT=marketing/app-store/<date>/ja node scripts/app-store/screenshots.mjs
```

The setup is done in English, then the app is switched to the language
through its own setting, and every button the script presses is found by its
name in that language's catalog. The captions are
`scripts/app-store/captions.mjs`, in the app's own words for each thing, so a
caption and the screen under it agree. Japanese, Korean and Chinese are drawn
with Noto Sans CJK, which the machine needs installed (`fonts-noto-cjk`, as CI
has it); without it Chromium falls back to whatever CJK face it finds, with
the wrong glyph shapes for the language. The script drives the app at the 6.9 inch
size with the phone's safe areas, and tells the page it is inside the iPhone
app, so every screen carries the app's copy, not the web's. The store answers
at the US price, so a locked card shows its preview marked Pro, as a free
download sees it. The app shows no price of its own: Apple's purchase sheet
names it.

One idea per screenshot, a headline and one line under it, in the app's voice.
Every screen is in the app's dark theme, at the owner's request.

| # | Screen | Headline | Under it |
|---|---|---|---|
| 1 | The scorer in the tenth, the 10 left standing, ball and line beside it | Score every shot. | Tap the pins you left. Unlimited games. |
| 2 | The lane view, the line over 2019 PBA Shark 48 | Remember every line you threw. | Your line drawn over the oil, shot by shot. |
| 3 | The arsenal, nine balls | Your whole arsenal, in one place. | Every ball you own, with no cap on the bag. |
| 4 | Stats: average, the trend chart, the first-ball card, spares | Know what's working. | Your average, pocket and spares, over time. |
| 5 | A catalog ball's page, photo and specs | Over 800 balls, one tap. | Specs and photos. Build your bag from them. |
| 6 | 2019 PBA Shark 48: its numbers and the oil on the lane | See the oil before you throw. | Load tables and the oil drawn on the lane. |
| 7 | The layout lab as it opens: the drilled ball, what it will do, the sliders | See a layout before you drill it. | Dual angle and Storm VLS, drawn from your PAP. |
| 8 | Stats with Pro bought: carry, strike and every ball, under the Headpin Pro badge | Go deeper with Pro. | Carry, strike, ball by ball, alley by alley. |
| 9 | Home, tonight's game in progress, with the Pro banner (not uploaded: see the rules) | Works without a signal. | No account to make. Built for the alley. |
| 10 | History: five weeks of league nights | Every night, on your phone. | Unlimited sessions. Back up any time. |

Shots 1 to 3 carry the pitch, since they are what a browser sees before it
scrolls. Shot 8 is the one Pro screen.

Rules for the set:

- **No price, anywhere in a screenshot** (App Review Guideline 2.3.7). Version
  1.2 (5) was turned down on 2026-11-23 because captions said "free"; Apple
  counts "free", "discounted", "one purchase" and "no subscription" as price
  references, in any language, in the caption or on the screen under it. The
  captions no longer say any of them. Shot 9's screen shows Home's Headpin Pro
  banner, whose text says "Pay once", so it is left out of the upload until it
  is retaken without the banner. The description is where the free and Pro
  split is told.
- **A screen that shows Pro says so** (App Review Guideline 2.3.2: screenshots
  must make clear when a featured item needs a purchase). Shot 8 carries the
  Headpin Pro badge. Shots 2, 4, 6 and 7 are
  taken with Pro owned, at the owner's request, so no lock sits over them:
  what they feature (a line, a pattern and a layout drawn, and the stats their
  captions name) is free to read. Shot 4 does show carry and strike on the
  First ball card, which are Pro; if App Review objects, retake it without Pro.
- Real data from a believable bowler, not placeholder numbers: five weeks of
  league nights (`scripts/ad-content/history.mjs`) and tonight's game.
- The phone is whole, and the same size in the same place on every shot; the
  caption never covers the app.
- **The phone is a real one.** Every picture of the app, here and on the
  landing page, is taken on and drawn in one phone, the 6.9 inch iPhone, from
  one file (`scripts/app-store/iphone.mjs`): its screen, its safe areas, a 62pt
  glass corner with a 14pt border round it, and a 126 by 37 Dynamic Island 14pt
  from the top. The status bar is drawn into the top inset, so the island sits
  in it between the time and the battery and never over the app. The landing
  page's CSS phone copies the same numbers as ratios.
- No ball brand's logo outside the catalog photos the app itself shows, and no
  claim in a caption that the description does not make.
- The pages are rendered by Chromium with Inter, which is close to the iPhone's
  own San Francisco but not it, and the tab bar is the page's own floating
  capsule, where the iPhone app draws the system's (ADR-161). Retake the plain
  set on a simulator before submission if either difference matters; the
  captioned pass (`frame.html`) takes any 1320 by 2868 screenshot.

## The next version's draft sets (2026-12-22)

Drafts for the owner's review, not yet in App Store Connect. Two English sets
from 0.130.1 in `marketing/app-store/2026-12-22/`: `en-free/`, for a build
without the shot tracer, and `en-tracer/`, for the build that ships it. Free
features come first (unlimited games, the line, the bag, offline with no
account, spare lines), the tracer is fifth with the Headpin Pro badge, and Pro
stats are last. The order and the captions are `NEXT_SETS` and
`NEXT_CAPTIONS` in `scripts/app-store/captions.mjs`; take them with
`STORE_SET=free` or `STORE_SET=tracer`. The tracer shot traces a fixture clip
inside the run and shows only the line kept on the shot, never the video.
The other languages need the new captions translated first. Once a set is
approved, its order replaces the table above.

## Which set goes with which build

App Review checks the screenshots against the build it is reviewing, and a
bowler checks them against the app they download. The store app carries the
web build it was made from and lags the web app (ADR-154), so a set taken from
`main` can show what the build in the store does not have. The rule: **a set
goes up with the build it was taken from, never ahead of it.**

1.0 went to review on 2026-10-27, built from about 0.69. By 0.104.0 the app has
a new Home, the phone's own controls, a calendar on History, search, Game plan,
Compare and the Live Activity, none of which 1.0 has. So:

- **The version in review keeps the screenshots it was submitted with.** App
  Store Connect locks them while it is in review anyway, and changing them
  means pulling the build from review.
- **The Promotional text** is the one field that changes without a build. Keep
  it to what 1.0 does until the next build is live.
- **The next build (1.1) takes the 0.104.5 set** (`2026-11-10/`), in every
  language, with the in-app purchase's new review screenshot
  (`2026-11-10/headpin-pro-review.png`, the Pro page as it reads since 0.100.0).
  Before it goes up, retake the set from the commit that build is made from if
  `main` has moved on a screen in the set. Submit it as soon as 1.0 is
  approved; with 1.0 set to release manually, the two can go live close
  together.
- **Turning `APP_STORE_URL` on** (`src/lib/appStore.ts`) points the landing
  page at the store. Do it once the store holds a build at least as new as the
  landing page's pictures, so a visitor who taps through finds what the page
  showed.
- **The reel** says "Free on the App Store", so it runs only once the app is
  listed, and only a cut taken from the build in the store: render it again
  from that commit if the store build lags `main`.

## Before submission

- **The screenshots are current as of 0.104.5** (`marketing/app-store/2026-11-10/`),
  in every language. Retake them when a screen in the set changes:
  `node scripts/app-store/screenshots.mjs` per language, from the state
  `npm run shots` saves, so the landing page and the store show the same
  bowler. `STORE_ONLY=review` takes the in-app purchase's review screenshot
  instead.

- "Over 800" balls was checked against `public/catalog/catalog.json` (848) on
  2026-11-10. Recheck it before each submission.
- Age rating: no objectionable content, no web access beyond headpin.app, no
  user-generated content shared with others.
- Privacy "nutrition label": the app collects nothing it links to the bowler.
  Confirm against the final `legal/` page before answering the questionnaire.
- The screen recording for the review notes, on a physical iPhone on the latest
  iOS, with the submitted build from TestFlight, installed fresh and signed into
  a sandbox Apple Account. One take, from the Home Screen: launch, first run (Start fresh, a hand, Next),
  score a game, a shot's line on the lane, the catalog and arsenal, a pattern,
  Stats with its locks, the Pro page and the sandbox purchase, the same screens
  unlocked, a game in progress on the Lock Screen and in the Dynamic Island,
  Restore purchase in Settings, and a backup export.
- The Headpin Pro product is attached to the version under review, with its
  review screenshot, or review fails on guideline 3.1.1.
