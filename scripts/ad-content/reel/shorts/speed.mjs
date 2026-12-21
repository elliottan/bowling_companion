// Speed control, taught over the app's lane.
const LANE = { x: 0, y: 60, w: 390, h: 700 };
export const name = "short-speed";
export const voice = {
  hook: { parts: [{ text: "Same line, different reaction?", tone: "question" }] },
  slow: "Check your speed. Slower, and the ball reads the lane sooner and hooks earlier.",
  fast: "Faster, and it skids longer and hooks later. Change speed before you change your line.",
  end: "Head pin. Free on the App Store."
};
export const beats = () => [
  { id: "hook", take: "sandbox", from: "lane-0.3", to: "lane+0.3", dur: 2, caption: "Same line,|<em>different reaction</em>?", vo: "hook", instant: true,
    cam: [{ at: "lane-0.3", box: LANE, z: 1.2, ease: 0 }] },
  { id: "slow", take: "sandbox", from: "lane+0.3", to: "lane+0.6", caption: "Slower:|<em>hooks sooner</em>.", vo: "slow", trans: "none",
    cam: [{ at: "lane+0.3", box: LANE, z: 1.2, ease: 0 }, { at: "lane+0.35", box: { x: 0, y: 200, w: 390, h: 420 }, z: 1.6, ease: 3 }] },
  { id: "fast", take: "sandbox", from: "lane+0.6", to: "tap-options-0.1", caption: "Faster:|<em>skids longer</em>.", vo: "fast", trans: "none",
    cam: [{ at: "lane+0.6", box: { x: 0, y: 200, w: 390, h: 420 }, z: 1.6, ease: 0 }, { at: "lane+0.65", box: { x: 0, y: 60, w: 390, h: 320 }, z: 1.7, ease: 3 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
