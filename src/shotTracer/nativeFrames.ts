import { readPick, type PickPlan } from "../lib/shotTrack/framePick";
import { blobSource, readVideoTrack, spanStamps, type VideoTrack } from "../lib/shotTrack/mp4";
import type { Notes } from "../lib/shotTrack/notes";
import type { TailState, TraceInput, TraceOutput } from "../lib/shotTrack/pipeline";
import type { GrayFrame } from "../lib/shotTrack/types";
import { isIOSApp } from "../lib/platform";
import { unthenable } from "../lib/nativePlugin";
import { tailInPool, traceInPool, type Pool } from "./pool";
import { traceNative, type NativeHandle, type NativeTimes, type NativeTracer } from "./nativeTrace";

/**
 * The iPhone app's own reader and tracer (ADR-284,
 * `ios/App/App/HeadpinTracerPlugin.swift`), for a video with a path on the
 * phone: one the app's camera recorded (`rememberNativePath`). The page still
 * plans each read (`readPick`: which frames, which band, what size) and runs
 * the trace's decisions; the phone decodes the frames, keeps them, and runs
 * the heavy jobs on them (`traceNative`). The page gets each read's frames
 * once, as one file, for the lane search it runs itself. A video picked from
 * the library has no path and is read by the page, as before.
 */

export interface TracerPlugin {
  read(options: {
    path: string;
    stamps: number[];
    places: number[];
    top: number;
    bottom: number;
    width: number;
    height: number;
    turn: number;
  }): Promise<{ read: number; path: string; width: number; height: number; times: number[]; ms: number }>;
  setSource(options: { reads: number[]; indexes: number[] }): Promise<void>;
  runJobs(options: { json: string }): Promise<{ json: string }>;
  pixels(handle: NativeHandle): Promise<{ path: string }>;
  release(): Promise<void>;
}

/** What the page needs from Capacitor, given in tests. */
export interface NativeBridge {
  plugin: TracerPlugin;
  /** A file the plugin wrote, as bytes. */
  fetchFile(path: string): Promise<ArrayBuffer>;
}

let bridge: Promise<NativeBridge | null> | null = null;

/** The plugin in the iPhone app; null anywhere else. */
export function loadNativeTracer(): Promise<NativeBridge | null> {
  if (!isIOSApp()) return Promise.resolve(null);
  bridge ??= import("@capacitor/core").then(({ Capacitor, registerPlugin }) => ({
    plugin: unthenable(registerPlugin<TracerPlugin>("HeadpinTracer")),
    fetchFile: async (path: string) => {
      const response = await fetch(Capacitor.convertFileSrc(path));
      if (!response.ok) throw new Error(`the native tracer's file: ${response.status}`);
      return response.arrayBuffer();
    }
  }));
  return bridge;
}

const paths = new WeakMap<Blob, string>();

/** The camera's recording and where it is on the phone, for the native reader. */
export function rememberNativePath(file: Blob, path: string): void {
  paths.set(file, path);
}

export function nativePathOf(file: Blob): string | undefined {
  return paths.get(file);
}

/** Each frame the native reader read: its read and its place there, by the frame's own pixels. */
const readOf = new WeakMap<Uint8ClampedArray, { read: number; index: number }>();

/** A read's frames, as `readVideoFrames` hands them out. */
export interface NativeRead {
  width: number;
  height: number;
  gray: Uint8ClampedArray[];
  times: number[];
  src: number;
  step: number;
  missing: number;
  via: string;
}

/** The parts of `nativeRead`'s plan the plugin is asked for (pure, for tests). */
export function nativeReadPlan(track: Pick<VideoTrack, "samples" | "duration" | "width" | "height" | "rotation">, plan: PickPlan) {
  const pick = readPick(track, plan);
  const stamps = pick.span ? [...spanStamps(track.samples, pick.span.first, pick.span.last)].sort((a, b) => a - b) : [];
  const places = stamps.map((s) => pick.wanted.get(s) ?? -1);
  return { pick, ask: { stamps, places, top: pick.band.top, bottom: pick.band.bottom, width: pick.width, height: pick.height, turn: track.rotation } };
}

/** The frames `plan` asks for of `file` (at `path` on the phone), read by the phone. */
export async function nativeRead(native: NativeBridge, file: Blob, path: string, plan: PickPlan, notes?: Notes): Promise<NativeRead> {
  const track = await readVideoTrack(blobSource(file));
  const { pick, ask } = nativeReadPlan(track, plan);
  const none = { width: pick.width, height: pick.height, gray: [], times: [], src: pick.src, step: pick.step, missing: pick.missing, via: "native" };
  if (!ask.places.some((p) => p >= 0)) return none;
  const out = await native.plugin.read({ path, ...ask });
  const bytes = await native.fetchFile(out.path);
  const size = out.width * out.height;
  if (bytes.byteLength !== size * out.times.length) throw new Error(`the native read's file holds ${bytes.byteLength} bytes, not ${out.times.length} frames of ${size}`);
  const gray = out.times.map((_, i) => {
    const g = new Uint8ClampedArray(bytes, i * size, size);
    readOf.set(g, { read: out.read, index: i });
    return g;
  });
  notes?.add("read", `${pick.from.toFixed(2)} to ${pick.to.toFixed(2)} s at ${plan.fps.toFixed(0)} fps: ${gray.length} frames, ${pick.missing} not in the file, native, ${out.width}x${out.height} in ${Math.round(out.ms)} ms`);
  return { width: out.width, height: out.height, gray, times: out.times, src: pick.src, step: pick.step, missing: pick.missing + ask.places.filter((p) => p >= 0).length - gray.length, via: "native AVAssetReader" };
}

/** Whether every frame was read by the phone, so the trace can run there. */
export function readNatively(frames: readonly GrayFrame[]): boolean {
  return frames.length > 0 && frames.every((f) => readOf.has(f.data as Uint8ClampedArray));
}

/** The plugin as `traceNative` reaches it. */
export function nativeTracerOf(native: NativeBridge): NativeTracer {
  return {
    runJobs: async (json) => (await native.plugin.runJobs({ json })).json,
    pixels: async (h) => native.fetchFile((await native.plugin.pixels(h)).path)
  };
}

/**
 * The trace of frames the phone read (`readNatively`), its heavy jobs run
 * there and its last part on `tail`. The phone's pictures are let go after.
 */
export async function traceOnPhone(
  native: NativeBridge,
  frames: GrayFrame[],
  input: Omit<TraceInput, "source">,
  tail: (state: TailState) => Promise<TraceOutput>,
  times: NativeTimes = {}
): Promise<TraceOutput> {
  const refs = frames.map((f) => readOf.get(f.data as Uint8ClampedArray));
  if (refs.some((r) => !r)) throw new Error("a frame the phone did not read");
  await native.plugin.setSource({ reads: refs.map((r) => r!.read), indexes: refs.map((r) => r!.index) });
  try {
    return await traceNative(nativeTracerOf(native), frames, input, tail, times);
  } finally {
    await native.plugin.release().catch(() => undefined);
  }
}

/**
 * The trace, on the phone where it read every frame (its last part in
 * `pool`), else in `pool` as before; `note` is told which and how long each
 * kind of job took, for the details block.
 */
export async function traceFrames(
  pool: Pool,
  frames: GrayFrame[],
  input: Omit<TraceInput, "source">,
  note: (line: string) => void,
  load: () => Promise<NativeBridge | null> = loadNativeTracer
): Promise<TraceOutput> {
  const native = readNatively(frames) ? await load() : null;
  if (native) {
    const times: NativeTimes = {};
    try {
      const out = await traceOnPhone(native, frames, input, (state) => tailInPool(pool, frames, state, input.onProgress), times);
      note(`on the phone, ms: ${Object.entries(times).map(([kind, ms]) => `${kind} ${Math.round(ms)}`).join(", ")}`);
      return out;
    } catch (e) {
      note(`the phone's trace failed (${e instanceof Error ? e.message : String(e)}), traced here instead`);
    }
  }
  return traceInPool(pool, frames, input);
}
