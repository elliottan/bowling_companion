// Long-form demo 2, chapter 8: the gameplan Short, cut to fit.
import * as s from "../../shorts/gameplan.mjs";
export * from "../../shorts/gameplan.mjs";
export const name = "long2-gameplan";
export const beats = (o) => s.beats(o).filter((b) => b.id !== "hook");
