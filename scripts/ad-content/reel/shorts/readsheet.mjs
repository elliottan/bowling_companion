// Week 2 d10 video (round 4 words, Elliot 24 Dec): how to read a pattern
// sheet, on High Street V2. Distance, then ratio, then the board-by-board
// chart, then looking a pattern up. Beat lengths follow the recorded voice
// (v3, "hooks"), so it runs a bit faster (Elliot 25 Dec). Patterns are free (docs/PRO-LAUNCH.md).
export const name = "short-readsheet";
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Can't read a pattern sheet?", tone: "question" }] },
  dist: "Distance is where the oil ends.",
  dist2: "On longer oil, your ball goes longer before it hooks.",
  ratio: "Ratio is how forgiving it is.",
  ratio2: "Three to one or less is a sport pattern, so misses hurt more.",
  chart: "The chart shows where the oil sits, board by board.",
  look: "Look up any pattern in Head pin, and go in ready for your next game.",
  end: "Head pin. Get the app."
};
export const recorded = process.env.REEL_VOICE_D10 ? {
  file: process.env.REEL_VOICE_D10,
  clips: JSON.parse(process.env.REEL_VOICE_D10_CLIPS || "{}")
} : undefined;

const TILES = { x: 0, y: 100, w: 390, h: 150 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "highstreet", from: "sheet+0.6", to: "sheet+0.62", freeze: "sheet+0.6", dur: 1.8, caption: "Can't read a|<em>pattern sheet</em>?", vo: "hook", instant: true,
    cam: [{ at: "sheet", box: { x: 12, y: 258, w: 366, h: 440 }, z: 1.4, ease: 0 }] },
  { id: "dist", take: "highstreet", from: "sheet+0.6", to: "sheet+0.62", freeze: "sheet+0.6", dur: 1, caption: "Distance is|<em>where the oil ends</em>.", vo: "dist", trans: "cut",
    cam: [{ at: "sheet", box: TILES, z: 1.6, ease: 0 }],
    spots: [{ from: "sheet", to: "sheet+20", dim: 0.8, instant: true, boxes: [{ x: 12, y: 112, w: 178, h: 60 }] }] },
  { id: "dist2", take: "highstreet", from: "sheet+0.6", to: "sheet+0.62", freeze: "sheet+0.6", dur: 1, capSize: 64, caption: "On longer oil, your ball|goes <em>longer before it hooks</em>.", vo: "dist2", trans: "cut",
    cam: [{ at: "sheet", box: TILES, z: 1.6, ease: 0 }],
    spots: [{ from: "sheet", to: "sheet+20", dim: 0.8, instant: true, boxes: [{ x: 12, y: 112, w: 178, h: 60 }] }] },
  { id: "ratio", take: "highstreet", from: "sheet+0.6", to: "sheet+0.62", freeze: "sheet+0.6", dur: 1, caption: "Ratio is|<em>how forgiving it is</em>.", vo: "ratio", trans: "cut",
    cam: [{ at: "sheet", box: TILES, z: 1.6, ease: 0 }],
    spots: [{ from: "sheet", to: "sheet+20", dim: 0.8, instant: true, boxes: [{ x: 12, y: 182, w: 178, h: 60 }] }] },
  { id: "ratio2", take: "highstreet", from: "sheet+0.6", to: "sheet+0.62", freeze: "sheet+0.6", dur: 1, capSize: 64, caption: "3 to 1 or less is a sport pattern,|so <em>misses hurt more</em>.", vo: "ratio2", trans: "cut",
    cam: [{ at: "sheet", box: TILES, z: 1.6, ease: 0 }],
    spots: [{ from: "sheet", to: "sheet+20", dim: 0.8, instant: true, boxes: [{ x: 12, y: 182, w: 178, h: 60 }] }] },
  { id: "chart", take: "highstreet", from: "sheet+0.6", to: "sheet+0.62", freeze: "sheet+0.6", dur: 1, caption: "Where the oil sits,|<em>board by board</em>.", vo: "chart", trans: "cut",
    cam: [{ at: "sheet", box: { x: 12, y: 258, w: 366, h: 440 }, z: 1.4, ease: 0 }] },
  { id: "look", take: "highstreet", from: "tap-search-0.2", to: "sheet+1.2", freeze: "sheet+1.2", dur: 1, caption: "Look up any pattern|and <em>go in ready</em>.", vo: "look", trans: "cut",
    cam: [{ at: "tap-search-0.2", box: FULL, z: 1.2, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.4 }
];
