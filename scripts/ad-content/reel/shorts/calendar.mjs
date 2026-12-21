// History as a calendar: every night, every game, reopened (free).
export const name = "short-calendar";
export const voice = {
  hook: { parts: [{ text: "Which night was your best this season?", tone: "question" }] },
  month: "Every night you bowled, on a calendar, with its average.",
  night: "Tap one, and the whole night opens: every game, frame by frame.",
  end: "Head pin. Your league nights, kept."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "calendar", from: "list-0.4", to: "month", caption: "Your best night|<em>this season</em>?", vo: "hook", instant: true,
    cam: [{ at: "list-0.4", box: FULL, z: 1, ease: 0 }] },
  { id: "month", take: "calendar", from: "month", to: "tap-day+0.6", caption: "Every night,|<em>on a calendar</em>.", vo: "month", trans: "none", kicker: "free",
    cam: [{ at: "month", box: "month", z: 1.6, ease: 0.6 }] },
  { id: "night", take: "calendar", from: "tap-night-0.2", to: "night+1.4", caption: "Every game,|<em>frame by frame</em>.", vo: "night", trans: "cut", kicker: "free",
    cam: [{ at: "tap-night-0.2", box: FULL, z: 1, ease: 0 }, { at: "night", box: { x: 0, y: 0, w: 390, h: 400 }, z: 1.5, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
