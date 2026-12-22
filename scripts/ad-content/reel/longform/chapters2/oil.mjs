// Long-form demo 2, chapter 1: the oil Short, cut to fit.
import * as s from "../../shorts/oil.mjs";
export * from "../../shorts/oil.mjs";
export const name = "long2-oil";
export const beats = (o) => s.beats(o).filter((b) => !b.end && b.id !== "lane").map((b) => (b.id === "hook" ? { ...b, caption: "Which ball,|<em>on which oil</em>?" } : b));
export const voice = { ...Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end")), hook: "Not sure which ball to throw on tonight's pattern? See where the oil is, then which ball to throw." };
export const endCard = undefined;
