// d05, New Year's Day: track every game this year, see your high and low
// games, and watch your average change on the Stats chart. All free.
export const name = "short-average";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: "Track every game you bowl this year.",
  highlow: "See your high and low games.",
  trend: "Watch your average change over time.",
  end: "Head pin. Get the app."
};
// The High and Low pair on the Average card, and the chart under it.
const HIGHLOW = { x: 186, y: 72, w: 188, h: 68 };
// The chart alone, below its metric tabs (Strike there is Pro).
const CHART = { x: 12, y: 254, w: 366, h: 185 };
export const beats = ({ box }) => [
  { id: "hook", take: "histlong", from: "top", to: "end", caption: "Track every game|you bowl <em>this year</em>", vo: "hook", instant: true, rate: 1,
    cam: [{ at: "top", box: { x: 0, y: 40, w: 390, h: 700 }, z: 1.2, ease: 0 }] },
  { id: "highlow", take: "stats", from: "top", to: "top+1.1", caption: "See your <em>high</em>|<em>and low</em> games", vo: "highlow", trans: "whip",
    cam: [{ at: "top", box: box("stats", "average"), z: 1.6, ease: 0 }],
    spots: [{ from: "top", to: "top+1.1", dim: 1, instant: true, boxes: [HIGHLOW] }] },
  { id: "trend", take: "stats", from: "top", to: "top+1.1", caption: "Watch your average|<em>change over time</em>", vo: "trend", trans: "cut",
    cam: [{ at: "top", box: CHART, z: 1.35, ease: 0 }],
    spots: [{ from: "top", to: "top+1.1", dim: 1, instant: true, boxes: [CHART] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
