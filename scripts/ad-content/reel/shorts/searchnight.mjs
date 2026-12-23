// One search box: a ball, a pattern, a night at any house (free).
export const name = "short-searchnight";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: "Where did you bowl on Shark this season?", // a wh-question falls, so no lift
  type: "Type Shark. You get every night you bowled on it, and the pattern itself.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "search", from: "tap-search-0.4", to: "empty+0.3", dur: 2.2, caption: "Where did you|<em>bowl on Shark</em>?", vo: "hook", instant: true,
    cam: [{ at: "tap-search-0.4", box: FULL, z: 1, ease: 0 }] },
  { id: "type", take: "search", from: "empty+0.3", to: "results+1.3", caption: "Type Shark to see|every night you|bowled <em>on it</em>.", vo: "type", trans: "none",
    cam: [{ at: "empty+0.3", box: FULL, z: 1, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
