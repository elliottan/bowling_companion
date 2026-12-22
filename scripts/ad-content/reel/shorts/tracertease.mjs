// The shot tracer, coming to the iPhone app: from the Pro page's picture.
export const name = "short-tracertease";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "What was your ball actually doing?", tone: "question" }] },
  read: "Film one shot from behind. Get your laydown, arrows, breakpoint and speed.",
  soon: "The shot tracer is coming to the Head pin iPhone app.",
  end: "Head pin. Get it on the App Store."
};
const CARD = { x: 12, y: 290, w: 366, h: 292 };
const ROWS = { x: 12, y: 395, w: 366, h: 180 };
export const beats = () => [
  { id: "hook", take: "protracer", from: "scrolled", to: "scrolled+0.05", dur: 1.75, caption: "What was your ball|<em>actually doing</em>?", capSize: 72, vo: "hook", instant: true,
    cam: [{ at: "scrolled", box: CARD, z: 1.3, ease: 0 }, { at: "scrolled+0.01", box: CARD, z: 1.42, ease: 1.75 }],
    spots: [{ from: "scrolled", to: "scrolled+20", dim: 0.97, instant: true, boxes: CARD }] },
  { id: "read", take: "protracer", from: "scrolled+0.05", to: "scrolled+0.3", caption: "Laydown, arrows,|<em>breakpoint, speed</em>.", capSize: 72, vo: "read", trans: "none",
    cam: [{ at: "scrolled+0.05", box: CARD, z: 1.42, ease: 0 }, { at: "scrolled+0.06", box: ROWS, z: 1.6, ease: 1.2 }],
    spots: [{ from: "scrolled+0.05", to: "scrolled+20", dim: 0.97, instant: true, boxes: CARD }] },
  { id: "soon", take: "protracer", from: "scrolled+0.3", to: "scrolled+0.7", caption: "Coming to|<em>the iPhone app</em>.", capSize: 72, vo: "soon", trans: "none",
    cam: [{ at: "scrolled+0.3", box: ROWS, z: 1.6, ease: 0 }, { at: "scrolled+0.31", box: CARD, z: 1.3, ease: 1.5 }],
    spots: [{ from: "scrolled+0.3", to: "scrolled+20", dim: 0.97, instant: true, boxes: CARD }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
