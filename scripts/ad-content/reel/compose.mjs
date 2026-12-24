// Cuts the feature reel from the takes capture.mjs recorded.
//
//   REEL_OUT=/tmp/reel ADS_TTS_PYTHON=... ADS_TTS_MODELS=... \
//     node scripts/ad-content/reel/compose.mjs
//
// (npm run dev must be up: the compositor page is served by it.)
//
// The edit is the BEATS list below: for each beat, which take and which part
// of it, what the voice says, the caption, and where the camera, spotlight,
// circle and finger go, named by the marks capture.mjs wrote. From that, every
// frame is worked out here as plain numbers and drawn by reel.html, one at a
// time, so a zoom or a flip is as smooth in the file as it is on paper.
//
// The voice is Kokoro (voice.py beside record.mjs); music.py writes the music
// bed and the sound effects to the same cue list, and ffmpeg mixes them.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.REEL_BASE ?? "http://localhost:5173";
const OUT = resolve(process.env.REEL_OUT ?? "reel-out");
const FPS = 30;
const PREVIEW = process.env.REEL_PREVIEW; // "t1,t2,..." renders only those stills
// Another edit of the same takes: a module whose `beats(helpers)` and `voice`
// replace BEATS and VOICE below, and whose `name` names the file (shorts/).
const EDIT = process.env.REEL_EDIT ? await import(resolve(process.env.REEL_EDIT)) : null;

// --- Geometry ------------------------------------------------------------------

const APP_W = 390;
const APP_H = 844;
const S_FULL = 1.58; // phone scale when the whole device is in view
const FULL_TOP = 468; // the device's top edge then, just under a two-line caption
const FOCUS = { x: 540, y: 960 }; // where a zoomed subject sits: the middle of the clear area
// The device around the app, in app pixels (reel.html draws it): a bezel all
// round and the status bar above the app.
const BEZEL = 13;
const BAR = 50;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const easeIn = (k) => k * k * k;
const easeOutBack = (k) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};
const smooth = (k) => k * k * (3 - 2 * k);

// --- Takes ---------------------------------------------------------------------

const takes = {};
function take(name) {
  if (!takes[name]) {
    const t = JSON.parse(readFileSync(join(OUT, name, "take.json"), "utf8"));
    t.times = t.frames.map((f) => f.t);
    takes[name] = t;
  }
  return takes[name];
}
/** The frame on screen at time t of a take. */
function frameAt(name, t) {
  const tk = take(name);
  let lo = 0;
  let hi = tk.times.length - 1;
  if (t <= tk.times[0]) return `/takes/${name}/frames/${tk.frames[0].file}`;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tk.times[mid] <= t) lo = mid;
    else hi = mid - 1;
  }
  return `/takes/${name}/frames/${tk.frames[lo].file}`;
}
/** A mark by label ("tap-strike"), or the n-th of that label ("tap-strike#1"). */
function markOf(name, ref) {
  const [label, nth] = ref.split("#");
  const all = take(name).marks.filter((m) => m.label === label);
  const m = all[nth ? Number(nth) : 0];
  if (!m) throw new Error(`no mark ${ref} in take ${name}`);
  return m;
}
/** A time in a take: a number, or "label", "label+0.3", "label-0.2". */
function timeOf(name, ref) {
  if (typeof ref === "number") return ref;
  // Labels have dashes of their own ("tenth-0"), so a whole label wins first.
  const [label] = ref.split("#");
  if (take(name).marks.some((m) => m.label === label)) return markOf(name, ref).t;
  const m = /^(.*?)([+-]\d+(?:\.\d+)?)$/.exec(ref);
  if (!m) throw new Error(`bad time ${ref}`);
  return markOf(name, m[1]).t + Number(m[2]);
}
/** Boxes, in app pixels: a mark's boxes, or boxes given as they are. */
function boxesOf(name, ref) {
  if (!ref) return [];
  if (typeof ref === "string") return markOf(name, ref).boxes;
  return [ref].flat();
}
function union(boxes) {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
}
const FULL = { x: 0, y: 0, w: APP_W, h: APP_H };

// --- The edit --------------------------------------------------------------------
//
// Times in a beat are the take's own (marks or seconds). `cam` is a list of
// camera stops: from `at`, move over `ease` seconds to frame `box` at zoom `z`
// (1 is the whole phone). `spots` light boxes and dim the rest; `circles`
// draw a ring round a box. Taps in the beat's range get the finger and a
// ripple on their own. `trans` is how the beat comes in: cut, flip, whip, zoom,
// or none (the same take carrying on, so there is nothing to cut). `fan` deals
// several takes' frames out side by side instead of one phone.

const box = (name, ref, i = 0) => markOf(name, ref).boxes[i];
// The scorer pulled back a little: the whole card at the top down to the notes,
// so a beat that opens on it shows where on the screen it is before going in.
const WIDE = { x: 0, y: 56, w: 390, h: 340 };

const BEATS = EDIT ? EDIT.beats({ box, boxesOf, WIDE, FULL }) : [
  // Hook: the line drawn over a PBA pattern's oil, captioned from frame one,
  // the lane filling the frame from the caption down.
  { id: "hook", take: "patterns", from: "tap-try+0.36", to: "tap-try+1.75", dur: 1.75, caption: "Still guessing|<em>your line</em>?", vo: "hook", instant: true,
    cam: [{ at: "tap-try+0.36", box: { x: 0, y: 95, w: 390, h: 605 }, z: 1.42, fy: 1210, ease: 0 },
          { at: "tap-try+0.4", box: { x: 0, y: 95, w: 390, h: 605 }, z: 1.55, fy: 1210, ease: 1.4 }] },
  // Then the scorer, pulled back to the whole phone.
  { id: "all", take: "game", from: 0.1, to: "ball-1.05", caption: "Headpin <em>tracks it all</em>.", vo: "all", trans: "flip",
    cam: [{ at: 0.1, box: WIDE, z: 1.35, ease: 0 }, { at: 0.2, box: FULL, z: 1, ease: 0.9 }] },

  // The game, frames 8 to 10. Each beat opens wide enough to see where on the
  // scorer it is, then goes in on the one thing it is about.
  { id: "ball", take: "game", from: "ball-1.05", to: "tap-pick+0.4", dur: 2.5, freeze: "tap-pick+0.03", caption: "Pick <em>your ball</em>.", vo: "ball", trans: "none",
    cam: [{ at: "ball-1.05", box: FULL, z: 1.025, ease: 0 },
          { at: "ball-0.35", box: "ball", z: 2.1, ease: 0.5 },
          { at: "tap-ball-0.12", box: "picker", z: 1.12, ease: 0.28 }],
    // The picker closes the instant it is tapped: hold its last frame while
    // the tap's ripple plays, so the row is what the eye ends on.
    spots: [{ from: "ball+0.1", to: "tap-ball+0.15", boxes: "ball" },
            { from: "pick", to: "tap-pick+0.4", boxes: "pick" }] },
  // The line typed in, then the eye beside it lit and tapped.
  { id: "line", take: "game", from: "tap-pick+0.45", to: "tap-eye+0.1", dur: 2.25, caption: "Set <em>your line</em>.", vo: "line", trans: "cut",
    cam: [{ at: "tap-pick+0.45", box: FULL, z: 1, ease: 0 }, { at: "tap-stance", box: "intended", z: 2.3, ease: 0.45 }],
    spots: [{ from: "eye", to: "tap-eye+0.1", boxes: "eye" }] },
  // The visualizer opening from that tap, the camera pulling back to the lane.
  { id: "lane", take: "game", from: "tap-eye+0.1", to: "lane-held", caption: "See it <em>on the lane</em>.", vo: "lane", trans: "none",
    cam: [{ at: "tap-eye+0.1", box: "intended", z: 2.36, ease: 0 },
          { at: "tap-eye+0.2", box: { x: 0, y: 95, w: 390, h: 605 }, z: 1.42, fy: 1210, ease: 0.6 }] },
  { id: "strike", take: "game", from: "strike-wide", to: "frame8+0.45", dur: 2.0, caption: "<em>Strike!</em>", vo: "strike", trans: "zoom",
    cam: [{ at: "strike-wide", box: WIDE, z: 1.3, ease: 0 },
          { at: "strike-0.2", box: box("game", "strike", 0), z: 2.2, ease: 0.45 },
          { at: "tap-strike+0.12", box: box("game", "frame8"), z: 2.6, ease: 0.3 }],
    spots: [{ from: "strike+0.1", to: "tap-strike+0.1", boxes: [box("game", "strike", 0)] },
            { from: "tap-strike+0.35", to: "frame8+0.45", boxes: "frame8" }] },
  // From the strike's frame, a pan down and across to the ball and line
  // already filled in for the next shot: no cut, no pulling back.
  { id: "carry", take: "game", from: "carry", to: "carry+1.45", caption: "Your line carries over|<em>to the next shot</em>.", vo: "carry", trans: "none",
    cam: [{ at: "carry", box: box("game", "frame8"), z: 2.66, ease: 0 }, { at: "carry+0.08", box: "carry", z: 2.15, ease: 0.7 }],
    spots: [{ from: "carry+0.7", to: "carry+1.45", boxes: "carry" }] },
  // The same screen as the carry, so no cut: from where that shot ends, an
  // ease back to the moves with the whole line beside them.
  { id: "move", take: "game", from: "carry+1.45", to: "moved+0.35", caption: "Went high? Move in|<em>2-1 with one tap.</em>", capSize: 76, vo: "move", trans: "none",
    cam: [{ at: "carry+1.45", box: "carry", z: 2.2, ease: 0 },
          { at: "carry+1.5", box: [box("game", "moves", 0), ...boxesOf("game", "moved")], z: 1.55, ease: 0.55 }],
    circles: [{ at: "moves", box: [box("game", "moves", 0)], dur: 0.5 }],
    spots: [{ from: "moved", to: "moved+0.35", boxes: "moved" }] },
  { id: "spare", take: "game", from: "ten-0.55", to: "frame9+0.35", caption: "Pin 10 <em>again??</em>|Spare line's set.", vo: "spare", trans: "cut",
    cam: [{ at: "ten-0.55", box: WIDE, z: 1.3, ease: 0 },
          { at: "ten-0.4", box: "deck", z: 1.85, ease: 0.35 },
          { at: "tap-next+0.1", box: "spare-set", z: 2.0, ease: 0.3 },
          // Then back out to the whole card: the tap and the score it makes, both lit.
          { at: "spare-0.4", box: WIDE, z: 1.3, ease: 0.35 }],
    circles: [{ at: "ten-0.05", box: "ten", dur: 0.4 }],
    spots: [{ from: "tap-next+0.4", to: "spare-0.45", boxes: "spare-set" },
            { from: "spare-0.05", to: "frame9+0.35", boxes: "spare" }] },
  { id: "tenth", take: "game", from: "tenth-0-0.15", to: "frame10+0.5", caption: "Strike out <em>the tenth</em>.", vo: "tenth", trans: "cut",
    // The overview held: Strike and the tenth frame lit while it fills. The
    // third strike ends the game, and the app's "Game 1 is in the books"
    // pushes the card down, so the light follows the frame to where it went.
    cam: [{ at: "tenth-0-0.15", box: WIDE, z: 1.3, ease: 0 }],
    spots: [{ from: "tenth-0-0.05", to: "tap-tenth-2+0.05", boxes: "tenth-0" },
            { from: "tap-tenth-2+0.05", to: "frame10+0.5", boxes: "frame10" }] },
  // Then the rest of what a bowler gets for free, flicked past one screen to a
  // line under one pill. Only screens the free app has: a bowler who installs
  // from this finds every one of them open (ADR-154).
  { id: "games", pad: 0.02, take: "history", from: "list", to: "list+0.9", caption: "Unlimited <em>games</em>.", vo: "games", trans: "whip", kicker: "free" },
  // Cut in and out, with the light on from the first frame: a flip or a whip
  // would show the card under it for a moment.
  { id: "average", pad: 0.02, take: "stats", from: "top", to: "top+1.1", caption: "Average <em>and trends</em>.", vo: "average", trans: "cut", kicker: "free",
    cam: [{ at: "top", box: [box("stats", "average"), box("stats", "trend")], z: 1.3, ease: 0 }],
    // The light stays on the free numbers, and the card under them, which is
    // Pro, goes dark: the reel shows only what the free app has.
    spots: [{ from: "top", to: "top+1.1", dim: 1, instant: true, boxes: [box("stats", "average"), box("stats", "trend")] }] },
  { id: "arsenal", pad: 0.02, take: "arsenal", from: "list", to: "list+1.2", caption: "Your whole <em>arsenal</em>.", vo: "arsenal", trans: "cut", kicker: "free" },
  { id: "balls", pad: 0.02, take: "catalog", from: "scroll", to: "scrolled-0.2", dur: 1.25, caption: "Hundreds of <em>balls</em>.", vo: "balls", trans: "flip", kicker: "free" },
  { id: "oil", pad: 0.02, take: "patterns", from: "graph-0.2", to: "graph+0.6", caption: "Oil <em>patterns</em>.", vo: "oil", trans: "whip", kicker: "free" },
  { id: "free", caption: "All free.|<em>No limits. No account.</em>", capSize: 78, vo: "free", trans: "zoom", min: 1.75, pad: 0.15, kicker: "free",
    fan: [{ take: "history", at: "list+0.9" }, { take: "arsenal", at: "list+1" }, { take: "game", at: "lane-held" },
          { take: "catalog", at: "scrolled" }, { take: "patterns", at: "graph+0.6" }] },

  { id: "end", end: true, vo: "end", trans: "zoom", min: 3.0 }
];

/** What the voice says, keyed by beat. Written to be heard: "Head pin" is two
 *  words so the p is not swallowed. */
const VOICE = EDIT ? EDIT.voice : {
  // Kokoro says this flat, like a statement: tone.py lifts the last word.
  hook: { parts: [{ text: "Still guessing your line?", tone: "question" }] },
  all: "Head pin tracks it all.",
  ball: "Pick your ball.",
  line: "Set your line.",
  lane: "See it on the lane.",
  strike: "Strike!",
  carry: "Your line carries over to the next shot.",
  move: "Went high? Move in two and one, with one tap.",
  // Fed up, then helpful: the first half drawn out and swung by tone.py.
  spare: { parts: [{ text: "Pin ten... again?", speed: 0.95, tone: "exasperated" }, { text: "Your spare line's already set." }], gap: 0.12 },
  tenth: "Strike out the tenth.",
  // The montage is read quicker, one line to a flick.
  games: ["Unlimited games.", 1.25],
  average: ["Average and trends.", 1.25],
  arsenal: ["Your whole arsenal.", 1.25],
  balls: ["Hundreds of balls.", 1.25],
  oil: ["Oil patterns.", 1.25],
  free: ["All of it free. No limits, no account.", 1.15],
  end: "Head pin. Free on the App Store."
};

// --- Voice -----------------------------------------------------------------------

function speak() {
  // A recorded voice (EDIT.recorded: { file, clips: { key: [from, to] } }) is
  // cut into one clip per beat, in place of Kokoro.
  if (EDIT?.recorded) {
    const dir = join(OUT, "voice");
    execFileSync("mkdir", ["-p", dir]);
    const { file, clips } = EDIT.recorded;
    return Object.fromEntries(Object.entries(clips).map(([key, [from, to]]) => {
      const out = join(dir, `${key}-rec-${createHash("sha1").update(`${file}@${from}-${to}`).digest("hex").slice(0, 12)}.wav`);
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-ss", String(from), "-to", String(to), "-ac", "1", "-ar", "24000", out]);
      return [key, { file: out, seconds: to - from }];
    }));
  }
  const python = process.env.ADS_TTS_PYTHON;
  if (!python || !process.env.ADS_TTS_MODELS) throw new Error("ADS_TTS_PYTHON and ADS_TTS_MODELS must be set (see ../voice.py).");
  const dir = join(OUT, "voice");
  execFileSync("mkdir", ["-p", dir]);
  const base = Number(process.env.ADS_TTS_SPEED ?? "1.0");
  const voiceName = process.env.ADS_TTS_VOICE ?? "af_heart";
  const hash = (s) => createHash("sha1").update(s).digest("hex").slice(0, 12);
  // A line is a string, [text, speed], { parts: [{ text, speed, tone }], gap },
  // or { flow: [[key, text], ...] }: one breath, said once and cut at its
  // pauses, one clip to each key's beat, so a sentence that runs over several
  // shots keeps the shape a person gives it instead of restarting on every cut.
  const flows = Object.entries(VOICE).filter(([, line]) => line.flow).map(([, line]) => {
    const speed = line.speed ?? base;
    const text = line.flow.map(([, t]) => t).join(" ");
    const id = hash(`v2:${voiceName}@${speed}\n${text}`);
    return { text, speed, phrases: line.flow.map(([, t]) => t), keys: line.flow.map(([k]) => k), outs: line.flow.map(([k]) => join(dir, `${k}-${id}-flow.wav`)) };
  });
  const lines = Object.entries(VOICE).filter(([, line]) => !line.flow).map(([key, line]) => {
    const parts = (line.parts ?? [{ text: [line].flat()[0], speed: [line].flat()[1] }]).map((p) => {
      const speed = p.speed ?? base;
      return { ...p, speed, out: join(dir, `${key}-${hash(`v2:${voiceName}@${speed}\n${p.text}`)}.wav`) };
    });
    const plain = parts.length === 1 && !parts[0].tone;
    const out = plain ? parts[0].out : join(dir, `${key}-${hash(JSON.stringify([parts, line.gap ?? 0.15]))}-toned.wav`);
    return { key, parts, plain, gap: line.gap ?? 0.15, out };
  });
  const run = (script, jobs) =>
    Object.fromEntries(
      execFileSync(python, [script], { input: JSON.stringify(jobs), encoding: "utf8", env: process.env })
        .trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).map((r) => [r.out, r.seconds])
    );
  const seconds = run(join(HERE, "..", "voice.py"), [
    ...lines.flatMap((l) => l.parts.map(({ text, speed, out }) => ({ text, speed, out }))),
    ...flows.map(({ text, speed, outs, phrases }) => ({ text, speed, outs, phrases }))
  ]);
  const toned = lines.filter((l) => !l.plain);
  Object.assign(seconds, run(join(HERE, "tone.py"), toned.map((l) => ({ parts: l.parts.map((p) => ({ in: p.out, tone: p.tone ?? null })), gap: l.gap, out: l.out }))));
  return Object.fromEntries([
    ...lines.map((l) => [l.key, { file: l.out, seconds: seconds[l.out] }]),
    ...flows.flatMap((f) => f.keys.map((k, i) => [k, { file: f.outs[i], seconds: seconds[f.outs[i]] }]))
  ]);
}

// --- Timeline ------------------------------------------------------------------------

/** Beat lengths: at least the beat's line, and a whole number of eighth notes
 *  of the 120 BPM bed (0.25 s), so every cut lands on the music. */
const GRID = 0.25;
function timeline(voice) {
  const out = BEATS.map((b0) => {
    const b = { ...b0 };
    // The clip carries no silence of its own, so the pad is the whole pause.
    const line = b.vo && !b.captionKey ? voice[b.vo].seconds + (b.pad ?? 0.3) : 0;
    let natural;
    if (b.end) natural = Math.max(b.min ?? 3, voice[b.vo].seconds + 0.7);
    else if (b.fan) natural = Math.max(b.min ?? 1, line);
    else {
      const span = timeOf(b.take, b.to) - timeOf(b.take, b.from);
      // `rate` lets a beat play its take faster than the usual 1.6, so the
      // picture keeps up with a voice that no longer waits for it.
      natural = Math.max(b.dur ?? Math.max(span / (b.rate ?? 1.6), 0.9), line);
    }
    b.dur = Math.ceil(natural / GRID - 1e-6) * GRID;
    return b;
  });
  // A run of beats under one caption carries its line across all of them:
  // the last one grows until the line fits.
  for (let i = 0; i < out.length; i++) {
    const key = out[i].captionKey;
    if (!key || (i > 0 && out[i - 1].captionKey === key)) continue;
    let j = i;
    while (out[j + 1]?.captionKey === key) j++;
    const run = out.slice(i, j + 1).reduce((a, b) => a + b.dur, 0);
    const need = voice[out[i].vo].seconds + 0.15;
    if (run < need) out[j].dur += Math.ceil((need - run) / GRID - 1e-6) * GRID;
  }
  let t = 0;
  for (const b of out) {
    b.start = t;
    if (b.take) {
      b.src0 = timeOf(b.take, b.from);
      b.src1 = timeOf(b.take, b.to);
      // `rate` pins the playback speed (1 = real time), so a long beat over a
      // still screen can time its camera stops in plain seconds after `from`.
      b.speed = b.rate ?? clamp((b.src1 - b.src0) / b.dur, 0.25, 3);
    }
    t += b.dur;
  }
  return out;
}

// --- Per-frame state ------------------------------------------------------------------

/** Camera at local time u of a beat: { s, x, y } for the phone's top left. */
function cameraAt(beat, u) {
  const stops = (beat.cam ?? [{ at: beat.src0, box: FULL, z: 1 }]).map((c) => ({
    t: (timeOf(beat.take, c.at) - beat.src0) / beat.speed,
    box: union(boxesOf(beat.take, c.box)),
    z: c.z,
    fy: c.fy ?? FOCUS.y,
    ease: c.ease ?? 0.4
  }));
  const pose = (st) => ({ cx: st.box.x + st.box.w / 2, cy: st.box.y + st.box.h / 2, z: st.z, fy: st.fy });
  let p = pose(stops[0]);
  for (const st of stops.slice(1)) {
    if (u <= st.t) break;
    const k = st.ease > 0 ? easeInOut(clamp((u - st.t) / st.ease)) : 1;
    const q = pose(st);
    p = { cx: lerp(p.cx, q.cx, k), cy: lerp(p.cy, q.cy, k), z: lerp(p.z, q.z, k), fy: lerp(p.fy, q.fy, k) };
  }
  // A slow push the whole beat long, so no shot is ever quite still.
  const z = p.z * (beat.zFix ?? 1) * (1 + 0.025 * (u / beat.dur));
  const s = S_FULL * z;
  const k = smooth(clamp((z - 1.04) / 0.3));
  // x, y is the app's own top left; the device's edges are BEZEL (and BAR)
  // further out.
  const fullX = 540 - (APP_W * s) / 2;
  const fullY = FULL_TOP + (BEZEL + BAR) * s - (z - 1) * 260;
  let x = lerp(fullX, FOCUS.x - s * p.cx, k);
  let y = lerp(fullY, p.fy - s * p.cy, k);
  // Zoomed in, the device runs off both sides rather than one edge drifting
  // into the frame, and never drops below where it stands when whole.
  if ((APP_W + 2 * BEZEL) * s >= 1080) x = clamp(x, 1080 - (APP_W + BEZEL) * s, BEZEL * s);
  if (k > 0.5) {
    const top = y - (BEZEL + BAR) * s;
    const bottom = y + (APP_H + BEZEL) * s;
    if (top > FULL_TOP) y -= top - FULL_TOP;
    else if (bottom < 1920) y += Math.min(1920 - bottom, FULL_TOP - top);
  }
  return { s, x, y: y + (beat.dyFix ?? 0) };
}
const toCanvas = (cam, b, pad = 0) => ({
  x: cam.x + cam.s * b.x - pad,
  y: cam.y + cam.s * b.y - pad,
  w: cam.s * b.w + pad * 2,
  h: cam.s * b.h + pad * 2
});

/** A hand-drawn ring round a box: a little more than one turn, a little uneven. */
function ringPath(b, seed) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const rx = b.w / 2 + 34;
  const ry = b.h / 2 + 30;
  const pts = [];
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI * 0.62 + (i / n) * Math.PI * 2.18;
    const wob = 1 + 0.035 * Math.sin(a * 3 + seed) + 0.02 * (i / n);
    pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
  }
  return "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L");
}

/** Caption words: "Pick <em>your ball</em>." becomes words, some lit; "|"
 *  forces a line break, so no word is left alone on a line. */
function words(html) {
  const out = [];
  let em = false;
  for (const part of html.split(/(<\/?em>|\|)/)) {
    if (part === "<em>") em = true;
    else if (part === "</em>") em = false;
    else if (part === "|") out.push({ br: true });
    else for (const w of part.split(/(?<= )/)) {
      if (w.trim()) out.push({ text: w, em });
      // A space right after </em> belongs to the lit word before it.
      else if (out.length && !out[out.length - 1].br && !out[out.length - 1].text.endsWith(" ")) out[out.length - 1].text += " ";
    }
  }
  return out;
}

function captionAt(beats, i, u) {
  const b = beats[i];
  if (!b.caption && !b.captionKey) return null;
  const key = b.captionKey ?? b.id;
  const first = beats.findIndex((x) => (x.captionKey ?? x.id) === key);
  const html = beats[first].caption;
  let lastIdx = i;
  while (beats[lastIdx + 1] && (beats[lastIdx + 1].captionKey ?? beats[lastIdx + 1].id) === key) lastIdx++;
  const since = b.start + u - beats[first].start;
  const until = beats[lastIdx].start + beats[lastIdx].dur - (b.start + u);
  let j = 0;
  const ws = words(html).map((w) => {
    if (w.br) return w;
    // Words pop in 50 ms apart and hold to the cut. The opening caption is
    // there from the first frame.
    const k = beats[first].instant ? 1 : clamp((since - j++ * 0.05) / 0.2);
    const out = clamp((0.06 - until) / 0.06);
    return {
      text: w.text,
      em: w.em,
      opacity: Math.min(1, easeOut(k) * 1.4) * (1 - out),
      dy: (1 - easeOutBack(k)) * 34,
      scale: 0.88 + 0.12 * easeOutBack(k),
      blur: (1 - k) * 4
    };
  });
  return { key, words: ws, size: beats[first].capSize };
}

const RIPPLE = 0.45;
const LEAD = 0.3;

function beatFrame(beats, i, u) {
  const b = beats[i];
  const f = { phones: [], ripples: [], circles: [] };
  if (b.end) return f;
  if (b.fan) {
    // The screens dealt out in a fan, one after another, each landing on top
    // of the one before it.
    const s = 0.66;
    const n = b.fan.length;
    b.fan.forEach((it, j) => {
      const k = clamp((u - j * 0.06) / 0.35);
      const side = j - (n - 1) / 2; // -2.5 .. 2.5 for six
      const cx = 540 + side * 156;
      const cy = 1090 + Math.abs(side) * Math.abs(side) * 6 - 14 * (u / b.dur);
      // The device's centre at cx, cy; the app inside it.
      const x = cx - ((APP_W + 2 * BEZEL) * s) / 2 + BEZEL * s;
      const y = cy - ((APP_H + BAR + 2 * BEZEL) * s) / 2 + (BEZEL + BAR) * s;
      f.phones.push({ key: `fan${j}`, src: frameAt(it.take, timeOf(it.take, it.at)), x, y: y + (1 - easeOut(k)) * 120, s,
        opacity: easeOut(k), z: j + 1,
        rotZ: side * 4.2 * easeOutBack(k), scale: 0.8 + 0.2 * easeOutBack(k) + 0.03 * (u / b.dur) });
    });
    return f;
  }
  let src = Math.min(b.src0 + u * b.speed, b.src1);
  if (b.freeze) src = Math.min(src, timeOf(b.take, b.freeze));
  const cam = cameraAt(b, u);
  f.phones.push({ key: "a", src: frameAt(b.take, src), x: cam.x, y: cam.y, s: cam.s, opacity: 1 });
  const local = (ref) => (timeOf(b.take, ref) - b.src0) / b.speed;

  // Spotlight: the lit boxes of whichever spot is on, faded in and out. A
  // spot that starts as another ends takes over from it without the dimming
  // lifting in between, so the screen does not flash.
  const spots = b.spots ?? [];
  spots.forEach((sp, j) => {
    const a = local(sp.from);
    const z = local(sp.to);
    if (u < a || u > z) return;
    const joinedIn = j > 0 && Math.abs(local(spots[j - 1].to) - a) < 0.12;
    const joinedOut = j < spots.length - 1 && Math.abs(local(spots[j + 1].from) - z) < 0.12;
    const fadeIn = joinedIn || sp.instant ? 1 : easeOut(clamp((u - a) / 0.18));
    const fadeOut = joinedOut || sp.instant ? 1 : clamp((z - u) / 0.14);
    const k = Math.min(fadeIn, fadeOut);
    const pad = joinedIn || sp.instant ? 10 : 10 + (1 - easeOut(clamp((u - a) / 0.25))) * 26;
    f.spot = {
      alpha: (sp.dim ?? 0.64) * k,
      rim: sp.rim === false ? 0 : k,
      holes: boxesOf(b.take, sp.boxes).map((bx) => ({ ...toCanvas(cam, bx, pad), r: 22 }))
    };
  });
  // Circles.
  b.circles?.forEach((c, j) => {
    const a = local(c.at);
    const z = a + (c.dur ?? 0.6) + 0.5;
    if (u < a || u > z) return;
    const box = toCanvas(cam, union(boxesOf(b.take, c.box)));
    f.circles.push({ d: ringPath(box, j + i), progress: easeOut(clamp((u - a) / 0.38)), opacity: clamp((z - u) / 0.2) });
  });
  // Finger and ripples for the taps in range.
  const taps = take(b.take).marks.filter((m) => m.tap && m.t >= b.src0 - 0.02 && m.t <= b.src1);
  if (taps.length) {
    const ts = taps.map((m) => ({ u: (m.t - b.src0) / b.speed, x: m.tap.x, y: m.tap.y, drag: !!m.drag }));
    const first = ts[0];
    const last = ts[ts.length - 1];
    if (u >= first.u - LEAD - 0.15 && u <= last.u + 0.35) {
      // Where the finger is: travelling to the next tap, resting after one.
      let pos = { x: first.x, y: first.y + 160 };
      let press = 0;
      for (let j = 0; j < ts.length; j++) {
        const tp = ts[j];
        const prev = j ? { x: ts[j - 1].x, y: ts[j - 1].y } : { x: first.x, y: first.y + 160 };
        // A drag step follows the one before it as it happened, held down.
        const lead = tp.drag && j ? Math.max(0.001, tp.u - ts[j - 1].u) : LEAD;
        if (u < tp.u - lead) { pos = prev; break; }
        if (u < tp.u) { const k = tp.drag ? (u - (tp.u - lead)) / lead : easeInOut((u - (tp.u - lead)) / lead); pos = { x: lerp(prev.x, tp.x, k), y: lerp(prev.y, tp.y, k) }; if (tp.drag && j && ts[j - 1].drag) press = 1; break; }
        pos = { x: tp.x, y: tp.y };
        const next = ts[j + 1];
        if (tp.drag && next?.drag && u < next.u) press = 1;
        else if (u < tp.u + 0.18) press = Math.sin(((u - tp.u) / 0.18) * Math.PI);
      }
      const c = toCanvas(cam, { x: pos.x, y: pos.y, w: 0, h: 0 });
      const vis = Math.min(clamp((u - (first.u - LEAD - 0.15)) / 0.15), clamp((last.u + 0.35 - u) / 0.15));
      f.finger = { x: c.x + 18, y: c.y + 22, opacity: 0.95 * vis, scale: 1 - 0.22 * press };
    }
    for (const [j, tp] of ts.entries()) {
      if (tp.drag && j && ts[j - 1].drag) continue;
      if (u < tp.u || u > tp.u + RIPPLE) continue;
      const k = (u - tp.u) / RIPPLE;
      const c = toCanvas(cam, { x: tp.x, y: tp.y, w: 0, h: 0 });
      f.ripples.push({ x: c.x, y: c.y, size: 40 + 130 * easeOut(k), opacity: 1 - k });
    }
  }
  return f;
}

/** The whole frame at time t: the beat, its transition in, the next one's out. */
function frameAtTime(beats, t) {
  let i = beats.findIndex((b) => t < b.start + b.dur);
  if (i < 0) i = beats.length - 1;
  const b = beats[i];
  const u = t - b.start;
  const T = 0.16; // half a transition
  let f = beatFrame(beats, i, u);
  const cap = captionAt(beats, i, u);
  f.caption = cap;
  f.kicker = kickerAt(beats, i, u);
  // `brandOpen` puts the App Store icon and name over the opening beat, so the
  // first second already says whose app this is.
  f.brand = i === 0 && !b.end && !!EDIT?.brandOpen;
  if (f.kicker && f.caption) f.caption.top = 372;
  // Two lines under the pill run lower: the solid band behind them does too.
  f.scrim = f.kicker && f.caption?.words.some((w) => w.br) ? 700 : 610;

  // Out: the last T of a beat hands over to the next one's way in.
  const nb = beats[i + 1];
  if (nb && b.dur - u < T && nb.trans !== "cut" && nb.trans !== "none") {
    const k = 1 - (b.dur - u) / T;
    for (const p of f.phones) applyOut(p, nb.trans, k);
    // A lit box goes on the way out, but the dimming stays, so what it hid
    // (a Pro number, say) never shows in the blur of the cut.
    if (f.spot) f.spot = { ...f.spot, holes: [], rim: 0 };
    f.circles = []; f.finger = null; f.ripples = [];
  }
  // In.
  if (u < T && b.trans !== "cut" && b.trans !== "none" && i > 0) {
    const k = u / T;
    for (const p of f.phones) applyIn(p, b.trans, k);
    if (b.trans === "flip" || b.trans === "whip") f.flash = 0.12 * (1 - k);
  }
  if (b.trans === "cut" && u < 0.1 && i > 0) for (const p of f.phones) p.scale = 1.035 - 0.035 * (u / 0.1);

  // End card.
  if (b.end) {
    const items = [0, 1, 2, 3, 4].map((j) => {
      const k = j === 0 ? clamp(u / 0.22) : clamp((u - 0.05 - j * 0.07) / 0.3);
      return { opacity: j === 0 ? 1 : easeOut(k), dy: (1 - easeOutBack(k)) * 50, scale: j === 0 ? 0.75 + 0.25 * easeOutBack(k) : 1 };
    });
    // The address kicks on every beat of the music.
    const beat = (t % 0.5) / 0.5;
    if (u > 0.5) items[3].scale = 1 + 0.06 * Math.exp(-beat * 6);
    f.end = { items };
    f.caption = null;
    f.kicker = null;
  }
  f.bg = { g1: [-200 + 120 * Math.sin(t * 0.35), -250 + 90 * Math.cos(t * 0.3)], g2: [500 + 80 * Math.cos(t * 0.27), 1250 + 100 * Math.sin(t * 0.33)] };
  return f;
}
/** The pill over the caption, held across a run of beats with the same one:
 *  it comes in with the first, stays put through the cuts, and goes with the
 *  last, so the montage reads as one list. */
const KICKERS = { free: "Free", pro: "Pro" };
function kickerAt(beats, i, u) {
  const kind = beats[i].kicker;
  if (!kind) return null;
  let a = i;
  while (beats[a - 1]?.kicker === kind) a--;
  let z = i;
  while (beats[z + 1]?.kicker === kind) z++;
  const since = beats[i].start + u - beats[a].start;
  const until = beats[z].start + beats[z].dur - (beats[i].start + u);
  const k = clamp(since / 0.28);
  return { kind, text: KICKERS[kind], opacity: Math.min(easeOut(k), clamp(until / 0.12)), scale: 0.7 + 0.3 * easeOutBack(k) };
}
function applyOut(p, kind, k) {
  if (kind === "flip") { p.rotY = -90 * easeIn(k); p.scale = 1 - 0.06 * k; }
  else if (kind === "whip") { p.x -= 1300 * easeIn(k); p.blur = 18 * k; }
  else if (kind === "zoom") { p.scale = 1 + 0.4 * easeIn(k); p.blur = 10 * k; }
}
function applyIn(p, kind, k) {
  if (kind === "flip") { p.rotY = 90 * (1 - easeOut(k)); p.scale = 0.94 + 0.06 * k; }
  else if (kind === "whip") { p.x += 1300 * (1 - easeOut(k)); p.blur = 18 * (1 - k); }
  else if (kind === "zoom") { p.scale = 0.84 + 0.16 * easeOut(k); p.blur = 8 * (1 - k); }
}

// --- Sound cues ---------------------------------------------------------------------

function cues(beats, voice) {
  const out = [];
  for (const [i, b] of beats.entries()) {
    if (i > 0 && b.trans !== "cut" && b.trans !== "none") out.push({ t: b.start - 0.12, kind: b.trans === "zoom" ? "swoosh" : "whoosh" });
    if (b.vo && voice[b.vo]) out.push({ t: b.start + 0.06, kind: "vo", file: voice[b.vo].file });
    if (b.end) out.push({ t: b.start, kind: "impact" }, { t: b.start - 1.6, kind: "riser" });
    if (!b.take) continue;
    for (const m of take(b.take).marks.filter((m) => m.tap && !m.dragging && m.t >= b.src0 && m.t <= b.src1)) out.push({ t: b.start + (m.t - b.src0) / b.speed, kind: "tick" });
    // A pop when a spotlight comes on, not when one takes over from another.
    (b.spots ?? []).forEach((sp, j, all) => {
      if (j > 0 && Math.abs(timeOf(b.take, all[j - 1].to) - timeOf(b.take, sp.from)) < 0.12) return;
      out.push({ t: b.start + (timeOf(b.take, sp.from) - b.src0) / b.speed, kind: "pop" });
    });
    for (const c of b.circles ?? []) out.push({ t: b.start + (timeOf(b.take, c.at) - b.src0) / b.speed, kind: "scribble" });
  }
  return out.filter((c) => c.t >= 0);
}

// A lit box or a drawn ring never rises into the caption: where one would,
// the camera for that whole beat sits lower by just enough, so the words
// never cross a highlight (d42's layout beat once did).
const CAP_TOP = 300;
const CAP_LINE = 86 * 1.04;
const CAP_GAP = 34;
function capBottom(beats, i) {
  const b = beats[i];
  if (!b.caption && !b.captionKey) return 0;
  const key = b.captionKey ?? b.id;
  const html = beats.find((x) => (x.captionKey ?? x.id) === key).caption ?? "";
  return (b.kicker ? 372 : CAP_TOP) + html.split("|").length * CAP_LINE + CAP_GAP;
}
function litTops(b, u, cam) {
  const local = (ref) => (timeOf(b.take, ref) - b.src0) / b.speed;
  const tops = [];
  for (const sp of b.spots ?? []) {
    // A spot with no rim only masks the screen around what it leaves lit.
    if (sp.rim === false) continue;
    if (u < local(sp.from) || u > local(sp.to)) continue;
    for (const bx of boxesOf(b.take, sp.boxes)) { const r = toCanvas(cam, bx, 10); tops.push([r.y, r.y + r.h, r.x, r.x + r.w]); }
  }
  for (const c of b.circles ?? []) {
    const a = local(c.at);
    if (u < a || u > a + (c.dur ?? 0.6) + 0.5) continue;
    const r = toCanvas(cam, union(boxesOf(b.take, c.box)));
    tops.push([r.y - 24, r.y + r.h + 24, r.x - 24, r.x + r.w + 24]);
  }
  return tops;
}
function clearCaption(beats) {
  // The apps' own caption strip and side buttons: a lit box stays above the
  // first, and clear of the second where they sit.
  const fits = (b, floor) => {
    let top = Infinity, ok = true;
    for (let u = 0; u <= b.dur; u += 0.04) for (const [y0, y1, , x1] of litTops(b, u, cameraAt(b, u))) {
      top = Math.min(top, y0);
      if (y1 > 1560 || (x1 > 960 && y1 > 1180)) ok = false;
    }
    return { top, ok };
  };
  beats.forEach((b, i) => {
    if (b.end || b.fan || !b.take || (!b.spots && !b.circles)) return;
    const floor = capBottom(beats, i) || 0;
    // Zoom out a step at a time until the lit boxes fit between the words
    // and the apps' buttons; the camera then sits just low enough.
    for (let z = 1; z >= 0.6; z -= 0.05) {
      b.zFix = z === 1 ? undefined : z;
      b.dyFix = undefined;
      const { top } = fits(b, floor);
      if (top < floor) b.dyFix = Math.ceil(floor - top);
      if (fits(b, floor).ok) return;
    }
    b.zFix = undefined;
    b.dyFix = undefined;
    const { top } = fits(b, floor);
    if (top < floor) b.dyFix = Math.ceil(floor - top);
  });
}

// --- Render --------------------------------------------------------------------------

const voice = speak();
const beats = timeline(voice);
clearCaption(beats);
const total = beats.reduce((a, b) => a + b.dur, 0);
console.log(beats.map((b) => `${b.id} ${b.start.toFixed(2)}+${b.dur.toFixed(2)}${b.speed ? ` x${b.speed.toFixed(2)}` : ""}`).join("\n"));
console.log("total", total.toFixed(2), "s");
await mkdir(join(OUT, "render"), { recursive: true });

const browser = await chromium.launch(process.env.SHOTS_CHROMIUM ? { executablePath: process.env.SHOTS_CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.route("**/takes/**", async (route) => {
  const rel = decodeURIComponent(new URL(route.request().url()).pathname.replace(/^\/takes\//, ""));
  const file = join(OUT, rel);
  if (!existsSync(file)) return route.fulfill({ status: 404 });
  await route.fulfill({ contentType: "image/jpeg", body: readFileSync(file) });
});
await page.goto(`${BASE}/scripts/ad-content/reel/reel.html`);
await page.evaluate(() => window.ready);
// An edit can reword the end card: `endCard` maps a line (tag, cta, note) to
// its HTML, and an empty string hides that line.
if (EDIT?.endCard) {
  await page.evaluate((card) => {
    for (const [k, html] of Object.entries(card)) {
      const el = document.querySelector(`#end .${k}`);
      if (!el) continue;
      el.innerHTML = html;
      el.style.display = html ? "" : "none";
    }
  }, EDIT.endCard);
}

if (process.env.REEL_QC) {
  // Geometry check, no video: the caption's drawn box against every lit box
  // and ring, the screen edges, and the apps' own buttons and caption strip.
  const issues = [];
  for (let n = 0; n < Math.round(total * 10); n++) {
    const t = n / 10;
    const f = frameAtTime(beats, t);
    await page.evaluate((fr) => window.draw(fr), f);
    const cap = await page.evaluate(() => {
      const ws = [...document.querySelectorAll("#cap .w")].filter((w) => +getComputedStyle(w).opacity > 0.3 && w.textContent.trim());
      if (!ws.length) return null;
      const rs = ws.map((w) => w.getBoundingClientRect());
      return { x0: Math.min(...rs.map((r) => r.left)), x1: Math.max(...rs.map((r) => r.right)), y0: Math.min(...rs.map((r) => r.top)), y1: Math.max(...rs.map((r) => r.bottom)) };
    });
    const i = beats.findIndex((b) => t < b.start + b.dur);
    const b = beats[i < 0 ? beats.length - 1 : i];
    const lit = b.take && !b.end && !b.fan && (f.spot || f.circles.length) ? litTops(b, t - b.start, cameraAt(b, t - b.start)) : [];
    if (cap) {
      if (cap.x0 < 40 || cap.x1 > 1040) issues.push(`${t.toFixed(1)} ${b.id}: caption runs to the edge`);
      if (cap.y1 > 1400) issues.push(`${t.toFixed(1)} ${b.id}: caption low (${cap.y1.toFixed(0)})`);
      for (const [y0, y1] of lit) if (y0 < cap.y1 + 8 && y1 > cap.y0) issues.push(`${t.toFixed(1)} ${b.id}: caption (to ${cap.y1.toFixed(0)}) meets a highlight (from ${y0.toFixed(0)})`);
    }
    // Reels and TikTok lay their caption over the bottom fifth, and their
    // like and share buttons down the right side from about two thirds up.
    for (const [, y1, , x1] of lit) {
      if (y1 > 1560) issues.push(`${t.toFixed(1)} ${b.id}: highlight in the apps' caption strip (to ${y1.toFixed(0)})`);
      else if (x1 > 960 && y1 > 1180) issues.push(`${t.toFixed(1)} ${b.id}: highlight under the apps' side buttons (x ${x1.toFixed(0)}, y ${y1.toFixed(0)})`);
    }
  }
  const seen = new Set();
  for (const s of issues) { const k = s.replace(/^\S+ /, "").replace(/\(.*\)/, ""); if (seen.has(k)) continue; seen.add(k); console.log("QC", s); }
  console.log("QC done", EDIT?.name, issues.length, "frames flagged", beats.filter((b) => b.dyFix || b.zFix).map((b) => `${b.id}+${b.dyFix ?? 0}${b.zFix ? ` z${b.zFix.toFixed(2)}` : ""}`).join(" "));
  await browser.close();
  process.exit(0);
}

if (PREVIEW) {
  for (const t of PREVIEW.split(",").map(Number)) {
    await page.evaluate((f) => window.draw(f), frameAtTime(beats, t));
    await page.screenshot({ path: join(OUT, "render", `preview-${t.toFixed(2)}.jpg`), type: "jpeg", quality: 85 });
  }
  await browser.close();
  process.exit(0);
}

const video = join(OUT, "render", "video.mp4");
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-",
  "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-r", String(FPS), video], { stdio: ["pipe", "inherit", "inherit"] });
const frames = Math.round(total * FPS);
for (let n = 0; n < frames; n++) {
  await page.evaluate((f) => window.draw(f), frameAtTime(beats, n / FPS));
  const jpg = await page.screenshot({ type: "jpeg", quality: 94 });
  if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once("drain", r));
  if (n % 90 === 0) console.log(`frame ${n}/${frames}`);
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
await browser.close();

// Sound: music bed and effects from music.py, then the voice on top.
const cueFile = join(OUT, "render", "cues.json");
await writeFile(cueFile, JSON.stringify({ duration: total, cues: cues(beats, voice) }, null, 1));
execFileSync(process.env.ADS_TTS_PYTHON, [join(HERE, "music.py"), cueFile, join(OUT, "render")], { stdio: "inherit" });
const mp4 = join(OUT, `${EDIT?.name ?? "headpin-reel"}.mp4`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", video, "-i", join(OUT, "render", "mix.wav"),
  "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", mp4]);
console.log("wrote", mp4);
