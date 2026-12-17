/**
 * The native tracer (ADR-284, `ios/App/HeadpinTracer`) against the
 * TypeScript one, on the frames `app-read.ts --dump` wrote: the lane found
 * once (TypeScript), then the same trace twice, once with every job here and
 * once with the slow jobs in `tracer-host` (`src/shotTracer/nativeTrace.ts`,
 * the path the iPhone app takes), each kind of job timed. Prints both
 * readings, how far each moved, and the time.
 *
 *   swift build -c release --package-path ios/App/HeadpinTracer
 *   npx tsx scripts/shot-tracker/app-read.ts scripts/shot-tracker/fixtures/clips/shot-01.mp4 --dump out/dump
 *   npx tsx scripts/shot-tracker/native-compare.ts out/dump shot-01 [shot-02 ...] [--json out.json] [--strict]
 *
 * `--strict` (CI's native-tracer job) exits 1 when any clip's trace is not
 * the TypeScript one to the bit: its readings, lane mappings, steadying or
 * candidates.
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { LANE_EVERY } from "../../src/lib/shotTrack/framePick";
import { findLanes, frameLanes } from "../../src/lib/shotTrack/laneFind";
import { runTraceJob, traceSteps, traceTail, type TraceInput, type TraceOutput } from "../../src/lib/shotTrack/pipeline";
import { apply } from "../../src/lib/shotTrack/homography";
import type { GrayFrame } from "../../src/lib/shotTrack/types";
import { traceNative, type NativeHandle, type NativeTracer } from "../../src/shotTracer/nativeTrace";
import type { Handedness } from "../../src/types/bowling";
import { laneFrames, tracedReading } from "./bench-readings";

const HOST = resolve("ios/App/HeadpinTracer/.build/release/tracer-host");

/** `tracer-host` as a `NativeTracer`: one request a line, answered in order. */
class Host implements NativeTracer {
  private readonly proc: ChildProcessWithoutNullStreams;
  private readonly waiting: ((line: string) => void)[] = [];
  /** Milliseconds the host itself spent on jobs. */
  ms = 0;

  constructor() {
    this.proc = spawn(process.env.HOST_WRAP ? "taskset" : HOST, process.env.HOST_WRAP ? ["-c", process.env.HOST_WRAP, HOST] : [], { stdio: ["pipe", "pipe", "inherit"] });
    createInterface({ input: this.proc.stdout, crlfDelay: Infinity }).on("line", (line) => this.waiting.shift()?.(line));
  }

  private ask(request: string): Promise<string> {
    return new Promise((done) => {
      this.waiting.push(done);
      this.proc.stdin.write(request + "\n");
    });
  }

  private async askJson(request: object): Promise<Record<string, unknown>> {
    const answer = JSON.parse(await this.ask(JSON.stringify(request))) as Record<string, unknown>;
    if (!answer.ok) throw new Error(`tracer-host: ${String(answer.error)}`);
    return answer;
  }

  load(path: string, width: number, height: number, times: number[]) {
    return this.askJson({ op: "load", path, width, height, times });
  }

  async runJobs(json: string): Promise<string> {
    const line = await this.ask(`{"op":"jobs","jobs":${json}}`);
    // The results are passed on as the host wrote them (NaN as strings), unparsed here.
    const head = /^\{"ok":true,"ms":([0-9.e+-]+),"results":/.exec(line);
    if (!head) throw new Error(`tracer-host: ${line.slice(0, 300)}`);
    this.ms += Number(head[1]);
    return line.slice(head[0].length, -1);
  }

  async pixels(handle: NativeHandle): Promise<ArrayBuffer> {
    const answer = await this.askJson({ op: "pixels", handle });
    const buf = Buffer.from(String(answer.data), "base64");
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  }

  close() {
    this.proc.stdin.end(JSON.stringify({ op: "quit" }) + "\n");
  }
}

interface Dumped {
  name: string;
  hand: Handedness;
  width: number;
  height: number;
  times: number[];
}

const READINGS = ["laydown", "touchdown", "touchdownFeet", "arrows", "breakpoint", "breakpointFeet", "pins", "entryAngle", "launchAngle", "launchSpeed", "entrySpeed"] as const;

/** The first place two values differ to the bit, as a path; null where they are the same. */
function firstDifference(a: unknown, b: unknown, path = ""): string | null {
  if (typeof a === "number" && typeof b === "number") return Object.is(a, b) || (a === b) ? null : `${path}: ${a} against ${b}`;
  if (a instanceof Map && b instanceof Map) {
    for (const [k, v] of a) {
      const d = firstDifference(v, b.get(k), `${path}[${String(k)}]`);
      if (d) return d;
    }
    return null;
  }
  if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b)) return firstDifference(Array.from(a as Float32Array), Array.from(b as Float32Array), path);
  if (a && b && typeof a === "object" && typeof b === "object") {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = firstDifference((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`);
      if (d) return d;
    }
    return null;
  }
  return a === b ? null : `${path}: ${String(a)} against ${String(b)}`;
}

/** Each reading's move, native minus TypeScript (null where either has none). */
function drift(a: Record<string, unknown>, b: Record<string, unknown>): Record<string, number | null> {
  const out: Record<string, number | null> = {};
  const num = (x: unknown) => (typeof x === "string" ? parseFloat(x) : NaN);
  for (const k of READINGS) {
    const d = num(b[k]) - num(a[k]);
    out[k] = Number.isFinite(d) ? Number(d.toFixed(3)) : a[k] === b[k] ? 0 : null;
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.indexOf("--native-only");
  const nativeOnly = only >= 0;
  if (nativeOnly) args.splice(only, 1);
  const strictAt = args.indexOf("--strict");
  const strict = strictAt >= 0;
  if (strict) args.splice(strictAt, 1);
  const apart: string[] = [];
  const jsonAt = args.indexOf("--json");
  const jsonOut = jsonAt >= 0 ? args.splice(jsonAt, 2)[1] : null;
  const [dir, ...names] = args;
  const report: unknown[] = [];
  for (const name of names) {
    const meta = JSON.parse(readFileSync(join(dir, `${name}.json`), "utf8")) as Dumped;
    const raw = readFileSync(join(dir, `${name}.gray`));
    const px = meta.width * meta.height;
    const frames: GrayFrame[] = meta.times.map((t, i) => ({ width: meta.width, height: meta.height, data: new Uint8ClampedArray(raw.buffer, raw.byteOffset + i * px, px), t }));
    const source = { count: frames.length, frame: (i: number) => frames[i] };
    const idx = laneFrames(meta.times, LANE_EVERY);
    const all = findLanes(idx.map((i) => frames[i]));
    if (!all.best) {
      console.log(`${name}: no lane`);
      continue;
    }
    const input: Omit<TraceInput, "source"> = { calibFrame: idx[all.best.index], lanes: frameLanes(all, (i) => idx[i]), hand: meta.hand, handFromVideo: true };

    // TypeScript, every job here, timed by kind.
    const tsTimes: Record<string, number> = {};
    let began = performance.now();
    const steps = traceSteps({ ...input, source });
    let next = steps.next();
    while (!next.done && !nativeOnly) {
      next = steps.next(
        next.value.map((job) => {
          const s = performance.now();
          const r = runTraceJob(job, source);
          tsTimes[job.kind] = (tsTimes[job.kind] ?? 0) + performance.now() - s;
          return r;
        })
      );
    }
    const tsOut = next.value as TraceOutput;
    const tsMs = performance.now() - began;

    // The slow jobs native, the last part here.
    const host = new Host();
    await host.load(resolve(join(dir, `${name}.gray`)), meta.width, meta.height, meta.times);
    const nativeTimes: Record<string, number> = {};
    began = performance.now();
    const nOut = await traceNative(host, frames, input, async (state) => traceTail(state, source, () => {}), nativeTimes);
    const nMs = performance.now() - began;
    host.close();

    const a = nativeOnly ? {} : tracedReading(tsOut);
    const b = tracedReading(nOut);
    const round = (t: Record<string, number>) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v)]));
    const moved = drift(a, b);
    const sightings = { ts: (a.sightings as number[] | undefined)?.length ?? 0, native: (b.sightings as number[] | undefined)?.length ?? 0 };
    console.log(`\n${name}: ${frames.length} frames ${meta.width}x${meta.height}`);
    console.log(`  TypeScript ${Math.round(tsMs)} ms ${JSON.stringify(round(tsTimes))}`);
    console.log(`  native     ${Math.round(nMs)} ms ${JSON.stringify(round(nativeTimes))} (host ${Math.round(host.ms)} ms)`);
    for (const k of READINGS) console.log(`  ${k.padEnd(15)} ${String(a[k] ?? "-").padStart(10)} ${String(b[k] ?? "-").padStart(10)}  ${moved[k] === null ? "?" : moved[k]}`);
    if (!nativeOnly) {
      // Where the two lane mappings part, pixels, at the foul line's middle and the pins.
      const gaps: { frame: number; px: number }[] = [];
      tsOut.debug.geometry.forEach((g, k) => {
        const h = nOut.debug.geometry[k];
        if (!g || !h) return;
        const px = Math.max(...[[20, 0], [20, 60]].map(([u, v]) => {
          const p = apply(g.H, { x: u, y: v });
          const q = apply(h.H, { x: u, y: v });
          return Math.hypot(p.x - q.x, p.y - q.y);
        }));
        gaps.push({ frame: g.index, px });
      });
      const worst = gaps.reduce((a, b) => (b.px > a.px ? b : a), { frame: -1, px: 0 });
      const over = gaps.filter((g) => g.px > 0.1);
      console.log(`  lane mapping: ${over.length} of ${gaps.length} frames apart by over 0.1 px, the most ${worst.px.toFixed(3)} px on frame ${worst.frame}${over.length ? `, first ${over[0].frame}` : ""}`);
      const cands = (o: TraceOutput) => o.debug.candidates.length;
      let candGap = 0;
      tsOut.debug.candidates.forEach((c, k) => {
        const d = nOut.debug.candidates[k];
        if (d && d.frame === c.frame) candGap = Math.max(candGap, Math.hypot(c.x - d.x, c.y - d.y));
        else candGap = Infinity;
      });
      let steadyGap = 0;
      for (const [i, S] of tsOut.debug.steady) {
        const T = nOut.debug.steady.get(i);
        if (!T) continue;
        const p = apply(S, { x: 400, y: 300 });
        const q = apply(T, { x: 400, y: 300 });
        steadyGap = Math.max(steadyGap, Math.hypot(p.x - q.x, p.y - q.y));
      }
      const ba = tsOut.debug.background as (GrayFrame & { spread: Float32Array }) | null;
      const bb = nOut.debug.background as (GrayFrame & { spread: Float32Array }) | null;
      let bgGap = 0;
      let spreadGap = 0;
      if (ba && bb) {
        for (let i = 0; i < ba.data.length; i++) {
          const d = Math.abs(ba.data[i] - bb.data[i]);
          if (d > bgGap || (Number.isNaN(ba.data[i]) !== Number.isNaN(bb.data[i]))) bgGap = Number.isNaN(d) && Number.isNaN(ba.data[i]) === Number.isNaN(bb.data[i]) ? bgGap : Math.max(bgGap, Number.isNaN(d) ? Infinity : d);
          spreadGap = Math.max(spreadGap, Math.abs(ba.spread[i] - bb.spread[i]) || 0);
        }
      }
      for (const part of ["geometry", "steady", "candidates"] as const) {
        const d = firstDifference(tsOut.debug[part], nOut.debug[part], part);
        console.log(`  ${part}: ${d ? `first apart at ${d}` : "the same to the bit"}`);
        if (d) apart.push(`${name} ${part}`);
      }
      console.log(`  empty lane apart by ${bgGap} grey levels at most, its spread by ${spreadGap}`);
      console.log(`  candidates ${cands(tsOut)} / ${cands(nOut)}, the most apart ${candGap.toFixed(4)} px; steadying apart by ${steadyGap.toFixed(4)} px at most`);
    }
    console.log(`  sightings ${sightings.ts} / ${sightings.native}; pins frame ${String(a.pinFrame)} / ${String(b.pinFrame)}; failure ${String(a.failure ?? "-")} / ${String(b.failure ?? "-")}`);
    for (const k of READINGS) if (moved[k] !== 0 && moved[k] !== undefined && !nativeOnly) apart.push(`${name} ${k} moved ${String(moved[k])}`);
    report.push({ name, frames: frames.length, ts: { ms: Math.round(tsMs), jobs: round(tsTimes), reading: a }, native: { ms: Math.round(nMs), jobs: round(nativeTimes), hostMs: Math.round(host.ms), reading: b }, drift: moved, sightings });
  }
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(report, null, 2));
  if (strict && apart.length) {
    console.log(`\nNot the TypeScript trace: ${apart.join("; ")}`);
    process.exitCode = 1;
  } else if (strict) console.log(`\nEvery clip traced to the same bits as the TypeScript tracer.`);
}

void main();
