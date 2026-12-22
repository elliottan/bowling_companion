// Long-form chapter: the scorefirst Short, without its end card.
import * as s from "../../shorts/scorefirst.mjs";
export * from "../../shorts/scorefirst.mjs";
export const name = "long-scorefirst";
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const beats = (o) => s.beats(o).filter((b) => !b.end);
export const endCard = undefined;
