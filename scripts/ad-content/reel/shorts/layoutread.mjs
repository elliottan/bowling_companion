// Backup b02. Reading a layout in the lab, free.
export const name = "short-layoutread";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Getting a ball drilled this week?", tone: "question" }] },
  read: "Look up the layout in Head pin first. It's drawn on the ball, with what it does to length and backend.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "layout", from: "tap-layouts", to: "lab", caption: "Getting a ball|<em>drilled</em>?", vo: "hook", instant: true,
    cam: [{ at: "tap-layouts", box: FULL, z: 1, ease: 0 }] },
  { id: "read", take: "layout", from: "lab", to: "tap-presets-0.1", caption: "Read the layout|<em>first</em>.", vo: "read", trans: "none",
    cam: [{ at: "lab", box: { x: 0, y: 55, w: 390, h: 300 }, z: 1.5, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
