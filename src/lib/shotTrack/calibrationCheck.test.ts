import { describe, expect, it } from "vitest";
import { MAX_PIN_SHIFT, pinRowShift, SHIFT_PIN_FRAMES } from "./calibrationCheck";

describe("pinRowShift", () => {
  // 6447: the lane puts the 7 pin 0.20 boards low, the head pin 0.74 and the 10 pin 1.07 (seen on four frames only).
  const p6447 = [
    { name: "pin 7", error: -0.2, frames: 72 },
    { name: "pin 1", error: -0.74, frames: 22 },
    { name: "pin 10", error: -1.07, frames: 4 }
  ];

  it("joins the pins' errors with straight lines across the deck", () => {
    expect(pinRowShift(p6447, 20)).toBeCloseTo(-0.74, 9);
    expect(pinRowShift(p6447, 3.125)).toBeCloseTo(-0.2, 9);
    // Between the 7 and the head pin, 13.385 of the 16.875 boards across.
    expect(pinRowShift(p6447, 16.51)).toBeCloseTo(-0.2 - (13.385 / 16.875) * 0.54, 9);
  });

  it("holds the outer pin's error level past it, and leaves out a pin found on too few frames", () => {
    expect(SHIFT_PIN_FRAMES).toBeGreaterThan(4);
    // The 10 pin's four frames do not count: past the head pin its error holds.
    expect(pinRowShift(p6447, 30)).toBeCloseTo(-0.74, 9);
    expect(pinRowShift(p6447, 1)).toBeCloseTo(-0.2, 9);
  });

  it("is one pin's error everywhere when it is the only pin counted", () => {
    expect(pinRowShift([{ name: "pin 1", error: -0.64, frames: 60 }, { name: "pin 10", error: 0.92, frames: 1 }], 25)).toBeCloseTo(-0.64, 9);
  });

  it("moves nothing with no pins, or with a pin further off than a roughly right lane can be", () => {
    expect(pinRowShift([], 17.5)).toBe(0);
    expect(pinRowShift([{ name: "pin 1", error: -(MAX_PIN_SHIFT + 0.1), frames: 30 }, { name: "pin 7", error: 0.1, frames: 30 }], 17.5)).toBe(0);
  });
});
