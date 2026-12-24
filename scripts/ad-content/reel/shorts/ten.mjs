// Week 1 d06 (round 4 words, Elliot 24 Dec): the 10 pin. How often you leave
// it and pick it up (the spare line's own page, on the weeks of history), the
// line typed in once, then the scorer filling it in when the 10 is left.
// Spare lines and their numbers are free (docs/PRO-LAUNCH.md).
export const name = "short-ten";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Ten pin again?", tone: "question" }] },
  leave: "Find out how many you actually leave.",
  pick: "Know how often you pick it up.",
  set: "Set your ten pin spare line once.",
  comes: "It comes up by itself when you leave it.",
  never: "Never forget your line again.",
  end: "Head pin. Get the app."
};
// The Gemini voice (Drive root, d06_reel_gemini_zubenelgenubi_v2.wav), cut at
// its pauses. Set REEL_VOICE_D06 to the downloaded file.
export const recorded = process.env.REEL_VOICE_D06 ? {
  file: process.env.REEL_VOICE_D06,
  clips: { hook: [0, 0.88], leave: [1.1, 3.2], pick: [3.54, 5.02], set: [5.3, 7.44], comes: [7.61, 9.38], never: [9.69, 11.02], end: [11.6, 13.11] }
} : undefined;
// On the 10 pin's spare line page (spareset take, frame at sheet-10).
const CARD = { x: 20, y: 410, w: 350, h: 190 };
const LEFT = { x: 216, y: 534, w: 120, h: 46 };
const MADE = { x: 216, y: 436, w: 120, h: 54 };
const LINE = { x: 0, y: 600, w: 390, h: 120 };
// The scorer's line box (game take), as spareline.mjs frames it.
const SET = { x: 206, y: 318, w: 167, h: 150 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "game", from: "ten-0.3", to: "ten+0.3", freeze: "ten+0.3", dur: 2.2, caption: "10 pin|<em>again</em>?", vo: "hook", instant: true,
    cam: [{ at: "ten-0.3", box: FULL, z: 1.2, ease: 0 }],
    circles: [{ at: "ten+0.05", box: "ten", dur: 0.5 }] },
  { id: "leave", take: "spareset", from: "sheet-10-0.06", to: "sheet-10-0.05", freeze: "sheet-10-0.06", dur: 3.0, caption: "Find out how many|you <em>actually leave</em>.", vo: "leave", trans: "cut",
    cam: [{ at: "sheet-10-0.06", box: CARD, z: 1.9, ease: 0 }],
    spots: [{ from: "sheet-10-0.06", to: "sheet-10+20", dim: 0.9, instant: true, boxes: [LEFT] }] },
  { id: "pick", take: "spareset", from: "sheet-10-0.06", to: "sheet-10-0.05", freeze: "sheet-10-0.06", dur: 2.6, caption: "Know how often|you <em>pick it up</em>.", vo: "pick", trans: "none",
    cam: [{ at: "sheet-10-0.06", box: CARD, z: 1.9, ease: 0 }],
    spots: [{ from: "sheet-10-0.06", to: "sheet-10+20", dim: 0.9, instant: true, boxes: [MADE] }] },
  { id: "set", take: "spareset", from: "stance-10-0.2", to: "typed-10+0.6", freeze: "typed-10+0.6", rate: 1.2, dur: 3.2, caption: "Set your 10 pin|<em>spare line once</em>.", vo: "set", trans: "cut",
    cam: [{ at: "stance-10-0.2", box: LINE, z: 1.6, ease: 0 }] },
  { id: "comes", take: "game", from: "ten-0.3", to: "spare-0.3", dur: 3.0, caption: "It comes up by itself|when you <em>leave it</em>.", vo: "comes", trans: "cut",
    cam: [{ at: "ten-0.3", box: FULL, z: 1.2, ease: 0 }, { at: "tap-next+0.55", box: SET, z: 2.0, ease: 0.3 }],
    spots: [{ from: "tap-next+0.7", to: "spare+1", boxes: [SET] }] },
  { id: "never", take: "game", from: "spare-0.3", to: "spare-0.29", freeze: "spare-0.3", dur: 2.6, caption: "Never forget|<em>your line again</em>.", vo: "never", trans: "none",
    cam: [{ at: "spare-0.3", box: SET, z: 2.0, ease: 0 }],
    spots: [{ from: "spare-0.3", to: "spare+1", instant: true, boxes: [SET] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
