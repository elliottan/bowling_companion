// Long-form chapter 8: the calendar Short, cut to fit one league night.
import * as s from "../../shorts/calendar.mjs";
export * from "../../shorts/calendar.mjs";
export const name = "long-calendar";
export const beats = (o) => s.beats(o).filter((b) => b.id !== "hook");
