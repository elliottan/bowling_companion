// Spare conversion by leave, free.
export const name = "short-sparepct";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Under two hundred? Check your spares first.", tone: "question" }] },
  leaves: "Head pin keeps your rate for every leave, so you know which one to practice.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "spares", from: "tap-spares", to: "nudge", caption: "Under 200?|Check <em>your spares</em>.", vo: "hook", instant: true,
    cam: [{ at: "tap-spares", box: FULL, z: 1, ease: 0 }] },
  { id: "leaves", take: "spares", from: "nudge", to: "ten-line+0.4", caption: "Every leave,|<em>its own rate</em>.", vo: "leaves", trans: "none",
    cam: [{ at: "nudge", box: FULL, z: 1, ease: 0 }, { at: "nudge+0.2", box: { x: 0, y: 125, w: 390, h: 520 }, z: 1.35, ease: 1 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
