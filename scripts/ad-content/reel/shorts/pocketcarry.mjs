// In the pocket and no strike: pocket % is free, carry % is Pro.
export const name = "short-pocketcarry";
export const voice = {
  hook: { parts: [{ text: "In the pocket, and still no strike?", tone: "question" }] },
  pocket: "Head pin counts how often you hit the pocket. That's free.",
  carry: "With Pro, it shows how often those pocket hits carry. Ninety two percent in the pocket, but only fifty five percent of those carried. The problem isn't your line.",
  end: "Head pin. Pro is one purchase, no subscription."
};

export const beats = ({ FULL }) => [
  { id: "hook", take: "firstball", from: "top", to: "card", dur: 1.9, caption: "In the pocket,|<em>no strike</em>?", vo: "hook", instant: true,
    cam: [{ at: "top", box: FULL, z: 1, ease: 0 }] },
  { id: "pocket", take: "firstball", from: "card", to: "card+0.6", caption: "Pocket %:|<em>how often you hit it</em>.", vo: "pocket", trans: "none", kicker: "free",
    cam: [{ at: "card", box: { x: 12, y: 450, w: 130, h: 90 }, z: 1.9, ease: 0.6 }],
    spots: [{ from: "card", to: "card+20", dim: 0.92, boxes: [{ x: 14, y: 452, w: 120, h: 86 }] }] },
  { id: "carry", take: "firstball", from: "card+0.6", to: "card+1.3", caption: "Carry %:|<em>how often it strikes</em>.", vo: "carry", trans: "none", kicker: "pro",
    cam: [{ at: "card+0.6", box: { x: 0, y: 440, w: 390, h: 120 }, z: 1.6, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
