// Live Activity, a second cut: between frames, glance down (Pro).
export const name = "short-lockscreen";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Phone in your pocket between frames?", tone: "question" }] },
  la: "Head pin puts the game on your Lock Screen and in the Dynamic Island, updated with every ball.",
  end: "Head pin. Get the app."
};
export const beats = () => [
  { id: "hook", take: "pro", from: "scrolled-0.4", to: "scrolled", dur: 1.9, caption: "Phone in your|<em>pocket</em>?", vo: "hook", instant: true,
    cam: [{ at: "scrolled-0.4", box: { x: 0, y: 340, w: 390, h: 380 }, z: 1.55, ease: 0 }] },
  { id: "la", take: "pro", from: "scrolled", to: "scrolled+0.9", caption: "See your game|without unlocking|<em>your phone</em>.", vo: "la", trans: "none",
    cam: [{ at: "scrolled", box: { x: 0, y: 340, w: 390, h: 380 }, z: 1.55, ease: 0 }, { at: "scrolled+0.1", box: { x: 0, y: 350, w: 390, h: 400 }, z: 1.75, ease: 3 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
