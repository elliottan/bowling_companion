# Headpin docs

Everything that is not code. Docs point at code and never restate it: types,
schema and file structure are read from `src/`, and these files carry only the
reasoning and invariants the code cannot express.

## Where to go

| I am about to... | Read |
|---|---|
| Change scoring or the frame state machine | [DECISIONS.md](./DECISIONS.md) ADR-001, ADR-005, ADR-017 |
| Change the schema, types or migrations | [DATA_MODEL.md](./DATA_MODEL.md) |
| Change what a shot opens with, or the line rules | [DECISIONS.md](./DECISIONS.md) ADR-052, ADR-053, ADR-054, ADR-113, ADR-291 (where a spare ball is laid down) |
| Add or restructure a module | [ARCHITECTURE.md](./ARCHITECTURE.md) |
| Build any UI | [DESIGN-LANGUAGE.md](./DESIGN-LANGUAGE.md) |
| Write user-facing text, format a number or date, or add a language | [I18N.md](./I18N.md) |
| Touch ball layouts, the dual angle system or the VLS conversion | `src/lib/ballLayout.ts` for the geometry and the motion model, `src/lib/ballProjection.ts` for how it is drawn |
| Add or edit a guide article | `src/lib/guides.ts`, which carries the shape and why it is static data, then `npm run site-pages` for its web page |
| The website's guide and pattern pages, sitemap, structured data | `src/site/`, ADR-286 |
| Draw an oil pattern on the lane | [DECISIONS.md](./DECISIONS.md) ADR-101 |
| Ingest oil pattern sheets into the catalog | [DECISIONS.md](./DECISIONS.md) ADR-104 |
| Touch backup, import or merge | [DECISIONS.md](./DECISIONS.md) ADR-038 |
| Touch viewport, rotation or scroll handling | [VIEWPORT-BUG.md](./VIEWPORT-BUG.md) first, without exception |
| Write or run tests, or wonder what the gate checks | [ARCHITECTURE.md](./ARCHITECTURE.md), "Where the tests live" |
| Ship a build | [DEPLOYMENT.md](./DEPLOYMENT.md) |
| Pick up new work | [ROADMAP.md](./ROADMAP.md) |
| Build the shot tracer (a line, speed and replay from a video of a shot) | [SHOT-TRACKER-PLAN.md](./SHOT-TRACKER-PLAN.md), a plan and not yet documentation |
| Pick up the shot tracer's next work (the lane found with no lines: where it stands, how it works, what is next) | [SHOT-TRACKER-HANDOFF.md](./SHOT-TRACKER-HANDOFF.md) |
| Work on Pro, its gating, or the store apps | [PRO-LAUNCH.md](./PRO-LAUNCH.md) and [DECISIONS.md](./DECISIONS.md) ADR-154, ADR-155 for the iOS app |
| Write a release note | [CHANGELOG.md](./CHANGELOG.md) |
| Write, draw or check a social post | [SOCIAL-STYLE.md](./SOCIAL-STYLE.md) |
| Remake the ads or the App Store screenshots | `scripts/ad-content/reel/README.md` for the reel, `scripts/app-store/screenshots.mjs` for the store set, [APP-STORE-LISTING.md](./APP-STORE-LISTING.md) for the captions and the listing, [PLAY-LISTING.md](./PLAY-LISTING.md) for Google Play's |

[archive/](./archive/) holds delivered plans and specs. They are history, not
documentation, and are not a source of truth for anything.

## Maintenance rules

1. A change to **scoring**, **the data model**, or **import/merge rules** adds
   an ADR to [DECISIONS.md](./DECISIONS.md) and an entry to
   [CHANGELOG.md](./CHANGELOG.md), in the same PR. Never edit an accepted ADR;
   supersede it.
2. UI and UX work updates [CHANGELOG.md](./CHANGELOG.md). If it establishes a
   pattern others should follow, it updates
   [DESIGN-LANGUAGE.md](./DESIGN-LANGUAGE.md) too.
3. No doc restates a type, a schema, or a file listing. Link to the code.
4. No em dashes in anything written here, and `src/test/copy.test.ts` fails the
   build on one. The two records, `DECISIONS.md` and `CHANGELOG.md`, are exempt:
   an accepted ADR is never edited, and a changelog entry says what was written
   at the time.
