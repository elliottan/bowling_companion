# Headpin, agent guide

Offline-first PWA bowling score keeper. React 18 + Vite + TypeScript + Tailwind,
Dexie/IndexedDB, zero backend. Push or merge to `main` and Vercel's Git
integration deploys prod.

## Read the routed doc before exploring source

Docs in `docs/` are canonical and maintained. They point at code and never copy
it: types, schema and file structure are read from `src/`, and the docs carry
the reasoning and invariants the code cannot express. So there is no duplicated
shape to drift, by design.

## Task to source map (read only what the task needs)

| Doing | Read |
|---|---|
| Change schema or types | `src/types/bowling.ts` + `src/db/bowlingDb.ts` (canonical), then `docs/DATA_MODEL.md` for the invariants |
| Touch scoring | `src/lib/scoring.ts`, `src/lib/frameController.ts` and their tests; ADR-001, ADR-005, ADR-017 |
| What a shot opens with, lines, or spare lines | `src/lib/shotSeeding.ts` + its tests; ADR-052 (the line follows the ball), ADR-053 (strike-ball moves), ADR-054 (capturing a line), ADR-113 (the ball follows the last throw), ADR-140 (a line shared by its row and the house); `src/lib/spareWalk.ts` + ADR-291 for where a spare ball is laid down |
| Any UI work: screens, nav, controls, motion, copy | `docs/DESIGN-LANGUAGE.md`. It is the whole rule set, and ADR-040 is the why |
| Navigation, back, or routing | `src/lib/appNavigation.ts` + `appRoute.ts` + `useHistoryRoute.ts`; ADR-041 for why back goes through history, ADR-272 for `PushScreen`'s `history` (route or layer) |
| Add or restructure a module | `docs/ARCHITECTURE.md` for the import layering |
| User-facing text, numbers and dates, or adding a language | `docs/I18N.md`; ADR-220. New text is a `t` message, never a string literal, and numbers and dates go through `src/lib/format.ts` |
| Add balls to the catalog | `scripts/sync-catalog/data/HANDOUT.md` (backlog and state), then `scripts/sync-catalog/pipeline/` (select, promote, images); ADR-043 for the trust rules, ADR-135 for web-search readings, ADR-039 for the image position, ADR-169 for how every photo is cut, ADR-288 for the makers' pages before bowwwl, ADR-289 for distributors and `npm run catalog-sources`, ADR-290 for archived maker pages |
| Backup, import or merge | ADR-038 + `src/services/backupRepository.ts` |
| Ball layouts: dual angle, VAL, pin buffer, Storm VLS | `src/lib/ballLayout.ts` (geometry + motion) and `src/lib/ballProjection.ts` (drawing it), with their tests |
| Pin input | ADR-006 (inverted input), ADR-001 |
| Oil patterns: load table, the film on the lane, exit point | `src/lib/oilPattern.ts` + its tests, `LaneSurface`; ADR-101 |
| Add patterns to the catalog | `scripts/sync-patterns/` (ingest, then promote); ADR-104 for the trust rules, ADR-044 for the routing, ADR-112 for a KOSI program file, ADR-136 for the kept sheet PDFs; then `npm run site-pages`, since every pattern has a web page (ADR-286) |
| The iOS or Android app (Capacitor), or code that behaves differently inside it | ADR-155, `src/lib/platform.ts`, `scripts/native/assemble.ts`, `capacitor.config.ts`; `docs/PRO-LAUNCH.md` for what is left; ADR-161 and `ios/App/App/HeadpinTabBarPlugin.swift` for the iPhone tab bar; ADR-232 and `HeadpinAlertPlugin.swift` for its confirms |
| The shot tracer's native iPhone path (Swift jobs, AVAssetReader frames) | ADR-284; `ios/App/HeadpinTracer` (`swift test`), `ios/App/App/HeadpinTracerPlugin.swift`, `src/shotTracer/nativeTrace.ts` + `nativeFrames.ts`; any change to `src/lib/shotTrack` must keep `scripts/shot-tracker/native-compare.ts --strict` green (CI's `native-tracer` job) |
| The Lock Screen / Dynamic Island Live Activity | `src/lib/liveActivity.ts` (the payload) + `nativeLiveActivity.ts`, `syncLiveActivity` in `bowlingRepository.ts`, `ios/App/App/HeadpinLiveActivityPlugin.swift`, the extension in `ios/App/HeadpinLiveActivity/`; ADR-221, which also holds the manual Xcode steps, and ADR-227 for the Apple Watch |
| Viewport, rotation or scroll handling | `docs/VIEWPORT-BUG.md`, in full, before writing a line |
| The search over everything (Home's magnifier) | `src/lib/search.ts` (what matches, in what order) + `src/views/SearchView.tsx`, `src/lib/recentSearches.ts`; ADR-247 |
| Add or edit a guide article | `src/lib/guides.ts` (static content, block union, sources), then `npm run site-pages` |
| The website's guide and pattern pages, sitemap, structured data (SEO) | `src/site/` + `scripts/generate-site-pages.mjs`; ADR-286 |
| Ads or App Store screenshots | `scripts/ad-content/reel/README.md` (the reel), `scripts/app-store/screenshots.mjs` (the store set), `docs/APP-STORE-LISTING.md` (captions, listing text); ADR-154 for what is free and what is Pro |
| A social post: reel, Short, TikTok, carousel, cover, Story, caption | `docs/SOCIAL-STYLE.md`, before a script or a render |
| Anything else | `docs/README.md` routes everything |

## Load-bearing files

`src/App.tsx` (shell) + `src/lib/appNavigation.ts` (the tab/session/overlay
state machine it renders) · `src/db/bowlingDb.ts`
(Dexie schema + versions) · `src/services/*Repository.ts` (all persistence) ·
`src/types/bowling.ts` (shared types) · `src/lib/scoring.ts` +
`frameController.ts` (scoring engine) · `src/components/PushScreen.tsx` +
`src/lib/useSheetDismiss.ts` (every screen and sheet transition).

## Commands

`npm run dev` · `npm run verify` (the full gate: eslint, vitest **with the
coverage thresholds**, then tsc + vite + PWA build, then playwright). The parts
are `npm run test:coverage`, `npm run build`, `npm run test:e2e`; ship only on a
green `verify`. `npm test` skips coverage, so it is for a fast inner loop, never
for the last run before a push. Deploy by merging to
`main`; the `deploy` skill is the manual fallback.

`verify` runs exactly what CI runs, and that is the point of it. CI runs the
same commands as parallel jobs (checks, then the e2e browsers side by side),
which changes the wall clock and nothing else. It once did not: CI ran `test:coverage` and `verify` ran plain `npm test`,
so two pushes cleared a green `verify`, went straight to production through
Vercel, and only then turned CI red on a coverage floor. A gate that is weaker
than the judge is not a gate.

`verify` is the gate, not a formality: `.githooks/pre-push` runs it before any
push to `main`, because pushing to `main` *is* the deploy. Vercel builds it and
never reads CI, and a failing run on `main` files a `ci-failure` issue. `npm
install` wires the hook up.

Run it as its own command. Chaining `npm run verify | grep ... && git commit`
skips the commit whenever the grep exits non-zero, silently.

## Tests that bite

- Assert on the Intended line box inside `waitFor`. `LineInput` syncs its text
  from the prop in an effect, so the box fills a tick after the ball label.
  Asserting straight after the label passes locally and fails on CI.
- Run the whole suite before pushing, not the one file you touched. A race that
  only loses under load is invisible in an isolated run.

## House rules

- Changing **scoring**, the **data model**, or **import/merge** rules adds a new
  ADR to `docs/DECISIONS.md` (never edit an accepted one) and a `CHANGELOG.md`
  entry, in the same PR.
- Every merge to `main` bumps the app version, in the same PR: `npm version
  <x.y.z> --no-git-tag-version` (it keeps `package.json` and `package-lock.json`
  in step), and the PR's `CHANGELOG.md` section is headed with that version.
  Minor for anything a bowler can see or do that is new, patch for fixes only.
  Settings shows the version (`__APP_VERSION__`), and it is how a bug report
  says which build it came from, so two deploys never share one.
- UI work follows `docs/DESIGN-LANGUAGE.md` rather than inventing chrome.
- Never write an em dash, in code, comments, docs, copy or commits.
