// d07: forget where to stand for spares? Set your spare line once, and it
// shows up the next time you leave that spare. Free.
export const name = "short-spareline";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Forget where to stand for spares?", tone: "question" }] },
  set: "Set your spare line.",
  next: "It shows up the next time you leave it.",
  end: "Head pin. Get the app."
};
// The ball and line the spare opens with, as one box.
const SET = { x: 206, y: 318, w: 167, h: 150 };
export const beats = ({ FULL, WIDE }) => [
  { id: "hook", take: "game", from: "ten-0.25", to: "ten+0.3", caption: "Forget where to|stand for <em>spares</em>?", vo: "hook", instant: true,
    cam: [{ at: "ten-0.25", box: FULL, z: 1.2, ease: 0 }],
    circles: [{ at: "ten-0.05", box: "ten", dur: 0.4 }] },
  { id: "set", take: "spares", from: "tap-ten+0.6", to: "ten-line+0.4", caption: "Set your|<em>spare line</em>", vo: "set", trans: "cut",
    cam: [{ at: "tap-ten+0.6", box: "ten-line", z: 1.4, ease: 0 }],
    // The Spare lines banner above the sheet stays dark.
    spots: [{ from: "tap-ten+0.6", to: "ten-line+1", dim: 0.95, instant: true, rim: false, boxes: "ten-line" }] },
  { id: "next", take: "game", from: "ten-0.3", to: "spare-0.3", caption: "It shows up the next|time you <em>leave it</em>", capSize: 76, vo: "next", trans: "cut",
    cam: [{ at: "ten-0.3", box: FULL, z: 1.2, ease: 0 },
          { at: "tap-next+0.1", box: SET, z: 2.0, ease: 0.3 }],
    spots: [{ from: "tap-next+0.4", to: "spare+1", boxes: [SET] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
