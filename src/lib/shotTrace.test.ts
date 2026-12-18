import { describe, expect, it } from "vitest";
import type { ShotTrace } from "../types/bowling";
import { isShotTrace, laneLineOf, traceSpeed } from "./shotTrace";
import { derivedApexForDisplay } from "./laneGeometry";

const good: ShotTrace = { v: 1, points: [[4, 10], [6, 10.5]], from: 4, to: 6, rms: 0.2, speed: 16.8, launch_speed: 18, entry_angle: 5, estimated: ["target"] };

describe("isShotTrace", () => {
  it("accepts a trace", () => {
    expect(isShotTrace(good)).toBe(true);
    expect(isShotTrace({ v: 1, points: [], from: 0, to: 0, rms: 0 })).toBe(true);
  });

  it.each([
    ["not an object", 3],
    ["an array", []],
    ["no version", { ...good, v: undefined }],
    ["a fractional version", { ...good, v: 1.5 }],
    ["a point that is not a pair", { ...good, points: [[4]] }],
    ["a point off the lane", { ...good, points: [[80, 10]] }],
    ["a string for a speed", { ...good, speed: "16" }],
    ["a speed no ball reaches", { ...good, speed: 400 }],
    ["no residual", { ...good, rms: undefined }],
    ["estimated not a list", { ...good, estimated: "target" }],
    ["too many points", { ...good, points: Array.from({ length: 41 }, (_, i) => [i, 10]) }]
  ])("rejects %s", (_why, value) => {
    expect(isShotTrace(value)).toBe(false);
  });
});

describe("traceSpeed", () => {
  it("is the speed off the hand where there is one, the lane's otherwise", () => {
    expect(traceSpeed(good)).toBe(18);
    expect(traceSpeed({ ...good, launch_speed: undefined })).toBe(16.8);
    expect(traceSpeed({ ...good, launch_speed: undefined, speed: undefined })).toBeUndefined();
  });
});

describe("laneLineOf", () => {
  it("draws the breakpoint as near the traced one as the lane's curve reaches, and stores the drawn one", () => {
    const traced = { laydown: 24.3, target: 17.3, breakpoint: 7.5, breakpoint_distance: 43, final_board: 17.5 };
    const before = derivedApexForDisplay(traced)!;
    const line = laneLineOf(traced);
    const drawn = derivedApexForDisplay(line)!;
    expect(Math.abs(drawn.board - 7.5)).toBeLessThan(Math.abs(before.board - 7.5));
    expect(line.breakpoint).toBeCloseTo(drawn.board, 1);
    expect(line.breakpoint_distance).toBeCloseTo(drawn.feet, 1);
    expect(line).toMatchObject({ laydown: 24.3, target: 17.3 });
  });

  it("leaves the breakpoint to the trace where the curve draws none", () => {
    const line = laneLineOf({ laydown: 10, target: 11.3, breakpoint: 7.4, breakpoint_distance: 42, final_board: 17.5 });
    expect(line).toEqual({ laydown: 10, target: 11.3, final_board: 17.5 });
  });

  it("leaves a line with no breakpoint as it is", () => {
    const l = { laydown: 10, target: 11.3 };
    expect(laneLineOf(l)).toBe(l);
  });
});
