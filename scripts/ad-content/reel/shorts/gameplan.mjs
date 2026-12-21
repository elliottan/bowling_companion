// Game plan (Pro): what you'd average with each ball, here.
export const name = "short-gameplan";
export const voice = {
  hook: { parts: [{ text: "Which ball should you throw here?", tone: "question" }] },
  plan: "Game plan reads every night you've bowled at this house, and says what you'd average with each ball.",
  pro: "It's part of Head pin Pro. One purchase.",
  end: "Head pin. Free on the App Store."
};
export const beats = () => [
  { id: "hook", take: "gameplan", from: "plan-0.6", to: "plan", dur: 1.75, caption: "Which ball,|<em>at this house</em>?", vo: "hook", instant: true, kicker: "pro",
    cam: [{ at: "plan-0.6", box: { x: 0, y: 30, w: 390, h: 320 }, z: 1.45, ease: 0 }] },
  { id: "plan", take: "gameplan", from: "plan", to: "plan+0.6", caption: "What you'd average|<em>with each ball</em>.", capSize: 72, vo: "plan", trans: "none", kicker: "pro",
    cam: [{ at: "plan", box: { x: 0, y: 30, w: 390, h: 320 }, z: 1.45, ease: 0 }, { at: "plan+0.1", box: { x: 0, y: 330, w: 390, h: 300 }, z: 1.55, ease: 1.5 }] },
  { id: "pro", take: "gameplan", from: "plan+0.6", to: "plan+1", caption: "Pro:|<em>US$9.99, once</em>.", vo: "pro", trans: "none", kicker: "pro",
    cam: [{ at: "plan+0.6", box: { x: 0, y: 330, w: 390, h: 300 }, z: 1.55, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
