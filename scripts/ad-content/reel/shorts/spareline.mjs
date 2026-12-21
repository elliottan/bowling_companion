// Spare lines: set once, there every time that leave comes back.
export const name = "short-spareline";
export const voice = {
  hook: "Set your spare lines once.",
  back: "Leave the ten again, and your ball and line are already there.",
  end: "Head pin. Free on the App Store."
};
export const beats = ({ FULL, WIDE }) => [
  { id: "hook", take: "spares", from: "tap-spares", to: "ten-line+0.4", caption: "Set your|<em>spare lines</em> once.", vo: "hook", instant: true,
    cam: [{ at: "tap-spares", box: FULL, z: 1, ease: 0 }, { at: "tap-ten", box: "ten-line", z: 1.4, ease: 0.6 }] },
  { id: "back", take: "game", from: "ten-0.55", to: "frame9+0.35", caption: "Leave it again:|<em>it's already there</em>.", vo: "back", trans: "cut", kicker: "free",
    cam: [{ at: "ten-0.55", box: WIDE, z: 1.3, ease: 0 }, { at: "ten-0.4", box: "deck", z: 1.85, ease: 0.35 },
          { at: "tap-next+0.1", box: "spare-set", z: 2.0, ease: 0.3 }, { at: "spare-0.4", box: WIDE, z: 1.3, ease: 0.35 }],
    circles: [{ at: "ten-0.05", box: "ten", dur: 0.4 }],
    spots: [{ from: "tap-next+0.4", to: "spare-0.45", boxes: "spare-set" }, { from: "spare-0.05", to: "frame9+0.35", boxes: "spare" }] },
  { id: "end", end: true, vo: "end", trans: "zoom", min: 2.25 }
];
