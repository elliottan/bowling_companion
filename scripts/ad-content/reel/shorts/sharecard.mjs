// The night's share card.
export const name = "short-sharecard";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Bowled a big game?", tone: "question" }] },
  card: "Your game, on one card.",
  send: "Send it to your team.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL, WIDE }) => [
  { id: "hook", take: "share", from: "scorer", to: "tap-share+0.05", dur: 1.75, caption: "Bowled a|<em>big game</em>?", vo: "hook", instant: true,
    cam: [{ at: "scorer", box: WIDE, z: 1.35, ease: 0 }, { at: "scorer+0.1", box: WIDE, z: 1.45, ease: 1.4 }] },
  { id: "card", take: "share", from: "tap-share+0.05", to: "card+0.4", caption: "Your game,|<em>on one card</em>.", vo: "card", trans: "none",
    cam: [{ at: "tap-share+0.05", box: FULL, z: 1, ease: 0 }, { at: "card-0.4", box: "card", z: 1.55, ease: 0.6 }] },
  { id: "send", take: "share", from: "card+0.4", to: "card+1.6", dur: 2.5, caption: "Send it to <em>your team</em>.", vo: "send", trans: "none",
    cam: [{ at: "card+0.4", box: "card", z: 1.55, ease: 0 }, { at: "card+0.5", box: "card", z: 1.4, ease: 1.8 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
