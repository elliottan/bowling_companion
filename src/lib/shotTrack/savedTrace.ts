/**
 * A finished trace cut down to what is kept on its shot (ADR-285): points
 * along the fitted path and the readings, plus the Actual line it reads as.
 */
import type { LineSpec, ShotTrace } from "../../types/bowling";
import { SHOT_TRACE_VERSION, TRACE_STEP_FT } from "../shotTrace";
import { handedBoard } from "./laneModel";
import { pathU } from "./pathFit";
import type { Metric, TrackResult } from "./types";

const oneDp = (n: number) => Math.round(n * 10) / 10;

// A reading an older trace never had is left out, as a missing one is.
const valueOf = (m: Metric | undefined): number | undefined => (m == null || m.value === null || !Number.isFinite(m.value) ? undefined : m.value);

/**
 * The trace to keep and the Actual line it reads as, from a finished trace.
 *
 * `spare`: the shot was at a leave. A spare line has no strike breakpoint
 * (ADR-024), so the breakpoint is left to the trace and kept off the line.
 */
export function shotTraceOf(result: TrackResult, spare = false): { trace: ShotTrace; line: LineSpec } {
  const m = result.metrics;
  const from = Math.max(0, result.from);
  const to = Math.max(from, result.drawTo ?? result.to);
  const feet: number[] = [from];
  for (let v = Math.ceil(from / TRACE_STEP_FT + 1e-9) * TRACE_STEP_FT; v < to - 1e-9; v += TRACE_STEP_FT) {
    if (v > from + 1e-9) feet.push(v);
  }
  if (to > from) feet.push(to);
  const points: [number, number][] = feet.map((v) => [oneDp(v), oneDp(handedBoard(pathU(result.path, v), result.hand))]);

  const line: LineSpec = {};
  const estimated: (keyof LineSpec)[] = [];
  const put = (field: keyof LineSpec, metric: Metric | undefined, round = oneDp) => {
    const v = valueOf(metric);
    if (v === undefined) return;
    line[field] = round(v);
    if (metric?.state === "estimated") estimated.push(field);
  };
  put("laydown", m.laydown);
  put("target", m.arrows);
  if (!spare && valueOf(m.breakpoint) !== undefined && valueOf(m.breakpointFeet) !== undefined) {
    put("breakpoint", m.breakpoint);
    put("breakpoint_distance", m.breakpointFeet, Math.round);
  }
  put("final_board", m.pins);

  const trace: ShotTrace = { v: SHOT_TRACE_VERSION, points, from: oneDp(from), to: oneDp(to), rms: oneDp(result.rms) };
  const speed = valueOf(m.speed);
  const launch = valueOf(m.launchSpeed);
  const end = valueOf(m.speedAtPins);
  const entry = valueOf(m.entryAngle);
  if (speed !== undefined) trace.speed = oneDp(speed);
  if (launch !== undefined) trace.launch_speed = oneDp(launch);
  if (end !== undefined) trace.speed_end = oneDp(end);
  if (entry !== undefined) trace.entry_angle = oneDp(entry);
  if (estimated.length) trace.estimated = estimated;
  return { trace, line };
}
