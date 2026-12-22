// Long-form chapter: the lanenotes Short, without its end card.
import * as s from "../../shorts/lanenotes.mjs";
export * from "../../shorts/lanenotes.mjs";
export const name = "long-lanenotes";
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const beats = (o) => s.beats(o).filter((b) => !b.end);
export const endCard = undefined;
