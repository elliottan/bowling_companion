// 32 feet vs 48 feet: the same line, where the oil ends (Wolf 32 vs Shark 48).
const LANE = { x: 0, y: 60, w: 390, h: 520 };
export const name = "short-oilends";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Same line on a short pattern and a long one?", tone: "question" }] },
  wolf: "On Wolf thirty two, the ball leaves the oil early and turns at board fifteen.",
  shark: "On Shark forty eight, it skids about fifteen feet longer and doesn't turn till board five. If you're light on a long pattern, try moving in.",
  end: "Head pin. Get it on the App Store."
};
export const beats = () => [
  { id: "hook", take: "sandbox", from: "wolf-0.2", to: "wolf+0.2", dur: 2.4, caption: "Same line.|<em>32 feet</em>, then <em>48</em>.", vo: "hook", instant: true,
    cam: [{ at: "wolf-0.2", box: LANE, z: 1.15, ease: 0 }] },
  { id: "wolf", take: "sandbox", from: "wolf+0.2", to: "wolf+1.4", caption: "Wolf 32:|<em>turns at 15</em>.", vo: "wolf", trans: "none",
    cam: [{ at: "wolf+0.2", box: LANE, z: 1.15, ease: 0 }, { at: "wolf+0.3", box: { x: 0, y: 200, w: 390, h: 260 }, z: 1.55, ease: 2 }] },
  { id: "shark", take: "sandbox", from: "shark-0.1", to: "shark+1.4", caption: "Shark 48:|<em>turns at 5</em>.", vo: "shark", trans: "cut",
    cam: [{ at: "shark-0.1", box: LANE, z: 1.15, ease: 0 }, { at: "shark+0.1", box: { x: 0, y: 60, w: 390, h: 260 }, z: 1.55, ease: 2 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
