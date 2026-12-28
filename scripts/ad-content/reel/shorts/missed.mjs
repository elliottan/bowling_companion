// Week 1 d07 (round 4 words, Elliot 24 Dec): the same spare missed every
// week. Your leaves and how often you make each (the lowest lit), a line added
// for the 4-7 (made 40%), then the scorer filling that line in before the throw. Leaves
// and spare lines are free (docs/PRO-LAUNCH.md).
export const name = "short-missed";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Missing the same spare every week?", tone: "question" }] },
  see: "See which spares you miss most.",
  set: "Set a line for each one.",
  ready: "Your line is ready before you throw.",
  end: "Head pin. Get the app."
};
// The Gemini voice (Drive root, d07_reel_gemini_zubenelgenubi_v2.wav), cut at
// its pauses. Set REEL_VOICE_D07 to the downloaded file.
export const recorded = process.env.REEL_VOICE_D07 ? {
  file: process.env.REEL_VOICE_D07,
  clips: { hook: [0, 2.05], see: [2.5, 4.5], set: [4.7, 6.55], ready: [7.0, 9.25], end: [9.75, 11.21] }
} : undefined;
// The three leaves made least often (leaves take, at "all"): 40% and two 50%s.
const LOW = [{ x: 256, y: 516, w: 106, h: 96 }, { x: 256, y: 406, w: 106, h: 96 }, { x: 28, y: 516, w: 107, h: 96 }];
const GRID = { x: 12, y: 280, w: 366, h: 340 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "leaves", from: "all", to: "all+0.05", freeze: "all", dur: 2.8, caption: "Missing the same|spare <em>every week</em>?", vo: "hook", instant: true,
    cam: [{ at: "all", box: GRID, z: 1.3, ease: 0 }] },
  { id: "see", take: "leaves", from: "all", to: "all+0.05", freeze: "all", dur: 2.8, caption: "See which spares|<em>you miss most</em>.", vo: "see", trans: "none",
    cam: [{ at: "all", box: GRID, z: 1.3, ease: 0 }],
    spots: [{ from: "all", to: "all+20", dim: 0.88, boxes: LOW }] },
  { id: "set", take: "spareset", from: "tap-4-7-0.3", to: "typed-4-7+0.6", freeze: "typed-4-7+0.6", rate: 1.8, dur: 3.6, caption: "Set a line|<em>for each one</em>.", vo: "set", trans: "cut",
    cam: [{ at: "tap-4-7-0.3", box: FULL, z: 1, ease: 0 }, { at: "pins-4-7", box: { x: 0, y: 380, w: 390, h: 380 }, z: 1.4, ease: 0.5 }] },
  { id: "ready", take: "spareset", from: "slide-down-0.4", to: "filled+0.8", freeze: "filled+0.8", dur: 3.6, caption: "Your line is ready|<em>before you throw</em>.", vo: "ready", trans: "cut",
    cam: [{ at: "slide-down-0.4", box: FULL, z: 1.2, ease: 0 }, { at: "tap-next+0.55", box: "lineset", z: 2.0, ease: 0.4 }],
    spots: [{ from: "tap-next+0.7", to: "filled+20", boxes: "lineset" }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
