// The layout lab: a drilled ball read for free, the presets with Pro.
export const name = "short-layoutlab";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "What will this layout do?", tone: "question" }] },
  read: "See it drawn on the ball, and what it does to flare, length and backend.",
  pro: "Then try another layout before you drill.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "layout", from: "tap-layouts", to: "lab", caption: "What will|<em>this layout</em> do?", vo: "hook", instant: true,
    cam: [{ at: "tap-layouts", box: FULL, z: 1, ease: 0 }] },
  { id: "read", take: "layout", from: "lab", to: "tap-presets", caption: "Drawn on|<em>the ball</em>.", vo: "read", trans: "none",
    cam: [{ at: "lab", box: { x: 0, y: 55, w: 390, h: 300 }, z: 1.5, ease: 0.6 }] },
  { id: "pro", take: "layout", from: "tap-presets", to: "changed+0.6", caption: "Try one|<em>before you drill</em>.", vo: "pro", trans: "cut",
    cam: [{ at: "tap-presets", box: { x: 0, y: 55, w: 390, h: 600 }, z: 1.15, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
