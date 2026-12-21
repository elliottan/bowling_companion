// The Live Activity, from the Pro page's pictures.
export const name = "short-liveactivity";
export const voice = {
  hook: "Your score, without opening the app.",
  la: "On the Lock Screen, in the Dynamic Island, and on your Apple Watch. Updated with every ball.",
  pro: "It's part of Head pin Pro: one purchase, no subscription.",
  end: "Head pin. Free on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "pro", from: "scrolled-0.4", to: "scrolled", dur: 1.75, caption: "Your score,|<em>without opening</em> the app.", capSize: 72, vo: "hook", instant: true, kicker: "pro",
    cam: [{ at: "scrolled-0.4", box: { x: 0, y: 290, w: 390, h: 420 }, z: 1.5, ease: 0 }] },
  { id: "la", take: "pro", from: "scrolled", to: "scrolled+0.6", caption: "Lock Screen, Dynamic Island,|<em>Apple Watch</em>.", capSize: 72, vo: "la", trans: "none", kicker: "pro",
    cam: [{ at: "scrolled", box: { x: 0, y: 290, w: 390, h: 420 }, z: 1.5, ease: 0 }, { at: "scrolled+0.1", box: { x: 0, y: 290, w: 390, h: 420 }, z: 1.7, ease: 3 }] },
  { id: "pro", take: "pro", from: "scrolled+0.6", to: "scrolled+1", caption: "Pay once.|<em>Yours for good.</em>", vo: "pro", trans: "none", kicker: "pro",
    cam: [{ at: "scrolled+0.6", box: { x: 0, y: 290, w: 390, h: 420 }, z: 1.7, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
