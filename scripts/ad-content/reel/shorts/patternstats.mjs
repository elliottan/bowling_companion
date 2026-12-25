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
  hook: { parts: [{ text: "How do you really score on High Street?", tone: "question" }] },
  nights: "Pick your alley and the pattern.",
  list: "Then see every night you bowled on it.",
  stats: "Your stats change to match that pattern.",
  lane: "Then narrow it down to one lane.",
  ball: "And see your best ball on that lane.",
  end: "Head pin. Get the app."
};
export const recorded = process.env.REEL_VOICE_PATTERNSTATS ? {
  file: process.env.REEL_VOICE_PATTERNSTATS,
  clips: JSON.parse(process.env.REEL_VOICE_PATTERNSTATS_CLIPS || "{}")
} : undefined;

const Z = 1.0;
// A gentle push toward the numbers that just changed, the rest still in view.
const TOP = { x: 0, y: 40, w: 390, h: 520 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "patternstats", from: "statsall+0.4", to: "statsall+0.42", freeze: "statsall+0.4", dur: 2.6, caption: "How do you really score|on <em>High Street</em>?", capSize: 68, vo: "hook", instant: true,
    cam: [{ at: "statsall", box: FULL, z: Z, ease: 0 }] },
  { id: "nights", take: "patternstats", from: "tap-filters+0.4", to: "tap-done+1.0", freeze: "tap-done+1.0", rate: 1.8, dur: 3.2, caption: "Pick your alley|<em>and the pattern</em>.", vo: "nights", trans: "cut",
    cam: [{ at: "tap-filters+0.4", box: FULL, z: Z, ease: 0 }] },
  { id: "list", take: "patternstats", from: "tap-calendar-0.2", to: "scrolled+0.8", freeze: "scrolled+0.8", rate: 1.2, dur: 3.4, caption: "See every night|<em>you bowled on it</em>.", vo: "list", trans: "cut",
    cam: [{ at: "tap-calendar-0.2", box: FULL, z: Z, ease: 0 }] },
  { id: "stats", take: "patternstats", from: "tap-stats-0.5", to: "stats+2.0", freeze: "stats+2.0", dur: 3.6, caption: "Your stats change|<em>to match that pattern</em>.", vo: "stats", trans: "cut",
    cam: [{ at: "tap-stats-0.5", box: FULL, z: Z, ease: 0 }, { at: "stats+0.3", box: TOP, z: 1.15, ease: 0.9 }] },
  { id: "lane", take: "patternstats", from: "tap-filters2+0.4", to: "lane8+1.8", freeze: "lane8+1.8", rate: 1.3, dur: 4.0, caption: "Then narrow it down|<em>to one lane</em>.", vo: "lane", trans: "cut",
    cam: [{ at: "tap-filters2+0.4", box: FULL, z: Z, ease: 0 }, { at: "lane8", box: TOP, z: 1.15, ease: 0.9 }] },
  { id: "ball", take: "patternstats", from: "balls-0.1", to: "balls+1.8", freeze: "balls+1.8", dur: 4.0, caption: "And see your best ball|<em>on that lane</em>.", vo: "ball", trans: "cut",
    cam: [{ at: "balls-0.1", box: FULL, z: Z, ease: 0 }, { at: "balls+0.3", box: { x: 0, y: 300, w: 390, h: 480 }, z: 1.15, ease: 0.9 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
