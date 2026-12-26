// Spare conversion by leave, free.
export const name = "short-sparepct";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Under two hundred? Check your spares first.", tone: "question" }] },
  leaves: "Ten pin? You make it sixty nine percent of the time. Every leave gets its own rate, so you know what to practice.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "spares", from: "tap-spares", to: "nudge", caption: "Under 200?|Check <em>your spares</em>.", vo: "hook", instant: true,
    cam: [{ at: "tap-spares", box: FULL, z: 1, ease: 0 }] },
  { id: "leaves", take: "spares", from: "nudge", to: "ten-line+0.4", caption: "You make the 10 pin|69% of <em>the time</em>.", vo: "leaves", trans: "none",
    cam: [{ at: "nudge", box: FULL, z: 1, ease: 0 }, { at: "nudge+0.2", box: { x: 0, y: 125, w: 390, h: 520 }, z: 1.35, ease: 1 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
