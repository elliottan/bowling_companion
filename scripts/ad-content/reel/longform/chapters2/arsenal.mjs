// Long-form demo 2, chapter 4: the arsenal Short, cut to fit.
import * as s from "../../shorts/arsenal.mjs";
export * from "../../shorts/arsenal.mjs";
export const name = "long2-arsenal";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "hook");
export const voice = { ...Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end")), balls: "Look up any ball's specs. Over 800 balls." };
export const endCard = undefined;
