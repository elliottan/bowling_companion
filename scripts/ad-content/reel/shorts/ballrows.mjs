// Every ball's row: which ball scores for you (best ball free, the rest Pro).
export const name = "short-ballrows";
export const voice = {
  hook: { parts: [{ text: "Is your new ball scoring worse than your old one?", tone: "question" }] },
  rows: "Head pin reads every ball you've thrown: pocket, carry and strike rate, side by side.",
  pro: "Your best ball's row is free. Every other ball is Head pin Pro: one purchase, no subscription.",
  end: "Head pin. Free on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "firstball", from: "balls-0.3", to: "balls+0.2", dur: 2.4, caption: "New ball,|<em>worse scores</em>?", vo: "hook", instant: true,
    cam: [{ at: "balls-0.3", box: FULL, z: 1, ease: 0 }] },
  { id: "rows", take: "firstball", from: "balls+0.2", to: "balls+0.9", caption: "Every ball,|<em>side by side</em>.", vo: "rows", trans: "none", kicker: "pro",
    cam: [{ at: "balls+0.2", box: "balls", z: 1.5, ease: 0.6 }] },
  { id: "pro", take: "firstball", from: "balls+0.9", to: "balls+1.6", caption: "Best ball <em>free</em>.|The rest, <em>Pro</em>.", vo: "pro", trans: "none", kicker: "pro",
    cam: [{ at: "balls+0.9", box: { x: 0, y: 273, w: 390, h: 220 }, z: 1.8, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
