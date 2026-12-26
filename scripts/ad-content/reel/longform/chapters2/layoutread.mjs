// Long-form demo 2, chapter 6: the layoutread Short, cut to fit.
import * as s from "../../shorts/layoutread.mjs";
export * from "../../shorts/layoutread.mjs";
export const name = "long2-layoutread";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "hook");
export const voice = { ...Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end")), read: "Before you drill a ball, look up the layout in Head pin. It shows what it does to length and backend." };
export const endCard = undefined;
