// Long-form chapter 5: the sharecard Short, cut to fit one league night.
import * as s from "../../shorts/sharecard.mjs";
export * from "../../shorts/sharecard.mjs";
export const name = "long-sharecard";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "hook");
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const endCard = undefined;
