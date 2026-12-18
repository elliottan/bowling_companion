/**
 * A trace kept on its shot (ADR-285): what the tracer measured, cut down to
 * points and readings, and the Actual line it fills in.
 *
 * The tracer's side, a finished trace cut down to this, is
 * `shotTrack/savedTrace.ts`. The Actual line stays the line of record. Stats, seeding and the lane
 * drawing read it, never `Shot.trace`, so nothing derives a line from a trace
 * after it is saved; the trace is read only where the trace itself is shown.
 */
import type { LineSpec, ShotTrace } from "../types/bowling";
import { derivedApexForDisplay, projectBreakpoint, solveLine } from "./laneGeometry";

/** The stored shape's version. A change to what a field means bumps it. */
export const SHOT_TRACE_VERSION = 1;

/** Feet between the stored points along the path. */
export const TRACE_STEP_FT = 3;

const LANE_FT = 63;
const MAX_POINTS = 40;

const isNum = (v: unknown, lo = -Infinity, hi = Infinity): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;

const optionalNum = (v: unknown, lo: number, hi: number) => v === undefined || isNum(v, lo, hi);

/**
 * Whether a value read from a backup is a trace this build can show. A
 * malformed one fails its shot, as every other malformed field does.
 */
export function isShotTrace(value: unknown): value is ShotTrace {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const t = value as Record<string, unknown>;
  return (
    isNum(t.v, 1) &&
    Number.isInteger(t.v) &&
    Array.isArray(t.points) &&
    t.points.length <= MAX_POINTS &&
    t.points.every((p) => Array.isArray(p) && p.length === 2 && isNum(p[0], 0, LANE_FT) && isNum(p[1], -10, 50)) &&
    isNum(t.from, 0, LANE_FT) &&
    isNum(t.to, 0, LANE_FT) &&
    isNum(t.rms, 0) &&
    optionalNum(t.speed, 0, 60) &&
    optionalNum(t.launch_speed, 0, 60) &&
    optionalNum(t.speed_end, 0, 60) &&
    optionalNum(t.entry_angle, -90, 90) &&
    (t.estimated === undefined || (Array.isArray(t.estimated) && t.estimated.every((f) => typeof f === "string")))
  );
}

/** The speed to show for a trace: off the hand where it was read, the lane's average otherwise. */
export function traceSpeed(trace: ShotTrace): number | undefined {
  return trace.launch_speed ?? trace.speed;
}

/**
 * The tracer's line as the lane draws it. The lane's strike curve (ADR-024)
 * puts the breakpoint where its hook timing says, and a line's stored
 * breakpoint is the drawn one, so the timing is solved to land the drawn apex
 * as near the traced one as the curve reaches, the way dragging the
 * breakpoint does (ADR-026). Where the curve draws no apex for the line, the
 * breakpoint is left to the trace.
 */
export function laneLineOf(line: LineSpec): LineSpec {
  if (line.breakpoint == null || line.breakpoint_distance == null) return line;
  const { breakpoint, breakpoint_distance, ...aim } = line;
  if (!derivedApexForDisplay(aim)) return aim;
  // Handed boards on both sides of the fit, so the hand only mirrors it.
  const a = projectBreakpoint(line, "right", breakpoint, breakpoint_distance, null);
  return solveLine({ ...line, hook_start_distance: a.hook_start_distance, hook_length: a.hook_length });
}
