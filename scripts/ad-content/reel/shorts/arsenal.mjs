// The catalog and the arsenal: any ball's specs in two taps.
export const name = "short-arsenal";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Can't remember your ball's specs?", tone: "question" }] },
  balls: "Look up any bowling ball.",
  arsenal: "Track it in your arsenal.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  // The hook over a ball's own specs, then the search that finds it, so each
  // line plays over what it says.
  { id: "hook", take: "catalog", from: "ball", to: "ball+0.01", caption: "Can't remember|your <em>ball's specs</em>?", vo: "hook", instant: true,
    cam: [{ at: "ball", box: FULL, z: 1, ease: 0 }] },
  { id: "balls", take: "catalog", from: "tap-search+0.8", to: "ball", caption: "Look up any|<em>bowling ball</em>.", vo: "balls", trans: "flip" },
  { id: "arsenal", take: "arsenal", from: "tap-arsenal+0.35", to: "list+0.6", caption: "Track it in|<em>your arsenal</em>.", vo: "arsenal", trans: "flip" },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
