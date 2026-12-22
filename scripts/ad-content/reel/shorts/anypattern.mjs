// The lane sandbox: any line over any pattern (reading free, moving it Pro).
export const name = "short-anypattern";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Bowling a pattern you've never seen? See your line on it before you get to the house.", tone: "question" }] },
  pick: "Pick any pattern from the catalog, and see where a line leaves the oil.",
  pro: "Then move the line and see what changes.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "sandbox", from: "lane-0.2", to: "tap-options", caption: "Never bowled|<em>this pattern</em>?", vo: "hook", instant: true,
    cam: [{ at: "lane-0.2", box: FULL, z: 1, ease: 0 }] },
  { id: "pick", take: "sandbox", from: "tap-options", to: "wolf+1.2", caption: "Any pattern|<em>from the catalog</em>.", vo: "pick", trans: "none",
    cam: [{ at: "tap-options", box: FULL, z: 1, ease: 0 }, { at: "wolf", box: { x: 0, y: 60, w: 390, h: 520 }, z: 1.3, ease: 0.6 }] },
  { id: "pro", take: "sandbox", from: "wolf+1.2", to: "wolf+1.5", caption: "Move it,|<em>see what changes</em>.", vo: "pro", trans: "none",
    cam: [{ at: "wolf+1.2", box: { x: 0, y: 60, w: 390, h: 520 }, z: 1.3, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
