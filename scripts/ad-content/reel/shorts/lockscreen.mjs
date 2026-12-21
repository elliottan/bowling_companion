// Live Activity, a second cut: between frames, glance down (Pro).
export const name = "short-lockscreen";
export const voice = {
  hook: "Phone in your pocket between frames?",
  la: "With Head pin Pro, the game sits on your Lock Screen and in the Dynamic Island, updated with every ball.",
  end: "Head pin. Pro is one purchase, no subscription."
};
export const beats = () => [
  { id: "hook", take: "pro", from: "scrolled-0.4", to: "scrolled", dur: 1.9, caption: "Phone in your|<em>pocket</em>?", vo: "hook", instant: true, kicker: "pro",
    cam: [{ at: "scrolled-0.4", box: { x: 0, y: 290, w: 390, h: 420 }, z: 1.4, ease: 0 }] },
  { id: "la", take: "pro", from: "scrolled", to: "scrolled+0.9", caption: "Your game,|<em>at a glance</em>.", vo: "la", trans: "none", kicker: "pro",
    cam: [{ at: "scrolled", box: { x: 0, y: 290, w: 390, h: 420 }, z: 1.4, ease: 0 }, { at: "scrolled+0.1", box: { x: 0, y: 350, w: 390, h: 400 }, z: 1.75, ease: 3 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
