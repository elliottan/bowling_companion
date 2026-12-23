// d03: the most common bowling moves. A 2 and 1 in from the score entry
// presets, the line moving on the lane between the app's real before and
// after (the breakpoint barely moves), then each move in the menu. Every tap
// is in score entry, which is free; the lane view only shows the line.
export const name = "short-move21";
export const endCard = { tag: "Left-handers <em>included</em>.", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Do you know the most common bowling moves?", tone: "question" }] },
  take: "Take a two and one in.",
  feet: "If you're right-handed, move your feet two boards left, and your target one board left.",
  brk: "Your breakpoint stays about the same,",
  oil: "but the ball finds more oil, so it won't hook too early.",
  menu: "Tap your move in Head pin. One and one, one and a half and one, or two and one, in or out.",
  end: "Left-handers included. Head pin. Get the app."
};
export const beats = () => [
  { id: "hook", take: "lanemorph", from: "before", to: "before+0.01", caption: "Do you know the most|common <em>bowling moves</em>?", capSize: 70, vo: "hook", instant: true,
    cam: [{ at: "before", box: "lanebox", z: 1.05, fy: 1010, ease: 0 }] },
  { id: "take", take: "moves", from: "tap-stance-0.3", to: "moved+0.6", caption: "Take a <em>2 and 1</em> in", vo: "take", trans: "cut",
    cam: [{ at: "tap-stance-0.3", box: "presets", z: 1.6, ease: 0 }],
    spots: [{ from: "moved", to: "moved+0.6", boxes: "moved" }] },
  { id: "feet", take: "lanemorph", from: "before", to: "after", caption: "Move your feet 2 left|and your <em>target 1 left</em>", capSize: 76, vo: "feet", trans: "cut",
    cam: [{ at: "before", box: "lanebox", z: 1.05, fy: 1010, ease: 0 }] },
  // Held on the after still, so the breakpoint label stays put while it is said.
  { id: "brk", take: "lanemorph", from: "again", to: "again+0.01", caption: "Your breakpoint stays|<em>about the same</em>", vo: "brk", trans: "none",
    cam: [{ at: "again", box: "lanebox", z: 1.05, fy: 1010, ease: 0 }],
    circles: [{ at: "again", box: "brk", dur: 0.5 }] },
  { id: "oil", take: "lanemorph", from: "again", to: "again+0.01", caption: "The ball finds more oil,|so it <em>won't hook early</em>", capSize: 76, vo: "oil", trans: "none",
    cam: [{ at: "again", box: "lanebox", z: 1.05, fy: 1010, ease: 0 }] },
  { id: "menu", take: "moves", from: "tap-stance2-0.3", to: "m21out-done+0.3", caption: "Tap your move,|<em>in or out</em>", vo: "menu", trans: "cut",
    cam: [{ at: "tap-stance2-0.3", box: "menu", z: 1.6, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.5 }
];
