// Picking a spare ball: why plastic.
export const name = "short-spareball";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Which ball for spares?", tone: "question" }] },
  plastic: "Plastic barely reacts to the oil, so it goes where you aim.",
  line: "Pick your spare ball once, and it's set for every spare.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "catalog", from: "list", to: "scrolled", caption: "Which ball|for <em>spares</em>?", vo: "hook", instant: true,
    cam: [{ at: "list", box: FULL, z: 1, ease: 0 }] },
  { id: "plastic", take: "plastic", from: "results-1.6", to: "results+1.4", caption: "Plastic goes|<em>where you aim</em>.", vo: "plastic", trans: "cut",
    cam: [{ at: "tap-search", box: FULL, z: 1, ease: 0 }, { at: "results", box: { x: 0, y: 250, w: 390, h: 380 }, z: 1.4, ease: 0.6 }] },
  { id: "line", take: "spares", from: "tap-spares", to: "ten-line+0.4", caption: "Set it once|for <em>every spare</em>.", vo: "line", trans: "flip",
    cam: [{ at: "tap-spares", box: FULL, z: 1, ease: 0 }, { at: "tap-ten", box: "ten-line", z: 1.4, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
