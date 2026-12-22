// In the pocket and no strike: pocket % is free, carry % is Pro.
export const name = "short-pocketcarry";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "In the pocket, and still no strike?", tone: "question" }] },
  pocket: "Head pin counts how often you hit the pocket.",
  carry: "And how often those pocket hits strike. Good pocket percentage, but low carry? Try a different ball or line.",
  end: "Head pin. Get it on the App Store."
};

export const beats = ({ FULL }) => [
  { id: "hook", take: "firstball", from: "top", to: "card", dur: 1.9, caption: "In the pocket,|<em>no strike</em>?", vo: "hook", instant: true,
    cam: [{ at: "top", box: FULL, z: 1, ease: 0 }] },
  { id: "pocket", take: "firstball", from: "card", to: "card+0.6", caption: "Pocket %:|<em>how often you hit it</em>.", vo: "pocket", trans: "none",
    cam: [{ at: "card", box: { x: 12, y: 450, w: 130, h: 90 }, z: 1.9, ease: 0.6 }],
    spots: [{ from: "card", to: "card+20", dim: 0.97, boxes: [{ x: 14, y: 452, w: 120, h: 86 }] }] },
  { id: "carry", take: "firstball", from: "card+0.6", to: "card+1.3", caption: "Carry %:|<em>how often it strikes</em>.", vo: "carry", trans: "none",
    cam: [{ at: "card+0.6", box: { x: 0, y: 440, w: 390, h: 120 }, z: 1.6, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
