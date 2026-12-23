// Speed control, taught over the app's lane.
const LANE = { x: 0, y: 60, w: 390, h: 700 };
export const name = "short-speed";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Same line, different reaction?", tone: "question" }] },
  slow: "Check your speed. Slower, and the ball reads the lane sooner and hooks earlier.",
  fast: "Faster, and it skids longer and hooks later.",
  end: "Head pin. Get the app."
};
export const beats = () => [
  { id: "hook", take: "sandbox", from: "lane-0.3", to: "lane+0.3", dur: 2, caption: "Why does the same|line react|<em>differently</em>?", vo: "hook", instant: true,
    cam: [{ at: "lane-0.3", box: LANE, z: 1.2, ease: 0 }] },
  { id: "slow", take: "sandbox", from: "lane+0.3", to: "lane+0.6", caption: "Slower balls|<em>hook sooner</em>.", vo: "slow", trans: "none",
    cam: [{ at: "lane+0.3", box: LANE, z: 1.2, ease: 0 }, { at: "lane+0.35", box: { x: 0, y: 200, w: 390, h: 420 }, z: 1.35, ease: 3 }] },
  { id: "fast", take: "sandbox", from: "lane+0.6", to: "tap-options-0.1", caption: "Faster balls|<em>skid longer</em>.", vo: "fast", trans: "none",
    cam: [{ at: "lane+0.6", box: { x: 0, y: 200, w: 390, h: 420 }, z: 1.35, ease: 0 }, { at: "lane+0.65", box: { x: 0, y: 60, w: 390, h: 320 }, z: 1.45, ease: 3 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
