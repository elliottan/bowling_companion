// New year, new average: the average, and every game kept.
export const name = "short-average";
export const voice = {
  hook: "New year, new average.",
  games: "Every game you bowl, kept.",
  avg: "Your average, your high game, every game counted. Free.",
  end: "Head pin. Free on the App Store."
};
export const beats = ({ box }) => [
  { id: "hook", take: "stats", from: "top", to: "top+1.1", dur: 1.75, caption: "New year,|<em>new average</em>.", vo: "hook", instant: true,
    cam: [{ at: "top", box: box("stats", "average"), z: 1.45, ease: 0 }, { at: "top+0.05", box: box("stats", "average"), z: 1.7, ease: 1.7 }],
    spots: [{ from: "top", to: "top+1.1", dim: 1, instant: true, boxes: [box("stats", "average")] }] },
  { id: "games", take: "history", from: "list", to: "list+0.9", caption: "Every game <em>kept</em>.", vo: "games", trans: "whip", kicker: "free" },
  { id: "avg", take: "stats", from: "top", to: "top+1.1", caption: "Average, high,|<em>games bowled</em>.", vo: "avg", trans: "cut", kicker: "free",
    cam: [{ at: "top", box: box("stats", "average"), z: 1.6, ease: 0 }],
    spots: [{ from: "top", to: "top+1.1", dim: 1, instant: true, boxes: [box("stats", "average")] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
