// Backup: one file, free, no account.
export const name = "short-newphone";
export const voice = {
  hook: { parts: [{ text: "New phone this year?", tone: "question" }] },
  nudge: "Head pin tells you when your nights aren't backed up.",
  file: "A backup is one file. Keep it wherever you like. No account, and it's free.",
  end: "Head pin. Your season, yours."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "backup", from: "nudge-0.6", to: "nudge", caption: "New phone|<em>this year</em>?", vo: "hook", instant: true,
    cam: [{ at: "nudge-0.6", box: FULL, z: 1, ease: 0 }] },
  { id: "nudge", take: "backup", from: "nudge", to: "tap-copy", caption: "Don't lose|<em>your season</em>.", vo: "nudge", trans: "none", kicker: "free",
    cam: [{ at: "nudge", box: "nudge", z: 1.9, ease: 0.6 }] },
  { id: "file", take: "backup", from: "tap-copy-0.1", to: "screen+1.4", caption: "One file.|<em>No account</em>.", vo: "file", trans: "cut", kicker: "free", freeze: "screen",
    cam: [{ at: "tap-copy-0.1", box: FULL, z: 1, ease: 0 }, { at: "screen", box: { x: 0, y: 200, w: 390, h: 300 }, z: 1.5, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
