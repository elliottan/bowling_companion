// Week 1 d42: thinking of a new ball, look up its specs, then see a layout on the ball. All free.
export const name = "short-newball";
// The end card says what the voice says, with no free talk and no slogan.
// The App Store icon and name over the hook (Elliot, 23 Dec).
export const brandOpen = true;
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Thinking about a new ball?", tone: "question" }] },
  specs: "Look up its specs.",
  layout: "See how a layout looks on the ball.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "catalog", from: "list", to: "scroll", dur: 1.5, caption: "Thinking about|<em>a new ball</em>?", vo: "hook", instant: true,
    cam: [{ at: "list", box: { x: 0, y: 140, w: 390, h: 360 }, z: 1.5, ease: 0 }] },
  { id: "specs", take: "catalog", from: "ball", to: "ball+0.7", freeze: "ball+0.7", caption: "Look up|<em>its specs</em>.", vo: "specs", trans: "cut",
    cam: [{ at: "ball", box: FULL, z: 1, ease: 0 }] },
  { id: "layout", take: "layout", from: "lab", to: "lab+1.2", freeze: "lab+1.2", caption: "See how a layout|<em>looks on the ball</em>.", vo: "layout", trans: "cut",
    cam: [{ at: "lab", box: { x: 0, y: 50, w: 390, h: 420 }, z: 1.6, ease: 0 }],
    spots: [{ from: "lab", to: "lab+4", dim: 0.92, instant: true, boxes: [{ x: 0, y: 40, w: 390, h: 412 }] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
