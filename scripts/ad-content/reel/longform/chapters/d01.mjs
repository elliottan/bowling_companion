// Long-form chapter: the d01 Short, without its end card.
import * as s from "../../shorts/d01.mjs";
export * from "../../shorts/d01.mjs";
export const name = "long-d01";
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const beats = (o) => s.beats(o).filter((b) => !b.end);
export const endCard = undefined;
