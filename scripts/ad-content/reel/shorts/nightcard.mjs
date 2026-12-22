// Backup b05. The night's share card, a second cut.
export const name = "short-nightcard";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: "Your team asks what you shot.",
  card: "Send them your game: strikes and spares, on one card.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL, WIDE }) => [
  { id: "hook", take: "share2", from: "scorer", to: "tap-share+0.05", dur: 1.9, caption: "\"What'd|<em>you shoot</em>?\"", vo: "hook", instant: true,
    cam: [{ at: "scorer", box: WIDE, z: 1.35, ease: 0 }] },
  { id: "card", take: "share2", from: "tap-share+0.05", to: "card+1.6", caption: "Your game,|<em>on one card</em>.", vo: "card", trans: "none",
    cam: [{ at: "tap-share+0.05", box: FULL, z: 1, ease: 0 }, { at: "card-0.4", box: "card", z: 1.55, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
