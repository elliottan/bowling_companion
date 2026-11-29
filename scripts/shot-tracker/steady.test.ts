import { describe, expect, it } from "vitest";
import type { FrameLane } from "../../src/lib/shotTrack/laneTrack";
import type { TraceInput, TraceOutput } from "../../src/lib/shotTrack/pipeline";
import { calibrationFrames, medoid, readingDistance, traceSteady } from "./steady";
import type { Mat3, Metric, TrackMetrics, TrackResult } from "../../src/lib/shotTrack/types";

const I: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const lane = (frame: number, weight: number, guess = false): FrameLane => ({ frame, H: I, weight, guess });
const at60 = (i: number) => i / 60;

const metric = (value: number | null): Metric => ({ value, state: value === null ? "missing" : "measured" });
function result(r: Partial<Record<keyof TrackMetrics, number | null>>): TrackResult {
  const keys: (keyof TrackMetrics)[] = ["laydown", "touchdown", "touchdownFeet", "arrows", "breakpoint", "breakpointFeet", "pins", "entryAngle", "launchAngle", "speed", "speedAtPins", "launchSpeed", "entrySpeed"];
  const metrics = Object.fromEntries(keys.map((k) => [k, metric(r[k] ?? null)])) as unknown as TrackMetrics;
  return { ok: true, metrics } as unknown as TrackResult;
}
const failed: TraceOutput["result"] = { ok: false, failure: "ball-not-found", detail: "none" };

describe("calibrationFrames", () => {
  it("starts from the finder's best and takes the heaviest lanes far enough from those taken", () => {
    const lanes = [lane(202, 1.26), lane(211, 1.24), lane(220, 1.21), lane(193, 1.18), lane(157, 1.07), lane(130, 0.59), lane(121, 0.55)];
    // 211, 220 and 193 are within half a second of 202; 130 is 0.45 s from 157.
    expect(calibrationFrames(lanes, 202, at60)).toEqual([202, 157, 121]);
  });

  it("keeps the best first even when another lane weighs more, and leaves out guessed or broken lanes", () => {
    const broken: FrameLane = { frame: 300, H: [NaN, 0, 0, 0, 1, 0, 0, 0, 1], weight: 9 };
    const lanes = [lane(10, 1), lane(100, 2, true), broken, lane(200, 1.5)];
    expect(calibrationFrames(lanes, 10, at60)).toEqual([10, 200]);
  });

  it("gives fewer when the lanes are all close together, and one when asked for one", () => {
    const lanes = [lane(0, 1), lane(10, 0.9), lane(20, 0.8)];
    expect(calibrationFrames(lanes, 0, at60)).toEqual([0]);
    expect(calibrationFrames([lane(0, 1), lane(100, 1)], 0, at60, 1)).toEqual([0]);
  });

  it("breaks a tie in weight by the earlier frame, whatever order the lanes come in", () => {
    expect(calibrationFrames([lane(200, 1), lane(100, 1), lane(0, 2)], 0, at60, 2)).toEqual([0, 100]);
  });
});

describe("readingDistance", () => {
  it("counts each reading's difference in margins, capped, and a one-sided reading as two", () => {
    const a = result({ laydown: 17.7, arrows: 12.2, pins: 14.7 });
    expect(readingDistance(a, result({ laydown: 17.7, arrows: 12.2, pins: 14.7 }))).toBe(0);
    expect(readingDistance(a, result({ laydown: 18.2, arrows: 12.2, pins: 14.7 }))).toBeCloseTo(1);
    // 7 boards is 14 margins, capped at 4; pins missing on one side is 2.
    expect(readingDistance(a, result({ laydown: 10.7, arrows: 12.2 }))).toBeCloseTo(6);
  });

  it("puts a failed trace far from an ok one, and two failed ones together", () => {
    expect(readingDistance(failed, failed)).toBe(0);
    expect(readingDistance(result({ laydown: 1 }), failed)).toBe(28);
  });
});

describe("medoid", () => {
  it("keeps the trace the others agree with", () => {
    expect(medoid([result({ laydown: 10.9 }), result({ laydown: 17.7 }), result({ laydown: 17.9 })])).toBe(1);
    expect(medoid([failed, result({ laydown: 17.7 }), result({ laydown: 17.6 })])).toBe(1);
  });

  it("keeps the first on a tie", () => {
    expect(medoid([result({ laydown: 17 }), result({ laydown: 18 })])).toBe(0);
    expect(medoid([failed])).toBe(0);
  });
});

describe("traceSteady", () => {
  it("traces from each calibration frame and returns the medoid's output with what was tried", () => {
    const byFrame: Record<number, TraceOutput["result"]> = { 202: result({ laydown: 10.9 }), 157: result({ laydown: 17.7 }), 121: result({ laydown: 18 }) };
    const seen: number[] = [];
    const run = (input: TraceInput): TraceOutput => {
      seen.push(input.calibFrame);
      return { result: byFrame[input.calibFrame], debug: { first: input.calibFrame } as TraceOutput["debug"] };
    };
    const out = traceSteady({ calibFrame: 0, hand: "right", source: { count: 0, frame: () => { throw new Error("unused"); } } }, [202, 157, 121], run);
    expect(seen).toEqual([202, 157, 121]);
    expect(out.steady).toEqual({ calibFrames: [202, 157, 121], chosen: 1 });
    expect(out.debug.first).toBe(157);
  });
});
