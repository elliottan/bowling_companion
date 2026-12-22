// Long-form demo 2, chapter 2: the oilends Short, cut to fit.
import * as s from "../../shorts/oilends.mjs";
export * from "../../shorts/oilends.mjs";
export const name = "long2-oilends";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "hook");
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const endCard = undefined;
