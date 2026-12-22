// The second half's first night: what to log.
export const name = "short-nightone";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: "Second half starts this week. Log night one.",
  ball: "Log the ball you're throwing.",
  line: "Then where you stand, and where you look.",
  carry: "Next week, you start with what worked.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ box, FULL, WIDE }) => [
  { id: "hook", take: "game", from: 0.1, to: "ball-1.05", caption: "Second half?|<em>Log night one</em>.", vo: "hook", instant: true,
    cam: [{ at: 0.1, box: WIDE, z: 1.35, ease: 0 }, { at: 0.2, box: FULL, z: 1, ease: 0.9 }] },
  { id: "ball", take: "game", from: "ball-1.05", to: "tap-pick+0.4", freeze: "tap-pick+0.03", caption: "Log <em>your ball</em>.", vo: "ball", trans: "none",
    cam: [{ at: "ball-1.05", box: FULL, z: 1.025, ease: 0 }, { at: "ball-0.35", box: "ball", z: 2.1, ease: 0.5 }, { at: "tap-ball-0.12", box: "picker", z: 1.12, ease: 0.28 }],
    spots: [{ from: "ball+0.1", to: "tap-ball+0.15", boxes: "ball" }, { from: "pick", to: "tap-pick+0.4", boxes: "pick" }] },
  { id: "line", take: "game", from: "tap-pick+0.45", to: "tap-eye-0.3", caption: "And <em>your line</em>.", vo: "line", trans: "cut",
    cam: [{ at: "tap-pick+0.45", box: FULL, z: 1, ease: 0 }, { at: "tap-stance", box: "intended", z: 2.3, ease: 0.45 }] },
  { id: "carry", take: "game", from: "carry", to: "carry+1.45", caption: "Next week, start|with <em>what worked</em>.", vo: "carry", trans: "cut",
    cam: [{ at: "carry", box: box("game", "frame8"), z: 2.4, ease: 0 }, { at: "carry+0.08", box: "carry", z: 2.15, ease: 0.7 }],
    spots: [{ from: "carry+0.7", to: "carry+1.45", boxes: "carry" }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
