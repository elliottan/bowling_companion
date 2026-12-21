// The shot tracer, coming to the iPhone app: from the Pro page's picture.
export const name = "short-tracertease";
export const voice = {
  hook: { parts: [{ text: "What was your ball actually doing?", tone: "question" }] },
  read: "Film one shot from behind. Get your laydown, arrows, breakpoint and speed.",
  soon: "The shot tracer is coming to the Head pin iPhone app. Follow so you see it first.",
  end: "Head pin. On the App Store."
};
export const beats = () => [
  { id: "hook", take: "protracer", from: "scrolled-0.3", to: "scrolled-0.1", dur: 1.75, caption: "Coming to|<em>the iPhone app</em>.", capSize: 72, vo: "hook", instant: true,
    cam: [{ at: "scrolled-0.3", box: { x: 0, y: 60, w: 390, h: 300 }, z: 1.4, ease: 0 }] },
  { id: "read", take: "protracer", from: "scrolled-0.1", to: "scrolled+0.3", caption: "Coming to|<em>the iPhone app</em>.", vo: "read", trans: "none",
    cam: [{ at: "scrolled-0.1", box: { x: 0, y: 60, w: 390, h: 300 }, z: 1.4, ease: 0 }] },
  { id: "soon", take: "protracer", from: "scrolled+0.3", to: "scrolled+0.7", caption: "Coming to|<em>the iPhone app</em>.", vo: "soon", trans: "none",
    cam: [{ at: "scrolled+0.3", box: { x: 0, y: 60, w: 390, h: 300 }, z: 1.4, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
