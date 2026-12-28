// Score first, file later: a game with no setup (free).
export const name = "short-scorefirst";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: "First ball in two minutes, and you haven't set up?",
  go: "Tap start and score. Add the alley, the lanes and the pattern after.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "quickstart", from: "home", to: "tap-go-0.1", caption: "First ball in|<em>two minutes</em>?", vo: "hook", instant: true,
    cam: [{ at: "home", box: FULL, z: 1, ease: 0 }] },
  { id: "go", take: "quickstart", from: "scorer", to: "scored+1.2", caption: "Tap start.|<em>Add the rest after</em>.", vo: "go", trans: "cut",
    cam: [{ at: "scorer", box: FULL, z: 1, ease: 0 }, { at: "scorer+0.2", box: { x: 0, y: 40, w: 390, h: 560 }, z: 1.25, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
