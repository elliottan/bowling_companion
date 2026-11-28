import type { FrameLane } from "../../src/lib/shotTrack/laneTrack";
import { trace, type TraceInput, type TraceOutput } from "../../src/lib/shotTrack/pipeline";
import type { TrackMetrics } from "../../src/lib/shotTrack/types";

/**
 * An experiment of the harness, not the app's: the trace read from more than
 * one calibration frame, and the trace the others agree with kept
 * (`app-read.ts` with `SHOT_STEADY=1`; README, "Stability").
 *
 * The calibration frame is the picture every frame is registered to, and the
 * registration is chained from it frame by frame, forward and back. Which
 * frame it is decides far more than it should: the lane finder's best frame
 * wins on a score that a level of gray moves by a few hundredths, the next
 * frames score within that, and the trace from each can differ by boards.
 * IMG_2986, the same frames traced from three found lanes 0.15 s apart with
 * qualities 1.26, 1.24 and 1.21, laid down on 17.7, 11.0 and 10.7: traced
 * back from the two later frames, the floor's registration lost the floor as
 * the bowler covered it and the lane was carried 8 boards off the gutters by
 * the release.
 *
 * Traces whose registrations share no chain rarely go wrong the same way:
 * the shot is traced from `STEADY_TRACES` calibration frames, the found
 * lanes with the most weight at least `CALIB_APART_S` apart
 * (`calibrationFrames`), and the trace whose readings sit nearest the
 * others' (`medoid`) is the result, whole. Measured (2026-11-28, 17 videos,
 * six decodes each): 129 readings off their plain read's margin against 154
 * with one trace, for three times the trace's work, and the largest jumps
 * (IMG_2986, 6602, 1856) left as they were: those come from the frames read
 * and the lanes found, which every calibration frame shares. It moves 13
 * readings of `regress.ts` out of their margins, and `--gray phone` fails 16
 * against 18.
 */

/** How many calibration frames the shot is traced from. */
export const STEADY_TRACES = 3;

/** Calibration frames at least this far apart, seconds: frames closer share most of their registration's chain. */
export const CALIB_APART_S = 0.5;

/**
 * Up to `count` calibration frames among the found lanes: `best` (the
 * finder's own choice) first, then the found lanes by weight, each at least
 * `apart` seconds from those taken. `timeOf` is a frame's time.
 */
export function calibrationFrames(lanes: readonly FrameLane[], best: number, timeOf: (frame: number) => number, count = STEADY_TRACES, apart = CALIB_APART_S): number[] {
  const out = [best];
  const usable = lanes.filter((l) => l.H.every(Number.isFinite) && !l.guess);
  const order = [...usable].sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1) || a.frame - b.frame);
  for (const l of order) {
    if (out.length >= count) break;
    if (out.every((f) => Math.abs(timeOf(f) - timeOf(l.frame)) >= apart - 1e-9)) out.push(l.frame);
  }
  return out;
}

/** The readings the medoid weighs, and the difference in each that counts as one step (the regression check's margins). */
export const STEADY_SCALE: Partial<Record<keyof TrackMetrics, number>> = {
  laydown: 0.5,
  arrows: 0.5,
  breakpoint: 0.5,
  breakpointFeet: 1.5,
  pins: 0.5,
  launchSpeed: 0.5,
  entrySpeed: 0.5
};

/** The most one reading adds to the distance between two traces, in steps: a wild one is one disagreement, not a veto. */
const CAP = 4;
/** What a reading one trace has and the other has not adds, in steps. */
const ONE_SIDED = 2;

/** How far apart two traces' readings are: their differences in `STEADY_SCALE` steps, each capped; a trace that failed is `CAP` from an ok one in every reading. */
export function readingDistance(a: TraceOutput["result"], b: TraceOutput["result"]): number {
  if (!a.ok && !b.ok) return 0;
  const keys = Object.keys(STEADY_SCALE) as (keyof TrackMetrics)[];
  if (!a.ok || !b.ok) return CAP * keys.length;
  let d = 0;
  for (const k of keys) {
    const x = a.metrics[k].value;
    const y = b.metrics[k].value;
    if (x === null && y === null) continue;
    if (x === null || y === null) d += ONE_SIDED;
    else d += Math.min(CAP, Math.abs(x - y) / STEADY_SCALE[k]!);
  }
  return d;
}

/** The place of the result nearest all the others (least summed `readingDistance`), the first such on a tie. */
export function medoid(results: readonly TraceOutput["result"][]): number {
  let best = 0;
  let bestD = Infinity;
  results.forEach((r, i) => {
    const d = results.reduce((s, o, j) => s + (i === j ? 0 : readingDistance(r, o)), 0);
    if (d < bestD - 1e-9) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** A steady trace: the chosen trace's output, with every calibration frame tried and which was kept. */
export type SteadyOutput = TraceOutput & { steady: { calibFrames: number[]; chosen: number } };

/**
 * `trace` from each of `calibFrames` (`input.calibFrame` is ignored), the
 * medoid's output returned. One calibration frame is a plain `trace`.
 */
export function traceSteady(input: TraceInput, calibFrames: readonly number[], run: (input: TraceInput) => TraceOutput = trace): SteadyOutput {
  const outs = calibFrames.map((c) => run({ ...input, calibFrame: c }));
  const chosen = medoid(outs.map((o) => o.result));
  return { ...outs[chosen], steady: { calibFrames: [...calibFrames], chosen } };
}
