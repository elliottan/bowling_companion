// Week 2 d08 (round 4 words, Elliot 24 Dec): how this house played last
// week. Lane notes start empty, a note is written for Sunset Lanes, then a session there opens
// it from the scorer's session sheet, then (v3, Elliot 25 Dec) the list with
// notes for several alleys and lanes. Alley and house both said. Lane notes
// are free (docs/PRO-LAUNCH.md).
export const name = "short-housenotes";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Can't remember how this house played last week?", tone: "question" }] },
  write: "Write a note for each alley and lane.",
  there: "It's there the next time you bowl there.",
  all: "See all your notes, every alley and every lane, in one place.",
  end: "Head pin. Get the app."
};
// The Gemini voice (Drive root, d08_reel_gemini_zubenelgenubi_v3.wav), cut at
// its pauses. Set REEL_VOICE_D08 to the downloaded file.
export const recorded = process.env.REEL_VOICE_D08 ? {
  file: process.env.REEL_VOICE_D08,
  clips: { hook: [0, 1.99], write: [2.38, 4.03], there: [4.54, 6.0], all: [6.7, 10.69], end: [11.15, 12.59] }
} : undefined;
export const beats = ({ FULL }) => [
  { id: "hook", take: "lanenotes3", from: "empty", to: "empty+0.02", freeze: "empty", dur: 3.0, caption: "Can't remember|how this house|played <em>last week</em>?", vo: "hook", instant: true,
    cam: [{ at: "empty", box: FULL, z: 1.2, ease: 0 }] },
  { id: "write", take: "lanenotes3", from: "tap-alley-0.2", to: "typed+0.6", freeze: "typed+0.6", rate: 1.6, dur: 3.8, caption: "Write a note for each|<em>alley and lane</em>.", vo: "write", trans: "cut",
    cam: [{ at: "tap-alley-0.2", box: { x: 0, y: 330, w: 390, h: 500 }, z: 1.3, ease: 0 }] },
  { id: "there", take: "lanenotes3", from: "tap-lanes-0.4", to: "panel+1.2", freeze: "panel+1.2", dur: 3.8, caption: "It's there the next time|<em>you bowl there</em>.", capSize: 76, vo: "there", trans: "cut",
    cam: [{ at: "tap-lanes-0.4", box: FULL, z: 1.2, ease: 0 }, { at: "tap-lanes+0.5", box: { x: 0, y: 120, w: 390, h: 200 }, z: 1.7, ease: 0.6 }],
    spots: [{ from: "panel", to: "panel+20", dim: 0.8, boxes: [{ x: 12, y: 205, w: 182, h: 82 }] }] },
  { id: "all", take: "lanenotes3", from: "tap-notes2-0.1", to: "scrolled+1.0", freeze: "scrolled+1.0", rate: 1.1, dur: 4.6, caption: "Every alley and every lane,|<em>in one place</em>.", capSize: 72, vo: "all", trans: "cut",
    cam: [{ at: "tap-notes2-0.1", box: FULL, z: 1.2, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
