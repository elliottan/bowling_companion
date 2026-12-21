// Seven weeks into the second half: three free numbers to check.
export const name = "short-sevenweeks";
export const voice = {
  hook: "Seven weeks into the second half. Three numbers to check, all free.",
  avg: "Your average, and which way it's going.",
  pocket: "How often you hit the pocket.",
  spares: "And your spares, leave by leave.",
  end: "Head pin. Free on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "leaves", from: "top-0.6", to: "top", dur: 2.6, caption: "Seven weeks in:|<em>three numbers</em>.", vo: "hook", instant: true,
    cam: [{ at: "top-0.6", box: FULL, z: 1, ease: 0 }] },
  { id: "avg", take: "leaves", from: "top", to: "top+0.4", caption: "1. Your|<em>average trend</em>.", vo: "avg", trans: "none", kicker: "free",
    cam: [{ at: "top", box: { x: 0, y: 60, w: 390, h: 380 }, z: 1.4, ease: 0.6 }] },
  { id: "pocket", take: "firstball", from: "card", to: "card+0.5", caption: "2. Your|<em>pocket %</em>.", vo: "pocket", trans: "cut", kicker: "free",
    cam: [{ at: "card", box: { x: 12, y: 450, w: 130, h: 90 }, z: 2.4, ease: 0 }] },
  { id: "spares", take: "leaves", from: "spares", to: "spares+0.8", caption: "3. Spares,|<em>leave by leave</em>.", vo: "spares", trans: "cut", kicker: "free",
    cam: [{ at: "spares", box: "spares", z: 1.3, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
