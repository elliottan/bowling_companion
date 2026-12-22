// Game plan (Pro): what you'd average with each ball, here.
export const name = "short-gameplan";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Which ball should you throw here?", tone: "question" }] },
  plan: "Game plan reads every night you've bowled at this house, and says what you'd average with each ball.",
  pro: "Check it before you pick a ball.",
  end: "Head pin. Get it on the App Store."
};
export const beats = () => [
  { id: "hook", take: "gameplan", from: "plan-0.6", to: "plan", dur: 1.75, caption: "Which ball,|<em>at this house</em>?", vo: "hook", instant: true,
    cam: [{ at: "plan-0.6", box: { x: 0, y: 30, w: 390, h: 320 }, z: 1.45, ease: 0 }] },
  { id: "plan", take: "gameplan", from: "plan", to: "plan+0.6", caption: "What you'd average|<em>with each ball</em>.", capSize: 72, vo: "plan", trans: "none",
    cam: [{ at: "plan", box: { x: 0, y: 30, w: 390, h: 320 }, z: 1.45, ease: 0 }, { at: "plan+0.1", box: { x: 0, y: 330, w: 390, h: 300 }, z: 1.55, ease: 1.5 }] },
  { id: "pro", take: "gameplan", from: "plan+0.6", to: "plan+1", caption: "Check it|<em>before you pick</em>.", vo: "pro", trans: "none",
    cam: [{ at: "plan+0.6", box: { x: 0, y: 330, w: 390, h: 300 }, z: 1.55, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
