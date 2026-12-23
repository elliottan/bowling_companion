// Week 1 d42: thinking of a new ball, look it up in the catalog, then read a layout. All free.
export const name = "short-newball";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Thinking about a new ball?", tone: "question" }] },
  browse: "Look it up in the ball catalog first.",
  specs: "Every ball has its specs.",
  layout: "Then see a layout drawn on the ball.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "catalog", from: "list", to: "scroll", dur: 1.5, caption: "Thinking about|<em>a new ball</em>?", vo: "hook", instant: true,
    cam: [{ at: "list", box: { x: 0, y: 60, w: 390, h: 360 }, z: 1.5, ease: 0 }] },
  { id: "browse", take: "catalog", from: "scroll", to: "scrolled", caption: "Look it up in the|<em>ball catalog</em> first.", vo: "browse", trans: "none",
    cam: [{ at: "scroll", box: { x: 0, y: 60, w: 390, h: 360 }, z: 1.5, ease: 0 }, { at: "scroll+0.2", box: FULL, z: 1, ease: 1 }] },
  { id: "specs", take: "catalog", from: "tap-ball-0.1", to: "ball+0.7", freeze: "ball+0.7", caption: "Every ball has|<em>its specs</em>.", vo: "specs", trans: "cut",
    cam: [{ at: "tap-ball-0.1", box: FULL, z: 1, ease: 0 }] },
  { id: "layout", take: "layout", from: "lab", to: "tap-presets-0.1", caption: "Then see a layout|<em>drawn on the ball</em>.", vo: "layout", trans: "cut",
    cam: [{ at: "lab", box: { x: 0, y: 55, w: 390, h: 300 }, z: 2.1, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
