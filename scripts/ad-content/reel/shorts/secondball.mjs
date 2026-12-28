// Which of your balls strikes more on lane 8: pick the house, then the lane.
export const name = "short-secondball";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: "Which of your balls actually strikes more on lane eight?", // a wh-question falls, so no lift
  pick: "Pick your house, then lane eight.",
  rows: "Every ball shows how often it struck there.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "firstball", from: "balls-0.2", to: "balls+0.2", dur: 2.4, caption: "Which ball strikes|more on <em>lane 8</em>?", vo: "hook", instant: true,
    cam: [{ at: "balls-0.2", box: { x: 0, y: 273, w: 390, h: 475 }, z: 1.3, ease: 0 }] },
  { id: "pick", take: "lanefilter", from: "tap-filters", to: "picked+0.4", caption: "Pick your house,|then <em>lane 8</em>.", vo: "pick", trans: "flip",
    cam: [{ at: "tap-filters", box: FULL, z: 1, ease: 0 }, { at: "alley", box: { x: 0, y: 380, w: 390, h: 464 }, z: 1.35, ease: 0.6 }] },
  { id: "rows", take: "lanefilter", from: "chips", to: "balls+1.4", caption: "See how often each|ball strikes <em>there</em>.", vo: "rows", trans: "none",
    cam: [{ at: "chips", box: FULL, z: 1, ease: 0 }, { at: "balls", box: "balls", z: 1.5, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
