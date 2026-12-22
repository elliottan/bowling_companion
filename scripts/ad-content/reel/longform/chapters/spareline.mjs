// Long-form chapter: the spareline Short, without its end card.
import * as s from "../../shorts/spareline.mjs";
export * from "../../shorts/spareline.mjs";
export const name = "long-spareline";
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const beats = (o) => s.beats(o).filter((b) => !b.end);
export const endCard = undefined;
