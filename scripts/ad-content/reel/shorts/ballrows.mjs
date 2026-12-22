// Every ball's row: which ball scores for you (best ball free, the rest Pro).
export const name = "short-ballrows";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Is your new ball scoring worse than your old one?", tone: "question" }] },
  rows: "Head pin reads every ball you've thrown: pocket, carry and strike rate, side by side.",
  pro: "Find the one that strikes most, and throw that one.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "firstball", from: "balls-0.3", to: "balls+0.2", dur: 2.4, caption: "New ball,|<em>worse scores</em>?", vo: "hook", instant: true,
    cam: [{ at: "balls-0.3", box: FULL, z: 1, ease: 0 }] },
  { id: "rows", take: "firstball", from: "balls+0.2", to: "balls+0.9", caption: "Every ball,|<em>side by side</em>.", vo: "rows", trans: "none",
    cam: [{ at: "balls+0.2", box: "balls", z: 1.5, ease: 0.6 }] },
  { id: "pro", take: "firstball", from: "balls+0.9", to: "balls+1.6", caption: "Throw the one|<em>that strikes</em>.", vo: "pro", trans: "none",
    cam: [{ at: "balls+0.9", box: { x: 0, y: 273, w: 390, h: 220 }, z: 1.8, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
