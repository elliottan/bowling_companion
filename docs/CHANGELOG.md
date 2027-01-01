# Changelog

User-visible changes, newest first, in the spirit of
[Keep a Changelog](https://keepachangelog.com).

The app deploys on merge to `main` (`docs/DEPLOYMENT.md`), and from `0.2.0`
every merge bumps the version, so a section is headed with the version it
shipped as. The dated sections below `0.2.0` were all shipped as `0.1.0`.
Thirty of them used to be headed `[Unreleased]`, which said nothing once they
had all shipped.

## 0.135.9: Two more videos in the tracer's checks (2027-01-02)

- Nothing changes in the app. The shot tracer's automatic checks now read two
  more videos that it got wrong before.

## 0.135.8: The tracer's circle and line stay on the ball (2027-01-02)

- In the shot tracer's replay, the circle stays on the ball as you let it go. It
  could sit above or below the ball there. Where the tracer can't tell, it draws
  no circle until the ball is clear.
- The red line no longer runs ahead of the ball.
- Laydown reads closer to where the ball crosses the foul line when you let go
  of the ball above the lane.
- 0.135.5 and 0.135.7 made the readings worse on some videos that read well
  before. Those read as they did again.

## 0.135.7: The tracer finds the foul line beside a ball return (2027-01-02)

- When you film from behind the ball return, the shot tracer now draws the foul
  line where it is. It could take the edge of a band of shine about a foot up
  the lane for it, which put the laydown board out as well.
- On those videos the tracer also took the ball return's gutters for a lane on
  many frames. It now uses the frames where your lane shows.

## 0.135.6: The Get the app steps open in the middle of the screen (2026-12-29)

- On the web app, tapping Get opens the steps for moving your games in the
  middle of the screen, over everything. They opened at the bottom, with the tab
  bar covering the last step and the buttons.

## 0.135.5: The tracer's lane stays on your lane (2026-12-29)

- The lane outline and the ball's path no longer jump sideways partway through
  a shot tracer replay. When the bowler stood over the edge of the lane, the
  tracer could take the gutter's far edge for the lane's and shift everything
  about 8 boards over.
- The board at the pins was read off that shifted lane too, so on those shots
  it was several boards wrong.

## 0.135.4: Spare lines end at the right pins (2026-12-25)

- A spare ball line is now drawn for a bowler who walks toward their target, so
  the ball's starting point moves about half as far as the feet do. With the
  3-6-9 system, feet on 36, 33 and 30 over board 20 now end at the 10, 6 and 3
  pins. Before, the 10 pin line ran into the gutter.
- A saved spare line you only view, without editing, is drawn to its pin. It was
  drawn into the strike pocket.
- Spare lines already saved keep their stance and target. The slide and laydown
  shown with them, and the line on the lane, are worked out the new way.
- Unchanged: strike lines, spares shot with a strike ball, lines set on the lane
  view, and the lines of anyone who has set their own drift.

## 0.135.3: 120 more balls checked, 47 more brand photos (2026-12-25)

- 120 more Motiv, Roto Grip, 900 Global and Storm balls were checked against
  their brand's own page. No RG or differential had to change.
- 6 release dates are corrected: Idol, Halo, Reality, Altered Reality, Cove and
  Hy-Road Solid.
- Primal Ghost has its full coverstock name, UFO has its core, and Idol, Xponent
  Pearl and Inception DCT have the finish their brand prints.
- The green 900 Global ball that was listed as Volt is now named Volt Solid, and
  the blue Volt is added with its own specs and photo.
- 5 Motiv release dates are corrected: Forge, Iron Forge, Pride, Blue Tank and
  Alpha Jackal.
- 900 Global Equilibrium is spelled the way the brand spells it, so a search
  finds it.
- 47 balls show the brand's own photo: 29 Roto Grip, 12 900 Global and 6 Storm.

## 0.135.2: 26 more balls checked, 16 more brand photos (2026-12-25)

- 26 more balls were checked against their brand's own page. Path Rising Pearl,
  Path Rising Solid and Ran$om Demand have corrected numbers, and the two Path
  Rising balls now show every weight from 12 to 16 lb.
- 3 release dates are corrected: Ran$om Demand, Polar Ice Hybrid Black/Blue and
  Tropical Heat Hybrid Black / Purple.
- 16 more balls show the brand's own photo: 10 Storm, 4 Roto Grip and 2 Ebonite
  balls.

## 0.135.1: More of the brands' own ball photos (2026-12-25)

- 17 more balls show the brand's own photo: 15 Storm balls, Volatility Torque
  and IDOL Cosmos.
- 5 more balls were checked against their brand's own old page: Polar Ice Solid,
  Messenger 2019, Elevate, Big Blue and Path. Their numbers were already right.

## 0.135.0: Specs from the brands' old pages, and iPhone builds fixed (2026-12-25)

- 325 more balls were checked against their brand's own page, most of them
  retired Storm, Roto Grip and 900 Global balls whose pages now exist only in
  the Internet Archive.
- 64 balls have corrected numbers (41 Storm, 16 Pyramid, 4 900 Global, 2
  Columbia 300, 1 Ebonite), and 21 have a corrected release date.
- 45 more ball photos are the brand's own.
- The iPhone app's builds failed from 0.131.0 on, while setting up Node through
  Homebrew. The setup script now uses the official Node build instead.

## 0.134.0: Tell apart copies of the same ball (2026-12-24)

- If you own the same ball in more than one weight or layout, the ball picker
  and the ball stats now show what differs under its name: the weight, the
  layout, or both. A ball you own once still shows just its name.

## 0.133.0: More ball specs and photos from the brands (2026-12-24)

- 1,288 balls now carry their maker's own specs, up from 864, read from the
  brands' pages, info sheets, tech sheets and printed catalogs. For 253 more,
  the brand's official distributor in Japan confirms the numbers.
- Fixed 17 balls that had a wrong RG, differential or mass bias. Twelve are
  Storm balls: Level, Typhoon, Summit, Summit Peak, The Road, Absolute, DNA,
  Fate, Phaze V, Revenant, Hy-Road Pearl and Electrify Pearl.
- 346 more ball photos are the brand's own.
- Full weight tables (12 to 16 lb) for more Brunswick, DV8 and Radical balls.

## 0.132.0: Ball specs and photos from the brands themselves (2026-12-23)

- 883 of the balls added in 0.131.0 now carry their maker's own specs, read from
  the brand's site, spec sheet or printed catalog, and "View on" opens the
  brand's page. 74 of them had an RG or differential the maker states
  differently, and now show the maker's.
- 764 ball photos are replaced with the brand's own, sharper ones.
- 82 more balls, 2,306 in all: older Track, Ebonite and Columbia 300 favorites
  such as the Track Triple Threat, Freak and Rule GP2, Ebonite Tornado and Game
  Breaker 2 Gold, Hammer Black Widow Death Blow, and Swag's Lord Field line.

## 0.131.0: 1,376 more balls in the catalog (2026-12-23)

- The ball catalog has 2,224 balls, up from 848, so the ball you already own
  is far more likely to be there. New are the US releases since 2015, overseas
  releases since 2020, and well-known older balls such as the first Hammer
  Black Widow, Storm Crux and Roto Grip Cell. Each has its specs, and all but one
  has a photo.
- The latest releases are in: 900 Global Reality Magenta, Brunswick Danger Zone
  Steel Blue, DV8 Egomaniac, MOTIV Jackal Warpath, Pyramid Guardian and Prime
  Hybrid, Roto Grip Unit and Gremlin STP, Storm EOS and Pitch Black 78, Track
  Blazing Heat and Synthesis Prime. Some go on sale in January 2027.
- New brand: Swag, with 99 balls. Pyramid grows from 3 balls to 49.

## 0.130.1: App Store links that count their installs (2026-12-22)

- The App Store links on the landing page, the guides and the oil pattern
  pages now carry the team's provider token, so App Analytics credits each
  download to the page it came from (`web_home`, `web_guide_...`,
  `web_pattern_...`). Before, the App Store dropped the campaign tag.

## 0.130.0: Guides and oil patterns on the web (2026-12-21)

- New: four guides, in the app and on the web: how bowling scoring works, your
  average and handicap, reading an oil pattern, and spare systems (the 3-6-9
  and cross lane).
- New: every guide is a page of its own at headpin.app/guides, the whole
  article with its pictures and sources, and a shared guide link opens it.
- New: every oil pattern in the library has a page at headpin.app/patterns,
  with the oil drawn on the lane, its figures, its load table and where to
  start.
- Changed: the privacy page says the guide and pattern pages count their
  visits as the landing page does.

## 0.129.0: A trace kept on its shot (2026-12-18)

- New: a shot has "Trace from video" under its Actual line. The tracer opens
  for that shot, and "Use for this shot" fills in the Actual line from the
  video (laydown, arrows, breakpoint and the board at the pins) and keeps the
  trace with the shot. The shot then shows its speed and entry angle, in the
  game and when you open it again from History.
- Changed: the tracer's buttons sit right under its summary, above the
  readings, so they are on screen without scrolling.
- New: a traced shot travels in backups. A backup with a broken trace is
  refused, as any other broken field is.

## 0.128.0: A faster shot tracer on iPhone (2026-12-17)

- Changed: on iPhone, a shot recorded with the app's camera is read and traced
  by the phone's own code, several times faster than before, with the same
  trace. A video picked from the library is traced as before.

## 0.127.0: The iPhone app's own camera for the shot tracer (2026-12-17)

- New: in the iPhone app, "Record a shot" opens Headpin's own camera: portrait,
  1080p at 60 frames a second, focus and exposure held for the shot, an
  outline to line the lane up with, and a light that says when the phone is
  steady. It stops by itself after 15 seconds.
- New: if the camera is not allowed, the tracer says how to turn it on in the
  iPhone's Settings.

## 0.126.0: The shot tracer for every bowler, with Pro (2026-12-17)

- New: the shot tracer is in Settings under "Your bowling", on the web and in
  the iPhone app. Your first trace is free; after it, the tracer is part of
  Headpin Pro, and the Pro page shows it. It is not in the Android app yet.
- New: a traced shot offers "Record the next shot", straight back to the
  camera, for a run of shots at practice.
- Changed: the seven taps on the version line now open the tracer free on the
  owner's copy, and show the diagnostics switch.
- Fixed: "Record a shot" in the iPhone app asks for the camera and the
  microphone as iOS requires. The app had neither prompt, so iOS would close
  it on the tap.

## 0.125.1: A cleaner Pro mark on Home (2026-12-17)

- Fixed: the Pro mark at the top right of Home had its corners cut rounder than
  it was drawn, which clipped its gold edge at all four corners and made the
  tile look lumpy. It now clips to its own corner, the same one the free icon
  beside the search button uses, on Home, the Pro page and Settings.

## 0.125.0: The shot tracer, tidied for bowlers (2026-12-17)

- Changed: a traced shot opens on the trace, a one-line summary (the board at
  the arrows, the breakpoint and the speed off the hand) and the readings.
  The timing line, the "Details:" readout and the small frames of what the
  tracer saw are gone from the screen unless "Tracer diagnostics" is switched
  on, a new switch under Shot tracer in Settings, off by default.
- New: a video that couldn't be read, or a trace that failed part way, offers
  "Try again" with the same video, beside choosing another.
- New: while the tracer works it asks to keep Headpin open until it's done.

## 0.124.0: The web offers the iPhone app on every tab (2026-12-17)

- New: on headpin.app, every tab shows a "Headpin for iPhone" bar with Get above
  the tab bar, and a wide screen has "Get the app" in its header. It replaces
  the row on Home that could be closed. Scoring, history and stats stay free on
  the web; Pro is in the app.

## 0.123.0: Headpin is on the App Store (2026-12-17)

- New: headpin.app shows Apple's "Download on the App Store" badge, and its
  buttons open the app's App Store page. On Android they still open the web
  app.
- New: Safari on an iPhone offers to open Headpin, or get it, at the top of
  any headpin.app page.
- Changed: on the web app, "Get the app" and the Pro page's button now open
  the App Store, where they said the app was coming soon.
- Changed: the hidden shot tracer row in Settings is just "Shot tracer", with
  no "Labs" heading, and the Android app never shows it.

## 0.122.0: The arrows where the ball crosses them, and the touchdown where it lands (2026-12-17)

- Changed: a traced shot's arrows reading is the board where the ball crosses
  the arrows, which stand in a V from 12 to 16 feet down the lane, as a bowler
  counts it, not the board at a flat 15 feet. The replay's marker sits where
  the ball crosses and reads just the board, as in "Arrows 14.2".
- Fixed: on a lofted shot the touchdown was read where the ball was first seen
  over the lane, up to a few frames before it landed (a shot counted at 24.5
  read 26). The tracer now waits until the ball meets its own reflection on
  the lane, and takes the first touch of a bounce.
- Faster: a shot followed far back toward the bowler traces in about half
  the time, with the same readings.

## 0.121.7: A shot hidden behind the bowler no longer reads the bowler (2026-12-15)

- Fixed: where the ball was hidden behind the bowler after the release, the
  tracer could follow the bowler's dark clothing instead, and read the
  laydown, touchdown and arrows several boards to tens of boards off (a shot
  counted at 6.2, 6 and 5.5 read 0.2, 3.1 and 21.6; it now reads 6.2, 6.1
  and 5.1, with the breakpoint and pins left unread, as they were not seen).

## 0.121.6: Touchdown on the line through laydown and arrows (2026-12-15)

- Fixed: a traced shot's touchdown board could read up to a board low, off
  the straight line the ball skids on from the foul line to the arrows. The
  laydown, touchdown and arrows are now put on one straight line, leaning on
  the readings the tracer is surest of, so the touchdown follows the laydown
  and the arrows. Against a bowler's own counts on seven shots, the touchdown
  is now within half a board on every one (it was up to 0.9 off).

## 0.121.5: Laydown is the ball at the foul line again (2026-12-14)

- Fixed: a traced shot's laydown is again the board under the ball as it
  crosses the foul line. Since 0.121.3 it was read off the line the ball
  skids on, run back to the foul line, which read up to a board low (a shot
  counted at 18.9 read 18.1; it now reads 18.6). Touchdown and arrows stay
  on that line, so the replay can show a slight bend between the laydown
  and the touchdown: that is the ball's own path.

## 0.121.4: Pins read when the ball is lost just short of them (2026-12-13)

- Fixed: when the tracer loses the ball up to three frames before it reaches
  the pins, the board at the pins is now read by carrying the ball's own line
  on to the pins, instead of falling back to where it was last seen, which
  read low (a shot near board 16 read 13.9). The details say "extended to
  frame" for such a read.

## 0.121.3: Laydown, touchdown and arrows on one line (2026-12-12)

- Fixed: a traced shot's laydown, touchdown and arrows now lie on one
  straight line, read off the ball's skid from the foul line to 20 ft. The
  laydown was read off the ball in the air, which put it 0.1 to 1.1 boards
  off the line the ball rolled on, always the same way; it now reads that
  much lower on many shots.
- The tracer's details now say how the board at the pins was read, so a
  reading taken short of the pins can be told from the screen.

## 0.121.2: The replay's arrows label says where it was read (2026-12-12)

- Changed: on a shot's replay the arrows label now reads, for example,
  "Arrows 21.6 at 15 ft". The board is read 15 ft down the lane on every
  shot, so shots compare, but the arrows themselves stand from 12 to 16 ft
  (the center one furthest), so the marker could look short of the arrow the
  ball rolled over.

## 0.121.1: A lane's pattern is set in the game's lanes only (2026-12-11)

- Changed: Start session no longer offers a second lane's pattern. Set a
  lane's own pattern in the game's lanes, which open on a new game.

## 0.121.0: A lane can be on its own oil pattern (2026-12-11)

- New: each lane of a game can be on a different oil pattern from the
  session's. Set it in the game's lanes, one row per lane; blank is the
  session's pattern. The next game starts with the same lanes on the same
  patterns, and the session's header names them when they differ.
- New: starting a session, "Other lane has a different pattern" puts game 1's
  second lane on its own pattern.
- The lane view draws the oil of the lane the frame is on, and the line a
  shot opens with comes only from shots bowled on that lane's pattern, at
  this house on earlier nights too.
- Stats filtered by a pattern count only the frames bowled on it. A game
  split between two patterns adds its balls to the rates but not its score to
  the averages. History finds a night under any pattern one of its lanes was
  on.
- A pattern a lane was on is archived rather than deleted, like one a session
  was on.

## 0.120.4: The board at the pins is read against the pins, and the replay picks up where it was after you switch apps (2026-12-10)

- Fixed: the shot tracer's board at the pins could be most of a board off
  when the lane it fitted did not line up with the pins in the picture. A
  left-handed pocket hit read 16.5 where an earlier build read 17.3. The
  tracer already checked where the lane put the pins against where they
  stand, and found the head pin 0.7 boards off, but never used that. The
  board at the pins is now corrected by how far off the pins are at the
  ball's spot, so that shot reads 17.1. On two sample clips with a
  hand-measured lane it lands within 0.2 boards of the hand reading (it
  was up to 0.7 off).
- Fixed: after leaving the app and coming back to a shot's replay on an
  iPhone, dragging the slider moved the ring but not the video, and playing
  then ran the two out of step, each from where it had been. The phone lets
  go of the video's decoder in the background, and a seek afterwards moved
  only its clock. The replay now pauses when the app goes to the
  background, and on return loads the video afresh and opens it, paused, on
  the frame it was on, so the slider, the picture and the ring move
  together again.

## 0.120.3: The replay's ring rolls with the ball, and the far end of the lane stays level (2026-12-09)

- Fixed: in a shot's replay the yellow ring kept slipping off the ball and
  back, most on a light ball over a shiny lane, and on some frames it was
  gone. It was drawn where the tracer found the ball on each frame, and on
  about half the frames that find took part of the ball's reflection with
  it. On the lane the ring is now drawn where a ball of its real size rolls
  on the traced line, at the speed it was seen, in that frame's picture,
  and the tracer's finds only nudge it, by their typical offset over half a
  second. It no longer goes missing between finds. The readings are not
  changed by this.
- Fixed: on a clip filmed from behind the lane to the left (IMG_2436, lane
  7), the line across the lane at the pins leaned up to the right, so the
  tracer placed the far end of the lane too high, lost the ball at 48 ft,
  read no pins, and put the laydown, arrows and launch speed short (18.5,
  13.9, 11.8 mph). The tracer had joined the bases of one rack's pins from
  different rows into a slanted row. A row seen on one rack alone that leans
  far off the house's level lines is now tried last. That clip now reads
  20.0 at laydown, 16.6 at the arrows, 1.5 at the pins and 15.1 mph, as it
  already did from the video's own gray levels. No other sample clip
  changed.

## 0.120.2: The replay's ring stays on the ball through a run of frames that took its reflection (2026-12-09)

- Fixed: in a shot's replay the yellow ring could sit below the ball for a
  few frames in a row, on the ball's reflection in the lane, and pull the
  ring on the good frames between them off the ball too. Each ring is now
  checked against how far down the lane the ball's speed puts it over half a
  second either side, with the frames far off that left out, and moved only
  up or down the picture, never sideways.
- The owner's clips IMG_2435, IMG_2436 and IMG_2438 join the tracer's
  regression check (release `shot-clips-v2`).

## 0.120.1: The shot tracer's ring stays a ball's size at the release, and its foul line stays put under the bowler's shoe (2026-12-08)

- Fixed: on the laydown frame the yellow ring could be far bigger than the
  ball and off to one side of it. A ball in the air, under the hand, blurs
  sideways with its speed, and the ring was fitted round the whole blur. As
  the ball is followed back from the lane to the hand, its ring may now
  change size only as fast as a ball coming nearer the camera can, a tenth
  a frame, and its centre may stray from where the ball's motion on the
  frames after it puts it by only a seventh of the ball: further, and the
  ring goes where that motion puts it.
- Fixed: while the bowler's slide foot stood over the end of the foul line,
  the tracer could take the foul line feet from where it is, and the laydown
  and arrows boards read on those frames were off by one to two boards. A
  lane found there that puts the far end of the lane more than 3 ft from
  where the clearest frame puts it is now left out.

## 0.120.0: The shot tracer reads backup balls, finds a foul line low in the picture, and keeps its ring on the ball (2026-12-08)

- New: a backup ball (one that turns the other way from the bowler's usual
  hook) now gets a breakpoint. The tracer only ever looked for the turn at
  the board furthest toward the bowler's own gutter, so a backup ball's turn,
  furthest the other way, was never found. It now looks in whichever
  direction the ball's path bends.
- Fixed: the laydown could be read a couple of boards off when the ball was
  still followed in the hand as it crossed the foul line. Once the ball
  leaves the hand nothing pushes it sideways, so its first feet on the lane,
  run straight back, show where it crossed. Where the ball followed back
  sits more than a board and a half off that line, the line is used.
- Fixed: on a video filmed from further back, where the foul line sits low
  in the picture, the tracer could cut it off and take a bright reflection
  up the lane for it. Touchdown then read 0 ft and the arrows were drawn
  short of the real ones. When the foul line found sits near the bottom of
  the part of the picture read, the tracer now reads lower too and uses the
  real foul line when it is there.
- Fixed: the replay's yellow ring could jump off the ball for a frame, where
  the tracer's circle on that frame took in part of the ball's reflection or
  the lane's shine. The ring is now held to the ball's smooth run down the
  lane, so a frame that strays is drawn where the ball actually is.
- Fixed: after leaving the app with the replay paused and coming back, the
  ring could sit far from the ball. The replay now redraws the frame it is
  on when the app comes back.

## 0.119.5: The foul line follows the lane when you film from beside it (2026-12-04)

- Fixed: in the shot tracer, on a video filmed from close behind and to one
  side of the lane, the foul line could be drawn nearly level while the real
  one slanted, its far corner 15 to 25 pixels off, on the frames around the
  release. Where the video never showed both gutters' ends clearly, the
  tracer drew the line at the angle of the pin row, which from the side is
  not the foul line's angle. It now measures the foul line's own angle on
  each frame, so the line sits on the real one and the laydown is read from
  it. Videos where both gutters' ends show read as before.
- Known: once the camera walks forward and the foul line drops below the
  part of the picture the tracer reads, the replay still places it from
  earlier frames and it can sit a little up the lane from the real one.

## 0.119.4: The shot tracer follows a late-hooking ball all the way to the pins (2026-12-04)

- Fixed: when a dark ball rolled in front of the dark pit behind the pins,
  the shot tracer could lose it several feet short of them. The ball was
  still followed to the pins, but only to read the board there, and that
  board was then thrown out whenever the ball hooked hard in its last feet,
  because it did not match the line the ball was on before it turned. So
  the red path stopped partway down the lane, and the breakpoint and the
  board at the pins could go missing on a shot that plainly showed them.
  The ball followed to the pins now counts as seen: the path is drawn and
  read through it to the pins, the breakpoint is read with the ball seen
  past it, and the board at the pins is checked against where the ball
  actually went.

## 0.119.3: The replay's ring no longer trails the ball while it plays (2026-12-02)

- Fixed: on an iPhone, while the replay played, each new video frame showed
  before the ring moved, so the ring sat behind the ball and then jumped onto
  it, over and over. The replay now copies each frame into one picture and
  draws its ring and lines into that same picture, so they always change
  together. Paused and scrubbed frames look the same as before.

## 0.119.2: The replay draws over the frame you actually see (2026-12-01)

- Fixed: on an iPhone, the shot tracer's replay could draw the ring and the
  lane lines for a neighboring frame, so the ring sat slightly off the ball
  and the foul line slipped while the camera moved. The replay now matches
  the picture on screen to the frames the tracer read and draws the overlay
  for the frame that is actually shown, playing or paused.

## 0.119.1: The replay's lines hold still and its ring stays on the ball (2026-12-01)

- Fixed: in the shot tracer's replay, the overlay was drawn a screen refresh
  after the video frame it belonged to, so the yellow ring trailed the ball
  and the lane lines trailed a moving camera. It is now drawn with the frame.
- Fixed: on a video where the camera moves, the lane lines jumped between
  frames: they held and then snapped on frames the tracer did not read, and
  followed small frame-to-frame errors in where the lane was found. They now
  move smoothly between frames and are steadied without lagging the camera.

## 0.119.0: The shot tracer plays your shot back, and reads the pins where the ball is (2026-11-30)

- Added: in Labs, the shot tracer's result now plays the shot back over your
  video, from the release to the pins. The ball's path grows as it rolls, and
  each reading (laydown, arrows, breakpoint, pins, and the speeds) appears
  where and when the ball reaches it. It plays at half speed by default, with
  play, pause, a scrubber and 1x, 0.5x and 0.25x speeds. With reduced motion
  on, it waits with every mark shown until you press play.
- Fixed: the pins reading now comes from where the ball actually is on the
  last frame before a pin moves, not from the line it was on before it got
  there. When the ball rolls onto the pin deck and its face lights up, the
  tracer now keeps it by its round edge. On one test video the pins read 14.4
  and now read 16.3, where the ball is.

## 0.118.10: The tracer keeps the ball in the middle of the lane and follows it into the pins (2026-11-29)

- Fixed: on some videos the shot tracer lost the ball between about 8 and 30
  ft, where the ball, its reflection and the bowler's legs run together, and
  followed the bowler's foot or something standing beside the lane instead.
  The laydown and arrows then read far off, and the breakpoint and pins were
  missing. A run of sightings that does not roll down the lane is now
  dropped, so the ball is kept. On one test video, a tiny brightness change
  used to move the laydown from 18.7 to 35.5; it now stays at 18.4 to 18.7.
- Fixed: when the ball was lost a few frames before the pins, there was no
  pins reading. The tracer now looks for the ball again by how it looked
  last, and only takes a match that is round and keeps the ball's line, so
  it does not follow the bowler's arm.

## 0.118.9: The lane stays on the lane while your hand moves the camera (2026-11-28)

- Fixed: on a handheld video, the shot tracer could lose the lane while the
  camera moved and slide it 4 to 6 boards off, so the same shot read a
  different laydown depending on which frame it learned the lane from (and on
  tiny brightness differences between phones). It now keeps finding the lane
  on every frame near where it was. On one test video the laydown read
  anywhere from 10.7 to 18.5 depending on that frame; it now reads 18.3 to
  18.7.
- Fixed: the ball's speed is no longer fitted to sightings bunched in front
  of the pins only, and a ball seen only near the foul line is looked for
  again further down the lane.

## 0.118.8: A video the phone could not decode from the middle is decoded from the start (2026-11-28)

- Fixed: on some iPhone clips the decoder refused to start reading at a point
  in the middle of the video, so the read fell back to playing it, which was
  very slow. It now decodes from the start of the file instead, and reading
  such a video is much quicker.

## 0.118.7: The lane's edge stays out of the gutter when your leg covers it (2026-11-27)

- Fixed: when your leg covered the lane's left edge near the foul line, the
  lane finder could take a groove in the gutter for the edge, and the lane
  came out too wide (your new clip: up to 1.6 boards into the gutter). The
  edge is now looked for again where its points gather, and taken there when
  that follows the edge on clearly more of the lane. On that clip arrows move
  from 15.2 to 14.9.
- For the developer: the shot tracer's test scripts can now read an HDR
  video the way an iPhone hands it over (`--gray phone`).

## 0.118.6: The shot tracer follows the ball to the pins in a dark house (2026-11-27)

- Fixed: on a clip where the ball was last seen around 52 ft and its face
  changed as it rolled past your leg, the follow to the pins gave up 11
  frames early and there was no pins reading, although the ball shows in
  front of the rack. When the follow falls short, the tracer now carries the
  ball on from frame to frame using the ball-shaped spots it found but had
  left out, then follows its face again from there. A clip whose follow
  already reached the pins reads as before.
- The Details block now says why the lane may be off (which check doubted it
  and the numbers behind it), so a warning seen on a phone can be traced.

## 0.118.5: No false "the lane may be off" warning when you cover the lane (2026-11-27)

- Fixed: the shot tracer asked you to check a lane that was right (IMG_2986)
  because of frames where you stood over the lane. On those frames the lane
  finder picked up the next lane over, and those finds counted as the lane
  disagreeing with itself. They no longer count once at least 2 pins sit where
  the traced lane puts them.
- Fixed: the pins were checked on a single frame, which could be one where
  your arm or shoulder was beside a pin. They are now checked on every frame
  before the ball reaches 50 ft, and each pin's error is its median.
- A lane that is really off still gets the warning. No reading changes.

## 0.118.4: The ball's position stays true while the camera zooms (2026-11-26)

- Fixed: while the camera zoomed in, the tracer placed the ball a few feet
  short of where it was, because it mixed the zoomed and unzoomed picture
  sizes when finding the ball's center. It now places the ball at the
  picture's own zoom once that is more than 10% off.
- Fixed: a ball half hidden against a pin of its own shade, with only the
  half over the dark pit showing, got its circle pulled half a ball toward
  the pit. The circle is now searched for far enough round to land on the
  ball.
- IMG_2938 (a lefty's 10-pin spare) now reads pins 37.5, where the ball meets
  the 10 pin, instead of 39.3. Its entry speed is no longer estimated: the
  ball is seen only at the pins and before 50 ft, too little to time it.

## 0.118.3: The shot tracer finds the ball at the pins when the camera zooms (2026-11-26)

- Fixed: a video where the camera zooms in as the ball goes down the lane
  lost the ball before the pins and gave no pins reading. The tracer judged
  the ball's size at the zoom of the first frame, so a zoomed-in ball looked
  too small and was dropped. It now allows for the zoom. IMG_2938 (a lefty's
  10-pin spare) now reads pins 39.3; by eye the ball meets the 10 pin nearer
  board 37 to 38, so the circle at the pit's edge is next to tighten.
- Fixed: a straight spare shot across the lane no longer loses its pins
  reading as "too much hook".
- Fixed: a video the tracer cannot read no longer takes minutes. The search
  for the lane and the ball reads at most 4 extra parts of the video in all
  (it was 8 for each); none of the sample videos needs more than 3.

## 0.118.2: The shot tracer reads the same on a slow phone (2026-11-24)

- Fixed: when the ball is not in the first part of a video, the tracer looks
  in up to 8 more parts. That search also stopped after 30 seconds, so a slow
  or busy device could give up before the part with the ball and read a
  different shot. The first run of the new CI check on all 16 sample videos
  caught it: on the CI machine IMG_2986 read a laydown of 11.0 and pins of
  30.6 instead of 17.7 and 14.7. The search is now bounded by the 8 parts
  alone; a part that hangs is still stopped by the decoders' stall limits.

## 0.118.1: A regression check for the shot tracer (2026-11-24)

- No change to the app. CI now reads the shot tracer's sample videos when a
  change touches the tracer, and fails it when a reading moves outside its
  margin (`scripts/shot-tracker/regress.ts`). It runs beside the other jobs
  and only for tracer changes, so it adds no time to the rest.

## 0.118.0: The shot tracer reads a far camera and finds the ball after the bowler hides it (2026-11-24)

- In Settings, Labs: filmed from far behind the approach, the shot tracer
  could take the approach for the lane, and then read the hand and every
  board wrong. It now finds where the lane starts from the frames that show
  it clearly, and a ball released well beside the body decides the hand.
- When the bowler stands in front of the lane and the pins, the ball is now
  looked for again after any long gap, so arrows, breakpoint and the board
  at the pins can be read on such clips.
- The picture behind an estimated reading now shows the ball where it was
  seen nearest that spot down the lane, or the lane at that spot, instead of
  the ball close to the camera with the cross off to one side.

## 0.117.2: The shot tracer's foul line stays on the line at the release (2026-11-23)

- In Settings, Labs: when the bowler's trailing leg lay over a gutter at the
  release, the shot tracer could draw the foul line a few inches onto the
  approach. It now takes the line only from gutter ends the lane's edge
  confirms, so it stays on the foul line.

## 0.117.1: App Store screenshots without a price (2026-11-23)

- No change to the app. App Review turned down 1.2 (5) under Guideline 2.3.7
  because screenshot captions said "free". The captions in every language no
  longer say free, one purchase or no subscription, and the captioned sets in
  `marketing/app-store/2026-11-10/` are redrawn from the same plain screens.
  Shot 9 (Home) is left out of the upload, since its Pro banner says "Pay once".
- Three shot tracer tests that run the tracer over synthetic video get the
  60 second budget their neighbours already have. Each takes 1 to 2 s alone,
  but under CI's full parallel run they passed the 5 s default and turned
  `main` red on 0.117.0.

## 0.117.0: The shot tracer finds the ball again behind the bowler (2026-11-22)

- In Settings, Labs: when the bowler's arm or body hides the ball down the
  lane, the shot tracer now looks for it again beside the arm and in front of
  the pins, so the breakpoint and the board at the pins can still be read.
- A breakpoint is shown only between 24 and 56 ft, with the ball seen on both
  sides of it, and an estimated board at the pins only when it follows from
  where the ball was last seen. A reading that fails these is left out instead
  of shown wrong, and the drawn path stops where the ball was last seen.

## 0.116.1: The shot tracer no longer freezes or loses a zooming clip (2026-11-21)

- In Settings, Labs: a video that stalled while loading held the shot tracer
  on "Loading video" for ever. Every loading step now has a time limit: it
  moves on, falls back to playing the video, or says which step stalled.
- A clip whose camera zooms in after the shot could fail with "The lane
  couldn't be found" when the first look landed on the zoomed end. The tracer
  now looks for the lane elsewhere in the clip before giving up.
- The lane is less often taken from the next lane's gutter and the ball return
  when the bowler hides the lane's far edge.

## 0.116.0: The shot tracer follows a moving camera (2026-11-21)

- In Settings, Labs: the shot tracer now copes with a phone that zooms, pans
  or shakes while the ball rolls, as long as the lane stays in view. A clip
  whose camera turns away after the shot is traced up to where the lane left
  the picture, instead of failing with "too shaky".
- The lane is no longer drawn one gutter too wide when the camera zooms, so
  the boards on such clips read from the lane's real edges.
- The foul line follows the camera's tilt and no longer takes its end off the
  bowler's trailing shoe when the shoe covers a corner of the line.
- Readings on some earlier clips move as a result, most by a few tenths of a
  board.

## 0.115.1: The shot tracer's ball circle fits the ball near the pins (2026-11-20)

- In Settings, Labs: far down the lane, the shot tracer's yellow ring was drawn
  a little too big, and at the pins it could sit low on the ball. It now keeps
  the ball's true size all the way to the pins and holds to the bottom of the
  ball, which stays clear on the dry back end when the top fades into the dark
  pit. Readings at the pins move by up to half a board.
- A ball right at the pins that was dropped as "not seen" for a frame is now
  kept, so the strip of frames at the pins has fewer gaps.

## 0.115.0: Tap a reading to see the frame it came from (2026-11-20)

- In Settings, Labs: on the shot tracer's result, each reading that has a
  frame behind it (Laydown, Touchdown, Arrows, Breakpoint, At the pins, and the
  two speeds) is a row you can tap. A sheet rises with that frame of the video,
  cut round the ball: the tracer's yellow ring on the ball, a cross where the
  board is read, and a dashed line along that board. Under it, which video
  frame it is and the time into the video. Swipe it down, tap outside it, press
  back or Escape to put it away.
- A speed shows two frames, the first and the last of the stretch it was
  measured over, each with how far down the lane the ball was there.
- A reading the tracer worked out rather than saw (the ball wasn't seen at that
  spot) says "Estimated" in the sheet, and shows the nearest frame where the
  ball was seen, with the cross where the fitted path crosses the board.
- The tracer keeps only those few small crops, a few hundred pixels across, for
  the result, never the video's frames, so it costs a phone well under a
  megabyte.
- Which frame each reading uses is the choice the review pictures already made,
  now in `lib/shotTrack/readingFrame.ts`, so the harness and the app cannot
  disagree.

## 0.114.1: The ball's circle stays on the ball among the pins, and the hand is always the video's (2026-11-20)

- In Settings, Labs: where the ball is blurred among the pins, or a leg or a
  hand covers part of it, the tracer now places its circle by the part of the
  ball's rim that shows, at the ball's own size measured earlier in the same
  shot. The circle used to slide toward a pin's edge and come out too big
  there. On the sample shot the owner marked, the board at the pins moves from
  17.4 to 17.8, a little higher, as the owner read it.
- The first pin to move is found on the right frame with the circle on the
  ball: the area left out round the ball is now just the ball and its blur.
- The result says which hand threw the ball, "Left-handed (from the video)",
  with no switch under it: the bowler is never asked. The hand is read from
  the video even when the clues are faint, and from the side of the lane the
  ball crosses the arrows on as well. Only when the video shows no clue at all
  does it use the hand from Settings, and it says so in one line.
- The drawn path is always a shape a ball can make: straight, then one smooth
  bend. A noisy video used to get a line that weaved from side to side.

## 0.114.0: The shot tracer reads the bowler's hand from the video (2026-11-19)

- In Settings, Labs: the shot tracer works out which hand threw the ball from
  the video itself, so a shot filmed of a left-hander reads its boards from the
  left gutter even when the phone's owner is right-handed. It looks at where
  the ball is beside the bowler's body as it is let go, which way the ball
  drifts on its way to the arrows, which way it hooks, and which side of the
  head pin it heads for. When those agree it says so ("Left-handed, from the
  video."); when they are unclear it keeps the hand from Settings and says that.
- One tap on Left-handed or Right-handed under the picture switches the hand
  and reads the boards and the breakpoint again from the same trace, without
  reading the video again. The details at the bottom list the hand and what
  each clue measured.
- A video filmed from far back, with the lane's far end just under the masking
  units, now has its lane found. The tracer used to take the busy artwork above
  the pins for the far end of the lane and gave up with "The ball couldn't be
  followed down the lane."
- Near the pins, where a pin's dark neck stands beside the ball, a weakly seen
  ball's outline is placed again from where the ball was heading, rather than
  slid toward the pin.

## 0.113.2: The shot tracer reads the pins on the frame before contact (2026-11-17)

- In Settings, Labs: the board at the pins is read on the last frame before the
  first pin moves, found by watching the pins themselves. It used to be read a
  frame or two late, and on a different frame depending on where the video was
  cut.
- A ball that passes the bowler's leg is still followed, so the arrows are read
  where the ball is seen, not guessed from earlier.
- Where the bowler's leg or arm covers part of the ball, its outline is placed
  by the ball's own look rather than stretched to the lane's size, so the board
  read under it is no longer pulled to one side.
- The tracer's first look over the video now takes each frame's brightness
  straight from the video, the same way on every phone and browser, instead of
  asking the browser to draw the frame first. On an iPhone the drawn frames came
  out differently, and the shot was not found in a video a computer traces.
- The tracer now finds the ball itself in the video's own frames, once it knows
  where the lane is: something the size of a ball for where it sits, rolling up
  the lane from the foul line. The first look's guess only says where to look
  first; when the ball is not there, the tracer looks through the rest of the
  video until it finds it. The bowler's walk to the line, or the ball swinging
  in the hand, no longer passes for the shot.
- The details under the tracer's result say how the phone handed over the first
  frame (its size, format and colors), how the first look was made, and how far
  a drawn frame would have been from it, and small pictures show what the
  tracer saw.

## 0.113.1: The shot tracer looks for the shot again (2026-11-17)

- In Settings, Labs: since 0.112.0 the shot tracer said "The shot couldn't
  be found in this video." for every video on a phone. The part that looks
  for the shot was left out when the app was built, so it never ran. It is
  built and runs again, and the build now stops if a part like it is ever
  left out again.
- When a part of the tracer cannot start on a phone, or stops partway, the
  tracer does that work itself instead: a little slower, with the same
  readings. The details under the result say which part, and why.

## 0.113.0: The shot tracer reads only the shot, and reads it the same every time (2026-11-16)

- In Settings, Labs: the shot tracer no longer keeps a fixed four seconds. It
  keeps the video from just before the ball crosses the foul line to when it
  should reach the pins. A slow shot is kept whole at a lower frame rate.
- Reading the same video twice gives the same frames, so the same readings.
  When the browser skips frames while the video plays, they are read again.
- The result lists two speeds: the launch speed over the first feet of the
  lane, and the entry speed at the pins, in place of one speed.
- The laydown is the board the ball is over at the moment it crosses the foul
  line, timed back from where it lands. It no longer depends on where the
  bowler finishes.
- The board at the pins is read on the last frame before the ball touches a
  pin. It used to be read several frames late, on a circle that had grown and
  slid onto a pin or the ball's reflection.
- The foul line is found where the lane's edge line stops when a gutter end is
  hidden, by a ball return for example.
- A search for the shot or the lane that never answers now ends with a
  sentence asking for another video, where it could wait forever.
- The video is decoded straight from the file (WebCodecs) where the browser
  can, in place of playing it, and the play-through way is kept as the
  fallback. On iPhone the fallback no longer waits for a load event Safari
  only sends once the video plays, which ended every raw video on "couldn't be
  read".
- The lane search and the trace run on several of the device's cores and skip
  work that cannot change the answer: a run that took about 70 seconds on a
  desktop takes about 17, with the same readings.
- Every end screen of the shot tracer, the result included, ends in a small
  "Details" block: how the video was read, what the first look saw, why each
  candidate run was turned down, and how long each step took.
- A landscape or cropped video no longer has every ball judged too fast, so its
  shot is found.
- The app gives the readings its review harness gives on the same frames: the
  gray is full range from every reader, the maths gives the same bits in every
  browser, and the lane, the empty lane and the ball no longer move with where
  the kept frames start. A frame where the bowler hides the floor keeps the
  floor last measured, which had put one laydown four boards out.

## 0.112.0: The shot tracer is all automatic (2026-11-15)

- In Settings, Labs: the shot tracer no longer asks for lines to be dragged or
  for the video to be trimmed. It looks through the whole video for the ball's
  run up the lane, reads that part, finds the lane and traces the shot. When it
  cannot, it says which step failed and asks for another video.
- A video filmed upright on a phone is cropped to the lane before it is read,
  so the lane is found on an untrimmed original and not only on a cropped clip.
- The foul line is placed where the gutters end. It used to sit one to two feet
  up the lane on some videos, on the edge of a band of lighter boards.
- A shot whose ball is hidden by the bowler past the first few feet now gives
  its laydown and touchdown, with the arrows estimated, where it used to give
  nothing.

## 0.111.0: The shot tracer shows the touchdown beside the laydown (2026-11-15)

- In Settings, Labs: the shot tracer's result now lists the touchdown, the
  board and distance where the ball first touches the lane, under the laydown,
  which is the board the ball crosses the foul line on. On the picture a ring
  on the foul line marks the laydown and the path is drawn from it.

## 0.110.0: The shot tracer reads faster and follows the lane frame by frame (2026-11-15)

- In Settings, Labs (hidden behind seven taps on the version line): the shot
  tracer reads a video by playing it, not by seeking a frame at a time, which
  took minutes on a phone. A video longer than five seconds first asks where
  the shot starts, so it no longer has to be trimmed beforehand.
- The lane is found on many frames of the video and each frame uses its own,
  so a hand-held camera's movement no longer shifts the readings. On the
  sample clips the laydown and arrows are within half a board of the
  hand-marked ones on four of six.
- The result draws the lane it used on the picture, and says so when the lane
  may be off. A foul line that is hidden is placed from the rest of the video.

## 0.109.0: The shot tracer finds the lane on its own (2026-11-14)

- In Settings, Labs (hidden behind seven taps on the version line): the shot
  tracer no longer asks for the lane's lines first. It looks for the lane's
  two edges, the foul line and the back row of pins in the video itself and
  traces at once. When it cannot find them it asks for the lines as before,
  and "Move the lines and trace again" on the result shows the lines it found,
  to correct them.
- On the six sample clips it finds the bowler's own lane every time. Its
  readings are within half a board of the hand-marked ones on one clip, within
  about a board on three, and two boards off on one filmed with a hard pan;
  `docs/SHOT-TRACKER-HANDOFF.md` has the table and what comes next.

## 0.108.1: The shot tracer's handoff (2026-11-14)

- No change to the app. `docs/SHOT-TRACKER-HANDOFF.md` sets out the next work
  on the shot tracer: snapping the lane lines a bowler drags onto the lane's
  own edges, then finding the lane with no lines at all, and how to measure
  both against the six sample clips.

## 0.108.0: The shot tracer in Settings, Labs (2026-11-14)

- For the owner to try on real shots: Settings has a Labs group, hidden until
  the version line at its foot is tapped seven times, with one row, Shot
  tracer. Record a shot or choose a video, drag the lane's two edges, the foul
  line and the back row of pins onto one frame, and it traces the ball and
  reads the laydown, the arrows, the breakpoint, the board at the pins and the
  speed, with the path drawn on the lane. Nothing is saved, and no bowler sees
  it unless they find the taps.
- The video is read in the browser at up to 60 frames a second (up to four
  seconds at 60, eight at 30), in the video's own grey, and traced in a worker
  so the screen keeps moving.

## 0.107.2: The shot tracer reads the pins and shows the laydown where the owner reads them (2026-11-13)

- No change to the app. The tracer follows the ball in front of the rack (the
  gaps between the pins cut its outline into strips) and reads the board at
  the pins where the ball meets them, from its last sightings before them,
  so a late turn is no longer run under. The review page shows the laydown
  on the frame where the ball is over the foul line, with the boards marked
  on the foul line, and the release frame by frame. shot-01's lane edges
  are marked on the lane's own edge lines, not the bumper.
- The laydown is the board under the ball where it sits right above the foul
  line, in the hand or in the air, followed back from where it lands.
- The board at the pins is read from the ball followed to the frame before
  the rack moves, or, when the bowler's arm hides the rack, to the last frame
  before the arm covers the ball (shown as estimated).

## 0.107.1: The shot tracer's geometry and its first trace of the sample clips (2026-11-12)

- No change to the app. The first two steps of `docs/SHOT-TRACKER-PLAN.md`:
  the lane geometry and a synthetic lane renderer under `src/lib/shotTrack/`,
  then the tracer itself and a harness that runs it on the six sample clips
  (`scripts/shot-tracker/`). Nothing in the app imports it yet.
- The tracer follows a dark ball in front of the dark pit (its highlight and
  its lower half are joined into one ball), and reads the laydown and the
  arrows off the sightings around them instead of off the whole fitted path.

## 0.107.0: Headpin Pro in the Android app (2026-11-11)

- The Android app sells Headpin Pro through Google Play: buy it, restore it on
  a new phone, and keep it offline, as in the iPhone app. Until now everything
  in Pro was open there. Its Pro page and Settings name Google Play and your
  Google account, and leave out the iPhone's Live Activity.
- After a good game the Android app may ask for a rating through Google Play,
  at the same moment the iPhone app asks Apple.
- The privacy policy and terms name Google Play for the Android app's
  purchase, alongside the App Store.
- No other change on the web or in the iPhone app. The Android app is not in
  Google Play yet; its release signing and Play listing draft are ready
  (`docs/DEPLOYMENT.md`, `docs/PLAY-LISTING.md`).

## 0.106.2: A plan for reading a shot's line off a video (2026-11-11)

- No change to the app. `docs/SHOT-TRACKER-PLAN.md` is the plan for a shot
  tracer: one clip of a shot, filmed from behind, becomes the shot's Actual
  line, its speed and a replay, with the video not kept. It is on the roadmap
  and nothing of it is built.

## 0.106.1: The scorer stays quick after years of bowling, and backups are half the size (2026-11-11)

- Entering a ball no longer reloads your whole history in the background.
  The scorer now reads only your earlier nights at the same alley on the same
  pattern, once, to suggest your line for a leave, so it stays responsive
  however many seasons you have. The suggestions are the same as before.
- Backup files are written without indentation, which makes them less than
  half the size. Every backup saved before still restores.
- The "Save a copy first" popup no longer says whether the copy was saved,
  which the web app could not tell. Its button always reads Save a copy.

## 0.106.0: Restoring asks for a copy, and Settings says if your backup is current (2026-11-10)

- Restoring a backup over what is on the device opens "Save a copy first",
  which saves a copy straight away and stays up until you choose Continue.
  Close the share sheet or skip the copy and you can still go on; nothing is
  replaced until you confirm.
- The confirm no longer asks you to type REPLACE. It is one red Replace
  everything button, and says so when no copy was saved.
- Settings says whether your last backup is still current: "No changes since
  last backup (3 days ago)" with a tick when nothing has changed, or "Last
  backup 3 days ago (2 new sessions)" when you have bowled since. After
  updating, the tick appears from your next backup.
- Restoring a backup now shows it as your last backup. It used to show the
  backup before it.

## 0.105.1: The store pictures show the line boxes as they are now (2026-11-10)

- The App Store screenshots in every language and the Headpin Pro review
  screenshot are taken again from 0.104.5, so the scorer's line boxes carry
  their small accent names, as the build that goes to review will. They
  replace the set taken from 0.104.0, which was never uploaded. 0.105.0
  changes no screen in the set, so they match it too.
- The help pictures of the line panel are taken again for the same reason.
- No other change to the app. The App Store description's Headpin Pro
  paragraph, in every language, and the review notes now name the game on
  the Lock Screen and in the Dynamic Island, for 1.1, and the review notes
  are back under Apple's 4,000 characters.

## 0.105.0: A quieter scorer (2026-11-10)

- The scorer no longer offers "Save this as your line" after a spare attempt.
  Save a leave's line under Spare lines on Home; the line you threw at a leave
  is still filled in the next time it comes up in the session.
- The "Game 2 here: you usually move ..." line no longer appears as a new game
  starts. The Start session sheet and the Alley report still show how your
  line moves at an alley.
- The Headpin Pro purchase has no promotional image in the App Store any more.
  App Review turned down the Pro mark as one, because the Pro page shows it.

## 0.104.5: The line boxes' names are small again, and in the accent (2026-11-09)

- Stance, Slide and Target over the line boxes are drawn at their small
  label size again. Since 0.96.0 they had been drawn at the body size: the
  part that keeps a long name whole set its size on the same text as the
  label's own, and overrode it. Home's profile card, which uses the same
  part, keeps its sizes too.
- The three names are in the accent colour, so the boxes read by what they
  hold at a glance.

## 0.104.4: The landing page shows today's app, and the store pictures are ready for the next build (2026-11-09)

- The pictures on headpin.app are taken again from the app as it is now: the
  new Home, the phone's own controls, History's calendar and the bigger bag.
  They had been taken at 0.70.0.
- No change to the app. The App Store screenshots in every language and the
  Headpin Pro review screenshot are taken from 0.104.0, for the build after
  1.0, and `docs/APP-STORE-LISTING.md` says which set goes with which build,
  so nothing in the store shows what the version in review does not have.
- The feature reel is rendered again from 0.104.0
  (`marketing/ads/2026-11-09/`), to run once the store holds that build.
- The screenshot and reel scripts follow the app again: the Add ball to
  arsenal form, Home's tool cards, and the First ball card on the Pro
  screenshot clear of Stats' bar.

## 0.104.3: Back never skips a screen (2026-11-09)

### Fixed

- Back while the lane view is still loading closes the loading screen, rather than the sheet or screen under it (ADR-272).
- Back from a screen opened over a guide returns to the guide (ADR-272).
- On iPhone, the edge swipe follows your finger on Compare and on the catalog opened from Add a ball, as it does on every other screen (ADR-272).

## 0.104.2: The Apple Watch's Live Activity is no longer cut off (2026-11-09)

### Fixed

- The game in progress on an Apple Watch's Smart Stack was cut off at the top and bottom. It now fits: your total, with the game, the frame and the max beside it, over the last three frames (ADR-271).

## 0.104.1: Colorway fixes (2026-11-09)

### Fixed

- The colorway picker in Add ball to arsenal no longer scrolls the whole form sideways; only the row of colorways scrolls.
- A colorway with no photo of its own now shows the placeholder ball instead of the first colorway's photo, so Pyramid Path's six colorways no longer all look pink. This applies in the picker, on a ball's page, under In your arsenal, and to balls already in your arsenal.
- Swiping between colorways on a ball's page now slides the photos like a carousel, following your finger and snapping to each one; tapping a dot slides to it.

## 0.104.0: Pick several balls to compare at once, colorways, and back from Add a ball returns to Compare (2026-11-09)

### Changed

- Add a ball in Compare now opens the catalog over the comparison, with multi-select on, and back returns to Compare instead of leaving the catalog for Home (ADR-270).
- Multi-select in the catalog: the graph button at the top right turns it on and off. Each row then has a circle at its right end; tap it to put the ball in Compare (it shows the graph icon) or take it out. Tapping the rest of the row still opens the ball.
- Add to arsenal on a ball's page is now a bag icon, and the form it opens is titled Add ball to arsenal.
- Adding or editing a ball linked to the catalog lets you pick its colorway, when it comes in more than one, so your arsenal shows the ball you actually have.
- Tap one of your copies under In your arsenal on a ball's page to open it in your arsenal.

## 0.103.0: Compare up to 8 balls, your copies on a ball's page, and View all keeps your place (2026-11-09)

### Changed

- A catalog ball you own now shows your copies near the top of its page, each with its weight and its RG and diff at that weight; swipe between them when you own more than one (ADR-263).
- You can always add a catalog ball to your arsenal, even one you already own. Adding one opens the same form as adding a ball in your arsenal, already linked to the catalog ball, with its weight and layout (ADR-265).
- On the ball graph, tap a ball's photo in the list under it to show or hide it on the graph; tap its name for its details. Hiding a ball you are comparing takes it out of Compare.
- Your bag's button now sits above that list: with every ball shown it hides them all, otherwise it shows them all.
- The graph's axes now just say RG and Diff; tap either to see what it means.
- In Compare's specs table, each ball's weight now sits on its own Weight row, so the weights line up however long the names above them are.
- Compare now holds up to 8 balls. The specs table scrolls sideways with the row names held at the left, and tapping a ball's photo or name in it opens the ball (ADR-266).
- The compare tray now stays at the bottom of the catalog, a ball's page and View all lists while any ball is in it. Each ball sits on its own with its weight on a small badge, empty slots show as faint rings, and the count and Clear button are gone.
- Each ball in the compare tray has a small X that removes it at once; tap the ball itself to open its page. Removing a ball from the comparison's table or the graph's list asks first (ADR-269).
- Balls now go into Compare from their own page only: the catalog's Compare balls mode is gone. On a ball's page, the graph button with a plus at the top right adds it at your default weight; tap it again to pick another weight. Add to arsenal is the button beside it, and the big buttons under the specs are gone (ADR-268).
- Balls in Compare are tinted in the catalog's list.
- The graph labels diff to three places (0.050) with lines at every 0.010, adds dotted lines halfway between the RG marks, and puts the Diff and RG names together in its bottom-left corner.
- The catalog's list no longer shows a scroll bar.
- View all on a ball's Same core or Same cover row now opens the list over that ball, so back returns to the ball instead of leaving the catalog (ADR-264).

## 0.102.0: The ball graph, every ball at its own weight, and a default ball weight (2026-11-09)

### Changed

- The ball map is now the ball graph, everywhere it appears (ADR-262).
- The Ball graph button now sits at the top right of the catalog and of your arsenal; the row under your bag is gone.
- Each ball in Compare now has its own weight, set from a menu in its column, in place of one weight for every ball. A ball you own stays at the weight you own it in.
- On the graph, your own balls always sit at the weights you own them in, and the list under the graph shows each ball's weight.
- While picking balls in the catalog, a tap adds the ball; tap it again to add it at another weight.
- The catalog shows its specs at your default ball weight, and says which weight under its title.

### Added

- A Default ball weight on the Bowling profile page. The catalog's specs, balls added to Compare and balls added to your arsenal start at it.
- Compare can hold the same ball twice, at two weights.
- An Add a ball button in Compare, while a slot is free, takes you to the catalog to pick another.
- Adding a ball to your arsenal from the catalog now asks its weight.

## 0.101.0: A month picker that stays in your history, a calendar that slides open, and the ball map from your arsenal (2026-11-08)

### Changed

- History's month picker now shows a year's months right in the calendar, and only the months you have bowled in between your first and last sessions can be picked. Months with a session carry a dot, and the arrows step a year while it is open (ADR-261).
- The calendar's first and last weeks now show the days of the months either side, dimmed, and a night bowled there is shaded and can be tapped.
- Turning the calendar on or off now slides it open or closed, pushing the sessions down and drawing them back up.
- The catalog's compare button is now a menu with Compare balls and Request a ball.
- Compare no longer highlights cells in the specs table or says which ball "rolls much like" one in your bag.
- The ball map now shows only the balls you are comparing and your own, each with its photo and number, edged differently for Selected and Owned, with no cover-type colours or legend. Your bag's switch sits above the chart, and the weight is now a menu.

### Added

- A Ball map row under your bag in the Arsenal opens the map straight away.
- Tapping a ball on the map, or in the list under it, shows a small card with its numbers; tapping the card opens the ball's page.

## 0.100.0: History's calendar stays put, and the status bar scrolls to the top (2026-11-08)

### Changed

- On History, the calendar switch now sits at the top right, beside the filter, instead of leading the title on the left.
- With the calendar on, it stays pinned at the top and only the sessions below it scroll. Tapping a day brings that day's first session to just under the calendar (ADR-260).
- The calendar's arrows and month picker stop at the months of your first and last sessions.
- On the Live Activity page, the switch now reads "Enable Live Activity", and the note at the bottom is gone.
- On the Headpin Pro page, each feature's name and description now sit above its picture. "Estimated average" is now "Game plan", showing the whole Game plan screen and one ball opened on its details. "Your game on the Lock Screen" is now "Live Activity", showing the Lock Screen, the Dynamic Island and the Apple Watch. The Deeper stats column headings no longer run together.

### Added

- In the iPhone app, tapping the status bar scrolls the screen you are on back to its top.

### Fixed

- A Settings section (Appearance, Bowling profile, Legal and the rest) opened after scrolling Settings showed the "Settings" bar over its own, hiding its back button. Each section now shows its own bar and back button, with its title moving into the bar as you scroll.

## 0.99.0: Compare balls side by side and on a map (2026-11-08)

- Compare up to four catalog balls. Tap the compare button in the catalog's
  bar and tap balls to pick them, or use Add to compare on a ball's page; the
  picked balls ride at the foot of the list until you compare them (ADR-258).
- Specs lays them side by side at the weight you pick, from 12 to 16 lb, and
  marks the lowest RG and the highest diff and MB diff.
- Map places them on RG and diff over the whole catalog, with your own bag,
  coloured by cover type, and says when a ball rolls much like one you own.
- A filter that is on now looks on: a chosen core, cover, oil pattern, alley,
  event, lane or game shows in a green-edged field, so a filter sheet says at
  a glance what is narrowing the list (ADR-259).

## 0.98.0: A ball opened from another's page goes over it (2026-11-08)

- A ball opened from another ball's Same core or Same cover row now slides
  in over that ball, and going back (the back button, or dragging the page
  away) returns to it. It used to replace it, so the drag showed the catalog
  list underneath before the first ball snapped back (ADR-257).
- View all for those rows is now a small link on the heading's line, at its
  right, rather than a full-width button under the row.
- The balls in those rows answer a press: they sink and dim under your
  finger, and spring back.
- The catalog's Core and Cover filters, and the oil pattern filter in
  History and Stats, list every option to scroll through while nothing is
  typed, and narrow as you type. They showed only the first six.

## 0.97.0: Clear all in every filter sheet's corner, and fields above the keyboard on the web (2026-11-08)

- Every filter sheet clears from its top left corner with Clear all, dimmed
  while nothing is chosen: the Leaves pin deck (it was "Clear pins" at the
  foot), the oil pattern filters (it was "Clear filters" at the foot), and
  History's and Stats' filters, which had no way to clear everything at once
  (ADR-256).

- In the web app on a phone, tapping a field in a sheet (the Oil pattern
  filter in History, say) no longer leaves it behind the keyboard: the sheet
  rides up on the keyboard and the field stays in sight, as it already did in
  the iPhone app (ADR-255). The same goes for a confirm you type into, the
  session sheet, and fields near the foot of a screen.

## 0.96.0: Balls that share a core or a cover, and ball photos without a tile (2026-11-08)

- A ball's page shows the balls built on the same core and in the same
  cover, three of each with View all for the rest, which opens the catalog
  filtered to that core or cover (ADR-253).
- The catalog filters by one core or one cover by name, and Clear all now
  sits at the top of the filters, where it used to be Reset all filters at
  the foot.
- The catalog list starts higher: the row of filter chips under the search
  is gone, and the count is now "10 results" under the Catalog title, where
  it takes no room from the list. The Filters button lights up with how many
  filters are on, and they come off in the sheet.
- No word is ever broken across two lines. The layout lab's first slider is
  now "Drill angle", which wraps as two words where it has to; in the few
  boxes too narrow for one long word at the largest text size (the scorer's
  line fields, Home's tiles) the word is drawn a little smaller instead of
  being split (ADR-254).
- The stats filters no longer say "Pick an alley to filter by lane." The
  lanes appear once an alley is chosen, which says as much.
- A ball's page keeps its brand in sight: over the name in the bar once you
  scroll, and as a Brand row in its specs.
- Every ball photo stands on its own, with no grey square behind it: in the
  catalog's rows and a ball's own page, the arsenal, the ball pickers, Stats,
  search and the session. A ball with no photo is a round placeholder to
  match.

## 0.95.0: A calendar on History (2026-11-08)

- History opens on a calendar of the month. Each day you bowled shows its
  average, shaded deeper the better the night was against the other days on
  screen, and it follows your filters. Tap a day to jump the list to it, tap
  the month's name to pick any month and year, or use the arrows. The
  calendar button at the top left hides it, and History remembers.
- History's sessions now sit under a heading for each day, and a card no
  longer repeats the date.

## 0.94.1: A taller range on Stats (2026-11-08)

- Stats' Last 10 / 3 mo / All switch is now as tall as the filter and share
  buttons beside it, so the header row lines up (ADR-251).

## 0.94.0: Bowling terms, set straight (2026-11-08)

- The search on Bowling terms now stays right under the bar as the page
  scrolls. It used to stop a bar's height too low, with the terms showing
  through above it.
- On Bowling terms, Flush now has a picture, with the ball just right of the
  pocket, and Light hit's ball sits further right, onto the 3 with barely any
  of the 1.
- Brooklyn's picture now hooks into the headpin the way the pocket's does,
  where it used to slide in flat from the far side.
- Messenger no longer has a picture: it drew the headpin flying straight to
  the 10, which is not how a messenger travels.
- Bowling terms now explains Dead wood, and Sleeper says it is the back pin
  of a double wood.
- Home's tool pictures are truer to life: the Line visualizer's seven arrows
  sit in a V with the middle one furthest down the lane, Layouts shows a real
  Benchmark layout (45 x 4 1/2 x 45) with a proper grip, and Oil patterns
  draws a real house shot's load, board by board.
- Home's Spare lines, Lane notes and Game plan tiles are picture cards now,
  each with a drawing across its top, and Lane notes and Game plan have new
  icons throughout the app: a notebook and a clipboard.

## 0.93.1: Fixes from a pass over the tests (2026-11-08)

- In the iPhone and Android apps, a restore no longer replaces your data when
  the copy of it taken first is not saved: closing that share sheet now stops
  the restore and says why, where it used to clear everything anyway
  (ADR-250).
- A cold start with no network is now checked on every push, against the
  production build with its service worker.
- Closing a share sheet is read as cancelling wherever the browser reports it
  that way, not only where its error is an `Error` (backups and share cards).
- A v1 backup is converted on import by the same code the database upgrade
  uses, so its frames are stored without the old per-shot columns beside
  them.

## 0.93.0: Game plan, a lane note sheet in the session, and plainer tool cards (2026-11-07)

- The Alley report is now Game plan, on its Home tile, its screen and in
  search. It reads which ball to throw by alley, oil and lane, which is more
  than a report on an alley.
- A lane's pencil in a session's Lanes tab opens the same Edit lane note
  sheet as the Lane notes screen, with the alley and lane already set, rather
  than editing inside the lane's box. Deleting a note is in that sheet too.
- The Line visualizer, Layouts, Oil patterns and Ball catalog cards on Home
  show just their titles under the drawings, without the line of description.
  Settings' list of tools keeps its descriptions.

## 0.92.1: A faster check before each deploy (2026-11-07)

- No change in the app. CI runs its checks and each browser's end-to-end
  tests side by side instead of one after another: Chromium two tests at a
  time, WebKit split over two runners, and the text-fit languages four at a
  time.
- End-to-end tests that only need a finished session to read write one
  straight into the database rather than bowling twelve balls through the
  scorer for it. Tests that repeated another's steps are folded into it, with
  every assertion kept, and the 10th-frame test now checks the total it was
  named for.
- Logic unit tests run on plain Node rather than in a browser stand-in, which
  was most of the unit suite's time.
## 0.92.0: Every bowling term on one page, with pictures (2026-11-07)

- The five Bowling terms guides are now one page, Bowling terms, with a
  search at the top that narrows it as you type (ADR-249).
- Terms have pictures where one helps: named leaves and splits on a pin deck,
  the pocket, a Brooklyn and high and light hits with the ball meeting the
  rack, the 6 pin wrapping around the 10 on a ringing 10 and lying in the
  gutter on a flat 10, drawn for right- and left-handers, scoring words as
  scoresheet frames, and lane and oil words on a drawing of the lane.
- A term found in the app's search opens this page scrolled to that term,
  marked for a moment.

## 0.91.0: Your patterns first, and plainer bowling terms (2026-11-07)

- Oil patterns lists the ones you bowl on most first, in order of how many
  games you've bowled on each, and each row shows that count. Patterns you
  haven't bowled keep their order below. A pattern in search shows its games
  too (ADR-248).
- The Bowling terms guides are rewritten in plainer words, without the
  regional names and the introductions. The strike guide adds the flat 10
  beside the ringing 10, with the left-hander's flat 7 and ringing 7, and
  searching any of those names finds them.

## 0.90.0: Search, and the words bowlers use (2026-11-07)

- Home has a search. Tap the magnifier beside the app's mark: it opens over
  the screen with the keyboard up, offering your last five searches and a few
  suggestions. It finds your sessions by pattern, alley or event, your oil
  patterns, your balls, the ball catalog, bowling terms with what they mean,
  the guides and the app's screens (ADR-247).
- Searching an oil pattern offers every session you bowled on it, which opens
  History with that pattern filtered.
- A pattern's page leads with "Your N sessions on this pattern", which opens
  the same filtered History.
- New guides under Bowling terms: the pocket, a Brooklyn and other strike
  words; splits, buckets and the leaves with names; turkeys, marks and scoring
  words; heads, backends and lane words; crankers, strokers and ball words.

## 0.89.2: Fixes from a bug bash (2026-11-06)

- Correcting the first ball of the frame you are bowling, by tapping it on
  the card, no longer records a spare you never threw: the frame stays open
  for ball 2 (ADR-246).
- On a narrow phone, or in a longer language, the Pocket toggle no longer
  sits over the 1 pin and takes its taps. The deck keeps room for it under
  the pins.
- Text that stayed in English in every language is now translated: the
  "Request a ball" and "Request a pattern" rows and their empty searches, the
  lane sheet's "Game 1, frame 1 starts on", the title of the sheet a Stats
  game point opens, the App Store messages on the Pro buttons, and the error
  for restoring a file that is not a backup.
- The Kegel pattern Dead Man's Curve V2 is no longer spelled "Dead Man'S".

## 0.89.1: One number per decision (2026-11-06)

- No change in the app. The decision behind the new Home is renumbered
  ADR-245, since ADR-244 was already the Live Activity's.

## 0.89.0: A new Home (2026-11-06)

- Home opens on a card with your average, your last session and a line of
  your recent sessions, with Start session right in it.
- Your arsenal is one row with its balls, its name and how many there are,
  so it is clear it opens your bag.
- The tools (Line visualizer, Layouts, Oil patterns, Ball catalog) are cards
  with a picture of what each one does, with Guides under them.
- Recent sessions are no longer on Home; History has them all (ADR-245).

## 0.88.1: Stats' buttons sit at the edge (2026-11-06)

- On Stats, the filter and share buttons now sit at the right edge with the
  range beside them, instead of floating between the title and the range.
  The filter is in the same place as on History.

## 0.88.0: The Live Activity has a page of its own, and is Headpin Pro (2026-11-05)

- Settings, App: the Live Activity row now opens a page that shows what it
  does, with pictures of your game on the Lock Screen, in the Dynamic Island
  and on an Apple Watch, and the switch to turn it on or off. The row itself
  says whether it is on.
- The Live Activity is now part of Headpin Pro, and the Pro page lists it.
  Without Pro the page still shows the pictures, and the switch opens the Pro
  page (ADR-244).
- Settings: the App group (Live Activity and Appearance) now sits under
  Headpin Pro, above Send feedback and Privacy and terms.
## 0.87.0: A cleaner Alley report (2026-11-05)

- The Alley report opens on your average at that alley, with the sessions
  and balls behind it and your strike, after-strike, split and spare rates,
  all in one card.
- Your balls are a ranked list: each shows what you would average with it
  and how many pins a game above or below your average that is.
- Tap a ball to see its rates against all your balls and its leaves. Each
  leave now shows the share you make as a percentage, with how often the
  ball left it, and every ball shows its top three leaves (ADR-243).

## 0.86.1: Buttons that stay one button, and History and Stats back to one row (2026-11-05)

- The round buttons at the top of a screen and a sheet no longer flip between
  two different looks as a sheet rises or a screen slides in. The iPhone app
  had been swapping the app's own button for the iPhone's Liquid Glass copy
  whenever it held still, and back whenever it moved; now there is only the
  one (ADR-241).
- History and Stats are back to one row at the top, the name beside its
  buttons, without the large title and the extra room above the list
  (ADR-242).
- Home's tiles and recent sessions no longer carry a small arrow in their
  corner; they still look raised and pressable.

## 0.86.0: Sixteen new balls from the autumn 2026 releases (2026-11-05)

- The ball catalog has the latest releases: Brunswick Strategy Logic, Purple
  Rhino Pro and Vaporize S.E.; DV8 Outsider and Smooth Criminal; Ebonite Go
  Time; Hammer Blacklist and Reckoning; MOTIV Orion Nebula and Royal Venom;
  Radical Intel Recon Hybrid and Vexed Variant; Storm Ion Max Veil, Ion Pro
  Pearl, PhysiX Ignition and !Q Focus. Each has its specs, its weights and a
  photo. Now 848 balls.

## 0.85.1: The old Vercel address sends you to headpin.app (2026-11-05)

- Opening `bowling-companion.vercel.app`, or any page under it, now takes you
  to the same page on `headpin.app`.

## 0.85.0: Sheets that rise from the bottom, and Home's cards that look like buttons (2026-11-04)

- History and Stats have the iPhone's large title: the name starts large at
  the top of the page and moves into the bar, small and centred, as you
  scroll. Their filter and share buttons sit at the top right, and on Stats
  Last 10, 3 mo and All are centred under the title and stay in view as you
  scroll (ADR-240).
- Home's Spare lines, Lane notes and Alley report tiles, and the recent
  sessions under them, look like buttons now: raised off the page, with a
  chevron, and they sink a little under your finger.

- The ball catalog's filters rise from the bottom of the screen like every
  other sheet in the app, instead of dropping down over the list. Each choice
  still applies at once; tap the tick when you are done.
- Sharing a picture of your stats, a game, a layout or a line opens its
  preview in a sheet from the bottom, with the Share button under the picture,
  rather than a box in the middle of the screen.

## 0.84.0: Glass buttons that are the phone's own (2026-11-04)

- In the iPhone app on iOS 26, the round buttons and the segmented control at
  the top of a screen, in a pushed screen's bar and in a sheet's bar are drawn
  by the iPhone itself, in its Liquid Glass: they swell and glow under your
  finger and bend what is behind them, as other apps' do (ADR-238).
- Everywhere else the glass buttons look closer to the iPhone's, lighter than
  the page with a rim of light, and a press makes them swell and glow from
  where you touched rather than shrink. A segmented control's thumb turns to
  clear glass while you hold it (ADR-238).

## 0.83.0: A date chip and steppers like the phone's (2026-11-04)

- A session's date shows as the phone shows one, "4 Nov 2026" on a small grey
  chip, and a tap opens the phone's own date picker (ADR-237).
- An oil pattern's length, and a spare line's stance and target, have a minus
  and plus beside them, as the iPhone's settings do: a foot or half a board a
  tap, with no keyboard. You can still type a value in (ADR-237).

## 0.82.0: Search fields like the phone's (2026-11-04)

- The catalog, the ball editor's catalog picker, the oil patterns list and its
  load-table picker search the way the iPhone does: a magnifying glass in the
  box, a round clear button once you type, and Cancel sliding in beside it.
  Clear empties the search and keeps the keyboard up; Cancel empties it and
  puts the keyboard away (ADR-236).

## 0.81.0: Swipe to delete, a sheet that pulls down from anywhere, iPhone sliders (2026-11-03)

- Swipe a History session, an arsenal ball or one of your own oil patterns to
  the left to show a red Delete. It always asks before deleting anything, in
  the phone's own alert in the iPhone app, and there is no long swipe that
  deletes by itself. A scroll never catches a row, and touching anywhere else
  closes it (ADR-233).
- The in-session sheet (Sheet, Stats, Lanes) pulls down from the top of its
  content, flicks away and dims as you pull, like every other sheet. Scrolling
  the frames sideways is never taken for a pull (ADR-235).
- The catalog's RG and differential sliders, and the pattern filter's length,
  are the iPhone's slider: a thin track and round white thumbs. Both thumbs
  can now be grabbed, where the lower one could be blocked by the upper one
  (ADR-234).
- Several confirms showed their Delete and Cancel buttons in English in every
  language. They now read in yours.

## 0.80.0: Controls that look and feel like the phone's own (2026-11-03)

- Every pick-one toggle (the session sheet's Sheet, Stats and Lanes, the Stats
  range, Theme and Text size, handedness and grip, and the rest) is drawn as
  the iPhone draws its segmented control: a slim 32pt grey track set into the
  page with a white thumb, instead of a tall frosted bubble floating over it.
  Each is 16px shorter, so the content under it starts higher. Still 44pt to
  the finger, and it still follows a sliding finger with a tick at each
  segment (ADR-228).
- Sheets move like the phone's: pull one down from its content once it is
  scrolled to the top, flick it away with a short quick swipe, watch the dim
  lift as you pull, and feel it give a little when pulled up (ADR-229).
- Filter chips are the phone's grey capsules, with no border, and fill with
  the accent when on (ADR-230).
- Drop-down lists show the phone's up-and-down chevrons, so they no longer look
  like text boxes, and the catalog's sort is a tinted pop-up button as iOS
  draws one (ADR-231).
- In the iPhone app, "Delete this game?" and the other confirms are the
  phone's own alert, with the delete in the system red (ADR-232).

## 0.79.0: The game on your Apple Watch, and a lint gate with no warnings left (2026-11-03)

- On an Apple Watch, the game being scored in the Smart Stack now shows the
  game and frame, the total with the highest score still possible, and the
  last three frames with their marks. It used to show only a pin and the
  total (ADR-227).
- The Live Activity now needs iOS 18 on the iPhone, up from 16.1. Any iPhone
  that runs iOS 17 can update to 18; until it does, the Lock Screen switch in
  Settings is not shown. The app itself still runs on iOS 15.
- No change a bowler can see: ESLint's 26 warnings are gone and the three
  rules behind them are errors now. The helpers and tables that sat beside a
  component moved to their own modules (`statsMetrics`, `driftZoneAccent`,
  `lockedTapBlocker`, `lib/patternFilters`, and the lane labels into
  `lib/sessionLabels`), so fast refresh reloads those screens in place. The
  sheet drag tracks whether a finger is down in state rather than reading a
  ref in render, the overlay and pushed-screen close handlers are refreshed
  after commit, a recorded shot's edit confirmation is the shot it was given
  for rather than a flag an effect resets a render late, and a ball form with
  no catalog link derives its empty specs. The seven effects that set state
  on purpose say why in a disable comment.

## 0.78.0: Every language reads more naturally, and the store speaks them too (2026-11-02)

- A read of every message in every language, against the English, fixed what
  sounded translated rather than written: the Home greeting "Lanes are open"
  now welcomes the bowler in each language instead of announcing that lanes
  opened, Spanish counts strikes as masculine ("strikes seguidos") and says
  *desfase de soltada* everywhere for release offset, Chinese uses one word
  for lane notes (備註/备注) and for the intended line, Korean calls the line
  visualizer the same thing on every screen, Japanese and Chinese "Tell me"
  answers the feedback prompt as the bowler speaking to us, and a few dozen
  more.
- The Next steps card on Home ("Write down your spare lines" and the rest) was
  still in English in every language. It is translated now, and so are the
  web app's "Get the app" and "Coming to the App Store".
- On iPhone, the Home Screen quick actions (Stats, History, Arsenal, Ball
  catalog) and the prompt before a share card is saved to Photos follow the
  phone's language.
- The App Store listing is drafted in every language the app speaks, plus
  Spanish for Spain and a second English keyword set
  (`docs/APP-STORE-LISTING-TRANSLATED.md`), and the store screenshots are
  taken in each language, from the app itself in that language
  (`scripts/app-store/screenshots.mjs` with `STORE_LOCALE`).

## 0.77.1: No dead link in the Start session sheet (2026-11-02)

- The "See your lines here" link under the alley in the Start session sheet is
  gone. The screen it opened no longer shows lines.

## 0.77.0: Bahasa Indonesia and Bahasa Melayu (2026-11-02)

- Headpin speaks Indonesian and Malay. A phone set to either opens the app
  in it, and Settings, Appearance, Language lists them as Bahasa Indonesia
  and Bahasa Melayu (on iPhone and Android 13 and later, the system's per-app
  language setting offers them too). Every screen is translated, keeping the
  English bowling words Indonesian and Malaysian bowlers use: strike, spare,
  split, pocket, frame. Indonesian speaks to the bowler as *kamu*, Malay as
  *anda*.

## 0.76.1: A steady first e2e test (2026-11-01)

- No change a bowler can see. The dev server now pre-bundles
  `@lingui/react/server`, which only the `<Trans>` macro imports and which
  Vite's dependency scan therefore missed. Found late on a cold server, it
  made Vite reload the first page it served, and the first e2e test of every
  CI run failed on its first attempt and passed on the retry. The e2e
  database wipe also retries if the page navigates under it.

## 0.76.0: Large titles, and text that fits in every language (2026-11-01)

- Pushed screens lead with iOS's large title: the name at the top of the
  page, large and on as many lines as it needs, so a long one ("2019 PBA
  Johnny Petraglia Open") is read in full. Scroll down and it goes under the
  bar, where the name comes in small and truncated, as on an iPhone. The
  layout lab and a pattern's original sheet keep their name in the bar, so
  the ball and the sheet still start at the top. A catalog ball's brand sits
  over its name, and a guide no longer repeats its title.
- A session's alley leads its page the same way, whole on as many lines as
  it takes with the event, date and pattern under it, instead of wrapping out
  of the bar over the lanes. The bar keeps the stats, the share and the
  series, and takes the alley once it scrolls away. History shows a long
  alley and event whole too.
- Layouts: a slider's name ("Ángulo de perforación") takes two lines rather
  than running under the slider beside it. In Your PAP and hand, the up or
  down box ("Arriba") no longer runs out of its card over the hand card; the
  hand card moves under the PAP when the two do not fit side by side. The
  Presets link stays inside its column, and the Storm VLS numbers stay
  inside their card on a narrow phone.
- A button whose label takes two lines grows to hold it, instead of drawing
  the second line across its own edge ("Restablecer a tus ajustes
  guardados").
- An oil pattern's track zones are named by their boards alone ("13-17",
  not "13L-17L"), read left to right as the lane drawing above them is, so
  the row grows with a large text size instead of running out of its cells.
- The Alley report's estimated average table spaces its columns evenly:
  each number sits centred under its heading with a gap between columns, so
  a long heading ("ストライク後") no longer leaves a wide gap before its number
  while a short one ("成功") presses two numbers together.
- At large text sizes: the tab bar labels keep their size, as the iPhone's
  own do, so "Estadísticas" fits its tab. The Stats average, the first ball
  row, the catalog's sort, the profile's offset row, the line fields' names
  and the spare line's move readout stay inside their boxes.
- The text fit check that runs on every build now also catches text spilling
  visibly out of its box, not only text that is cut off, and opens the PAP
  sheet.

## 0.75.2: Strike in Spanish, open frames in Chinese (2026-10-31)

- Spanish says "strike" where it said "chuza", a word bowlers use in Mexico
  and Central America but not in Spain or Colombia. It now matches "spare"
  and "carry", which were already English.
- Chinese calls an open frame 失誤 (Traditional) and 失误 (Simplified), the
  word bowling rules use. Traditional said 失格, which also means
  "disqualified".

## 0.75.1: Translation fixes (2026-10-31)

- A review of every translated message against the English fixed the ones
  that said the wrong thing. On a ball's stats, a count of shots thrown read
  as a count of bowling balls in Japanese, Korean and Chinese ("5 balls" now
  reads "5 shots"). In Korean, "Finishes on" on a share card read as an end
  date, and "Strike on strike" had the same words as "Strikes in a row"; the
  same clash is fixed in Chinese. Spanish steps to move games sent you to a
  "Respaldo y restauración" screen the app calls "Respaldos", said a game was
  "in the books" word for word, and put "Izquierda" (left, the
  direction) where a leave's count of times left belongs. Chinese read "over
  the oil" as "oil painting", and named the pin buffer the same as the pin to
  PAP distance. Simplified Chinese now uses one word for drift throughout.
- The catalogs are checked on every build for broken placeholders, numbered
  tags and plural forms in every language.

## 0.75.0: Headpin in Spanish, Japanese, Korean and Chinese (2026-10-30)

- The app speaks Spanish, Japanese, Korean, and Chinese in both Traditional
  and Simplified characters. On a phone or browser set to one of them it opens
  in that language; on iPhone you can also pick one for Headpin alone, in
  Settings, Headpin, Language. Numbers and dates follow. Chinese for Taiwan,
  Hong Kong or Macau opens in Traditional, and for mainland China, Singapore
  or Malaysia in Simplified. The guides, the legal pages and the website are
  still in English.
- Settings, Appearance, Language picks the app's language whatever the phone's
  is: Automatic follows the phone. On Android 13 and later it can also be set
  for Headpin alone in the system's App languages.
- A few sentences have their bold back: "replaces" in Backup, the leave names
  in the two spare-line hints on Spare lines, the start of the catalog's
  "Could not update" message, and the layout you typed before in the ball
  form. The Safari install hint is one sentence again around the Share icon.

## 0.74.2: Lock Screen fixes, and the app ready to translate (2026-10-30)

- A game left on the Lock Screen by an app that was closed mid-game is tidied
  when the app next opens: a game still being bowled is brought up to date,
  and a finished or deleted one is taken down (ADR-222).
- Deleting a game in a session renumbers the games after it, and the Lock
  Screen now shows the new number.
- Counts read right in the singular where they did not ("1 session", not
  "1 sessions", on the first run).
- Behind the scenes, almost every word the app shows is now ready to be
  translated. English is still the only language.

## 0.74.1: Large text sizes fit every screen (2026-10-29)

- At the larger text sizes (Settings, Appearance, Text size, or the iPhone's own
  Dynamic Type), text no longer runs into other text or gets cut off:
  - Segmented controls (the Stats range, Asym and Sym, the theme) widen to fit
    their labels instead of printing one over the next. On Stats the range
    moves to its own row when the header is full.
  - The Balls table on Stats and on the Alley report keeps each heading over
    its own column, and the columns widen with their numbers.
  - The PAP dropdowns in Bowling profile, and the Lane and Game pickers on the
    Alley report, widen so the value shows in full.
  - The Home tiles and recent sessions, the History rows, the spare leave
    cards, the Settings name chip, the session header, the Layouts readouts,
    the Line visualizer's fields, the scorer's More menu, and the by-game
    table in a ball's stats all make room or wrap instead of cutting the text.
  - Pattern names, guide titles and the spare ball's name wrap onto a second
    line instead of ending in "...".
- On the Lock Screen and in the Dynamic Island, the pin carries the app icon's
  red neck stripes, so it reads as a bowling pin at a glance.

## 0.74.0: Your game on the Lock Screen and in the Dynamic Island (2026-10-29)

- In the iPhone app, a game you are scoring now shows on the Lock Screen and in
  the Dynamic Island (iPhone 14 Pro and later, and on the Lock Screen of any
  iPhone with iOS 16.1 or later). The Lock Screen shows the session, the
  bowling centre, the game, the running total and a small scorecard: each
  frame's marks and total, with the frame you are bowling marked, and the
  highest score still possible. The island shows the total beside the Headpin
  pin, and opens to the game, the frame and the last few frames.
- It is in your accent color, and light or dark as the app is: a theme of
  System follows the phone.
- It starts with the first ball of a game, updates as you record or undo a
  ball, and when the game finishes it keeps the final score up for five
  minutes. Deleting the game or its session takes it down at once.
- Settings, under App, has "Live Activity on the Lock Screen", on to begin
  with. Turning it off takes down what is showing. If the iPhone's own Settings
  has Live Activities switched off for Headpin, the row says so. The row is in
  the iPhone app only, and not on an iPhone older than iOS 16.1.
- The web app and the Android app are unchanged. The app still runs on iOS 15.
- The Lock Screen's marks and totals come from the same code as the scorecard:
  the scorecard's running totals moved into one shared function
  (`rollingTotalForCell`) so the two cannot differ (ADR-221).

## 0.73.0: Ready for more languages (2026-10-29)

- No new language yet, and nothing looks different in English. The app can now
  be translated: the tabs, Settings, Appearance and the scoring and session
  screens are marked for translation, and a language is added by translating
  one file (docs/I18N.md, ADR-220).
- The app takes its language from the phone's or browser's preferred languages.
- Numbers, averages, percents and dates are written the way the app's language
  writes them.
- "Last backup 3 days ago" and the delete confirmations are whole sentences
  with proper plurals, rather than sentences built in pieces.

## 0.72.0: Text size, and a pass on accessibility (2026-10-29)

- Headpin follows your text size. On iPhone it follows the size set in
  Settings, Display & Brightness, Text Size (and Accessibility sizes); on the
  web it follows the browser's own size. Settings, Appearance has a new Text
  size: Default, Large, Larger, Largest, on top of the phone's.
- The scorecard, pin deck, shot panel, tab bar, lane view and charts grow only
  as far as they can without breaking.
- Small grey labels are darker, so they read at 4.5:1 or better.
- The scorecard reads each frame as one line to VoiceOver ("Frame 4, strike,
  78"), and says a split. Pins read "Pin 7, standing".
- Every size of type is on one named scale (ADR-219). Labels that were 8 to
  10px are now 11px, so some column headings are a little larger.

## 0.71.0: A rating prompt, and your arsenal's photos offline on iPhone (2026-10-29)

- In the iPhone app, after a game at or above your usual (from your third
  finished game on), Headpin may ask Apple to show its "Enjoying Headpin?"
  rating prompt. Apple decides whether it appears and shows it at most three
  times a year; Headpin asks at most once every 120 days, and never during a
  game.
- In the iPhone app, every ball in your arsenal has its photo saved to the
  phone a few seconds after launch, so it shows at an alley with no signal
  even if no screen had shown it yet.

## 0.70.1: App Review notes for the one-screen setup (2026-10-28)

- No change to the app. The App Review notes and the review recording's shot
  list name the Next button on the setup screen.
- The iPhone device check taps Start fresh once more when the first touch
  after launch is lost, and says so, rather than failing every step after it.

## 0.70.0: First run asks how you bowl in one form (2026-10-28)

- Setting up now asks which hand you bowl with, one hand or two, and what to
  call you, on one screen, and goes on when you tap Next. Tapping a hand no
  longer finishes setup on the spot. The name can be left blank.
- The "Your line" sheet behind Release offset and Drift names each term
  (stance, target, drift, slide, release offset, laydown) with one line on
  what it is, and shows a drawn example instead of a screenshot.
- Bowling profile and Appearance: each setting's name is larger and easier
  to find, and the sentence under it is gone. The three drift sentences under
  the chart are gone too; the chart already shows each zone's drift.
- The Headpin Pro banner on Stats reads "Get a deeper analysis of your
  stats."
- Settings: Get Headpin Pro reads "Deeper stats, line and layout tools",
  Restore purchase drops its second line, and a row's second line wraps
  instead of being cut off.
- Fixed: picking a stat on the Stats chart that had nothing to plot, such as
  the spare rate after a 300, made the whole chart disappear, chips and all,
  and it stayed gone. The chart now stays and says there is nothing to chart.
- Stats counts finished games only. A game still being bowled no longer
  shows in the pocket, strike or spare rates (ADR-216).
- Start scoring on an empty Home opens the session form, so the first
  session can carry its alley, pattern and lanes. Every field can still be
  left blank (ADR-215).
- Score entry: the Intended, Actual and Notes sections have room between
  them and under their headings again, and the Notes box is taller.
- Undo takes back a ball you recorded in the last 10 seconds without asking.
  Later than that, or a second undo in a row, still asks (ADR-217).
- A session's Lanes tab, empty, reads "No lane notes yet" with no sentence
  under it. It used to read "No lanes yet for" with a blank alley.
- The session sheet centres a one-lane game's pin decks when nothing else
  (ball, line or note) is beside them.
- A spare line's sheet: a leave with no line opens ready to type; read, its
  boards are values that take no focus (no caret, selection or AutoFill bar);
  Delete shows only while editing; the lane icon shows once both boards are
  in; and a leave never left shows its deck alone, centred, with no sentence.
- A next step on Home closes with a small X instead of Not now.
- Home's empty bag shows a ball and reads "Add balls to your bag".
- The session form no longer has a Notes field, since nothing showed a
  session's notes. Notes already saved on a session are kept.
- The scoring tip now reads "Tap or slide to toggle the pins left standing",
  closes with an X instead of Got it, and goes away on its own once you toggle
  a pin.
- History and Stats, empty, show just their title, without the sentence
  under it. An empty Arsenal says what a ball is for: "Add a ball, then pick
  it for each shot as you score."
- Swapping a layout between Asym and Sym no longer makes the screen jump:
  the slider card keeps its height.
- The pin to PAP hint gets to the point: "Around 4 inches gives the most
  flare."
- On first launch in the iPhone app, the tab bar floated over the welcome
  screen, under Start fresh and Restore from a backup. It now steps aside until
  a hand is chosen, as it already did for sheets and the keyboard.
- The App Store review notes now answer the seven questions App Review asks a
  new developer, and the submission checklist covers the screen recording.

## 0.69.5: No refresh button on the ball catalog (2026-10-27)

### Removed

- The ball catalog's refresh button. The catalog checks for new balls by
  itself whenever it opens online, so the button only ever repeated that. An
  empty catalog still offers "Load the catalog".

### Changed

- `docs/PRO-LAUNCH.md` records what launch has done and the steps after
  approval: a rating prompt, keywords from real searches, the listing in other
  English storefronts, content rights, and later other languages.

## 0.69.4: A shared link opens its screen in the iPhone app (2026-10-27)

- Tapping a shared line or layout link opened the iPhone app and left it where
  it was. The app now takes the link itself and opens the line sandbox or the
  layout lab with what was shared (ADR-214). Home Screen quick actions use the
  same way in.

## 0.69.3: Shared links open the app from an Xcode build too (2026-10-27)

- A headpin.app link opened Safari instead of the iPhone app when the app was
  installed from Xcode, because the link entitlement was signed into Release
  builds only. It is signed into Debug builds as well now (ADR-213). App Store
  and TestFlight builds were never affected.

## 0.69.2: The iPhone app builds on Xcode Cloud (2026-10-27)

- Xcode Cloud failed to resolve the Capacitor plugins, which are Swift packages
  inside `node_modules`, and found no web app to carry. A post-clone script
  (`ios/App/ci_scripts/ci_post_clone.sh`) now installs Node 22, runs `npm ci`
  and `npm run build:ios` before Xcode resolves packages. Nothing in the app
  changes.
- The Headpin Pro page's screenshot for the in-app purchase's App Review
  information is kept beside the Pro image (`marketing/app-store/`).

## 0.69.1: The App Store name is Headpin: Bowling Score & Stats (2026-10-27)

- The iPhone app's App Store name is "Headpin: Bowling Score & Stats", and its
  keywords drop "stats" and add "keeper" to match. The promotional text and
  description are rewritten (`docs/APP-STORE-LISTING.md`).
  Nothing in the app changes. `scripts/app-store/pro-icon.mjs` draws the Pro
  mark at 1024 by 1024 for the in-app purchase's image
  (`marketing/app-store/headpin-pro-1024.png`).
- The App Store screenshots are retaken from 0.69.1, all in the dark theme, with
  no lock over the line, pattern, layout or stats screens, and written at the
  6.3 inch iPhone's 1206 by 2622 as well (`marketing/app-store/2026-10-27/`).

## 0.69.0: Recent sessions name the oil pattern (2026-10-26)

### Added

- Home's Recent sessions tiles show the session's oil pattern under the date.

### Changed

- The dual angle and Storm VLS slider explanations are rewritten in plain
  words. VLS's Pin to PAP now explains itself in full instead of pointing back
  at dual angle.

### Fixed

- Tapping the oil pattern settings icon while editing a session from score
  entry opened the Oil patterns screen behind the Edit session sheet. It now
  opens on top, as it does from New session.

## 0.68.0: The exit point is the pattern length, and the break starts past it (2026-10-24)

- **The exit point on the lane is where your line crosses the pattern
  length**, the number on the sheet, not where the oil's shape runs out. A
  42 ft pattern exits at 42 ft (ADR-212).
- **Picking a pattern moves the breakpoint to 2 ft past its length**, since
  the ball hooks a little after it leaves the oil. A break that is already
  deeper stays where it is, and you can still drag it nearer for a lane that
  has broken down or a line played out to the dry.

## 0.67.0: SG Nationals 2026 joins the pattern catalog (2026-10-24)

- **SG Nationals 2026 is in the oil pattern catalog**: 45 feet, 27.57 mL, 2.65:1,
  read from the Singapore Bowling Federation sheet and checked against all 19
  of the totals the sheet prints. The original sheet opens from the pattern
  (ADR-136). The catalog now holds 65 patterns.

## 0.66.0: Back swipe follows your finger on iPhone (2026-10-24)

- **On iPhone, swiping back from the left edge moves the screen with your
  finger**, as other iPhone apps do. Let go past halfway, or flick, and it goes
  back; let go short and it slides back into place.
- **System theme follows the phone again on iPhone.** Picking Light and then
  System left the app light on a dark phone.
- **Headpin Pro shows no price in the app.** The buttons say "Get Headpin Pro",
  and Apple's purchase sheet names the price.

## 0.65.0: The line visualizer is a normal screen, and Layouts is tighter (2026-10-23)

- **The line visualizer slides in and out like every other screen**, with a
  back chevron. Going back from Headpin Pro opened over it now lands straight
  on the lane, rather than showing Home and stalling first (ADR-211).
- **Each layout slider is one line**: its name, the slider and the number,
  with every slider the same length (ADR-210).
- **Layouts drops its "Layout" and "Core" titles.** Asym and Sym sit under
  the bars beside the ball, with Presets, and the Dual angle and Storm VLS
  numbers are larger across the full width.
- **The Pro page's "Move your line" picture reads in the light theme**: its
  lane sits on the lane's dark ground, so the laydown, target and breakpoint
  numbers no longer vanish on cream.

## 0.64.0: The layout lab on one screen (2026-10-23)

- **The ball and what it will do sit side by side again, without shrinking
  the ball.** The drawing is cropped to the ball, and the four bars are a
  narrow rail beside it: Flare, Length, Backend and Strength, each with its
  reading in a word (ADR-209).
- **Asym and Sym sit at the end of the Dual angle and Storm VLS row**, which
  keeps its numbers. Your PAP, hand and grip stay under More.
- **Without Pro, each slider shows its lock on the thumb itself** rather
  than one lock above the sliders: the layout sliders and the lane view's
  Hook start and Hook length. The lane view's laydown, target and final are
  no longer blurred; each has a small lock, with its number still readable.
- **The ball, the bars, the toggles and the sliders fit on one phone screen**,
  so moving a slider or flipping a toggle changes the ball and the bars in
  view.
- **The layout share picture is mostly ball.** A bigger ball with its labels
  in the app's typeface, the numbers drawn the way the app draws them, the
  core as Asym or Sym, and the four readings as small bars in place of the
  sentence.
- **The Pro page and the landing page show the new Layouts screen**, and the
  landing page's Stats picture says "1st ball avg".

## 0.63.0: Layouts tidy-up and a clearer Pro page (2026-10-23)

- **Flare drops its number.** The bar says low to high; the inch figure
  raised more questions than it answered.
- **"Off the friction" is now "Response to friction"**, and the strongest
  reading says the ball snaps hard at the breakpoint.
- **A preset turns the ball back to face forward**, so the new layout is read
  from the front.
- **The ball is big again.** It sits centred at full width, with the motion
  bars under it.
- **No more layout warnings.** The notes about a short pin buffer, a long pin
  to PAP, a symmetric ball's drilling angle and an unreachable PAP are gone.
- **The Pro page leads with Move your line and Try your layouts.** Carry and
  strike and Ball by ball are one card, Deeper stats, showing the First ball
  card and a ball opened on its game-by-game rates.
- **"Your alleys" is now "Estimated average"** on the Pro page, and its
  picture shows the strike, after strike, splits and made columns.
- **"Pins a ball" is now "1st ball avg"** on Stats.

## 0.62.1: The landing page shows Pro (2026-10-23)

- **The landing page's pictures show the app with Pro.** Stats, the layout lab
  and the lane view appear as a bowler with Pro sees them, with no locks.

## 0.62.0: Every leave free, a calmer Stats screen, and any ball's layout (2026-10-22)

- **Every leave is free.** The Spares card, All leaves, Spare lines and each
  leave's sheet show every leave and how often you make it, with or without
  Pro (ADR-201).
- **Carry, strike and the first ball's other numbers are Pro.** Without Pro
  the First ball card leads with your pocket rate, and the chart plots the
  average, the pocket and the spare; the other charts keep their chips with a
  lock on them.
- **The Headpin Pro page says what Pro adds now,** with the First ball card
  and the Alley report's estimated average by ball, alley and lanes.
- **The range and chart pickers follow your finger.** Slide across Last 10,
  3 mo and All, or By session and By game, and the pill tracks you with a
  tick at each one, settling on a spring when you let go (ADR-200).
- **A pushed screen keeps its title as you scroll.** Spare lines, Headpin Pro,
  the Alley report and the rest stay named, on a bar that turns solid under
  the title (ADR-198).
- **A screen opened for the first time slides in,** as it does every time
  after.
- **The lane's options:** the oil is drawn whenever a pattern is chosen, with
  no switch to hide it; without Pro the hook sliders show under a lock; and
  Quick moves close on a second tap or a tap anywhere else (ADR-199).
- **The bowler's view of the lane fills the screen.** The pins now sit just
  under the buttons at the top, rather than leaving an empty band above them.
- **The lane's fields stay at its side** in both views, away from the line and
  out of the keyboard's way, with how to move the line under them. Without Pro
  each point on the line carries a lock (ADR-202).
- **Back from the Pro page returns to the lane you were on,** rather than
  showing Home, or the screen under it, first.
- **The layout lab no longer warns about the thumb-hole band.** The shaded
  stretch on the pin-to-PAP slider and the message under the ball are gone
  (ADR-204).
- **A symmetric ball's Storm VLS sliders carry no note** about why it has two
  numbers rather than three.
- **Reset to your saved settings, in the layout lab, resets at once** rather
  than asking first (ADR-205).
- **The layout lab is shorter.** The ball and what it will do sit side by side
  at the top, and without Pro the sliders show as they are under a lock
  (ADR-203).
- **A spare line's lane is read-only without Pro.** Moving the line on the lane
  is Pro, as everywhere else; its boards are still typed in the fields.

- **Every bowler can set a ball's layout.** The Layout section of a ball's
  form is open without Pro: add, change or remove the numbers, and they save.
  Seeing the layout drawn is the Pro part: View layout stays on the arsenal
  row, and without Pro it says Pro draws it (ADR-193).
- **Stats offers Last 10 only once you have ten sessions.** With fewer it
  read the same as All, and a share card called a handful of nights "Last 10
  sessions" (ADR-208).
- **The landing page's pictures are retaken** from the app as it is now.
- **All balls opens on the ball you tapped, clear of its title bar,** rather
  than with the ball's name under the bar.
- **With the session sheet up, the new game button steps aside,** and the
  stats button or the score in the corner puts the sheet away again (ADR-207).
- **The session sheet shows the ball on every shot of the 10th,** the second
  and third fresh racks included, not only the first.
- **Retiring and deleting a ball sit under a More button** beside the pencil on
  its sheet, and retiring asks first (ADR-206).
- **A ball's sheet opens its layout in the layout lab,** from a button beside
  the layout's numbers, as the arsenal row's does.
- **A dual angle layout shows its degrees.** `55° x 5 x 45°` rather than
  `55 x 5 x 45`, in the arsenal, on a ball's sheet and in the layout lab, so
  the two angles read apart from the inches between them.
- **A session holds still under its sheet.** With the session sheet up, a pull
  above it no longer drags the whole screen, sheet and all, down from its bar.
- **Stats leads with the average in the accent color,** and the high, low and
  games each sit centred over their label.
- **The First ball card is laid out as one piece.** Pocket, carry and strike
  lead, and pins a ball, strike on strike and strikes in a row sit under them
  in one even row, the same way the average's companions do.
- **The Spares and Balls cards no longer scroll inside the screen.** Spares
  shows six leaves, Balls six balls, and a full-width View all button at the
  foot of each opens the rest. The spare rate reads "of makeables made".
- **Ball columns sit at an even step.** On the Balls card and in each ball's
  by-game table, every column is one fixed width with its figures centred, so
  the gaps no longer change with the width of the numbers.
- **The sessions behind a ball's game, or a point on the by-game chart, open
  in a sheet** like the rest of the app, with a close button, short dates and the
  rates written out, rather than a card floating over the screen (ADR-197).
- **Fewer scroll bars.** Sideways strips and small lists inside a screen no
  longer draw one; screens and sheets keep the one iOS shows while you scroll.
- **The bar at the bottom of the Headpin Pro page sits on the bottom edge.** On
  the iPhone it stopped a little above it, and the page scrolled through the
  gap underneath.
- **History's and Stats' headers always have their frosted ground.** It used
  to come in only once the list had scrolled, so for a moment cards could pass
  under the title and the filters with nothing behind them.

## 0.61.0: The 7 and the 10 are free, and shared links can't be edited (2026-10-22)

- **Without Pro, the 7 and the 10 are always open.** The leaves card shows the
  two corner pins in full, even before you have left them, with the next leave
  blurred. It used to show the two you left most, which changed with every
  filter (ADR-192).
- **A shared line or layout link carries a short check code.** Change a number
  in the link by hand and it opens on the defaults instead. Links shared before
  this version open on the defaults too.

## 0.60.0: Lists and tiles look like iOS (2026-10-22)

- **Lists look like iOS Settings.** Rounder cards without outlines, taller rows
  with the label in normal weight, smaller icon tiles, and dividers that start
  at the label and stop short of the edge. The arsenal is one list now, and
  still reorders by dragging.
- **Home's tiles are centred.** Spare lines, lane notes and the Alley report
  put the icon, name and count down the middle, like a square button.
- **Settings has a large title** that moves into a small bar at the top as you
  scroll (ADR-191).

## 0.59.0: One web app, and locked means locked (2026-10-22)

- **headpin.app/score is gone.** It was the owner's copy with every feature,
  and anyone who typed it had Pro. It now redirects to `/app`, and the "Open
  Headpin" button on the not-found page goes there too. Your games are kept.
- **Locked controls stay locked.** The layout sliders under a Pro veil, and
  setting a ball's layout, do nothing without Pro even if the veil is removed
  in a browser's tools.
- **The blurred row hides nothing real.** The leave and ball rows blurred under
  the Pro mark show sample numbers, not yours (ADR-190).

## 0.58.0: Pro includes what comes later, and links open the app (2026-10-22)

- **Pro says it includes future Pro features.** The Pro page, the Home banner
  and the Settings row now say that one purchase covers every Pro feature
  added later, not only today's.
- **headpin.app links open in the iPhone app.** The site now serves
  `apple-app-site-association` for the app's team, so a shared line, layout
  or guide link opens straight in the app when it is installed. `/score`
  stays on the web.
- **The landing page's first section says what you do:** "Tap the pins you
  left." And the stats picture's description gives its real average.

## 0.57.1: The top of Stats and History is no longer frosted (2026-10-22)

- **Nothing is cut off at the top of Stats and History.** The frosted wash
  behind the pinned header showed even with the list at its top, and its blur
  reached over the first card, so the card's top edge looked fuzzy and cut
  off. The wash now comes in only once the list scrolls under the header, as
  an iOS bar's does. The landing page and App Store pictures of both screens
  are retaken.

## 0.57.0: Pickers match the tab bar, and strike on strike is back (2026-10-22)

- **Pickers look like the tab bar.** Every pick-one control (By session / By
  game, Last 10 / 3 mo / All, the theme, your hand and grip) is the tab bar's
  frosted capsule, with the choice a lighter pill that slides to it, as iOS
  apps draw their filter bars. It replaces the accent-filled segment (ADR-189).

- **headpin.app always shows the current screenshots.** A visitor who had
  the app installed could be shown the previous deploy's picture of the app
  once, in the new page; one of those was taken before the pictures had a
  status bar, so the Dynamic Island sat over the app's header. Each picture's
  address now changes with the picture.
- **"Double" is "Strike on strike" again.** A double is two strikes in a row;
  this number is how often a strike was followed by another, which is not the
  same thing. Where the columns are tight (the Balls card's headings, a ball's
  table by game) it reads "X-on-X", X being a strike's mark on the scoresheet,
  and a screen reader still hears the words.

## 0.56.0: A session's header carries it, and you can see which option is picked (2026-10-22)

- **Tap a session's name to edit it.** The pencil is gone. Tapping the alley
  at the top of a session opens its details; with the session's stats pulled
  up, the same tap puts them away (ADR-183).
- **One header, not two rows.** The oil pattern, the stats and share buttons
  and the series score sit in the session's header, so the scorecard starts
  higher. The date is short ("Oct 19") and the game count is gone; the game
  chips already say it.
- **Every screen springs under your thumb.** Pull any screen down, even one
  with little on it, and it stretches and springs back as an iPhone screen
  does (ADR-188).
- **Buttons, chips and toggles are fully rounded**, as iOS 26 draws its
  controls (ADR-187).
- **Sheets float like the iPhone's.** Every panel that rises from the bottom
  now stands a little off the screen's edges with deep rounded corners, as iOS
  26 draws its sheets, and its fields are soft filled boxes under small grey
  labels rather than outlined ones (ADR-186).
- **Buttons and menus behave like the iPhone's.** Press a button, slide your
  finger off it and let go, and nothing happens, as on any iPhone button.
  Menus (More, layout Presets) are frosted with rounded corners and full-size
  rows, and grow out of the button you tapped (ADR-185).
- **History's and Stats' headers stay put.** The title, filters and actions no
  longer slide away as you scroll; the list scrolls under them, softly blurred.
- **No more long press.** Holding a History row or a game chip no longer opens
  a menu; a tap just opens it. Edit session is a tap on the session's header,
  and its sheet now ends with the session's games, each with a red delete,
  and a red Delete session, each behind a warning (ADR-184).
- **The game chips have no scroll bar.** They still scroll sideways.
- **"Strike on strike" is "Double".** A strike that follows a strike is a
  double, as bowlers say it, and the one word fits on the Stats chart picker,
  the First ball card and the ball tables where three words wrapped.
- **A ball's table reads by game.** On the Balls sheet, each ball's table is
  headed "By game" and has no All column, since the ball's line just above it
  carries every total. Carry is no longer a tap that explains itself.
- **The pictures of the app are a real iPhone.** On headpin.app and in the App
  Store screenshots, the phone has the iPhone 16 Pro Max's deep corners and its
  Dynamic Island, sitting in the status bar where the phone has it rather than
  over the app. The stats picture on headpin.app is today's Stats screen, and
  the site and the store now show the same screens, the same phone and the same
  bowler's nights.
- **A picked option is filled in the accent.** In every pick-one track (left
  or right hand, one or two hands, Asym or Sym, the theme) the chosen option
  is now filled in the app's accent color, as a main button is, instead of a
  slightly lighter grey that was hard to see in dark mode (ADR-182).
- **The lane's options match.** In the lane visualizer's Lane options, the
  picked bowling hand and the hook sliders are in the accent color too,
  instead of amber.

## 0.55.0: The web points at the iPhone app, and Pro shows what you'd get (2026-10-21)

- **headpin.app shows your stats.** The "Know the pattern before you bowl it"
  section is now the Stats screen, the install steps are gone, and the closing
  line is "Try it now."
- **Home offers the iPhone app.** On the web, Home opens on a "Headpin for
  iPhone" row with Get, in place of the card that asked you to add Headpin to
  your home screen (ADR-170). Close it and it stays away for two weeks.
- **Privacy and terms opens in the app.** The Settings row pushes a screen with
  the app's back arrow and the site page's own text, instead of a new tab or a
  browser sheet. Its contents links scroll the screen (ADR-181).
- **Settings shows only the version.** The line at the foot of Settings reads
  "Headpin" and the version, without where it runs, when it was built, or
  which native plugins it sees. Send diagnostics still carries the build time.
- **No "(optional)" on field labels.** Starting a session asks for the Alley,
  and a pattern for its sheet link, without the word.
- **Stats scrollers.** The chart's chips scroll sideways without a scroll bar
  under them, the Spares card's leaves without one beside them, and the Balls
  card's numbers keep clear of its scroll bar.
- **Fewer web-page tells in the iPhone app.** A double tap and hold no longer
  brings up the text magnifier over a chart, a double tap never zooms the
  page, a held picture cannot be dragged out, and a long press on a link
  shows no browser preview (ADR-180).
- **The average's label no longer sits on the last game.** With five points
  or fewer, the charts draw the first and last a little in from the edges, so
  the last dot and its score clear the "avg" label; with more, the label moves
  to whichever side of its line is clear of the last dot and its score.
- **History and Stats keep their header when you come back.** Returning to a
  tab you had scrolled down no longer hides the header by itself a moment
  after it shows; it hides and comes back only as you scroll.
- **Edit is a pencil everywhere.** The ball, a spare line, the bowling profile
  and a lane's notes open for editing from a pencil, like every other control
  in a bar is a glyph (ADR-179).
- **Tools and reference in Settings.** A row in Settings opens the same list
  of tools as Home: layouts, the line visualizer, oil patterns, the ball
  catalog and guides.
- **Home doesn't scroll when it fits.** It kept a band of empty space at its
  foot, so a Home that fit the screen still moved up a step.
- **The session sheet stops just short of the game chips** instead of
  touching them.
- **A session's alley and date are in the bar.** Opened from History, the
  bar reads the alley with the event, date and games under it, in place of the
  word "Session", and the page keeps the lanes, the buttons and the score. The
  header's button shows the stats glyph and opens the sheet on Stats, then a
  pencil once the sheet is up, which edits the session's details.
- **The line visualizer's controls match the rest of the app.** Its buttons
  are the round glass ones, the view toggle is a glass capsule, and Lane
  options closes with a tick. The quick moves sit at the end of the laydown,
  target and final fields they move, and the line under the hook-shape sliders
  is gone (ADR-178).
- **A screen's title steps aside as you scroll.** On every pushed screen the
  title shows at the top and fades once the page passes under the bar, so it
  never sits on top of other text; the round buttons stay (ADR-177).
- **Layouts: the ball stays in view.** It is pinned under the bar in a
  shorter frame while the page scrolls, so a slider and what it does to the
  ball are on screen together. Your PAP, hand and grip, and the reset, are
  under More, and the "On the ball" heading is gone.
- **Layouts: only the three numbers are Pro.** Without Pro you can still set
  your PAP, hand and grip, the core, and switch between dual angle and Storm
  VLS. The sliders sit under "Try your layouts with Pro", which stays put as
  you scroll, and the numbers on the dual angle and VLS boxes are in your
  accent color. The More button is gone; Share stays.
- **A ball's layout is Pro.** Without Pro the ball form keeps its name, weight
  and catalog link, and its layout sits under "Set and visualize your ball
  layout with Pro". A layout already on a ball still reads (ADR-172).
- **No Restore purchase once you have Pro.** Settings only offers it while Pro
  is not on the phone.
- **Ball weights run 16 down to 8 lb**, heaviest first, and the arsenal shows
  each ball's weight beside its name.
- **Headpin Pro opens on top.** A lock inside a sheet (a session's stats, View
  all, the ball form) opens the Pro page over the sheet instead of under it,
  and back returns to the sheet as you left it, a ball you were adding
  included (ADR-175).
- **The Pro page is only what Pro adds.** Its "What stays free" section is
  gone (ADR-176).
- **Every chart and the First ball card are free.** Any stat, by session or
  by game, and pocket, carry and strike, with no lock (ADR-174).
- **View all, with the count.** The Spares and Balls cards say "View all 12
  leaves" and "View all 4 balls". Without Pro the sheet still opens: the two
  leaves or the one ball the card shows, with their details, then the rest
  locked.
- **Locks are just the lock.** Every locked card and row carries a lock icon
  without the word "Pro", and a locked card such as First ball is softly
  blurred with the lock on it, so it is clear what is locked (ADR-173).
- **Locked controls are easier to see through.** The blur over the layout
  sliders and the lane's line fields is lighter.
- **Lists scroll under the tab bar.** In the iPhone app and on the web, the
  page now passes beneath the floating tab bar instead of stopping at a solid
  band above it (ADR-171).
- **Every tab's title sits on the same line.** Score, and History before its
  first session, had theirs 8px higher than Stats and Settings.
- **No haze at the top.** The fade behind the clock and battery no longer
  reaches down over the buttons in a tab's header or a Settings page.
- **The Headpin Pro page shows the real screens**: the stat chart, the First
  ball card, your leaves, ball by ball with real ball photos, a line on the
  lane over the oil, and the drilled ball, with sample numbers.

## 0.54.0: Every ball photo, cut the same way (2026-10-21)

- **Ball photos look like one set.** Every photo in the catalog has been
  re-cut to its ball's exact circle with the same clean edge (ADR-169). Gone
  are the light fringes and dark rings around some balls, the shadows under
  others, the white rim on glossy ones and the nicks in a few bright rims, so
  a ball looks right on a light or a dark screen. The balls themselves, their
  logos and colours, are untouched.
- **They reach you straight away.** Each photo has a new address, so the copy
  your phone kept is replaced on its next catalog update rather than in 30
  days, and your arsenal's balls follow.

In the repo:

- **`npm run rerender-images`** re-renders photos made before the current
  treatment, and `clear-background` is retired: every new photo, from any
  ingest route, is cut to its ball on the way in.
## 0.53.0: Bars you scroll under, glass buttons, and the iPhone app in your theme (2026-10-21)

- **Screens scroll under their bars.** On a pushed screen, a sheet and every
  tab, the content runs up under the bar (or the status bar) and fades into a
  soft blur there, as iOS draws it. At the top of a page there is no bar
  background at all.
- **The buttons on the bars are glass**: raised round buttons for back, close
  and share, and the tick that saves is filled in your accent color.
- **Edit is a button that says Edit.** A ball, a spare line and your bowling
  profile open to read with an Edit button where the pencil was, and a lane's
  notes have a small Edit button.
- **Segmented controls look like the iPhone's**, with the chosen side raised
  on a grey track, and the store apps tick as you change it.
- **In the iPhone app, the status bar, keyboard and system sheets follow the
  app's theme**, so a dark Headpin on a light phone no longer shows a light
  keyboard or a black clock on a dark screen.
- **Press and hold the Headpin icon** on the iPhone Home Screen for Stats,
  History, Arsenal and Ball catalog.
- **In the Android app, the status bar icons follow the app's theme.**

In the repo: ADR-168. `BarButton` and `TintedButton` (`ui/BarButton.tsx`),
`.glass`, `.glass-tinted` and `.scroll-edge` in `index.css`, `--push-bar-h` and
`--sheet-bar-h` for sticky rows, `haptic("select")`, `followThemeInSystemBars`.

## 0.52.0: The landing page leads with what is free, and launch creative (2026-10-21)

On headpin.app:

- **The landing page shows what you get, free.** The scorer ("As many games as
  you bowl, free"), your line on the lane, an oil pattern, your whole arsenal
  and your history ("Unlimited sessions, kept on your phone with no account").
  The layouts and stats sections are gone: changing a layout and the deeper
  stats are Pro, and the page shows only what the free app has. Its screenshots
  are retaken on the current app, with new ones of the oil pattern and History.
- **Its buttons turn to the App Store once the app is listed.** "Open Headpin"
  becomes "Free on the App Store" and the iPhone install steps become "Get it
  from the App Store", the moment `APP_STORE_URL` is set, with no other change.
  An Android phone keeps the web app until the app is on Google Play.

In the repo:

- **A new feature reel** (`marketing/ads/2026-10-21/`) for the iPhone app's
  launch. It keeps the league night from the last one, then runs through what
  the free app has (unlimited games, average and trends, the arsenal, the
  catalogs) and ends on "Free on the App Store" instead of "opens in your
  browser". It shows only free screens. The stills point at the App Store too.
- **The App Store screenshots** (`marketing/app-store/2026-10-21/`): ten at the
  6.9 inch size, captioned and plain, taken from the app as the iPhone app
  renders it, with the one Pro screen badged as Pro.

## 0.51.0: A taste of Pro, a Pro mark, and /score unlocked (2026-10-21)

- **Stats shows a taste of each Pro list** (ADR-167). Your two most-left leaves
  show in full with their rates, the third is blurred with a small Pro mark,
  and the rest are not shown. The Balls card shows your best ball and blurs the
  next one. The Alley report does the same with its balls. Tap a blurred row to
  see what Pro adds.
- **Spare lines no longer shows every leave's record without Pro.** The two
  leaves Stats shows keep their count and rate, on the page and in their sheet.
  The others show a blurred stand-in.
- **Locked controls are blurred where they sit.** In Layouts, the PAP, hand,
  core and layout fields are blurred under one "Edit with Pro" mark, and the
  layout's numbers are written out above them. On the lane, the Laydown, Target
  and Final fields are blurred under "Move it with Pro", and the boards stay
  labeled on the lane. This replaces the "Unlock editing" chip and the one-line
  note.
- **Headpin Pro has its own mark:** the pin on dark graphite with gold bands and
  "PRO" under it. It heads the Pro page, and it is on the Home banner, the Stats
  banner and the Settings row that open the page. Once you have Pro, it replaces
  the app's mark on Home. The "Pro" label by your name in Settings uses the same
  colors.
- **The Pro banner on Stats moved to the bottom**, under your own numbers.
- **headpin.app/score is fully unlocked**, like a copy where Pro was bought: the
  Pro mark, the extra colors, and the Pro page's thank-you. headpin.app/app stays
  the locked free app, so both can be tried on the web.
- **Settings has a Headpin Pro row on the web**, at /app and /score, that opens
  the Pro page.

In the repo: ADR-167. `ProNote` and `ProChip` are gone. `ProBlur`, `ProVeil`,
`ProPill`, `ProMark` and `lib/proPreview` are new. The line visualizer's `notice`
prop is now `editLocked`, and `ListRow` has a `leading` slot.

## 0.50.0: A Pro page, accent colors, and a quieter lock (2026-10-21)

- **Get Headpin Pro opens a page first** (ADR-164). It shows what Pro adds, with a
  small drawing for each, says what stays free, and says it is a single payment,
  not a subscription. Only the button at the bottom charges, and Restore purchase
  is there too. Locked cards, the banner, the lane chip, the Settings row and the
  locked colors all open it.
- **Locked cards show a preview.** Stats had four big "Get Headpin Pro" buttons on
  top of blurred cards. Now the top of Stats says once what Pro adds, and each
  locked card shows its first lines, fading out, with a small Pro mark. Tapping
  the card does the same as the button. The Alley report's balls work the same way
  (ADR-163).
- **headpin.app/app shows the locked app.** It now looks like the free iPhone
  app: previews, the Pro page, the Home banner. The Pro page says the app is not
  in the App Store yet. headpin.app/score is unchanged and keeps every feature
  (ADR-166).
- **Moving the line from score entry needs Pro.** Open a shot's line from the
  scorer and you can see it but not drag it, the same as in the line visualizer.
  Typing the boards into the fields is still free (ADR-165).
- **The line visualizer gets its lane back.** The Pro note at the bottom crowded
  the board numbers. It is now a small "Unlock editing" chip at the top.
- **Four more accent colors with Pro:** Ocean, Sunset, Grape and Rose, in
  Settings under Appearance, in light and dark.
- **A "Pro" label for people who bought it,** on the app icon on Home and next to
  your name in Settings.
- **A small Pro banner on Home** for people without it. It locks nothing.
- **Layouts leads with the ball,** then what it will do, then the controls. The
  read-only note is one line instead of a card.
- **The Alley report shows balls only, for now.** Best lines, last session and
  line changes are off the screen. The code for them is still there. With no balls
  named on your shots, the report says so instead of showing nothing.

In the repo: ADR-163 to ADR-165. `ProAction` is no longer exported; `ProBanner`
and `ProChip` are new, and `ProNote` is one line. The line visualizer's `footer`
prop is `notice`.

## 0.49.0: Bring your games to the app, and keep the photos (2026-10-20)

In the iPhone app:

- **Bowled with Headpin on the web?** The first screen now says how to bring
  those games over: export from Settings, Backup & restore on headpin.app,
  import in the app from the same place, and pick the file from Files. The
  import is the existing merge (ADR-038).
- **Ball photos stay on the phone** (ADR-162). A photo is saved the first time
  it loads and shown from the phone afterwards, so balls you have looked at still
  have their pictures with no signal. The app keeps up to 25 MB and removes the
  oldest first.

On the web:

- **"Get the app" shows the same steps** before it opens the App Store, so a
  bowler knows how to carry their games across.

In the repo:

- **Privacy page** draft for the app: what it stores, what it fetches, what the
  store does. For the owner to review before it goes live.
- **`docs/APP-STORE-LISTING.md`**: the store listing drafts, with the limits
  counted.

## 0.48.1: Get Headpin Pro and the phone's tab bar start working (2026-10-20)

In the iPhone app, found on the first run on a phone:

- **Get Headpin Pro and the phone's own tab bar work.** Both hung for good
  without an error. Capacitor's plugin object answers to every property name,
  including `then`, so returning it from an async function made the page wait on
  a "promise" that never settled: the purchase button sat disabled, and the tab
  bar never came up, so the page's own capsule stayed. Each plugin is now handed
  back through `unthenable`. The tab bar also reads its state through whether
  the app has booted, where it used to be fixed at the first render, and gives
  up after four seconds if the phone never answers, so a bar that fails leaves
  the page's own, never none. The device check now taps the phone's bar, checks
  that it is up, and checks that the store plugin answers.

## 0.48.0: The iPhone app's tab bar is the phone's own (2026-10-20)

In the iPhone app:

- **The tab bar is the system's** (ADR-161). iOS draws it, so it takes the look
  of the iOS it runs on, Liquid Glass included on iOS 26, and changes with the
  next one without an update here. It steps aside for sheets, full screens and
  the keyboard, and follows the app's own theme, not only the phone's. The web
  app and the Android app keep the floating capsule from 0.47.0.
- **No gray haze behind the clock.** On a dark page the strip behind the status
  bar faded from gray, and the area under the keyboard was cream, because the
  view behind the page was painted once in the light theme's color and only
  corrected when the keyboard opened. It now starts in the phone's own theme and
  takes the page's background as soon as the page reports it, and again whenever
  the app's theme changes.
- **Content scrolls under the tab bar.** The list used to stop in a hard edge
  just above a bar floating in empty space. Each tab now runs the full height of
  the screen behind the bar, and the page's own capsule is frosted over a fade.
  The phone's own bar has the page behind it too.
- **The Pro buttons say what they are doing.** Get Headpin Pro and Restore
  purchase now read "Asking the App Store…" while they wait, and when the store
  fails the line says why ("not available right now", "offline") instead of one
  sentence for every cause.
- **A purchase names the scene that shows the App Store's sheet** (iOS 17 and
  later), and the Pro purchase writes what it is doing to the Xcode console. A
  Get Headpin Pro tap that did nothing is the symptom of a sheet that never
  comes, and the log says how far it got. The "plugin already registered"
  warning is gone: each plugin is registered once.
- **Settings says which build it is**: the version, whether this is the iPhone
  app, the Android app or the web, and when its web build was made, so a copy of
  the iPhone app carrying an older web build is easy to spot. In the iPhone app
  it also says whether the page can see the app's own Pro and tab bar plugins,
  and the Xcode console logs when they are registered.
- **On/off settings are the system's switch** ("Show oil pattern" in the line
  visualizer, "Only these pins" in the spare filter), drawn by Safari as an iOS
  switch where it can.

## 0.47.0: The iPhone app, first rounds on a real phone (2026-10-19)

Found by running the iPhone app on a phone for the first time. In the iPhone app:

- **No white band behind the keyboard.** With the keyboard up, the page shrinks
  above it and the app's own view shows below, and that view was always the
  light theme's cream, so a dark page had a white strip behind the keys. The app
  now paints it the page's own background each time the keyboard opens.
- **The ball catalog scrolls smoothly.** Rows off the screen are no longer laid
  out or painted, a ball's silhouette leaves the page once its photo has faded
  in, photos decode off the main thread, and the next forty balls load a screen
  before the end of the list instead of when it is reached.
- **The edge swipe slides the screen away.** Swiping back from the left edge
  took the pushed screen off in one frame; it now leaves with the same slide as
  the back chevron.
- **The line visualiser stays on screen.** The lane began under the clock, where
  the label above the far peg was cut off and the pegs sat behind the buttons. It
  now starts below the status bar and the control row.
- **Sheets are easier to pull down.** The whole title bar, not just the small
  pill above it, drags a sheet closed, and the pill's strip is taller.
- **The tab bar is a floating capsule** with the active tab in a pill that slides
  between them, in the shape of iOS's own tab bar.
- **Privacy and terms open over the app**, in the phone's in-app browser with its
  own Done button, instead of sending the bowler to Safari.

And in every copy of the app:

- **The Bowling profile opens ready to fill in the first time**, in edit mode,
  and reads from then on until the pencil.
- **Restoring a backup lands on Home.** After a restore replaces everything, the
  app reloads onto the Home screen with every menu closed, not back on the
  Backup page it was restored from.

## 0.46.0: Headpin Pro in the iPhone app, and an app that feels like one (2026-10-18)

Nothing changes on the web yet. In the iOS and Android apps, which are not in
the stores yet:

- **Headpin Pro can be bought in the iPhone app** (ADR-158): one purchase,
  US$9.99, through the App Store, with nothing about it leaving the phone. A
  deeper card offers it with the App Store's own price, and Settings shows it
  bought and carries Restore purchase. The Android app keeps everything open
  until it can sell Pro too.
- **A headpin.app link opens in the app when it is installed** (ADR-159), on the
  same line, layout or guide, once headpin.app vouches for the apps.
- **The pin deck taps back** (ADR-160): a light tap for each pin, a firmer one
  for a ball, and a cheer for a strike or a spare. The app no longer rubber-bands
  or pinch-zooms like a page.
- **The apps have Headpin's icon and launch screen**, the pin on felt, instead
  of the placeholder they were built with.
- **The iPhone app is iPhone only for now,** with the manifests the App Store
  asks for.

## 0.45.2: The phone apps, walked on a simulator and an emulator (2026-10-18)

**The line visualizer's buttons clear the status bar.** On an iPhone with the
app installed to the Home Screen, Close, Share and the view switch sat under the
clock and battery, where a tap reaches the phone rather than the app.

In the iOS and Android apps, which no bowler has yet:

- **Save a backup opens the phone's share sheet** (ADR-156), to save the file
  to Files, Drive or iCloud or send it on, where Android's web view would have
  dropped the download. Share cards, and links to lines,
  layouts and guides, leave the same way.
- **Backup & restore no longer warns that "this browser" may clear your
  scores**, or asks you to install the app you are in.
- **The left-edge swipe on iPhone steps back one screen** (ADR-157). WebKit's
  own swipe passed over every screen Headpin opens and moved nothing.

Both apps now have a walk that taps through them on a real iOS simulator and
Android emulator in CI: first run, the catalogs and their photos, adding a ball,
scoring a 258, history, stats, patterns, the line and layout tools, a backup,
back, and a relaunch that keeps everything.

## 0.45.1: The phone apps' first builds (2026-10-18)

Nothing a bowler sees on the web changes. The repository now builds the iOS and
Android apps, the same app inside Capacitor (ADR-155): `npm run build:ios`, then
Xcode, or `npm run build:android`, then Android Studio. Each carries about 2 MB
rather than the site's 113 MB, since ball photos and pattern sheets load from
headpin.app, and works offline from the ball and pattern catalogs built into
it, refreshing them from headpin.app whenever it has a connection. A line, layout or guide shared from it links to headpin.app.

The pattern catalog no longer applies a file older than the one it last applied,
which an offline launch of the app could otherwise do, putting back a load table
the catalog has since corrected. headpin.app lets the app read the catalogs
across origins.

## 0.45.0: The tip jar goes, and Headpin Pro is on its way (2026-10-17)

**A lane view you can only look at says so.** A shot's line under the info
button reads "Drag the lane to tilt", not "Drag a point to move it", since it
has no points to drag.

**Buy me a coffee is gone from Settings.** Headpin will earn from Headpin Pro,
one purchase in the iOS app, rather than from tips or shop links (ADR-154). The
privacy page loses its words about retailer links, and the app sends two usage
counts instead of three.

**The landing page opens the app at headpin.app/app.** Guides and shared lines
and layouts open there too. headpin.app/score still works, with every feature,
and a home screen app installed from it keeps opening it.

**Nothing is locked yet.** The Pro parts of Stats and the Alley report know how
to show themselves as a preview, and the line sandbox and the layout lab know
how to open read-only, but every one stays open until the app is in the App
Store. The plan, with which features are free and which are Pro, is in
`docs/PRO-LAUNCH.md`.

## 0.44.1: Two slow tests stop failing under load (2026-10-17)

Nothing a bowler sees changes. The check that every kept oil sheet matches its
name hashes about 57 MB, and a full coverage run on a cold checkout pushed it
past the 5 s test timeout; it now has 30 s, and still checks every sheet. The
Home test for the Alley report tile already waits for the tile's line (it read
the text before it rendered, under load).

## 0.44.0: Every point on the Stats chart opens its games (2026-10-17)

**A night on the Stats chart names its oil pattern.** Tap a point, by session,
and the card under the chart reads "League · 4 games · 2019 PBA Bear 41".

**By game, a point opens the nights behind it.** Tap a point, then its card,
and a list shows every session that game was bowled in, newest first, with the
whole night's scores and that game picked out. Tap a session to open it on that
game. The card used to narrow Stats to that game number; the filter still does.

## 0.43.0: A shared line shows the lane (2026-10-17)

**The line share card draws the lane.** The ball's path from laydown to the
pins, the arrows, the breakpoint and the finish, and the pattern's oil with
where the ball leaves it, with each number named beside it. A spare card names
its leave and shows only those pins standing. It used to be three numbers over
an empty panel.

## 0.42.0: A night leads with its average (2026-10-17)

**The average is the big number** on a session's share picture and on each
History row. The series moves beside the game count: "7 game series" on the
picture, "7 games · 1283 series" in History.

**Fixed:** a share picture of a night with more than six games left the rest
out. Every game now gets a box, on a second row when there are more than six.

## 0.41.1: The strike ball carries from its own lane (2026-10-17)

**Fixed:** on a pair, a frame's first ball opens with the ball, line and notes
of the previous frame on the same lane. It used to take the ball just thrown on
the other lane, with that lane's line, or with no line at all when that ball
had none. A different ball on the other lane now stays on that lane. In game 1,
frame 2 still opens with frame 1's ball and line.

## 0.41.0: An easier first night (2026-10-16)

**A new bowler gets one button: Start scoring.** It goes straight to the pin
deck, with no form and no lanes sheet in the way, and the alley and lanes can
be added any time from the session. Once you have a session, the floating
button says "Start session" instead of showing a bare plus.

**Home shows one reminder at a time,** and none before your first session. It
no longer asks for your balls twice.

**"Save this as your line" only appears when you entered a line.** Keeping
score alone, it stays out of the way.

**Home says what things are for.** An empty Spare lines, Lane notes or Alley
report tile says what it holds, and each tool has a line saying what it does.

**A Start here guide** explains scoring a shot, sessions and games, stance,
target and slide boards, spare lines, and keeping your scores safe.

**Smaller things:** Spare lines explains itself until you save one. The empty
Alley report says what it needs and can start a session. History and Stats
hide their filter and share until there is something to filter. An oil pattern
row opens its sheet, and Edit pattern is at the foot of the sheet. The ball
form no longer marks its name with an asterisk.

**Fixed:** a session started from the Score tab's form is still open after a
reload. The address lost the session, so a reload landed on an empty Score tab.

## 0.40.1: Landing page pictures match the app again (2026-10-16)

**The screenshots on headpin.app show today's app.** The Stats picture still
showed the old tile grid from before the Stats tab was rebuilt, and the scorer,
Home and arsenal pictures were from an older bowler. All four are recaptured
from the current app, and the Stats picture's description says what it now
shows.

## 0.40.0: Every rate on the ball's row (2026-10-16)

**The Alley report's balls show every rate at a glance:** strike, after a
strike, splits and leaves made, in columns like the Stats Balls card, with how
many balls each one has behind it. An All balls row at the top is what each
ball is read against. A ball now counts as too few under 10 balls, not 30.

## 0.39.0: Where each line was thrown (2026-10-16)

**The Alley report's best lines and last session name the alley and oil
pattern** they were thrown on. The lines by ball list is gone.

**Estimates read as estimates.** Each one has a tilde ("~204"), and the
heading reads "Actual overall average". An opened ball also shows how many of
its leaves you picked up, splits included, beside all your balls.

## 0.38.0: What you'd average with each ball (2026-10-15)

**The Alley report opens on your balls.** Each one shows what you'd average
with it at the alley, pattern, lane and game you pick, against your real
average there. Open a ball to see its strike rate, strike after a strike and
how many of its leaves are splits beside all your balls', and the leaves that
cost it most, with how often you make each. A ball with fewer than 30 first
balls there is shown but not ranked.

**The Alley report has a Game picker,** so game 1 and game 3 can be read apart.

## 0.37.0: Stats fits the phone without sideways scrolling (2026-10-15)

**The Balls card on Stats shows all five columns on a phone,** pocket, carry,
strike, first ball average and strike on strike, with no sideways swipe. The
numbers and headings are a little smaller, and a long ball name wraps onto a
second line instead of being cut off. The All balls sheet matches.

**The By game chart fits the card, like By session.** Every game slot is on
screen and labelled (G1, G2 and on), along with the high, the low and the
value of the dashed average line, all of which used to be a swipe away.

**The Alley report is a tile on Home,** beside spare lines and lane notes,
counting the alleys you have bowled at. Oil patterns moves down to Tools and
reference, next to the line visualizer.

## 0.36.0: Eighteen more PBA patterns and eleven more balls (2026-10-15)

**The oil pattern catalog goes from 46 to 64.** Every 2019 PBA animal and
Hall of Fame pattern is in: Cheetah 33, Wolf 32, Viper 36, Chameleon 39, Bear 41
and Dragon 45, plus the Earl Anthony, Dick Weber, Don Carter, Carmen Salvino,
Mark Roth, Mike Aulby, Chris Paul, Don Johnson, Marshall Holman, Billy Hardwick,
Johnny Petraglia and Del Ballard patterns. Each opens to Kegel's own sheet.

**The ball catalog goes from 821 to 832.** Track's Alias, Criterion Hybrid, Cypher
Pearl, Paragon Shadow and Kinetic Sapphire Ice, Storm's !Q Tour Sapphire and
!Q Tour Ruby, Hammer's Zero Mercy Tour, Radical's Evil Eye Pearl, and two spare
balls many bowlers own, Brunswick's TZone and Columbia 300's White Dot.

## 0.35.0: Twenty more balls and two PBA patterns (2026-10-15)

**The ball catalog goes from 801 to 821, each with a photo.** Storm's Code X,
Axiom and Axiom Pearl, Roto Grip's Hot Cell, Nuclear Cell, Hyped Hybrid and Hyped
Pearl, 900 Global's Honey Badger Revival and Intensity and Burner Solid, Hammer's
Anger and Black Widow Viz-A-Ball, Ebonite's Maxim and Game Breaker 3, Pyramid's
Pathogen Plague and Pathogen Plague Pearl, DV8's Wicked Collision, Radical's
ZigZag and ZigZag Solid, and Track's Kinetic Obsidian. These are balls bowlers
still own, ask about and compare against.

**Two Professional Bowlers Association (PBA) patterns.** The 2019 PBA Shark 48
and Scorpion 42, both from Kegel's own sheets, which you can open from the
pattern. They are two of the patterns most often seen on TV, and the catalog now
has 46.

## 0.34.0: Ask for a ball or an oil pattern we don't have (2026-10-15)

**If a search finds nothing, you can ask for it.** Search the ball catalog, the
catalog picker in the ball editor, or your oil patterns for something that isn't
there, and the empty result now offers "Request this ball" or "Request this
pattern". It opens an email to us with what you searched for already filled in,
and a few lines to say which ball or where the pattern sheet is. There's also a
quiet "Request a ball" or "Request a pattern" row at the end of each list.

A search that finds nothing in your oil patterns used to say "No oil patterns
yet", and one in the ball catalog showed an empty box. Both now say nothing
matches, and when it's only the filters that hid everything, they offer to clear
them instead of asking for a request.

## 0.33.0: Dare Devil and Badger join the catalog (2026-10-15)

**Two more balls, each with a photo.** Roto Grip's Dare Devil (2016, Madcap
core, Amped pearl cover) and 900 Global's Badger (2018, Lacerate core, S71
hybrid cover) are in, with their per-weight RG and differential. The catalog is
now 801 balls, and 800 of them have a photo; only Storm's PhysiX Burst, which
has no spec page, still shows the placeholder.

## 0.32.1: Your arsenal shows the catalog's current photo (2026-10-13)

**A ball in your arsenal no longer keeps an old photo after the catalog's is
fixed.** Each ball kept the photo it had when you linked it, so Pyramid Path
showed its old white-rimmed picture in the arsenal while the catalog showed the
cleaned one. The app now brings every linked ball's photo up to date when it
starts, with or without signal.

## 0.32.0: 281 more balls, and a photo on almost every ball (2026-10-13)

**The catalog goes from 518 balls to 799.** Every ball approved from 2022 to
2024 that has a spec page is in, 278 of them, across all twelve brands: Storm's
!Q Tour colours, Code, DNA, Ghost Lock and Marvel lines, Roto Grip's Hustle
specials, Attention and RST, the 900 Global Zen and Reality families, Hammer's
Black Widow and Envy lines, and more from Brunswick, Ebonite, Radical, DV8 and
Columbia 300. The AstroPhysiX, the AstroPhysiX II and the Hustle Glow are in
too.

**Photos for the balls that had none.** Road Warrior, Equinox, Ion Pro,
Typhoon, Phaze V and 33 more older balls now show their photo, as does every
new ball. 798 of the 799 have one.

**Search finds a ball however you space it.** "astro physix" finds the
AstroPhysiX and "hyroad" finds the Hy-Road, in the catalog and when linking a
ball in your arsenal.

## 0.31.0: A ball opens read until the pencil (2026-10-13)

**Tapping a ball in your arsenal no longer puts its fields under your thumb.**
The ball's sheet now opens showing its name, weight, layout and catalog link as
text. Tap the pencil in the top right to edit, and the tick saves, the same as
a spare line or your Bowling profile. Adding a ball still opens straight on the
fields. Retire and Delete stay where they were.

**A pattern's lane sits in the middle of the screen.** The drawing under Oil
on the lane used to lean right, pushed over by the feet scale on its left. It
now keeps a matching margin on the right, so the lane is centred. It also
carries the grid a printed sheet does, a line on every board (heavier every
five) and one across every 5 feet, and shows the arrows where they sit on a
real lane, from 12 ft at the outside to 16 ft in the middle.

**Oil patterns are typed, with suggestions.** Every place you choose a pattern
(starting or editing a session, the History filters, the Alley report and the
line visualizer) is now a text field like Alley and Description. Tap it for the
list, type a few letters of any part of the name to narrow it, and tap one. In
a session, a name that is not one of your patterns yet is added as a new
pattern when you save.

**Closing the visualizer from a pattern comes back to that pattern.** Opening
the line visualizer from a pattern's page and then tapping X used to land on
the pattern list, one screen further back than you came from.

**No doubled patterns on a first launch.** Starting the app for the first time
could add every catalog pattern twice until the next launch tidied them up.

## 0.30.0: Boardwalk V2 and Arsenic (2026-10-13)

**Two more Kegel patterns, 44 in all.** Boardwalk V2 and Arsenic open with a
drop of oil laid at the foul line before the machine starts down the lane. The
catalog could not hold that, so they were left out of 0.29.0. They are in now,
each with the volume and ratio its own sheet prints (Boardwalk V2 14.9 mL
forward and 2.16:1, Arsenic 16.55 mL forward and 1.36:1).

A pattern with a drop like that cannot be restored from a backup by an older
build, so update before restoring a backup made on this one.

## 0.29.0: Thirty-four more Kegel patterns (2026-10-13)

**The patterns a house actually runs, plus the rest of Kegel's named series.**
The catalog goes from 8 patterns to 42, each opening on its lane picture with
its load table and carrying Kegel's original sheet.

- **House shots:** Easy Street V2, Main Street V2, Wall Street V2 and Stone
  Street (ratios from 10 to 12.5).
- **Sport and moderate:** Beaten Path V2, Broadway V2, Dead Man's Curve V2,
  Highway To Hell V2, Middle Road V2, Route 66 V2, Winding Road V2, Abbey Road,
  Autobahn, Bourbon Street, Sunset Strip and Turnpike.
- **Element series:** Carbon, Helium, Krypton, Lithium, Neon, Plutonium,
  Radium and Titanium, joining Chromium, Mercury and Tungsten.
- **Landmark series:** Alcatraz, Chichen Itza, Eiffel Tower, Gateway Arch, Great
  Wall of China, Red Square, Sphinx, Statue of Liberty, Taj Mahal and Tower of
  Pisa, joining Big Ben and Stonehenge.

Boardwalk V2 and Arsenic are not among them yet: each sheet opens with a drop
laid at the foul line, a pass with no length, which the load table cannot hold.

## 0.28.1: Sideways lists stop at their ends (2026-10-13)

**No more bounce when you scroll sideways.** The Balls card, every ball on the
All balls sheet (its columns, its by-game table and its leaves), the leaves
along each spare line, the chip rows and the zoomed pattern sheet now stop
dead at their ends instead of springing past them. On the Balls card the ball
names stay put while only the numbers move.

**A pressed ball row lights up all the way across.** Tapping a ball on the
Balls card no longer leaves a dark block behind its name.

## 0.28.0: Spare lines that follow your moves, and a whole row edited at once (2026-10-12)

**Move once, and every leave on that line follows.** If you move for the 6 and
later leave the 6-10, which is saved on the same line, the scorer opens the
6-10 on where you just shot the 6. Leaves saved on a different line keep their
own.

**Your last session at the house comes back.** The first time you face a leave
in a session, the scorer opens on the line you last shot it with at the same
alley on the same oil pattern, before falling back to your saved line.

**Edit a whole row on Spare lines.** Tap the line at the top of a row to change
it, or the strike ball move, for every leave on that row in one go (ADR-140).

## 0.27.0: Stats by game, and more on each ball (2026-10-12)

**See how your nights go, game by game.** The chart on the Stats tab has a By
session / By game switch. By game puts every first game against every second
game and so on, for any stat on the picker (average, strike, spare, pocket,
carry, first ball, strike on strike, max consecutive strikes), so you can see
whether you start slow or fade late. Tap a game to narrow every stat to it.

**Each ball shows its first ball average and strike on strike.** Both are new
columns on the Balls card and on every ball's row and game table under All
balls (ADR-139).

**The ball columns scroll sideways.** On the Balls card and under All balls,
swipe the numbers left to see the rest; the ball's name stays put.

**Every ball on the Balls card.** The card used to stop at five; now it lists
them all and scrolls inside the card, like the leaves do.

**Up to 15 leaves on the Spares card, even in one session.** A leave no longer
needs to have been left three times to show up, so a single session's card
fills in. They are still ordered by how often you left them.

**More of your stats on the first screen.** The Last 10 / 3 months / All
switch moved up into the header beside the filter and share buttons, and the
average card is about half as tall, with High, Low and Games next to the
average instead of under it.

## 0.26.0: Photos for 265 of the newest balls (2026-10-12)

**Most of the balls added recently now have their picture.** 265 of the balls
from the last two updates, the Brunswick family (Hammer, Brunswick, Ebonite,
Radical, DV8, Columbia 300, Track) among them and the new Storm, Roto Grip,
900 Global and MOTIV ones too, show their own photo in the catalog list, the
ball's page, the ball picker and Stats instead of the brand placeholder. Every
photo was checked by eye against a dark and a light background. 38 older balls
still show the placeholder (ADR-138).

## 0.25.0: 206 more balls, and a release month on nearly every ball (2026-10-12)

**The catalog is now 518 balls.** 206 new ones, read straight from the spec
pages this time, and mostly from 2025 and 2026: more Hammer (Black Widow Toxin,
Zero Mercy, Gauntlet, Hammerhead), Brunswick (Alert, Crown Victory, Infinity
Quest, Fury), Ebonite (The One and Pivot lines, Spartan, Wolf Blaze), Radical
(Deep Impact, No Doubt, Intel, Guru Oracle), DV8 (Dark Side, Double Trouble,
Heckler, Mantra), Columbia 300 and Roto Grip (Attention, Hustle, Gem), plus
Storm, 900 Global and MOTIV. The new balls still show the brand placeholder
until their photos are added.

**Release month, filled in.** 117 balls that showed no date now show their
release month, mostly MOTIV's retired balls, whose own pages never carried
one. Seventeen still have none.

**More detail on the balls added last time.** Their core names, finishes and
weight-by-weight specs are filled in, and their coverstock names are the full
ones, so more of them fall under the Solid, Pearl and Hybrid filter
(ADR-137).

## 0.24.1: One drawing of the oil (2026-10-12)

**One drawing of the oil.** A pattern's page now shows the oil once, as the
lane drawing. The bar graph of oil per board below it repeated the same
picture and is gone.

## 0.24.0: Chromium 6742's original sheet, the lane on the pattern page, and pinch to zoom a sheet (2026-10-12)

**Chromium 6742's sheet, in the app.** Chromium 6742 now opens its original
Kegel sheet from "Original pattern sheet", like the other catalog patterns
(ADR-136).

**The lane, as the sheet draws it.** A pattern's page now draws the lane the
way a Kegel sheet does: boards across, feet up from the foul line, darker where
there is more oil, with a line and a label where the oil ends. The stretch the
machine only buffs shows as a lighter wash, so the drawing reaches the pattern
distance. It is squeezed to fit a phone rather than drawn to scale.

**Pinch to zoom a sheet.** Pinching a pattern sheet on an iPhone zoomed the
whole app and slid the sheet aside, showing the pattern screen behind it. A
pinch now zooms the sheet itself, up to five times, around your fingers. A tap
still zooms in and back out.

## 0.23.0: A pattern's original sheet, in the app, with Tungsten and Pesta Sukan 2026 (2026-10-12)

**The original sheet, in the app.** Big Ben, Mercury 4940, Stonehenge,
Tungsten and Pesta Sukan 2026 now open their original Kegel sheet right in the
app from "Original pattern sheet". Tap the sheet to zoom in on the load table, and tap again to
zoom back out. The PDF itself is one tap away for printing or sharing. A sheet
downloads only when you first open it, and opens offline after that. Catalog
patterns no longer link out to the league or federation site they were
published on, since those links tend to vanish after a season (ADR-136).

**Two more patterns.** Tungsten (39 ft, 25.6 mL, 6.25:1) and Pesta Sukan 2026
(46 ft, 29.05 mL, 3.68:1) join the catalog.

**Track zones as the sheet prints them.** The seven zone ratios sit in one row,
left to right across the lane with the middle at 1.00, as plain numbers.

**Length under the name.** In the oil pattern list the length now leads the
line under each name, in the theme colour, so the names line up.

## 0.22.0: Brunswick, Hammer and the rest of the Brunswick family join the catalog, with 62 more balls (2026-10-11)

**Seven new brands.** The catalog now has Brunswick, Hammer, Ebonite, Track,
Radical, DV8 and Columbia 300 next to Storm, Roto Grip, 900 Global and MOTIV,
and the brand filter lists every brand that has a ball in it.

**62 more balls**, recent releases and long-running favourites first: the
Black Widow 2.0 and 3.0 family, the Effect and Scorpion lines and the Purple
Pearl Urethane 78D from Hammer; Brunswick's Combat line; Track's Theorem line;
Storm's Phaze III, Phaze 4, Phaze A.I., Nova, Super Nova and Hy-Road
generations, Lock, Marvel Pearl, PhysiX and !Q Tour Emerald; Roto Grip's
Rockstar, Hustle, Idol, Optimum Idol and X-Cell; 900 Global's
Portal, Cove, Ember and Vengeance; and more. Every one has RG and
differential that two sites agree on and a second check confirmed. The new
balls show the brand placeholder until their photos are added (ADR-135).

**Cleaner photos.** The Jackal Scar and Jackal Fury no longer sit on a white
square, and the Pyramid Path loses the white edge and the shadow it showed on
one side. The Path also comes in five more colours: Hot Pink/Lime,
Pink/Teal/Blue, Orange/Black, Pink/Yellow/Black and Black/Silver.

## 0.21.0: The catalog says the month a ball came out (2026-10-11)

**Release month in the catalog.** A catalog ball now says when it came out to
the month, "Mar 2024" rather than "2024", in the list and on its page. Newest
first sorts by that month, so this year's balls are in launch order. A ball
whose maker only ever gave the year still shows the year alone: 29 of them
had been stored as 1 January, which would have read as a January launch, and
they now say just the year (ADR-134).

## 0.20.0: Retire a ball and keep its history (2026-10-11)

**Retire a ball you no longer throw.** Open the ball in your arsenal and tap
Retire ball. It leaves the ball picker, the spare ball choice and Home, and
every shot you threw with it keeps its name and picture in History and Stats.
Retired balls wait under Show retired at the bottom of the arsenal, and Bring
back puts one in the bag again. Deleting a ball still removes its name from
your shots, and now says so with a pointer to Retire.

## 0.19.3: Ball photos show up straight away, and a strike ball move picks the strike ball (2026-10-11)

**Your arsenal's photos are kept on the phone.** The app now saves every ball
in your arsenal's photo when it opens, so the arsenal, the ball picker, the
scorer and Stats show them at once instead of after a second or two on a slow
connection. Catalog photos you have seen are kept for a month rather than
fetched again each time.

**A strike ball move picks the strike ball.** At a leave whose only saved
answer is a strike ball move, the scorer now opens on the strike ball you just
threw, with its line moved, instead of the spare ball. Switching to the
spare ball there no longer fills in the strike ball's boards: it shows your
last spare ball line at that leave this session, or an empty box. A leave with
a spare ball line still opens on the spare ball.

**Spare lines asks about a leave only once it is a habit.** The "You leave
this most often" card waits until a leave has come up at least three times,
so a leave you have seen once or twice no longer asks for a line.

## 0.19.2: All balls and All leaves say what they count in the title bar (2026-10-10)

**What a sheet is counting is under its title.** On All balls and All leaves,
the title sits beside the close button with your Stats filters and range under
it. It stays put as you scroll.

**Every ball on All balls names its own rates.** Pocket, Carry and Strike sit
over each ball's numbers, so nothing is pinned over the list any more.

**The filter count on History and Stats is whole again.** The badge on the
filter button was cut off at the top, number and all.

## 0.19.1: The Spares card lists the leaves you leave most, and the sheets keep their header (2026-10-10)

**The Spares card lists the leaves you leave most**, made or not, starting with
the most frequent. Only leaves you've left 3 or more times are on the card. The
rest are under All leaves. It no longer says "Missed most".

**All balls and All leaves keep their header on screen.** What the sheet is
counting, the column names on All balls and the filters on All leaves stay at
the top as you scroll. On All balls the column names no longer overlap the
ball scrolling under them.

## 0.19.0: 3 months instead of Season, and the chart says what it counts (2026-10-10)

**Season is now 3 months.** The middle choice at the top of Stats keeps the
last 90 days. Season started on 1 August, which nothing on screen said.

**The chart always says what it's showing.** One short line under the chips
says what the picked stat counts. The info button is gone.

**Best streak is now Max consecutive strikes**, and it's the last choice on the
chart.

**Balls show pocket, carry and strike on every row.** The card lists your top
five by strike rate. All balls opens every ball with its full detail, starting
at the one you tapped.

**The Spares card lists every leave you've missed**, two rows at a time, with
the rest a scroll away inside the card.

**All leaves has the Spare lines filters**, and they're shared: a filter set on
one is set on the other.

**All balls and All leaves say what they're counting**: your Stats filters and
range, at the top.

## 0.18.0: Stats leads with your average (2026-10-09)

**Stats opens on one number.** Your average is large at the top, with High, Low
and Games under it. Once you have ten sessions it also says how your last five
went against it.

**Choose how far back to read.** Last 10, Season or All, at the top of Stats.
The season starts on 1 August. A shared stats card names the one you picked.

**The chart picker is a row of chips** on the chart itself. Tapping a number
no longer changes the chart. The dashed line is now the same average as the
headline: it used to average the nights, so a three-game night counted as much
as a six-game one.

**First ball, spares and balls each have a card.** Pocket, carry and strike
read as one chain. The spares card names the three makeable leaves you miss
most, with every leave behind All leaves. Balls are ranked by strike rate, with
pocket and carry a tap away.

## 0.15.1: The Bowling profile reads as plain values until you edit (2026-10-09)

**The Bowling profile no longer looks editable all the time.** Hand, grip, PAP,
release offset and drift show as plain values, the drift zones as sentences.
The pencil turns them into controls and the tick saves them.

## 0.17.0: A spare ball starts from your strike ball's move (2026-10-09)

**Swapping between your spare ball and your strike ball swaps the line.** At a
leave, the spare ball opens on that leave's spare line. If the leave has none, it
opens on the strike ball you just threw, on the line you threw it, moved by the
leave's strike ball move. Pick the strike ball and you get the strike ball move;
pick the spare ball again and the spare line is back. Strike balls already
remembered their own lines at a full rack, and still do.

**The line on a leave is called Spare ball line.** It used to say Shooting line.

**A leave with both answers is on both rows.** On Spare lines, a leave that has a
spare ball line and a strike ball move shows up under the line and under the
move, so you find each where you look for it. The move is no longer repeated on
the tile. The move row is headed Strike ball and reads on one line, grey names
and white values, like the spare ball line.

## 0.16.0: The Alley report moves to Home, and the line picture goes behind an info button (2026-10-09)

**The Alley report is in Tools and reference on Home.** It no longer sits in the
middle of Stats.

**Starting a session at an alley you know offers it.** Once the alley you type
is one you have bowled at, See your lines here opens the report on that alley.

**The picture of the line fields is behind an info button.** On the Bowling
profile it sat on the page and looked like fields you could type in. Release
offset and Drift now have an info button that opens a short explanation with the
picture set on a tinted mat, captioned as a picture.

**Values on the Bowling profile are in the accent colour.** Hand, grip, PAP and
release offset read as the answer under each heading rather than as more grey
text.

## 0.15.0: Spare lines by line, a quieter ball form, an Alley report that leads with answers (2026-10-08)

**Spare lines are rows of lines.** Each row is one line you throw, and the
leaves you answer with it sit beside it, scrolling sideways. Every leave shows
how often you left it and how often you made it, and the leaves you leave most
come first. The rows are ordered the same way, so what comes up most is on top
for both hands. Leaves with no line yet are the last row. The tiles that stacked
leaves sharing a line are gone.

**Filter spare lines by pins.** Pins opens a deck: pick the pins you are looking
for and see every leave that has them, or only that exact leave.

**The spare ball is chosen on the spare lines screen.** A row at the top shows
it and changes it. The Spare ball switch is gone from the ball form.

**The two hints at the top can be waved away.** Both now say Add and have an X.
Add opens that leave to change before saving, with the suggested line filled in.
The X puts the hint away for two weeks, for that leave only.

**The ball form is shorter.** Display name and Weight share a row, the weight
list is just numbers in lb, Notes and "Read this ball in my default notation" are
gone, and the layout button says Add layout. Catalog specs wrap instead of being
cut off.

**The Bowling profile is read until you tap the pencil.** Hand, grip, PAP,
release offset and drift only change after the pencil, and are saved by the tick.
Leaving without the tick drops the changes.

**The Alley report leads with answers.** Best lines here and the last session
come first, balls open to their lines, and line changes sit behind one row.

**Appearance is just Appearance.**

## 0.14.0: Letting go of a catalog link is done in the catalog (2026-10-08)

**No Change or Unlink buttons on the ball form.** Tap the linked ball and the
catalog opens with that ball first and ticked. Tap another ball to switch to it,
or tap the ticked one again to let go. Nothing is lost by it: the form is a
draft until you save, and the name, weight and layout stay as they were.

**Letting go of a link now sticks.** Unlinking on an edited ball used to come
back as soon as you saved, because the save kept the old link.

## 0.13.0: Faster first opens, a popover for catalog filters, a simpler profile page (2026-10-08)

**Layouts and the lane view open straight away.** The first tap on a screen not
opened before used to do nothing for a moment. The screen now opens at once with
a spinner, and Layouts and the lane view are fetched in the background so the
tap usually opens straight onto them.

**The catalog filters are a popover.** They open over the list, under the
Filters button, instead of pushing every ball down, and a tap outside puts them
away.

**Tools and reference lose their sentences.** Layouts, Line visualizer, Ball
catalog and Guides are labels alone.

**The Bowling profile page says what matters under each heading, with a
picture.** The "Your bowling profile" guide and its "Why it matters" link are
gone. Hand says that switching flips every board and saved sessions keep theirs.
Release offset and drift say what they count, and a picture of the scorer's
stance, target, slide and laydown shows where they come from.

## 0.12.0: Settings and Stats tidy-up, shareable guides, a tidier landing page (2026-10-08)

**Strike on strike, and your best streak.** Stats shows how often a strike was
followed by another, and the most strikes you have strung together in one game.
Tap either to chart it by session. Stats is regrouped: scores, then strikes,
then spares and the first ball.

**High and low are two tiles.** They used to share one tile as two stacked
scores with no name, and sat higher than every tile beside them.

**Settings leads with Backup & restore.** It sits alone at the top, in the
accent colour, because the games live on your phone and nowhere else.

**Your name is a profile chip.** The first letter of your name and the name sit
beside the Settings title. Tap it to change the name. The Name row is gone.

**One Bowling profile page.** Hand and grip joined PAP, release offset and
drift. The Settings row shows your hand and grip instead of the PAP. The group
is called Your bowling.

**Support is above Appearance, which is last.** Send feedback and Privacy and
terms lose their sentences, and Buy me a coffee says "Thanks for your support!"
and opens the new link. Spare lines reads "Pre-fill spare lines during score
entry" and Lane notes reads "How each lane plays at each alley".

**Lane options lose two sentences.** The notes under Bowling hand and Oil
pattern are gone; the controls say what they do.

**A shared layout always faces forward.** The picture on the share card is the
ball as it first opens, not wherever you had turned it to.

**Share a guide.** Every guide has a share button. Pasted into a chat, the link
shows the guide's title, its one-line summary and a card. Opening it takes you
into the app on that guide, and back goes to the list of guides. Where there is
no share sheet, the link is copied.

**Guides read more like a person wrote them.** All five are rewritten with
shorter paragraphs and plainer words, and "take it to the counter" is gone. The
facts and sources are unchanged.

**The landing page shows the app.** It says "The best way to keep score." and
"Free. Works offline.", then shows four screens: scoring, your line over an oil
pattern, a layout drawn on the ball, and Stats. The category chip, the row of
feature chips, the six-card feature grid and the filler sentences are gone.

## 0.11.0: Pocket leaves need no spare line (2026-10-08)

**A leave with the 1 and 5 standing is a pocket shot.** After a gutter, a
whiffed 7 or 10, a 1-2-3-5 or a 1-3-5, the next ball opens with the strike ball
you just threw and its line, not your spare ball.

**The spare lines screen leaves them out.** These leaves are no longer listed,
suggested or asked for, and you are not offered to save a line for one after
you shoot it. A line you saved for one before is hidden, not deleted.

## 0.10.0: The Alley report reads your lines (2026-10-08)

**The Alley report shows what each line did.** Pick an alley, and a pattern or
a lane if you want. Every ball lists the lines you threw it on, with the pocket
hits and strikes on each as counts, like "7 of 10".

**Line changes come first.** When you played two lines with one ball in a
session, the report puts them side by side: "4 to 6, then 4 to 7", with the
strikes and pocket hits on each.

**Tap a line to see its shots.** A line opens to its strikes, pocket hits and
carry, what it left, and every shot in order with your note. Tap a shot to open
that game.

**Stats is shorter.** The "Game by game" and "Open frames" rows are hidden for
now, and the Alley report no longer shows the old callouts.

## 0.9.1: Long screen titles truncate (2026-10-07)

**Long titles end in an ellipsis.** A long pattern name no longer runs under the
back and trailing buttons in a screen's header.

## 0.9.0: Pattern filters in a sheet, and a length slider (2026-10-07)

**Pattern filters moved into a sheet.** A filter button beside the search box
opens it. The button lights up with a count while anything is applied.

**Length is a range.** The Short, Medium and Long chips are gone. A two-handled
slider sets the shortest and longest pattern to show, in feet.

**Sport, Challenge and Recreation can be combined.** Pick any mix of them, and
they moved into the filter sheet too.

**Lengths read "(42 ft)".** The prefix in front of every pattern name now says
feet.

**A quieter oil pattern form.** The notes under the length and pattern sheet
link fields are gone, and the length label reads "Length (ft)".

## 0.8.0: Oil patterns by length, and a pattern opens as its own screen (2026-10-07)

**Patterns show their length first.** Every pattern reads "(42) Chromium 6742"
in the list, the catalog and both pattern pickers (the session form and the
line visualizer).

**Filter patterns by length.** Short (37 ft and under), Medium and Long (43 ft
and over) sit under the play style filters. The filters in the catalog picker
now filter it too; before, they did nothing there.

**A pattern's details slide in like any other screen,** with a back button.
The line visualizer is the icon at the top right, in place of the X and the
button in the body.

**The original pattern sheet stays one tap away** after a pattern is linked to
the catalog, on its details screen and in the editor.

**The pattern editor is quieter.** The load table is labelled with the
pattern's name, and the line about passes is gone.

## 0.7.0: Arsenal, spare lines and lane notes in Settings (2026-10-07)

**Settings has three new rows under Bowler.** Arsenal, Spare lines and Lane
notes open the same screens as on Home, so you can reach them from either
place.

## 0.6.3: Guides without the green boxes, and zooming a guide covers the screen (2026-10-07)

**The shaded green notes are gone from the guides.** Each article ended on a
boxed "one line to remember", and they read as filler. The articles now end on
their last section.

**Pinch-zooming a pushed screen no longer shows the screen under it.** On an
iPhone, zooming into a guide showed the screen it was opened from below the
article. A screen pushed over the app now moves with the app when the page is
zoomed.

## 0.6.2: Usage counts are on (2026-10-07)

**The three anonymous counts now send** (a session started, a game finished, a
retailer link tapped; ADR-120), to Umami from headpin.app only.

**The landing page counts its visits with Umami too**, including which ad or
link a visit came from, so each ad's traffic can be told apart. No cookies, and
the privacy page says so (ADR-121).

## 0.6.1: Plainer words across the app, the site and the ads (2026-10-06)

**A copy pass for things that read as written by a machine.** Section labels
like "How it works" and "And more" are gone from headpin.app, and so are the
lines that sell by saying what Headpin is not ("Built for league night, not
for a spreadsheet") or stack three fragments ("Free. No sign up. Works with no
signal."). In the app, the install banner says plainly that a browser may
delete your scores after a week away, the feedback prompt and the lane note
prompts read like a person asking, and a few confirm dialogs say what will
happen instead of ending on a flourish. The privacy page says "I" where it
explains why the counts exist.

**Contractions are allowed.** The house rule against "you're" and "it's" is
lifted (`docs/DESIGN-LANGUAGE.md`, section 8), along with a short note on the
patterns this pass removed.

**The ads are built from the app.** `npm run ads:record` records the launch
videos from the real app in a 1080 by 1920 frame with captions and an end
card, and `npm run ads:stills` renders the still ads from the landing page
screenshots. The first batch is kept in `marketing/ads/2026-10/`.

## 0.6.0: A new landing page, and groundwork for retailer links on catalog balls (2026-10-06)

**headpin.app is rebuilt for a phone.** It opens on the lane at night, with the
ball's path drawing itself down the lane beside the scorer, and one Open
Headpin button. Below it, five steps walk through the app with new
screenshots of the current screens (the scorer, the lane, stats, the arsenal
and Home), then a grid of what else it keeps, then how to put it on your home
screen on an iPhone and on Android. On a phone, an Open Headpin bar stays at
the bottom once the first button has scrolled away.

**Opened from Instagram, TikTok or Facebook?** The page says so, and says to
open it in Safari or Chrome: their built-in browsers cannot add Headpin to the
home screen, and scores kept there are not the ones Safari will open later.

**Anonymous usage counts, ready to switch on.** Once the Umami account exists,
the app counts three things: a session started (which number, and how many days
after your first), a game finished, and a retailer link tapped. Each carries
bands like "2" or "8 to 14 days", never a score, an alley or anything you typed,
and nothing is sent from anywhere but headpin.app. Counts made with no signal
wait on the phone until it reconnects. The privacy page lists exactly what goes
(ADR-120).

**The privacy and terms page explains affiliate links.** A catalog ball can now
carry a "Shop at BowlersMart" link with a line under it saying Headpin earns a
small commission on a purchase. It stays hidden until the affiliate program
accepts Headpin, so nothing changes in the app yet; the legal page already
describes it, and its terms now say Headpin is free to use (ADR-119).

## 0.5.2: Hand, grip and approach guide, a few more wording fixes (2026-10-06)

The grip paragraph no longer mentions the do-not-use band, and the PAP paragraph
now suggests asking your local pro shop to help measure it.

## 0.5.1: Two notes dropped from the hand, grip and approach guide (2026-10-06)

The two green note boxes in "Your hand, grip and approach" are gone: the one on
the motion reading and the one saying none of it is needed to keep score.
The rest of the guide is reworded in plainer language.

## 0.5.0: Settings regrouped, and drift zones set by dragging on the lane (2026-10-06)

**PAP, release and drift moves under Bowler**, next to your name and your hand
and grip, and the separate Advanced group is gone.

**Appearance joins Backup & restore** in a group now called App, the settings
about the app rather than the bowler.

**Hand and grip is just the two controls.** The paragraphs under Handedness and
Grip are gone; "Why it matters" still opens the guide.

**Drift zones are dragged, not typed.** On PAP, release and drift, drag either
edge on the approach picture to move where the outside and inside zones begin;
the "Ends at board" and "Starts at board" fields are gone, and so are the left
and right labels under the picture. Each zone's row now holds its name and its
drift on one line, with a sentence under it: "You drift 2 boards left when your
stance is on boards 1 to 14." The section is called Drift now.

**Shorter prose.** The PAP, release offset and drift descriptions are each a
line or two, and say what uses them.

**Your PAP on one line.** Over and up or down sit side by side when the screen
has room, and the second wraps underneath on a narrow phone or in the Layouts
page's half-width card.

**The layout lab is called Layouts**, on Home and in its title bar.

**Layout numbers is gone from Appearance.** The Layouts page and each ball's
form still switch between dual angle and Storm VLS.

## 0.4.1: The line adjusters centre on the fields they move (2026-10-06)

The nudge and move rows now sit level with the Stance and Target (or Slide and
Target) boxes you are typing in, centred on them, instead of stacking upward
from their bottom edge.

## 0.4.0: Foul and Undo move into More, Gutter goes, and the line adjusters stack over the deck (2026-10-06)

**More is a menu, with Foul and Undo in it.** The More button now lines up
with Strike and Next and opens a small menu instead of dropping two big
buttons into the column. Undo has left the Strike and Next row and lives in the
same menu, so the two buttons every ball uses get their width back.

**No more Gutter button.** Leave every pin standing on the deck and tap Next.
It still reads as a dash on the card.

**Undo says which ball it takes.** "This removes frame 2, ball 1 (9 pins) from
the card. To get it back, you will have to enter it again."

**The line adjusters stack over the pin deck.** The nudge and the 1-1, 1.5-1
and 2-1 moves are one row each, over the deck, instead of a grid over the
scorecard. Each In and Out flashes and its arrow kicks when tapped, so you can
see the press land. The Actual line's nudge sits in the same place.

## 0.3.0: Same-line spares side by side, strike moves say left or right and count as a line (2026-10-05)

**Leaves that share a line show side by side.** A stack used to be one tile
with a "1 of 2" count to flip through its pin decks, a card edge peeking out
underneath, and a taller tile than its neighbours. It is now one wider tile
with every leave's deck in a row, named underneath, over the one stance and
target they share. Tap a deck to open that leave. Tiles in a row are all the
same height.

**A strike ball move says which way.** The move used to read as a signed
number ("-2"), which meant a different side for each hand. It now reads "2
left" or "1.5 right", on the leave and on its tile, and the arrows either side
step it half a board that way. The move is no longer typed: the arrows were
already the only way to a move the other way on a phone.

**A leave answered by a strike ball move has a line.** A leave with only a
strike ball move saved (no stance or target) used to read "No line", sat under
"No line yet", and was asked for again as the leave you most often have no
line for. It now counts as having a line everywhere on the screen, and leaves
with the same move stack together.

**Borrow a strike ball move.** On a spare line, "Use another leave's line" now
offers leaves answered by a strike ball move as well, and copies the move
along with any boards. The picker in the scorer still offers boards only,
since a move needs your strike line to move off.

## 0.2.2: The session sheet rises without a bounce (2026-10-05)

**The session sheet no longer overshoots.** Opening it, the sheet shot up past
where it rests and then slid back down. It now rises once and stops. Every
other sheet and dialog also stops nudging the screen as it opens.

**The session sheet arrives with its handle and tabs.** On an iPhone the
frames and charts still rose on their own, over the scorer, and the handle and
the Sheet, Stats and Lanes bar only appeared once the slide ended. The sheet
now scrolls only once it has come to rest, so it slides up whole.

## 0.2.1: The session sheet slides up whole (2026-10-05)

**The session sheet arrives in one piece.** On an iPhone, opening the sheet
showed its frames or charts over the scorer for a moment, with no handle and
no Sheet, Stats and Lanes bar, and then the whole sheet appeared at once. It
now slides up as one panel, header and all.

## 0.2.0: Spare lines stack by line, the session sheet stays put (2026-10-05)

**Back from a session with its sheet up works.** The back arrow above the
session sheet used to close the sheet and leave an invisible copy of the
session over the screen underneath, so nothing answered a tap until the app
was reopened. It now leaves the session, and the sheet slides away with it.

**Share and Edit open over the session sheet.** They used to open behind it,
or close it first. The sheet stays where it was, and back closes the dialog
first, then the sheet.

**The session sheet changes tab only with its Sheet, Stats and Lanes
control.** A sideways swipe no longer switches tab.

**Opening a finished session is smoother.** The session slides in first, and
its sheet rises once it has, instead of both at once.

**Leaves thrown with the same line share a tile.** When two leaves have the
same stance and target, the spare lines screen shows them as one stacked tile
with a count ("1 of 3"). Tap the count to flip through the pin decks. Nothing
links them: change one leave's line and it leaves the stack by itself, copy a
line into a leave and it joins.

**The screen suggests a line to copy.** For a leave with no line that is
likely the same shot as one you have written down (the same front pin, one
pin apart, and a sleeper in both or neither, so 2-4-8 takes 2-4-5-8's line
but 2-4-5 does not), it offers "Use line". The X turns that suggestion down
for good.

**Filter chips.** Single pins, Sleepers, Baby splits, Has a line and No line
yet narrow the list. Chips of the same kind add together; the two kinds
combine, so Sleepers with No line yet is the sleepers still to write. All
clears them.

## A spare line opens to read, and Stats opens every leave (2026-10-05)

**Your name is set once on Home.** The greeting offers "Add your name" until
you give one, and is plain text after that. Change it in Settings.

**Stats shows the leaves you face most, and the rest behind View all.** Twelve
makeables, three washouts and nine splits, most-shot-at first. View all opens
the whole group in a sheet. Tap any leave, on the card or in the sheet, to see
its details and its saved line.

**A spare line opens to read.** The pencil in the sheet's bar starts editing
and turns into the tick that saves. The leave's record (converted, made over
chances, times left) sits beside the pin deck. The eye moved up beside the
Shooting line heading, as on the scorer, and the strike ball move steps with
the scorer's arrows instead of plus and minus. The title reads "Pin 7" for a
single pin and "2-4-5-8" for a combination. The notes field is off the sheet
for now; a note you already wrote is kept.

**Copy another leave's line.** While editing, the crosshair beside the eye
copies a saved line's boards onto this leave. It is a copy: changing either
line afterwards leaves the other alone.

**Spare lines are grouped** into makeables, washouts and splits, as on Stats,
and the screen asks for a line for the leave you face most that has none yet.

## The session sheet stops under the game chips (2026-10-05)

**The session sheet rises only to just under the game scores.** The header
above it (the alley, the date, the series total) is the same session, so it
stays on screen instead of being drawn again inside the sheet, and the sheet
no longer has its own header, game chips or close button. Drag it down, or use
the header, to put it away. While it is up, the game chips at the top are its
chips: on Stats they narrow the numbers to one game, elsewhere they scroll the
sheet to that game.

**A pencil in the scorer's header.** The first tap brings up the session
sheet; with the sheet up, the next tap opens the session's details to edit.

**A finished session opened from History lands on its stats.**

## Home opens on your profile (2026-10-05)

**Home greets you.** The top of Home is a short greeting that changes from
visit to visit ("Ready to roll", "Find the pocket"), with your name on the end
if you give one. Tap the greeting, or the Name row in Settings, to say what you
want to be called.

**Your arsenal shows its balls.** Beside the greeting and the app icon, the
arsenal shows the pictures of the balls you carry, two rows of four; a bigger
bag shows how many more in the last spot, and a tap opens the arsenal. Spare
lines, lane notes and oil patterns sit beside each other as three tiles under
it, and the My bowling heading is gone.

**Recent sessions are one sideways row of tiles**, each with the event, the
alley and the date, and the average leading in the accent color beside the
number of games ("213 AVG (4 GMS)"). The games and the lanes are in History,
one tap away under View all. The balls in the arsenal sit straight on the
page, with no square behind each one.

**The arsenal's layout button uses the layout lab's icon**, and the layout lab
opened from a ball shows that ball at the top: its picture, name, weight, core
and numbers, in place of the sentence that stood there.

## Home opens on its menus, empty sessions clean themselves up, and hand and grip get their own page (2026-10-04)

**A session you start and leave with nothing in it is deleted.** No alley, no
description, no pattern, no notes, no lanes and not one shot: leave the Score
tab, or close the app, and it no longer sits in History as an empty row.

**Home is shorter.** The Tonight card (the recent alley buttons, Start session
and the Last time line) is gone; the + button starts a session. Your things and
the tools now come first, with the recent sessions under them. The Start
session sheet no longer shows a Last time here card either.

**The Score tab's empty screen is headed Score**, to match the tab.


**Hand and grip moved one level down in Settings.** The Settings list shows a
single Hand and grip row that says what is set ("Right-handed · One-handed")
and opens a page with both choices. Switching hand mirrors every board in the
app, so it no longer sits on the list where a stray tap can flip it.

**Opening the lane view on a spare shot no longer moves your stance.** A saved
spare line fills in stance and target. The lane view used to put the ball's
laydown on the board it aims at (board 3 for the 10 pin) and the scorer then
worked the stance back out from that, so opening and closing the lane view
turned a 10-pin line standing on 31 into one standing on 1. The laydown now
comes from your stance, the same way it does on a strike ball.

## Home leads with tonight, and Settings holds settings (2026-10-04)

**Home opens on what you came to do.** A game in progress is a big Resume card
at the top. Otherwise your recent alleys are one tap each, and that starts a
session with the alley, its description and its pattern filled in. A line
under them names your last session and its series. Below that are three recent
sessions, then your things (arsenal, spare lines, lane notes, patterns, each
with a count) and the tools and reading, as two lists instead of a grid.

**One card about keeping your scores safe.** In a browser it asks you to add
Headpin to your Home Screen, which is what actually keeps your data, and offers
a copy as well when one is owed. It no longer shows a second banner on top.

**The Active tab is now Score.**

**Settings is only settings.** Handedness and grip are answered right on the
list, with a guide behind "Why it matters". PAP, release offset and drift sit
under Advanced, which you can leave alone to keep score.

**The game plan comes to you.** Type an alley you have bowled at when starting a
session and it shows what you did last time there. When game 2 or later opens,
the score screen says the move you usually make into that game at this alley.
The full read is under Stats, as Alley report, opening on the alley you bowled
at last.

**A past session opens on its scorecard**, with the stats one tab along.

## The ball you picked is the ball that is saved (2026-10-04)

**Every shot now stores the ball and line on screen.** When the next shot
opened with the same ball as the last one, and you did not touch anything, the
shot could be recorded with no ball and no line while the panel showed both.
It hit hardest when you pick a ball and do not type boards, or bowl on one lane
or with no lanes set. Shots already saved that way cannot be recovered: their
ball was never written.

**The ball follows your last throw.** Change balls in frame 5 and frame 6 opens
with the new one, on either lane, instead of bringing back the ball you just
put down. Game 1 frame 2 now opens with frame 1's ball and line rather than
nothing. Notes still carry from the frame on the same lane.

**A strike ball at a leave gets its own line.** Switch from the spare ball to a
strike ball at the 10 pin and the box shows that ball's line, moved by your
strike-ball move for the leave if you have saved one, or clears, rather than
keeping the spare ball's boards. "Save this as your line" is offered after a
spare ball attempt only, so a hooking ball's boards no longer become the line
your spare ball is aimed from.

**Quick moves sit above the boards.** While a board is focused, the half-board
nudge and the 1-1, 1.5-1 and 2-1 moves float above the fields, clear of the
keyboard and of the Actual line. Each way is its own button, marked In or Out,
and nothing moves until your finger lifts, so a scroll never moves your line.
Focusing an Actual box no longer copies the Intended line in: tap **As
intended** for that.

**The share offer asks once.** It comes up when you finish a game on the score
screen, at most once per session, and not on a game opened from History. Share
or dismiss and it is gone for that session, across relaunches. Dismiss it three
times running and it stops asking; the share icon in the header is always there.

**Smaller fixes.** Typing both lanes quickly no longer loses the second one.
History shows lane pairs as "Lanes 7/8, 1/2" instead of one long run of
numbers. The average label on the trend charts no longer sits under the latest
point.

## Striking Against Breast Cancer joins the pattern list (2026-09-22)

**Kegel's 2025 Striking Against Breast Cancer Mixed Doubles pattern is in the
catalog.** 41 feet, 29.1 mL, 2.37:1: a sport shape, read by eye off the
printed sheet and checked the same way as every other reading, its own
CROSSED and T.OIL arithmetic against the header. It carries its full load
table into the catalog, forward and reverse passes both.

## High Street V2 joins the pattern list (2026-09-17)

**Kegel's High Street V2 is in the catalog.** 44 feet, 25 mL, 13:1 out of the
track: the recreation shot a lot of house leagues are actually played on, and
the first pattern in the list that is not a sport or challenge shape. Its whole
load table comes with it, so the sheet view draws where the oil sits, board by
board, the same as every other catalog pattern.
## A left-hander's line finally draws right (2026-09-17)

**The lane mirrors, and nothing else does.** A left-handed line used to draw
with the hook running the wrong way: the ball rode straight across the lane and
off the edge instead of coming back to the pocket, and the finishing board was
quietly rewritten to 1. Every board in the app is counted from your own gutter,
so the same numbers are the same shot whichever hand you bowl with, and the
picture is simply mirrored. That is now true of the drawing as well.

If you bowl left-handed, lines you saved before this were solved against the old
rule. Nothing has been changed behind your back: open one and it re-solves to
the right side of the lane.

## Move the line in one tap, and send it to someone (2026-09-17)

**Quick moves on the lane.** The same 1-1, 1.5-1 and 2-1 presets score entry
has always had, now in the visualiser: one tap moves your feet and your eyes
together, in or out. The final board stays where it is, so you watch what the
new angle does to the finish. They live behind their own control beside the
lane options and go away the moment you tap somewhere else.

Each preset says both things at once: an arrow for which way the line goes on
screen, and IN or OUT for which way it goes on the lane. Those are opposite
sides for a lefty, which is exactly why both are there.

**A line is a link now.** Share any line, from a shot or from the sandbox, and
what arrives is a lane someone can drag rather than four numbers read out loud.
The link carries the boards, the hook shape, the hand it was played with and,
for a spare, the leave. It opens the sandbox, so they can move it and send one
back.

The oil pattern travels too, by what the pattern *is* rather than what it is
called, so it still draws when you and they call it different things. A pattern
you typed in yourself stays yours: its numbers live on your device, so the link
leaves it out rather than naming something they cannot draw.

## See a line from the other hand (2026-09-17)

**The line sandbox draws left or right.** Open the lane options and switch the
bowling hand: the lane mirrors, the pattern mirrors with it, and the arrows on
the steppers point where the ball goes on screen. Handy for reading someone
else's line, or showing a student the mirror of their own.

Your own handedness is untouched, the same as everything else in the sandbox.
The switch is the sandbox's alone and starts from your hand every time it opens.
A line on a shot you actually threw still has one hand, because the shot did.

## One pattern, one row (2026-09-16)

**A pattern you linked no longer appears twice.** Pointing your own pattern at
one from the catalog used to leave the catalog's copy sitting next to it, so
"Chromium 42ft" and "Chromium 6742" were both in the list and were the same
shot. They now collapse into the one you already use, keeping your name for it,
and any session on the copy moves across rather than losing its pattern.

## A pattern's numbers, without leaving the app (2026-09-16)

**Every pattern opens its own sheet.** The distance, the total volume, the ratio
and what it plays as, a bar per board showing where the oil actually is, the
track zone ratios, and the whole load table with its boards written the way the
printed sheet writes them. No link, no network, no trip off to someone else's
site. A pattern you added yourself has no table to show, so it says so and keeps
its link.

**Pattern links are cleared once, so you can redo them.** If you pointed a
pattern at the wrong one in the catalog, this release undoes every link on your
device a single time. Pick the right one and it sticks. Renames survive it, and
so does every session: a pattern that matches a catalog one by table or by name
is recognised again rather than duplicated.

## Every pattern is just there (2026-09-16)

**The catalog is your pattern list.** Stonehenge, Big Ben, Mercury and Chromium
are simply in it, ready to pick for a session, with nothing to import first.
Search by name or length, filter by Sport, Challenge or Recreation.

Rename any of them to whatever you call it. The name is yours; the load table
stays the catalog's and keeps itself current.

**Mercury 4940 joins them**, at 40 feet. Its passes run across the lane rather
than evenly either side, which caught a bad assumption: a misread board is now
recovered from the crossings, which say how wide a pass was without assuming it
was symmetric.

Adding your own pattern still works, and yours are still yours to delete. If you
have one from before the catalog existed, you can point it at the matching
pattern and it becomes that pattern, keeping its name and every session on it.
That one cannot be undone.

## Three more patterns, and a load table for the one you already have (2026-09-16)

**Stonehenge, Big Ben and Chromium are in the catalog**, at 40, 44 and 42 feet.
Each was read from its own sheet and checked against the totals that sheet
prints before it shipped.

**A pattern you already use can borrow a load table.** If you typed one in
before the catalog existed, open it and pick the matching pattern: the table is
written onto the pattern you already have, so every session on it keeps
pointing at it and it keeps the name you gave it. Renaming works as it always
did, including for a pattern you took from the catalog.

Names arrive tidied. A sheet calls a pattern "R - Stonehenge" or "Kegel Element
Challenge Chromium 6742", and neither is what anyone calls it.

## Find a pattern by name, length or how it plays (2026-09-16)

**The catalog is searchable.** One box takes either a name or a length, so
typing Stonehenge finds Stonehenge and typing 40 finds the forty footers. Three
chips filter by how a pattern plays: Sport, Challenge or Recreation.

That classification is not something a pattern claims. It is read off its own
ratio, the way the sport defines it: a Sport pattern is capped at 3:1, challenge
conditions run to about 8:1, and anything above that is the funnel a league
shot gives you. A pattern cannot say it is a Sport shot while its load table
says otherwise.

**A pattern you add yourself is simpler now.** A name, a link to its sheet and
its length, and no load table to type. Patterns worth drawing on the lane come
from the catalog, already read and checked, so your own patterns are labels for
a session rather than fifteen rows of numbers. Adding one from the catalog and
then editing it keeps its table.

## Try a line against a pattern without bowling a session (2026-09-16)

**The line sandbox can draw a pattern now.** Open the lane options and pick one
of your patterns, and the oil is drawn under the line with the exit point on it,
the same as inside a session. A session still draws its own pattern and does not
offer the choice: the session already made it.

Only patterns with a load table are offered, since a pattern that is only a name
would change nothing on the lane.

## Oil patterns come with the app (2026-09-16)

**A catalog of patterns ships with Headpin, load tables and all.** Settings, oil
patterns, add from the catalog: pick one and it is yours, with its distance, its
volume and its ratio already known and the lane ready to draw it. Adding one
copies it, so you can edit your copy without touching the catalog.

Every pattern in it was read from its own sheet and then checked against the
totals that sheet prints, before it shipped. A reading that does not add up does
not become a pattern.

The in-app sheet import is gone. Reading a pattern sheet turned out to be a job
worth doing once, properly, rather than on every phone: Kegel draws its load
tables as pictures, and reading those needed several megabytes of scanner that
every bowler would have carried to keep score. A pattern the catalog does not
have can still be typed in by hand.

## The oil pattern, on the lane (2026-09-15)

**An oil pattern can now carry its load table, and the lane draws it.** Add a
pass per row of the pattern sheet, in the sheet's own columns and its own board
notation, 2L to 2R, and the visualizer paints the oil under your line: heavier
boards denser, the stair steps where the sheet has them, and a dashed line where
the pattern ends. Reverse passes and buffer passes go in as printed.

**The exit point is marked on your line.** Not where the pattern ends, where
*you* leave it. A ball played out to the dry runs off the oiled width early,
with oil still ahead of it, and the marker moves as you drag a peg. The lane
options button carries a switch to put the oil away.

The distance, the volume and the track zone ratios are read off the table rather
than typed, so they cannot disagree with it, and they show on the pattern's row
in Settings. Checked against Kegel's Chromium 6742: every total the app derives
is a total that sheet prints. A pattern that is only a name still works exactly
as it did.

## A centred grip, and a two-hander's ball (2026-09-15)

**The centre of your grip is now drawn in the centre of your grip.** The cross
the drawing labels as the centre of grip is the point every other number is
measured from: your PAP is so many inches over and up from it, and the whole
layout hangs off it. The holes around it were placed by eye, 1.7" below and
2.4" above, which left the middle of the span about 3/8" above the cross. The
thumb and the fingers now sit half a span either side of it, so the picture and
the arithmetic agree. Nothing about your layout numbers changed.

Span itself is still not something the app asks for: it is a hand fitting
rather than a layout, and moving it would move no number here. The drawing uses
a middling 4 1/4" adult span.

**Two-handed draws a two-hander's ball.** Set the grip to two-handed, in
Settings or in the lab, and the ball is drawn the way it is drilled: two finger
holes, no thumb hole, and the centre of your grip between the fingers, which is
where a thumbless PAP is measured from.

**And the do-not-use band goes with it.** The dual angle chart's 2 3/8" to
3 3/8" band is not a motion judgement, it is there to keep your track off the
thumb hole. With no thumb in the ball there is no hole to run over, so a
two-hander gets no shaded band on the pin-to-PAP slider and no warning under
the reading. On a symmetric ball the PSA marker goes too: the convention names
the thumb hole, and there is not one.

The motion reading itself is unchanged for both grips. It is fitted to the dual
angle chart, which was written for a thumb-in game, and the app would rather
say it has not adjusted that than guess at a two-handed release.

## No more pin-to-PSA slider on a ball (2026-09-15)

**Adding a layout no longer asks for the pin-to-PSA distance.** An asymmetric
core puts its PSA about 6 3/4" from the pin, near enough universally that a pro
shop locates the marker by measuring that distance out along the line: it is not
a number the bowler chooses or usually knows. The slider offered a choice where
there is none, so it is gone and every asymmetric ball uses 6 3/4". Balls that
already carry a different distance keep it, and the drawing still writes it on
the line it measures.

## Pin to PAP, written on the ball (2026-09-15)

**The first number of the layout is now on the drawing in both notations.** The
pin-to-PAP arc was always drawn, but only Storm VLS put the measurement on it.
In dual angle the line sat there unlabelled while the pin-to-PSA distance beside
it carried a number, which read as though the ball's own geometry were the
measured one and the layout's first number were not.

## Your balls carry their layouts (2026-09-15)

**A ball's layout is entered on sliders, not typed.** The arsenal's layout box
took whatever you wrote and could do nothing with it. Adding or editing a ball
now gives you the same controls the layout lab has: dual angle or Storm VLS,
the core type, and the pin-to-PSA distance on an asymmetric ball. Switching
between the two notations changes how you are typing, never the drilling.

**View layout, from the arsenal.** Every ball with a layout gets an eye beside
it that opens the layout lab on that ball: its numbers, its core, drawn against
your own axis, hand and grip. The lab still saves nothing, and it says so.

**Which system layouts are written in is yours to choose.** Settings,
Appearance, Layout numbers: dual angle or Storm VLS. It sets what the arsenal
shows, what the lab opens in, and how a new layout is typed. A single ball can
be pinned to the other system in its own form, for when the drill sheet came
that way.

**Fractions read as fractions.** Every measurement in inches sets its fraction a
step smaller than the whole number, so `4 1/2"` reads as four and a half at a
glance instead of as a row of digits.

**Layouts you typed before are kept.** A ball that carries the old text still
shows it, on the ball and in the form, until you enter the numbers. Nothing was
guessed at or converted behind your back.

## The layout lab, in less space and with more of the ball (2026-09-15)

**A layout shares as a link, with the picture as the preview.** The share
button now sends the link to the layout rather than a PNG, because a layout is
a thing to open: whoever gets it can turn the ball, move the sliders and send a
different layout back. The card is still drawn and still shown before anything
is sent, so you can see what you are sharing. Saving the picture to your phone
is a button on that preview, at its top right, which is where the picture is.
The flare figure is off the card: the sentence
above it already says what the ball will do, and a number to a tenth of an inch
invited being read as a spec.

**A share card no longer waits forever on its own logo.** The app mark is
drawn into the card, and a request for it that never finished (rather than
failing outright) left the preview spinning with nothing to show. It gives up
after four seconds and draws the card without the mark, which is what a mark
that fails to load already did.

**Every share icon is the share glyph.** The one your phone draws for sharing,
on the session, the stats and the layout.

**The layout lab says who is bowling in one band.** Your PAP reads as one line
per measurement, "5 over" and "1/2 up", with no heading band above either, and
the hand and grip toggles sit beside it instead of underneath.

**One-handed or two-handed.** A new toggle in the layout lab and in Settings,
Preferences. It is saved, it rides a shared layout link, and it opens
one-handed. What a two-handed grip does to the layout geometry and the motion
reading is not modelled yet, and Preferences says so rather than quietly
handing back a number computed for a different release.

**Presets replaced the reset.** Every reset the screen had was "go back to the
benchmark", and the benchmark is a preset, so the two controls became one named
Presets control on the Layout heading, and the preset field below it is gone.

**The two notations are the toggle.** The Dual angle and Storm VLS boxes are
now the buttons that choose which one the sliders edit. The segmented control
above them said the same two words. Both read centred, with the x's between the
measurements stepped back so the numbers carry the line.

**The layout lab no longer edits your settings behind your back.** Turning the
PAP up an eighth in the lab to see what it does to a layout was overwriting the
axis saved in your preferences, silently, from a control that gives no hint it
reaches outside the screen. It was likeliest to happen to whoever used the
sandbox as a sandbox, and a PAP is measured off a thrown shot in a pro shop
rather than recovered by undoing a dropdown. The lab still opens on your saved
hand, grip and PAP and the reset beside them still puts them back; it just
writes nothing now. Settings, Preferences is where those are changed.

**Preferences has no reset for your PAP.** "Reset to default" on a measurement
taken in a pro shop is a control whose only outcome is losing it: the app's
default is a plausible axis, not yours, so putting it back undoes nothing. The
fields are the way to change it.

**The layout panel is tighter.** Less air between the three sliders, and the
hand and grip toggles end level with the PAP box beside them instead of hanging
below it. No control got smaller to the finger: the toggles are drawn shorter
and keep their full 44pt tap target.

**Reset asks first, and says what it resets to.** It puts the hand, grip and
PAP from your preferences back, which matters most when you are reading
somebody else's shared layout, so it names that before doing it.

**The ball draws what you are editing.** Switch to Storm VLS and the ball
measures the three distances instead of drawing the two angles. The axis line
is back, across half the ball, so the VAL angle is measured against something
again. A symmetric ball shows its PSA in the thumb hole, which is where a pro
shop puts one.

**The ball no longer turns to its back.** Dragging stops a quarter turn either
way, because the back of a laid-out ball is blank and getting back from it took
another drag.

**Settings opens from the layout lab.** Tapping Settings in the lab's More menu
did nothing: the screen closed itself and then undid the move. It goes to
Preferences now.

## A finished session opens where it should, under load (2026-09-15)

No app change: the end-to-end test that guards it was asking the screen
whether the game was over and then navigating away, which is a page load
issued a render before the write it depends on. It waits for the stored score
now, so a slow machine no longer reports a session opening in the wrong place
when what actually happened is that its last shot had not landed yet.

## The layout lab fits more on the screen (2026-09-15)

**A layout shares as a picture.** The share button now builds the same kind of
card a night or a set of stats does, with the ball on it: the three numbers as
the title, what the ball will do underneath, and the Storm VLS reading and the
flare below the picture. It is previewed before it goes anywhere, like every
other share in the app. The link, for a reader who would rather open the layout
and move the sliders than look at it, is under More.

**Your PAP is a setting you can find.** Settings, Preferences now holds it
beside your handedness, with the same control the lab uses and a reset back to
the default. Whichever screen you edit it on, the other one already knows.

**The fraction dropdowns say 0 rather than nothing.** A blank row in a list of
eighths read as a box that had failed to fill itself in.

**Share has its own button, and the presets have their own menu.** Sharing a
layout is what the screen is for once the numbers are right, so it sits in the
nav bar beside More rather than one tap inside it. The presets moved out of
More too, onto a named Preset control under the layout system toggle that says
which one is on screen, or Custom. What is left behind More is a link to
Settings, where the hand and the PAP this screen opens with are kept.

**Everything is closer together, and less of it is drawn.** The row of chips
under the ball is gone (the ball is dragged, which is what everyone tries
first) and so are the flare rings, the pin buffer and core-to-PAP boxes at the
bottom (both numbers are already in the Storm VLS readout above them), and the
padding between every section. A slider's explanation now opens as a small
popup you dismiss rather than a line that pushes the sliders below it down the
screen.

**The PAP reads more like a measurement.** Every part of it is a dropdown of
one height, including the whole inches, which were a box you could type a
decimal into; the hand is L and R with left on the left, the core is Asym and
Sym, and a reset beside the heading puts your own saved axis and hand back.

**The ball shows the axis as a dotted line from the grip.** The two reference
circles that wrapped all the way round the ball are gone, replaced by a dotted
run from the grip centre, marked with a small cross, out to the PAP: that is
the distance the question is about, and the great circles read as wireframe.

## The layout lab gets your PAP, your hand, and a share link (2026-09-15)

**Your PAP and your hand are saved and fill themselves in.** Both are yours
rather than a ball's, so they are settings now: measure the axis once and every
visit to the layout lab starts from it. A left-handed layout draws as the
mirror of the right-handed one, which it is, and the ball opens turned the
right way round for it.

**A layout can be shared as a link.** Share layout, under More, hands over a URL
that reopens the lab showing exactly what the sender was looking at: the three
numbers, the core, the ball's own pin-to-PSA distance, and the PAP and hand it
was drilled for. Someone else's PAP arrives for the viewing and is never saved
over yours. The parameters ride in the query string rather than the hash,
because the hash is the app's own record of which screen you are on and a
drilling angle is not a screen.

**The ball's pin-to-PSA distance is drawn on the line it measures.** It is the
one number in the picture nobody chooses: the core puts it there and the driller
works around it. Two balls with the same three numbers and different pin-to-PSA
distances are different layouts, and the drawing used to give no hint of that.

**The screen got shorter.** The presets moved into a More menu in the nav bar,
each slider's explanation hides behind its own label until tapped, the
paragraphs between sections are gone, and the flare rings start off. Choosing a
preset asks first when there are numbers on screen that nobody else can bring
back, and goes straight through when the layout is already a preset, because a
dialog whose answer is always yes only teaches people to dismiss dialogs.

## Each layout angle sits at its own corner (2026-09-14)

**Fixed: the layout lab drew both angles huddled in the middle of the ball.**
The geometry was right and the drawing was not. The drilling angle really is
measured at the pin, between the pin-to-PAP line and the line to the PSA on an
asymmetric ball or the CG on a symmetric one, and the VAL angle really is
measured at the PAP, between the pin-to-PAP line and the axis line. The two
open away from each other, which is the shape the dual angle system makes.

But both wedges open inward along the pin-to-PAP line, and each label was
placed well out along its own bisector, so the two labels walked toward each
other until they sat closer together than either was to the vertex it belonged
to. The drawing read as one pair of adjacent angles rather than one angle at
each end, and there was no way to tell which vertex either number described.

Each label now tucks in beside its own vertex and carries the angle's name
under the degrees, so which is which does not depend on noticing that the
number shares a color with the line it measures to.

## The ball turns the way you drag it (2026-09-14)

**Fixed: dragging the layout lab's ball up and down moved it the wrong way.**
Left and right were right; vertically the ball fought the finger, so dragging
up sent the surface down. One sign in the drag handler, and one negation too
many: raising the pitch tips the ball's top toward the viewer, which carries
the point under the finger down the screen, and the projection negates y again
on the way into SVG coordinates. Two flips cancel and the third was the bug.

The arrow keys carried the same inverted sign in their own copy of the
arithmetic, so they were backwards too. They now go through the same function
the drag does, which is what stops the two from ever disagreeing about which
way is up again.

The test that should have caught this was the reason it shipped. It asserted
that a finger moving up produced a positive pitch and called that "raises the
ball", which is a claim about an internal number wearing the clothes of a claim
about behavior, and it passed happily while the control was visibly wrong. It
now projects a point and checks where it lands on screen.

## A PAP is typed in inches and eighths, not decimals (2026-09-14)

**The layout lab asks for your PAP first, and takes it the way it is written.**
The PAP moved to the top of the screen. It had been last on the grounds that it
is set once and then left alone, which is true of how often it is touched and
wrong about what it means: the VAL angle is measured at the PAP and the
pin-to-PAP distance is measured to it, so it is the frame every other number on
the screen is read against.

**The decimal field is gone.** It was one number box stepping by 0.125, which
asked for a measurement no bowler has. A PAP is "5 over and a half up", a tape
reads in sixteenths, and a drill sheet never carries a decimal point. The step
only bound the spinner arrows too, so the keyboard would take 5.31 and move the
axis somewhere no pro shop could measure.

It is now two boxes and a unit: whole inches, then the fraction, then "in". The
whole-inch box is filtered to digits so a decimal point cannot be typed into it
at all, and the fraction offers only the eighths, blank for a whole inch. Every
value the pair can produce is a value someone could mark on a ball.

**Up and down is its own control.** The sign belongs to the whole measurement
rather than to its integer part, because half an inch below the midline is a
real PAP and there is no way to write it as a negative zero. The old field
wanted you to know that a PAP below the line was typed as a minus.

## The layout lab (2026-09-14)

**A dual angle layout is now something you can play with rather than read
about.** Layout lab, from the dashboard, gives you the three numbers on sliders,
a bowling ball you drag to turn, and a plain reading of what the layout will do
on the lane. The ball is real spherical geometry, not a diagram: the pin-to-PAP
line and the pin-to-PSA line are great circles drawn on the surface, they fade
as they pass round the back, and both angles are drawn as arcs at the vertex
each one is actually measured from. Drag it or use the arrow keys, and a chip
row turns it straight to the grip, the pin, the PAP or the core marker.

The point is that the flat two-circle diagram every layout chart prints only
works for someone who already knows where the pin goes. Watching the pin travel
as the VAL angle opens is the explanation.

**Each number is applied at its own vertex, which is the part charts leave
implicit.** The drilling angle is measured at the pin, between the line to the
PAP and the line to the CG on a symmetric ball or the PSA on an asymmetric one.
The VAL angle is measured at the PAP, between the line to the pin and the
vertical axis line. Getting those two vertices right is what makes everything
else fall out: the pin buffer, the PSA-to-PAP distance, and the Storm VLS
conversion are all read back off the same geometry rather than estimated.

**The do-not-use band is drawn on the slider, not explained underneath it.** A
pin-to-PAP distance between 2 3/8" and 3 3/8" runs the track over the thumb
hole and makes the reaction hard to repeat, so that span is shaded on the track
where the choice is being made.

**Storm VLS is a toggle, and the same layout either way.** Both notations are
always on screen, and switching moves the sliders onto the VLS numbers:
pin-to-PAP, PSA-to-PAP and pin buffer. Editing either set edits one layout, so
there is nothing to keep in step. A symmetric ball has no preferred spin axis to
measure to, so its VLS layout is two numbers rather than three.

One correction worth writing down. The rule of thumb pro shops quote for the pin
buffer, and the worked example that goes with it, "2 1/2 inches of buffer on a 5
inch pin-to-PAP is a 30 degree VAL angle", is flat trigonometry applied to a
curved ball. Both the angle and the distances are measured on the ball surface,
so the triangle is spherical, and a 5 inch pin-to-PAP is nearly a fifth of the
way round an 8.5 inch ball. The true answer is 37 degrees, and a real 30 degree
VAL angle gives a 2 1/16 inch buffer. The app uses the spherical form
throughout.

The lab saves nothing. It is the ball equivalent of the line sandbox: a place to
find out what a layout does before committing to one. A ball's actual layout is
still a field on the ball in the arsenal.

## Leave shares, and which ball works when (2026-09-14)

**A ball's leaves now carry a share as well as a count.** Under Ball
performance on Stats, every leave a ball produced reads as a percentage of the
fresh-rack balls thrown with that ball, next to the count. The count alone
rewarded the ball thrown most: nine 10 pins off three hundred balls is a
different ball from nine off forty, and the two rows used to read the same.
The leaves card at the bottom of the tab carries the same share, against every
fresh-rack ball in view.

**Game plan answers which ball works when, without a trip to the filters.** A
"Which ball, when" section carries one ball table and a chip row that re-reads
it: every game here, then game 1, game 2 and each other game bowled, then the
fresh (games 1 to 2), the middle of the session (games 2 to 4) and late (game 4
on). Pocket, carry and strike for each ball, ordered by strike rate.

The windows overlap on purpose: a pattern breaks down by shots thrown on it, so
game 2 behind a squad of eight is nothing like game 2 bowling alone, and a hard
cut would claim a precision the game number does not have. A window that covers
only one game you have actually bowled is not offered, so a chip never leads to
a table you have already seen under another name.

**Game plan takes a lane, and keeps the house read beside it.** Pick the lane
you are about to bowl and each ball reads twice: on that lane, and across every
lane at that alley and pattern. Neither answer is dropped, because they are
different halves of one question, and the fallback is never uniform: the ball
you throw every game has a real lane read while the one you pull out twice a
season does not. A lane read under eight fresh-rack balls is marked thin and
does not set the order.

It says what happened, not what to bring: a ball that only comes out of the bag
when the lanes have gone will look worse late for reasons that have nothing to
do with the ball.

## Guides, a reading shelf on Home (2026-09-14)

**Layout and equipment articles now ship with the app.** A Guides card under
the Home shortcuts opens a shelf of articles that do not change between
sessions, and the article reads offline at the alley like everything else here.

It opens with four: the vocabulary a layout conversation assumes (PAP, VAL,
pin, PSA, flare), the dual angle system (drilling angle, pin to PAP, VAL angle,
and the rule that their sum sets how fast the ball transitions), the pin buffer
system behind a layout written as 6 x 4 x 4, and what to measure and ask before
buying the next ball. Each carries its sources as links out, because a layout
claim the reader cannot check is worth less when money is about to be spent.

The content is static data in `src/lib/guides.ts`, not a table: none of it is
the bowler's, so none of it belongs in a backup or a migration. A guide the
bowler writes would be a different feature.

## A standing rack is a makeable, not a washout (2026-09-12)

**A full rack is no longer filed as a washout.** After a gutter or a foul the
ten pins in front of you are a spare you can shoot at, and so is 1-2-3-5, but
both were being counted as washouts and kept out of spare % as unmakeable. A
washout is the head pin left standing on one side of the ball, so a leave that
still has both the 2 and the 3 up is not one. Those leaves move to Makeables and
count toward spare % again, which will move the number for anyone with gutters
or fouls on record (ADR-095).

## Fixing a shot in a finished game (2026-09-12)

**A finished game now has an Edit shots button instead of an undo.** Tap the
ball you want on the card, tap Edit shots, confirm, and Strike, Spare, Gutter
and Foul come back for that ball: the foul you forgot in frame 3 is three taps
away rather than nine frames of undo. Done puts the buttons away and locks the
game again, so reading through an old game cannot change one by accident. Undo
stays where it belongs, on the game you are still bowling (ADR-094).

## Scrolling is no longer moved by the header (2026-09-12)

**The list now answers your finger and nothing else.** The header used to give
the list its height and take it back, so every time it left or returned the
whole screen moved by a header's worth on top of the scroll you were doing:
up when you scrolled down, down when you scrolled up. It floats over the list
now. It still slides away as you read down and comes back the moment you head
up, but the list underneath does not move with it.

## Gutter, foul, and what counts as a first ball (2026-09-12)

**A gutter ball no longer offers you a strike.** With all ten pins still up
after a gutter or a foul, the next ball is a spare attempt, not a first ball:
the button now reads Spare, the deck opens with the ten pins standing rather
than flat, and clearing them scores and draws as the spare it is. The app had
two definitions of "fresh rack" and the scorer was using the one that counts
available pins; now there is one, and the stats and the scorer cannot disagree
(ADR-088).

**A foul is an F.** Gutter and Foul sit behind More, under Strike and Next.
Both record a ball worth nothing; the foul additionally marks the ball, and the
card draws F where the dash would go. Scores are unchanged, since a foul is
worth no pins either way, and the frame can still be spared with the next ball
(ADR-089).

**A line you shot in the 10th is remembered.** The 11th and 12th balls were the
only spare attempts in a session whose line was never written down, so the next
game opened that same leave with an empty box. The 10th is now read like any
other frame, and a leave shot with the 12th ball is offered as a Spare Line too
(ADR-090).

**Spare % counts the 10th frame's bonus balls.** A 10th of strike, 9, spare made
a spare that no rate counted, though the leaves card had it right all along
(ADR-092).

**The move buttons work on iPhone.** Tapping one half of a board adjuster used
to be able to dismiss the keyboard and take the row with it instead of moving
the boards, because the row was gated on the field keeping a focus that iOS
would not guarantee it (ADR-091).

## The header stays put on a filtered History (2026-09-12)

**A filtered list no longer hands its header away.** Filter chips make the
header nearly twice as tall and the filter leaves fewer sessions under it, so
taking it away gave the list room it had nothing to put in, and the list jumped
further than the scroll asked for. The header now goes only when what is left to
read without it is worth more than the header itself.

## The header slides away and back in one piece (2026-09-11)

**The header coming back on History and Stats no longer shoves the list.** The
header and the list under it move as one block now, instead of as two things
animated separately, which is what made the way back feel heavier than the way
out.

**The header stays away at the end of a short list.** Reading to the bottom used
to be able to flip it back and forth, because the space it gives the list left
less to scroll and the list springing to its new end looked like reading upward.

## Tabs swap instead of sliding (2026-09-10)

**Switching tabs no longer animates.** The content used to slide in from the
side of the tab you tapped. Switching tabs is the most frequent thing you do in
the app, and the screen was already chosen before the movement started, so the
travel was only ever a delay. Pushed screens, sheets and dialogs keep their
motion: those are places arriving and leaving.

## A session you are reading stays out of the Active tab (2026-09-10)

**Opening a past session now pushes it over the list you opened it from.** Back
returns you to that list, whether it was History, a stats drill-down or the game
plan, instead of leaving you in the Active tab.

**The Game plan card no longer disappears after you look at an old session.**
The card shows while you are between sessions, and reading a session used to
count as being in one, so the card vanished until you started and left another.

**A session with a game still to finish still opens in the Active tab**, because
that is where you bowl it. Only sessions with nothing left to score are pushed,
and opening one no longer takes the session you are bowling out of the tab.

## Back out of Stats, into the game plan (2026-09-10)

**Tapping a game plan callout now pushes the Stats screen instead of switching
to the Stats tab.** Back returns you to the game plan with the filters still
set, so you can read a callout, look at exactly what it is counting, and come
straight back to the next one. It used to strand you on the Stats tab with no
route back but the dashboard.

The pushed screen is the Stats screen itself, filters and all, and it is a real
place: `#/home/game-plan/stats-push` survives a reload.

## The game plan reads your line back (2026-09-10)

**Last time now shows every game, not an average of them.** The card lists what
you threw in game 1, game 2 and game 3, with the ball, the stance and target you
played it from, and the score. It used to take the busiest ball of the session
and the median line across all of it, which describes a middle you never
actually played on a session where the lanes moved.

**A new "How the session moves here" says how far the lanes take you.** Once you
have played a game slot twice at an alley, the game plan reads that slot's line
back across every session there, so game 1 sits against your last game, and a
line underneath states the shift in boards and which ball you finished on. It
describes the move and stops: whether to make it tonight is your call.

This read is not held back by the six-game floor the comparisons use, because it
compares nothing. Two sessions at an alley is enough to see it.

## Score first, file later (2026-09-04)

**You can start scoring without filling anything in.** The alley is optional
now, and both empty screens carry "Score now, add details later", which puts you
on the pin deck with a session dated today and nothing else set. The details are
the same form, reachable from the session header whenever you want them.

**The commit button holds still.** It reads "Next" in every state, with what it
would record noted underneath in brackets: "(Strike)", "(Spare)", or "(Hit 7)".
It used to be the label itself, which changed under your thumb on every pin tap.

**Changing something already recorded asks first.** Rewriting a shot on the card
or undoing the last ball raises a confirm naming what changes. A recorded shot
asks once per visit to it, not once per tap, and entering a new shot never asks.

## Headpin is public (2026-09-03)

The first version put in front of people who did not build it. Everything below
this line shipped in the run-up to that, newest first; this entry is what
changed, read as one thing.

**Nothing you enter can be lost by accident.** Deleting a spare line, a lane
note or a ball's catalog link asks first. A backup that is not a backup says so
in words. Restoring over a device that already holds sessions makes you type
the word, and saves your current data off before it starts. A frame's marks are
read from its shots on import, so a file cannot install a game that scores one
way and reads another.

**The app updates itself, quietly.** A new version installs the moment you are
somewhere a reload costs nothing, and waits behind a toast on the one screen
where it would. A tab left open across an update says so instead of crashing.

**It opens once.** It used to paint an empty Dashboard, then a welcome screen
over the top, then your real data, which read as a wipe to anyone who had
history. And it opens on less than half the JavaScript it did.

**You can take a shot back.** Undo sits beside Strike, keeps working after the
tenth frame, and takes the ball and line with it. The button that records a
shot now says what it is about to record.

**It says one thing one way.** A trip out is a session, a place you bowl is an
alley, the two boards you set are stance and target, everywhere. The forms are
one form, the cards one shape, the errors one banner. The icons for bowling
ideas are drawn rather than borrowed, and the pin on your home screen has its
red bands.

**And it is tested where you use it.** The end-to-end suite runs on Safari as
well as Chrome, offline scoring included, and the screens that could lose data
have unit tests behind them.

## Housekeeping (2026-09)

Nothing user-visible.

- Dependencies patched inside their current majors; `npm audit` is clean.
- The decision log's ten ADRs sharing five numbers are disambiguated, with a
  note at the top of the file saying how and why.
- The deployment guide, the README, the architecture notes and the design
  language all describe what the app now does: the real gate command, the real
  dist layout, the real hash routes, the wood exception, the custom icon rule,
  the vocabulary, and the rule for a button that commits a shot.

## Tests that outlive this pass (2026-09)

Nothing user-visible. Recorded because it is why the changes above can be
trusted, and why the next ones can be.

- **Safari is tested now.** The end-to-end suite runs under WebKit as well as
  Chromium, on an iPhone 13 profile. The launch crowd bowls with an iPhone in
  their pocket, and nothing ran there before; the first WebKit run found six
  failures.
- **The five screens that carry the data-loss risks have unit tests**: backup
  and restore, the first run, Settings, the active session and the catalog.
  View coverage went from 11% to 35%, and both views and components now have a
  floor, so they cannot quietly go back to zero.
- **New end-to-end cases** for scoring with the network switched off, for the
  theme and handedness surviving a reload, and for the catalog's windowing.
- **A manual checklist** in the deployment doc for the two things a headless
  browser cannot check: rotation, and a real service worker taking over.

## Less to download, and less to draw (2026-09)

### Changed

- **The app opens on less than half the JavaScript.** The bundle every visitor
  downloads went from 158KB to 73KB gzipped: Stats, Settings, lane notes and
  oil patterns are fetched when you first open them, and React and Dexie are
  split into chunks of their own.
- **An update after this one downloads less.** React and Dexie only change when
  they are upgraded, so an ordinary deploy leaves both in the cache: about 75KB
  gzipped an installed app no longer re-fetches each time.
- **The catalog draws forty balls, then more as you scroll.** All 250 rows and
  their photos used to be in the page whether or not you scrolled to them.

## The same shapes everywhere (2026-09)

### Changed

- **Add ball, the spare line form and the ball picker are the same sheet as
  every other form.** They were three hand-built copies that had each drifted:
  different corner, different bar, and one of them put Delete beside Save.
- **Right / left handed and the session sheet's sections are segmented
  controls**, not rows of buttons and chips. One answer out of a few reads as
  one answer.
- **Cards are one corner radius**, fields are one set of chrome, and the lane
  note field gets the background it had lost, so it stops falling back to the
  browser's own grey.
- **Errors are the same red banner everywhere**, instead of a bare red sentence
  on three screens.
- **Stats, the game plan, the game trend and open frames say when a read
  failed**, instead of showing "nothing yet".

### Fixed

- **The frame labels in the session sheet are readable.** F1 to F10 were pale
  grey at 10px, under half the contrast they need.
- **The colorway dots in the catalog are a real tap target**, and its search
  field has a name for a screen reader.
- **The scorecard reads out loud.** Each cell says its frame, its mark as a
  word, and the running total, instead of announcing "X".
- **The first run keeps the keyboard inside it.** It claimed to be a modal and
  let Tab walk out into an app the bowler had not been shown yet.
- **The two "Not now" buttons say which card they answer**, and the install
  reminder's Dismiss says what it dismisses.

## Take a shot back (2026-09)

### Added

- **Undo the last shot.** A button beside Strike takes back the ball you just
  recorded, including its ball, line and notes. Press it again to keep walking
  back. It stays after the tenth frame, because that is the ball you most want
  back (ADR-079).
- **An install row in Settings.** The home-screen nudge now snoozes for 30 days
  instead of going away for good, and there is a way to it from Settings either
  way.

### Changed

- **The commit button says what it will record**: "Gutter", "Count 7". It reads
  "Next" only when the deck is the strike or spare the button beside it offers.
- **A finished game you are still standing at is no longer locked.** The confirm
  before editing a completed game now applies to earlier games only, and the
  answer is remembered for that game rather than asked again on every visit.
- **Game by game and Open frames are rows under the stat tiles**, not entries in
  an unnamed overflow menu. The header keeps the share.
- **Changing your handedness takes one tap.** It used to open a two-paragraph
  confirm for a setting that is reversed by tapping the other half of the same
  control; the consequence is a line under it instead.
- **The session sheet has a close button.** It fills the screen, so the drag was
  the only way out of it.
- **Managing oil patterns from the session form is a proper screen.** Android's
  back used to close the form underneath and throw away everything typed in.
- **The catalog says what to do when you are offline** instead of offering a
  refresh that cannot work.
- **A spare line's note is editable**, having been stored and never shown.
- **The backup age in Settings updates itself** after you take a backup.

### Fixed

- **The catalog's RG and diff sliders apply when you let go anywhere.**
  Releasing off the track left the filter unapplied.
- **A session with no games offers to add one**, rather than only offering Back.

## One word for each thing (2026-09)

### Changed

- **A trip to the alley is a "session" everywhere.** It was a night on some
  screens and a session on others, sometimes both in the same card.
- **A place you bowl is an "alley".** It was a location in the filters, a house
  in two nudges, and an alley in Settings.
- **The two boards you set are "stance" and "target"**, on the spare line cards
  and in the game plan, matching the scorer. "Bkpt" is now "Break".
- **One label per action.** Start session, Add to arsenal, Catalog: each was
  written two or three ways depending on where you found it.
- **Backup and restore stops saying JSON.** "Save a backup", "Restore a backup",
  and a drop target that names a backup file rather than a file extension.
- **Dates read as dates.** Session headers and the history list printed the
  stored `2026-09-01`; they now use the device's own date format.
- **The stat abbreviations say what they stand for.** P, C and S on the ball
  table now carry their full names, and open frames says "open frames a game"
  instead of "open/gm".
- **The catalog's empty state describes the catalog**, says it needs one trip
  online, and stops describing a different feature.
- **Spare lines, lane notes and history get real empty states**, with a line
  about what lives there and a way in.
- **The iOS install steps say Safari**, and show the share glyph inline, because
  Chrome and Firefox on iOS cannot add to the home screen.

## The mark, and icons that mean bowling (2026-09)

### Changed

- **The app icon has real red neck bands** and a fuller pin, so it reads as a
  pin at home-screen size rather than as a pale shape on green. iOS gets its
  own opaque 180x180 file, because it composites transparency onto black.
- **The share card is drawn from the same mark**, so the two can never drift.
- **The menu icons say bowling.** Spare lines, lane notes, oil patterns, the
  lane view, the game plan, open frames and the Active tab all had the nearest
  general-purpose icon standing in for them. Each now has its own glyph, drawn
  on the same grid and stroke as the rest. Universal actions keep theirs.

### Added

- **The Android install sheet shows the app**: screenshots, categories, and
  shortcuts straight to a new session or to Stats. It also gets a themed icon
  that follows the wallpaper palette.

## The pages people land on (2026-09)

### Changed

- **The landing page says what the app does**, in one line rather than the same
  search-engine sentence printed five times.
- **Privacy and terms is written in the product's voice**, uses US spelling, and
  is straight about the ball photos: all 446 are served from headpin.app itself,
  so opening the catalog contacts no other site.

### Added

- **A page count.** The site now carries Vercel Web Analytics on the landing
  page and the app shell: page views, referrers and rough country. No cookies,
  no identifier stored in your browser, and it never sees anything you enter.
  Disclosed on the legal page.
- **A 404 page** in the site's own style, with a way to the app and a way to the
  landing page.
- **Response headers**: nosniff, a referrer policy, a permissions policy denying
  camera, microphone and location, and HSTS.

## Updates land by themselves, and the app opens once (2026-09)

### Changed

- **A new version installs itself when it costs you nothing.** It used to wait
  behind a toast until you tapped Update. It now applies on its own anywhere
  outside the Active tab, and only waits there. The toast's x puts the toast
  away for that visit; the update still lands the moment you leave the tab.
- **Coming back to the app looks for a new version.** An installed app left in
  the background for weeks never noticed there was one.
- **The app opens once, not three times.** It used to paint an empty Dashboard,
  then the welcome screen over the top of it, then the real data. To anyone with
  a history that read as a wipe. Everything now waits for one read, and a read
  that hangs releases the app after four seconds rather than holding it shut.
- **A tab left open across an update says so.** It used to crash, and the crash
  screen's Reload could not fix it. It now offers the reload that can.

### Fixed

- **The stats screens say they are still reading** instead of showing "nothing
  yet" for a frame to a bowler with a season of games behind them.

## The first ball lands, and the day is your own (2026-09)

### Fixed

- **A ball added from the scorer is on the shot.** Adding your first ball from
  "Add a ball" mid-game left the scorer none the wiser: the button kept sending
  you to the arsenal and the ball never appeared. The scorer now watches the
  arsenal, and the first ball you add goes straight onto the live shot.
- **Sessions are dated in your own day.** The date on a new session came from
  the clock in Greenwich, so a 7 pm league anywhere in the Americas was filed
  under tomorrow, and "resume today's game" looked for it on the wrong day.
- **A deploy under an open tab reloads instead of crashing.** Opening a section
  the tab had not loaded yet, after a new version shipped, ended on "The app
  crashed: Importing a module script failed." That is now recognized as an
  out-of-date tab and offered the reload that fixes it.
- **The Home shortcuts no longer hide under the plus button.** The last tile
  in the grid sat beneath it on a phone with no game in progress.
- **Game plan shows the date the way the rest of the app does**, and the oil
  pattern and open frames empty states use the app's own glyphs.

### Changed

- **Legal page.** "No tracking" became "no ads", now that the site keeps a page
  count and says so. The liability clause names the maker, not the product.
- **Copy.** Three lines that read like a brochure were rewritten, the handedness
  question no longer mentions "board-adjust arrows" to someone who has never
  opened the app, and the copy lint now refuses UK spelling in anything the app
  says. The maintained docs moved to US spelling with it.
- **Two checkouts can run the gate at once.** Playwright takes its port from
  `PORT`, so a worktree beside the main tree no longer tests the other tree's
  code by accident.

## Nothing is deleted without asking (2026-09)

### Added

- **Deleting a spare line asks first.** The Delete button on a spare line fired
  straight away. A line is tuned over a season and there is no undo behind it,
  so it now goes through the same confirm as everything else destructive.
- **Deleting a lane note asks first.** Same change, on the lane notes inside a
  session.
- **Unlinking a ball from the catalog asks first.** The photo and the specs come
  off the ball when you unlink it, and that was not said anywhere.
- **The crash screen offers a way back in.** Beside Reload and Export backup
  there is now Restore a backup, which is the only useful move when a reload
  does not clear the crash.

### Changed

- **A file that is not a backup says so.** Picking the wrong file used to show a
  message about a token at a position. It now says "That file is not a Headpin
  backup."
- **A backup from a newer version says what to do.** It asks you to update the
  app rather than reporting a version number.
- **A first restore onto an empty device stops downloading a copy of nothing.**
  Restoring onto a device that already holds sessions still writes the safety
  copy first, and now asks you to type REPLACE, the same as the Settings
  restore.
- **A frame's strike and spare marks are read from its shots on import**, never
  from the file. A hand-edited backup can no longer install a frame that scores
  one way and reads another (ADR-078).

### Fixed

- **History says when it could not read your sessions**, instead of showing an
  empty list that reads as "you have never bowled".

## Restores land properly, and the header comes back (2026-09)

### Changed

- **The header takes its time.** It flipped away and back fast enough to read
  as a snap; it now glides over the same travel.

- **The header is either there or gone, never half way.** It used to follow
  your thumb pixel for pixel, which left it stuck at heights too short to read
  and too tall to be out of the way. Scrolling down takes it away, scrolling
  back up brings it back, and it animates itself between the two.

### Fixed

- **A backup no longer leaves a stray text file behind.** Saving a backup to
  Files dropped a small `.txt` next to it every time, holding nothing but the
  words "Headpin backup". The share carried a title, and iOS wrote the title
  out as a file of its own. Only the backup is shared now.
- **The x on a filter chip removes the filter.** On a phone it did nothing,
  however many times you tapped it, and the filter then seemed to vanish at
  random when you next opened the filters. The tap was always landing; the
  screen was rendering a stale copy of what was applied.
- **The first tap after closing a sheet works.** A closing sheet kept taking
  taps for the whole quarter-second it spent fading, so tapping the x on a
  filter chip, or the filter button again, did nothing and you had to tap
  twice. Every sheet and dialog in the app was doing this.
- **Opening the app with a history behind you goes to Home.** If you restored
  an older backup, one taken before settings were saved in the file, the app
  kept meeting you with "Start fresh" and an offer to restore, over the top of
  the seasons you already had. It now asks which hand you bowl with and lets
  you in.

- **Restoring a backup from Settings now reloads the app.** It used to leave
  the screen running on the data it had just replaced, so a restored drift
  model sat on disk while the old boards stayed on screen until you closed and
  reopened the app. The first-run restore always reloaded; now both do.
- **The header stops vanishing when you let go of a scroll.** Dragging past the
  top or bottom of a list and releasing it made the phone's rubber-band bounce
  read as a real scroll, which pulled the header up and gave no way to get it
  back, because scrolling up ended in the same bounce. The bounce is now
  ignored at both ends.

### Changed

- **A restore from Settings no longer prints a "Restored N sessions" line.**
  The same counts are shown in the confirmation before you commit, which is
  where they are worth reading.

## Spare lines get a front door (2026-08)

### Changed

- **Spare lines is on the Home screen and in Settings.** It used to live only
  in the Stats menu, which meant the app could ask you to fill your spare lines
  in and then leave you to find them. It is still in the Stats menu too.
- **Game plan moved out of the shortcut grid into a card of its own**, above
  it, saying what it is. The grid is for the things you keep: your balls, your
  patterns, your notes. A game plan is a read of the history you already have.
  The card appears once you have twelve scored games, which is the point the
  briefing has enough behind it to say anything, and it stays out of the way
  while a session is running.

## The first ten minutes (2026-08)

### Added

- **The pin deck explains itself the first time you use it.** A line above the
  deck says to tap the pins left standing, because everything you do not tap
  counts as knocked down. It goes away when you tap Got it, and on its own once
  you finish a game.
- **Home now says what the app is before you have bowled anything.** A device
  with no sessions leads with one card: score your first night, and a way to
  start. The shortcuts sit below it, where they always were.
- **Next steps on Home, based on what your data is missing.** Add the balls you
  throw, write down your spare lines, add the pattern you bowl on, note what a
  lane does. Two at a time at most, each one turns up only once it would be
  useful, each disappears once you have done it, and Not now retires one for
  good. Balls and spare lines are both offered straight away, since you can
  answer them without leaving the house.

## A first run that starts by asking what you are (2026-09)

### Added

- **A proper setup flow.** The app used to open on a question about which hand
  you bowl with, in a box floating over an app you had never seen. It now opens
  on a welcome screen that asks whether you are new or restoring a backup.
- **Restore from the first screen.** Coming back on a new phone no longer means
  setting the app up first and importing afterwards.

### Fixed

- **Restoring a backup no longer overwrites the handedness you were just
  asked for.** Your backup carries that setting, so restoring now skips the
  question entirely instead of asking it and then quietly changing the answer.

### Changed

- **A new app icon**: a bowling pin drawn as artwork rather than an emoji
  flattened into a shape, which at home-screen size read as a white blob.

## The app is called Headpin (2026-09)

### Changed

- **Bowling Companion is now Headpin**, at headpin.app. The home screen used
  to read "Bowling", which is a folder rather than a name.
- **Backups are named `headpin-...json`.** Files exported before the rename
  still import: the format identifier inside the file is unchanged, and only
  the filename moved.

### Added

- **A stable app identity in the manifest.** Without it a browser works out
  which app is which from the start URL, so changing that path later would
  have looked like a different app, with its own icon and its own empty
  history.

## A night you can post (2026-08)

### Added

- **Share a night as a picture.** A share control in the session header, and an
  offer once a game is finished, draw the night as a card: the series, every
  game score in scoresheet boxes, the average, high game, strike and spare
  rates. It goes to the share sheet where there is one and downloads where
  there is not.
- **Share the stats you are looking at.** From the Stats menu. The card
  describes the filtered set and names the filters on it, so a picture cannot
  quietly claim a wider scope than the numbers it shows.
- **A preview before either one goes anywhere.** The card is on screen, at full
  size, before the Share button does anything.

### Changed

- The backup reminder now outranks the share offer. They never appear at once:
  one asks for something your scores need, the other for something optional.

## The app asks harder when your scores are not safe (2026-08)

### Changed

- **The backup reminder now knows whether you installed the app.** On the home
  screen, nothing changes: it asks after three unsaved sessions. In a browser
  tab it asks after one, and stops taking Later for an answer after two, or
  after five days. iOS clears a site's data seven days after your last visit,
  and the old sixty-day limit was warning about scores that were already gone.
- **Later buys two days in a browser tab, not seven.** Long enough to finish
  the night, short enough to ask again before the data can be cleared.

### Added

- **A save prompt during the session, once a game is finished.** Browser tabs
  only, and it shares the file straight from the prompt rather than sending you
  to the backup screen. The reminder on Home only speaks when you come back,
  which is no help if closing the tab is the last thing you do.

## Back out of the catalog lands where you were (2026-08)

### Added

- **Filter History and Stats by event.** The session description ("League",
  "Practice", a tournament name) joins alley, pattern, game and lane as a
  filter, offered from the values already used rather than typed again.

### Changed

- **A night picked out of the session trend lists every game it was made of**,
  in the order bowled. High and low alone hid the shape: 150/240 and 195/195
  both read as one number.
- **The metric notes are down to the two that say something.** Pocket, strike,
  first ball and average were explained by sentences that restated their own
  labels, and the info control is gone where there is nothing to open.

### Fixed

- **Backing out of the ball catalog no longer drops you on Backup & restore.**
  A pushed screen and a Settings section shared a URL segment, so
  `#/settings/arsenal` read back as the Settings section "arsenal" rather than
  the arsenal pushed over the Settings tab, and Settings rendered its fallback
  section. Settings sections are now written behind their own `section`
  segment, so no overlay can be mistaken for one.
- **A tap right after closing a sheet no longer does nothing.** Closing a sheet
  asks the browser to collect its history entry, and back() lands a moment
  later; a screen opened in that gap wrote its entry straight away and the
  pending pop took it back off. The write now waits for the pop.

### Changed

- **The arsenal no longer carries its own catalog shortcut or its reordering
  hint.** The catalog is a row in Settings and a push from the dashboard.
- **History and Stats no longer cross to each other from their headers.** Both
  are tabs in the bar underneath, one tap away either way.

## The back-swipe is the platform's (2026-08)

### Changed

- **Backups can go straight to iCloud Drive, Drive or Files** through the share
  sheet, rather than downloading onto the device the data is already on. Files
  are now named by the minute and carry their session count
  (`bowling-companion-2026-08-28-1930-212s.json`), so a folder of them sorts
  and tells you which is the fuller history (ADR-067).
- **Restoring a file older than what you have now warns you first**, naming how
  many sessions you would lose, instead of showing two counts side by side and
  leaving you to subtract them.
- **The "add to home screen" advice stands on its own** rather than hiding
  inside the backup reminder, where anyone who backed up regularly never saw
  it. On an iPhone that advice is the thing that actually protects your scores.
- **The backup reminder escalates.** It says how long it has actually been, and
  once enough has piled up it stops offering "Later", since a reminder that can
  be dismissed for ever never reaches the person dismissing it (ADR-067).

- **History and Home open instantly on a long history.** Loading sessions used
  to make one database request per session and per game, and every screen paid
  for every shot ever recorded even when it only listed dates and scores. On a
  five-year history that was 3,336 requests; it is now 3. History went from
  381ms to 17ms, Home to 6ms, and the Stats tab roughly halved. Nothing about
  what you see changed (ADR-066).

- **Game by game, Open frames and Spare lines moved into one menu** in the
  Stats header. They used to be rows under the ball table, which is the bottom
  of a long scroll. Spare lines left the dashboard to join them, next to Open
  frames: that screen names the leaves you keep missing, this one is where the
  line for shooting them lives (ADR-063).

- **Swiping a screen away no longer draws the screen underneath twice.** Pushes
  carried a back-drag of their own, added when an installed iOS PWA had no
  swipe at all. iOS has one now, so a single drag ran both: the OS slid a
  snapshot of the previous screen in from the left while the app slid the live
  one right. The app's version is gone, and the gesture is the platform's
  (ADR-065). The back chevron is unchanged.

## A ball's detail page is a place of its own (2026-08)

### Fixed

- **Swiping back from a catalog ball no longer lands on the dashboard.** The
  detail page was local state inside the catalog, so it left no history entry,
  and one edge-drag fired the detail's dismiss, the catalog's dismiss (they
  share an edge, and the gesture bubbled) and the platform's own back at once:
  three screens for one swipe. The open ball now lives in navigation state and
  the URL (`#/home/catalog/ball/<id>`), so back pops it and stops, and a link to
  a ball reopens it.

## Every MOTIV ball links to MOTIV (2026-08)

### Added

- **Game plan**, from Home: pick a location and a pattern, or neither, and the
  app reads your own history back at you. What you average there against
  everywhere else, which ball carried, which game of the night treats you best,
  how your spares hold up, and the line you actually played last time. Each
  callout carries what it is based on, and anything that has not got enough
  behind it says so rather than guessing. Nothing is recommended: you do not
  pick a ball at random, so the screen describes what happened and stops
  (ADR-064). Tap any of them to land on the Stats tab, filtered to that
  location and pattern with the chart already on the number it was talking
  about, and tap "Last time" to open that night (ADR-065).

- **A link to the manufacturer's own page**, under the specs on a ball's
  screen. MOTIV's licence asks for it so their specs can be checked at the
  source, and it is a separate field from the citation, so a ball whose numbers
  were read elsewhere still points at MOTIV for the ball itself (ADR-064).

## The rest of MOTIV, covers unclassified (2026-08)

### Added

- **Forty-eight more MOTIV balls**, the ones whose coverstock MOTIV never
  explain: the Sniper, Recon, RX1, SX1, TX1 and Tank lines among them. Their
  cover reads as MOTIV write it with the category left "Unclassified", so they
  are searchable and complete on every other spec but do not answer a
  coverstock filter. A hundred and eighty-five MOTIV balls now.

## Fourteen MOTIV balls whose covers MOTIV explain (2026-08)

### Added

- **Fourteen more MOTIV balls**, the ones whose spec cell names a coverstock
  without saying its type. MOTIV expand six of their acronyms in their own
  copy, so HFS reads as a solid and HVH as a hybrid on their say-so rather than
  on the shape of the letters (ADR-063). The Revolt and exclusive Jackal lines
  arrive with them.

## Forty-seven undated MOTIV balls (2026-08)

### Added

- **Forty-seven more MOTIV balls**, the ones whose pages carry no release date:
  the Paranoia, Cruel, Forza, Freestyle, Primal, Tribal, Thrash and Venom lines
  among them, back to the original Tank and Jackal. A hundred and twenty-three
  MOTIV balls now, every one with a picture.

## Twenty-four more MOTIV balls (2026-08)

### Added

- **Twenty-four more MOTIV balls**, specs and photos both from MOTIV, carrying
  the run back from 2022 to 2017: the Tank, Trident, Forge, Jackal, Ripcord and
  Supra lines among them. That is every MOTIV ball whose page carries both a
  release date and a cover the catalog can classify.

## Colourways fold into one ball (2026-08)

### Added

- **A ball sold in several colours is one ball again.** MOTIV file each
  colourway as its own product page, so the Aspire staged four times over. The
  pipeline now folds them before promote, and each colour keeps its own photo:
  the catalog lists one Aspire and one Ascend, badged "4 colors", and their
  detail pages swipe through the four (ADR-062).

## Twenty more MOTIV balls, newest first (2026-08)

### Added

- **Twenty more MOTIV balls**, specs and photos both from MOTIV, working back
  from the most recent: Primal Rage Evolution, Raptor Rush, Subzero Forge,
  Pride Liberty, Supra GT, Venom EXJ, Max Thrill Solid, Evoke, Tank Rampage
  Pearl, Crimson Jackal, Raptor Fury, Nuclear Forge, Pride Dynasty, VIP ExJ
  Sigma, Supra Rally, Primal Shock, Jackal Ambush, Iron Forge, Blue Tank and
  Ripcord Launch. Fifty MOTIV balls now, every one with a picture.

## MOTIV's own site becomes a catalog source (2026-08)

### Added

- **MOTIV balls read from MOTIV**, not a third-party database. MOTIV granted use
  of their site's data, so the pipeline now has a `motiv` route with its own
  parser, and its readings count as the manufacturer's own (ADR-061).
- **Ten more MOTIV balls**, specs and photos both from MOTIV: Jackal Onyx,
  Evoke Hysteria, Forge Fuel, Max Thrill Hybrid, Shadow Tank, Pride, Top Thrill
  Solid, Top Thrill Hybrid, Jackal and Trident.
- **Photos for Forge and Jackal Ghost**, which had specs but no picture.

## MOTIV's top 15 balls added to the catalog (2026-08)

### Added

- **10 new MOTIV balls**: Apex Jackal, Black Venom, Hyper Venom, Jackal Ghost
  V2, Lethal Venom, Nebula, Primal Ghost, Raptor Reign, Steel Forge, Supra
  Clutch. Specs and images sourced from bowwwl.com under MOTIV's data license.
- **Image added for the existing Venom Shock**, which had specs but no photo.

## Stats gets its own tab, and two ways to cut it (2026-08)

### Added

- **Stats is a tab of its own**, next to History rather than a pane you swipe
  to inside it. The two share one filter: narrow the sessions on History, tap
  the chart icon, and the numbers are for exactly those games. The history icon
  on Stats goes back the other way. See ADR-057.
- **Filter by game number.** A row of chips for the position in the night, so
  every number on the screen can be read for your third game alone. It travels
  between the two tabs like the location and pattern filters do.
- **Open frames**, from the Stats tab: how often frames go open and roughly
  what that costs, with makeables, washouts and splits broken out under the
  headline and a bar per night so you can see it moving. The leave list is
  makeables only, and reports opens a game rather than a raw count, since a
  right-hander leaves more 10 pins than anything else and the total says as
  much about the first ball as about the spare (ADR-055, ADR-058, ADR-059).
- **First ball average** on the Stats tiles: pins knocked down by the average
  ball at a full rack, off the same balls as strike and pocket.
- **Any stat can be graphed.** Tap a tile on the Stats tab and the trend line
  below becomes that stat by session: strike, spare, pocket, carry or first
  ball, as well as the average it always showed. Each night's value is the same
  calculation the tile above it uses, so the two can never disagree. The
  definition moved onto the chart, behind the info control in its header
  (ADR-061).
- **Game by game got the chart.** The same metric picker, plotting one stat
  across every first game, second game and so on, above the table that shows
  three at once. Four slots are visible and it scrolls sideways past that.
  Tapping a slot narrows the whole tab to it (ADR-062, ADR-063).
- **The same picker works inside a session**, where the points are games rather
  than nights: strike, spare, pocket, carry or first ball, game by game. The
  score line stays as the average. A game still being bowled is plotted, since
  its rates are real and it is the game you care about, and only its average is
  missing, which breaks the line at that point rather than plotting a zero.
- **The best pocket, carry and strike rate are called out** in the ball table.
  A ball needs at least 10 fresh-rack balls to be in the running, so one good
  night with a new ball cannot take the crown, and nothing is highlighted until
  two balls qualify, since best of one is not a comparison. A tie lights both.
- **Game by game**, from the Stats tab: every first game against every second
  game, with average, strike and spare on one column set and pocket and carry
  on the other. Slots with fewer than three games are greyed rather than
  hidden. Tapping a row narrows the whole Stats tab to that slot (ADR-056).

### Changed

- **The filters collapse into a button.** Location, pattern, game and lanes now
  open in a sheet from a round control in the header, which carries a badge
  when anything is on. What is applied stays on screen as a row of chips you
  can tap to remove. A twelve-lane house used to wrap the filter onto three
  rows and push the first number most of the way down the screen; with nothing
  filtered it now takes no room at all (ADR-060).
- **The leaves grid is three cards to a row, not four.** A tabular "100%" and a
  "10/10" will not both fit a quarter of a 390px screen, so the count had been
  quietly clipping. Made-over-chances sits hard left and the rate hard right in
  every cell.

- **Spare lines moved off the tab bar** to the dashboard, alongside the arsenal
  and the catalog, and adds through its nav bar instead of a floating button.
  Stats took the slot. The old `#/spares` link now opens the dashboard.

## Dark mode, native navigation, and one design language (2026-07 to 2026-08)

### Fixed

- **The History trend line now respects the lane filter.** Location and
  pattern already narrowed it; lanes did not, so selecting a pair changed every
  other number on the screen and left the line alone. A game that never touched
  a selected lane now leaves the line, and a night left with no games leaves it
  entirely. A score cannot be split below the pair it was bowled on, so the
  filter applies per game rather than per frame.

- **"Games behind this column" says what it means.** The drill-down is headed
  by the ball alone now, with "Usages in game 3" under it, and each row carries
  the event, the lanes and the pattern as well as the alley and the date. The counts are
  still there, with the rate beside them: `P 7/7 100%`, `C 6/7 86%`, `S 6/7
  86%`, tinted once a rate is worth noticing.

- **The session sheet scrolls to the game you asked for, not past it.** It
  used `scrollIntoView`, which aligns to the viewport and scrolls every
  ancestor on the way, so inside the sheet the heading landed about a panel's
  height too far up. It now scrolls the sheet's own pane.

- **A ball's leaves read in the same order as the leave cards.** They were
  ranked by how often the ball left them and cut at four, so a split could sit
  ahead of a makeable and the rest were not shown at all. They now group the way
  the cards below do, makeables then washouts then splits, and the row scrolls
  sideways instead of stopping at four.

- **The last ball of the 10th no longer counts as a missed spare.** A leave off
  the 12th shot has no spare behind it, but the leaves card scored it as one, so
  a 10 pin left with the game already over pulled the 10-pin conversion rate
  down. Leaves now carry two numbers: how many times the shape was left, and how
  many of those a ball followed. The rate reads off the second, and the cells
  show `made/chances` with a muted `+N` for the leaves nothing could follow. Tap
  a group heading for the definition. The same fix stops a frame still being
  bowled from reporting its open leave as a miss.

### Added

- **Tighter spacing on the score-entry screen.** The gaps above the session
  header, under it, around the game chips and between the scorecard and the
  shot panel each came down a step. Nothing moved or resized, so the tap
  targets are what they were.

- **A trend line across sessions, on the History stats.** One point per night,
  oldest on the left, with a faint dot for every game behind it so a 170/240
  night is not read as two 205s. It follows the filters, so narrowing to a
  house or a pattern narrows the line.

- **Pocket and carry on the ball's own row.** The collapsed row now reads
  `P 84 · C 69 · S 65 · 31`, so the three rates and the sample size are
  legible without expanding the table (which still spells them out in full).

- **The trend lines answer back.** Tapping the History trend marks the night
  with a faint rule and names it below: alley, event, games, average, high and
  low. Tapping that card opens the session. The per-session score line works
  the same way for games: its card goes to that game on the session sheet.
  Inside a session one game is chosen at a time and both tabs read it: the
  stats scope to it, with a "Game 3 only" banner, and the sheet scrolls to it.
  Only the stats mark the chip, since only there does the choice change what is
  on screen; on the sheet a chip is a place to scroll to, so it stays plain,
  and clearing the choice is done on the stats tab.

- **A drill-down lands on the frames it was about.** Tapping a game behind a
  ball opens that session's sheet, scrolled to that game, and the shots thrown
  with that ball tint for a moment and fade. It is a background tint only, so
  nothing moves; with reduced motion the tint simply stays put.

- **The ball each frame opened with, in the corner of its box.** The session
  sheet marks every frame with the ball that threw its first shot: the catalog
  picture where there is one, the ball's initial where there is not. Reading
  down a game now says which ball was up without reading a word.

- **Ball performance reads as a table.** The card no longer folds away, and
  its rates sit in columns under P, C, S and Balls headings rather than running
  along the row as prose, each with its percent sign. Whichever ball row you
  had open survives a trip into a session and back, and History and a session
  sheet each keep their own.

- **Tabs remember where you were.** Leaving History and coming back keeps the
  pane, the filters, the lane selection and the scroll position. Kept in
  memory for the app run, not stored: a reload starts clean.

- **A spare line for your strike ball, stored as a move.** A leave's saved line
  is real boards thrown with a plastic ball, which is wrong the moment you shoot
  that leave with something that hooks. Each leave now also holds a move: stand
  two right of wherever you are playing, pull the arrows in three. It applies to
  whichever strike ball is up, off that ball's own strike line, so it survives
  the lane changing and follows you across the bag. Either half stands alone if
  the leave only moves your feet. See ADR-053.

- **The app offers to save the line you just threw at a leave.** After any spare
  attempt at a leave you have no line for, made or missed, a dismissable line
  offers to keep it, already filled in with what you threw. It used to appear
  only after a make, and it opened an empty form.

- **Borrow another leave's line.** At a leave with nothing saved, a control
  beside the Intended eye lists every spare line you have and drops its boards
  into the box. Some leaves are one shot: a 6 and a 6-10 are thrown at the same
  pin. It only fills the box; whether it becomes that leave's answer is the
  prompt's job after the shot. See ADR-054.

### Changed

- **Changing ball changes the line to that ball's line.** Throw ball A on one
  line, switch to ball B and shoot a different one, then switch back: the box
  kept B's line. Different balls want different parts of the lane, so the box
  now shows the line for whichever ball is selected, and keeps what is there
  only when that ball has no line on record. At a leave it prefers your own
  attempt at that leave with that ball over the saved line for the leave, which
  cannot say which ball it belongs to. See ADR-052.

- **The leaves card drops the leaves you never had a shot at.** A leave off the
  last ball of the 10th has no spare to make, and it used to sit on the card as
  a bare `0/0` with a muted `+1` beside it explaining why. The card now carries
  only leaves a ball actually followed, ranked by those chances. Nothing about
  counting changed: what a ball leaves is still every leave, still on the ball
  that threw it. See ADR-051.

- **Sheets and dialogs now split on one rule: you type in a sheet, you answer a
  dialog.** The ball editor was a sheet and the session editor a centred dialog,
  though they are the same object. Everything you enter data into now rises from
  the bottom edge and can be dragged back through it: the session form, the oil
  pattern form, the lane pair, adding a catalog ball. The keyboard is the reason,
  not the size of the form. A centred dialog holding a focused field gets shoved
  half off-screen on iOS, while a sheet is already anchored to the edge the
  keyboard arrives at.

- **Adding a spare line is where your thumb is.** It sat as a small button in
  the screen's heading while the identical action on Home sat in the floating
  corner button. Both tabs use the corner now, which is what §7b of the design
  language already said.

- **The Active tab opens when nothing is running.** It used to be greyed out in
  the tab bar, which is a dead control that explains nothing. It is a place with
  nothing in it, so it says so and offers to start a session.

- **Form fields, labels and dialog bars all come from one place now.** Field
  chrome was spelled out by hand in seven forms and five of those copies had
  lost their background class, so those inputs fell back to the browser's own
  control colour: a warm grey block in a blue-slate app, worst in dark mode.
  Every field now draws from a single style module, field labels are sentence
  case rather than the small uppercase group heading, and the session and oil
  pattern forms commit through the same bar as the ball editor: close leading,
  tick trailing.

- **Home has a title, and its shortcuts fill the grid.** Every other tab led
  with its name and Home did not. Five shortcut tiles across three columns also
  left a hole in the bottom-right corner; three thirds then two halves fills
  both rows. Destination names are sentence case throughout ("Lane notes",
  "Oil patterns", "Backup & restore").

- **The shot panel fits beside the pin grid without scrolling.** Its right
  column ran 100px taller than the left, so the notes field sat under the tab
  bar. The eyebrow rows were the cost: each held a 17px word and a 14px eye
  icon, but the icon was a full 44px button and set the row's height. The eye
  keeps its 44pt hit region and gives up the box, the way a chip does.

- **The shot panel labels sit above their fields.** STANCE and TARGET were
  parked on the field's own top border as an outline notch, which only works
  while the label is short relative to the box. These labels are nearly as wide
  as the numeric fields they name, so the notch ate the whole top edge and read
  as a label dropped on top of the box.

- **Round buttons on the nav bars, and a back control that is just a chevron.**
  The back control lost its label: naming the screen underneath ("‹ Settings")
  only worked while a screen had one way in, and it started naming places you
  had not come from. A sheet's close and confirm are a cross and a tick in the
  same round shape, so the ball editor's header no longer mixes an icon with a
  word.

### Fixed

- **Four overlays stopped blinking in and out of existence.** Adding a catalog
  ball, replacing all data, editing the lane pair and the first-run handedness
  question all appeared or vanished on a single frame while the sheets beside
  them slid. Every overlay goes through the one motion implementation now, and
  the session panel no longer carries a second hand-rolled copy of it.

- **The install prompt leaves the way it arrived.** It was laid out against the
  bottom edge but animated as a centred dialog, so it sat at the bottom of the
  screen and then scaled away into the middle.

- **The edit prompt on a finished game stops reappearing when you cancel it.**
  Tapping a board or notes field on a completed game raises a confirm before
  anything is rewritten, and the tap is vetoed on pointerdown so the field never
  takes focus. iOS Safari focuses a form control on tap anyway, veto or not, and
  a focused field asks to edit again the moment the dialog hands focus back on
  close, so Cancel raised the prompt straight back and only Edit escaped it. A
  locked field now hands focus back immediately.

- **The shot notes field fits three lines.** Every form control is forced to
  16px on a phone to stop iOS zooming in on focus, so notes were showing under
  two lines of text in a box sized for the 11px desktop metric.

- **The empty session list says something.** Home and History rendered a dashed
  grey box with one sentence, and that sentence told you to start a session
  "from the home tab" while you were standing on the home tab. Both now use the
  app's one empty state, and Home offers the button rather than describing it.

- **The add-game button is not a black slab in light mode.** It wore `bg-ink`,
  which inverts to near-black on a cream page and out-shouted the selected game
  chip beside it. It now wears the same skin as an unselected chip.

- **Error text uses the danger token.** Six places used a raw red from the
  Tailwind palette, which does not lift for dark mode the way the token does.

- **Leaves made in the 10th frame are counted.** A leave was read from the first
  ball of a frame only, which is the whole story in frames 1 to 9 and misses the
  10th, where a bonus ball is thrown at a full rack of its own. A 10th of strike,
  strike, 9 left a pin that appeared in no count anywhere, and the ball that
  threw it was credited with nothing. Every ball thrown at a full rack now makes
  a leave, attributed to the ball that threw it, and a spare made off a bonus
  ball counts as a conversion. See ADR-049.

- **The lane a game starts on is now visible while you bowl it.** Lanes were
  always per game, and so was the starting lane, but nothing on screen said
  which lane frame 1 was on, and the lane editor only opens itself for a game
  whose lanes are unset. So when the house's system failed to cross and started
  a game back on the lane before, there was nothing to notice. The lane editor
  now names the game it is about to change, in its title and above the starting
  lane, and says plainly that it changes that game and no other. The Lane row on
  the scoring screen names the frame its highlight belongs to, so a game that
  starts on 8 and shows a lit 7 on frame 10 reads as the fact it is rather than
  a contradiction.

- **The dashboard's shortcuts no longer move you to Settings.** Lane Notes, Oil
  Patterns and Backup opened from the dashboard used to switch you to the
  Settings tab on the way, so going back showed Settings for a moment before
  landing home. They now slide in over the tab you were on and go straight back
  to it, and their back control is the chevron alone rather than naming a screen
  you never visited. Reached from Settings, they are unchanged.

### Added

- **Pocket and carry percentages, guessed from the leave.** A fresh-rack first
  ball now carries a pocket verdict, worked out from what it left standing and
  flipped in one tap from the corner of the pin deck. The stats screens report
  what share of balls found the pocket and what share of those carried, which
  splits a bad game into "not getting it there" and "getting it there and it is
  not carrying". Old shots are read under the same rule, so history is not
  blank. See ADR-046 for the table.

- **Tap a stat to read what it means.** Pocket, Carry, Strike and Spare each
  explain themselves in one line when tapped, on the tiles and on the rows of a
  ball's table. Tapping again puts the line away, since a definition is read
  once and then in the way.

- **A score trend for the session.** Score by game as a line, the session
  average as a dotted rule, and the high and low games marked. A game that was
  never scored breaks the line rather than being drawn through.

- **Ball performance, by game.** The ball usage card now opens into pocket,
  carry and strike rates per ball, broken out by game number, with that ball's
  most common leaves. Every rate is the plain count, with the number of balls it
  came from next to it, and the list is ordered by balls thrown so the ball you
  actually use leads. Filter by pattern, alley or lane and the whole table
  follows. Tapping a game number opens the games behind that column, and tapping
  one of those goes straight to that game.

- **A repeatable way to add balls to the catalog.** Every ball used to be added
  by hand, so the catalog sat at 50 while the USBC approved list ran to
  thousands. A run now picks its own scope (a date range, a brand, or a named
  list), and everything after the reading step is mechanical: values only enter
  the catalog quoted from a named source, sources that disagree raise a conflict
  instead of being averaged, and a ball whose name matches one already there is
  held back rather than added twice. Ball images from every source are now
  framed identically, so no ball renders larger than its neighbour in the grid.
  See ADR-043 and ADR-044.

- **Seven more balls in the catalog,** all with photos: Absolute Reign, Code
  Green, DNA Coil II, Monsoon, Phaze Crimson, and the !Q Tour 30 and !Q Tour
  A.I. Tropical Surge gained its per-weight numbers, its release date and a
  photo.

- **Five Roto Grip balls,** all with photos: Attention, Gremlin Tour-X, Hustle,
  hyped UP! and Transform Pearl.

- **Six 900 Global balls,** all with photos: Gear Mark, Honey Badger Wine Pearl,
  Origin, Perfect Reality, Vengeance Returns and Viking Conquest.

- **Fixed:** after a 10th frame of two full-rack shots (strike then strike), the
  next game's first frame carried the ball and line from the *first* of them.
  It now carries the last one thrown. A spare attempt in the 10th still never
  seeds anything, since it was aimed at a leave. See ADR-045.

- **Seven Motiv balls,** all with photos: Covert VIP ExJ, Evoke Mayhem, Frenzy,
  Max Thrill Pearl, Sigma Tour Pearl, Supra Sport and Venom Hysteria.

- **Back closes whatever is in front.** The phone's back gesture already closed
  pushed screens; now it also closes the sheet or dialog on top of them, the
  ball editor and the start-session form included, exactly as Escape does on a
  keyboard. One gesture closes one layer, and the screen underneath stays where
  it was.

- **Screens now push like an app, not a web page.** Your arsenal, the ball
  catalog, a catalog ball's details and every Settings section slide in from the
  right with the same nav bar: a back control that names where you came from
  ("‹ Settings"), the title in the middle, and one action on the right. You can
  drag from the left edge to go back. Adding or editing a ball is now a
  dismissable card rather than a form wedged into the list, and linking a ball
  to the catalog is a full-screen search you can't miss, it used to hide below
  the fold. Lists that are empty explain what belongs there and offer the button
  to start.

- **Everything moves the way you would expect.** Sheets and dialogs rise from
  the bottom and drop back through it (drag one down to dismiss), pushed screens
  slide back out to the right instead of blinking away, and switching tabs
  travels in the direction of the tab you tapped. Going back from a screen you
  opened from another screen now returns to that screen rather than closing
  everything.

- **The home page leads with the action.** Starting a session is a round button
  in the bottom-right corner, with the resume pill beside it when a game is
  live. The shortcut tiles are smaller and now cover Arsenal, Catalog, Line,
  Lane Notes and Oil Patterns.

- **Appearance has its own settings page**, split out of Preferences.

- **Spare lines open the editor on a tap.** The lane view moved to an eye button
  beside the shooting-line boxes, where it costs no extra row.

- **Ball photos look right in dark mode.** They sat on a white tile that the
  dark theme never touched; that tile now follows the theme, and the Pyramid
  Path photo has had its white backdrop cut away.

- **Ball photos, and more balls.** The catalog now shows a real product photo
  for every ball that has one, all framed the same way — square, evenly
  margined, and transparent so they sit right in both light and dark mode. Balls
  outside the Storm family can be added now too: Pyramid joins the brand filter,
  and plastic spare balls get their own **Polyester** coverstock filter instead
  of showing as unclassified. Newly in the catalog: Roto Grip Gem, Roto Grip Halo
  Pearl, Storm !Q Tour Edition, and the Pyramid Path.

- **Corrected ball data.** Pitch Black was listed as a 2025 ball; it's from 2014.
  Zen Master and Wolverine now carry their 12 and 13 lb specs, which the
  catalog was missing.

- **Oil patterns have their own settings page.** Settings → Oil Patterns lists
  every pattern you've used, and lets you add or rename one and give it a link
  to its pattern sheet — usually a PDF. Where a pattern has a link, its name in
  the session panel becomes tappable, so the sheet is one tap away mid-session.
  Renaming a pattern now updates it everywhere, including your past sessions and
  stats. Deleting one that sessions still use archives it instead: it disappears
  from the picker for new sessions, and your history keeps its name.

- **Your line fills itself in from the last time you threw that ball.** Pick a
  ball and, if the line box is empty, it fills with the line you used for that
  same ball — preferring the same lane, reaching back through the game and
  earlier games in the session. Shooting a spare with your strike ball inherits
  that ball's strike line, ready to adjust off. A saved or session spare line
  still wins, and anything you typed yourself is never overwritten.

- **Dark mode.** The app follows your device setting out of the box, and
  Settings → Preferences lets you pin Light or Dark instead. Your choice is
  applied before the app draws, so there's no white flash on open.

### Changed

- **Importing a backup now replaces everything, instead of merging.** The file
  you import becomes your data, exactly as it was when you exported it — nothing
  is blended with what's already on the device. Because that deletes anything
  not in the file, the app shows you what you're about to lose, asks you to type
  REPLACE, and downloads a copy of your current data first. **Note:** you can no
  longer combine two devices by importing one into the other.

- **Spare % is now your makeable-spare rate.** Washouts (the head pin left
  standing with a gap behind it, like 1-2-10) no longer count towards it, the
  same way real splits never have. Tap the Spare tile to see the rule.
- **Leaves are grouped as Makeables, Washouts and Splits**, each sorted by how
  often you've faced them. The "rare leaves" section is gone.

- **Every control is now big enough to hit.** Buttons, filter chips and icon
  buttons meet Apple's 44pt minimum. The worst offenders were the Arsenal
  row's edit and delete buttons, which sat side by side at 32px with one of
  them destructive.
- **Text is bigger and darker where it was hard to read.** Nothing sits below
  11px any more, and low-contrast grey body text has been darkened.
- **One colour means one thing.** Success was previously green in one place
  and a different green in another; warnings, errors and success now each
  have a single treatment that works in both themes.
- **Lane filters remember where you were.** Picking lanes at one location, then
  looking at another, no longer throws the selection away: the other location's
  lanes filter nothing, and coming back restores what you had picked. The chips
  and the Clear button always show what is actually filtering.
- **The app starts faster.** The ball catalog, the arsenal editor and the lane
  view load when you open them rather than on every launch, which is about 8%
  less to download before the first screen paints.

### Added

- **Back works.** The system back button (and the left-edge swipe) now closes
  the screen you are on instead of the whole app, one screen at a time. A
  reload returns you to where you were rather than the home tab, and screens
  have addresses, so a link can point at a session or a settings page.

### Fixed

- **The home buttons no longer jump on arrival.** The + button and the resume
  pill appeared a little high for a moment, then dropped into place, because the
  tab-switch animation moved the frame they were positioned against.
- **Start a session, cancel, start again, and the form is there.** The second
  time it opened invisible: you could tap its fields but not see it.
- **The pin numbers on spare cards are readable.** At 9px they were far too
  faint against their circles, in both themes.
- **The breakpoint now shows when you shoot a spare with a hooking ball.** It
  was hidden on every spare attempt; it's hidden only for your plastic spare
  ball now, which is the ball that actually has no breakpoint.
- **A saved spare line can no longer wipe a line you just set.** The lookup ran
  in the background and could land after you'd changed balls, clearing the box.
- **The "Save spare line" prompt renders with its tint again.** It referenced
  a colour that was never defined, so its interior was transparent.
- **Errors are announced to screen readers.** Every failure banner was
  previously silent.
- **Dialogs and sheets handle the keyboard.** Escape closes them, Tab stays
  inside, and focus returns to whatever opened them.
- **The status bar is legible when installed to the Home Screen.** It was
  white-on-cream.

## Spare lines behave like every other line (2026-07-22)

### Fixed

- **The green Final dot is always on the drawn line.** When your aim can't
  reach the pin, the ball rides straight — the dot now sits where the shot
  actually finishes instead of floating on the pin it never reaches, and the
  `Final` label names that board. The pin still turns red to say you missed
  it (ADR-033).

### Changed

- **Spare lines answer the view toggle.** Switching to Top-down on a spare
  now slides the lane aside and stacks the board controls in a side column,
  exactly as a strike line does — the two views were diverging for no reason.
- **A spare line's stance drives its slide and laydown.** Type a stance and
  both follow through the drift model (ADR-030), the same way score entry
  works. The slide tick shows on the spare lane surface too.
- **The spare form's board boxes match the shot panel** — Stance and Target
  with headings on the box border, and a `Slide → Laydown` readout under
  them. The standalone Laydown box is gone; drag the peg to override it.
- **Tapping a spare goes straight to the lane.** The form in between is only
  reached by pressing and holding a card, which is also where you change the
  pins or delete the spare. The lane saves what you set on close, hook
  timing included — previously the save dropped it.
- **The visualizer takes a Stance** on the Spares tab, since that is now the
  only place a spare line is edited. Laydown follows it through the drift
  model, exactly as in score entry.
- **Spare cards read `Stand` / `Arrow`**, with `Slide → Laydown` derived
  underneath, instead of `S / L / T`. The `Pin -0.2` line is gone: it was a
  straight-line board that ignored hook, and the lane now shows the real
  finish honestly.
- **The drag handle is gone from spare cards** — press and hold anywhere on a
  card to pick it up and reorder; let go without moving and its details open.
- **The pin deck is drawn taller.** The triangle was compressed to the point
  of looking flat; rows now sit 6 plane-units apart (was 5), which is as far
  as the drawing extent allows. No geometry changed — the rack is decorative.
- **The read-only `Bkpt` box is gone from the lane controls.** It could only
  ever be changed by dragging the breakpoint, which already labels itself on
  the lane.

## The Actual line records your slide (2026-07-21)

### Changed

- **The Actual line now takes Slide and Target**, not Stance and Target — you
  don't observe your own stance after a shot, you observe where you slid
  (ADR-032). Intended still takes Stance. Old shots keep what they stored:
  a recorded stance shows as its derived slide until you next edit that shot.
- **Every board box has its own heading**, printed on the box's top border.
  A filled-in `23` says whether it's a slide, a stance, or a target without
  you having to remember the column order — and the heading costs no height.
- **The ball is its own control.** Its thumbnail and name sit at the top of
  the shot panel; tapping opens a picker of your arsenal with the current ball
  ticked. The `BALL` label, the select chrome, and the second "manage arsenal"
  icon are gone — managing the arsenal is a link inside the picker.
- **Notes is two lines and scrolls**, instead of one line that grew and pushed
  the panel down.
- **Breakpoint reads `Bkpt 15.5 (42ft)`** instead of `Bkpt 15.5·42ft`.
- **On a finished game, the confirm prompt now appears on the tap itself** —
  for the ball, the board boxes, and notes. Previously the field focused and
  the keyboard opened before the prompt could stop you.
- **Intended shows its derived Slide** beside Laydown; **Actual shows its
  Laydown and estimated breakpoint.**

### Fixed

- **The ball picture no longer blinks back to the placeholder on every shot.**
  Moving between shots rebuilds the shot panel, which restarted the image's
  fade-in each time even though the browser already had the picture. A source
  that has decoded once now paints straight away.

### Added

- **The Actual line opens in the lane visualiser too.** It starts with the
  laydown and target pinned, so the first thing you can drag is where the
  ball actually finished — the rest of the line re-solves around it.
- **Locked pegs show a lock and can be released from the number itself.**
  Tapping a locked stepper unlocks it; previously locks were only reachable
  by tapping the peg on the lane.

### Changed — shot panel

- **The shot panel no longer scrolls.** Ball, both lines, and notes now fit
  on one screen with every board filled in (360px, down from ~474px). The
  two full-width "View … line" buttons became an eye control in each line's
  heading row, and the derived boards read as one chain —
  `Slide 24 → Laydown 21 → Bkpt 1·28ft` — in the order the ball meets them.
- **Consistent panel styling.** One label scale, one corner radius, one field
  treatment (recessed until focused), and lining figures throughout, so entered
  numbers and derived numbers are told apart by weight rather than by boxes.

## Completed games confirm before an edit (2026-07-21)

### Changed

- **Editing a completed game asks first.** The first change you make to a
  finished game — a pin tap, the ball, a line, notes, the lanes, or a drag
  in the lane visualizer — is held back and a confirm appears instead, so a
  stray tap can no longer silently rewrite a recorded shot (there is no
  undo). Confirm once and the rest of the game edits freely; cancel and the
  next attempt asks again. Returning to the game (or switching to another
  and back) asks again. Viewing is untouched: the scorecard, the deck, and
  the lane visualizer all read normally. Games in progress never ask.

## Resume + catalog-restore fixes (2026-07-20)

### Fixed

- **Leaving the Active tab mid-frame no longer loses the second ball.**
  Re-opening the scorer with a frame that had only its first (non-strike)
  shot recorded resumed at the *next* frame, leaving the second ball
  unenterable. It now resumes at ball 2 with the correct standing pins —
  including games already stuck in that state.
- **The ball catalog repopulates after a backup restore.** Restoring a
  backup carried over the catalog version marker without the catalog data,
  so sync considered itself up to date and the catalog stayed empty. Sync
  now re-downloads whenever the local catalog table is empty.

## UI/UX audit pass (2026-07-20)

### Changed

- Settings is grouped under "Bowling", "Data & safety", and "Support"
  headings, and the Backup & Restore row now shows the last backup date
  (or "Never backed up").
- Dashboard/History session cards: the alley name wraps instead of
  truncating, the games · average line is larger, and the ACTIVE badge now
  means "has an unfinished game" rather than "last opened".
- Ball catalog: active filters show as removable chips under the search bar
  while the filter panel is closed.
- Stats: spare/split leaves are sorted by attempts, with under-sampled
  leaves grouped in a dimmed "Rare leaves" section.
- Score entry: section labels bumped from 10px to 12px for alley
  readability; the notes box starts at two rows and grows with content.

### Fixed

- The "Game lanes" dialog no longer re-opens on every return to the Active
  tab — it auto-opens at most once per game, before any shots are bowled.
- Screen-reader labels added to the settings rows, home shortcut cards, and
  session cards, which previously announced as unnamed buttons.

## iOS rotation viewport recovery (2026-07-19)

### Fixed

- **Taps land where you tap after rotating.** Rotating out and back left iOS
  holding the document scrolled 62px, so every button had to be tapped slightly
  above itself until you relaunched the app. The app never scrolls the document
  by design, so any offset is now clamped back to zero — except while you're
  typing, since iOS scrolls the page to keep a focused field visible.

- **The mobile tab bar no longer leaves a permanent blank strip below itself
  — after rotating back to portrait, or after dismissing the on-screen
  keyboard.** The app shell is now `position: fixed; inset: 0`, so the browser
  resolves its size against the live viewport on every paint. All JS viewport
  measurement is gone; iOS has nothing left to report stale. Found by shipping
  five candidate fixes behind a runtime switch and testing them back to back on
  a real installed PWA — see `docs/VIEWPORT-BUG.md` for the four earlier
  attempts that failed and why.

## Settings: feedback + donation links (2026-07-19)

### Added

- Two new rows in Settings: "Send feedback" opens a Google Form in a new tab;
  "Buy me a coffee" opens a Buy Me a Coffee donation link.

## Breakpoint is display-only in score entry (2026-07-19)

### Changed

- Score entry's Intended line no longer has a typeable breakpoint field —
  only stance and target. Once both are set, a read-only breakpoint chip
  (matching the existing laydown chip) shows the derived apex; tapping it
  opens the lane visualizer, which is now the only place to edit breakpoint
  or hook timing. The chip only appears for a genuine hook (not a straight
  or unreachable line), and never appears on a spare attempt.

## Drift model: stance-zone drift + release offset (2026-07-19)

### Added

- **Drift zones** (Settings → Preferences): the single "laydown offset" is
  now a "release offset" plus three configurable stance zones (Outside /
  Middle / Inside), each with its own drift amount — where you stand on the
  approach can now change how much your feet drift before the slide. Defaults
  keep everyone's existing laydown calculation unchanged.
- A small "slide" tick now shows on the strike line visualizer at the derived
  slide-foot board, alongside the laydown marker.

### Changed

- The laydown calculation is now `laydown = stance − drift(stance) −
  release_offset` instead of a single subtraction; with default settings
  (drift = 0 everywhere) the result is identical to before.

## Data safety: persistent storage + backup nudges (2026-07-19)

### Added

- **Persistent storage request.** On launch, the app asks the browser to
  make its IndexedDB storage persistent (best-effort; reduces the chance of
  Safari evicting data). The result shows as a status line in Settings →
  Backup & Restore.
- **Backup reminder banner** on the dashboard: after 3+ sessions since your
  last export (or 3+ sessions total if you've never backed up), a
  dismissible banner offers "Export backup" (jumps to Backup & Restore) or
  "Later" (snoozes for a week). On iOS Safari (not installed) or Android,
  the banner also offers to open the install prompt, noting that installing
  protects data from iOS's 7-day cleanup for non-installed PWAs.

## PWA native-feel polish + update flow (2026-07-19)

### Added

- **iOS "Add to Home Screen" now looks like a real app** — status bar
  overlays the page (with safe-area padding added so content doesn't sit
  under it), and the home-screen icon/title are set via new iOS meta tags.
- **Update-available toast.** The service worker no longer silently swaps
  itself and reloads mid-game; when a new version is ready, a small toast
  offers an Update button so you choose when to reload.
- **Install-app sheet** (component only, not yet wired into the UI) offering
  the native install prompt on Android/Chrome and static "Add to Home
  Screen" instructions on iOS Safari.

### Changed

- Buttons/links now respond instantly to taps (`touch-action: manipulation`),
  removing the double-tap-zoom delay.

## Root error boundary (2026-07-19)

### Added

- **A crashed render no longer whitescreens the app.** A root error boundary
  wraps the app; on an uncaught render error it shows a recovery screen with
  a Reload button and an Export backup button (works independently of the
  crashed tree) instead of a blank page. No crash reporting/analytics added.

## Fresh-rack bonus ball seeding fix (2026-07-19, ADR-029)

### Fixed

- **10th-frame bonus ball after a spare no longer inherits the spare's line/ball** —
  it now seeds from the most recent strike-attempt (fresh-rack) shot.

## Honest lines: derived laydown, real breakpoints, peg locks (2026-07-09, ADR-028)

### Added

- **Your line now starts where the ball actually lands.** A new "Laydown offset"
  setting (Settings → Preferences, default 6 boards) derives the laydown from
  your stance; drag the laydown point to override it for a single line. The
  scorer shows the derived laydown as a chip on the Intended line — tap it to
  open the lane view.
- **Tap a point to lock it.** Locked points (laydown / target / final, up to
  two) get an amber ring + 🔒 and never move — drags, steppers, and edits that
  would push them all stop at the wall.
- **"Pocket" / "Re-aim" chip** snaps the final back to the pocket (strike) or
  the leave's ideal aim (spare) whenever it's off.

### Fixed

- **The breakpoint can no longer appear below your target.** Straight, inward,
  and unreachable lines show no breakpoint at all — the marker only appears
  when the ball genuinely swings outside the target board.
- **Spare hooks can't draw off the lane / off the screen anymore.**
- **Spare attempts open the lane view in spare mode** — aimed at your actual
  leave, not the pocket.
- **Hook sliders have no dead zones** — their ranges are computed live from
  what the line can actually do, with the bounds shown at the track ends.

### Changed

- **The lane view header is gone** — the lane renders full-height; close (top
  right), view toggle and hook options (top left) float over it.
- **The replay button is gone** — tap anywhere on the lane to re-roll the shot.
  The animated ball is now clearly a ball (amber) and fades out at the pins.
- **In/out arrows (◀ ▶) replace − / +** on the lane view's board steppers,
  matching the score-entry screen; direction is handedness-aware.
- **The pin deck is less compressed** — bigger pins, taller rack.

## Aim cascade on walled breakpoint drags (2026-07-05, ADR-027)

### Added

- **Dragging the breakpoint past what hook timing allows now moves your aim
  with it** — the line follows your finger instead of resisting; whichever of
  target/laydown you touched least recently gives way (ADR-027).

## Unified hook timing, magnetic breakpoint drag (2026-07-04, ADR-026)

### Added

- **Strike and spare lines now share one hook model** — the same "Hook start" and
  "Hook length" sliders shape both; the old "Breakpoint distance" slider is gone (ADR-026).
- **The breakpoint marker is draggable in both modes and chases your finger** —
  dragging solves both timing knobs at once ("magnetic" drag).

### Fixed

- **A lofted (off-lane) laydown no longer pushes the breakpoint marker off the screen.**

### Changed

- **Existing strike lines keep their tuned breakpoint depth** (automatic migration);
  untouched lines adopt the new, more realistic skid→late-hook default look.

## Late-hook breakpoint rail, top-down camera stays put (2026-07-04, ADR-025)

### Fixed

- **The breakpoint rail reaches all the way out.** Dragging it now sweeps out to a sharp late hook near the gutter instead of stalling partway across the lane.
- **Straight-down-a-board lines put the breakpoint at the target**, not down at the foul line.
- **The camera stays top-down after you drag a point** — it used to snap back to your previous angle on release.

## Draggable breakpoint, auto-hook, tunable spare hook, visualizer polish (2026-07-03, ADR-024)

### Added

- **Drag the breakpoint again.** The breakpoint rides a rail: drag it and the strike line reshapes — how far down-lane the ball reaches before hooking back — and can never draw an impossible wiggle. The stored breakpoint always matches what's drawn.
- **Hook options.** A "⋯" button opens hook controls. Strike lines get a **Breakpoint distance** slider; spare lines get **Hook start** and **Hook length** sliders (how early the ball leaves the skid and how long it takes to recover into the pin).
- **Replay button** re-rolls the ball down your line; it also replays after you tweak a value.
- **Board ruler.** Labelled board numbers sit along the foul line so dragging reads in boards at a glance. Each peg (laydown / target / breakpoint / final) now has its own colour, and labels no longer overprint each other.

### Fixed

- **Dragging is accurate.** Handles now track your finger exactly and reach the lane edges (the old mapping ignored the letterboxing around the lane).
- **You can type in the number fields.** They used to fight every keystroke; typing now commits when you leave the field or press Enter, with −/+ steppers for quick nudges.
- **Grabbing a handle no longer flattens the view for good** — it snaps flat while you drag, then returns to your previous angle.
- **Spare Final handle** now sets depth as well as board when you drag it up/down.

### Changed

- **Every strike line curves by default** (auto-hook); a dead-straight line is just the case where the final sits on the aim line.

## Strike line is one smooth curve target→final (2026-07-01, ADR-023)

### Fixed

- **Strike line is smooth even on big crosses.** A line that crossed a lot (e.g. laydown 37.5 → target 19) used to ride the ball to the gutter and draw a hard corner at the lane edge. The strike is now a single smooth curve from the target to the final; when the line would run off the lane, the breakpoint is automatically brought nearer so the curve stays on the lane and smooth. Truly unreachable aims draw a smooth straight line (a guttering shot), with the pegs kept on the lane so you can always grab them.

## Strike line uses the spare curve; breakpoint is derived (2026-07-01, ADR-022)

### Fixed

- **No more S-shaped strike line.** The strike line previously could curve right then left between the target and the breakpoint (impossible for a real ball) when the breakpoint sat off the aim line. The strike now draws the exact same clean, one-direction curve as the spare — straight skid, single smooth hook, straight roll — so it can never wiggle.

### Changed

- **Breakpoint is now read-only — the rightmost point of the curve.** Instead of dragging the breakpoint to shape the line, the breakpoint board/distance are shown as a read-out of the curve's furthest-out point. You shape the line with laydown, target and final.

## Strike line rebuilt to match the spare (2026-06-30, ADR-021)

### Changed

- **Strike line uses the same clean curve as the spare** — straight skid, one smooth hook through the breakpoint, then a straight roll into the pocket — now on the linear lane mapping (no kinks). The breakpoint (board + distance) is the apex: the furthest-out point where the ball turns and hooks back. The line can never cross to the gutter side of the dashed focal, and the breakpoint clamps onto the focal if you drag it past it.

### Fixed

- **Inside aims no longer draw an impossible line.** When the aim already heads to the hook side, the curve previously bulged to the gutter side of the focal — physically impossible. The ball now always stays on the hook side of the focal, for every aim. If the aim is steep enough to send the ball off the lane, the ball rides the lane edge and the breakpoint/final cap at the edge — everything stays on the lane so the handles remain draggable (they no longer fly off-screen).

## Ball usage in stats (2026-06-30)

### Added

- **Ball usage on the History → Stats page.** A breakdown of how many frames and games each ball has been thrown in, across all sessions (respects the lane filter). A frame counts once per ball used in it; a game counts if the ball appears in any frame.

## Straight lines: linear lane mapping + decorative pin rack (2026-06-30, ADR-020)

### Fixed

- **Lines now render perfectly straight.** The dashed focal line and the spare ball's roll no longer kink near the pins. The lane's vertical scale had a bend at the head pin (added to spread the pin deck) that made every straight line bend on screen — now the scale is linear, so straight is straight, in both top-down and bowler views.

### Changed

- **Pin deck is now a decorative rack.** With the lane scale linearised, the pins are drawn as a fixed-scale 4-3-2-1 triangle (in the correct columns) rather than being placed by true depth. The ball still lands in the right pin's column.

## Spare ball path: skid → hook → roll (2026-06-30, ADR-019)

### Changed

- **Spare ball path redrawn as a real ball motion.** The spare line now rolls straight off the laydown, hooks once through a smooth curve, then rolls straight into the pin — instead of the old fixed bow. The curve now responds to the laydown, can never cross to the gutter side of the dashed focal line, and never wiggles back on itself.
- **Focal guide sits exactly on the skid.** Fixed a rendering bug where the dashed focal line read as offset from the straight laydown→target segment (it was drawn as a single line across the pin-deck scale break).

### Fixed

- **Unreachable spares are honest.** If the pocket/pin sits on the gutter side of the straight focal line (no hook can get back out to it), the ball is drawn dead straight off the back of the lane and the leave pin turns red, rather than drawing an impossible curve.

## Spare lines: aim, hook, depth, pin deck (2026-06-29, ADR-018)

### Added

- **Derived spare aim point.** Viewing a spare line now auto-places the final target at the best spot to make that leave — the centre of the pin for a single, the pocket between the front two connected pins for a cluster, and a thin slide-across clip for splits (offset by the real slide angle). Back-row leaves sit at their true depth.
- **Smooth spare ball path.** The spare line draws a gentle curve from the target to the final point (the dashed focal line stays as the perfectly-straight reference) — no breakpoint needed, and the spare ball isn't drawn dead straight.
- **Configurable final depth.** A Final-distance (ft) control on the spare visualizer; spare pins aren't always on the front row.

### Changed

- **Pin deck redrawn.** The deck now renders as a proportioned 4-3-2-1 triangle of round pins instead of a flat smear, in both the strike-line and spare visualizers. Standing leave pins read bright; the rest ghost out. Point math still uses real lane distances — only the rendering is rescaled.
- **Spare lines drop the breakpoint.** Spare lines no longer configure a breakpoint or breakpoint distance (use hook strength instead). When a saved spare line auto-fills the line during scoring, the breakpoint field is hidden.

---

## Active-scorer fixes (2026-06-25)

### Fixed

- **10th-frame shot-3 spare bug (#4).** After a spare on shot 2, shot 3 is a fresh rack; it now shows a pin count or `X`, never an erroneous `/` symbol.
- **Leave tie-break sort (#5).** When two leaves have equal attempt counts, they now sort by fewer standing pins first, then lower pin number — producing a consistent, readable order.
- **Baby splits reclassified as spare opportunities (#6, ADR-016).** A new `isBabySplit` function identifies splits whose standing pins are all laterally adjacent (e.g. 3-10, 9-10, 5-6). These are counted as spare opportunities in the spare rate; wide splits (e.g. 7-10, 4-6) are excluded from both numerator and denominator. The Spares bar now shows a `non-splits` subtitle. Baby splits appear in the Spare rates leave table; only wide splits appear under Splits.
- **Save-as-you-go — no data loss on game-switch (#1, ADR-017).** Every submitted shot is persisted immediately (including mid-frame after shot 1 of an open frame). The live draft (ball/line/notes entered before recording pins) is flushed to the DB on game-switch, unmount, tab-background, and page-hide — as long as it has pin interaction.
- **Ball auto-pick removed; context carry (#2, #3, ADR-017).** The hardcoded "first ball in list" default is gone. Shot 1 of any frame carries ball + line + notes from the previous same-lane frame in the current game, then from the most-recent same-lane frame in earlier games of the session. Spare attempts default to the spare ball (if configured) else the shot-1 ball. Fresh-rack bonus balls (10th after strike/spare) carry from the shot just thrown.

---

## Catalog v3: colorways + PDF seeding (2026-06)

### Added

- **Lane line visualizer (ADR-011 – ADR-015).** A fullscreen view that draws your
  line over a wood lane as a real shot — a straight skid along your aim, a hook
  that starts gently at the arrows, steepens to peak at the breakpoint, then eases
  to a near-straight finish into the pocket — with a drag-to-tilt camera (a framed
  top-down ⇄ bowler-eye view) and direct drag-to-edit pegs (laydown, target,
  breakpoint, final) plus matching numeric inputs. A dotted **focal line** (your
  laydown→target aim extended down the lane) marks the boundary the ball can never
  cross: it rides the line on the skid and only ever peels to the hook side, and
  once it starts hooking it never swings back. Your laydown and target stay exactly
  where you put them; the breakpoint and final are dependent — on a wide or steep
  aim the breakpoint slides gutter-ward to the furthest apex a smooth, on-side hook
  can actually reach. The laydown can loft off the edge of the lane. In the bowler
  view the lane is centred and the inputs drop to a bottom bar;
  top-down keeps them on the side. Reachable from score entry, the spare-line form,
  and Settings. Adds `breakpoint_distance` and `final_board` to the line model (the
  v2 `hook_start_distance` peg was removed).

### Fixed

- **Catalog stuck on a stale ball count.** Devices stayed on an old catalog (e.g. 12 balls) even after a larger catalog deployed, and refresh didn't help. Client sync now **upserts the full catalog** (updating existing balls and removing stale ids) instead of append-only, and `catalog.json`/manifest are fetched **NetworkFirst** so a new catalog syncs on the first refresh (ADR-010). Corrected specs, colorways, and images now propagate to already-synced devices.
- **Ball detail opened as a broken inline panel.** Tapping a catalog ball now opens a proper full-screen modal (brand/name in a sticky header, dismissable with an X, no Back button) that always opens at the top, instead of an `absolute` panel that appeared above the scrolled list.

### Added (more balls + tooling)

- **2022–2024 SPI catalogs parsed.** Each catalog year uses a different weight-table layout, so there's a per-format parser: `parse-catalog-columnar` (2022 + 2023, transposed tables) and `parse-catalog-2024` (per-row, values-after-weight). 11 new Storm balls merged (Absolute, DNA, Fate, Phaze V, Revenant, Summit, Summit Peak, The Road, Absolute Power, Hy-Road Pearl, Electrify Pearl).
- **Manual ball add (`add-ball-manual` skill + `add-ball-image`).** Paste a ball's spec text + a direct image URL → entry added with a clean webp image. Added Wolverine and Zen Master (900 Global) this way.
- **Image denylist.** `fetch-images` skips ad-sheet carves known to be bad (wrong crop / dark background), so re-runs don't re-add them.

### Added (images)

- **Ball hero images (Phase 6).** `npm run fetch-images` extracts each ball's photo from its Storm ad-sheet PDF (carves the embedded JPEG, resizes to webp) into `public/catalog/img/`; `build.ts` merges a sidecar `images.json`. One image per ball (Storm ad sheets are single-color), shown in the row thumbnail and detail carousel.

### Changed

- **Catalog rows show specs on mobile.** The compact spec line (coverstock category · core type · RG · Diff) is now always visible on every catalog row, not just on `sm:` and wider.

### Added

- **Colorway display.** Catalog rows with multiple colorways show a "N colors" badge; the ball-detail page has a swipeable colorway carousel with pagination dots and the color name; the add-to-arsenal dialog has a colorway picker that saves the chosen `colorway_sku` on the ball.
- **Catalog seeded from Storm 2025 catalog.** 11 colorway-bearing Storm balls merged in (e.g. Tropical Surge with 4 colorways), via the new PDF pipeline.
- **Colorways schema (ADR-009).** New `Colorway { sku, color, imageThumb?, imageFull? }` and optional `colorways?: Colorway[]` on `CatalogBall` + `RawBall`; optional `colorway_sku?` on `Ball`. All non-indexed — no Dexie bump. UI (catalog-row badge, detail-page swipe carousel, arsenal colorway picker) is follow-on.
- **Deterministic PDF seeding pipeline (ADR-009).** `npm run usbc-index` (USBC PDF → searchable `usbc-index.json`), `npm run parse-catalog` (SPI year catalog → staging seed file, all three brands), `npm run parse-ball` (one tech-data PDF or pasted text → staging seed file). Ball name + brand reconciled against the USBC index; unresolved balls flagged for review. Wrapped in the `seed-catalog` skill. Costs ~0 model tokens vs LLM web search.

## Catalog v2: UX overhaul (2026-06)

### Changed

- **Catalog as full-screen modal.** `CatalogView` now renders as a `fixed inset-0 z-50` overlay, covering the bottom nav bar on all screen sizes.
- **Row/list view.** Catalog ball grid replaced with a compact single-column row list (thumbnail · brand · name · specs) for faster scanning and numeric comparison.
- **Dual-range slider: single track with filled segment.** RG and Diff sliders now render one track with the selected range highlighted; values commit only on pointer/touch/key release to avoid excess re-renders.
- **"Add to my arsenal" fix.** Fixed broken dialog from detail view — the confirm dialog is now always mounted at the overlay root, reachable from both list and detail view.
- **Spec list styling.** `SpecItem` rows in the detail panel are now rendered as key/value rows with a subtle divider instead of bordered white boxes that looked like input fields.
- **Arsenal: catalog specs line.** Arsenal ball rows now show a compact specs line (coverstock category, core, RG, Diff) when a catalog snapshot is present.
- **Arsenal: icon-only "Browse catalog" button.** The text label is dropped; the `BookOpen` icon remains with an `aria-label`.
- **Arsenal: weight field.** Add/edit form gains a weight selector (10–16 lb, default 15). Weight is saved on `Ball` and used to select per-weight specs from the catalog when the ball is catalog-linked.

### Added

- **"Owned" badge in catalog.** Catalog rows for balls already in the user's arsenal display a small "Owned" badge.
- `weight?: number` optional field on `Ball` type (non-indexed; no Dexie schema bump).

### Removed

- Release Year filter facet removed from catalog filters.
- "View on manufacturer site" link removed from catalog detail panel.

## Catalog v2: multi-weight schema + USBC discovery (2026-06)

### Added

- **Multi-weight ball specs schema.** `CatalogBall` and `RawBall` gain an
  optional `weights?: WeightSpec[]` array for per-weight RG/diff/mbDiff. The
  existing top-level fields remain the 15 lb default; `weights` is omitted when
  absent. Backward-compatible — no UI or sort/filter changes required.
- **USBC discovery script** (`scripts/sync-catalog/usbc/parse-usbc.ts`).
  Downloads the USBC approved-ball PDF, extracts all brand+name pairs
  deterministically (text layer; no OCR), and diffs against `balls.json` using
  `normalizeName`. Run with `npm run usbc-diff`. PDF cached in `tmp/` (gitignored).
- **Gather-ball-specs skill** (`.claude/skills/gather-ball-specs/SKILL.md`).
  Codifies the 2-source search protocol, field definitions, multi-weight rule,
  and post-add verification steps for adding new balls to the catalog.
- `DEFAULT_WEIGHT = 15` constant exported from `src/types/catalog.ts`.
- ADR-008 (multi-weight schema + USBC discovery) in `docs/DECISIONS.md`.

## Roadmap features (2026-06)

### Added

- **Bowling ball catalog.** Searchable, filterable reference catalog of
  manufacturer balls (Storm, Roto Grip, 900 Global, Motiv) with specs
  (coverstock, core, RG, Diff, MB Diff). Served as a static JSON from the CDN,
  hydrated into IndexedDB on first open, then searched/filtered 100% offline.
  Reached from a Dashboard widget and Settings → Arsenal; "Add from catalog"
  snapshots a catalog ball's specs into your arsenal. Data is hand-curated and
  source-cited (`scripts/sync-catalog`, `npm run sync-catalog`); see ADR-007.

### Changed

- **Inverted pin input.** Each shot now starts with all pins down; tap the pins
  left standing. Recording with no taps is a strike/spare. Stored data and
  scoring are unchanged (see ADR-006).
- **Slide-to-select pins.** Drag across the pin deck to toggle several pins in
  one stroke. The first pin sets the stroke's mode (select or deselect); the
  rest follow it, so a single drag never both adds and removes. Pure mode-lock
  logic in `src/lib/pinGesture.ts`.
- **Edit previous frames.** Tap any frame on the scorecard to re-score it; the
  frame highlights, the pin grid re-captures its shots, and totals + completion
  recompute on save. Later frames keep their recorded shots. Cancel restores the
  pre-edit state.
- **Deploy docs + skill.** `docs/DEPLOYMENT.md` documents the build + deploy
  flow (`npm run build` → `vercel --prod`, zero config). A local `deploy` skill
  (`.claude/skills/deploy/`) runs the verify-then-ship gate.

### Added

- **PWA / installable offline app.** App is now installable to the home screen
  and boots with no network. `vite-plugin-pwa` (Workbox) precaches the app
  shell on install; the service worker auto-updates on next load after a new
  deploy. Manifest uses felt-700 theme color and a 🎳 icon set generated by
  `scripts/generate-icons.mjs` (`npm run icons` to regenerate). IndexedDB data
  is untouched by the cache layer. Design:
  `docs/archive/2026-06-07-pwa-offline-design.md`.
- **Playwright smoke tests** (`e2e/`). Chromium-only, run against the dev
  server at 390×844. Covers: strike/spare/open scoring with running-total
  assertion, session persistence into history, and the export → wipe →
  import backup round-trip. Run with `npm run test:e2e`. Unit tests
  (`npm test`) remain Playwright-free via the vitest `e2e/` exclude.
- **GitHub Actions CI** (`.github/workflows/ci.yml`). Runs on push + PR to
  `main`: `npm ci` → unit tests → build (typecheck + bundle + PWA) →
  Playwright e2e. Uploads the Playwright report as an artifact on failure.
  README shows a status badge.
- **Per-game notes.** Each game gets an optional free-text note (ball, lane
  move, what worked). Edited in a collapsible field on the active session
  screen, saved on blur; shown under the game in History. New `notes?` field
  on `Game` — non-indexed, so no Dexie migration (see DATA_MODEL). Backup
  validation accepts it; old backups without it import unchanged.
- **Stats dashboard.** New "Stats" tab (5th) aggregating across all sessions:
  average score, high game, completed-game count, strike %, spare %, and a
  by-alley breakdown. Pure aggregation in `src/lib/stats.ts` (no schema
  change) over the existing session history; UI in `StatsView` + `Stats`.
  Metric definitions recorded in DECISIONS ADR-005. Bottom tab bar goes
  4→5 columns on mobile.

## Thermo-nuclear review (2026-05)

### Fixed

- 10th-frame strike + shot 2 saved no longer marks the game complete and
  silently blocks the required third shot. Mid-game reload now resumes the
  correct shot (regression test: `frameController.test.ts` "hydrates a
  partially-filled 10th frame requiring shot 3"). See ADR-001.
- Double-tapping **Add game** no longer creates two games with the same
  `game_number`. The read-then-add is wrapped in a Dexie `rw` transaction
  and the button is disabled while in-flight.
- Saving a frame no longer clears the status message or resets local scorer
  state. `ActiveGameScorer` keys its hydrate effect on `gameKey` only.
- All-gutter games (`final_score === 0`) can now advance to the next game.
- Backup import will not overwrite an unrelated local row when ids happen to
  collide. Merge now matches by content key (date + alley_name for sessions,
  session_id + game_number for games, game_id + frame_number for frames). See
  [DECISIONS.md ADR-003](./DECISIONS.md#adr-003--backup-import-merges-by-content-key-never-by-id).
- Backup validation now bounds `game_number <= 99` and `final_score in [0, 300]`.

### Changed (UI)

- Mobile-first redesign across all views; no horizontal page overflow at
  390×844. See [DECISIONS.md ADR-004](./DECISIONS.md#adr-004--mobile-first-at-iphone-390x844).
- Bottom tab-bar navigation on mobile (icon + label), top bar on `sm+`.
- Scorecard renders as a 5×2 grid of compact frame chips on `<sm`; falls back
  to the traditional 10-cell row on `sm+`.
- Pin grid drops the legend; "click pin to knock it down" is the model.
  Standing = outlined white, down = filled felt.
- `SessionForm` collapses oil pattern + notes behind a `<details>` disclosure.
- `ActiveGameScorer` no longer accepts six display props. Single `mode` prop.
- `ActiveSessionView` header compacts to back arrow + alley name + Add game.
- `BackupRestoreView` collapses to one card with two buttons + drop zone.
- `DashboardView` drops the marketing hero. Single H1 + form.
- `SessionHistory` becomes a clickable card list with inline score chips.

### Changed (internals)

- Pin helpers (`ALL_PINS`, `knockedDownCount`, `uniquePins`,
  `pinsClearedBetween`) moved to `src/lib/pins.ts`. `scoring.ts` and
  `scoreDisplay.ts` no longer carry their own slightly-divergent copies.
- Repository return types tightened to `Promise<number>`. `SaveFrameInput`
  collapsed to `Omit<Frame, "game_id">`.
- tsconfig now enforces `noUnusedLocals`, `noUnusedParameters`,
  `noFallthroughCasesInSwitch`.

### Added

- `docs/` folder with ARCHITECTURE, DATA_MODEL, DECISIONS, CHANGELOG, ROADMAP.
- Tests: 10th-frame strike chain (shot 3), 10th-frame hydrate-partial,
  10th-frame hydrate-complete, content-matched import merge,
  scorecard mobile-width regression. 21 → 26 tests.

### Removed

- `bowling-spec.md` — content split into `docs/ARCHITECTURE.md` and
  `docs/ROADMAP.md`.
- Unused `lane.700` and `lane.900` Tailwind shades.
- Duplicate `overflow-x-hidden` on `<main>` (kept on `html`/`body` only).

---

## [0.1.0] — Phase 1–4 foundation (2026-05)

- **Phase 1 — Project Scaffolding & Dexie DB Setup.** Vite + React + TS +
  Tailwind + Dexie. Repository helpers, scoring helpers, unit tests.
- **Phase 2 — Interactive 10-Pin Input & Scoring Engine.** `PinGrid` triangle,
  frame controller state machine, traditional scorecard with X / `/` symbols
  and rolling totals.
- **Phase 3 — Session Management & Entry UI.** Dashboard with start-session
  form, active session view, sequential game creation, session history.
- **Phase 4 — Backup, Restore & Data Safety.** JSON export with download,
  import-from-file with validation, merge with the local DB.
