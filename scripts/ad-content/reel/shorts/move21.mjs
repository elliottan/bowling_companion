// The 2-1 move, taught on the app's own lane.
const LANE = { x: 0, y: 95, w: 390, h: 605 };
export const name = "short-move21";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Ball going high?", tone: "question" }] },
  move: "Try a two and one move. Feet two boards left, eyes one. Lefties, go right.",
  angle: "Head pin keeps the move, so next week you know what worked.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ box, boxesOf }) => [
  { id: "hook", take: "game", from: "lane-open", to: "lane-held", caption: "Ball going|<em>high</em>?", vo: "hook", instant: true,
    cam: [{ at: "lane-open", box: LANE, z: 1.42, fy: 1210, ease: 0 }, { at: "lane-open+0.1", box: LANE, z: 1.55, fy: 1210, ease: 1.4 }] },
  { id: "move", take: "game", from: "carry+1.45", to: "moved+0.35", caption: "Feet <em>two</em> boards left,|eyes <em>one</em>.", capSize: 76, vo: "move", trans: "cut",
    cam: [{ at: "carry+1.45", box: "carry", z: 2.0, ease: 0 },
          { at: "carry+1.5", box: [box("game", "moves", 0), ...boxesOf("game", "moved")], z: 1.55, ease: 0.55 }],
    circles: [{ at: "moves", box: [box("game", "moves", 0)], dur: 0.5 }],
    spots: [{ from: "moved", to: "moved+0.35", boxes: "moved" }] },
  { id: "angle", take: "game", from: "moved+0.35", to: "moved+0.9", caption: "Next week, you|<em>know what worked</em>.", vo: "angle", trans: "none",
    cam: [{ at: "moved+0.35", box: boxesOf("game", "moved"), z: 1.8, ease: 0 }],
    spots: [{ from: "moved+0.35", to: "moved+0.9", boxes: "moved" }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
