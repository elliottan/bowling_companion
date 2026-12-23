// Backup b01. Game plan's free read: your best ball at this house.
export const name = "short-bestball";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Back at a house you've bowled before?", tone: "question" }] },
  best: "Game plan looks at your nights at this house. Your Phaze would average about one eighty six here.",
  pro: "And what every other ball in your bag would average.",
  end: "Head pin. Get the app."
};
export const beats = () => [
  { id: "hook", take: "gameplan", from: "plan-0.6", to: "plan", dur: 2.2, caption: "Bowled|<em>here before</em>?", vo: "hook", instant: true,
    cam: [{ at: "plan-0.6", box: { x: 0, y: 60, w: 390, h: 320 }, z: 1.45, ease: 0 }] },
  { id: "best", take: "gameplan", from: "plan", to: "plan+0.6", caption: "See your best ball|<em>at this house</em>.", vo: "best", trans: "none",
    cam: [{ at: "plan", box: { x: 0, y: 60, w: 390, h: 320 }, z: 1.45, ease: 0 }] },
  { id: "pro", take: "gameplan", from: "plan+0.6", to: "plan+1", caption: "And what every ball|<em>in your bag</em> averages.", vo: "pro", trans: "none",
    cam: [{ at: "plan+0.6", box: { x: 0, y: 60, w: 390, h: 320 }, z: 1.45, ease: 0 }, { at: "plan+0.7", box: { x: 0, y: 330, w: 390, h: 300 }, z: 1.55, ease: 1.5 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
