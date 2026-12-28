// Long-form chapter 2: the d01 Short, cut to fit one league night.
import * as s from "../../shorts/d01.mjs";
export * from "../../shorts/d01.mjs";
export const name = "long-d01";
export const beats = (o) => s.beats(o).filter((b) => !b.end && ["ball", "line", "lane", "strike", "carry", "move", "tenth"].includes(b.id));
export const voice = Object.fromEntries(Object.entries(s.voice).filter(([k]) => k !== "end"));
export const endCard = undefined;
