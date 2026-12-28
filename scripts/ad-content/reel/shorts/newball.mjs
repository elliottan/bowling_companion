// Week 1 d42: thinking of a new ball, look up its specs, then drag the layout's sliders and watch the ball and its bars change. The sliders are Pro (docs/PRO-LAUNCH.md).
export const name = "short-newball";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Thinking about a new ball?", tone: "question" }] },
  specs: "Look up its specs.",
  layout: "See how a layout looks on the ball.",
  end: "Head pin. Get the app."
};
// The Gemini voice Elliot picked (Drive, d42_reel_gemini_zubenelgenubi.wav),
// cut at its pauses. Set REEL_VOICE_D42 to the downloaded file.
export const recorded = process.env.REEL_VOICE_D42 ? {
  file: process.env.REEL_VOICE_D42,
  clips: { hook: [0, 1.16], specs: [1.6, 2.65], layout: [3.02, 4.78], end: [5.47, 7.38] }
} : undefined;
export const beats = ({ FULL }) => [
  { id: "hook", take: "catalog", from: "list", to: "scroll", dur: 2.25, caption: "Thinking about|<em>a new ball</em>?", vo: "hook", instant: true,
    cam: [{ at: "list", box: { x: 0, y: 40, w: 390, h: 620 }, z: 1.2, fy: 1150, ease: 0 }] },
  { id: "specs", take: "catalog", from: "ball", to: "ball+0.7", freeze: "ball+0.7", dur: 2.25, caption: "Look up|<em>its specs</em>.", vo: "specs", trans: "cut",
    cam: [{ at: "ball", box: { x: 0, y: 40, w: 390, h: 620 }, z: 1.2, fy: 1150, ease: 0 }] },
  { id: "layout", take: "layoutdrag", from: "drill-down-0.9", to: "val-up+0.3", freeze: "val-up+0.3", rate: 1.8, dur: 6.75, caption: "See how a layout|<em>looks on the ball</em>.", vo: "layout", trans: "cut",
    cam: [{ at: "drill-down-0.5", box: { x: 0, y: 40, w: 390, h: 620 }, z: 1.2, fy: 1150, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
