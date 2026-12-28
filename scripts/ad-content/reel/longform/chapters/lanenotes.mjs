// Long-form chapter 4: the lanenotes Short, cut to fit one league night.
import * as s from "../../shorts/lanenotes.mjs";
export * from "../../shorts/lanenotes.mjs";
export const name = "long-lanenotes";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "hook");
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const endCard = undefined;
