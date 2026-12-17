import { beforeEach, describe, expect, it, vi } from "vitest";
import { blobSource, readVideoTrack, type VideoTrack } from "../lib/shotTrack/mp4";
import type { GrayFrame } from "../lib/shotTrack/types";
import { nativePathOf, nativeRead, nativeReadPlan, readNatively, rememberNativePath, traceFrames, traceOnPhone, type NativeBridge, type TracerPlugin } from "./nativeFrames";
import { decodeResults, encodeJobs, fetchBackground } from "./nativeTrace";

const pool = vi.hoisted(() => ({ traceInPool: vi.fn(), tailInPool: vi.fn() }));
vi.mock("./pool", () => pool);

// The fixtures are read off disk, as framePick.test.ts does: node's file API reached untyped, by name.
const NODE_FS = "node:fs";
const NODE_URL = "node:url";
const clip = async (name: string): Promise<Blob> => {
  const path = (await import(/* @vite-ignore */ NODE_URL)).fileURLToPath(new URL(`../../scripts/shot-tracker/fixtures/${name}`, import.meta.url));
  return (await import(/* @vite-ignore */ NODE_FS)).openAsBlob(path);
};

/** A phone that reads by handing back `frames` frames of the asked size, each filled with its place. */
function fakePhone(over: Partial<TracerPlugin> = {}, extraBytes = 0): NativeBridge & { files: Map<string, ArrayBuffer>; calls: string[] } {
  const files = new Map<string, ArrayBuffer>();
  const calls: string[] = [];
  let reads = 0;
  const plugin: TracerPlugin = {
    read: (o) => {
      calls.push("read");
      const kept = o.places.filter((p) => p >= 0).length;
      const size = o.width * o.height;
      const bytes = new Uint8Array(kept * size + extraBytes);
      for (let i = 0; i < kept; i++) bytes.fill(i, i * size, (i + 1) * size);
      const path = `file:///tmp/tracer/read-${++reads}.gray`;
      files.set(path, bytes.buffer);
      const times = o.stamps.filter((_, k) => o.places[k] >= 0).map((s) => s / 1e6);
      return Promise.resolve({ read: reads, path, width: o.width, height: o.height, times, ms: 5 });
    },
    setSource: (o) => {
      calls.push(`setSource ${o.reads.join(",")} ${o.indexes.slice(0, 3).join(",")}`);
      return Promise.resolve();
    },
    runJobs: () => Promise.resolve({ json: "[]" }),
    pixels: () => Promise.resolve({ path: "none" }),
    release: () => {
      calls.push("release");
      return Promise.resolve();
    },
    ...over
  };
  return { plugin, files, calls, fetchFile: (path) => Promise.resolve(files.get(path)!) };
}

beforeEach(() => {
  pool.traceInPool.mockReset().mockResolvedValue({ traced: "in the pool" });
  pool.tailInPool.mockReset();
});

describe("the jobs and their answers as JSON", () => {
  it("carries NaN and the infinities as strings, both ways", () => {
    const json = encodeJobs([{ kind: "steady", x: NaN, y: [Infinity, -Infinity, 1.5] }]);
    expect(json).toBe('[{"kind":"steady","x":"NaN","y":["Infinity","-Infinity",1.5]}]');
    expect(decodeResults(json)).toEqual([{ kind: "steady", x: NaN, y: [Infinity, -Infinity, 1.5] }]);
  });

  it("refuses a picture's pixels: they stay on the phone", () => {
    expect(() => encodeJobs([{ data: new Float32Array(4) }])).toThrow(/pixels/);
  });

  it("splits an empty lane's pixels from their spread", async () => {
    const buf = new Float32Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer;
    const native = { runJobs: () => Promise.resolve("[]"), pixels: () => Promise.resolve(buf) };
    const bg = await fetchBackground(native, { $native: 3, width: 2, height: 2, t: 1.5, background: true });
    expect([...bg.data]).toEqual([1, 2, 3, 4]);
    expect([...bg.spread]).toEqual([5, 6, 7, 8]);
    expect(bg.t).toBe(1.5);
    const plain = await fetchBackground(native, { $native: 4, width: 2, height: 2, t: 0 });
    expect([...plain.spread]).toEqual([0, 0, 0, 0]);
  });
});

describe("a read by the phone", () => {
  let track: VideoTrack;
  let file: Blob;
  beforeEach(async () => {
    file = await clip("clips/shot-01.mp4");
    track = await readVideoTrack(blobSource(file));
  });

  it("asks for every sample decoded, in time order, each with its place in the read", () => {
    const { pick, ask } = nativeReadPlan(track, { from: 1, to: 2, fps: 60, band: { top: 0.3, bottom: 0.72 } });
    expect(ask.stamps.length).toBeGreaterThan(pick.wanted.size - 1);
    expect([...ask.stamps].sort((a, b) => a - b)).toEqual(ask.stamps);
    const kept = ask.places.filter((p) => p >= 0);
    expect(kept).toEqual([...pick.wanted.values()].sort((a, b) => a - b));
    expect(ask).toMatchObject({ top: pick.band.top, bottom: pick.band.bottom, width: pick.width, height: pick.height, turn: track.rotation });
  });

  it("hands out the phone's frames as views of its one file, known to be the phone's", async () => {
    const phone = fakePhone();
    const read = await nativeRead(phone, file, "/tmp/shot.mov", { from: 1, to: 1.5, fps: 60, band: null });
    expect(read.gray.length).toBe(read.times.length);
    expect(read.gray.length).toBeGreaterThan(20);
    expect(read.missing).toBe(nativeReadPlan(track, { from: 1, to: 1.5, fps: 60, band: null }).pick.missing);
    expect(read.gray[2][0]).toBe(2);
    expect(read.via).toMatch(/native/);
    const frames: GrayFrame[] = read.gray.map((data, i) => ({ width: read.width, height: read.height, data, t: read.times[i] }));
    expect(readNatively(frames)).toBe(true);
    expect(readNatively([{ ...frames[0], data: frames[0].data.slice() }])).toBe(false);
    expect(readNatively([])).toBe(false);
  });

  it("asks nothing of the phone for a stretch with no frames", async () => {
    const phone = fakePhone();
    const read = await nativeRead(phone, file, "/tmp/shot.mov", { from: 40, to: 50, fps: 60, band: null });
    expect(read.gray).toEqual([]);
    expect(phone.calls).toEqual([]);
  });

  it("refuses a file that is not the frames it said", async () => {
    await expect(nativeRead(fakePhone({}, 7), file, "/tmp/shot.mov", { from: 1, to: 1.2, fps: 60, band: null })).rejects.toThrow(/bytes/);
  });

  it("remembers which recordings have a path on the phone", () => {
    const f = new Blob(["x"]);
    expect(nativePathOf(f)).toBeUndefined();
    rememberNativePath(f, "file:///tmp/a.mov");
    expect(nativePathOf(f)).toBe("file:///tmp/a.mov");
  });

  it("traces on the phone only frames it read, else in the pool", async () => {
    const phone = fakePhone();
    const read = await nativeRead(phone, file, "/tmp/shot.mov", { from: 1, to: 1.2, fps: 60, band: null });
    const mine: GrayFrame[] = read.gray.map((data, i) => ({ width: read.width, height: read.height, data: data.slice(), t: read.times[i] }));
    const notes: string[] = [];
    const load = vi.fn(() => Promise.resolve(phone));
    await expect(traceFrames({} as never, mine, { calibFrame: 0 } as never, (l) => notes.push(l), load)).resolves.toEqual({ traced: "in the pool" });
    expect(load).not.toHaveBeenCalled();
    expect(notes).toEqual([]);
  });

  it("goes back to the pool when the phone's trace fails, and says why", async () => {
    const phone = fakePhone({ runJobs: () => Promise.resolve({ json: "[1, 2, 3, 4, 5, 6, 7, 8, 9]" }) });
    const read = await nativeRead(phone, file, "/tmp/shot.mov", { from: 1, to: 1.2, fps: 60, band: null });
    const frames: GrayFrame[] = read.gray.map((data, i) => ({ width: read.width, height: read.height, data, t: read.times[i] }));
    const notes: string[] = [];
    const out = await traceFrames({} as never, frames, { calibFrame: 0, lanes: [] } as never, (l) => notes.push(l), () => Promise.resolve(phone));
    expect(out).toEqual({ traced: "in the pool" });
    expect(notes[0]).toMatch(/the phone's trace failed \(the native tracer answered 9 of/);
    expect(phone.calls[1]).toMatch(/^setSource 1(,1)+ 0,1,2$/);
    expect(phone.calls[phone.calls.length - 1]).toBe("release");
  });

  it("will not trace on the phone a frame it did not read", async () => {
    const frame: GrayFrame = { width: 2, height: 1, data: new Uint8ClampedArray(2), t: 0 };
    await expect(traceOnPhone(fakePhone(), [frame], {} as never, () => Promise.reject(new Error("no")))).rejects.toThrow(/did not read/);
  });
});
