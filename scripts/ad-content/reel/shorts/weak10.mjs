// The weak 10: why it stands, the move for a ball that rolls out early, and
// the spare that is already set.
export const name = "short-weak10";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Ten pin again?", tone: "question" }] },
  flat: "Six slid in front of the ten? Your ball came in flat.",
  move: "Try more angle. Feet two boards left, eyes one.",
  spare: "And your ten pin line is already set.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ box, boxesOf, WIDE }) => [
  { id: "hook", take: "game", from: "ten", to: "ten+0.2", dur: 1.75, caption: "10 pin|<em>again</em>?", vo: "hook", instant: true,
    cam: [{ at: "ten", box: "deck", z: 1.85, ease: 0 }],
    circles: [{ at: "ten+0.05", box: "ten", dur: 0.4 }] },
  { id: "flat", take: "game", from: "ten+0.2", to: "tap-next", caption: "The 6 slid in front?|<em>You came in flat.</em>", capSize: 72, vo: "flat", trans: "none",
    cam: [{ at: "ten+0.2", box: "deck", z: 1.85, ease: 0 }, { at: "ten+0.25", box: "ten", z: 2.6, ease: 1.6 }] },
  { id: "move", take: "game", from: "carry+1.45", to: "moved+0.35", caption: "Try more angle:|<em>feet 2, eyes 1</em>.", capSize: 76, vo: "move", trans: "cut",
    cam: [{ at: "carry+1.45", box: "carry", z: 2.0, ease: 0 },
          { at: "carry+1.5", box: [box("game", "moves", 0), ...boxesOf("game", "moved")], z: 1.55, ease: 0.55 }],
    spots: [{ from: "moved", to: "moved+0.35", boxes: "moved" }] },
  { id: "spare", take: "game", from: "tap-next+0.1", to: "frame9+0.35", caption: "Your 10 pin line|is <em>already set</em>.", vo: "spare", trans: "cut",
    cam: [{ at: "tap-next+0.1", box: "spare-set", z: 2.0, ease: 0 }, { at: "spare-0.4", box: WIDE, z: 1.3, ease: 0.35 }],
    spots: [{ from: "tap-next+0.4", to: "spare-0.45", boxes: "spare-set" }, { from: "spare-0.05", to: "frame9+0.35", boxes: "spare" }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
