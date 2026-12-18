import { describe, expect, it } from "vitest";
import { isShotTrace, SHOT_TRACE_VERSION } from "../shotTrace";
import { shotTraceOf } from "./savedTrace";
import type { Metric, TrackMetrics, TrackResult } from "./types";

const measured = (value: number | null): Metric => ({ value, state: value === null ? "missing" : "measured" });
const estimated = (value: number): Metric => ({ value, state: "estimated" });

function result(over: Partial<TrackMetrics> = {}, extra: Partial<TrackResult> = {}): TrackResult {
  const metrics: TrackMetrics = {
    laydown: measured(10.04),
    touchdown: measured(10.5),
    touchdownFeet: measured(3),
    arrows: measured(11.26),
    breakpoint: measured(7.4),
    breakpointFeet: measured(41.6),
    pins: measured(17.53),
    entryAngle: measured(5.24),
    launchAngle: measured(1),
    speed: measured(16.83),
    speedAtPins: measured(15.11),
    launchSpeed: measured(18.06),
    entrySpeed: measured(null),
    ...over
  };
  return {
    ok: true,
    hand: "right",
    sightings: [],
    // Straight down the lane on u = 30, which is handed board 10 for a right-hander.
    path: { kind: "hook", u0: 30, a: 0, s: 60, L: 10, k: 0 },
    from: 4.2,
    to: 52.5,
    rms: 0.234,
    metrics,
    motion: { v0: 0, w: 25, d: 0 },
    touchdownFrame: null,
    pinFrame: null,
    ...extra
  };
}

describe("shotTraceOf", () => {
  it("keeps points every 3 ft from the first sighting to the last, in handed boards", () => {
    const { trace } = shotTraceOf(result());
    expect(trace.v).toBe(SHOT_TRACE_VERSION);
    expect(trace.points[0]).toEqual([4.2, 10]);
    expect(trace.points[1]).toEqual([6, 10]);
    expect(trace.points[trace.points.length - 1]).toEqual([52.5, 10]);
    expect(trace.points.slice(1, -1).every(([v]) => v % 3 === 0)).toBe(true);
    expect(trace.from).toBe(4.2);
    expect(trace.to).toBe(52.5);
    expect(trace.rms).toBe(0.2);
    expect(isShotTrace(trace)).toBe(true);
  });

  it("draws to where the path is drawn when that is short of the last sighting", () => {
    const { trace } = shotTraceOf(result({}, { drawTo: 40 }));
    expect(trace.to).toBe(40);
    expect(trace.points[trace.points.length - 1][0]).toBe(40);
  });

  it("reads the Actual line off the readings, one decimal", () => {
    const { line, trace } = shotTraceOf(result());
    expect(line).toEqual({ laydown: 10, target: 11.3, breakpoint: 7.4, breakpoint_distance: 42, final_board: 17.5 });
    expect(trace).toMatchObject({ speed: 16.8, launch_speed: 18.1, speed_end: 15.1, entry_angle: 5.2 });
    expect(trace.estimated).toBeUndefined();
  });

  it("names the line fields that were estimated", () => {
    const { trace } = shotTraceOf(result({ arrows: estimated(11), pins: estimated(17) }));
    expect(trace.estimated).toEqual(["target", "final_board"]);
  });

  it("leaves out what the tracer could not read", () => {
    const { line, trace } = shotTraceOf(
      result({ breakpointFeet: measured(null), pins: measured(null), speed: measured(null), launchSpeed: measured(null), speedAtPins: measured(null), entryAngle: measured(null) })
    );
    expect(line).toEqual({ laydown: 10, target: 11.3 });
    expect(trace.speed).toBeUndefined();
    expect(trace.launch_speed).toBeUndefined();
    expect(trace.entry_angle).toBeUndefined();
  });

  it("keeps a spare's line free of a strike breakpoint", () => {
    const { line } = shotTraceOf(result(), true);
    expect(line.breakpoint).toBeUndefined();
    expect(line.breakpoint_distance).toBeUndefined();
    expect(line.final_board).toBe(17.5);
  });
});
