// History as a calendar: every night, every game, reopened (free).
export const name = "short-calendar";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get it on the App Store", note: "For iPhone" };

export const voice = {
  hook: { parts: [{ text: "Which night was your best this season?", tone: "question" }] },
  month: "Every night you bowled, on a calendar, with its average.",
  night: "Tap one, and the whole night opens: every game you bowled.",
  end: "Head pin. Get it on the App Store."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "calendar", from: "list-0.4", to: "month", caption: "Your best night|<em>this season</em>?", vo: "hook", instant: true,
    cam: [{ at: "list-0.4", box: FULL, z: 1, ease: 0 }] },
  { id: "month", take: "calendar", from: "month", to: "tap-day+0.6", caption: "Every night,|<em>on a calendar</em>.", vo: "month", trans: "none",
    cam: [{ at: "month", box: "month", z: 1.6, ease: 0.6 }] },
  { id: "night", take: "calendar", from: "tap-night-0.2", to: "night+1.4", caption: "Every game,|<em>every night</em>.", vo: "night", trans: "cut",
    cam: [{ at: "tap-night-0.2", box: { x: 0, y: 0, w: 390, h: 330 }, z: 1.5, ease: 0 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
