// Backup b01. Game plan's free read: your best ball at this house.
export const name = "short-bestball";
export const voice = {
  hook: { parts: [{ text: "Back at a house you've bowled before?", tone: "question" }] },
  best: "Game plan reads your nights there and says what you'd average with your best ball. That part's free.",
  pro: "Every other ball in your bag is Head pin Pro.",
  end: "Head pin. Free on the App Store."
};
export const beats = () => [
  { id: "hook", take: "gameplan", from: "plan-0.6", to: "plan", dur: 2.2, caption: "Bowled|<em>here before</em>?", vo: "hook", instant: true,
    cam: [{ at: "plan-0.6", box: { x: 0, y: 30, w: 390, h: 320 }, z: 1.45, ease: 0 }] },
  { id: "best", take: "gameplan", from: "plan", to: "plan+0.6", caption: "Your best ball|<em>here</em>.", vo: "best", trans: "none", kicker: "free",
    cam: [{ at: "plan", box: { x: 0, y: 30, w: 390, h: 320 }, z: 1.45, ease: 0 }] },
  { id: "pro", take: "gameplan", from: "plan+0.6", to: "plan+1", caption: "Every ball:|<em>Pro</em>.", vo: "pro", trans: "none", kicker: "pro",
    cam: [{ at: "plan+0.6", box: { x: 0, y: 30, w: 390, h: 320 }, z: 1.45, ease: 0 }, { at: "plan+0.7", box: { x: 0, y: 330, w: 390, h: 300 }, z: 1.55, ease: 1.5 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
