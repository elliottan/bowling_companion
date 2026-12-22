// Long-form chapter 7: the pocketcarry Short, cut to fit one league night.
import * as s from "../../shorts/pocketcarry.mjs";
export * from "../../shorts/pocketcarry.mjs";
export const name = "long-pocketcarry";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "hook");
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const endCard = undefined;
