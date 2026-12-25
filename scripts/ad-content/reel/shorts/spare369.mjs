// The 3-6-9 spare system (Elliot 25 Dec): from the 10 pin line, keep your
// target and move only your feet, 3 boards right for the 6 pin, 6 for the 3
// pin. A rule of thumb for straight balls, and the video says so. Each line
// is typed (target 20, feet 36, 33, 30) and seen on the whole lane down to
// the pins, where 0.135.4 lands them on the 10, 6 and 3. Then a game where
// the 6 pin is left fills its line in. Spare lines and the lane view are free
// (docs/PRO-LAUNCH.md); the lane's Pro side column is hidden at capture.
export const name = "short-spare369";
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Missing easy spares?", tone: "question" }] },
  ten: "Start from your ten pin line.",
  feet: "Keep your target, and move only your feet.",
  six: "For the six pin, move your feet three boards right.",
  three: "For the three pin, move them six boards right.",
  lefty: "Lefties, move left instead.",
  thumb: "It's a rule of thumb for straight balls, so adjust if you miss.",
  set: "Set each line once, and it shows up when you leave that pin.",
  end: "Head pin. Get the app."
};
// The Gemini voice (Drive root, spare369_reel_gemini_zubenelgenubi.wav), cut
// at its pauses once it is recorded. REEL_VOICE_SPARE369 + _CLIPS (JSON).
export const recorded = process.env.REEL_VOICE_SPARE369 ? {
  file: process.env.REEL_VOICE_SPARE369,
  clips: JSON.parse(process.env.REEL_VOICE_SPARE369_CLIPS || "{}")
} : undefined;

const SHEET = { x: 0, y: 330, w: 390, h: 330 };
const PINS = { x: 140, y: 30, w: 240, h: 330 };
const lane = (pin) => [{ at: `lane-${pin}-0.2`, box: { x: 0, y: 0, w: 390, h: 844 }, z: 1.15, ease: 0 }, { at: `lane-${pin}+1.2`, box: PINS, z: 1.9, ease: 0.7 }];
export const beats = () => [
  { id: "hook", take: "spare369", from: "sheet-10", to: "sheet-10+0.02", freeze: "sheet-10", dur: 2.6, caption: "Missing|<em>easy spares</em>?", vo: "hook", instant: true,
    cam: [{ at: "sheet-10", box: SHEET, z: 1.5, ease: 0 }] },
  { id: "ten", take: "spare369", from: "lane-10-0.2", to: "lane-10+2.6", freeze: "lane-10+2.6", dur: 3.4, caption: "Start from your|<em>10 pin line</em>.", vo: "ten", trans: "cut", cam: lane(10) },
  { id: "feet", take: "spare369", from: "stance-6-0.3", to: "typed-6+0.5", freeze: "typed-6+0.5", dur: 3.6, caption: "Keep your target,|move only <em>your feet</em>.", capSize: 72, vo: "feet", trans: "cut",
    cam: [{ at: "stance-6-0.3", box: SHEET, z: 1.5, ease: 0 }] },
  { id: "six", take: "spare369", from: "lane-6-0.2", to: "lane-6+2.6", freeze: "lane-6+2.6", dur: 3.8, caption: "For the 6 pin, move your|feet <em>3 boards right</em>.", capSize: 68, vo: "six", trans: "cut", cam: lane(6) },
  { id: "three", take: "spare369", from: "lane-3-0.2", to: "lane-3+2.6", freeze: "lane-3+2.6", dur: 3.8, caption: "For the 3 pin, move them|<em>6 boards right</em>.", capSize: 68, vo: "three", trans: "cut", cam: lane(3) },
  { id: "lefty", take: "spare369", from: "done", to: "done+0.02", freeze: "done", dur: 2.6, caption: "Lefties,|<em>move left</em> instead.", vo: "lefty", trans: "cut",
    cam: [{ at: "done", box: { x: 0, y: 140, w: 390, h: 520 }, z: 1.3, ease: 0 }] },
  { id: "thumb", take: "spare369", from: "done", to: "done+0.02", freeze: "done", dur: 3.6, caption: "A rule of thumb|for straight balls.|<em>Adjust if you miss</em>.", capSize: 64, vo: "thumb", trans: "cut",
    cam: [{ at: "done", box: { x: 0, y: 140, w: 390, h: 520 }, z: 1.3, ease: 0 }] },
  { id: "set", take: "spare369", from: "pin-6-0.3", to: "filled+1.2", freeze: "filled+1.2", dur: 4.4, caption: "Set each line once.|It shows up when|<em>you leave that pin</em>.", capSize: 64, vo: "set", trans: "cut",
    cam: [{ at: "pin-6-0.3", box: { x: 0, y: 0, w: 390, h: 844 }, z: 1.2, ease: 0 }, { at: "tap-next+0.55", box: { x: 150, y: 280, w: 240, h: 220 }, z: 1.7, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
