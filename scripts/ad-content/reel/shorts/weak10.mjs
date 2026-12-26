// d06: 10 pin again? Find out how many times you leave it, and how often you
// pick it up, on the 10 pin's own sheet in Stats. All free.
export const name = "short-weak10";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Ten pin again?", tone: "question" }] },
  leave: "Find out how many you actually leave.",
  pick: "Know how often you pick it up.",
  end: "Head pin. Get the app."
};
// The 10 pin's sheet: its pins and numbers, the times left, the make rate.
const SHEET = { x: 16, y: 478, w: 350, h: 176 };
const LEFT = { x: 216, y: 596, w: 148, h: 42 };
const MADE = { x: 216, y: 494, w: 148, h: 54 };
export const beats = ({ FULL }) => [
  { id: "hook", take: "game", from: "ten", to: "ten+0.2", dur: 1.25, caption: "10 pin|<em>again</em>?", vo: "hook", instant: true,
    cam: [{ at: "ten", box: FULL, z: 1.2, ease: 0 }],
    circles: [{ at: "ten+0.05", box: "ten", dur: 0.4 }] },
  { id: "leave", take: "leaves", from: "tap-ten-0.6", to: "ten", caption: "Find out how many|you <em>actually leave</em>", vo: "leave", trans: "cut",
    cam: [{ at: "tap-ten-0.6", box: "tap-ten", z: 1.3, ease: 0 }, { at: "tap-ten+0.35", box: SHEET, z: 1.8, ease: 0.5 }],
    spots: [{ from: "tap-ten+0.8", to: "ten+3", dim: 0.95, boxes: [LEFT] }] },
  { id: "pick", take: "leaves", from: "ten", to: "ten+1.2", rate: 1, caption: "Know how often|you <em>pick it up</em>", vo: "pick", trans: "none",
    cam: [{ at: "ten", box: SHEET, z: 1.8, ease: 0 }],
    spots: [{ from: "ten", to: "ten+3", dim: 0.95, instant: true, boxes: [MADE] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
