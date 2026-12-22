// Community: send us your night's card.
export const name = "short-sendyours";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Best game of the season so far?", tone: "question" }] },
  card: "Make the card in Head pin, and send it to your team.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL, WIDE }) => [
  { id: "hook", take: "share", from: "scorer", to: "tap-share+0.05", dur: 1.75, caption: "Best game of|<em>the season</em> so far?", vo: "hook", instant: true,
    cam: [{ at: "scorer", box: WIDE, z: 1.35, ease: 0 }] },
  { id: "card", take: "share", from: "tap-share+0.05", to: "card+1.6", caption: "Send it to|<em>your team</em>.", vo: "card", trans: "none",
    cam: [{ at: "tap-share+0.05", box: FULL, z: 1, ease: 0 }, { at: "card-0.4", box: "card", z: 1.55, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
