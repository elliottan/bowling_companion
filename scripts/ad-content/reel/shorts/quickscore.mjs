// d59, Sun 27 Dec (Elliot 24 Dec): how quick it is to track a game. A fresh
// game, five frames: Strike, a finger slid over the pins left standing, Next,
// Spare, one pin tapped. Scoring is free (docs/PRO-LAUNCH.md).
export const name = "short-quickscore";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Think tracking your games takes too long?", tone: "question" }] },
  strike: { parts: [{ text: "Strike?", tone: "question" }, { text: "One tap." }], gap: 0.15 },
  slide: { parts: [{ text: "Pins left standing?", tone: "question" }, { text: "Slide your finger across them." }], gap: 0.15 },
  spare: { parts: [{ text: "Picked them up?", tone: "question" }, { text: "Tap Spare." }], gap: 0.15 },
  one: { parts: [{ text: "One pin left?", tone: "question" }, { text: "Just tap it." }], gap: 0.15 },
  adds: "Your score adds up as you go.",
  end: "Head pin. Get the app."
};
// The Gemini voice (Drive root, d59_reel_gemini_zubenelgenubi_v2.wav), cut at
// its pauses once it is recorded. Set REEL_VOICE_D59 to the downloaded file.
export const recorded = process.env.REEL_VOICE_D59 && process.env.REEL_VOICE_D59_CLIPS ? {
  file: process.env.REEL_VOICE_D59,
  clips: JSON.parse(process.env.REEL_VOICE_D59_CLIPS)
} : undefined;
// The score sheet and the pin deck together, the two halves of every shot.
const TOP = { x: 0, y: 95, w: 390, h: 560 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "quickscore", from: "scorer", to: "strike1-0.2", dur: 2.8, caption: "Think tracking your games|<em>takes too long</em>?", capSize: 68, vo: "hook", instant: true,
    cam: [{ at: "scorer", box: TOP, z: 1.4, fy: 1210, ease: 0 }] },
  { id: "strike", take: "quickscore", from: "strike1-0.5", to: "strike1+1.0", dur: 2.6, caption: "Strike?|<em>One tap</em>.", vo: "strike", trans: "cut",
    cam: [{ at: "strike1-0.5", box: TOP, z: 1.4, fy: 1210, ease: 0 }] },
  { id: "slide", take: "quickscore", from: "slide-down-0.3", to: "next2+0.5", dur: 3.6, caption: "Pins left standing?|<em>Slide your finger across them</em>.", vo: "slide", trans: "cut",
    cam: [{ at: "slide-down-0.3", box: "deck", z: 1.8, fy: 1240, ease: 0 }] },
  { id: "spare", take: "quickscore", from: "spare2-0.4", to: "spare2+1.0", dur: 2.6, caption: "Picked them up?|<em>Tap Spare</em>.", vo: "spare", trans: "cut",
    cam: [{ at: "spare2-0.4", box: TOP, z: 1.4, fy: 1210, ease: 0 }] },
  { id: "one", take: "quickscore", from: "pin10-0.4", to: "spare3+0.8", rate: 1.3, dur: 3.0, caption: "One pin left?|<em>Just tap it</em>.", vo: "one", trans: "cut",
    cam: [{ at: "pin10-0.4", box: TOP, z: 1.4, fy: 1210, ease: 0 }] },
  { id: "adds", take: "quickscore", from: "strike4-0.3", to: "end+1.2", freeze: "end+1.2", rate: 1.6, dur: 3.8, caption: "Your score adds up|<em>as you go</em>.", vo: "adds", trans: "cut",
    cam: [{ at: "strike4-0.3", box: TOP, z: 1.4, fy: 1210, ease: 0 }, { at: "end-0.4", box: "sheet", z: 1.6, fy: 1100, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
