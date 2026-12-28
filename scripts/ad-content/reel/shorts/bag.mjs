// Week 1 d02 (round 4 words, Elliot 24 Dec): too many balls to keep track of.
// Add a ball from the catalog, store its layout on the sliders, see it on the
// ball graph, pick it as you score, then your best ball's row in Stats. Only
// the top ball's row is shown there (the other rows are Pro, docs/PRO-LAUNCH.md).
export const name = "short-bag";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Too many balls to keep track of?", tone: "question" }] },
  add: "Add every ball in your bag.",
  layout: "Store each ball's layout.",
  graph: "Compare them on one graph.",
  pick: "Pick the ball as you score.",
  best: "See which ball scores best.",
  end: "Head pin. Get the app."
};
// The Gemini voice (Drive root, d02_reel_gemini_zubenelgenubi_v2.wav), cut at
// its pauses. Set REEL_VOICE_D02 to the downloaded file.
export const recorded = process.env.REEL_VOICE_D02 ? {
  file: process.env.REEL_VOICE_D02,
  clips: { hook: [0, 1.62], add: [2.0, 3.6], layout: [3.86, 5.22], graph: [5.45, 7.24], pick: [7.64, 9.07], best: [9.44, 11.28], end: [11.8, 13.38] }
} : undefined;
const TOP = { x: 0, y: 40, w: 390, h: 620 };
// The Balls card's header and its top row (firstball take, seeded history).
const BEST = { x: 12, y: 276, w: 366, h: 146 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "ballgraph", from: "list", to: "list+0.55", freeze: "list+0.55", dur: 2.6, caption: "Too many balls|<em>to keep track of</em>?", vo: "hook", instant: true,
    cam: [{ at: "list", box: TOP, z: 1.2, fy: 1150, ease: 0 }] },
  { id: "add", take: "ballgraph", from: "tap-add-0.2", to: "linked+0.9", freeze: "linked+0.9", rate: 1.5, dur: 3.4, caption: "Add every ball|<em>in your bag</em>.", vo: "add", trans: "cut",
    cam: [{ at: "tap-add-0.2", box: FULL, z: 1, ease: 0 }] },
  { id: "layout", take: "ballgraph", from: "drill-down-0.6", to: "typed+0.6", freeze: "typed+0.6", rate: 2.6, dur: 3.2, caption: "Store each|<em>ball's layout</em>.", vo: "layout", trans: "cut",
    cam: [{ at: "drill-down-0.6", box: { x: 0, y: 300, w: 390, h: 544 }, z: 1.25, ease: 0 }] },
  { id: "graph", take: "ballgraph", from: "tap-graph-0.3", to: "graph+1.6", freeze: "graph+1.6", dur: 3.4, caption: "Compare them|<em>on one graph</em>.", vo: "graph", trans: "cut",
    cam: [{ at: "tap-graph-0.3", box: FULL, z: 1, ease: 0 }, { at: "graph", box: { x: 0, y: 140, w: 390, h: 340 }, z: 1.6, ease: 0.6 }] },
  { id: "pick", rate: 1.6, take: "game", from: "ball-0.6", to: "tap-pick+0.5", freeze: "tap-pick+0.05", dur: 3.2, caption: "Pick the ball|<em>as you score</em>.", vo: "pick", trans: "cut",
    cam: [{ at: "ball-0.6", box: FULL, z: 1.025, ease: 0 }, { at: "tap-ball-0.12", box: "picker", z: 1.12, ease: 0.3 }],
    spots: [{ from: "ball+0.1", to: "tap-ball+0.15", boxes: "ball" }, { from: "pick", to: "tap-pick+0.4", boxes: "pick" }] },
  { id: "best", take: "firstball", from: "balls", to: "balls+0.4", freeze: "balls+0.4", dur: 3.2, caption: "See which ball|<em>scores best</em>.", vo: "best", trans: "cut",
    cam: [{ at: "balls", box: { x: 0, y: 200, w: 390, h: 420 }, z: 1.3, ease: 0 }],
    spots: [{ from: "balls", to: "balls+20", dim: 0.92, instant: true, boxes: [BEST] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
