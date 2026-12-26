// The Live Activity, from the Pro page's pictures.
export const name = "short-liveactivity";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Want your score without opening the app?", tone: "question" }] },
  la: "On the Lock Screen, in the Dynamic Island, and on your Apple Watch. Updated with every ball.",
  pro: "Check it between frames, with your phone locked.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "pro", from: "scrolled-0.4", to: "scrolled", dur: 1.75, caption: "Want your score|<em>without opening</em> the app?", capSize: 72, vo: "hook", instant: true,
    cam: [{ at: "scrolled-0.4", box: { x: 0, y: 290, w: 390, h: 420 }, z: 1.5, ease: 0 }] },
  { id: "la", take: "pro", from: "scrolled", to: "scrolled+0.6", caption: "See your score on|the Lock Screen,|Dynamic Island and|<em>Apple Watch</em>.", capSize: 72, vo: "la", trans: "none",
    cam: [{ at: "scrolled", box: { x: 0, y: 290, w: 390, h: 420 }, z: 1.5, ease: 0 }, { at: "scrolled+0.1", box: { x: 0, y: 290, w: 390, h: 420 }, z: 1.7, ease: 3 }] },
  { id: "pro", take: "pro", from: "scrolled+0.6", to: "scrolled+1", caption: "Check it|<em>between frames</em>.", vo: "pro", trans: "none",
    cam: [{ at: "scrolled+0.6", box: { x: 0, y: 290, w: 390, h: 420 }, z: 1.7, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
