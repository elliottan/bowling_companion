// Community: send us your night's card.
export const name = "short-sendyours";
export const voice = {
  hook: { parts: [{ text: "Best night of the season so far?", tone: "question" }] },
  card: "Make the card in Head pin, free, and send it to us. We'll share the best ones.",
  end: "Head pin, on iPhone."
};
export const beats = ({ FULL, WIDE }) => [
  { id: "hook", take: "share", from: "scorer", to: "tap-share+0.05", dur: 1.75, caption: "Best night|<em>this season</em>?", vo: "hook", instant: true,
    cam: [{ at: "scorer", box: WIDE, z: 1.35, ease: 0 }] },
  { id: "card", take: "share", from: "tap-share+0.05", to: "card+1.6", caption: "Send us|<em>your card</em>.", vo: "card", trans: "none", kicker: "free",
    cam: [{ at: "tap-share+0.05", box: FULL, z: 1, ease: 0 }, { at: "card-0.4", box: "card", z: 1.55, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
