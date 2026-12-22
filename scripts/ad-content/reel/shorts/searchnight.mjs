// One search box: a ball, a pattern, a night at any house (free).
export const name = "short-searchnight";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Where did you bowl on Shark this season?", tone: "question" }] },
  type: "Type it once. Head pin finds your nights on that pattern, the pattern itself, and balls from the catalog.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "search", from: "tap-search-0.4", to: "empty+0.3", dur: 2.2, caption: "Where did you|<em>bowl on Shark</em>?", vo: "hook", instant: true,
    cam: [{ at: "tap-search-0.4", box: FULL, z: 1, ease: 0 }] },
  { id: "type", take: "search", from: "empty+0.3", to: "results+1.3", caption: "One search.|<em>Nights, patterns, balls</em>.", vo: "type", trans: "none",
    cam: [{ at: "empty+0.3", box: FULL, z: 1, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
