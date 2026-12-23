// Backup: one file, free, no account.
export const name = "short-newphone";
// The end card says what the voice says, with no free talk and no slogan.
export const endCard = { tag: "", cta: "Get the app", note: "headpin.app" };

export const voice = {
  hook: { parts: [{ text: "New phone this year?", tone: "question" }] },
  nudge: "Head pin tells you when your nights aren't backed up.",
  file: "A backup is one file. Keep it wherever you like. No account needed.",
  end: "Head pin. Get the app."
};
export const beats = ({ FULL }) => [
  { id: "hook", take: "backup", from: "nudge-0.6", to: "nudge", caption: "New phone|<em>this year</em>?", vo: "hook", instant: true,
    cam: [{ at: "nudge-0.6", box: FULL, z: 1, ease: 0 }] },
  { id: "nudge", take: "backup", from: "nudge", to: "tap-copy", caption: "Don't lose|<em>your season</em>.", vo: "nudge", trans: "none",
    cam: [{ at: "nudge", box: "nudge", z: 1.9, ease: 0.6 }] },
  { id: "file", take: "backup", from: "tap-copy-0.1", to: "screen+1.4", caption: "Your backup is one|file <em>you keep</em>.", vo: "file", trans: "cut", freeze: "screen",
    cam: [{ at: "tap-copy-0.1", box: FULL, z: 1, ease: 0 }, { at: "screen", box: { x: 0, y: 150, w: 390, h: 380 }, z: 1.25, ease: 0.6 }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
