// Lane notes: write down how a lane plays, there next time (free).
export const name = "short-lanenotes";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Back at this house next week?", tone: "question" }] },
  write: "Write down how the lane played: where it dried up, the move that worked.",
  kept: "It's there the next time you're on that lane.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "lanenotes", from: "tap-notes-0.3", to: "tap-add", caption: "Back at|<em>this house</em>?", vo: "hook", instant: true,
    cam: [{ at: "tap-notes-0.3", box: FULL, z: 1, ease: 0 }] },
  { id: "write", take: "lanenotes", from: "tap-text-0.2", to: "typed+0.3", caption: "Write down|<em>how it played</em>.", vo: "write", trans: "cut",
    cam: [{ at: "tap-text-0.2", box: { x: 0, y: 420, w: 390, h: 400 }, z: 1.45, ease: 0 }] },
  { id: "kept", take: "lanenotes", from: "saved-0.2", to: "saved+1.4", caption: "There|<em>next time</em>.", vo: "kept", trans: "cut",
    cam: [{ at: "saved-0.2", box: { x: 0, y: 40, w: 390, h: 180 }, z: 2.0, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
