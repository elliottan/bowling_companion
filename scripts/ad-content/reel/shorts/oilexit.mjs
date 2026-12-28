// Week 2 d09 (round 4 words, Elliot 24 Dec): where the oil is tonight.
// High Street V2 (a common house pattern) is looked up, its oil chart shown,
// then a line in the visualizer and where it leaves the oil (the Exit label,
// Elliot: talk about the exit point). Patterns and the lane view are free;
// moving the line there is Pro, so the side column is hidden at capture.
export const name = "short-oilexit";
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "Where's the oil tonight?", tone: "question" }] },
  look: "Look up any pattern and see its oil.",
  exit: "Then see where your line leaves the oil.",
  end: "Head pin. Get the app."
};
export const recorded = process.env.REEL_VOICE_D09 ? {
  file: process.env.REEL_VOICE_D09,
  clips: JSON.parse(process.env.REEL_VOICE_D09_CLIPS || "{}")
} : undefined;

export const beats = ({ FULL }) => [
  { id: "hook", take: "highstreet", from: "sheet+0.6", to: "sheet+0.62", freeze: "sheet+0.6", dur: 2.6, caption: "Where's the oil|<em>tonight</em>?", vo: "hook", instant: true,
    cam: [{ at: "sheet", box: { x: 12, y: 258, w: 366, h: 440 }, z: 1.4, ease: 0 }] },
  { id: "look", take: "highstreet", from: "tap-search-0.2", to: "sheet+1.6", freeze: "sheet+1.6", dur: 4.2, caption: "Look up any pattern|and <em>see its oil</em>.", vo: "look", trans: "cut",
    cam: [{ at: "tap-search-0.2", box: FULL, z: 1.2, ease: 0 }] },
  { id: "exit", take: "highstreet", from: "lane-0.3", to: "lane+1.8", freeze: "lane+1.8", dur: 5.4, caption: "See where your line|<em>leaves the oil</em>.", vo: "exit", trans: "cut",
    cam: [{ at: "lane-0.3", box: FULL, z: 1.2, ease: 0 }, { at: "lane+0.6", box: { x: 150, y: 170, w: 220, h: 120 }, z: 2.2, ease: 0.6 }],
    spots: [{ from: "lane+0.6", to: "lane+20", dim: 0.75, boxes: [{ x: 180, y: 200, w: 190, h: 60 }] }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.6 }
];
