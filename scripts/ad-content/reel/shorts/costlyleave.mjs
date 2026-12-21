// The leave that costs you most: spare % by leave, ranked (free).
export const name = "short-costlyleave";
export const voice = {
  hook: { parts: [{ text: "Which makeable spare costs you the most?", tone: "question" }] },
  ranked: "Head pin keeps your spare percentage for every leave you've had.",
  ten: "Here it's the ten: left thirty seven times, missed eight. That's the one to practice.",
  end: "Head pin. Free on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "leaves", from: "top", to: "spares+0.6", caption: "Which spare|<em>costs you most</em>?", vo: "hook", instant: true,
    cam: [{ at: "top", box: FULL, z: 1, ease: 0 }, { at: "spares", box: "spares", z: 1.3, ease: 0.6 }] },
  { id: "ranked", take: "leaves", from: "tap-all-0.2", to: "tap-ten-0.2", caption: "Every leave,|<em>with your %</em>.", vo: "ranked", trans: "cut", kicker: "free",
    cam: [{ at: "tap-all-0.2", box: FULL, z: 1, ease: 0 }, { at: "all", box: { x: 0, y: 120, w: 390, h: 420 }, z: 1.35, ease: 0.8 }] },
  { id: "ten", take: "leaves", from: "tap-ten-0.2", to: "ten+1.4", caption: "Your one|<em>to practice</em>.", vo: "ten", trans: "cut", kicker: "free",
    cam: [{ at: "tap-ten-0.2", box: FULL, z: 1, ease: 0 }, { at: "ten", box: { x: 0, y: 380, w: 390, h: 300 }, z: 1.6, ease: 0.7 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
