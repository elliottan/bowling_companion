// d59, Sun 27 Dec (Elliot 24 Dec): how quick it is to track a game. A fresh
// game: Strike, a finger slid over the pins left standing, Next, Spare, the
// score adding up, then a line typed once that the next frame on the lane
// opens with for the same ball (ADR-113). Scoring and typing a line are free
// (docs/PRO-LAUNCH.md). The last line is Elliot's own, in place of the usual
// "Head pin. Get the app."; the end card still says Get the app.
export const name = "short-quickscore";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Too lazy to track your scores?", tone: "question" }] },
  easy: "Head pin makes it so easy.",
  strike: "One tap for a strike.",
  slide: "Tap or slide to choose which pins stayed up.",
  spare: "One tap for a spare.",
  adds: "Your score adds up as you go.",
  line: "Set your line once. Your next frame on that lane, with the same ball, starts with it.",
  end: "With Head pin, tracking your scores takes seconds. Try it today."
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
  { id: "hook", take: "quickscore", from: "scorer", to: "scorer+0.02", freeze: "scorer", dur: 2.4, caption: "Too lazy to|<em>track your scores</em>?", vo: "hook", instant: true,
    cam: [{ at: "scorer", box: TOP, z: 1.4, fy: 1210, ease: 0 }] },
  { id: "easy", take: "quickscore", from: "scorer+0.5", to: "strike1-0.2", dur: 2.2, caption: "Headpin makes it|<em>so easy</em>.", vo: "easy", trans: "cut",
    cam: [{ at: "scorer", box: FULL, z: 1.2, ease: 0 }] },
  { id: "strike", take: "quickscore", from: "strike1-0.5", to: "strike1+1.0", dur: 2.4, caption: "One tap|<em>for a strike</em>.", vo: "strike", trans: "cut",
    cam: [{ at: "strike1-0.5", box: TOP, z: 1.4, fy: 1210, ease: 0 }] },
  { id: "slide", take: "quickscore", from: "slide-down-0.3", to: "next2+0.5", dur: 3.6, caption: "Tap or slide to choose|<em>which pins stayed up</em>.", capSize: 72, vo: "slide", trans: "cut",
    cam: [{ at: "slide-down-0.3", box: "deck", z: 1.8, fy: 1240, ease: 0 }] },
  { id: "spare", take: "quickscore", from: "spare2-0.9", to: "spare2+1.0", dur: 2.4, caption: "One tap|<em>for a spare</em>.", vo: "spare", trans: "cut",
    cam: [{ at: "spare2-0.4", box: TOP, z: 1.4, fy: 1210, ease: 0 }] },
  { id: "adds", take: "quickscore", from: "pin10-0.3", to: "end+1.0", freeze: "end+1.0", rate: 1.6, dur: 4.2, caption: "Your score adds up|<em>as you go</em>.", vo: "adds", trans: "cut",
    cam: [{ at: "pin10-0.3", box: TOP, z: 1.4, fy: 1210, ease: 0 }, { at: "end-0.4", box: "sheet", z: 1.6, fy: 1100, ease: 0.6 }] },
  { id: "line", take: "quickscore", from: "tap-target-0.2", to: "carried+1.6", freeze: "carried+1.6", dur: 5.4, caption: "Set your line once.|Your <em>next frame</em> starts with it.", capSize: 60, vo: "line", trans: "cut",
    cam: [{ at: "tap-target-0.2", box: { x: 0, y: 200, w: 390, h: 290 }, z: 1.4, ease: 0 }],
    spots: [{ from: "strike6+0.5", to: "strike6+20", dim: 0.7, boxes: [{ x: 80, y: 218, w: 50, h: 56 }, { x: 212, y: 383, w: 155, h: 80 }] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 3.6 }
];
