// Seven weeks into the second half: three free numbers to check.
export const name = "short-sevenweeks";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: "Average stuck since the break? Check these three numbers.",
  avg: "Your average, and which way it's going.",
  pocket: "How often you hit the pocket.",
  spares: "And your spares, leave by leave.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "leaves", from: "top-0.6", to: "top", dur: 2.6, caption: "Average stuck|<em>since the break</em>?", vo: "hook", instant: true,
    cam: [{ at: "top-0.6", box: FULL, z: 1, ease: 0 }] },
  { id: "avg", take: "leaves", from: "top", to: "top+0.4", caption: "1. Which way your|<em>average</em> is going.", vo: "avg", trans: "none", freeze: "top",
    cam: [{ at: "top", box: { x: 0, y: 60, w: 390, h: 380 }, z: 1.4, ease: 0.6 }],
    spots: [{ from: "top", to: "top+20", dim: 0.92, boxes: [{ x: 8, y: 85, w: 374, h: 325 }] }] },
  { id: "pocket", take: "firstball", from: "card", to: "card+0.5", caption: "2. How often you|hit the <em>pocket</em>.", vo: "pocket", trans: "cut",
    cam: [{ at: "card", box: { x: 12, y: 450, w: 130, h: 90 }, z: 1.9, ease: 0 }],
    spots: [{ from: "card", to: "card+20", dim: 0.92, instant: true, boxes: [{ x: 14, y: 452, w: 120, h: 86 }] }] },
  { id: "spares", take: "leaves", from: "spares", to: "spares+0.8", caption: "3. Which spares you|make <em>and miss</em>.", vo: "spares", trans: "cut",
    cam: [{ at: "spares", box: "spares", z: 1.3, ease: 0 }],
    spots: [{ from: "spares", to: "spares+20", dim: 0.92, instant: true, boxes: "spares" }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
