// The pattern catalog: the oil, and a line drawn over it.
const LANE = { x: 0, y: 95, w: 390, h: 605 };
export const name = "short-oil";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Where's the oil tonight?", tone: "question" }] },
  graph: "Look up any pattern and see its oil.",
  lane: "Then see your line on it.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "patterns", from: "tap-shark", to: "graph", caption: "Where's the|<em>oil</em> tonight?", vo: "hook", instant: true,
    cam: [{ at: "tap-shark", box: FULL, z: 1, ease: 0 }] },
  { id: "graph", take: "patterns", from: "graph", to: "tap-try", caption: "Every pattern,|<em>drawn</em>.", vo: "graph", trans: "none",
    cam: [{ at: "graph", box: FULL, z: 1, ease: 0 }, { at: "graph+0.2", box: { x: 0, y: 250, w: 390, h: 330 }, z: 1.6, ease: 0.8 }] },
  { id: "lane", take: "patterns", from: "tap-try+0.36", to: "oil-lane", caption: "Your line,|<em>on the oil</em>.", vo: "lane", trans: "cut",
    cam: [{ at: "tap-try+0.36", box: LANE, z: 1.42, fy: 1210, ease: 0 }, { at: "tap-try+0.4", box: LANE, z: 1.55, fy: 1210, ease: 1.4 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
