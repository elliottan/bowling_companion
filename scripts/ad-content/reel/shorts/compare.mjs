// Ball compare (Elliot 25 Dec: "Ball comparison feature. And compare against
// Arsenal too"). Three catalog balls picked, side by side, then the graph
// with the bowler's own bag on it. All free (ADR-258, docs/PRO-LAUNCH.md:
// the catalog is free). The old "rolls much like" line is gone from the app,
// and per-ball scoring numbers in the comparison were never built, so
// neither is said.
export const name = "short-compare";
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "How does a new ball stack up?", tone: "question" }] },
  pick: "Pick a few balls from the catalog.",
  specs: "See them side by side: cover, core, RG and diff.",
  graph: "Then see where they sit next to the balls in your bag.",
  end: "Head pin. Get the app."
};
export const recorded = process.env.REEL_VOICE_COMPARE ? {
  file: process.env.REEL_VOICE_COMPARE,
  clips: JSON.parse(process.env.REEL_VOICE_COMPARE_CLIPS || "{}")
} : undefined;

const TABLE = { x: 0, y: 95, w: 390, h: 640 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "compare", from: "specs+0.6", to: "specs+0.62", freeze: "specs+0.6", dur: 2.6, caption: "How does a new ball|<em>stack up</em>?", vo: "hook", instant: true,
    cam: [{ at: "specs", box: { x: 0, y: 110, w: 390, h: 420 }, z: 1.25, ease: 0 }, { at: "specs+3.2", box: { x: 0, y: 110, w: 390, h: 220 }, z: 1.6, ease: 1 }] },
  { id: "pick", take: "compare", from: "tap-select+0.3", to: "tray+0.8", freeze: "tray+0.8", rate: 2.0, dur: 5.4, caption: "Pick a few balls|<em>from the catalog</em>.", vo: "pick", trans: "cut",
    cam: [{ at: "tap-select+0.3", box: FULL, z: 1.2, ease: 0 }] },
  { id: "specs", take: "compare", from: "tap-compare-0.2", to: "specs2", freeze: "specs2", dur: 4.8, caption: "See them side by side:|<em>cover, core, RG and diff</em>.", capSize: 64, vo: "specs", trans: "cut",
    cam: [{ at: "tap-compare-0.2", box: FULL, z: 1.2, ease: 0 }, { at: "specs+0.4", box: TABLE, z: 1.25, ease: 0.6 }] },
  { id: "graph", take: "compare", from: "tap-graph-0.2", to: "key+1.2", freeze: "key+1.2", dur: 5.4, caption: "See where they sit|next to <em>your bag</em>.", vo: "graph", trans: "cut",
    cam: [{ at: "tap-graph-0.2", box: FULL, z: 1.2, ease: 0 }, { at: "graph+0.6", box: { x: 0, y: 140, w: 390, h: 580 }, z: 1.3, ease: 1 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
