// The lane sandbox: any line over any pattern (reading free, moving it Pro).
export const name = "short-anypattern";
export const voice = {
  hook: "See a line on tonight's pattern before you get to the house.",
  pick: "Pick any pattern from the catalog, and see where a line leaves the oil.",
  pro: "Looking is free. Moving the line is Head pin Pro.",
  end: "Head pin. Free on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "sandbox", from: "lane-0.2", to: "tap-options", caption: "A line,|<em>before you bowl</em>.", vo: "hook", instant: true,
    cam: [{ at: "lane-0.2", box: FULL, z: 1, ease: 0 }] },
  { id: "pick", take: "sandbox", from: "tap-options", to: "wolf+1.2", caption: "Any pattern|<em>from the catalog</em>.", vo: "pick", trans: "none", kicker: "free",
    cam: [{ at: "tap-options", box: FULL, z: 1, ease: 0 }, { at: "wolf", box: { x: 0, y: 60, w: 390, h: 520 }, z: 1.3, ease: 0.6 }] },
  { id: "pro", take: "sandbox", from: "wolf+1.2", to: "wolf+1.5", caption: "Move it|<em>with Pro</em>.", vo: "pro", trans: "none", kicker: "pro",
    cam: [{ at: "wolf+1.2", box: { x: 0, y: 60, w: 390, h: 520 }, z: 1.3, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
