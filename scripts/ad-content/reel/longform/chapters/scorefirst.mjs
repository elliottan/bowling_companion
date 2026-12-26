// Long-form chapter 1: the scorefirst Short, cut to fit one league night.
import * as s from "../../shorts/scorefirst.mjs";
export * from "../../shorts/scorefirst.mjs";
export const name = "long-scorefirst";
export const beats = (o) => s.beats(o).filter((b) => !b.end).map((b) => (b.id === "hook" ? { ...b, caption: "One league night,|<em>start to finish</em>." } : b));
export const voice = { ...Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end")), hook: "Stuck on the same average? Here's one league night in Head pin, start to finish." };
export const endCard = undefined;
