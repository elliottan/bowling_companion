// The catalog, newest releases first.
export const name = "short-newballs";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Shopping for a new ball?", tone: "question" }] },
  list: "Head pin lists the newest balls first, with every ball's specs.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "catalog", from: "list", to: "scroll", dur: 1.5, caption: "Shopping for|<em>a new ball</em>?", vo: "hook", instant: true,
    cam: [{ at: "list", box: { x: 0, y: 60, w: 390, h: 360 }, z: 1.5, ease: 0 }] },
  { id: "list", take: "catalog", from: "scroll", to: "scrolled", caption: "See the newest balls|first, <em>with specs</em>.", vo: "list", trans: "none",
    cam: [{ at: "scroll", box: { x: 0, y: 60, w: 390, h: 360 }, z: 1.5, ease: 0 }, { at: "scroll+0.2", box: FULL, z: 1, ease: 1 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
