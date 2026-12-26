// Long-form chapter 3: the spareline Short, cut to fit one league night.
import * as s from "../../shorts/spareline.mjs";
export * from "../../shorts/spareline.mjs";
export const name = "long-spareline";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "hook");
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const endCard = undefined;
