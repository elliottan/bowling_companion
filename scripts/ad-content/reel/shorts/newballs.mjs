// The catalog, newest releases first.
export const name = "short-newballs";
export const voice = {
  hook: "Shopping for a new ball?",
  list: "The catalog lists the newest first, with every ball's specs.",
  end: "Head pin. Free on iPhone."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "catalog", from: "list", to: "scroll", dur: 1.5, caption: "Shopping for|<em>a new ball</em>?", vo: "hook", instant: true,
    cam: [{ at: "list", box: { x: 0, y: 60, w: 390, h: 360 }, z: 1.5, ease: 0 }] },
  { id: "list", take: "catalog", from: "scroll", to: "scrolled", caption: "Newest first,|<em>with the specs</em>.", vo: "list", trans: "none", kicker: "free",
    cam: [{ at: "scroll", box: { x: 0, y: 60, w: 390, h: 360 }, z: 1.5, ease: 0 }, { at: "scroll+0.2", box: FULL, z: 1, ease: 1 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
