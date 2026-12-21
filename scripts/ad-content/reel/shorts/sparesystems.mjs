// Three spare systems, and saving yours.
export const name = "short-sparesystems";
export const voice = {
  hook: "Three spare systems. Pick one and stick to it.",
  s1: "Three six nine: same target, feet three, six or nine boards right for the 2, 4 and 7.",
  s2: "Cross lane with plastic: straight at the corner pins, from the other side.",
  s3: "Or your own. Save each line once in Head pin, and it's there every time.",
  end: "Head pin. Your league night, logged."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "spares", from: "tap-spares", to: "nudge", caption: "Three|<em>spare systems</em>.", vo: "hook", instant: true,
    cam: [{ at: "tap-spares", box: FULL, z: 1, ease: 0 }] },
  { id: "s1", take: "spares", from: "nudge", to: "nudge+0.4", caption: "<em>3-6-9</em>:|move your feet.", vo: "s1", trans: "none",
    cam: [{ at: "nudge", box: { x: 0, y: 60, w: 390, h: 420 }, z: 1.35, ease: 0.8 }] },
  { id: "s2", take: "spares", from: "nudge+0.4", to: "tap-ten", caption: "<em>Cross-lane</em>,|with plastic.", vo: "s2", trans: "none",
    cam: [{ at: "nudge+0.4", box: { x: 0, y: 60, w: 390, h: 420 }, z: 1.35, ease: 0 }] },
  { id: "s3", take: "spares", from: "tap-ten", to: "ten-line+0.4", caption: "Or yours,|<em>saved once</em>.", vo: "s3", trans: "none", kicker: "free",
    cam: [{ at: "tap-ten", box: "ten-line", z: 1.4, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
