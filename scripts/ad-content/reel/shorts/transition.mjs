// Game 3: the lane changed, so move with it.
export const name = "short-transition";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Game three, and nothing's working?", tone: "question" }] },
  why: "The oil's moved. Your ball's reading earlier, so it's going high.",
  move: "Move with it: feet two left, eyes one.",
  keep: "Head pin keeps the move for next week.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ box, boxesOf, WIDE }) => [
  // Opens on last week's night in History, where game 3 fell to 151.
  { id: "hook", take: "history", from: "list", to: "list+1.2", dur: 1.75, caption: "Game 3 and|<em>nothing's working</em>?", capSize: 72, vo: "hook", instant: true,
    cam: [{ at: "list", box: { x: 0, y: 440, w: 390, h: 150 }, z: 1.6, ease: 0 }] },
  { id: "why", take: "game", from: "lane-open", to: "lane-held", caption: "The oil moved.|<em>Your ball reads earlier.</em>", capSize: 72, vo: "why", trans: "cut",
    cam: [{ at: "lane-open", box: { x: 0, y: 95, w: 390, h: 605 }, z: 1.42, fy: 1210, ease: 0 }] },
  { id: "move", take: "game", from: "carry+1.45", to: "moved+0.35", caption: "Move <em>with it</em>.", vo: "move", trans: "cut",
    cam: [{ at: "carry+1.45", box: "carry", z: 2.0, ease: 0 }, { at: "carry+1.5", box: [box("game", "moves", 0), ...boxesOf("game", "moved")], z: 1.55, ease: 0.55 }],
    spots: [{ from: "moved", to: "moved+0.35", boxes: "moved" }] },
  { id: "keep", take: "game", from: "moved+0.35", to: "moved+0.9", caption: "Kept for|<em>next week</em>.", vo: "keep", trans: "none",
    cam: [{ at: "moved+0.35", box: boxesOf("game", "moved"), z: 1.8, ease: 0 }], spots: [{ from: "moved+0.35", to: "moved+0.9", boxes: "moved" }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
