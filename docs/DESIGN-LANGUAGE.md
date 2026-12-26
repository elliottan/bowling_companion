# Design language

How the app is put together on screen. This doc holds the *rules and the why*;
the components that enforce them are the source of truth for the markup:
`src/components/PushScreen.tsx`, `src/components/ui/*`, and the token block in
`src/index.css`.

The target device is a phone held in one hand (ADR-004: 390×844). Everything
below follows from that: thumb-reachable controls, one job per screen, and no
chrome that a desktop would justify but a phone would not.

## 1. Navigation: three shapes, and only three

| Shape | What it is | Use it when |
|---|---|---|
| **Tab** | The five bottom-bar destinations | Top-level areas the user switches between |
| **Push** | `PushScreen`, sliding in from the trailing edge with a leading back control | Going *deeper*: a list to a detail, Settings to a section |
| **Dialog / sheet** | `ConfirmDialog` and `FormSheet` | A *task* on top of the current screen, answerable and dismissable. Which of the two: §1a |

The distinction that matters: **a push is a place, a sheet is a task.** The
arsenal used to be a bottom sheet, which is why it never felt right: you
navigate *into* your arsenal, you do not perform it on top of something else.

`PushScreen` has two modes:

- `overlay` (default) floats above everything, tab bar included. For a screen
  reachable from several tabs (the arsenal, the catalog, a catalog ball).
- `inline` fills the current tab's scroll area, tab bar stays live. For a push
  *within* a tab (every Settings section).

And every push says how back closes it, in its required `history` prop
(ADR-272). `route` when the navigation state opens it (closing it is a
`dispatch`), so its history entry is what back pops. `layer` when the screen's
own component state opens it (closing it is a `setState`), so it goes on the
sheet back stack and back closes it before the route underneath. A layer
declared as a route is how back once skipped Compare and went Home.

Every push gets, without exception:

- a leading back control: the chevron alone, in a round button, labeled
  "Back" for screen readers. It used to name the screen underneath ("‹ Settings"),
  which read as a lie once the same screen could be pushed from several places:
  opened from the dashboard it named a tab the user had never navigated from;
- iOS's large title (ADR-226): the name leads the page in the `large-title`
  size, wrapped whole, and scrolls away with it; as it goes under the bar, the
  bar takes the name, centred, one line, truncated, in the `body` size
  semibold (17pt). So the name is on screen at every scroll position
  (ADR-198), and in full at the top. Off only where the page is one picture
  that starts at the top (the layout lab, a pattern's original sheet). A
  session draws its own: the alley large, the event, date and pattern under
  it, its bar keeping the stats, share and series. What the name belongs to (a ball's
  brand) is the `eyebrow` over it, and the page never repeats the name as a
  heading of its own;
- at most **one** trailing action, an `IconButton` (§1b). Four screens
  carry two. The layout lab: a share, which is what the screen is for once
  the numbers are right, beside a More that holds the bowler's PAP, hand and
  grip, set once and then read against, so the page is the ball and the
  numbers. The arsenal: the Ball graph glyph beside the Add, its door to the
  graph (ADR-262). The catalog: the same glyph beside the More, a toggle
  there that turns multi-select on and off (ADR-270). A catalog ball's page:
  Add to arsenal (the bag), then Add to compare right-most, each glyph
  wearing a plus (ADR-268, ADR-270). Two is the ceiling;
- in overlay mode, Escape + a focus trap (`useOverlay`).

Back out of a push with the chevron or with the platform's own back gesture
(Android's button, iOS's left-edge swipe). The app does not implement a
back-swipe of its own: competing with the platform's drew the screen underneath
twice (ADR-065). In the iPhone app the swipe is the shell's, and the screen in
front follows the finger it reports (`backGesture.ts`).

A sheet that lists numbers read through filters says which, as a `subtitle`
in its own bar: the title then sits leading beside the close with the scope
under it, and the bar never scrolls, so neither does the scope (ADR-130).

A **tab** has no nav bar: its title leads the page, in `TAB_TITLE` inside a
`TAB_TITLE_ROW` (`ui/typography`), a row as tall as the round controls that may
sit beside it, so every tab's title lands on the same line whether it has any.
Home is the exception, since it opens on the bowler (§4a).
History's round calendar switch sits beside its filter, trailing the title
(ADR-260), and shows or hides the month over the list. The glyph is the accent
while the calendar shows, ink while it is hidden. The month opens downward and
closes back up (`ui/Expand`, ADR-261), pushing the list down and drawing it
back up rather than jumping it.

**History reads by day** (ADR-252). Its sessions sit under a `GROUP_HEADING`
per day ("Thu, Nov 5"), so a row no longer repeats its date. Over them, on
until hidden, a month: each day bowled shaded by its average, ranked against
the other days shown rather than against fixed scores, so the month's best
night is the deepest and there is no legend to read. It follows the filters
as the list does. Its first and last weeks are whole, the days of the months
either side dimmed, and a night bowled there is shaded and tappable too. A tap
on a bowled day takes the list to that day; the arrows step a month; the
month's name lays a year's months over the days, only those inside the
bowler's history open to a tap (ADR-261), never the phone's own wheels, which
show every month.

## 1a. Sheet or dialog: you type in a sheet, you answer a dialog

Both are tasks on top of the current screen, and the split between them is the
keyboard, not the size of the job:

- **`FormSheet`** (`src/components/ui/FormSheet.tsx`) rises from the bottom
  edge, drags back through it, and carries the close leading and the commit
  trailing in its own bar. Everything you enter data into: the session form, the
  ball editor, a spare line, the lane pair, adding a catalog ball. Bottom rather
  than centered because that is the edge the keyboard arrives at; a centered
  dialog holding a focused field gets shoved half off-screen on iOS. On a
  phone it floats as an iOS 26 sheet does (ADR-186): 8px in from the sides and
  the foot, every corner 38px so it follows the phone's own, its round
  controls set in clear of the curve. The session sheet and the lane view's
  options float the same way. In the web app a sheet rides up on the
  keyboard while a field in it has focus, since the browser draws the
  keyboard over the page rather than making room (ADR-255). The one
  exception to the leading close is a sheet that has already applied everything
  as you went, the filter sheets being the only ones: there is nothing to cancel,
  so an X would be a lie about what leaving does. Those carry a tick trailing
  instead (`dismissAs="done"`), which reads as keeping what is on screen, and
  where the X would be, a glass "Clear all" capsule (`ClearAllButton` as
  `leading`) that undoes every choice in the sheet and is dimmed while there
  is none (ADR-253, ADR-256). Every filter sheet has it there and nowhere
  else: never a line of accent text at the foot. A sheet that only reads
  your own saved values back (the layout lab's "Reset to your saved
  settings") is a different action and keeps its button by the values.
- **`ConfirmDialog`** settles in the middle and scales back out. Questions with
  buttons, including a confirm that has to be earned by typing a phrase, because
  typing `ERASE` is answering rather than entering. In the iPhone app a confirm
  that is only words is asked by UIKit's own alert instead (ADR-232), with the
  destructive confirm in the system red; one that carries more than words, or
  has to be earned, stays the page's card.
- **Filters are a sheet, never a popover or a block.** Every list's filters
  (History, Stats, the catalog, Oil patterns) rise from the bottom edge in a
  `FormSheet` with `dismissAs="done"`, and apply as each choice is made, so the
  list shows the narrowing while the sheet is up. The catalog's list carries
  no chips of its own: its Filters button is lit, with how many are on, the
  sheet is where a filter comes off, and the count ("10 results") is the large
  title's subtitle rather than a row over the list (ADR-253). Opened inline they
  pushed every ball down the screen each time a chip was chosen; dropped down
  as a card over the list, the catalog's read as a web page's menu beside the
  sheets everywhere else.
- **A share preview is a sheet too.** The picture about to be sent, with its
  Share button under it and, on a link share, Save image in the bar
  (`ShareCardDialog`). It was a card in the middle of the screen, which the
  phone keeps for questions.
- **`AnchoredMenu`** (`src/components/ui/AnchoredMenu.tsx`) is the menu a
  tapped button opens beside itself: the scorer's More, the Layouts presets.
  Its scrim is transparent, not dimmed: a menu is anchored to the thing it
  acts on, and dimming would hide it.
- **No long press.** Nothing in the app waits on a hold (ADR-184). On the web
  a hold cannot be the iPhone's own context menu, with its lift and preview
  and haptic, so it was a gesture with no sign it existed, found mostly by a
  thumb resting mid-scroll. A row's tap opens it, and only that.
- **A row's delete is a swipe that asks** (`SwipeRow`, ADR-233). Swiped left,
  a History session, an arsenal ball or a pattern of the bowler's own slides
  aside to show a red Delete (Remove, for a pattern) and rests there. Tapping
  it raises the confirm; nothing is deleted by the swipe, and there is no full
  swipe that deletes on its own. The swipe takes the finger only once it is
  clearly sideways, so a scroll never catches a row, and one row is open at a
  time: touching anything else closes it, and that touch does nothing else.
  The row's own destination keeps its delete, which is the way a screen
  reader reaches it. Not on the session being scored, which is deleted from
  the Score tab.
- **A press dragged off a control presses nothing**, as a UIKit button's does
  (`src/lib/pressCancel.ts`, ADR-185). It is one listener for the whole
  document, so every button, link and role=button keeps to it without being
  told. A touch may wander a little past the edge and still count, and one
  that comes back before lifting counts again.

Before this rule the app had it both ways: the ball editor was a sheet and the
session editor a centered dialog, though they are the same object.

## 1b. Round controls on chrome

A control that sits on a nav bar or a sheet header is round and icon-only:
the back chevron, the trailing action, a sheet's close and its confirm. The
word is dropped, not the meaning, so `IconButton`'s required `label` carries it
("Back", "Save", "Add"). Use `IconButton variant="round"`, never a hand-rolled
circle. Both are glass (`.glass`): a translucent raised circle, a step of
light over the page, with a rim of light brightest on its top edge, a sheen
across its top half and the glyph in ink, as iOS 26 draws a bar button; the
commit (`confirm`) is the accent under the same rim (ADR-168, ADR-238).

**Pressed, glass swells.** Under the finger a glass control grows (a round
one by about a seventh, a wide pill a little), glows out from where the finger
landed and brightens, then springs back a touch past its size on release
(`.glass-press`). It never shrinks and dims: that is the older iOS's press.

**A control is drawn once, by the page** (ADR-241). The iPhone app once laid
UIKit's glass over a bar's controls while they sat still and handed back to
the page's copy whenever they moved, and the two copies never matched: the
icon flipped between two looks as a sheet rose or a screen slid. A control
never swaps for a look-alike mid-screen.

**Edit is a pencil**, on chrome and in content alike (ADR-179): the round glass
pencil in a bar turns a read screen into a form and becomes the tick that
saves, and an edit that belongs to one card (a lane's notes) is a compact
pencil in the card's heading row. The word "Edit" was kept on bars for a while,
and beside every other control on chrome being a glyph it read as the odd one
out. Words stay where a glyph would be a guess: a dialog's answers ("Edit",
"Replace", "Delete"), a toggle between two named views ("Top-down"), and a
quiet action inside a screen ("Edit shots", "Re-aim", "Presets").

A session is the one place an edit has no glyph: its large title is the
alley, the event, the date and the pattern, and a tap on them (or on the
alley in the bar, once it has scrolled there) opens the session's details,
as a contact's name does. With the session sheet up the same tap
puts the sheet away instead (ADR-183).

**Bars float, and the page scrolls under them** (ADR-168). A sheet's bar and
the status bar over a tab have no ground of their own: behind them is the
scroll edge (`.scroll-edge`), a wash of the page's color and a blur that both
fade out downward, so over an empty page it shows nothing and over content it
lifts the bar's title and buttons off what passes under. A push's nav bar, like
History's and Stats' headers, stands on the floating headers' ground
(`.floating-header-ground`, ADR-198): the page's own color nearly solid over a
blur, fading out just below the bar, so its title, which never fades, is never
words over words. A light haze across the whole bar was tried before and
removed, because it read as a dirty surface; the ground is the page's own
color, so over the page's empty top it is not there at all. A
sticky row inside a push or a sheet stops beneath the bar: the scroll area is
padded by the bar's published height (`--push-bar-h`, `--sheet-bar-h`) and a
sticky row at `top: 0` stops at that padding, so a push's row never adds the
height again (that counted the bar twice, and the list showed through between
the bar and the Bowling terms search). In a sheet an opaque one
reaches up behind the bar so the list passes under both as one band; in a
push it does not, because the large title sits above it and reaching up
covered it (ADR-226).

**The tab bar is the one capsule on the web and Android.** (The iPhone app
draws the system's own, ADR-161; what follows is the page's bar.) It floats over
the screen as a rounded bar with the active tab in a sliding pill, the way iOS
draws its tab bar, and the tab scrolls behind it: `<main>` runs the full height
and pads its end by `--tab-bar-h`, which the shell publishes and the floating
action row reads too. The list shows through under the bar, faded only a
little (`.scroll-edge-bottom`), and the capsule is frosted over it. The first
attempt left the list ending in a hard edge above a bar floating in empty page,
and a later gradient that went solid under the capsule read the same way: a
band the page stopped at, not a bar over it (ADR-171). The iPhone app's system
bar has no ground of its own either, so the page passes under it the same way.
Frost belongs where something passes beneath it: here, under History's and
Stats' floating headers, and in a menu over the page (ADR-185). Sheets and a
pushed screen's bar stay as they are.

## 2. Controls

`Button`, `IconButton`, `Chip`, `SegmentedControl` and `Fab` are the only
control primitives. Build from them rather than hand-rolling a button. Both `Button` sizes and `IconButton` clear
the 44pt minimum tap target structurally, and `IconButton` requires `label`, so
an unnamed icon button cannot be constructed.

The 44pt floor is a *hit* target, not a box. `Chip` and `IconButton compact`
both draw smaller than that and carry the target on an invisible `::after`,
which is how a control rides in a dense row without setting the row's height.
The expansion must not reach over a neighbouring control: `Chip` grows
vertically only, and `compact` grows upward only, because it sits in a heading
row with content directly beneath it.

`SegmentedControl` (`src/components/ui/SegmentedControl.tsx`) is one track with
N segments and exactly one selected: a theme, a handedness, a range. It is
drawn to UIKit's own metrics (ADR-228): a 32pt capsule in the system's flat
grey fill, with no blur, edge or shadow, and the answer an opaque raised thumb
inset 2pt that slides to the segment picked, labels at 13pt, the chosen one
semibold. Its hit region is still 44pt, so two stacked need 12px between
them. One exception to the 32pt: in a header row beside the round glass
controls (Stats' range) it is drawn 44pt, their height (`size="bar"`,
ADR-251), since a shorter capsule between a title and two 44pt circles read as
sunk below the line. It ticks in the store apps as the
choice moves (ADR-168). An accent-filled segment (ADR-182) read as a button
held down, and the tab bar's frosted capsule (ADR-189) floated over the page
at 48px as a web widget would, where the phone's control is set into it.

`Chip` is a filter capsule as iOS 26 draws one (ADR-230): off, the segmented
control's flat grey fill with no border, in ink; on, filled in the accent.
The two are one family of control, told apart by what a press means.

The one exception is a pick-one with more options than a track can hold. The
chart picker on Stats has eight, and eight segments in 390px are unreadable,
so it is a row of `Chip`s that scrolls sideways, exactly one pressed, with the
row cut off at the card's edge to say there is more (ADR-126). One line under
it always says what the picked metric counts: a definition behind an info
button was a tap nobody made (ADR-127).

**Press feedback is `active:`, never `hover:` alone.** `hover:` is compiled
behind `@media (hover: hover)` (`future.hoverOnlyWhenSupported` in
`tailwind.config.js`), so it does nothing on a phone, which is the target
device. It is set that way because iOS *latches* `:hover` on tap and clears it
only when something else is tapped: the session header and the series score
both kept their hover background after a tap and read as buttons stuck down,
and opening a sheet over one did not clear it either. `active:` releases on
pointerup and cannot latch.

**Color goes in a variant, never in `className`.** Tailwind resolves competing
utilities by stylesheet order, not attribute order, so a color passed through
`className` silently loses to the variant's. Add a variant instead, which is
why `danger-ghost` exists alongside `danger`.

Destructive actions: the trigger sits with the thing it destroys (delete lives
*inside* the ball editor, not as a third icon on the list row), and always goes
through `ConfirmDialog`. A session's are in its editor: each game in a Games
list with a red delete, and Delete session at the foot.

**Icons.** Lucide, at the size the control asks for, for anything universal: a
close, a share, a chevron, a trash. A *bowling* idea gets one of the app's own
glyphs from `src/components/icons/` instead, because the nearest Lucide
neighbour says something else: `Waves` for an oil pattern is water, `Crosshair`
for a spare line is a scope. They are drawn on Lucide's grid at stroke 2 with
round caps and take the same props, so every consumer accepts either.

## 3. Surfaces and color

Semantic tokens only: `surface`, `surface-sunken`, `surface-muted`, `ink`,
`ink-secondary`, `edge`, `accent`, `danger`, `success`, `warning`. Never a raw
Tailwind palette color (`bg-slate-100`, `text-red-500`) in app code: the tokens
flip between light and dark, the palette does not. That exact bug shipped once:
a hardcoded `slate-100` behind every ball photo, a white card glowing in dark
mode.

Depth: `surface-sunken` is the page, `surface` is a card on it, `edge` draws the
boundary. Cards are `rounded-xl` (`rounded-2xl` for a full-width empty state),
one `shadow-sm`, no stacked shadows.

**Controls are capsules; containers have corners** (ADR-187). A `Button`, a
`Chip`, a `SegmentedControl` (track and segment), the new-game button and a
pressed menu row are fully round at the ends, as iOS 26 draws every control.
Cards, fields, menus and sheets keep a corner radius, since they hold things
rather than being pressed.

**The one exception is the lane.** A pin deck is maple and a knocked-down pin is
tan, in a dark room as much as a light one, and a deck that went slate at night
would stop being a deck. `PinGrid` paints those colours literally and exports
`WOOD_PIN_DOWN` so the pocket toggle sitting on the same surface matches it
rather than repeating the hex. `LaneVisualizer` is the same argument at full
screen. Nothing else may reach for a raw palette colour, and anything that
does has to earn it the way these two did: by depicting a physical object whose
colour is not the app's to choose.

## 4. Lists and rows

Rows that belong together are **one card with hairline dividers**
(`src/components/ui/ListGroup.tsx`), not a stack of separate cards with gaps.
The gapped stack is what Settings, the lane notes and the oil patterns all had,
and five cards in a column read as five unrelated objects that happen to be
adjacent; one card says they are one list, and the `GROUP_HEADING` above it says
what they have in common. The divider is drawn by the row below as an inset
pseudo-element (`LIST_DIVIDER*`), starting where the text starts, because a
full-bleed rule under a leading icon cuts the icon column in half.

It is drawn as iOS draws an inset grouped list (ADR-191): 26px corners and no
outline, rows at least 52pt tall and 16pt in, the label at 17px in the body
weight, a 30px icon tile, the divider stopping 16pt short of the trailing edge,
and the heading in line with the rows' text.

**A card that is a button looks like one** (`.card-button`): Home's tiles and
its recent sessions are raised off the page, a step lighter at the top with a
rim of light and a soft shadow, and sink when pressed (they shrink a little
and darken, then spring back). They carry no chevron: the raise already says
they can be tapped, and a chevron in every tile's corner was clutter. Flat, they were the same slab
as the cards that only hold numbers, and nothing said they could be tapped. A
card that only shows numbers stays flat.

`ListRow` is the row: leading icon tile, label, one truncated line of secondary
text, and a trailing chevron. A row that *leaves the app* swaps the chevron for
an outward arrow, since the chevron means "deeper into this app" everywhere
else.

A list row is a **single tap target** that opens the thing. Secondary actions
move into the destination, not onto the row; the exception is a drag handle,
which is a separate control because it is a different gesture, and a link out
of the app, which is a different destination rather than an action on the row.
Rows carry a 48px leading thumbnail where one exists, title, and one truncated
line of secondary text.

## 4a. Home's profile rows

Home opens on the bowler, not on a menu (ADR-245). The greeting has the top
line to itself, with the app's mark (or the Pro mark) at its end. Under it the
**hero card**: the bowler's average, large, the last session's average beside
its label (green above the average, red below), the latest sessions as a line
with the average dashed across it, and **Start session**, the thing Home is
most often opened for. It is kept short on purpose, so the bowler's own things
and the tools still show on the first screen. Before the first finished game
the hero is the Start session button alone, and before the first session the
empty state is the whole ask.

Under the hero the **arsenal is one row that is plainly a button**: a few of
its balls overlapping, its name, its count and a chevron. It was a grid of
balls beside the greeting with no name on it, and read as decoration rather
than a way in. Then the spare lines, lane notes and Game plan as three
equal tiles, each with its count under its name, or while it holds nothing,
what it is for. Each tile is a picture card, like the tools below it: a
drawing in its own colours fills the top of the tile edge to edge
(`ProfileTileArt`: a spare line to a standing 10 pin, a spiral notebook, a
clipboard with the plan ticked off) and fades out just above the name, so the
name sits on the plain card in either theme. A bare icon over a caption read
as a settings row, not a place to go. Recent sessions are not on Home: History is one tap away, and
the hero already carries the last one.

The **tools are cards with a picture** of what each does, two by two: a line
hooking down the lane, a ball with its layout drawn on, an oil pattern's load,
real balls from the catalog. A row with a line under it described a tool; a
picture makes it something to try. The guides are one row under them. The
pictures are drawings (`ToolCards`), not the tools' own components, since a
card is a door. Settings keeps the plain `ToolsList`, which is a way back to
the same screens, not a showcase. Game plan stays with the bowler's
tiles, since it reads nothing but their games (ADR-146).

Home holds **one prompt at a time**: the backup card, else one setup step,
else the feedback ask, and none of them before the first session, where the
empty state is the only ask. The free web app does not ask to be added to the
home screen any more: the iPhone app is where games are kept now, and every
tab offers it in a bar above the tab bar (the icon, the name, Get, no close),
with "Get the app" in a wide screen's header instead (`GetTheAppBar`, ADR-280).
It stands apart from Home's prompts. A step the screen already makes elsewhere, the
arsenal's empty slot asking for the balls, is not made twice (ADR-150).

## 4b. Numbers on screen

A number carries its own definition or it does not go on screen. The group
heading above a stat is a button that opens what it counts (ADR-040), which is
cheaper than printing a sentence nobody reads twice.

Two rules learned the hard way:

- **An annotation that exists to explain why the number beside it looks wrong
  means the number is wrong for that card.** The leaves card once read `0/0`
  with a muted `+1` next to it, for a leave the 10th frame's last ball made and
  no ball could follow. The `+1` was repair work. The fix was to take those
  leaves off a card about converting, not to caption them (ADR-051).
- **Frequency and rate do not share a cell.** What a ball leaves is on the ball;
  whether you convert it is on the leaves card. Putting both in one number
  forces a denominator that is right for neither.

**A stats screen leads with one number.** The Stats tab opened on eleven tiles
of equal weight, and none of them read as the answer. It now leads with the
average, large, with the last five sessions against it, then a card per part of
the game: the first ball, spares, the balls. A number that only matters next to
another sits with it (pocket, carry and strike as one chain) rather than in a
tile of its own (ADR-126).

## 4c. Settings

Settings has iOS's large title: it scrolls away with the page, and the name
comes in small and centred in a frosted bar as it goes (`CompactTitleBar`,
ADR-191). History and Stats do not (ADR-242): their small title and round
controls share one pinned row, because a large title there was empty room
above the list.

Ordered by what a bowler can lose or must not miss, not by how often it is
opened. **Backup & restore leads, alone and louder than a row**, because the
games live on the phone and nowhere else (ADR-067). Then **Your bowling** (the
bowling profile, arsenal, spare lines, lane notes), then one **Tools and
reference** row that opens Home's list of tools (`ToolsList`), so a tool is
found from either door, then Headpin Pro, then **App** (the Live Activity and
Appearance), with **Support last** (feedback, privacy and terms), at the owner's
request: the app's settings are looked for before the way out of it. The bowler's name is a profile chip beside
the title (the first letter in a circle, then the name), not a row, and it is
where more profile features can grow. An on/off setting is a `ListSwitchRow`,
not a `ListRow`: the whole row labels HTML's own `switch`, which the phone
draws. A setting a bowler has to see to understand is a `ListRow` instead,
carrying its value ("On") before the chevron, and its page holds the switch
with pictures of what it turns on: "Live Activity", first in the App group,
opens the Lock Screen, the Dynamic Island and the Apple Watch drawn with a
sample game (ADR-244). A row appears only where the setting can do something:
Live Activity is in the iPhone app on iOS 18 or later (ADR-227), and nowhere
else. "Privacy and terms" pushes a screen in
Settings with the site page's own text (ADR-181), not a trip to the site. Rows
that leave the app, and that one, carry no sentence: a label that says "Privacy
and terms" or "Send feedback" has nothing a second line could add.

**Labs** is the owner's, for screens still being tried (the shot tracer): a
group above the version line that no bowler is shown, turned on and off on a
phone by seven quick taps on that line (`lib/labs.ts`).

## 4d. Lists that grow, and pages that are read

**A long list is rows of what you read first, not tiles of what it holds.** The
spare lines screen is a row per line thrown, with the leaves answered by that
line scrolling sideways along it, most-left first, and the rows ordered the same
way. The line is the first-class thing, the leave the item in it. Where a list
can be long, a filter that takes a deck of pins beats a scroll.

**A table fits the phone before it scrolls sideways, and its names never
scroll.** The Balls card sizes its five columns to sit beside the ball's name
on a 360px phone: 13px numbers, 9px headings that wrap, a 4px gap, and the name
taking what is left over two lines rather than one cut short (ADR-144). Only
narrower than that do its rows scroll sideways, together so the columns stay
aligned, with the picture and name pinned at the left on an opaque cell, so a
number never loses its ball. A ball's by-game table, which can be wider than
any phone, scrolls the same way with its row names pinned (ADR-139).

**A card never scrolls inside the screen** (ADR-196). It holds what it shows
in full, at most two rows of leaves or six balls, and the rest is one tap away
under a glass "View all" pill the card's width at its foot. A scroller in a
scroller was a second thing to find and to fight. A row of a few balls on a
page that is not a card (a catalog ball's Same core and Same cover) puts its
View all as accent text on the heading's line instead, as iOS puts See All
beside a section's title, and each ball in it presses like a tile
(`.tile-press`, ADR-257).

**Only a screen draws a scroll bar** (`.scrollbar-none`, ADR-196). A screen, a
sheet and a list that fills one keep the indicator iOS draws while the list
moves, which is where you are on a long one. Everything else hides it: every
sideways strip, cut off at its edge, which already says it scrolls, and every
small box inside a screen, a suggestion list or a menu.
`src/test/scrollers.test.ts` holds the rule for the sideways ones.

**A sideways scroller stops dead at its ends.** Every horizontal scroller
carries `overscroll-x-none`, not `-contain`: contain keeps the swipe off the
page but iOS still rubber-bands the scroller itself, and on the Balls card the
bounce dragged the pinned names off the left edge with the columns, so the
whole table looked like it scrolled. `src/test/scrollers.test.ts` holds the
rule. Vertical scrollers keep their bounce: down is how the app scrolls, and
the spring there says the end of the list.

**A page of settings that a thumb can wreck is read until the pencil.** The
Bowling profile shows its values and lets scrolling pass over them; the pencil
turns the controls on and swaps to a tick, which is the only place it saves. The
changes are a draft until then, and leaving drops them. A spare line and a ball in
the arsenal open the same way: their sheet comes up from a tap on a row, so it
reads the values as text, and the pencil in the bar turns the fields on. Adding
a new one opens straight on the fields, since there is nothing to read yet.
A ball's retire and delete sit under a More beside the pencil on the read
sheet, never as buttons across its foot: they are rare, and never what the
sheet was opened for. Both ask first; bringing a ball back does not (ADR-206).

**Pro shows as a taste, never a wall (ADR-163, ADR-167, ADR-173).** A locked
chart or card shows its first lines lightly blurred and fading out, with the
lock in the middle of them and the whole card as the tap: shown sharp, with the
mark below it, the card read as open. The mark on a card or a row is the lock
alone, never the word "Pro", which a screen of locks repeated over and over. A locked list shows its first rows in full, the
bowler's own numbers, then one more row blurred under the mark, and nothing
after it: one ball on Stats and Game plan (`lib/proPreview`,
`ProBlur`). Locked controls stay where they are, out of reach, under the lock
alone and the whole block as the tap (`ProVeil`, ADR-202, ADR-203): the lane's
fields lightly blurred, the layout lab's sliders drawn as they are (`clear`),
and each point of a line on the lane carrying a lock of its own. The mark holds
still: it does not ride along with the scroll. Only the controls Pro opens are veiled, never the
ones around them: in the layout lab that is the three sliders, and the PAP,
hand, grip, core and notation stay free (ADR-170). The values stay readable
beside them, since reading is free. The Pro page shows each thing Pro adds with
the screen's own component and sample numbers, never a drawing of it, since a
drawing reads as a mock-up. A screen with several
locked cards says what Pro adds once, in a banner at its foot, under the
bowler's own numbers. Nothing is a bar that takes height from what it sits over.
Every one of them opens the Pro page, which says what Pro is before anything
charges (ADR-164).

**Pro has its own mark (ADR-167).** The pin on graphite with gold bands and
"PRO" under it (`ProMark`). It is the Pro page's mark, the mark on every row or
banner that opens that page, and the app's mark on Home once the copy has Pro.
It keeps its own colors in every palette and both themes, as a logo does. The
small "Pro" label beside the bowler's name is the same graphite and gold.

**A hint can be waved away, and comes back.** Every hint has an action and an X.
The X is a snooze with an end, kept per thing it was about, not a permanent no.

**A report leads with its answers.** Game plan opens on one card of
you at that alley: your average, what it is read from, and your four rates.
Under it the balls are ranked by what you'd average with each, and the detail
is one tap down in a sheet (its lines are off the screen for now, ADR-163). A
ball's row says its estimate, marked with a tilde so it is never read as a
score, and a pill for its difference from your average; its sheet shows its
rates against every ball's and its top three leaves with the share made as a
percentage, never a sentence about what to throw (ADR-147, ADR-243). A line read across sessions names the
alley and pattern it was thrown on, since which pattern is half of what a line
means (ADR-148). Numbers in a table beat
the same numbers in sentences: the screen is read standing at the lanes.

## 4e. Type: the scale, and how it grows

Every font size is a name from the type scale in `tailwind.config.js`
(ADR-219), which is Apple's text styles in rem. Never write a size in pixels
(`text-[11px]`): iOS does not scale a pixel size with the phone's Dynamic Type,
and a test fails the build on one.

| Name | Size | Use |
|---|---|---|
| `large-title` | 34 | A tab's large title (`LARGE_TITLE`) |
| `title-1`, `title-2`, `title-3` | 28, 22, 20 | Headings inside content |
| `headline` | 17 semibold | A row's or sheet's title |
| `body` | 17 | A list row's label, reading text |
| `callout` | 16 | Form fields (also the floor iOS needs, so a focus never zooms) |
| `subhead` | 15 | Secondary lines, long reading text |
| `footnote` | 13 | Descriptions, labels over fields, dense numbers |
| `caption` | 12 | Small notes |
| `caption-2` | 11 | The smallest type: column headings, chart axes, badges |

Tailwind's own `text-xs` to `text-6xl` still work at their old sizes, on the
same multiplier, so older markup did not move; reach for a name first.

- **Nothing is smaller than 11 at the default size.** The one exception is the
  pin numbers in `MiniPins` (`pin-xs`, `pin-sm`: 6 and 7), drawn inside a
  pin 12 and 14px across, decoration beside an accessible name. Text drawn
  inside an SVG in its own units (the lane, the ball diagram) scales with the
  drawing instead.
- **Type scales, spacing does not.** Each size is its rem size times
  `--type-scale`, built in `src/index.css` from the phone's text size
  (`--os-text-scale`, written by the iPhone app from Dynamic Type) and the
  Text size setting in Appearance (`--user-text-scale`: Default 1, Large 1.15,
  Larger 1.3, Largest 1.5), held between 0.85 and 1.6. A browser scales rem from
  its own default size as well.
- **A dense surface caps lower.** `type-cap-dense` holds its type to 1.2x: the
  scorecard grid, the scorer's pin deck and shot panel, the tab bar, the lane
  visualizer, the charts and the ball tables. `type-cap-fixed` holds it at 1x,
  for a label inside a shape drawn at a fixed size (the pin deck's pins). Put
  the class on the surface's root, never on one label.
- **Grey labels meet 4.5:1.** `ink-secondary` and `ink-tertiary` both do, on the
  page and the card, in both themes; a test measures them.
- **Check a new screen at 360px wide and at the Largest size** before it ships.

## 5. Empty states

Every list that can be empty renders `EmptyState`: circular accent icon, title,
one sentence saying what lives here and why it is worth filling, and the primary
action. A bare gray "No X yet." sentence is not acceptable, because the empty
screen is where a user decides whether the feature is for them.

A screen whose *whole* content is empty leads with the empty state rather than
burying it under chrome. Home does this on a device with no sessions, and
its empty state has one action, "Start scoring", straight to the deck, with no
floating button beside it: three controls that all started a session put a
choice to someone with nothing to choose on (ADR-150). What it
does not do is remove the chrome: the bowler profile (the arsenal grid and the
spare line, lane note and Game plan tiles) and the Tools and reference list
stay below the empty state and stay reachable, because they are the only way to
several screens (ADR-069, ADR-115).

**A search that finds nothing is a request.** In the ball and pattern
catalogs a typed search with no match renders `CatalogRequestEmpty`, which opens
an email to the feedback address with the search in the subject and the body
(`catalogRequestMailto`). Filters alone emptying a list is not a missing ball,
so that state offers clearing them and no request. Each list also ends in one
quiet `CatalogRequestRow`, a row that leaves the app and wears the outward
arrow. A request carries no diagnostics and writes nothing to the clipboard.
The mail is opened with `openMail` (an assignment to `location`), never a row
`href`, which opens a new tab and in an installed app a blank browser sheet.

## 6. Forms

Field chrome comes from `src/components/ui/field.ts` (`FIELD`, `FIELD_SELECT`,
`FIELD_TEXTAREA`, `FIELD_LABEL`, `FIELD_MICRO_LABEL`), never from a class string
spelled out in the form. Seven forms had spelled it out and five of those copies
had lost `bg-surface`, so those inputs fell back to the browser's own control
color: a warm gray block in a blue-slate app. That is §3's hardcoded-`slate-100`
bug one level down, and one shared string is what stops it recurring.

A field is filled, not outlined (ADR-186): a rounded box in a faint wash of the
ink, no border until it is focused, as an iOS grouped field is. Its label is a
small caption in the secondary ink, a little in from the box's edge, as iOS
captions a group. The dense score panels keep their outlined boxes; they sit
two to a row beside a pin deck, where an edge is what tells one from the next.

A field label is sentence case and sits above its field. It is *not* a
`GROUP_HEADING`: the small uppercase style names a group of things, and reusing
it on labels shouts every field name. The dense score panels use
`FIELD_MICRO_LABEL`, a smaller version of the same band. They used to park the
label on the field's own top border as an outline notch, which only reads while
the label is short relative to the box: STANCE and TARGET are nearly as wide as
the numeric fields they name, so the notch ate the whole top edge.

Labels above fields, 44px field height, and no field marked optional or
required: a form that saves with its fields empty says so by saving, and
"(optional)" on a label was one more word in front of the one that names the
field. A form in a dialog puts
Cancel (an X) leading and the primary action trailing in the dialog's own bar,
so the commit is always in the same place. The single most valuable field goes
first. In the ball editor that is the catalog link, because linking fills in
five other fields for free.

**A name is typed, with suggestions, not picked from a drop-down.** Alley,
description and oil pattern are each a `SuggestInput`: focus offers what is on
record, typing narrows it anywhere in the words, a tap fills it in. Where only a
known value means anything (a filter, the visualizer's pattern), `ChoiceInput`
puts back text that names nothing when the field is left. A native select was
a scroll through forty names to find one, and it could not be typed into.

**A search is a `SearchField`** (`src/components/ui/SearchField.tsx`,
ADR-236), never a bare input: a magnifying glass leading, a filled clear button
once there is text, and Cancel sliding in beside it while the search is live.
Clear keeps the keyboard and Cancel lets it go, as on the phone. It has no
focus ring, because Cancel already says it is live.

**The app's own search is one screen over everything** (ADR-247), opened
from a round glass magnifier beside Home's mark. It covers the screen it was
opened over with a blur rather than replacing it, its field at the top and
focused so the keyboard comes with it, and its Cancel always shown, since
Cancel leaves the search. Empty, it offers the last five searches and a row
of suggestion chips; typed, the best match leads as Top hit, then one
`ListGroup` per kind of thing, the bowler's own first, five to a group with
Show all, and the letters typed drawn bold in each title. A result is pushed
over it, so back returns to the results. A scroll of the results lets the
keyboard go, as a phone's search does.

**A day is a `DateButton`, and a number that is nudged has a `Stepper`**
(ADR-237). The date reads as the device writes it, on a grey chip that opens
the phone's own picker, never a form box of digits. A value a bowler moves a
little at a time (a pattern's length, a spare line's boards) gets UIKit's
minus-and-plus capsule beside its field, and the field stays typeable. A value
that is picked from a short list is a `Select`; one that is typed fresh, a lane
number, is just a field.

**A filter field that is on looks on** (ADR-259). A chip that is on is
filled; a field that is set (`ChoiceInput` with a choice, `Select` with
`applied`) takes `FIELD_APPLIED`: an accent edge, the accent's tint and the
value in the accent. Everything in the accent is narrowing the list.

**A short closed list is a `Select`** (`src/components/ui/Select.tsx`,
ADR-231), never a bare `<select>`: the value with iOS's up-and-down chevrons in
the accent, which is what says a menu opens from it. Inside the store apps the
menu itself is the phone's. A toolbar's choice, the catalog's sort, is the
`menu` variant: no box, the value in the accent and as wide as it, as iOS draws
a pop-up button in a toolbar.

## 7. Motion

Motion is symmetric: anything that animates in animates out. Nothing may
disappear on a frame, because an instant unmount reads as a glitch rather than
as the thing leaving.

- **Push screens** slide in from the trailing edge and back out to it
  (`PushScreen`, which defers the unmount until the exit finishes).
- **Sheets** rise from the bottom edge and fall back through it, and can be
  dragged down to dismiss (`useSheetDismiss`, `align: "bottom"`) as a UIKit
  sheet is (ADR-229): from the bar, or from the body once it is scrolled to its
  top (`bodyDragRef`); past 96px or on a quick flick, however short; the dim
  lifting as it goes; and giving a little, no more, when pulled upward. The
  session sheet's panes pull it the same way (ADR-235), from the top of
  whichever pane is showing, and a sideways move is always the content's.
- **Centered dialogs** settle in and scale back out (`useSheetDismiss`,
  `align: "center"`).
- **Tab switches** do not animate. The destination is already on screen in the
  bottom bar and the user has already chosen it, so travel only puts distance
  between the tap and the screen (ADR-085). This is the one exception to the
  symmetry rule above, and it is not really an exception: nothing animates in,
  so nothing has to animate out.
- **Every screen bounces** (`.ios-bounce`, ADR-188). A tab, a pushed screen,
  the Settings menu and History's and Stats' lists rubber-band under a pull
  whether or not their content fills them, as an iOS screen does: a strut one
  pixel taller than the scroller keeps it scrollable. The web view itself
  never bounces (ADR-160), so it is the screen that moves, not the app. A
  screen with the session sheet up holds still (ADR-194): iOS never moves the
  screen behind a presented sheet.
- **Tab headers stay put** (`FloatingHeader`, ADR-185). History's and Stats'
  title, actions and filter chips float over their list and never move; the
  list scrolls under them, and under the status bar, behind a frosted wash
  that fades out at the header's foot. The wash is always on and stops at the
  foot, so at the top of the list nothing is under it. It used to come in only
  once the list scrolled, and whenever the scroll event lagged the list the
  header sat bare over moving cards. They used to slide away on
  a scroll down (ADR-077, ADR-093), which hid the filters when a long list
  needed them.

Keyframes live in `src/index.css`; interactive drags own their own transform
and never animate against a keyframe. Everything is off under
`prefers-reduced-motion`, which each hook checks before deferring an unmount.

Every overlay goes through `useSheetDismiss`. There is exactly one motion
implementation, and no overlay is allowed to hand-roll a second: five once did,
and four of those had no exit at all, so they blinked out of existence while the
sheet beside them slid. `dragHandlers` ignore a press that landed on a button,
so a sheet can make its whole header the drag surface without swallowing the
controls in it.

Every close path goes through the hook's `dismiss`, confirm buttons included
(`dismiss(onConfirm)`), or the exit is skipped for that path alone.

An overlay's outermost element takes `rootStyle` from the hook, which stops it
taking taps while it leaves. An overlay on its way out is a picture of itself:
without this it went on swallowing every tap for the length of the exit, so the
first tap after closing a sheet did nothing at all.

## 7a. A screen that has to be fetched

A pushed screen that has not been opened before fetches its code, and the first
tap used to answer with nothing for as long as that took: long enough to tap
again, and again. The screen comes first and the wait happens on it
(`OverlayLoading`: the same push, a back control, a spinner), and the real
screen takes its place without a second slide (`overlayHandoff`). The lane view
does the same in its own dark frame, with a close control. The heaviest two
(Layouts and the lane view) are also fetched once the app has settled, so by the
time most bowlers tap them there is nothing to wait for. A spinner is for a wait
the bowler would otherwise take for nothing happening, never for a frame.

## 7b. The primary action

A **tab** with one dominant action puts it in `ui/Fab.tsx`: a floating round
button in the bottom-trailing corner, above the tab bar, where the thumb already
is. Anything else that floats shares that row to its left rather than
displacing it. Home and Spare lines both add through it. Home's is `extended`,
a pill that prints its label beside the plus: on a list of one kind of thing a
plus says what it adds, and on Home it starts a session, which a plus does not
say. Home's game in
progress is not a floating pill any more: it is the top card, where the screen
leads with what the app is opened to do (ADR-115).

A **pushed screen** does not: it has a nav bar, and §1 already gives that at
most one trailing action. The arsenal adds from there.

## 8. Copy

Posts on Instagram, TikTok and YouTube have their own rules for layout, voice
and captions, in [SOCIAL-STYLE.md](./SOCIAL-STYLE.md).

No em dashes, anywhere. A comma, a colon, or a full stop always works, and the
em dash is the clearest tell of text nobody wrote by hand.
`src/test/copy.test.ts` fails the build on one, and on the other words this
section settles.

**One word per thing.** A trip to the alley is a *session*, never a night. A
place you bowl is an *alley*, never a location or a house ("house shot" and
"house ball" are bowling phrases and stay). The two boards you set are *stance*
and *target*, on a spare line as much as on a shot. Ellipses are the character
`…`, not three dots. Contractions are welcome ("you're", "it's", "can't"):
without them the copy reads like a form letter, and that stiffness was the
first thing the October 2026 copy pass flagged.

**Copy that reads as written by a person.** Say what something is rather than
what it is not ("Built for X, not for Y" goes). Two items, or one sentence,
rather than three clipped fragments ("Free. No sign up. Works offline."). No
slogan kickers ("Done.", "It is the only way back."). Tell the bowler what to
do; the reasons for the design live in the ADRs, not on the screen.

**A button that commits says what it commits.** "Next" on the scorer stays the
word "Next", and what it is about to record is named under it in subtext,
bracketed and grey: "(Strike)" or "(Hit 7)" on a fresh rack, "(Spare)" or
"(Hit 0)" at a leave. The word holds still under the thumb, which the label
itself could not do while it changed on every pin tap, and the outcome is still
on screen before the ball is committed. The brackets are what keep the two apart
as a button and a note: unbracketed and in the accent colour, "Next Strike" read
as one phrase naming a shot. Two adjacent buttons never carry the same word.

**A control that is rarely reached goes behind More.** Foul and Undo sit in
one menu under the scorer's Strike and Next rather than beside them: two
buttons every ball uses do not give up their width for things a bowler reaches
for a handful of times a night. More is a quiet outlined button the width of the
column, so it lines up with the row above it, and its menu opens upward over the
deck. There is no Gutter button: a gutter is every pin left standing, and the
deck already says that (ADR-117).

**A revealed row does not depend on the keyboard staying up.** The board
adjusters appear while a field is focused, and iOS will take that focus back
whatever the press asks for. Hand focus back, and never unmount the row on a
blur the row itself caused, or the control reads as a button that only dismisses
the keyboard (ADR-091).

**A revealed control opens away from the keyboard and moves nothing.** The
adjusters float over the pin deck, one to a row, centred on the fields they
move. They never open under the fields in their own column, where they sat
against the keyboard's toolbar and over the next section's controls (ADR-114,
ADR-117, ADR-118). Each direction is its own
button with a word on it, acts on click, never on pointerdown, and answers the
press: the side tints and its chevron kicks the way the line moved, because iOS
barely shows `:active` on a quick tap. A focus never writes data: a value copied from elsewhere comes
from a control that says so ("As intended").

**Changing something already recorded asks first.** Editing a recorded shot or
undoing the last ball raises a `ConfirmDialog` naming what changes. A recorded
shot asks once per visit to it, not once per tap: the bowler correcting a pin
is answering a question they have already answered. Entering a new shot never
asks, because choosing the pins left standing is entering it, not changing it.

**A screen that is finished shows nothing that would change it.** A completed
game carries no control that records a ball, only a quiet "Edit shots" that
turns them back on for the shot in the cursor, and a Done that puts them away
again (ADR-094). The guard is the absence of the buttons; the dialog is the
door, not the wall. Prefer this to a screen full of live controls that each
raise a warning.

**Cut a line that says nothing.** Ask of every sentence what the reader loses
if it goes. If the answer is nothing, it goes: a line that restates its own
title, a reason for a design the bowler did not question, a tour of what the
app "keeps track of". Short is not the test, since "Headpin does the scoring
and saves the ball and boards with every shot" is short and says nothing, and
worse, claims the app picks the ball and boards, which the bowler does. Say the
specific thing: what to tap, what to drag, what is drawn.

**Guides read like a person at the pro shop.** Plain words, contractions, one
idea to a paragraph, and no more than two or three sentences in a row without a
heading, a list or a figure to break them. Nothing is said to the reader as an
instruction to a clerk ("take it to the counter"): say what to know and what to
ask. The facts stay as sourced, and the writing around them gets shorter, not
looser. Every article carries a share control that sends a link to that article, so
a guide is a way into the app and not only something read once inside it. The link points at the guide's own page on the website
(`public/guides/<id>`, from `npm run site-pages`, ADR-286), because a chat app
builds its preview from the page behind the link and ignores the `#`: that page
is the whole article, with the guide's title, summary and a card, and a link on
into the app.

**Bowling terms are one page, not articles** (ADR-249): a definition in a
sentence or two, with a small drawing where the word names something seen
on the lane, and a search at the top of the page. A word is shown, not
described, wherever it can be.

**A word is never broken across two lines** (ADR-254). Text wraps between
words, never inside one, with a hyphen or without: "DRILLING AN-" over "GLE"
is a word read in two pieces. Nothing hyphenates (`hyphens-auto`) or breaks
anywhere (`overflow-wrap: anywhere`). A label in a narrow box is short enough
to wrap between its words in every language; where even one word is wider than
its box at the largest text size (a quarter of a phone, a third of Home), it
is a `WholeWords`, whose type shrinks just enough to hold that word whole.
`break-words` stays as the last resort for a string nobody can shorten, a
bowler's own name. Korean keeps its words whole and Japanese breaks at
phrases (`src/index.css`); Chinese, which has no words to keep, breaks
between characters.

Sentence case everywhere except the small uppercase group headings, which take
their classes from `GROUP_HEADING` (`src/components/ui/typography.ts`). Second
person, active voice, and say what happens rather than what the app does:
"Shots already recorded with this ball keep their scores" beats "Deletion is
permanent". No exclamation marks.

## 9. The landing page

`index.html` is the one page a stranger opens, from an ad or a shared link. It
follows §8, and the rules below, which exist because the first version broke
all of them.

- **Every element tells the visitor something they could not guess.** A chip
  reading "Bowling score keeper" above the headline named the category for
  someone who had just tapped a bowling ad. It is gone, and the same test
  applies to anything that would take its place.
- **The headline is the product in one line, and the button comes next.** No
  eyebrow above it and no paragraph under it. Beneath the button sits the only
  reassurance the page needs, in two short sentences: "Free. Works offline."
- **No fact strips, chip rows or feature grids.** A row of nouns ("Oil
  patterns, Spare lines, Ball layouts") names features without showing one. A
  count of what the catalog holds goes stale on the day a ball is added, and
  the catalog is meant to keep growing, so no number on the page describes it.
- **One feature, one screen, one title, at most one sentence.** The title says
  what the bowler does or gets. The sentence says what the picture cannot (what
  to drag, which layouts) and is dropped when it only restates the title. The
  features are not a sequence, so they are not numbered.
- **Show the app's own pictures.** The lane over an oil pattern, a drilled ball
  with its angles and the stats beat a list or a menu, which look like every
  other app's. The screens are captured from the running app
  (`npm run shots`), never drawn, and are recaptured when a screen changes: a
  screenshot of a row that was removed is an advert for something the app no
  longer does.
- **No instructions on the page.** Everything is either the product or the
  way into it. The install steps went with the push to the iPhone app
  (ADR-170), and the closing line is the button's: "Try it now."
