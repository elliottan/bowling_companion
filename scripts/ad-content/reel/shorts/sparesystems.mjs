// Three spare systems, and saving yours.
export const name = "short-sparesystems";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Missing easy spares? Pick one system and stick to it.", tone: "question" }] },
  s1: "Three six nine, for a righty: feet three, six or nine boards right for the 2, 4 and 7.",
  s2: "Or throw plastic across the lane at the corner pin.",
  s3: "Or your own. Store each line once in Head pin, and it's there every time.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "spares", from: "tap-spares", to: "nudge", caption: "Missing|<em>easy spares</em>?", vo: "hook", instant: true,
    cam: [{ at: "tap-spares", box: FULL, z: 1, ease: 0 }] },
  { id: "s1", take: "spares", from: "nudge", to: "nudge+0.4", caption: "<em>3-6-9</em>:|move your feet.", vo: "s1", trans: "none",
    cam: [{ at: "nudge", box: { x: 0, y: 60, w: 390, h: 420 }, z: 1.35, ease: 0.8 }] },
  { id: "s2", take: "spares", from: "nudge+0.4", to: "tap-ten", caption: "<em>Cross-lane</em>,|with plastic.", vo: "s2", trans: "none",
    cam: [{ at: "nudge+0.4", box: { x: 0, y: 60, w: 390, h: 420 }, z: 1.35, ease: 0 }] },
  { id: "s3", take: "spares", from: "tap-ten", to: "ten-line+0.4", caption: "Or yours,|<em>stored once</em>.", vo: "s3", trans: "none",
    cam: [{ at: "tap-ten", box: "ten-line", z: 1.4, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
