/**
 * How steady the tracer's readings are under tiny brightness changes: each
 * regression video read by the app's own read (`app-read.ts`) with its gray
 * frames shifted a level, bent by a small gamma, or (an HDR video) decoded as
 * a phone's decoder gives it, and every reading printed beside the decisions
 * behind it, so the first decision that flips can be found.
 *
 *   npx tsx scripts/shot-tracker/stability.ts                       # every video in regress/expected.json
 *   npx tsx scripts/shot-tracker/stability.ts --only IMG_2986       # the videos whose name contains this
 *   npx tsx scripts/shot-tracker/stability.ts --tweaks 0,+1,-1,g0.98,g1.02,phone   # the default
 *   npx tsx scripts/shot-tracker/stability.ts --json out.json       # every row, for comparing two builds
 *   npx tsx scripts/shot-tracker/stability.ts --video some.mov      # a video not in the manifest (repeatable)
 *
 * A tweak is `0` (the plain read, `--gray full`), `+n` / `-n` (every level
 * moved by n, clamped), `gN` (the gamma N on 0..255) or `phone` (`--gray
 * phone`, only for an HDR video). Videos are found as `regress.ts` finds
 * them (`SHOT_CLIPS_DIR`). Each video is read in its own process, four at a
 * time. Per video the report gives each reading's spread (largest minus
 * smallest over the tweaks) and the decisions: the window, the frames read,
 * the calibration frame, the lanes kept, the release, touchdown and pin
 * frames, the sightings and the rack's first move.
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hdrSource, type GrayMode, type GrayTweak } from "./app-read";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const MARK = "@@stability@@";
const READINGS = ["laydown", "arrows", "breakpoint", "breakpointFeet", "pins", "launchSpeed", "entrySpeed"] as const;

/** A tweak's gray change: a level's offset or a gamma, clamped to 0..255. */
export function tweakOf(name: string): GrayTweak | null {
  if (name === "0" || name === "phone") return null;
  const lut = new Uint8ClampedArray(256);
  const off = /^[+-]\d+(\.\d+)?$/.test(name) ? Number(name) : null;
  const gamma = /^g\d+(\.\d+)?$/.test(name) ? Number(name.slice(1)) : null;
  if (off === null && gamma === null) throw new Error(`tweak ${name}: 0, +n, -n, gN or phone`);
  for (let v = 0; v < 256; v++) lut[v] = off !== null ? v + off : 255 * Math.pow(v / 255, gamma!);
  return (g) => {
    const out = new Uint8ClampedArray(g.length);
    for (let i = 0; i < g.length; i++) out[i] = lut[g[i]];
    return out;
  };
}

interface Row {
  tweak: string;
  readings: Record<string, string | null>;
  decisions: Record<string, unknown>;
  failure?: string;
}

const span = (xs: number[]) => (xs.length ? `${xs.length} ${xs[0]}-${xs[xs.length - 1]}` : "0");

/** Child: one video under every tweak, one marked line per tweak. */
async function child(path: string, tweaks: string[]): Promise<void> {
  const { appRead, traceRead } = await import("./app-read");
  const { tracedReading } = await import("./bench-readings");
  const hdr = await hdrSource(path);
  for (const tw of tweaks) {
    if (tw === "phone" && !hdr) continue;
    const gray: GrayMode = tw === "phone" ? "phone" : "full";
    const r = await appRead(path, gray, false, undefined, undefined, tweakOf(tw) ?? undefined);
    const row: Row = { tweak: tw, readings: {}, decisions: {} };
    if (!r) row.failure = "no shot read";
    else {
      const w = r.window;
      row.decisions.window = `${w?.foul?.toFixed(3) ?? "-"}..${w?.end.toFixed(3) ?? "-"} ${w?.by ?? "-"}`;
      row.decisions.frames = `${r.frames.length} ${r.frames[0].t.toFixed(3)}`;
      const out = traceRead(r.frames, "right", true);
      if (!out) row.failure = "no lane found";
      else {
        const t = tracedReading(out);
        for (const k of READINGS) row.readings[k] = (t[k] as string | null | undefined) ?? null;
        if (!out.result.ok) row.failure = String(t.failure);
        const d = out.debug;
        row.decisions.calib = out.calibFrame;
        row.decisions.found = out.lanesFound;
        if (out.steady) row.decisions.steady = `${out.steady.calibFrames.join("/")} kept ${out.steady.chosen}`;
        row.decisions.lanes = `${t.lanesKept ?? "-"}/${t.lanesDropped ?? "-"}`;
        row.decisions.check = out.laneCheck;
        row.decisions.release = t.releaseFrame;
        row.decisions.touch = t.touchdownFrame;
        row.decisions.pinFrame = t.pinFrame;
        row.decisions.pinsRead = t.pinsReadFrame;
        row.decisions.sight = span((t.sightings as number[] | undefined) ?? []);
        row.decisions.air = ((t.airborne as number[] | undefined) ?? []).length;
        row.decisions.reacq = d.reacquired?.length ?? 0;
        row.decisions.near = d.nearOnly ? 1 : 0;
        row.decisions.toPins = d.toPins?.length ?? 0;
        row.decisions.hand = out.result.ok ? out.result.hand : "-";
      }
    }
    process.stdout.write(`\n${MARK}${JSON.stringify(row)}\n`);
  }
}

function readInChild(path: string, tweaks: string[]): Promise<Row[]> {
  return new Promise((done, fail) => {
    const p = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), "--child", path, "--tweaks", tweaks.join(",")], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    p.stdout.on("data", (d: Buffer) => (out += d.toString()));
    p.stderr.on("data", (d: Buffer) => (err += d.toString()));
    p.on("error", fail);
    p.on("close", (code) => {
      const rows = out.split("\n").filter((l) => l.startsWith(MARK)).map((l) => JSON.parse(l.slice(MARK.length)) as Row);
      if (code === 0) done(rows);
      else fail(new Error(`read exited ${code}: ${(err || out).trim().split("\n").slice(-4).join(" | ")}`));
    });
  });
}

const value = (v: string | null | undefined) => (v ? Number(v.replace(/e$/, "")) : null);

/** Each reading's spread over the rows: largest minus smallest, `lost` where some rows read it and some did not. */
export function spreads(rows: { readings: Record<string, string | null> }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of READINGS) {
    const vs = rows.map((r) => value(r.readings[k]));
    const got = vs.filter((v): v is number => v !== null);
    const states = new Set(rows.map((r) => (r.readings[k] ? (r.readings[k]!.endsWith("e") ? "e" : "m") : "-")));
    if (!got.length) out[k] = "-";
    else out[k] = `${(Math.max(...got) - Math.min(...got)).toFixed(2)}${got.length < vs.length ? " lost" : ""}${states.size > 1 && got.length === vs.length ? " state" : ""}`;
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (k: string) => {
    const i = args.indexOf(k);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const tweaks = (opt("--tweaks") ?? "0,+1,-1,g0.98,g1.02,phone").split(",");
  for (const t of tweaks) tweakOf(t);
  const childPath = opt("--child");
  if (childPath) return child(childPath, tweaks);
  const manifest = JSON.parse(readFileSync(join(HERE, "regress", "expected.json"), "utf8")) as { videos: { file: string; from: "repo" | "release" }[] };
  const clipsDir = resolve(ROOT, process.env.SHOT_CLIPS_DIR ?? "scripts/shot-tracker/out/shot-clips");
  const only = opt("--only");
  const paths = manifest.videos.filter((e) => !only || e.file.includes(only)).map((e) => join(e.from === "repo" ? join(HERE, "fixtures", "clips") : clipsDir, e.file));
  args.forEach((a, i) => args[i - 1] === "--video" && paths.push(resolve(a)));
  const todo = paths.filter((p) => existsSync(p));
  for (const p of paths) if (!existsSync(p)) console.log(`skipped ${p}: not found`);
  const all: { video: string; rows: Row[] }[] = new Array(todo.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(4, cpus().length, todo.length) }, async () => {
      while (next < todo.length) {
        const i = next++;
        try {
          all[i] = { video: basename(todo[i]), rows: await readInChild(todo[i], tweaks) };
        } catch (e) {
          all[i] = { video: basename(todo[i]), rows: [] };
          console.log(`${basename(todo[i])}: ${(e as Error).message}`);
        }
        console.log(`read ${basename(todo[i])}`);
      }
    })
  );
  for (const { video, rows } of all) {
    console.log(`\n${video}`);
    for (const r of rows) {
      const rd = READINGS.map((k) => `${k.replace("breakpointFeet", "bpFt").replace("launchSpeed", "launch").replace("entrySpeed", "entry").replace("breakpoint", "bp")} ${r.readings[k] ? Number(value(r.readings[k])!.toFixed(2)) + (r.readings[k]!.endsWith("e") ? "e" : "") : "-"}`).join(" ");
      console.log(`  ${r.tweak.padEnd(6)} ${rd}${r.failure ? `  FAIL ${r.failure}` : ""}`);
      console.log(`         ${Object.entries(r.decisions).map(([k, v]) => `${k} ${String(v)}`).join(" | ")}`);
    }
    const s = spreads(rows);
    console.log(`  spread ${READINGS.map((k) => `${k} ${s[k]}`).join(", ")}`);
  }
  const jsonOut = opt("--json");
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(all, null, 1) + "\n");
}

if (process.argv[1]?.endsWith("stability.ts")) await main();
