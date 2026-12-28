// Long-form demo 2, chapter 7: the ballrows Short, cut to fit.
import * as s from "../../shorts/ballrows.mjs";
export * from "../../shorts/ballrows.mjs";
export const name = "long2-ballrows";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "hook");
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const endCard = undefined;
