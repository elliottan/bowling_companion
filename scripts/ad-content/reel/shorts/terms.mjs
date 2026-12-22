// Bowling terms, in the app's guides (free).
export const name = "short-terms";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Know what a Brooklyn is?", tone: "question" }] },
  guide: "Head pin's guide has the words league bowlers use, each with a picture of the hit.",
  brooklyn: "A Brooklyn crosses to the other side of the head pin. Right handers hit the one and two.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "guides", from: "list-0.3", to: "tap-terms", caption: "Know what a|<em>Brooklyn</em> is?", vo: "hook", instant: true,
    cam: [{ at: "list-0.3", box: FULL, z: 1, ease: 0 }] },
  { id: "guide", take: "guides", from: "tap-terms-0.1", to: "terms+1.2", caption: "Every term,|<em>with a picture</em>.", vo: "guide", trans: "none",
    cam: [{ at: "tap-terms-0.1", box: FULL, z: 1, ease: 0 }, { at: "terms", box: { x: 0, y: 160, w: 390, h: 420 }, z: 1.35, ease: 0.6 }] },
  { id: "brooklyn", take: "guides", from: "brooklyn", to: "brooklyn+1.6", caption: "The <em>1 and 2</em>,|for a righty.", vo: "brooklyn", trans: "cut",
    cam: [{ at: "brooklyn", box: "brooklyn", z: 1.5, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
