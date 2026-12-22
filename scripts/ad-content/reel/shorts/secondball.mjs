// What does your second ball average? Pro's reads, and what Pro costs.
export const name = "short-secondball";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "What does your second ball actually do for you?", tone: "question" }] },
  rows: "Head pin reads every ball: pocket, carry, strike rate and first ball count. See which one earns its spot in your bag.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "firstball", from: "balls-0.2", to: "balls+0.2", dur: 2.4, caption: "Your <em>second ball</em>,|by the numbers?", vo: "hook", instant: true,
    cam: [{ at: "balls-0.2", box: { x: 0, y: 273, w: 390, h: 475 }, z: 1.3, ease: 0 }] },
  { id: "rows", take: "firstball", from: "balls+0.2", to: "balls+1.2", caption: "Every ball,|<em>read</em>.", vo: "rows", trans: "none",
    cam: [{ at: "balls+0.2", box: { x: 0, y: 330, w: 390, h: 150 }, z: 2.0, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
