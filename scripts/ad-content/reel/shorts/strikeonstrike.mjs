// Strike on strike: after a strike, how often the next one comes (Pro).
export const name = "short-strikeonstrike";
export const voice = {
  hook: { parts: [{ text: "After a strike, how often do you get the next one?", tone: "question" }] },
  stat: "Head pin Pro counts it: strike on strike, and your longest run.",
  read: "Fifty percent strikes overall, but thirty one after a strike? Your doubles are slipping away on the next ball.",
  end: "Head pin. Pro is one purchase, no subscription."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "firstball", from: "top", to: "card", dur: 2.4, caption: "After a strike,|<em>the next one</em>?", vo: "hook", instant: true,
    cam: [{ at: "top", box: FULL, z: 1, ease: 0 }] },
  { id: "stat", take: "firstball", from: "card", to: "card+0.6", caption: "Strike|<em>on strike</em>.", vo: "stat", trans: "none", kicker: "pro",
    cam: [{ at: "card", box: { x: 12, y: 530, w: 366, h: 78 }, z: 2.4, ease: 0.6 }] },
  { id: "read", take: "firstball", from: "card+0.6", to: "card+1.3", caption: "Where your|<em>doubles</em> go.", vo: "read", trans: "none", kicker: "pro",
    cam: [{ at: "card+0.6", box: "card", z: 2.0, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
