// Every night on one pattern, then Stats for just it, then one lane, then the
// best ball there (Elliot 25 Dec). History and Stats share their filters, so
// Stats opens already on High Street V2. The hook is Stats before any filter,
// so the average visibly changes when the pattern is picked.
// Elliot's board note (25 Dec): pick the alley too, hide the calendar and
// scroll the list of nights, and show the whole phone with nothing blacked
// out. So the take runs without Pro (REEL_FREE=1): the app blurs and locks
// its own Pro numbers (the First ball card past pocket, the other balls'
// rows), and no spotlight is needed.
export const name = "short-patternstats";
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "How do you actually perform on High Street?", tone: "question" }] },
  nights: "Pick your alley and the pattern.",
  list: "Then see every night you bowled on it.",
  stats: "Your stats change to match that pattern.",
  lane: "Then narrow it down to lane 7.",
  ball: "See how often your best ball strikes there.",
  pair: "Then compare it with lane 8, right next to it.",
  end: "Head pin. Get the app."
};
export const recorded = process.env.REEL_VOICE_PATTERNSTATS ? {
  file: process.env.REEL_VOICE_PATTERNSTATS,
  clips: JSON.parse(process.env.REEL_VOICE_PATTERNSTATS_CLIPS || "{}")
} : undefined;

const Z = 0.9;
// A gentle push toward the numbers that just changed, the rest still in view.
const TOP = { x: 0, y: 40, w: 390, h: 520 };
const BALLS = { x: 0, y: 400, w: 390, h: 310 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "patternstats", from: "statsall+0.4", to: "statsall+0.42", freeze: "statsall+0.4", dur: 2.6, caption: "How do you actually perform|on <em>High Street</em>?", capSize: 64, vo: "hook", instant: true,
    cam: [{ at: "statsall", box: FULL, z: Z, ease: 0 }] },
  { id: "nights", take: "patternstats", from: "tap-filters+0.4", to: "nights+1.8", freeze: "nights+1.8", rate: 1.8, dur: 4.4, caption: "Pick your alley|<em>and the pattern</em>.", vo: "nights", trans: "cut",
    cam: [{ at: "tap-filters+0.4", box: FULL, z: Z, ease: 0 }] },
  { id: "list", take: "patternstats", from: "tap-calendar-0.2", to: "scrolled+0.6", freeze: "scrolled+0.6", rate: 1.2, dur: 4.6, caption: "Then see every night|<em>you bowled on it</em>.", vo: "list", trans: "cut",
    cam: [{ at: "tap-calendar-0.2", box: FULL, z: Z, ease: 0 }] },
  { id: "stats", take: "patternstats", from: "tap-stats-0.5", to: "stats+2.0", freeze: "stats+2.0", dur: 3.6, caption: "Your stats change|<em>to match that pattern</em>.", vo: "stats", trans: "cut",
    cam: [{ at: "tap-stats-0.5", box: FULL, z: Z, ease: 0 }, { at: "stats+0.3", box: TOP, z: 1.05, ease: 0.9 }] },
  { id: "lane", take: "patternstats", from: "tap-filters2+0.4", to: "lane7+1.2", freeze: "lane7+1.2", rate: 1.3, dur: 3.4, caption: "Then narrow it down|<em>to lane 7</em>.", vo: "lane", trans: "cut",
    cam: [{ at: "tap-filters2+0.4", box: FULL, z: Z, ease: 0 }, { at: "lane7", box: TOP, z: 1.05, ease: 0.9 }] },
  { id: "ball", take: "patternstats", from: "lane7+1.3", to: "balls+1.8", freeze: "balls+1.8", dur: 3.6, caption: "See how often your|best ball <em>strikes there</em>.", capSize: 64, vo: "ball", trans: "cut",
    cam: [{ at: "lane7+1.3", box: FULL, z: Z, ease: 0 }, { at: "balls+0.2", box: BALLS, z: 1.05, ease: 0.9 }],
    // A ring on the strike number, the one the end compares.
    circles: [{ at: "balls+0.6", box: [{ x: 228, y: 507, w: 40, h: 30 }], dur: 3 }] },
  { id: "pair", take: "patternstats", from: "tap-filters3-0.2", to: "balls8+2.6", freeze: "balls8+2.6", rate: 1.5, dur: 5.4, caption: "Then compare it with|<em>lane 8, right next to it</em>.", vo: "pair", trans: "cut",
    cam: [{ at: "tap-filters3-0.2", box: FULL, z: Z, ease: 0 }, { at: "balls8+0.2", box: BALLS, z: 1.05, ease: 0.9 }],
    circles: [{ at: "balls8+0.6", box: [{ x: 228, y: 507, w: 40, h: 30 }], dur: 3 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
