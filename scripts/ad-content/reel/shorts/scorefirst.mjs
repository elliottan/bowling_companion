// Score first, file later: a game with no setup (free).
export const name = "short-scorefirst";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: "Lanes are open and you haven't set anything up?",
  go: "Tap start, and score. The alley, the lanes and the pattern can wait till after.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "quickstart", from: "home", to: "tap-go-0.1", caption: "Nothing|<em>set up</em>?", vo: "hook", instant: true,
    cam: [{ at: "home", box: FULL, z: 1, ease: 0 }] },
  { id: "go", take: "quickstart", from: "scorer", to: "scored+1.2", caption: "Score now,|<em>file it later</em>.", vo: "go", trans: "cut",
    cam: [{ at: "scorer", box: FULL, z: 1, ease: 0 }, { at: "scorer+0.2", box: { x: 0, y: 40, w: 390, h: 560 }, z: 1.25, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
