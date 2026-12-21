// The catalog and the arsenal: any ball's specs in two taps.
export const name = "short-arsenal";
export const voice = {
  hook: "Your ball's specs, in two taps.",
  balls: "Hundreds of balls in the catalog.",
  arsenal: "Then keep your whole arsenal.",
  end: "Head pin. Free on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "catalog", from: "tap-search", to: "ball", caption: "Your ball's specs,|<em>in two taps</em>.", vo: "hook", instant: true, kicker: "free",
    cam: [{ at: "tap-search", box: FULL, z: 1, ease: 0 }] },
  { id: "balls", take: "catalog", from: "scroll", to: "scrolled", caption: "Hundreds of <em>balls</em>.", vo: "balls", trans: "flip", kicker: "free" },
  { id: "arsenal", take: "arsenal", from: "tap-arsenal", to: "list+0.6", caption: "Your whole <em>arsenal</em>.", vo: "arsenal", trans: "flip", kicker: "free" },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
