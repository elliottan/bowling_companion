// Long-form chapter: the pocketcarry Short, without its end card.
import * as s from "../../shorts/pocketcarry.mjs";
export * from "../../shorts/pocketcarry.mjs";
export const name = "long-pocketcarry";
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const beats = (o) => s.beats(o).filter((b) => !b.end);
export const endCard = undefined;
