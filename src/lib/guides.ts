/**
 * The guide list: how to use the app, then layout and equipment articles that
 * do not change between sessions, kept in the app because the alley is where
 * they get read and the app is offline there.
 *
 * Static data rather than a Dexie table. Nothing here is the bowler's, so
 * nothing here has to survive a restore, migrate across a schema version or
 * appear in a backup file. It ships with the bundle and updates when the app
 * does. A guide the user writes is a different feature, and would be a table.
 *
 * The body is a small block union rather than markdown so the renderer stays a
 * switch over known shapes: no parser to pull in, no HTML to sanitise, and the
 * design language decides what a heading looks like rather than a stylesheet
 * for someone else's output.
 */

import { formatRoute } from "./appRoute";
import { FREE_APP_PATH } from "./pro";

export type GuideBlock =
  | { kind: "heading"; text: string }
  | { kind: "text"; text: string }
  | { kind: "list"; items: string[] }
  /** A term and what it means, for the words a layout conversation
   *  assumes you already have. */
  | { kind: "terms"; items: GuideTerm[] }
  /** A drawing. The id names one of the figures in `components/GuideFigure`,
   *  which owns the geometry: `lib` cannot import a component, and a figure is
   *  markup rather than content. The caption is also its spoken name. */
  | { kind: "figure"; figure: GuideFigureId; caption: string };

/** One word and what it means. */
export interface GuideTerm {
  term: string;
  text: string;
  /** Other names for it, which find it in a search without being shown. */
  aliases?: string[];
  /** A small picture of it, drawn by `components/TermFigure`. */
  figure?: TermFigure;
}

/**
 * The picture beside a term (ADR-249). Data rather than markup, for the same
 * reason as `GuideFigureId`: `lib` names what to draw, and the component owns
 * the geometry.
 */
export type TermFigure =
  /** A pin deck from the approach, with these pins standing and any in
   *  `mark` drawn in the accent. */
  | { kind: "leave"; standing: number[]; mark?: number[] }
  /** A pin's flight on a strike: drawn for both hands where they differ. */
  | { kind: "pin-move"; motion: "ring" | "flat" }
  /** Where the ball meets the rack. */
  | { kind: "ball"; hit: "pocket" | "flush" | "brooklyn" | "high" | "light" }
  /** Frames as a scoresheet writes them, one array of balls each. */
  | { kind: "frames"; frames: string[][] }
  /** The lane from above, foul line on the left, with one part lit. */
  | { kind: "lane"; part: LanePart };

export type LanePart =
  | "approach"
  | "foul-line"
  | "boards"
  | "arrows"
  | "spots"
  | "heads"
  | "mids"
  | "backend"
  | "breakpoint"
  | "oil"
  | "crown" // the house shot: more oil in the middle
  | "sport"
  | "breakdown"
  | "carry-down";

/** Kept in step with `GuideFigureId` in `components/GuideFigure.tsx` by hand,
 *  because importing it here would point `lib` at a component. A figure named
 *  here and missing there fails `guides.test.ts` rather than rendering blank. */
export type GuideFigureId = "ball-points" | "dual-angles" | "pin-buffer";

export interface GuideSource {
  label: string;
  url: string;
}

export interface Guide {
  id: string;
  title: string;
  /** One line on the list row, so it has to say who the guide is for. */
  summary: string;
  /** The topic it sits under. Guides are grouped by this, in TOPICS order. */
  topic: GuideTopic;
  /** Rounded reading time, for deciding whether this fits before the squad. */
  minutes: number;
  body: GuideBlock[];
  /** Where the claims come from. A layout article that cannot be checked is
   *  worth less than one that can, since the bowler is about to spend money. */
  sources?: GuideSource[];
  /** A page of short terms rather than an article: it gets its own search,
   *  and a term can be opened by name (ADR-249). */
  glossary?: boolean;
}

export type GuideTopic = "Getting started" | "The game" | "Bowling terms" | "Playing the lanes" | "Layouts" | "Equipment";

/** Order the shelves appear in. The words come before the layouts, since the
 *  layout articles assume them. */
export const GUIDE_TOPICS: readonly GuideTopic[] = [
  "Getting started",
  "The game",
  "Bowling terms",
  "Playing the lanes",
  "Layouts",
  "Equipment"
];

/** What the search offers before anything is typed, after the bowler's own
 *  pattern and alley: words a bowler hears in the first week of a league,
 *  each one defined below. English, as the guides are (docs/I18N.md). */
export const SUGGESTED_TERMS: readonly string[] = ["Pocket", "Brooklyn", "Carry-down", "Turkey", "Rev rate"];

const GLOSSARY_SOURCE: GuideSource = {
  label: "Wikipedia: glossary of bowling",
  url: "https://en.wikipedia.org/wiki/Glossary_of_bowling"
};

export const GUIDES: readonly Guide[] = [
  {
    id: "start-here",
    title: "Start here",
    summary: "Scoring a game, the boards you can note, and keeping your scores safe.",
    topic: "Getting started",
    minutes: 3,
    body: [
      {
        kind: "text",
        text: "Headpin keeps your score, and if you want, the ball and line behind every shot. Only the score is needed. Everything else can be added later, or never."
      },
      { kind: "heading", text: "Scoring a shot" },
      {
        kind: "list",
        items: [
          "On the first ball every pin starts down. Tap the pins still standing after your shot, then tap Next. Strike records a strike in one tap.",
          "On the second ball the pins you left are up. Tap the ones you knocked down, or tap Spare if you got them all.",
          "Under Next, in brackets, is what it's about to record, so you can check before you tap.",
          "Drag across several pins to set them all in one stroke.",
          "Foul and Undo last shot are under More."
        ]
      },
      { kind: "heading", text: "Games and sessions" },
      {
        kind: "text",
        text: "A session is one trip to the alley, and it holds every game you bowl there. The + beside the game tabs starts the next game. The pencil at the top adds the alley, the oil pattern and notes, any time."
      },
      { kind: "heading", text: "Boards, if you track them" },
      {
        kind: "text",
        text: "A lane is 39 boards wide, counted from the gutter on your throwing side. Board 1 is the right edge for a right-hander and the left edge for a left-hander. The arrows sit on every fifth board."
      },
      {
        kind: "terms",
        items: [
          {
            term: "Stance",
            text: "The board you line up on before your approach, read from the dots on the approach."
          },
          {
            term: "Target",
            text: "The board you roll the ball over at the arrows."
          },
          {
            term: "Slide",
            text: "The board your slide foot finishes on at the foul line."
          },
          {
            term: "Intended and actual",
            text: "Intended is the shot you meant to throw, and actual is where it went. Noting both is how a miss shows up in your numbers."
          }
        ]
      },
      {
        kind: "text",
        text: "The ball you pick stays picked for the shots after it, so you only change it when you change balls."
      },
      { kind: "heading", text: "Spare lines and lane notes" },
      {
        kind: "text",
        text: "Save your line for a leave under Spare lines on Home. The next time you leave it, the line is filled in for you. Lane notes hold how a lane plays at an alley, for the next time you're on it."
      },
      { kind: "heading", text: "Keep your scores safe" },
      {
        kind: "text",
        text: "Your games live on this phone and nowhere else. Add Headpin to your home screen so the browser doesn't clear it, and save a copy now and then from Settings, under Backup & restore."
      }
    ]
  },
  {
    id: "bowling-terms",
    title: "Bowling terms",
    summary: "The words bowlers use, each in a sentence or two, with a picture where one helps.",
    topic: "Bowling terms",
    minutes: 8,
    glossary: true,
    body: [
      { kind: "heading", text: "Strikes and the pocket" },
      {
        kind: "terms",
        items: [
          {
            term: "Pocket",
            text: "Where the ball has the best chance of a strike. For a right-hander it's between the 1 and 3 pins. For a left-hander it's between the 1 and 2.",
            aliases: ["Strike pocket"],
            figure: { kind: "ball", hit: "pocket" }
          },
          {
            term: "Flush",
            text: "A pocket hit that knocks all ten pins into the pit.",
            figure: { kind: "ball", hit: "flush" }
          },
          {
            term: "High hit",
            text: "The ball catches too much of the headpin.",
            aliases: ["High"],
            figure: { kind: "ball", hit: "high" }
          },
          {
            term: "Light hit",
            text: "The ball catches too little of the headpin. Some bowlers call it low.",
            aliases: ["Light", "Low"],
            figure: { kind: "ball", hit: "light" }
          },
          {
            term: "Brooklyn",
            text: "A ball that crosses to the other side of the headpin. A right-hander's Brooklyn hits the 1 and 2, and a left-hander's hits the 1 and 3.",
            aliases: ["Crossover"],
            figure: { kind: "ball", hit: "brooklyn" }
          },
          {
            term: "Carry",
            text: "How many pins a hit takes down, with the ball and with pins knocking into other pins."
          },
          {
            term: "Messenger",
            text: "A pin that slides across the deck and knocks down a pin on the far side. It's often the headpin.",
            aliases: ["Bird dog"]
          },
          {
            term: "Tap",
            text: "A hit that looked good and left one pin."
          }
        ]
      },
      { kind: "heading", text: "Corner pins" },
      {
        kind: "terms",
        items: [
          {
            term: "Corner pins",
            text: "The 7 and the 10, at the back corners of the rack. The 10 is the one a right-hander leaves most, and the 7 is a left-hander's.",
            figure: { kind: "leave", standing: [7, 10], mark: [7, 10] }
          },
          {
            term: "Ringing 10",
            text: "For a right-hander, the 6 pin flies around the 10 and leaves it standing. Some call it a solid 10 or a wrap 10. A left-hander's is the ringing 7, where the 4 pin goes around the 7. It often comes from a ball that meets the pocket at too steep an angle, or one still skidding when it gets there.",
            aliases: ["Ringing 7", "Solid 10", "Wrap 10", "Solid 7", "Pocket 10"],
            figure: { kind: "pin-move", motion: "ring" }
          },
          {
            term: "Flat 10",
            text: "For a right-hander, the 6 pin drops into the gutter in front of the 10 and never touches it. A left-hander's is the flat 7, with the 4 pin lying in front of the 7. It usually means the ball ran out of energy before the pins and deflected.",
            aliases: ["Flat 7", "Weak 10"],
            figure: { kind: "pin-move", motion: "flat" }
          }
        ]
      },
      { kind: "heading", text: "Leaves" },
      {
        kind: "terms",
        items: [
          {
            term: "Leave",
            text: "The pins still standing after your first ball.",
            figure: { kind: "leave", standing: [3, 6, 10] }
          },
          {
            term: "Split",
            text: "The headpin is down, and the pins left standing aren't next to each other.",
            figure: { kind: "leave", standing: [4, 6] }
          },
          {
            term: "Baby split",
            text: "A split with the pins close enough to hit both with the ball, like the 3-10 or the 2-7.",
            figure: { kind: "leave", standing: [3, 10] }
          },
          {
            term: "7-10 split",
            text: "Both corner pins. It's one of the hardest spares to make.",
            figure: { kind: "leave", standing: [7, 10] }
          },
          {
            term: "Big four",
            text: "The 4, 6, 7 and 10.",
            figure: { kind: "leave", standing: [4, 6, 7, 10] }
          },
          {
            term: "Greek church",
            text: "The 4-6-7-9-10 or the 4-6-7-8-10.",
            figure: { kind: "leave", standing: [4, 6, 7, 9, 10] }
          },
          {
            term: "Washout",
            text: "It looks like a split, but the headpin is still up, as in the 1-2-10.",
            figure: { kind: "leave", standing: [1, 2, 10] }
          },
          {
            term: "Bucket",
            text: "The 2-4-5-8 or the 3-5-6-9.",
            figure: { kind: "leave", standing: [2, 4, 5, 8] }
          },
          {
            term: "Sleeper",
            text: "The back pin of a double wood, hidden straight behind the front one so it's hard to see from the approach.",
            figure: { kind: "leave", standing: [2, 8], mark: [8] }
          },
          {
            term: "Double wood",
            text: "Two pins in a line, one behind the other. The 2-8, 3-9 and 1-5 are the usual ones.",
            figure: { kind: "leave", standing: [3, 9] }
          },
          {
            term: "Dead wood",
            text: "Pins that are knocked down but stay on the deck or in the gutter. They're cleared away before the next ball."
          }
        ]
      },
      { kind: "heading", text: "Scoring" },
      {
        kind: "terms",
        items: [
          {
            term: "Strike",
            text: "All ten pins down with the first ball of a frame. It's written X.",
            figure: { kind: "frames", frames: [["X"]] }
          },
          {
            term: "Spare",
            text: "Every pin left after the first ball knocked down with the second. It's written /.",
            figure: { kind: "frames", frames: [["7", "/"]] }
          },
          {
            term: "Open frame",
            text: "A frame with no strike and no spare.",
            aliases: ["Open"],
            figure: { kind: "frames", frames: [["7", "2"]] }
          },
          {
            term: "Mark",
            text: "A strike or a spare.",
            figure: { kind: "frames", frames: [["X"], ["8", "/"]] }
          },
          {
            term: "Double",
            text: "Two strikes in a row.",
            figure: { kind: "frames", frames: [["X"], ["X"]] }
          },
          {
            term: "Turkey",
            text: "Three strikes in a row.",
            figure: { kind: "frames", frames: [["X"], ["X"], ["X"]] }
          },
          {
            term: "Hambone",
            text: "Four strikes in a row.",
            figure: { kind: "frames", frames: [["X"], ["X"], ["X"], ["X"]] }
          },
          {
            term: "Bagger",
            text: "A run of strikes named by how long it is, like a five-bagger or a six-bagger.",
            aliases: ["Five-bagger", "Six-bagger", "Six-pack"]
          },
          {
            term: "Clean game",
            text: "A game with a mark in every frame."
          },
          {
            term: "Perfect game",
            text: "Twelve strikes in a row, for a score of 300.",
            aliases: ["300"],
            figure: { kind: "frames", frames: [["X"], ["X", "X", "X"]] }
          },
          {
            term: "Dutch 200",
            text: "Strikes and spares in turn for the whole game. It always scores exactly 200.",
            figure: { kind: "frames", frames: [["X"], ["9", "/"], ["X"], ["8", "/"]] }
          },
          {
            term: "Fill ball",
            text: "The extra ball in the tenth frame after a spare. A strike in the tenth gets two.",
            figure: { kind: "frames", frames: [["9", "/", "7"]] }
          },
          {
            term: "Foul",
            text: "Crossing the foul line as you deliver the ball. The ball scores zero, and it's written F.",
            figure: { kind: "frames", frames: [["F", "8"]] }
          }
        ]
      },
      { kind: "heading", text: "The lane" },
      {
        kind: "terms",
        items: [
          {
            term: "Approach",
            text: "The floor you walk on up to the foul line.",
            figure: { kind: "lane", part: "approach" }
          },
          {
            term: "Foul line",
            text: "The line where the approach ends and the lane begins.",
            figure: { kind: "lane", part: "foul-line" }
          },
          {
            term: "Boards",
            text: "A lane is 39 boards wide. They're counted from your throwing side, so board 1 is the right edge for a right-hander and the left edge for a left-hander.",
            figure: { kind: "lane", part: "boards" }
          },
          {
            term: "Arrows",
            text: "Seven arrows about 15 feet past the foul line, one on every fifth board. Most bowlers aim at them.",
            aliases: ["Targets"],
            figure: { kind: "lane", part: "arrows" }
          },
          {
            term: "Spots",
            text: "A row of dots about 6 feet past the foul line.",
            aliases: ["Dots"],
            figure: { kind: "lane", part: "spots" }
          },
          {
            term: "Heads",
            text: "The front of the lane, from the foul line to about the arrows.",
            figure: { kind: "lane", part: "heads" }
          },
          {
            term: "Mids",
            text: "The middle of the lane, between the heads and the backend.",
            figure: { kind: "lane", part: "mids" }
          },
          {
            term: "Backend",
            text: "About the last third of the lane. There's little or no oil on it, so it's where the ball hooks.",
            aliases: ["Back end"],
            figure: { kind: "lane", part: "backend" }
          },
          {
            term: "Breakpoint",
            text: "Where the ball turns hardest toward the pins. It's usually a few feet past the end of the oil.",
            figure: { kind: "lane", part: "breakpoint" }
          }
        ]
      },
      { kind: "heading", text: "The oil" },
      {
        kind: "terms",
        items: [
          {
            term: "Oil pattern",
            text: "How the oil is laid on the lane: how far down it goes, and how much is on each board.",
            figure: { kind: "lane", part: "oil" }
          },
          {
            term: "House shot",
            text: "The pattern most alleys put down for leagues and open bowling. It has more oil in the middle than on the outside, so a ball that misses a little gets steered back toward the pocket.",
            figure: { kind: "lane", part: "crown" }
          },
          {
            term: "Sport shot",
            text: "A flatter pattern used in tournaments. A missed shot gets much less help on it.",
            figure: { kind: "lane", part: "sport" }
          },
          {
            term: "Breakdown",
            text: "Each ball wipes a little oil off the path it rolls on. Where lots of balls go, the lane dries out and balls hook sooner.",
            aliases: ["Burn"],
            figure: { kind: "lane", part: "breakdown" }
          },
          {
            term: "Carry-down",
            text: "Oil that balls drag onto the dry backend. Later balls skid further before they hook.",
            figure: { kind: "lane", part: "carry-down" }
          },
          {
            term: "Transition",
            text: "How the lane changes over a session as the oil breaks down and carries down."
          }
        ]
      },
      { kind: "heading", text: "Bowlers and balls" },
      {
        kind: "terms",
        items: [
          {
            term: "Cranker",
            text: "A bowler with a high rev rate who goes for power over control."
          },
          {
            term: "Stroker",
            text: "A bowler with a smoother, straighter ball who goes for accuracy over power."
          },
          {
            term: "Tweener",
            text: "Somewhere between a stroker and a cranker."
          },
          {
            term: "Rev rate",
            text: "How fast the ball spins, in revolutions per minute.",
            aliases: ["Revs", "RPM"]
          },
          {
            term: "Axis rotation",
            text: "How far the ball's spin axis is turned sideways. More rotation means more hook."
          },
          {
            term: "Axis tilt",
            text: "How far the spin axis leans up from flat. A ball with a lot of tilt skids further before it hooks."
          },
          {
            term: "Coverstock",
            text: "The ball's outer shell, which decides how much it grips the lane. Reactive resin grips the most and plastic the least, which is why plastic is the usual spare ball. Urethane sits between them.",
            aliases: ["Cover", "Plastic", "Urethane", "Reactive", "Reactive resin", "Polyester"]
          },
          {
            term: "Grit",
            text: "How rough the abrasive was that finished the ball's surface. A lower number is rougher and grips the lane sooner.",
            aliases: ["Surface", "Abralon"]
          },
          {
            term: "Asymmetric core",
            text: "A core with a strong side, the PSA, that a layout has to place. A symmetric core has one too, but it's weak enough that most layouts ignore it.",
            aliases: ["Asymmetric", "Symmetric core", "Symmetric"]
          },
          {
            term: "Conventional grip",
            text: "Fingers in to the second knuckle. Most house balls are drilled this way.",
            aliases: ["Conventional"]
          },
          {
            term: "Fingertip grip",
            text: "Fingers in to the first knuckle only. The ball leaves your fingers later, which lets you put more spin on it.",
            aliases: ["Fingertip"]
          }
        ]
      }
    ],
    sources: [
      GLOSSARY_SOURCE,
      {
        label: "Storm: why the 10 pin haunts bowlers",
        url: "https://www.stormbowling.com/read/demystifying-the-mystery-why-the-10-pin-haunts-bowlers"
      },
      {
        label: "Bowling This Month: kicking out the corners",
        url: "https://www.bowlingthismonth.com/bowling-tips/kicking-out-the-corners-part-1"
      }
    ]
  },
  {
    id: "layout-vocabulary",
    title: "Layout vocabulary",
    summary: "PAP, VAL, pin, PSA and flare, before the numbers make sense.",
    topic: "Layouts",
    minutes: 3,
    body: [
      {
        kind: "figure",
        figure: "ball-points",
        caption: "The ball seen straight down the PAP. The midline, the VAL and the pin line all run through it, so they look straight from here. Distances are not to scale."
      },
      {
        kind: "terms",
        items: [
          {
            term: "PAP, the positive axis point",
            text: "The spot on the ball that stays still at release, so the ball spins around it. It belongs to you, not the ball. The pro shop measures it once from your track and uses it for every ball after. It's written as a distance over from the grip center and a distance up or down, like 5 and 1/4 over, 3/8 up."
          },
          {
            term: "VAL, the vertical axis line",
            text: "The line through your PAP that crosses the grip midline square, and carries on around the ball. (The midline runs through the grip center, and your PAP distance is measured along it.) Layouts measure the pin against the VAL, because where the pin sits against it shapes the move at the breakpoint."
          },
          {
            term: "Pin",
            text: "The colored dot on the ball, marking the top of the core. How far it sits from your PAP sets how far the ball's axis moves as it rolls."
          },
          {
            term: "PSA, the preferred spin axis",
            text: "The core's strong axis. On an asymmetric ball the mass bias marks it. Symmetric balls have one too, but it's weak enough that most layouts ignore it. It sets how fast the ball loses side roll."
          },
          {
            term: "Track flare",
            text: "The oil rings on a rolled ball. The axis shifts a little every revolution, so each turn puts fresh dry coverstock on the lane and leaves another ring. More flare means more traction in oil. Most balls flare about 6 inches at most, and flare peaks when the pin sits about 3 and 3/8 inches from your PAP."
          },
          {
            term: "Pin up and pin down",
            text: "Where the pin ends up, above or below the finger holes. Pin up delays the roll and keeps a sharper shape on the backend. Pin down starts the roll earlier and smooths it out. The layout numbers give you either one. Neither is a system of its own."
          }
        ]
      }
    ],
    sources: [
      {
        label: "BowlersMart: bowling ball drilling layouts",
        url: "https://www.bowlersmart.com/bowling-tips-coaching-education/bowling-ball-drilling-layouts/"
      }
    ]
  },
  {
    id: "dual-angle-layouts",
    title: "Dual angle layouts",
    summary: "The 45 x 4 1/2 x 35 system, and what each number does.",
    topic: "Layouts",
    minutes: 3,
    body: [
      {
        kind: "text",
        text: "Mo Pinel's dual angle system is the one most pro shops use. A layout is three numbers in a fixed order, like 45 x 4 1/2 x 35."
      },
      {
        kind: "terms",
        items: [
          {
            term: "Drilling angle, in degrees",
            text: "The angle at the PAP between the line to the grip center and the line to the pin. It sets how fast the ball revs up and starts to roll. A smaller angle shifts the core toward your grip, so the ball reads the lane earlier. A larger one holds the skid longer. The usual range is about 20 to 70."
          },
          {
            term: "Pin to PAP distance, in inches",
            text: "How far the pin sits from your PAP. It sets flare, and flare sets traction. It can be anything from 0 to 6 and 3/4. Flare is highest near 3 and 3/8, so a pin to PAP of 1 or 6 is a low flare ball on purpose."
          },
          {
            term: "VAL angle, in degrees",
            text: "The angle at the PAP between the pin to PAP line and the VAL. It shapes the transition at the breakpoint. A smaller angle changes direction sharply. A larger one, up to about 70, raises the drilled RG and lowers the drilled differential, so the ball revs up slower and reads smoother. Roughly 30 to 45 lands pin up, and 65 and above lands pin down."
          }
        ]
      },
      {
        kind: "figure",
        figure: "dual-angles",
        caption: "Both angles are measured at the PAP and share the pin line. The drilling angle opens off the midline toward the grip, the VAL angle off the VAL."
      },
      { kind: "heading", text: "What the two angles add up to" },
      {
        kind: "text",
        text: "Add the drilling angle and the VAL angle. The sum sets how fast the ball goes from skid to hook to roll, and neither number sets it alone. Near 30 is as fast as the system allows. Near 160 is as slow."
      },
      {
        kind: "list",
        items: [
          "Speed dominant bowlers (fast ball speed for their rev rate) want a smaller sum, so the ball gets rolling in time.",
          "Rev dominant bowlers want a larger sum, so the ball doesn't burn its energy before the pins.",
          "Two layouts with the same sum can still differ. Shifting the split trades early rev up against backend shape."
        ]
      },
      { kind: "heading", text: "Reading one off a drill sheet" },
      {
        kind: "text",
        text: "45 x 4 1/2 x 35 is the middle of the road benchmark: a moderate rev up, a pin to PAP near peak flare, and a sum of 80 that puts the transition in the middle. Measure anything you're offered against it."
      },
      {
        kind: "text",
        text: "A 30 x 5 x 30 is quicker and more angular. A 60 x 5 x 65 is much smoother and later."
      }
    ],
    sources: [
      {
        label: "Mo Pinel, dual angle layout technique (PDF)",
        url: "https://www.buddiesproshop.com/content/DualAngle.pdf"
      },
      {
        label: "BowlersMart with MDM Coaching: dual angle layouts explained",
        url: "https://www.bowlersmart.com/2022/01/28/dual-angle-bowling-ball-drilling-layouts-explained-by-mdm-coaching/"
      },
      {
        label: "bowlingball.com: how to lay out a bowling ball",
        url: "https://www.bowlingball.com/BowlVersity/how-to-layout-a-bowling-ball-dual-angle-layout-technique"
      }
    ]
  },
  {
    id: "pin-buffer-layouts",
    title: "Pin buffer layouts, the 6 x 4 x 4 kind",
    summary: "Storm's VLS, three distances in inches instead of two angles.",
    topic: "Layouts",
    minutes: 3,
    body: [
      {
        kind: "text",
        text: "Storm's vector layout system, VLS, writes the same layout in inches instead of degrees: three distances, like 6 x 4 x 4 or 5 x 4 x 3. A shop works it with a tape measure instead of a protractor."
      },
      {
        kind: "terms",
        items: [
          {
            term: "Pin to PAP, the first number",
            text: "The same measurement, doing the same job as in dual angle. It sets flare, so it sets traction. It runs from 0 to 6 and 3/4 inches and peaks near 3 and 3/8."
          },
          {
            term: "PSA to PAP, the second number",
            text: "How far the core's strong axis sits from your PAP. It sets how fast the ball loses side roll. A shorter distance gets it into forward roll sooner, which reads as control. A longer one holds the side roll further down the lane."
          },
          {
            term: "Pin buffer, the third number",
            text: "The distance from the pin to your VAL. It shapes the move at the breakpoint. It runs from 0 up to your pin to PAP distance, so the third number is never bigger than the first."
          }
        ]
      },
      {
        kind: "figure",
        figure: "pin-buffer",
        caption: "The buffer is the square distance from the pin across to the VAL, not the distance along the pin line."
      },
      { kind: "heading", text: "How it lines up with dual angle" },
      {
        kind: "text",
        text: "The two systems describe one layout, so a shop can convert between them. A bigger pin buffer puts the pin further off the VAL. That's a bigger VAL angle, the smoother, slower transition from the dual angle guide. A small buffer is the sharper move."
      },
      {
        kind: "text",
        text: "So 6 x 4 x 4 is a long pin to PAP, well past peak flare, with a big buffer. It makes a low flare, smooth, controllable ball: good for a dry or burnt lane, or for a bowler with plenty of revs who needs the ball to hold a line."
      }
    ],
    sources: [
      {
        label: "Storm: a crash course in the VLS layout system",
        url: "https://www.stormbowling.com/read/drilling-layouts-explained-vls-layout-system"
      },
      {
        label: "Bowling This Month: Storm introduces the vector layout system",
        url: "https://www.bowlingthismonth.com/bowling-tips/storm-introduces-the-vector-layout-system/"
      }
    ]
  },
  {
    id: "bowling-ball-weight",
    title: "What weight bowling ball should you use",
    summary: "Start at about a tenth of your body weight, up to 16 pounds, then let your swing decide.",
    topic: "Equipment",
    minutes: 3,
    body: [
      {
        kind: "text",
        text: "Not sure what weight to pick? Start with a ball that weighs about 10% of your body weight, up to 16 pounds, the heaviest ball allowed. A 120 pound bowler starts at 12 pounds, and a 150 pound bowler at 14 or 15. Then throw a few and see how it swings."
      },
      { kind: "heading", text: "Where to start, by body weight" },
      {
        kind: "list",
        items: [
          "Kids: 6 to 10 pounds, by size and strength.",
          "Under 100 pounds: 8 to 10 pounds.",
          "100 to 130 pounds: 10 to 12 pounds.",
          "130 to 160 pounds: 13 to 15 pounds.",
          "Over 160 pounds: 15 or 16 pounds."
        ]
      },
      { kind: "heading", text: "Signs it's too heavy" },
      {
        kind: "list",
        items: [
          "The ball feels like it's pulling your arm, so your swing is hard to control.",
          "Your arm feels tired after a practice throw or two.",
          "Your arm, wrist or shoulder hurts after you bowl."
        ]
      },
      {
        kind: "text",
        text: "If any of these happen, try a ball a pound or two lighter."
      },
      { kind: "heading", text: "Signs it's too light" },
      {
        kind: "text",
        text: "A ball that's too light is easy to throw off line, and it's harder to knock pins down with. If it feels like it flies out of your hand, try a pound heavier."
      },
      { kind: "heading", text: "Try a few at the alley" },
      {
        kind: "text",
        text: "Pick up house balls a pound apart and throw each one a few times. Choose the heaviest one you can swing easily and still control. If a weight hurts, go lighter, whatever the 10% says."
      },
      {
        kind: "text",
        text: "When you're ready to buy, Headpin's ball catalog lets you compare up to eight balls side by side at the weight you throw."
      }
    ],
    sources: [
      {
        label: "bowling.com: what weight bowling ball should I use?",
        url: "https://www.bowling.com/knowledge-hub/bowling-balls/choose-a-ball-weight"
      },
      {
        label: "Storm: choosing the right bowling ball weight",
        url: "https://www.stormbowling.com/read/choosing-right-bowling-ball-weight"
      }
    ]
  },
  {
    id: "plastic-urethane-reactive",
    title: "Plastic, urethane or reactive: which bowling ball to buy",
    summary: "What each kind of cover does on the lane, and which one to buy first.",
    topic: "Equipment",
    minutes: 3,
    body: [
      {
        kind: "text",
        text: "Not sure which ball to buy? Start with its cover, the coverstock. It decides how hard the ball grips the lane, and more grip means more hook. There are three kinds, from least grip to most."
      },
      {
        kind: "terms",
        items: [
          {
            term: "Plastic",
            text: "Also called polyester. It slides through the oil and barely hooks, so it goes where you aim it. House balls are plastic, and many league bowlers keep one just for spares."
          },
          {
            term: "Urethane",
            text: "Grips more than plastic and hooks in a smooth, even arc. It's easy to control, and it works best on drier lanes and short patterns."
          },
          {
            term: "Reactive resin",
            text: "Grips the lane hardest and hooks the most. It comes as solid, pearl and hybrid covers. A solid grips earlier, a pearl skids farther and turns harder at the end, and a hybrid sits between."
          }
        ]
      },
      { kind: "heading", text: "Which one to buy first" },
      {
        kind: "list",
        items: [
          "If you throw the ball straight, or you're just starting out, buy a plastic ball. You'll keep using it for spares later.",
          "If you're learning to hook the ball, buy an entry-level reactive ball, or urethane if your lanes are dry. Have it drilled for a fingertip grip at a pro shop.",
          "If you already hook it and bowl a league, use a reactive ball for strikes and a plastic ball for spares."
        ]
      },
      { kind: "heading", text: "Dull or shiny" },
      {
        kind: "text",
        text: "A cover can be sanded dull or polished shiny. A dull ball grips sooner, for oily lanes. A shiny ball skids farther before it turns, for drier lanes. A pro shop can change the finish, so the same ball can be made to hook earlier or later."
      },
      { kind: "heading", text: "Reactive needs more care" },
      {
        kind: "text",
        text: "A reactive cover soaks up lane oil as you bowl, and it hooks less as it fills up. Wipe it after every shot and clean it after every session. How to clean a bowling ball has the routine."
      },
      {
        kind: "text",
        text: "Headpin's ball catalog lists each ball's cover and finish, and you can compare up to eight balls side by side before you buy."
      }
    ],
    sources: [
      {
        label: "bowling.com: plastic, urethane and reactive coverstocks",
        url: "https://www.bowling.com/knowledge-hub/bowling-balls/the-difference-between-plastic-urethane-and-reactive-bowling-ball-coverstocks"
      },
      {
        label: "bowling.com: how do I hook a bowling ball?",
        url: "https://www.bowling.com/knowledge-hub/bowling-tips/how-do-i-hook-a-bowling-ball"
      }
    ]
  },
  {
    id: "cleaning-a-bowling-ball",
    title: "How to clean a bowling ball",
    summary: "What to do after every shot, every session and every 60 to 80 games, so your ball keeps its hook.",
    topic: "Equipment",
    minutes: 3,
    body: [
      {
        kind: "text",
        text: "A reactive ball soaks up oil from the lane every time you throw it. As the oil builds up, the ball grips less and hooks less. Cleaning takes that oil back out."
      },
      { kind: "heading", text: "After every shot" },
      {
        kind: "text",
        text: "Wipe the ball with a microfiber towel when it comes back, to take the oil off before it soaks in."
      },
      { kind: "heading", text: "After every session" },
      {
        kind: "text",
        text: "Spray it with a cleaner made for bowling balls and wipe it dry. Do it right after you bowl, before the oil has time to soak in."
      },
      {
        kind: "list",
        items: [
          "Skip rubbing alcohol and household cleaners. Use a cleaner made for bowling balls.",
          "Skip the coin-operated ball spinners some alleys have. Some of them add a polish, which changes how your ball hooks."
        ]
      },
      { kind: "heading", text: "Every 60 to 80 games: resurface" },
      {
        kind: "text",
        text: "Even with cleaning, oil works deep into the cover, and the lane scuffs and polishes it unevenly. A pro shop resurface sands the ball back to the finish it came with and draws out the oil, so it hooks the way it did when it was new. Plan on one about every 60 to 80 games."
      },
      {
        kind: "text",
        text: "Between resurfaces, you can soak the ball in warm water with a little dish soap for 20 to 30 minutes, then wipe off the oil that comes to the surface. Use warm water, since hot water can crack the ball. Check what your ball's maker advises first."
      },
      {
        kind: "text",
        text: "If your ball hooks later and less than it used to, and moving doesn't fix it, it's probably due a clean or a resurface."
      },
      {
        kind: "text",
        text: "Pick the ball for each shot in Headpin, and you can compare how each ball in your bag strikes and carries."
      }
    ],
    sources: [
      {
        label: "bowlingball.com: bowling ball maintenance",
        url: "https://www.bowlingball.com/bowlversity/Ball-Maintenance"
      },
      {
        label: "BowlerSmart: how often should I clean my bowling ball?",
        url: "https://www.bowlersmart.com/2025/07/03/how-often-should-i-clean-my-bowling-ball/"
      }
    ]
  },
  {
    id: "picking-a-layout",
    title: "Picking a layout for your game",
    summary: "What to know and what to ask before you buy the next ball.",
    topic: "Equipment",
    minutes: 3,
    body: [
      {
        kind: "text",
        text: "Your release, the ball you're buying and the gap in your bag decide the layout. Know all three before you talk to the pro shop."
      },
      { kind: "heading", text: "Know your numbers" },
      {
        kind: "list",
        items: [
          "PAP. Get it measured rather than guessing. Every layout number is measured from it.",
          "Rev rate and ball speed, and which one wins out. Speed dominant wants a faster transition, rev dominant a slower one.",
          "Axis tilt. A high tilt (a spinner release) gets less out of flare, so a high flare layout does less than its numbers say.",
          "Your usual shot: the pattern you bowl most, at the alley you bowl it at."
        ]
      },
      { kind: "heading", text: "The ball matters more than the layout" },
      {
        kind: "text",
        text: "The coverstock does most of the work. The core and the layout shape the rest. A solid reactive drilled smooth and a pearl drilled sharp do different jobs."
      },
      {
        kind: "text",
        text: "The mistake that costs the most is buying a ball that repeats one you already own, then asking the layout to fix the overlap."
      },
      { kind: "heading", text: "Questions for the pro shop" },
      {
        kind: "list",
        items: [
          "What are the dual angle numbers, even if the shop works in inches?",
          "Where does it sit against my strongest and my weakest ball?",
          "What does it do that my other balls don't?",
          "What surface is it leaving the shop with, and what should I do when it wears down?",
          "If it's too strong, what's the cheapest fix: surface, or a plug and redrill?"
        ]
      }
    ],
    sources: [
      {
        label: "BowlersMart: bowling ball drilling layouts",
        url: "https://www.bowlersmart.com/bowling-tips-coaching-education/bowling-ball-drilling-layouts/"
      }
    ]
  },
  {
    id: "how-bowling-scoring-works",
    title: "How bowling scoring works",
    summary: "Strikes, spares, the tenth frame and fouls, with a game worked through frame by frame.",
    topic: "The game",
    minutes: 4,
    body: [
      {
        kind: "text",
        text: "A game is ten frames. In each of the first nine you get two balls to knock down all ten pins, unless the first ball gets them all. The score in each box is a running total, and the bonuses for strikes and spares are what make it more than a count of pins."
      },
      {
        kind: "terms",
        items: [
          {
            term: "Open frame",
            text: "Pins left standing after both balls. The frame is worth the pins you knocked down, so a 7 and a 2 is 9.",
            figure: { kind: "frames", frames: [["7", "2"]] }
          },
          {
            term: "Spare",
            text: "All ten pins in two balls. The frame is worth 10 plus the pins your next ball knocks down. It's marked with a slash.",
            figure: { kind: "frames", frames: [["7", "/"]] }
          },
          {
            term: "Strike",
            text: "All ten pins with the first ball. The frame is worth 10 plus the pins your next two balls knock down, even when those balls are in two different frames. It's marked with an X.",
            figure: { kind: "frames", frames: [["X"]] }
          }
        ]
      },
      { kind: "heading", text: "A game worked through" },
      {
        kind: "terms",
        items: [
          {
            term: "Frame 1: a strike, then 7 and a spare",
            text: "The strike waits for its next two balls, the 7 and the 3 that made the spare. So frame 1 is 10 + 7 + 3 = 20.",
            figure: { kind: "frames", frames: [["X"], ["7", "/"]] }
          },
          {
            term: "Frame 2: the spare, then 9",
            text: "The spare waits for one ball, the 9 that opens frame 3. Frame 2 is 10 + 9 = 19, and the running total is 39.",
            figure: { kind: "frames", frames: [["X"], ["7", "/"], ["9", "-"]] }
          },
          {
            term: "Frame 3: an open 9",
            text: "No bonus, so it adds 9 and the total is 48. The dash is a ball that knocked nothing down."
          }
        ]
      },
      {
        kind: "text",
        text: "That's why a box can stay empty for a frame or two: a strike or spare isn't worth anything until the balls it's waiting for are thrown."
      },
      { kind: "heading", text: "The tenth frame" },
      {
        kind: "text",
        text: "A strike or spare in the tenth still needs its bonus balls, so you get to throw them. A strike earns two more balls and a spare earns one, for up to three balls in the frame. An open tenth ends the game after two."
      },
      {
        kind: "text",
        text: "Twelve strikes in a row, nine frames plus three in the tenth, is 300, the perfect game."
      },
      { kind: "heading", text: "Fouls and splits" },
      {
        kind: "list",
        items: [
          "A foul is touching on or past the foul line with any part of your body during a delivery. The ball counts as thrown, but none of the pins it knocked down count. It's marked F.",
          "After a foul on the first ball, the pins are set back up and the second ball is thrown at all ten. Getting them all is a spare.",
          "A split is a leave where the headpin is down and the pins left have a gap between them, like the 7-10. It's scored like any other leave. A scoresheet marks it, often with a circle, because it's usually a harder spare."
        ]
      },
      { kind: "heading", text: "Two ways of scoring" },
      {
        kind: "text",
        text: "Leagues and most tournaments use the traditional scoring above. Some international events use current frame scoring instead, where a strike is simply 30 and a spare is 10 plus the first ball of the same frame. Headpin keeps traditional scores, and does the arithmetic as you tap the pins."
      }
    ],
    sources: [
      {
        label: "Wikipedia: ten-pin bowling, scoring",
        url: "https://en.wikipedia.org/wiki/Ten-pin_bowling#Scoring"
      },
      {
        label: "USBC: basic rules",
        url: "https://www.bowl.com/welcome/basic-rules"
      }
    ]
  },
  {
    id: "bowling-average-and-handicap",
    title: "Your bowling average and handicap",
    summary: "How a league works out your average and your handicap, with the numbers worked through.",
    topic: "The game",
    minutes: 3,
    body: [
      {
        kind: "text",
        text: "Your average is your total pins divided by the games you've bowled, with the fraction dropped. 2,465 pins over 15 games is 164.33, so your average is 164. A league rounds down, never up."
      },
      { kind: "heading", text: "Handicap, so any two bowlers can compete" },
      {
        kind: "text",
        text: "A handicap league adds pins to each bowler's score, so a 140 bowler and a 210 bowler start a game level. The league sets two numbers, the basis and the percentage, and your average does the rest."
      },
      {
        kind: "terms",
        items: [
          {
            term: "Basis",
            text: "A score above nearly everyone's average, often 200, 210, 220 or 230. Your handicap is a share of the gap between your average and it."
          },
          {
            term: "Percentage",
            text: "How much of that gap you get, usually 80, 90 or 100 percent."
          },
          {
            term: "Handicap",
            text: "(Basis minus your average) times the percentage, with the fraction dropped. It's added to every game you bowl, so a series of three gets it three times."
          }
        ]
      },
      { kind: "heading", text: "The numbers worked through" },
      {
        kind: "list",
        items: [
          "A league with a 220 basis at 90 percent, and a bowler averaging 164: (220 - 164) x 0.9 = 50.4, so a handicap of 50 a game.",
          "That bowler rolls 171. Their handicap score is 171 + 50 = 221.",
          "A 225 average in the same league is over the basis, so that bowler's handicap is 0. It's never negative.",
          "Team handicap is the same idea with the team's averages added together, or each bowler's handicap added up, depending on the league."
        ]
      },
      { kind: "heading", text: "Which average the league uses" },
      {
        kind: "text",
        text: "At the start of a season most leagues use your average from last season, or a set number of games before it goes on your current one. The rules differ from league to league, so ask your secretary which average is on the sheet and when it changes."
      },
      {
        kind: "text",
        text: "Headpin keeps your average from every game you score, so you know where it stands before the sheet does."
      }
    ],
    sources: [
      {
        label: "bowlingball.com: how to calculate bowling handicap",
        url: "https://bowlingball.com/BowlVersity/how-to-calculate-bowling-handicap"
      },
      {
        label: "USBC: rules",
        url: "https://www.bowl.com/rules"
      }
    ]
  },
  {
    id: "raise-your-bowling-average",
    title: "How to raise your bowling average",
    summary: "Stuck on the same average? Where your pins go, and what to practice to get them back.",
    topic: "The game",
    minutes: 4,
    body: [
      {
        kind: "text",
        text: "Nine and a spare in every frame, with no strikes, is a 190 game. Leave one of those spares open and that frame drops from 19 to 9. So before you chase more strikes, look at the spares you leave open."
      },
      { kind: "heading", text: "Make your spares" },
      {
        kind: "text",
        text: "Count the spares you could have made, leaving out splits, and how many you made. Aim to make at least 75% of them."
      },
      {
        kind: "text",
        text: "Use a system, so you know where to stand for every single pin before you pick up the ball. Spare systems: the 3-6-9 and cross lane has one."
      },
      {
        kind: "list",
        items: [
          "If your hook ball keeps missing the 10 pin, try a plastic ball thrown straight across the lane, from the left side of the approach.",
          "If it keeps missing the 7 pin, do the same from the right side of the approach."
        ]
      },
      {
        kind: "text",
        text: "If you miss the same spare week after week, practice only that spare. Shoot it until you make it 10 times in a row, and start again from zero when you miss."
      },
      { kind: "heading", text: "Hit the pocket" },
      {
        kind: "text",
        text: "The pocket is between the 1 and 3 pins for a right-hander, and the 1 and 2 for a left-hander. Most strikes come from here."
      },
      {
        kind: "list",
        items: [
          "If you keep missing the pocket, check whether the ball crosses your target on the lane. If it doesn't, work on your aim before you move.",
          "If it crosses your target and still misses, move your feet and target together until it finds the pocket.",
          "If you have a good pocket % but low carry %, consider trying a different ball or line."
        ]
      },
      { kind: "heading", text: "Move when the lanes change" },
      {
        kind: "text",
        text: "The oil moves as you bowl, so a line that worked in game one can stop working in game three. If the ball starts hooking early and coming in high, a right-hander moves feet and target a little left to find more oil, and a left-hander moves right. Reading an oil pattern has the moves."
      },
      {
        kind: "text",
        text: "Headpin shows how many of your spares you actually make, and your pocket % and carry %, from every game you score. You can see which one to work on before you bowl again."
      }
    ],
    sources: [
      {
        label: "bowlingball.com: how to raise your bowling average",
        url: "https://www.bowlingball.com/BowlVersity/how-to-raise-your-bowling-average"
      },
      {
        label: "bowlingball.com: how can I quickly improve my spare shooting?",
        url: "https://www.bowlingball.com/BowlVersity/how-can-i-quickly-improve-my-spare-shooting"
      }
    ]
  },
  {
    id: "reading-oil-patterns",
    title: "Reading an oil pattern",
    summary: "Length, volume and ratio, the rule of 31, and what to do when the lanes change.",
    topic: "Playing the lanes",
    minutes: 5,
    body: [
      {
        kind: "text",
        text: "Every lane is oiled by a machine before you bowl, and the oil decides where your ball can hook. Where there's oil the ball skids, and where the lane is dry it grips and turns. A pattern is the recipe the machine follows, and a pattern sheet prints it."
      },
      { kind: "heading", text: "The three numbers on a sheet" },
      {
        kind: "terms",
        items: [
          {
            term: "Length",
            text: "How far down the lane the oil goes, in feet from the foul line. Most are between about 32 and 48 feet, on a 60 foot lane. The longer the pattern, the later and the less your ball can hook, so long patterns are usually played further inside, and short ones straighter and nearer the outside.",
            figure: { kind: "lane", part: "oil" }
          },
          {
            term: "Volume",
            text: "How much oil, in millilitres, usually 20 to 30. More oil means more skid and a later hook, so heavy patterns call for a stronger, duller ball."
          },
          {
            term: "Ratio",
            text: "How much more oil is in the middle of the lane than on the outside. A house shot of 8 to 1 or more funnels a missed shot back to the pocket. A sport pattern is 3 to 1 or less, flat enough that a miss stays a miss."
          }
        ]
      },
      { kind: "heading", text: "Where to start: the rule of 31" },
      {
        kind: "text",
        text: "Take the pattern's length in feet and subtract 31. The answer is roughly the board your ball should be on as it leaves the oil, near where it starts to hook. On a 41 foot pattern that's the 10 board, and on a 45 foot pattern the 14."
      },
      {
        kind: "text",
        text: "It's a starting point, not an answer. A bowler with a lot of revs will play a few boards deeper inside, and one with more speed than revs a few boards further out. Use it to pick your first line in practice, then let the ball tell you."
      },
      { kind: "heading", text: "House shots and sport patterns" },
      {
        kind: "list",
        items: [
          "A house shot is what most leagues bowl on. It has a crown of oil in the middle and dry boards outside, so a ball thrown a little inside skids on and one thrown a little outside hooks back.",
          "A sport pattern spreads the oil more evenly. USBC sport leagues and the PBA bowl on them, and they reward hitting your mark.",
          "A challenge pattern sits between the two, harder than a house shot but with some help built in."
        ]
      },
      { kind: "heading", text: "When the lanes change" },
      {
        kind: "text",
        text: "Oil doesn't stay where it was laid. Every ball pushes some of it further down the lane and soaks some up, so the part of the lane everyone plays dries out and the ball starts hooking earlier."
      },
      {
        kind: "list",
        items: [
          "Ball hooking early or high: move your feet and your target left, for a right-hander, to find more oil. A common move is your feet 2 boards and your target 1, in the same direction.",
          "Ball skidding through the break and coming in light: move right, toward the drier boards.",
          "When moving stops working, change balls. A smoother or shinier ball gets through the dry front part of the lane."
        ]
      },
      {
        kind: "text",
        text: "Headpin's pattern library draws each pattern's oil on the lane from its load table, and the line visualizer puts your own line over it, so you can see where you're playing before the first ball."
      }
    ],
    sources: [
      {
        label: "USBC: understanding oil patterns",
        url: "https://bowl.com/welcome/understanding-oil-patterns"
      },
      {
        label: "USBC: sport bowling pattern calculations",
        url: "https://bowl.com/sport-bowling/pattern-calculations"
      },
      {
        label: "Wikipedia: sport bowling",
        url: "https://en.wikipedia.org/wiki/Sport_bowling"
      }
    ]
  },
  {
    id: "spare-systems",
    title: "Spare systems: the 3-6-9 and cross lane",
    summary: "A system for every single pin spare, and why most good bowlers throw them straight.",
    topic: "Playing the lanes",
    minutes: 4,
    body: [
      {
        kind: "text",
        text: "Most of the pins a league bowler loses are single pin spares. A system means you don't work out each one at the line: you know where to stand before you pick up the ball."
      },
      { kind: "heading", text: "The 3-6-9 system" },
      {
        kind: "text",
        text: "Keep the target you use for your strike ball, and move only your feet. For a right-hander, the move is:"
      },
      {
        kind: "terms",
        items: [
          {
            term: "1 or 5 pin",
            text: "Your strike shot, no move.",
            figure: { kind: "leave", standing: [5] }
          },
          {
            term: "2 or 8 pin",
            text: "Feet 3 boards right.",
            figure: { kind: "leave", standing: [2] }
          },
          {
            term: "4 pin",
            text: "Feet 6 boards right.",
            figure: { kind: "leave", standing: [4] }
          },
          {
            term: "7 pin",
            text: "Feet 9 boards right.",
            figure: { kind: "leave", standing: [7] }
          },
          {
            term: "3 or 9 pin",
            text: "Feet 3 boards left.",
            figure: { kind: "leave", standing: [3] }
          },
          {
            term: "6 pin",
            text: "Feet 6 boards left.",
            figure: { kind: "leave", standing: [6] }
          },
          {
            term: "10 pin",
            text: "Feet 9 boards left. Many coaches use 12, because a hooking ball fights its way to the 10.",
            figure: { kind: "leave", standing: [10] }
          }
        ]
      },
      {
        kind: "text",
        text: "A left-hander moves the other way. The system assumes your strike ball hits the pocket, and it works best on a house shot, where the same hook carries you to every pin."
      },
      { kind: "heading", text: "Cross lane, and throwing it straight" },
      {
        kind: "text",
        text: "For a corner pin, stand on the opposite side of the approach and throw across the lane, so the ball has the whole width to work with. A right-hander shoots the 10 from the left side and the 7 from the right."
      },
      {
        kind: "text",
        text: "Many bowlers now throw every single pin spare straight, with a plastic ball that barely hooks. The oil matters much less, since the ball goes where it's aimed whatever the lane is doing. You pick a target board for each pin and it stays the same from week to week."
      },
      { kind: "heading", text: "Spares with more than one pin" },
      {
        kind: "text",
        text: "Aim for the key pin, usually the one nearest you, and the rest fall behind it. Play the leave as if that pin were standing alone, then adjust a board for which side of it the ball needs to hit."
      },
      {
        kind: "text",
        text: "Save the line you shoot a spare with under Spare lines in Headpin, and the next time that leave comes up your feet and target are already filled in."
      }
    ],
    sources: [
      {
        label: "Bowling Life: the 3-6-9 system",
        url: "https://bowlinglife.eu/mastering-spare-shooting-pt-1-the-3-6-9-system"
      },
      {
        label: "bowlingball.com: the 3-6-9 spare system",
        url: "https://bowlingball.com/BowlVersity/bowling-3-6-9-spare-system"
      },
      {
        label: "USBC: lane play (PDF)",
        url: "https://images.bowl.com/bowl/media/legacy/internap/bowl/youthresourcecenter/usa-bowling/board/Phase2_Lane_Play.pdf"
      }
    ]
  },
  {
    id: "how-to-hook-a-bowling-ball",
    title: "How to hook a bowling ball",
    summary: "The grip, release and speed that make a ball hook, and what to try when it won't.",
    topic: "Playing the lanes",
    minutes: 4,
    body: [
      {
        kind: "text",
        text: "A ball hooks because it's spinning sideways when it reaches the dry part of the lane. The oil lets it skid for the first part of the lane, then the dry boards near the pins grab the spin and turn it. To hook it, you need a grip that lets you spin the ball, a release that puts the spin on, and a ball that grips the lane."
      },
      { kind: "heading", text: "The grip" },
      {
        kind: "text",
        text: "Most house balls are drilled so your fingers go in to the second knuckle. That holds the ball in your palm, where it's hard to spin. A ball drilled for a fingertip grip takes your middle and ring fingers only to the first knuckle, with your thumb all the way in. Your fingers then sit under the ball when you let go, where they can turn it."
      },
      {
        kind: "text",
        text: "You can learn the release on a house ball, but the hook will be small. Pick one where your fingers reach the holes without stretching and your thumb comes out cleanly."
      },
      { kind: "heading", text: "The release" },
      {
        kind: "list",
        items: [
          "Let the ball swing like a pendulum, without forcing it.",
          "Keep your hand under the ball through the bottom of the swing, palm toward the pins.",
          "Let your thumb come out first, at the bottom of the swing.",
          "Lift with your two fingers as they leave the ball, turning your hand toward a handshake. A right-hander turns counterclockwise, a left-hander clockwise.",
          "Keep your arm reaching toward your target after the ball has gone."
        ]
      },
      {
        kind: "text",
        text: "Try it at the foul line first, with no steps. Roll the ball from a standing start and watch it turn. Once it hooks every time, add your approach back."
      },
      { kind: "heading", text: "Speed" },
      {
        kind: "text",
        text: "Throwing harder makes the hook smaller, because the ball reaches the pins before it has time to turn. A medium speed with a clean release hooks more than a fast throw with the same spin."
      },
      { kind: "heading", text: "The ball" },
      {
        kind: "text",
        text: "A plastic ball barely hooks, however you throw it. A urethane ball hooks a little more and is easy to control. A reactive resin ball grips the lane hardest and hooks the most, so it's the usual first ball for learning to hook, drilled for a fingertip grip. Plastic, urethane or reactive: which bowling ball to buy has more on choosing."
      },
      { kind: "heading", text: "When it won't hook" },
      {
        kind: "list",
        items: [
          "If it goes straight, check that your thumb comes out first. If it comes out last, your fingers can't turn the ball.",
          "If it goes straight and you throw hard, slow down a little before you change anything else.",
          "If you grip the ball tightly, relax your hand. A tight grip stops your thumb coming out cleanly.",
          "If your wrist hurts, turn your hand less, and check the ball isn't too heavy for you."
        ]
      },
      {
        kind: "text",
        text: "Score your games in Headpin and watch your pocket % as your hook comes in."
      }
    ],
    sources: [
      {
        label: "bowling.com: how do I hook a bowling ball?",
        url: "https://www.bowling.com/knowledge-hub/bowling-tips/how-do-i-hook-a-bowling-ball"
      },
      {
        label: "bowlingball.com: adjusting to a fingertip grip",
        url: "https://www.bowlingball.com/bowlversity/how-to-adjust-to-a-bowling-fingertip-grip"
      }
    ]
  }
];

/** A term's id on its page, from its name: "7-10 split" is `7-10-split`. */
export function termSlug(term: string): string {
  return term
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Lookup by id, for the route and the article screen. Undefined for an id
 *  that is not in the list: a stale bookmark opens the list, not an error. */
export function findGuide(id: string | null | undefined): Guide | undefined {
  return id ? GUIDES.find((g) => g.id === id) : undefined;
}

/** The guides, grouped and in `GUIDE_TOPICS` order, skipping empty topics. */
export function guidesByTopic(): Array<{ topic: GuideTopic; guides: Guide[] }> {
  return GUIDE_TOPICS.map((topic) => ({
    topic,
    guides: GUIDES.filter((g) => g.topic === topic)
  })).filter((group) => group.guides.length > 0);
}

/** Where a guide lives inside the app: the guides list with this article on
 *  top, which is what back returns to. Built from the route formatter rather
 *  than written out by hand, so it can only ever name a screen the app can
 *  open. */
export function guideAppPath(guideId: string): string {
  return `${FREE_APP_PATH}${formatRoute({ view: "dashboard", overlays: ["guides"], guideId })}`;
}

/**
 * The link a shared guide carries.
 *
 * It points at the guide's own page on the website rather than at the app,
 * because a chat app builds its preview from the page behind the link, ignores
 * the `#`, and runs no script: the app's one URL could only ever preview as
 * "the app". That page (`site/guidePages`, ADR-286) is the whole article, with
 * the guide's title, summary and card, and a link on to `guideAppPath`.
 * `origin` comes from the running page, so a link shared from a preview build
 * opens that preview.
 * The store app passes headpin.app instead (`shareOrigin`, ADR-155).
 */
export function guideShareUrl(guideId: string, origin: string): string {
  return `${origin}/guides/${encodeURIComponent(guideId)}`;
}
