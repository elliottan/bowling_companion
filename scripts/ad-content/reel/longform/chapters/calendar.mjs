// Long-form chapter: the calendar Short, without its end card.
import * as s from "../../shorts/calendar.mjs";
export * from "../../shorts/calendar.mjs";
export const name = "long-calendar";
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const beats = (o) => s.beats(o).filter((b) => !b.end);
export const endCard = undefined;
