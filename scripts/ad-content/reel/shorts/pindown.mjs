// What a pin-down layout changes, shown in the layout lab.
export const name = "short-pindown";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: "What does a pin down layout change?",
  before: "Start with a benchmark: forty five by four and a half by forty five.",
  after: "Pin down, seventy by four and a half by seventy, goes longer and turns smoother.",
  end: "Head pin. Get it on the App Store."
};
export const beats = () => [
  { id: "hook", take: "layout", from: "lab-0.4", to: "lab", dur: 1.75, caption: "What does|<em>pin-down</em> change?", vo: "hook", instant: true,
    cam: [{ at: "lab-0.4", box: { x: 0, y: 55, w: 390, h: 300 }, z: 1.5, ease: 0 }] },
  { id: "before", take: "layout", from: "lab", to: "tap-presets", caption: "Benchmark:|<em>45 x 4 1/2 x 45</em>.", vo: "before", trans: "none",
    cam: [{ at: "lab", box: { x: 0, y: 55, w: 390, h: 420 }, z: 1.3, ease: 0.5 }] },
  { id: "after", take: "layout", from: "tap-preset", to: "changed+0.6", caption: "Pin down:|<em>longer, smoother</em>.", vo: "after", trans: "cut",
    cam: [{ at: "tap-preset", box: { x: 0, y: 55, w: 390, h: 420 }, z: 1.3, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
