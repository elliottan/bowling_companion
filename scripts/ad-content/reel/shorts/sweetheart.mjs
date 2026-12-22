// Sweetheart doubles: a card each, posted side by side (share card, free).
export const name = "short-sweetheart";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Sweetheart doubles tonight?", tone: "question" }] },
  card: "Make a card each when you're done: your game, your strikes, your spares.",
  send: "Post yours, then theirs.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL, WIDE }) => [
  { id: "hook", take: "share2", from: "scorer", to: "tap-share+0.05", dur: 1.9, caption: "Sweetheart|<em>doubles</em> tonight?", vo: "hook", instant: true,
    cam: [{ at: "scorer", box: WIDE, z: 1.35, ease: 0 }, { at: "scorer+0.1", box: WIDE, z: 1.45, ease: 1.4 }] },
  { id: "card", take: "share2", from: "tap-share+0.05", to: "card+0.4", caption: "A card <em>each</em>.", vo: "card", trans: "none",
    cam: [{ at: "tap-share+0.05", box: FULL, z: 1, ease: 0 }, { at: "card-0.4", box: "card", z: 1.55, ease: 0.6 }] },
  { id: "send", take: "share2", from: "card+0.4", to: "card+1.6", dur: 2.4, caption: "Post <em>yours</em>.|Then theirs.", vo: "send", trans: "none",
    cam: [{ at: "card+0.4", box: "card", z: 1.55, ease: 0 }, { at: "card+0.5", box: "card", z: 1.4, ease: 1.8 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
