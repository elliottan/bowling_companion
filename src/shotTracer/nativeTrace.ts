import type { Background } from "../lib/shotTrack/background";
import { traceSteps, type TailState, type TraceInput, type TraceJob, type TraceOutput } from "../lib/shotTrack/pipeline";
import type { GrayFrame } from "../lib/shotTrack/types";

/**
 * The trace with its slow jobs run natively (ADR-284, the iPhone app's
 * `HeadpinTracerPlugin.swift` over `ios/App/HeadpinTracer`): lining each
 * frame up (`register`, `plane`), steadying it onto the empty lane
 * (`steady`, `median`, `align`) and finding the ball's candidates. The native
 * side holds the frames (it read them) and every picture those jobs make;
 * this side is handed a stand-in for each (`NativeHandle`), passes it back in
 * later jobs, and fetches pixels only for the empty lane the trace's last
 * part reads. The last part (`traceTail`) runs here, as before, on `tail`.
 *
 * The same jobs as `traceInPool`, so the trace's decisions are the
 * TypeScript ones; the native jobs are a port of the same arithmetic, and
 * their readings drift from these by what `scripts/shot-tracker/native-compare.ts`
 * reports (the owner, 2026-12-17: some drift is fine, the web tracer is not
 * one bowlers use).
 */

/** A picture the native side keeps, as it names it in its answers. */
export interface NativeHandle {
  $native: number;
  width: number;
  height: number;
  t: number;
  /** An empty lane: its pixels come with their spread after them. */
  background?: boolean;
}

/** The native side, however it is reached (the plugin in the app, `tracer-host` in the harness). */
export interface NativeTracer {
  /** One batch of jobs as JSON (`encodeJobs`); their results as JSON, in order. */
  runJobs(json: string): Promise<string>;
  /** A picture's pixels, Float32 little-endian (an empty lane's spread after them). */
  pixels(handle: NativeHandle): Promise<ArrayBuffer>;
}

export function isHandle(x: unknown): x is NativeHandle {
  return typeof x === "object" && x !== null && typeof (x as NativeHandle).$native === "number";
}

/** Numbers JSON cannot hold, as the native side writes them. */
const SPECIAL: Record<string, number> = { NaN: NaN, Infinity: Infinity, "-Infinity": -Infinity };

/** A batch of jobs as JSON: NaN and the infinities as strings, typed arrays as plain ones. */
export function encodeJobs(jobs: unknown[]): string {
  return JSON.stringify(jobs, (_key, value: unknown) => {
    if (typeof value === "number" && !Number.isFinite(value)) return String(value);
    if (ArrayBuffer.isView(value)) throw new Error("a picture's pixels cannot go to the native tracer");
    return value;
  });
}

/** The native side's answer, its strings for NaN and the infinities made numbers again. */
export function decodeResults(json: string): unknown[] {
  return JSON.parse(json, (_key, value: unknown) => (typeof value === "string" && value in SPECIAL ? SPECIAL[value] : value)) as unknown[];
}

/** An empty lane's handle as the `Background` the last part reads. */
export async function fetchBackground(native: NativeTracer, h: NativeHandle): Promise<Background> {
  const buf = await native.pixels(h);
  const n = h.width * h.height;
  const all = new Float32Array(buf, 0, (h.background ? 2 : 1) * n);
  return { width: h.width, height: h.height, t: h.t, data: all.slice(0, n), spread: h.background ? all.slice(n, 2 * n) : new Float32Array(n) };
}

/** How long each kind of job took, milliseconds, for the details line. */
export type NativeTimes = Record<string, number>;

/**
 * `trace` with its slow jobs on `native`, whose source is already `frames`
 * (in the same order), and its last part on `tail` (the pool, or this
 * thread). `times` gathers how long each kind of batch took.
 */
export async function traceNative(
  native: NativeTracer,
  frames: GrayFrame[],
  input: Omit<TraceInput, "source">,
  tail: (state: TailState) => Promise<TraceOutput>,
  times: NativeTimes = {}
): Promise<TraceOutput> {
  const source = { count: frames.length, frame: (i: number) => frames[i] };
  const steps = traceSteps({ ...input, source });
  let next = steps.next();
  while (!next.done) {
    const jobs = next.value as TraceJob[];
    const began = performance.now();
    let results: unknown[];
    const last = jobs.find((j) => j.kind === "tail");
    if (last && last.kind === "tail") {
      const state = last.state;
      const bg = state.debug.background;
      if (isHandle(bg)) state.debug.background = await fetchBackground(native, bg);
      results = [await tail(state)];
    } else {
      results = decodeResults(await native.runJobs(encodeJobs(jobs)));
      if (results.length !== jobs.length) throw new Error(`the native tracer answered ${results.length} of ${jobs.length} jobs`);
    }
    const kind = jobs[0]?.kind ?? "none";
    times[kind] = (times[kind] ?? 0) + performance.now() - began;
    next = steps.next(results);
  }
  return next.value;
}
