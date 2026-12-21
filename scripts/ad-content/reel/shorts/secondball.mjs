// What does your second ball average? Pro's reads, and what Pro costs.
export const name = "short-secondball";
export const voice = {
  hook: { parts: [{ text: "What does your second ball actually do for you?", tone: "question" }] },
  rows: "Head pin Pro reads every ball: pocket, carry, strike rate and first ball count.",
  pro: "Plus the game on your Lock Screen and Watch, and the lab and the sandbox to move things around. One purchase, nine ninety nine.",
  end: "Head pin. No subscription."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "firstball", from: "balls-0.2", to: "balls+0.2", dur: 2.4, caption: "Your <em>second ball</em>,|by the numbers?", vo: "hook", instant: true, kicker: "pro",
    cam: [{ at: "balls-0.2", box: { x: 0, y: 273, w: 390, h: 475 }, z: 1.3, ease: 0 }] },
  { id: "rows", take: "firstball", from: "balls+0.2", to: "balls+1.2", caption: "Every ball,|<em>read</em>.", vo: "rows", trans: "none", kicker: "pro",
    cam: [{ at: "balls+0.2", box: { x: 0, y: 330, w: 390, h: 150 }, z: 2.0, ease: 0.6 }] },
  { id: "pro", take: "pro", from: "pro", to: "scrolled+0.6", caption: "One purchase.|<em>US$9.99</em>.", vo: "pro", trans: "cut", kicker: "pro",
    cam: [{ at: "pro", box: FULL, z: 1, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
