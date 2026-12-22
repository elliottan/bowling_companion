// A leave's strike-ball move: saved as a move off your strike line (free).
export const name = "short-sparemove";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Shoot the ten with your strike ball?", tone: "question" }] },
  move: "Store it as a move, not as boards: twelve left of wherever your strike line is.",
  follows: "Store it once, and it stays tied to your strike line.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "sparemove", from: "tap-ten-0.2", to: "move", caption: "The 10 with your|<em>strike ball</em>?", vo: "hook", instant: true,
    cam: [{ at: "tap-ten-0.2", box: FULL, z: 1, ease: 0 }] },
  { id: "move", take: "sparemove", from: "move", to: "moved+0.6", caption: "Store a <em>move</em>,|not boards.", vo: "move", trans: "none",
    cam: [{ at: "move", box: { x: 0, y: 560, w: 390, h: 200 }, z: 1.9, ease: 0.6 }] },
  { id: "follows", take: "sparemove", from: "tap-save-0.1", to: "saved+1.1", caption: "It follows|<em>your line</em>.", vo: "follows", trans: "cut",
    cam: [{ at: "tap-save-0.1", box: FULL, z: 1, ease: 0 }, { at: "saved", box: { x: 0, y: 180, w: 390, h: 300 }, z: 1.5, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
