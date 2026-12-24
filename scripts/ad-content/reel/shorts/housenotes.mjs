// Week 2 d08 (round 4 words, Elliot 24 Dec): how this house played last
// week. Lane notes start empty, a note is written for Sunset Lanes, then a session there opens
// it from the scorer's session sheet. Lane notes are free (docs/PRO-LAUNCH.md).
export const name = "short-housenotes";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Can't remember how this house played last week?", tone: "question" }] },
  write: "Write a note for each house.",
  there: "It's there the next time you bowl there.",
  end: "Head pin. Get the app."
};
// The Gemini voice (Drive root, d08_reel_gemini_zubenelgenubi_v2.wav), cut at
// its pauses. Set REEL_VOICE_D08 to the downloaded file.
export const recorded = process.env.REEL_VOICE_D08 ? {
  file: process.env.REEL_VOICE_D08,
  clips: { hook: [0, 2.06], write: [2.45, 4.16], there: [4.28, 5.75], end: [6.4, 8.16] }
} : undefined;
export const beats = ({ FULL }) => [
  { id: "hook", take: "lanenotes2", from: "empty", to: "empty+0.02", freeze: "empty", dur: 3.0, caption: "Can't remember|how this house|played <em>last week</em>?", vo: "hook", instant: true,
    cam: [{ at: "empty", box: FULL, z: 1.2, ease: 0 }] },
  { id: "write", take: "lanenotes2", from: "tap-alley-0.2", to: "typed+0.6", freeze: "typed+0.6", rate: 1.6, dur: 3.8, caption: "Write a note|<em>for each house</em>.", vo: "write", trans: "cut",
    cam: [{ at: "tap-alley-0.2", box: { x: 0, y: 330, w: 390, h: 500 }, z: 1.3, ease: 0 }] },
  { id: "there", take: "lanenotes2", from: "tap-lanes-0.4", to: "panel+1.2", freeze: "panel+1.2", dur: 3.8, caption: "It's there the next time|<em>you bowl there</em>.", capSize: 76, vo: "there", trans: "cut",
    cam: [{ at: "tap-lanes-0.4", box: FULL, z: 1.2, ease: 0 }, { at: "tap-lanes+0.5", box: { x: 0, y: 120, w: 390, h: 200 }, z: 1.7, ease: 0.6 }],
    spots: [{ from: "panel", to: "panel+20", dim: 0.8, boxes: [{ x: 12, y: 205, w: 182, h: 82 }] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
