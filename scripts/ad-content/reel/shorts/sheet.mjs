// Reading a pattern sheet: distance, volume, ratio, and where the oil sits.
export const name = "short-sheet";
const TOP = { x: 0, y: 105, w: 390, h: 150 };
const GRAPH = { x: 0, y: 250, w: 390, h: 330 };
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Can't read a pattern sheet?", tone: "question" }] },
  dist: "Distance is where the oil ends. Longer oil, move deeper.",
  ratio: "Ratio is how forgiving it is. Three to one or less is a sport pattern, so misses hurt more.",
  graph: "The chart shows where the oil sits, board by board.",
  end: "Head pin. Get the app."
};
export const beats = () => [
  { id: "hook", take: "patterns", from: "graph-0.3", to: "graph", dur: 2.0, caption: "Can't read a|<em>pattern sheet</em>?", capSize: 72, vo: "hook", instant: true,
    cam: [{ at: "graph-0.3", box: TOP, z: 1.4, ease: 0 }] },
  { id: "dist", take: "patterns", from: "graph", to: "graph+0.4", caption: "Distance tells you|<em>where the oil ends</em>.", vo: "dist", trans: "none",
    cam: [{ at: "graph", box: TOP, z: 1.4, ease: 0 }, { at: "graph+0.05", box: { x: 0, y: 105, w: 195, h: 75 }, z: 2.4, ease: 0.6 }] },
  { id: "ratio", take: "patterns", from: "graph+0.4", to: "graph+0.8", caption: "Ratio tells you|<em>how forgiving</em> it is.", vo: "ratio", trans: "none",
    cam: [{ at: "graph+0.4", box: { x: 0, y: 195, w: 195, h: 75 }, z: 2.4, ease: 0.5 }],
    spots: [{ from: "graph+0.4", to: "graph+20", dim: 0.95, boxes: [{ x: 0, y: 178, w: 195, h: 64 }] }] },
  { id: "graph", take: "patterns", from: "graph+0.8", to: "tap-try-0.1", caption: "The chart shows|<em>where the oil sits</em>.", vo: "graph", trans: "none",
    cam: [{ at: "graph+0.8", box: GRAPH, z: 1.6, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.5 }
];
