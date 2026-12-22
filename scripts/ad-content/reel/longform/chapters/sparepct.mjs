// Long-form chapter: the sparepct Short, without its end card.
import * as s from "../../shorts/sparepct.mjs";
export * from "../../shorts/sparepct.mjs";
export const name = "long-sparepct";
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const beats = (o) => s.beats(o).filter((b) => !b.end);
export const endCard = undefined;
