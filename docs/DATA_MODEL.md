# Data model

**Canonical source of truth. Read these for the current field-level shape:**

- Types → `src/types/bowling.ts`
- Dexie schema, version, and migrations → `src/db/bowlingDb.ts`

This doc deliberately does **not** restate those (a copy drifts, and did). It
records the invariants and the reasoning the code can't carry on its own.

## Standing-pins convention (ADR-001)

A frame stores the **pins LEFT STANDING** after each shot, not the pins
knocked down. Strikes are encoded as an empty standing set (no pins remaining),
spares as a non-empty first-shot set plus an empty second-shot set.

Rationale:
- A bowler enters input by tapping the pins still up. Storing what the user
  sees avoids translation bugs.
- Counting knocked-down pins is `10 - uniquePins(standing).length`, a single
  line in `lib/pins.ts`.
- A 10th-frame third shot needs to know what was racked before it. Standing
  arrays carry that information directly.

Frame-level `is_strike` / `is_spare` are **derived**, not authoritative; backup
normalization re-derives them on import so a hand-edited JSON cannot lie
(ADR-078).

A **fresh-rack** ball is ball 1, or a ball whose predecessor left nothing
standing. It is never "ten pins were available": a gutter or a foul leaves ten
available and the ball after it is a spare attempt. One function answers it,
`lib/lanes.isFreshRackShot`, and the scorer, the stats and the seeding rules all
read that one (ADR-088).

A **foul** (`Shot.foul`, ADR-089) carries the deck exactly as it found it, so it
is worth zero pinfall by the convention above and needs no scoring rule of its
own. The flag only changes what the card draws: F rather than the dash. It is
absent on every shot recorded before the flag existed, which reads as "not a
foul".

## When a Dexie version bump is needed

Adding a **non-indexed** field needs **no** version bump: IndexedDB stores
arbitrary object shapes; only the index string in `bowlingDb.ts` is the
versioned schema. A version bump + migration is required only when an index is
added, removed, or changed. The compound index `[game_id+frame_number]` exists
to support upsert-by-frame during score entry without scanning the table.

Every migration is guarded on **shape, not version** (`Array.isArray(frame.shots)`,
`Array.isArray(game.lanes)`), so a row written by a newer build and reopened by
an older one is left alone rather than migrated twice. `src/db/migrations.test.ts`
opens a real v1 database, writes rows in the shape v1 actually stored, and lets
the app's own Dexie declaration upgrade it: this is the one failure mode with no
recovery, since there is no server holding a second copy.

## The backup bookkeeping (ADR-275)

`backup_state` is the one table a backup never holds, on purpose: it is this
device's record of its own backups, and a file that carried it would describe
the backup before itself. Two rows, by `key`:

- `revision`, a count of every write to the bowler's data. A DBCore middleware
  in `bowlingDb.ts` keeps it, inside the transaction of the write it counts, so
  no write path can forget it and a failed write does not count. `settings` and
  `ball_catalog` are not counted: a preference does not make a backup out of
  date, and the catalog is not in one.
- `last_backup`, what the last backup held: when, its session count, and the
  `revision` it was read at (null for one recorded before the counter, which
  claims nothing about edits). A restore writes it as the restored file.

"No changes since last backup" is the two revisions being equal. It costs two
reads whatever the size of the history, and no hash of the data is taken.
Whatever watches the reminder reads `last_backup` alone, never `revision`, so a
live query in the scorer is not woken by every ball saved.

## A ball's layout (ADR-099)

`Ball.layout_spec` stores the dual angle three plus the ball's own core geometry
(`symmetric`, `pinToCore`), and never the VLS distances: those are a pure
function of the stored numbers (`toVls` in `lib/ballLayout.ts`), so storing them
too would be storing one fact twice. `spec.system` pins one ball to a notation;
unset means the app-wide `layout_system` setting, which in turn defaults to dual
angle.

`Ball.layout`, the free text the arsenal used to take, is still read and never
written. It is not parsed into numbers, because the text says nothing about the
core type or the pin-to-PSA distance the conversion needs, and entering a real
layout is what retires it.

## A retired ball (ADR-133)

`Ball.retired` marks a ball out of the bag. The row is never removed for it:
shots name their ball by `ball_id`, so the row is what keeps a retired ball's
name and picture on every shot, in History and in Stats. Read paths split by
purpose. Anything that *chooses* a ball (the ball picker, the spare ball, the
home strip, the arsenal's ordered list) reads `activeBalls` (`src/lib/arsenal.ts`), and anything that
*names* a ball already thrown reads `getBalls` whole. A retired ball is never
the spare ball: retiring clears `is_spare_ball`. Non-indexed, so no Dexie
version bump.

## A catalog ball's release date (ADR-134)

`CatalogBall.releaseDate` is a partial ISO date, `yyyy`, `yyyy-mm` or
`yyyy-mm-dd`, as precise as its source and never padded: a year-only source is
`"2025"`, not `"2025-01-01"`, because the catalog prints the month and a padded
year would read as January. `validateRaw` flags any other shape and any
`yyyy-01-01`. `releaseYear` and the ball id read only the first four
characters, so adding a month or a day to a row moves neither.

## A catalog ball's pinned id (ADR-137)

A catalog id is `brand-name-year`, so a release date added to a row that had
none would move it, stranding any arsenal ball holding the old one in
`catalog_ref_id`. `RawBall.id` (in `scripts/sync-catalog/types.ts`) pins an id
that must not follow the date. `fill-from-seed` sets it whenever it adds a date,
and the build reads it before deriving one. It lives in `balls.json` only; the
app sees the same `CatalogBall.id` it always did.

## An oil pattern (ADR-101)

`OilPattern.passes` is the pattern sheet's load table and the whole pattern. The
distance, the volume and the ratio are derived from it (`lib/oilPattern.ts`) and
never stored, so they cannot drift from the table they describe.

Pass boards are absolute, counted from the left edge, 1 to 39. A sheet counts in
from each gutter, so "2L to 2R" is `left_board: 2, right_board: 38`. The app's
own board space is handed, so the mirror belongs at the drawing edge and nowhere
else.

Three rows of a real sheet look broken and are not: a reverse pass ends before
it starts, a buffer pass carries zero loads, and a drop can start and end on the
same foot. The second is why the pattern distance is the furthest a pass travels
rather than the furthest it oils. The third is oil laid at the foul line before
the machine moves (ADR-141): it counts in the volume and the ratio and is never
drawn, and it needs loads and microlitres, because a pass that stays put and lays
nothing is a typo.
`lib/oilPattern.fixture.ts` holds Kegel's Chromium 6742 so the derivations stay
checked against a sheet rather than against themselves.

`passes` is optional, and a pattern you add yourself has none: load tables come
from the catalog (ADR-104). Such a pattern may carry `distance`, the one number
a bowler knows without a sheet. Where there is a table the length is derived
from it and `distance` is ignored, so the two can never disagree
(`patternLength`).

How a pattern plays, Sport, Challenge or Recreation, is derived from its ratio
rather than stored on it (`patternClass`), for the same reason: a pattern must
not be able to claim a classification its own load table contradicts.

`catalog_id` marks a row that IS a catalog pattern (ADR-105). The catalog owns
its load table and sheet link and keeps them current; the bowler owns its name.
Rows are matched by that id and never by name, so a rename survives. Linking is
one way, and a linked row is not deletable: it would return on the next boot.

Seeding also adopts a row that has no `catalog_id` but is plainly a catalog
pattern already, by identical load table or by exact name (ADR-106). Adoption
keeps the row and its id, so sessions on it keep resolving, and is what stops a
cleared link from turning into a duplicate.

A `catalog_id` identifies exactly one row (ADR-107). Taking one collapses any
other row that holds it: sessions are repointed at the survivor, then it is
deleted. The survivor is the row being linked, or on the boot-time heal the
older of the pair, because that is the row the history was written against.

## A lane's own pattern (ADR-278)

`Session.oil_pattern_id` is the night's pattern and the default for every lane.
`Game.lane_pattern_ids` overrides it per lane, slot for slot beside
`Game.lanes`: a null or missing slot is on the session's pattern, and a game on
the session's pattern stores no array at all. An override is never the
session's own id (`lib/lanePatterns.normalizeLanePatternIds`), so changing the
session's pattern moves every lane that was following it.

A frame's pattern is derived from its lane (`framePatternId`), never stored.
Seeding, the lane drawing, the stats filter and the facets all read it through
`lib/lanePatterns`, and anything that asks "is this pattern in use" or repoints
a pattern must look at `lane_pattern_ids` as well as sessions.

## A line's boards (ADR-111)

Every board on a `LineSpec` (`stance`, `slide`, `laydown`, `target`,
`breakpoint`, `final_board`) is written in the **handed** board space: board 1 is
the bowler's own gutter, 39 is the far one, and 17.5 is their pocket, the 1-3 for
a right-hander and the 1-2 for a left-hander. `spareAim.ts` calls this the
line-board convention and converts the absolute pin and pattern boards into it.

So a line has no handedness of its own. The same numbers are the same shot for
either bowler, the hook always runs from the low boards back toward the higher
ones, and the only thing the hand changes is which way `boardToX` draws it.
`lib/laneGeometry.ts` may not flip a sign for the hand anywhere else, and the
one place that did is what ADR-111 is about.

On a spare ball line, a stored `laydown` is the bowler's own only when
`final_board` is there too, which the lane view always writes. Any other was
worked out by the app from the stance, and `lib/spareWalk.ts` works it out again
each time it is shown (ADR-291). Read it through `spareLaydown`, never directly.

## A shot's trace (ADR-285)

`Shot.trace` is what the shot tracer measured, kept on the shot it traced and
absent on every other. It is read only where the trace is shown: the Actual
line it wrote stays the line of record for stats, seeding and the lane, and
nothing derives a line from a trace afterwards. Its points are handed boards,
as a line's are (ADR-111). `isShotTrace` is the backup's check; a change to
what a field means bumps `SHOT_TRACE_VERSION`.

## Scoring rules summary

Implemented in `lib/scoring.ts`. The full reference is the test file
`lib/scoring.test.ts`.

- Open frame = sum of shot 1 + shot 2 pinfall.
- Spare = 10 + next shot's pinfall.
- Strike (frames 1–9) = 10 + next two shots' pinfall.
- Frame 10 may have up to three shots; a third shot is required iff shot 1 was
  a strike OR shot 1 + shot 2 cleared all 10. Score is the literal sum of the
  three shots' pinfall.
- Rolling totals stay `null` until all bonus shots needed are available.
- A foul scores as the zero its standing pins already say it is.

`final_score` on a `Game` row is written only when
`calculateGameScore(frames).isComplete === true`. Until then, callers compute
the running total themselves.

## Field naming

DB fields and TS interfaces use `snake_case` to stay wire-compatible with
backups and any future export targets. UI-only state uses `camelCase`. See
ADR-002 in [DECISIONS.md](./DECISIONS.md).
