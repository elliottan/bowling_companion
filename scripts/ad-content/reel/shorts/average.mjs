// New year, new average: the average, and every game kept.
export const name = "short-average";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "New year." }, { text: "Do you know your real average?", tone: "question" }], gap: 0.25 },
  games: "Head pin keeps every game you bowl.",
  avg: "Your average, your high game, and how many games you've bowled.",
  end: "Head pin. Get the app."
};
export const beats = ({ box }) => [
  { id: "hook", take: "stats", from: "top", to: "top+1.1", dur: 1.75, caption: "Do you know your|<em>real average</em>?", vo: "hook", instant: true,
    cam: [{ at: "top", box: box("stats", "average"), z: 1.45, ease: 0 }, { at: "top+0.05", box: box("stats", "average"), z: 1.7, ease: 1.7 }],
    spots: [{ from: "top", to: "top+1.1", dim: 1, instant: true, boxes: [box("stats", "average")] }] },
  { id: "games", take: "history", from: "list", to: "list+0.9", caption: "See every game|<em>you've bowled</em>.", vo: "games", trans: "whip" },
  { id: "avg", take: "stats", from: "top", to: "top+1.1", caption: "See your average,|high game and games|<em>bowled</em>.", vo: "avg", trans: "cut",
    cam: [{ at: "top", box: box("stats", "average"), z: 1.6, ease: 0 }],
    spots: [{ from: "top", to: "top+1.1", dim: 1, instant: true, boxes: [box("stats", "average")] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
