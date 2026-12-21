// Spare conversion by leave, free.
export const name = "short-sparepct";
export const voice = {
  hook: "Under two hundred? The number that moves your average most isn't strikes.",
  leaves: "It's spares. Head pin keeps your conversion for every leave, so you know which one to practice.",
  end: "Head pin. Your league night, logged."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "spares", from: "tap-spares", to: "nudge", caption: "Under 200?|It's not <em>your strikes</em>.", vo: "hook", instant: true,
    cam: [{ at: "tap-spares", box: FULL, z: 1, ease: 0 }] },
  { id: "leaves", take: "spares", from: "nudge", to: "ten-line+0.4", caption: "Spares,|<em>leave by leave</em>.", vo: "leaves", trans: "none", kicker: "free",
    cam: [{ at: "nudge", box: FULL, z: 1, ease: 0 }, { at: "nudge+0.2", box: { x: 0, y: 125, w: 390, h: 520 }, z: 1.35, ease: 1 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
