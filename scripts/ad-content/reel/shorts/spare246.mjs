// The 2-4-6 spare system (Elliot 24 Dec): from the 10 pin line, keep your
// feet and move only the target, 2 boards for the 6 pin, 4 for the 3 pin.
// Each line is typed and seen on the lane, then a game where the 6 pin is
// left fills its line in. Spare lines and the lane view are free
// (docs/PRO-LAUNCH.md); moving the line on the lane is Pro, so the lane's
// side column is hidden at capture. The lane is cropped to the arrows: the
// view keeps the laydown fixed, so its pin end overstates a target move.
export const name = "short-spare246";
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Missing easy spares?", tone: "question" }] },
  ten: "Start from your ten pin line.",
  feet: "Keep your feet there, and move only your target.",
  six: "For the six pin, move your target two boards left.",
  three: "For the three pin, move it four boards left.",
  lefty: "Lefties, move right instead.",
  set: "Set each line once, and it shows up when you leave that pin.",
  end: "Head pin. Get the app."
};
// The Gemini voice (Drive root, spare246_reel_gemini_zubenelgenubi.wav), cut
// at its pauses once it is recorded. REEL_VOICE_SPARE246 + _CLIPS (JSON).
export const recorded = process.env.REEL_VOICE_SPARE246 ? {
  file: process.env.REEL_VOICE_SPARE246,
  clips: JSON.parse(process.env.REEL_VOICE_SPARE246_CLIPS || "{}")
} : undefined;

const ARROWS = { x: 0, y: 540, w: 390, h: 304 };
const SHEET = { x: 0, y: 330, w: 390, h: 330 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "spare246", from: "sheet-10", to: "sheet-10+0.02", freeze: "sheet-10", dur: 2.6, caption: "Missing|<em>easy spares</em>?", vo: "hook", instant: true,
    cam: [{ at: "sheet-10", box: SHEET, z: 1.5, ease: 0 }] },
  { id: "ten", take: "spare246", from: "lane-10-0.2", to: "lane-10+1.6", freeze: "lane-10+1.6", dur: 3.0, caption: "Start from your|<em>10 pin line</em>.", vo: "ten", trans: "cut",
    cam: [{ at: "lane-10-0.2", box: ARROWS, z: 2.0, ease: 0 }] },
  { id: "feet", take: "spare246", from: "target-6-0.3", to: "typed-6+0.5", freeze: "typed-6+0.5", dur: 3.6, caption: "Keep your feet there,|move only <em>your target</em>.", capSize: 72, vo: "feet", trans: "cut",
    cam: [{ at: "target-6-0.3", box: SHEET, z: 1.5, ease: 0 }] },
  { id: "six", take: "spare246", from: "lane-6-0.2", to: "lane-6+1.6", freeze: "lane-6+1.6", dur: 3.6, caption: "For the 6 pin, move|your target <em>2 boards left</em>.", capSize: 68, vo: "six", trans: "cut",
    cam: [{ at: "lane-6-0.2", box: ARROWS, z: 2.0, ease: 0 }] },
  { id: "three", take: "spare246", from: "lane-3-0.2", to: "lane-3+1.6", freeze: "lane-3+1.6", dur: 3.4, caption: "For the 3 pin,|move it <em>4 boards left</em>.", capSize: 72, vo: "three", trans: "cut",
    cam: [{ at: "lane-3-0.2", box: ARROWS, z: 2.0, ease: 0 }] },
  { id: "lefty", take: "spare246", from: "done", to: "done+0.02", freeze: "done", dur: 2.6, caption: "Lefties,|<em>move right</em> instead.", vo: "lefty", trans: "cut",
    cam: [{ at: "done", box: { x: 0, y: 140, w: 390, h: 520 }, z: 1.3, ease: 0 }] },
  { id: "set", take: "spare246", from: "pin-6-0.3", to: "filled+1.2", freeze: "filled+1.2", dur: 4.4, caption: "Set each line once.|It <em>shows up for you</em>.", capSize: 72, vo: "set", trans: "cut",
    cam: [{ at: "pin-6-0.3", box: FULL, z: 1.2, ease: 0 }, { at: "tap-next+0.55", box: { x: 150, y: 280, w: 240, h: 220 }, z: 1.7, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
