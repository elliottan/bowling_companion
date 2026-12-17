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
 *   npx tsx scripts/shot-tracker/native-compare.ts out/dump shot-01 [shot-02 ...] [--json out.json]
 */
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { LANE_EVERY } from "../../src/lib/shotTrack/framePick";
import { findLanes, frameLanes } from "../../src/lib/shotTrack/laneFind";
import { runTraceJob, traceSteps, traceTail, type TraceInput, type TraceOutput } from "../../src/lib/shotTrack/pipeline";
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
    console.log(`  sightings ${sightings.ts} / ${sightings.native}; pins frame ${String(a.pinFrame)} / ${String(b.pinFrame)}; failure ${String(a.failure ?? "-")} / ${String(b.failure ?? "-")}`);
    report.push({ name, frames: frames.length, ts: { ms: Math.round(tsMs), jobs: round(tsTimes), reading: a }, native: { ms: Math.round(nMs), jobs: round(nativeTimes), hostMs: Math.round(host.ms), reading: b }, drift: moved, sightings });
  }
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(report, null, 2));
}

void main();
