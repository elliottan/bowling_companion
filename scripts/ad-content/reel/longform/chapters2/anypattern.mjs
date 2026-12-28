// Long-form demo 2, chapter 3: the anypattern Short, cut to fit.
import * as s from "../../shorts/anypattern.mjs";
export * from "../../shorts/anypattern.mjs";
export const name = "long2-anypattern";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "hook");
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const endCard = undefined;
