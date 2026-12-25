// Every night on one pattern, then Stats for just it, then one lane, then the
// best ball there (Elliot 25 Dec). History and Stats share their filters, so
// Stats opens already on High Street V2. The hook is Stats before any
// filter, so the average visibly changes when the pattern is picked. All free (docs/PRO-LAUNCH.md): the
// filters, the average card, and your best ball's row with all its numbers.
// Other balls' rows are Pro, so they are dimmed under the best ball's spot,
// and the First ball card (carry and strike are Pro) is dimmed under the
// average card's spot.
export const name = "short-patternstats";
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "How do you really score on High Street?", tone: "question" }] },
  nights: "Pick a pattern to see every night you bowled on it.",
  stats: "Your stats change to match that pattern.",
  lane: "Then narrow it down to one lane.",
  ball: "And see your best ball on that lane.",
  end: "Head pin. Get the app."
};
export const recorded = process.env.REEL_VOICE_PATTERNSTATS ? {
  file: process.env.REEL_VOICE_PATTERNSTATS,
  clips: JSON.parse(process.env.REEL_VOICE_PATTERNSTATS_CLIPS || "{}")
} : undefined;

const AVG = { x: 0, y: 60, w: 390, h: 150 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "patternstats", from: "statsall+0.4", to: "statsall+0.42", freeze: "statsall+0.4", dur: 2.6, caption: "How do you really score|on <em>High Street</em>?", capSize: 68, vo: "hook", instant: true,
    cam: [{ at: "statsall", box: AVG, z: 1.6, ease: 0 }],
    spots: [{ from: "statsall", to: "statsall+20", dim: 0.98, instant: true, boxes: [{ x: 8, y: 66, w: 374, h: 130 }] }] },
  { id: "nights", take: "patternstats", from: "tap-filters+0.4", to: "nights+1.6", freeze: "nights+1.6", rate: 1.5, dur: 4.6, caption: "See every night|<em>on that pattern</em>.", vo: "nights", trans: "cut",
    cam: [{ at: "tap-filters+0.4", box: FULL, z: 1.2, ease: 0 }] },
  { id: "stats", take: "patternstats", from: "tap-stats-0.5", to: "stats+2.0", freeze: "stats+2.0", dur: 3.6, caption: "Your stats change|<em>to match that pattern</em>.", vo: "stats", trans: "cut",
    cam: [{ at: "tap-stats-0.5", box: FULL, z: 1.2, ease: 0 }],
    spots: [{ from: "tap-stats+0.1", to: "stats+20", dim: 0.98, instant: true, boxes: [{ x: 8, y: 66, w: 374, h: 130 }] }] },
  { id: "lane", take: "patternstats", from: "tap-filters2+0.6", to: "lane8+1.8", freeze: "lane8+1.8", rate: 1.3, dur: 4.4, caption: "Then narrow it down|<em>to one lane</em>.", vo: "lane", trans: "cut",
    // Opens on the filter sheet, which covers the First ball card (Pro), and
    // dims it again from the moment Done starts closing the sheet.
    cam: [{ at: "tap-filters2+0.6", box: { x: 0, y: 440, w: 390, h: 404 }, z: 1.3, ease: 0 }, { at: "tap-done2-0.1", box: FULL, z: 1.2, ease: 0 }],
    spots: [{ from: "tap-done2+0.05", to: "lane8+20", dim: 0.98, instant: true, boxes: [{ x: 8, y: 66, w: 374, h: 130 }] }] },
  { id: "ball", take: "patternstats", from: "balls-0.1", to: "balls+1.8", freeze: "balls+1.8", dur: 4.2, caption: "And see your best ball|<em>on that lane</em>.", vo: "ball", trans: "cut",
    cam: [{ at: "balls-0.1", box: FULL, z: 1.2, ease: 0 }, { at: "balls+0.6", box: { x: 0, y: 330, w: 390, h: 200 }, z: 1.5, ease: 0.6 }],
    spots: [{ from: "balls-0.1", to: "balls+20", dim: 0.98, instant: true, boxes: [{ x: 8, y: 378, w: 374, h: 94 }] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
