// The leave that costs you most: spare % by leave, ranked (free).
export const name = "short-costlyleave";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Which spare do you miss the most?", tone: "question" }] },
  ranked: "Head pin keeps your spare percentage for every leave you've had.",
  ten: "Here it's the ten pin. You've missed it more than any other, so that's the one to practice.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "leaves", from: "top", to: "spares+0.6", caption: "Which spare|<em>do you miss most</em>?", vo: "hook", instant: true,
    cam: [{ at: "top", box: FULL, z: 1, ease: 0 }, { at: "spares", box: "spares", z: 1.3, ease: 0.6 }] },
  { id: "ranked", take: "leaves", from: "tap-all+0.5", to: "tap-ten-0.2", caption: "Every leave,|<em>with your %</em>.", vo: "ranked", trans: "cut",
    cam: [{ at: "tap-all+0.5", box: { x: 0, y: 120, w: 390, h: 420 }, z: 1.35, ease: 0 }] },
  { id: "ten", take: "leaves", from: "tap-ten-0.2", to: "ten+1.4", caption: "Your one|<em>to practice</em>.", vo: "ten", trans: "cut",
    cam: [{ at: "tap-ten-0.2", box: FULL, z: 1, ease: 0 }, { at: "ten", box: { x: 0, y: 380, w: 390, h: 300 }, z: 1.6, ease: 0.7 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
