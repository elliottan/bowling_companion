// The catalog and the arsenal: any ball's specs in two taps.
export const name = "short-arsenal";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Can't remember your ball's specs?", tone: "question" }] },
  balls: "Look it up. Over 800 balls.",
  arsenal: "Then add it to your bag.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "catalog", from: "tap-search", to: "ball", caption: "Can't remember|your <em>ball's specs</em>?", vo: "hook", instant: true,
    cam: [{ at: "tap-search", box: FULL, z: 1, ease: 0 }] },
  { id: "balls", take: "catalog", from: "scroll", to: "scrolled", caption: "Over <em>800 balls</em>.", vo: "balls", trans: "flip" },
  { id: "arsenal", take: "arsenal", from: "tap-arsenal", to: "list+0.6", caption: "Add it to <em>your bag</em>.", vo: "arsenal", trans: "flip" },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
