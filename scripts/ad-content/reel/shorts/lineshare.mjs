// Watch the pros, then try a line on a PBA pattern and send it as a card (free).
export const name = "short-lineshare";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: "Watching the pros this weekend?",
  draw: "Pull up a PBA pattern in Head pin, and see where a line leaves the oil.",
  card: "Then send it as a card to the teammate who swears they'd play it straight.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "lineshare", from: "tap-lv-0.3", to: "tap-options", caption: "Watching|<em>the pros</em>?", vo: "hook", instant: true,
    cam: [{ at: "tap-lv-0.3", box: FULL, z: 1, ease: 0 }] },
  { id: "draw", take: "lineshare", from: "tap-options", to: "bear+0.8", caption: "Their pattern,|<em>your lane</em>.", vo: "draw", trans: "none",
    cam: [{ at: "tap-options", box: FULL, z: 1, ease: 0 }, { at: "bear", box: { x: 0, y: 60, w: 390, h: 520 }, z: 1.3, ease: 0.6 }] },
  { id: "card", take: "lineshare", from: "tap-share-0.1", to: "card+1.6", caption: "Send it|<em>as a card</em>.", vo: "card", trans: "cut",
    cam: [{ at: "tap-share-0.1", box: FULL, z: 1, ease: 0 }, { at: "card", box: { x: 0, y: 300, w: 390, h: 480 }, z: 1.35, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
