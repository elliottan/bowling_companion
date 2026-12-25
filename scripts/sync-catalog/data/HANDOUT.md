# Ball catalog handout

State of the catalog ingest and what is left, for whoever picks it up next: an
agent, a session, or a person. Rewritten 2026-10-12 by the session that had page
access (ADR-137). It replaces the earlier handout, which described a run done
from web search summaries alone (ADR-135); everything that run found has since
been re-read against the real pages.

## 2026-12-25, the balls only a distributor had confirmed (0.135.3)

- Another agent looked for 162 balls and found a brand page for 138. 120 are new
  readings in `data/seed/brand-archive-seed.json` (103 with
  numbers); 40 of them were read again
  here on stormbowling.com and every 15 lb number matched. MOTIV's numbers are
  from its ball comparison page and flip cards. 15 MOTIV pages said nothing the
  row did not already have from MOTIV.
- **900 Global Volt was two balls.** The brand's Volt is a sapphire pearl; the
  row, from bowwwl, was the neon green Volt Solid. That row is now Volt Solid and
  keeps its id (`900-global-volt-2020`), so nobody's green ball turns blue, and
  Volt is a new row. Volt Solid still rests on bowwwl and two shops: its archived
  brand page has no numbers, and its photo was never archived.
- **Five MOTIV dates** were wrong. 2023-01-04 on Iron Forge, Pride and Blue Tank
  is the day MOTIV marked them retired. MOTIV prints no release date for any of
  the five, so these are the dates two or more shops agree on, as exact as they
  agree: Iron Forge 2021-11-24, Pride 2021-10-13, Blue Tank 2022-05-18, Alpha
  Jackal 2020-01 (one says the 15th, one the 16th), Forge 2019. Blue Tank's two
  shops were read through web search.
- **Held:** Evoke Hysteria's flip card prints 0.036 and 0.013, while every other
  Overload ball is 0.050 and 0.015. Hy-Road Solid's and Code Green's pages print
  the 16 lb numbers with no weight. The pages for Dare Devil Danger, Dare Devil
  Trick and Halo Vision repeat another ball's date. Zen/U's spec lines are
  another ball's, its text is right. Zen Master's say pearl, its text solid.
  Badger Infused's cover is "S28 Pearl" in one place, "Blended Pearl" in another.
- **PSA on a symmetric core:** stormbowling.com prints one (0.012 to 0.018) for
  symmetric balls too. It is left out, or the app would call them asymmetric.
- 47 photos are in. Honey Badger's archived photo is orange, while the ball is
  sold as gold pearl, so it keeps the photo it had.
- RG now: maker 1,691, distributor 160, database 448. Photos: brand 1,527,
  bowwwl 496, unrecorded 280.

## 2026-12-25, last: the search for the balls with no page (0.135.2)

- Another agent looked for 235 of the 295 balls left and found something for 34:
  26 are new readings in `data/seed/brand-archive-seed.json`, 4 had been read
  before, 2 had only a photo (UFO II, Complete PhysiX) and 2 had nothing to use
  (Hammer Blade, PhysiX Paint the Lanes Pink). It marked 183 as sold overseas
  only and left 60 untried after long runs with no result.
- **Held:** Ebonite Warning Sign's page prints an RG of 2.52 at 15 lb, while
  Ebonite's other balls with the Vital core are 2.48. Ebonite NVD's page names
  the core "Spike Core Version 1A", the row "Spike Version 2". Storm Flame
  Urethane (both) and Glow print 2.68 with no weight, the row has 2.69 at 15 lb,
  and their "January" dates are Storm's stand-in for a year.
- 16 photos are in, 9 of them from the 11 that would not download before. MVP
  Pearl and Scream (2012) are 92 pixels wide. The archive's photos of both Flame
  Urethanes, NVD, Tropical Heat Hybrid Black / Purple and Tropical Heat Solid
  Indigo / Violet are under 420 pixels.
- RG now: maker 1,599, distributor 252, database 447. Photos: brand 1,479,
  bowwwl 516, unrecorded 307.

## 2026-12-25, later: the archived photos and seven more pages (0.135.1)

- **The 67 archived photos** were fetched by another agent and looked at here.
  17 are in. 33 Roto Grip ones are 92 pixels wide, so those balls keep the photo
  they had. Storm Tropical Storm's is a different ball (white and blue, another
  logo). 5 were not clean: Roto Grip Grenade (2010) and Silver Streak, Storm
  Anarchy, Clear Storm Gold Belmo and Lucid. 11 would not download: Roto Grip
  MVP Attitude, MVP Pearl, Optimum Idol Pearl, Scream (2012), TNT Infused; Storm
  Agent, Axiom Tour, Fire Road, Freak'n Frantic, Pink Hy-Road, Reign.
- **Seven more pages** for balls with no page before: Polar Ice Solid, Messenger
  2019, Elevate and Path agree with their rows. Hammer Big Blue's page confirms
  the RG but prints a differential of 0.031, while the Gas Mask core is 0.058 on
  nearly every other ball Hammer lists, so that one is held. Storm Absolute Paint
  the Lanes Pink's page has no specs, and Radical Katana Yasha was found only at
  Sunbridge, with no numbers.
- **Photos seen only at web.archive.org:** Polar Ice Solid, Elevate, Absolute
  Paint the Lanes Pink.
- RG now: maker 1,581, distributor 252, database 465. Photos: brand 1,463,
  bowwwl 530, unrecorded 309. 308 balls are still with no page.

## 2026-12-25: pages another agent read (ADR-290)

- 334 pages came back for the 668 balls that rested on a database; 325 were
  used, in `data/seed/brand-archive-seed.json`. RG now: maker 1,577,
  distributor 252, database 469. Photos: brand 1,446, bowwwl 544, unrecorded 312.
- **Numbers held back** (16 or 12 lb, or no weight stated, and different from
  the row):
  Storm !Q, Storm !Q Tour Fusion, Storm Clear Storm Gold Belmo, Storm Clear
  Storm Pink PWBA, Storm El Niño, Storm Thunder Road, Storm Thunder Road
  Pearl, Storm Victory Road, Brunswick Absolute Inferno, Brunswick Fury,
  Brunswick Inferno, Brunswick Intense Inferno, Brunswick Radical Inferno,
  Brunswick Smokin' Inferno, Brunswick Total Inferno, Brunswick Twisted Fury,
  Brunswick Ultimate Inferno, Brunswick Ultra Zone, Columbia 300 Full
  Throttle, Columbia 300 Throttle Up, Columbia 300 Throttle/R, Columbia 300
  Violent Eruption, Hammer Hot Sauce Pearl, Hammer Jigsaw Corner, Hammer
  Midnight Vibe, Hammer Raw Hammer Burn.
- **Track 300T:** its page prints a differential of 0.090, not believable.
- **Not opened that day:** 67 photos that exist only at web.archive.org (Roto Grip
  41, Storm 25, 900 Global 1). Nine Hammer photos have a core drawn over the
  ball, so those balls keep the photo they had.
- **No page found anywhere for 315**, mostly overseas balls. Those need the
  brand or its distributor to answer.

## 2026-12-24: the older rows, distributors, and a source for everything (ADR-289)

- **`npm run catalog-sources`** prints what each field rests on;
  `-- --database` lists what is left, `-- "Storm:Phaze V"` shows one ball. On
  this day the RG came from the maker for 1,382 balls, a distributor for 252 and
  a database for 664. Photos: 1,401 from the brand, 565 from bowwwl, 336 nobody
  wrote down.
- **RG still on a database:** Storm 183, Roto Grip 113, Hammer 87, 900 Global
  75, Ebonite 65, Brunswick 30, Columbia 300 30, Pyramid 27, Swag 19, Motiv 18,
  Track 13, DV8 3, Radical 3. Mostly overseas balls and retired Storm family
  ones. **1,779 release dates** are the database's, since makers rarely print
  one.
- **Storm's files:** a ball's page on stormbowling.com links its tech data PDF
  (every weight) and a clean photo. Retired balls' website photos are still at
  `assets.1.commercebuild.com/<site>/contents/BBM<SKU>/BBM<SKU>.png`, but balls
  with an A.I. core have a badge laid over them; the 2022 to 2025 printed
  catalogs embed the same shots clean at about 850 pixels.
- **Distributors in Japan:** ABS (absbowling.co.jp, 900 Global and MOTIV),
  Sunbridge (sunbridge-group.com, Brunswick family), HI-SP (hi-sp.co.jp, Storm
  and Roto Grip, slow). Numbers only. Their release months are Japan's, so they
  are not used.
- **A distributor disagrees** and the maker has not settled it: Storm Code
  Crush; MOTIV Frenzy, Purple Tank, Tank Rampage Pearl; 900 Global Zen GPT,
  Honey Badger Extreme 2022 and 2024, Ordnance Pearl.
- **Do not promote `spi-2022` to `spi-2025` seeds again:** their weight rows are
  shifted by a line for some balls.
- **Not read by machine:** swagbowling.com (its terms forbid it),
  motivbowling.com (403 from a cloud session), bowlingthismonth.com,
  bowlingball.com and bowlersmart.com (bot checks). web.archive.org is blocked
  by the session's network policy.
- **At the maker but not in the catalog:** Roto Grip Hustle VP and RG Jester
  Clear Polyester.

## 2026-12-23, later: the makers' own pages (ADR-288)

- **883 of the 1,376 below now rest on their maker**, 82 more were added from
  the makers' pages, and the catalog has **2,306 balls**. Readings are in
  `data/seed/brand-pages-seed.json` (rows already in) and
  `brand-new-seed.json` (new rows). Rerun with `npm run apply-brand-pages`.
- **493 still rest on bowwwl alone**, because their maker lists no page for
  them: Storm 146, Roto Grip 120, 900 Global 81, Hammer 41, Pyramid 24,
  Brunswick 22, Ebonite 20, Swag 19, Track 11, Columbia 300 7, Radical 1,
  Motiv 1 (Propel). Mostly retired Storm family balls and overseas colours.
- **The 848 older rows were not part of this.** 568 of them cite only bowwwl,
  and many Brunswick family ones have a page at their maker. The same two
  commands would do it.
- **How to read the sites:** a browser, one page at a time. Storm's
  `/spi-downloads` has the 2016 to 2025 catalogs as PDFs. rotogrip.com and
  900global.com have broken certificates; Storm's site carries their current
  balls.
- **Photos:** Brunswick's and DV8's `og:image` of a retired ball is stamped
  RETIRED; the page's own gallery has the same shot unstamped (the `1400w`
  file). Hammer, Columbia 300 and Swag sometimes have only a stamped one, and
  those rows keep the bowwwl photo. All were looked at on labelled sheets.
- **No photo:** Storm PhysiX Burst, Brunswick Viz-A-Ball, Columbia 300 Rival and
  World Beater (the only picture has a core laid over the ball).
- **Not added:** Radical The Fix and Quick Fix (the maker names no cover), Track
  Rule, Phenom, Super Freak and Untamed Animal (the page prints the lane
  condition where the cover belongs), Ebonite Signals, and colourways of rows
  already in.

## 2026-12-23: every ball a new user might own (ADR-287)

- **1,376 added, now 2,224 balls.** 1,354 from bowwwl pages, 22 from Pyramid's
  own site with the new `parse-pyramid`. New brand: Swag (99).
- **How the list was made:** bowwwl's own sitemap
  (`sitemap.xml?page=1..3`) against `balls.json`, not the USBC index. It
  finds everything routing misses by guessing slugs. Its listing page
  (`/bowling-ball-database?weight=15&page=N`) omits about a third of the balls,
  so do not diff against that.
- **What was taken:** US releases from 2015, overseas from 2020, all US
  releases from 2008 for Track, Radical, DV8, MOTIV and Pyramid, and well-known
  older balls by name. **About 340 older or overseas balls were read and
  left out**; rerun the sitemap diff to list them.
- **`Fury` was the 2007 ball.** Brunswick's 2026 Fury is sold as five balls and
  they are now in under their own names. The 2026-11-05 note below that calls
  them colourways of the catalog row is wrong.
- **Held back:** Radical The Fix and Quick Fix, and Pyramid Scarab (all
  asymmetric, with no mass bias printed); Roto Grip SD-73, Classic and Pearl
  (differential 0.073, over the range check); Brunswick Black Beauty and
  Ebonite Tornado (rubber); Pyramid Blunt Force, Dark Path Hybrid, Path Origin
  and Chosen Path (no cover named, or colourways); eleven colourways.
- **Approved but with no page yet:** Storm Code Burst, Bizarro, Superman, Motor
  Twin Turbo, The Code Black; Roto Grip Attention The Way, Exit The Black,
  Idol Star; 900 Global Rev Matrix III, Zen Blue Label; Hammer King Spawn,
  Gauntlet Vintage, Black Widow 3.0 Ruby, Pure Effect; Ebonite The One
  Overload; Radical The Hitter Teal; Brunswick Vaporize X, LT-48 Pro Obsidian.
- **From a cloud session** motivbowling.com answered 403 to the whole address,
  and rotogrip.com and 900global.com did not connect. Every MOTIV ball here
  came from bowwwl. Jackal Warpath and TR2 link to MOTIV's page. The other
  eight have no link yet, which MOTIV's licence asks for where a page exists:
  run `npm run link-motiv-pages -- --write` from a machine the site answers.
- **Brunswick Viz-A-Ball has no photo.** The source's picture is a blank white
  ball, standing for many designs. Every other new ball has one, and all were
  looked at on a labelled sheet.

## 2026-11-05: the autumn 2026 releases

- `usbc-index` rebuilt (5,124 rows). `select-balls -- --since 2026-06-01`
  queued 56; routing gave 20 bowwwl, 1 PDF, 1 MOTIV, 34 manual.
- **Sixteen promoted**, now **848 balls, all 16 with a photo**: Brunswick
  Strategy Logic, Purple Rhino Pro, Vaporize S.E.; DV8 Outsider, Smooth
  Criminal; Ebonite Go Time; Hammer Blacklist, Reckoning; MOTIV Orion Nebula,
  Royal Venom; Radical Intel Recon Hybrid, Vexed Variant; Storm Ion Max Veil,
  Ion Pro Pearl, PhysiX Ignition, !Q Focus. Ion Pro Pearl's Storm PDF has no
  spec table, so its bowwwl page was parsed. Purple Rhino Pro and Vaporize S.E.
  were found at bowwwl slugs routing missed (`purple-rhino-pro`, `vaporize-se`).
  Some release dates are later in November 2026, as bowwwl prints them.
- **Orion Nebula's photo** needed `MOTIV_USER_AGENT`; it was fetched with curl
  and set with `set-ball-image`.
- **Dropped as colourways of catalog rows:** Fury (five colours), Black Widow
  Toxin Hybrid Scarlet/Purple/Black, Black Widow Toxin Pearl Red/Black, Ion Max
  Pink/White/Blue, The One Urethane 78D Navy.
- **Hammer's "Black Widow Purple Pearl Urethane 78D" and "Effect Purple Pearl
  Urethane 78D"** look like the `Purple Pearl Urethane 78D` already in (Hammer's
  page names neither), so neither was added.
- **No source found** (bowwwl 404 on slug variants, maker pages missing or not
  reachable; rotogrip.com and 900global.com failed TLS from the cloud session):
  Storm The Code Black, Ion Pro Pearl PTLP, Max Orbit Under 13 Lbs., Hy-Road
  Hybrid, Lock Axis, Savage Lock, SPI Clear All Colors, Ultimate Motor; Roto
  Grip Idol Star, Hustle SNY, RST Ex-Torque, Attention BP; 900 Global Zen Blue
  Label, Cruise 78D Urethane, Reality Magenta, HB Honey Badger Dark Out, Cruise
  PC Purple/Copper; Brunswick Vaporize X, LT-48 Pro Obsidian, Johnny Petraglia
  BVL, Hyperize; Ebonite Pivot Apex, Shadow Angular One; Hammer Black Widow 3.0
  Ruby, Pure Effect, Effect Attack Hybrid, Effect Attack Red Solid, Gauntlet
  Knight Solid; Radical The Hitter Teal. Many are colourways or not yet on
  bowwwl; rerun the same `select-balls` in a few weeks, since bowwwl adds pages
  around release day.

## 2026-10-13: the 2022 to 2024 slice

Done by the session that followed this handout, from the queue below.

- `select-balls -- --since 2022-01-01 --until 2024-12-31` queued 468 rows;
  `resolve-sources --try-base-names --concurrency 2` routed 284 bowwwl, 3 PDF,
  3 MOTIV, 178 manual. The three Storm PDFs (DNA Coil, Lightning Storm Clear,
  Summit Ascent) carry no spec table, so their bowwwl pages were parsed.
- **278 promoted**, plus the AstroPhysiX, AstroPhysiX II and Hustle Glow by
  hand from their bowwwl pages (Storm spells it as one word, `astrophysix`,
  which is why routing missed it). Now **799 balls**: Motiv 187, Storm 184,
  Roto Grip 98, Hammer 72, 900 Global 63, Brunswick 50, Ebonite 42, Radical 42,
  DV8 28, Columbia 300 25, Track 7, Pyramid 1.
- **Held back:** MOTIV's three Ascend colourways (Ascend is in already), and
  Columbia 300 Momentum and Ebonite Pivot, whose 2022 to 2024 colourway rows
  matched only the 2007 and 2013 balls of that name on bowwwl. A person should
  check whether the new rows are those balls.
- **Before promoting, filter the candidates to the run's own pages.**
  `seed-to-candidates` converts the whole seed file, and earlier runs left
  entries there that were held back on purpose (Hustle VP, Tropical Surge
  "Pearl, Various Colors", Hustle ETF under a second spelling). Promote does
  not know they were held back.
- **The 178 manual rows are not read.** `data/queue/` is not committed, so
  rerun the same `select-balls` and `resolve-sources` to list them again: what
  was promoted drops out of the queue, and the rest route `manual`.
- **Photos: 798 of 799** (ADR-142). PhysiX Burst has no bowwwl page.

## 2026-10-15, later: the rest of the 2019 PBA sheets, and the second ball batch

- **Eighteen patterns, all of the 2019 PBA animal and Hall of Fame sheets**, are in
  (now 64). Each was transcribed from the rendered table into
  `scripts/sync-patterns/data/transcripts/` by a cheap model, and then only the
  promote arithmetic decided: 13 passed first time and five were rejected on the
  forward total, 1.45 to 1.85 mL light each. The cause was the transcripts, not
  the readings: a row that starts and ends at 0.0 ft (a drop laid where the
  machine stands) is kept only under a `FORWARD LOADS DATA` or `REVERSE LOADS DATA`
  heading, as the 2025 Striking Against Breast Cancer transcript has. **Put both
  headings in a transcript of this layout.** Cheetah 33, Chris Paul 42, Del Ballard
  34, Johnny Petraglia 37 and Wolf 32 then passed.
- **Eleven balls**: Track Alias, Criterion Hybrid, Cypher Pearl, Paragon Shadow,
  Kinetic Sapphire Ice; Storm !Q Tour Sapphire, !Q Tour Ruby; Hammer Zero Mercy
  Tour; Radical Evil Eye Pearl; Brunswick TZone; Columbia 300 White Dot.
  TZone and White Dot are spare balls sold in many colours, so bowwwl has them
  under `tzone-various-colors` and `white-dot-various-colors`, which a slug guess
  of the plain name misses, and the research had said they had no page.
  Their values (polyester, Bullet core, RG 2.715, differential 0.019) agree with
  the manufacturers' own pages, which print no RG or differential.
- Now **832 balls (831 with a photo)** and **64 patterns**.

## 2026-10-15: a popularity-ranked batch, and the 2019 PBA pattern sheets

Twenty balls, picked from three research reports (Storm family, the Brunswick
family and MOTIV, oil patterns), each from its bowwwl page by the same route as
below, each with its source-page photo checked by eye. Now **821 balls**.
The reports were wrong twice: they listed Roto Grip Hyped Up and Hammer Anger
Solid as missing, and promote refused both as collisions. Read a research list
against `balls.json` before queueing it.

- **Added:** Storm Code X, Axiom, Axiom Pearl; Roto Grip Hot Cell, Nuclear Cell,
  Hyped Hybrid, Hyped Pearl; 900 Global Honey Badger Revival, Honey Badger
  Intensity, Burner Solid; Hammer Anger, Black Widow Viz-A-Ball; Ebonite Maxim,
  Game Breaker 3; Pyramid Pathogen Plague, Pathogen Plague Pearl; DV8 Wicked
  Collision; Radical ZigZag, ZigZag Solid; Track Kinetic Obsidian.
- **The Pathogen Plague's core is stored as bowwwl prints it**, `New Era 139 (2.54
  RG)`, because the parser does not repair its source.
- **Still on the shortlist:** Track Alias, Criterion Hybrid, Cypher Pearl,
  Paragon Shadow and Kinetic Sapphire Ice; Storm IQ Tour Sapphire and Ruby; Hammer Zero Mercy
  Tour and Radical Evil Eye Pearl (September 2026 releases). Brunswick TZone and
  Columbia 300 White Dot have no bowwwl page, so they are manual reads from the
  maker.
- **The 2019 PBA sheets are the grid layout, drawn as pictures.** `ingest-patterns`
  routes them to OCR, which dropped every row but one and was rejected on the
  header totals, as designed. A transcription typed from the rendered page
  (`data/transcripts/`) goes through the same grammar and passed all 34 and 36
  checks. Shark 48 and Scorpion 42 are in; the other PBA animals and the Hall
  of Fame sheets at
  `images.bowl.com/bowl/media/legacy/internap/bowl/sportbowling/pdfs/Patterns18/KEGEL_<Name><Length>.pdf`
  take the same route (Cheetah33, Chameleon39, Viper36, Bear41, Wolf32,
  EarlAnthony43, DickWeber45 and the rest). Each header is a real text layer, so
  the printed totals are copied, not read.
- **Licence.** Every one of these sheets carries Kegel's copyright and no usage
  text. ADR-104 accepted that risk for competition patterns with the owner's
  agreement, and the sheet is kept as it was published (ADR-136).

## 2026-10-15: Dare Devil and Badger

Two balls added on request, each from its bowwwl page (`parse-bowwwl`, then
`seed-to-candidates`, `promote-candidates`, `add-ball-image`). Now **801 balls**
(Roto Grip 99, 900 Global 64), **800 with a photo**; PhysiX Burst is still the
only one without. Dare Devil Danger and Dare Devil Trick, which USBC approves separately, are not in.

## Where it stood before that

- **518 balls** across twelve brands: Storm 107, Roto Grip 45, 900 Global 27,
  MOTIV 186, Pyramid 1, and the Brunswick family: Brunswick 32, Hammer 46,
  Ebonite 23, Radical 19, DV8 17, Columbia 300 8, Track 7.
- **Every spec is from a deterministic reading of a source page**
  (`parse-bowwwl`, `parse-motiv`, `parse-ball`; ADR-044), or from a manufacturer
  document. No row is waiting on a re-read: the 62 balls added from search
  summaries last time were all re-read, every one agreed on RG, differential and
  mass bias, and their `readVia` markers are gone.
- **Release months:** 117 balls that had no date now have one. Seventeen still
  have none (list below).
- **Photos:** 480 of 518 balls have one. See "Photos".

## What was done, and with what

| Step | Command | Result |
|---|---|---|
| Re-read the search rows | `parse-bowwwl` over their pages, compared by a script | 61 of 61 agree; 62nd (Portal) parsed directly |
| Fill their gaps | `fill-from-seed -- bowwwl-seed.json --confirms-search --write` | dates, cores, finishes, full cover names, weight tables |
| Date the MOTIV balls | `parse-motiv` found nothing (retired pages carry no date); `parse-bowwwl` then `fill-from-seed` | 87 dated; 5 left alone, see "Disagreements" |
| Rebuild the USBC list | `npm run usbc-index` | 5,110 rows; Track is not a brand in it |
| Select and route | `select-balls -- --since 2025-01-01`, `resolve-sources -- --try-base-names --concurrency 2` | 278 queued; 165 bowwwl, 5 PDF, 2 MOTIV, 106 manual |
| Parse and promote | `parse-bowwwl`, `seed-to-candidates`, `promote-candidates` | 154 added |
| Last session's backlog | same, from the held-back list | 54 more added |

Requests were paced: the parsers wait one second between pages, routing ran two
at a time, and nothing was fetched twice.

Two things worth knowing if you run the pipeline in a cloud session. Node's own
`fetch` ignores the session's proxy unless `NODE_USE_ENV_PROXY=1` is set (curl
does not need it). And `data/candidates/` held 39 older staged files that
`promote` would also process, so they were moved aside for each run and put back.

## Disagreements and oddities to look at

- **Five MOTIV rows disagree with bowwwl on a number** and were left alone, date
  included: Cruel C51 LE (RG), Freestyle Rush (RG, differential), Villain
  (differential), Villain Scorn (differential), Jackal Assault (mass bias).
  MOTIV's own page is the row's source and wins; a person should look at
  whether bowwwl is describing another variant.
- **`Hustle` and `Hustle VP`** were the same page. The existing `Hustle` row
  (id `roto-grip-hustle-2026`) is the Hustle VP's spec, seeded from that page by
  an earlier session; it was kept because arsenal balls may hold its id, and the
  duplicate `Hustle VP` row was dropped. The name is probably wrong.
- **`Motiv TR2`** is refused by promote: MOTIV's page prints a differential of
  0.52. ADR-061 says the parser does not repair its source. Its conflict file is
  in `data/conflicts/`.
- **Colour-named balls.** bowwwl lists some colourways as separate balls with
  their own pages (Hammer's Bubblegum Vibe and Deep Ocean Vibe, Black Widow
  Urethane Mint Solid and Orange Solid, Gem Black Diamond and Blue Sapphire),
  and they were added as bowwwl has them. `fold-colorways` could merge the ones
  with identical specs, but folding a ball already in the catalog moves its id
  (ADR-062), so it needs the `id` pin first.
- **28 rows have a coverstock the build cannot classify**, so the Solid, Pearl,
  Hybrid filter misses them. Run `npm run sync-catalog` and read its list.

## Not done

**106 queued balls have no bowwwl page and no manufacturer PDF** (USBC rows from
2025 onward). Most are a colourway or a promotional piece; some are real. For
these the earlier method works (web search pinned to one site, two sites per
value, a blind check; ADR-135), or a manufacturer's own page.

- 900 Global (14): Zen Blue Label, Cruise 78D Urethane, Reality Magenta, HB Honey Badger Dark Out, Cruise PC Purple/Copper, HB Honey Badger Wine Pearl, Honey Badger Black U78, Honey Badger II Urethane, Rev Matrix II, Alibi, Lumen, Remaster HB Honey Badger, Vintage Gem, HB Honey Badger BE Black Edition
- Brunswick (15): Vaporize X, LT-48 Pro Obsidian, Johnny Petraglia BVL Red/White/Blue, Hyperize, Vaporize S.E. Purple Pearl, Melee Redaholic-X, Purple Titan Nirvana, V-Mesmerize, LT-48 Pro Ruby, Crimson Rhino Pro, X-Mas Vintage Rhino Pro, The House Viz-A-Ball Yellow, LT-48 Pro Sapphire, Vaporize S.E., Twist Pink-Black
- Columbia 300 (1): Pulse 2025
- Ebonite (13): The One Urethane 78D Navy, Pivot Apex, Shadow Angular One, Mission 1.0, Spartan Melas, GB5 Game Breaker 5 Hybrid, Mission Reload Red-Black-White, Maxim Purple Haze, Thunderbolt Urethane Blue, Turbo-R Purple-Pink 13 Lb & Under, GB5 Game Breaker 5 Pearl, Turbo-R Black/Purple, Turbo-R Ruby
- Hammer (17): Black Widow 3.0 Ruby, Pure Effect, Black Widow Purple Pearl Urethane 78D, Effect Purple Pearl Urethane 78D, Effect Attack Hybrid, Effect Attack Red Solid, Gauntlet Knight Hybrid, Gauntlet Knight Solid, Raw Hammer Black/Grey, Raw Hammer Red/White/Purple, Zero Mercy Black Solid, Zero Mercy Ghost Pearl, NU 2.0, X Twelve Pearl, Axe Green-Smoke, Axe Purple-Pink, 3D Offset Assault
- Motiv (1): Royal Venom
- Radical (2): Prime Power Hitter, Snap Shot Hybrid
- Roto Grip (15): Idol Star, Hustle SNY Salmon/Navy/Yellow, RST Ex-Torque, Attention BP Black/Pink, Megastar, Hustle BP Black/Pink, Exit Rush, Hustle Black Sky, Rockstar Hero, Cosmos All Colors, RST Evolution, Hustle Teal-Black, RST Black, Hustle Earth Blue-Gold-Green, Hustle Glow Mint-Fuchsia-Lemon
- Storm (28): PhysiX Ignition, Ion Max Veil, Ion Pro Pearl PTLP, !Q Focus, Max Orbit Under 13 Lbs., Hy-Road Hybrid, Lock Axis, Savage Lock, SPI Clear All Colors, Ultimate Motor, Pitch Black 78-U, SPI Cube All Colors, Alpha Crux 2025, Pitch Black Blue Pin, Lockout, Hy-Road Boost, Dark Knight, The Joker, Epic Summit, Hy-Road Black, The Road Hybrid, Ice 30 All Colors, Ion Pro Solid R-W-B, Tropical Surge Black-Blue-Pink, Tropical Surge Silver-Purple, Platinum Ford Blue Cube, 25th Strike Out Breast Cancer, Mt. Fuji Clear

**Before 2025:** 2022 to 2024 is done (above). The next slice is
`select-balls -- --since 2019-01-01 --until 2021-12-31`.

**Track.** Its 7 balls came through bowwwl; the USBC list does not carry the
brand, so there is no queue to work from. Track's own site lists the line.

**Seventeen rows still have no release date:** Storm PhysiX Burst, Storm Concept Purple, Storm Level Up, Motiv Cruel C51 LE, Motiv Freestyle Pink/Black, Motiv Freestyle Rush, Motiv Freestyle, Motiv Sapphire Jackal, Motiv 2020 Revolt, Motiv Villain, Motiv Ascent Pearl Pink/Purple, Motiv Ascent Pearl Red/Black, Motiv Jackal Assault, Motiv Primal Rage 5 YR LE, Motiv RX1 Orange, Motiv Villain Scorn, Storm Phaze II Pearl. Most are older
MOTIV or Storm balls whose pages state none.

**Backlog (`data/backlog/`)**: 3 balls with no bowwwl page, Brunswick Rhino
(the page lists it only as Rhino Pearl), Ebonite Turbo/R and Hammer Rip'D Solid.

## Photos

- **480 of 518 balls have a photo.** The owner said yes to photos for the new
  balls (ADR-138), so 265 came from the source pages (`npm run
  fetch-seed-images -- --skip-ids <ids-before-the-new-balls>`, one request a
  second) and each was checked by eye on a mid-grey background. The shapes are
  clean circles with no white corners; the bright rim on some Storm and Roto
  Grip covers is the ball's own reflection, not a halo.
- **38 balls have none:** Storm 31, Roto Grip 4, 900 Global 3. They are older
  rows with no image URL on record, so there is nothing to fetch. They need a
  bowwwl page parsed (`parse-bowwwl` records the image URL) or a manufacturer
  image, and the owner's yes covered only the new balls.
- **MOTIV's media kit** (a Dropbox folder, covered by MOTIV's permission) was
  downloaded and compared with the current photos for the 86 balls it matches by
  name. They are the same studio renders, so none was replaced. The kit has no
  Jackal Scar or Jackal Fury. It is useful for a MOTIV ball whose own page has
  no usable image.
- **Replacing a photo:** `npm run set-ball-image -- <map.json>`
  (`{"<ball-id>": "<file>"}`) renders it, names it `-p2`, `-p3` so the app's
  30-day photo cache lets it through, and keeps the old file name holding the
  new image because arsenal balls keep a snapshot of the path. Every photo
  is cut to its ball's circle on the way in (ADR-169), so there is no separate
  background repair any more.
- **MOTIV's site refuses a plain user-agent.** Its images need the
  `MOTIV_USER_AGENT` from `pipeline/sources.ts` (ADR-061), which is why the one
  MOTIV photo in this batch was fetched separately.
- **Ask the brands, as MOTIV was asked** (ADR-061). Brunswick (Hammer, Ebonite,
  Track, Radical, DV8, Columbia 300) and Storm (Roto Grip, 900 Global) each
  publish dealer media. One permission email per group would cover eleven of
  the twelve brands and settle the rights question that ADR-138 widened.
- Never a retailer's photo. A ball with no manufacturer or database image keeps
  the placeholder.

## Pyramid Path colourways

Six colours are in: Pink/Black, Hot Pink/Lime, Pink/Teal/Blue, Orange/Black,
Pink/Yellow/Black and Black/Silver. The `sku` values are catalog keys in the
`PATH-PK-BK` style, **not Pyramid SKUs**. A search summary of Pyramid's site also
named nine more (Cosmic Candy Swirl, Purple/Light Purple, Purple/Black/White,
Blue/Light Blue/Lime Green, Emerald/Black/Silver, Navy/Lime Green/White,
Aqua/Silver, Blue/Black/White, Pink/Purple/Silver) that no second source
confirmed. With page access, `https://www.pyramidbowling.com/bowling-balls/Path/`
lists them.
