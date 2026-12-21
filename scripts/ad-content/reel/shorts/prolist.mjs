// Everything Pro unlocks, scrolled past on the Pro page.
export const name = "short-prolist";
export const voice = {
  hook: "Everything Head pin Pro adds, in thirty seconds.",
  list: "Move your line on the lane. Try layouts before you drill. Which leaves each ball costs you. Your score on the Lock Screen and your watch.",
  price: "One purchase. No subscription. Everything you've already recorded, read deeper.",
  end: "Head pin. Free on the App Store, with Pro inside."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "pro", from: "pro-0.3", to: "pro+0.3", dur: 2.0, caption: "Everything|<em>Pro</em> adds.", vo: "hook", instant: true, kicker: "pro",
    cam: [{ at: "pro-0.3", box: FULL, z: 1, ease: 0 }] },
  { id: "list", take: "pro", from: "pro+0.3", to: "scrolled-0.9", caption: "Deeper reads of|<em>what you record</em>.", capSize: 72, vo: "list", trans: "none", kicker: "pro",
    cam: [{ at: "pro+0.3", box: FULL, z: 1, ease: 0 }] },
  { id: "price", take: "pro", from: "scrolled-0.4", to: "scrolled", caption: "One purchase.|<em>No subscription.</em>", vo: "price", trans: "none", kicker: "pro",
    cam: [{ at: "scrolled-0.4", box: FULL, z: 1, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
