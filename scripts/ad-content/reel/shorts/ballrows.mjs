// Every ball's row: which ball scores for you (best ball free, the rest Pro).
export const name = "short-ballrows";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Is your new ball scoring worse than your old one?", tone: "question" }] },
  rows: "Put the new one next to the old one: how often each hits the pocket, and how often it carries.",
  pro: "Find the one that strikes most, and throw that one.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "firstball", from: "balls-0.3", to: "balls+0.2", dur: 2.4, caption: "Is your new ball|<em>scoring worse</em>?", vo: "hook", instant: true,
    cam: [{ at: "balls-0.3", box: FULL, z: 1, ease: 0 }] },
  { id: "rows", take: "firstball", from: "balls+0.2", to: "balls+0.9", caption: "Put the new one next|to the <em>old one</em>.", vo: "rows", trans: "none",
    cam: [{ at: "balls+0.2", box: "balls", z: 1.5, ease: 0.6 }] },
  { id: "pro", take: "firstball", from: "balls+0.9", to: "balls+1.6", caption: "Throw the one|<em>that strikes</em>.", vo: "pro", trans: "none",
    cam: [{ at: "balls+0.9", box: { x: 0, y: 290, w: 390, h: 190 }, z: 1.6, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
