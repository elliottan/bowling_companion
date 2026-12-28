// Laydown, target, breakpoint, on the lane.
const LANE = { x: 0, y: 95, w: 390, h: 605 };
export const name = "short-threewords";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Not sure what laydown, target and breakpoint mean?", tone: "question" }] },
  laydown: "Laydown: the board the ball lands on.",
  target: "Target: the arrow you look at.",
  bp: "Breakpoint: where it turns for the pocket.",
  end: "Head pin. Get the app."
};
export const beats = () => [
  { id: "hook", take: "game", from: "lane-open", to: "lane-open+0.4", dur: 1.5, caption: "Not sure what|laydown, target and|<em>breakpoint</em> mean?", vo: "hook", instant: true,
    cam: [{ at: "lane-open", box: LANE, z: 1.42, fy: 1210, ease: 0 }] },
  { id: "laydown", take: "game", from: "lane-open+0.4", to: "lane-open+0.9", caption: "<em>Laydown</em> is where|the ball lands.", vo: "laydown", trans: "none",
    cam: [{ at: "lane-open+0.4", box: { x: 0, y: 540, w: 390, h: 170 }, z: 2.2, fy: 1100, ease: 0.6 }] },
  { id: "target", take: "game", from: "lane-open+0.9", to: "lane-open+1.3", caption: "<em>Target</em> is the arrow|you look at.", vo: "target", trans: "none",
    cam: [{ at: "lane-open+0.9", box: { x: 0, y: 380, w: 390, h: 200 }, z: 2.2, fy: 1100, ease: 0.6 }] },
  { id: "bp", take: "game", from: "lane-open+1.3", to: "lane-held", caption: "<em>Breakpoint</em> is where|the ball turns.", vo: "bp", trans: "none",
    cam: [{ at: "lane-open+1.3", box: { x: 0, y: 95, w: 390, h: 220 }, z: 2.0, fy: 1100, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
