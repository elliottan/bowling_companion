// d01: the launch reel, rewritten in the agreed voice (VOICE doc, 22 Dec 2026):
// plain words to the bowler, no free or Pro talk. The cut is the feature
// reel's (compose.mjs), with its captions and voice replaced.
export const name = "short-d01";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

// Said the way a person says it (voice review, 23 Dec 2026): runs of short
// commands are one breath over several shots, and only the yes or no
// questions lift.
export const voice = {
  hook: { parts: [{ text: "Still guessing your line?", tone: "question" }] },
  all: { flow: [["all", "Head pin keeps every shot."], ["ball", "Pick your ball,"], ["line", "set your line,"], ["lane", "and see it on the lane."]] },
  strike: "Strike!",
  carry: "And your line stays set for the next shot.",
  move: { parts: [{ text: "Going high?", tone: "question" }, { text: "Move two and one, with one tap." }], gap: 0.15 },
  spare: { parts: [{ text: "Ten pin again?", tone: "question" }, { text: "Your spare line's already set." }], gap: 0.15 },
  tenth: "Strike out the tenth.",
  games: { flow: [["games", "It keeps every game,"], ["average", "your average,"], ["arsenal", "your whole bag,"], ["balls", "specs for over eight hundred balls,"], ["oil", "and the oil patterns."]] },
  free: "No account, and it works offline.",
  end: "Head pin. Get the app."
};
export const beats = ({ box, boxesOf, WIDE, FULL }) => [
  // Hook: the line drawn over a PBA pattern's oil, captioned from frame one,
  // the lane filling the frame from the caption down.
  { id: "hook", take: "patterns", from: "tap-try+0.36", to: "tap-try+1.75", dur: 1.75, caption: "Still guessing|<em>your line</em>?", vo: "hook", instant: true,
    cam: [{ at: "tap-try+0.36", box: { x: 0, y: 95, w: 390, h: 605 }, z: 1.42, fy: 1210, ease: 0 },
          { at: "tap-try+0.4", box: { x: 0, y: 95, w: 390, h: 605 }, z: 1.55, fy: 1210, ease: 1.4 }] },
  // Then the scorer, pulled back to the whole phone.
  { id: "all", take: "game", from: 0.1, to: "ball-1.05", caption: "Headpin keeps|<em>every shot</em>.", vo: "all", trans: "flip",
    cam: [{ at: 0.1, box: WIDE, z: 1.35, ease: 0 }, { at: 0.2, box: FULL, z: 1, ease: 0.9 }] },

  // The game, frames 8 to 10. Each beat opens wide enough to see where on the
  // scorer it is, then goes in on the one thing it is about.
  { id: "ball", pad: 0.05, rate: 2.6, take: "game", from: "ball-1.05", to: "tap-pick+0.4", freeze: "tap-pick+0.03", caption: "Pick <em>your ball</em>.", vo: "ball", trans: "none",
    cam: [{ at: "ball-1.05", box: FULL, z: 1.025, ease: 0 },
          { at: "ball-0.35", box: "ball", z: 2.1, ease: 0.5 },
          { at: "tap-ball-0.12", box: "picker", z: 1.12, ease: 0.28 }],
    // The picker closes the instant it is tapped: hold its last frame while
    // the tap's ripple plays, so the row is what the eye ends on.
    spots: [{ from: "ball+0.1", to: "tap-ball+0.15", boxes: "ball" },
            { from: "pick", to: "tap-pick+0.4", boxes: "pick" }] },
  // The line typed in, then the eye beside it lit and tapped.
  { id: "line", pad: 0.05, rate: 2.4, take: "game", from: "tap-pick+0.45", to: "tap-eye+0.1", caption: "Set <em>your line</em>.", vo: "line", trans: "cut",
    cam: [{ at: "tap-pick+0.45", box: FULL, z: 1, ease: 0 }, { at: "tap-stance", box: "intended", z: 2.3, ease: 0.45 }],
    spots: [{ from: "eye", to: "tap-eye+0.1", boxes: "eye" }] },
  // The visualizer opening from that tap, the camera pulling back to the lane.
  { id: "lane", take: "game", from: "tap-eye+0.1", to: "lane-held", caption: "See it <em>on the lane</em>.", vo: "lane", trans: "none",
    cam: [{ at: "tap-eye+0.1", box: "intended", z: 2.36, ease: 0 },
          { at: "tap-eye+0.2", box: { x: 0, y: 95, w: 390, h: 605 }, z: 1.42, fy: 1210, ease: 0.6 }] },
  { id: "strike", rate: 2.2, take: "game", from: "strike-wide", to: "frame8+0.45", caption: "<em>Strike</em>.", vo: "strike", trans: "zoom",
    cam: [{ at: "strike-wide", box: WIDE, z: 1.3, ease: 0 },
          { at: "strike-0.2", box: box("game", "strike", 0), z: 2.2, ease: 0.45 },
          { at: "tap-strike+0.12", box: box("game", "frame8"), z: 2.6, ease: 0.3 }],
    spots: [{ from: "strike+0.1", to: "tap-strike+0.1", boxes: [box("game", "strike", 0)] },
            { from: "tap-strike+0.35", to: "frame8+0.45", boxes: "frame8" }] },
  // From the strike's frame, a pan down and across to the ball and line
  // already filled in for the next shot: no cut, no pulling back.
  { id: "carry", take: "game", from: "carry", to: "carry+1.45", caption: "Your line stays set|<em>for the next shot</em>.", vo: "carry", trans: "none",
    cam: [{ at: "carry", box: box("game", "frame8"), z: 2.66, ease: 0 }, { at: "carry+0.08", box: "carry", z: 2.15, ease: 0.7 }],
    spots: [{ from: "carry+0.7", to: "carry+1.45", boxes: "carry" }] },
  // The same screen as the carry, so no cut: from where that shot ends, an
  // ease back to the moves with the whole line beside them.
  { id: "move", take: "game", from: "carry+1.45", to: "moved+0.35", caption: "Going high?|<em>Move 2 and 1</em>.", vo: "move", trans: "none",
    cam: [{ at: "carry+1.45", box: "carry", z: 2.2, ease: 0 },
          { at: "carry+1.5", box: [box("game", "moves", 0), ...boxesOf("game", "moved")], z: 1.55, ease: 0.55 }],
    circles: [{ at: "moves", box: [box("game", "moves", 0)], dur: 0.5 }],
    spots: [{ from: "moved", to: "moved+0.35", boxes: "moved" }] },
  { id: "spare", take: "game", from: "ten-0.55", to: "frame9+0.35", caption: "10 pin <em>again</em>?|Your spare line is set.", vo: "spare", trans: "cut",
    cam: [{ at: "ten-0.55", box: WIDE, z: 1.3, ease: 0 },
          { at: "ten-0.4", box: "deck", z: 1.85, ease: 0.35 },
          { at: "tap-next+0.1", box: "spare-set", z: 2.0, ease: 0.3 },
          // Then back out to the whole card: the tap and the score it makes, both lit.
          { at: "spare-0.4", box: WIDE, z: 1.3, ease: 0.35 }],
    circles: [{ at: "ten-0.05", box: "ten", dur: 0.4 }],
    spots: [{ from: "tap-next+0.4", to: "spare-0.45", boxes: "spare-set" },
            { from: "spare-0.05", to: "frame9+0.35", boxes: "spare" }] },
  { id: "tenth", take: "game", from: "tenth-0-0.15", to: "frame10+0.5", caption: "Strike out <em>the tenth</em>.", vo: "tenth", trans: "cut",
    // The overview held: Strike and the tenth frame lit while it fills. The
    // third strike ends the game, and the app's "Game 1 is in the books"
    // pushes the card down, so the light follows the frame to where it went.
    cam: [{ at: "tenth-0-0.15", box: WIDE, z: 1.3, ease: 0 }],
    spots: [{ from: "tenth-0-0.05", to: "tap-tenth-2+0.05", boxes: "tenth-0" },
            { from: "tap-tenth-2+0.05", to: "frame10+0.5", boxes: "frame10" }] },
  // Then the rest of what a bowler gets for free, flicked past one screen to a
  // line under one pill. Only screens the free app has: a bowler who installs
  // from this finds every one of them open (ADR-154).
  { id: "games", pad: 0.02, take: "history", from: "list", to: "list+0.9", caption: "Every <em>game</em>.", vo: "games", trans: "whip" },
  // Cut in and out, with the light on from the first frame: a flip or a whip
  // would show the card under it for a moment.
  { id: "average", pad: 0.02, take: "stats", from: "top", to: "top+1.1", caption: "Your <em>average</em>.", vo: "average", trans: "cut",
    cam: [{ at: "top", box: [box("stats", "average"), box("stats", "trend")], z: 1.3, ease: 0 }],
    // The light stays on the free numbers, and the card under them, which is
    // Pro, goes dark: the reel shows only what the free app has.
    spots: [{ from: "top", to: "top+1.1", dim: 1, instant: true, boxes: [box("stats", "average"), box("stats", "trend")] }] },
  { id: "arsenal", pad: 0.02, take: "arsenal", from: "list", to: "list+1.2", caption: "Your <em>whole bag</em>.", vo: "arsenal", trans: "cut" },
  { id: "balls", pad: 0.02, take: "catalog", from: "scroll", to: "scrolled-0.2", dur: 1.25, caption: "Specs for <em>800+ balls</em>.", vo: "balls", trans: "flip" },
  { id: "oil", pad: 0.02, take: "patterns", from: "graph-0.2", to: "graph+0.6", caption: "The <em>oil patterns</em>.", vo: "oil", trans: "whip" },
  { id: "free", caption: "No account.|<em>Works offline</em>.", vo: "free", trans: "zoom", min: 1.75, pad: 0.15,
    fan: [{ take: "history", at: "list+0.9" }, { take: "arsenal", at: "list+1" }, { take: "game", at: "lane-held" },
          { take: "catalog", at: "scrolled" }, { take: "patterns", at: "graph+0.6" }] },

  { id: "end", end: true, vo: "end", trans: "zoom", min: 3.0 }
];
