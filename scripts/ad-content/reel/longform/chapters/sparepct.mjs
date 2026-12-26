// Long-form chapter 6: the sparepct Short, cut to fit one league night.
import * as s from "../../shorts/sparepct.mjs";
export * from "../../shorts/sparepct.mjs";
export const name = "long-sparepct";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "hook");
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const endCard = undefined;
