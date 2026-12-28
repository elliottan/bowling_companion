// Strike on strike: after a strike, how often the next one comes (Pro).
export const name = "short-strikeonstrike";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: "After a strike, how often do you get the next one?", // a wh-question falls, so no lift
  stat: "Head pin counts it: strike on strike, and your longest run.",
  read: "You strike forty two percent of the time, but only twenty two percent after a strike? That's where your doubles go.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "firstball", from: "top", to: "card", dur: 2.4, caption: "How often do you|strike <em>after a</em>|<em>strike</em>?", vo: "hook", instant: true,
    cam: [{ at: "top", box: FULL, z: 1, ease: 0 }] },
  { id: "stat", take: "firstball", from: "card", to: "card+0.6", caption: "See how often you|strike <em>after a</em>|<em>strike</em>.", vo: "stat", trans: "none",
    cam: [{ at: "card", box: { x: 0, y: 520, w: 390, h: 100 }, z: 1.9, ease: 0.6 }] },
  { id: "read", take: "firstball", from: "card+0.6", to: "card+1.3", caption: "That's where your|<em>doubles</em> go.", vo: "read", trans: "none",
    cam: [{ at: "card+0.6", box: "card", z: 1.6, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
