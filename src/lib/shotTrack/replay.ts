import type { FramePrints } from "./frameSync";
import { apply, downAt, normalize, solveHomography, solveLinear } from "./homography";
import { LEFT_U, RIGHT_U, expectedRadiusPx, laneU } from "./laneModel";
import { arrowsFeetOf, pathU, timeAtFeet } from "./pathFit";
import type { TraceOutput } from "./pipeline";
import { followedPins, PIN_V, speedStretch, type ShotKey } from "./readingFrame";
import type { Mat3, Point, TrackResult } from "./types";

/**
 * The replay of a traced shot (Settings, Labs, the shot tracer's result): the
 * video itself played from the laydown to the pins, with the ball's path
 * drawn behind it as it goes, a marker at each reading's spot that appears
 * when the ball gets there, and the ring on the ball. Everything here is
 * pure: which video time is which of the tracer's frames, where the ball is
 * at a time, when each marker appears, and how the tracer's pixels sit on the
 * video as it is shown (`components/ShotReplay.tsx` draws it).
 *
 * Times are the video's own, seconds as played (the edit list applied), which
 * is what both readers give each frame (`VideoFrames.times`: a decoded
 * sample's time from the file's table, or a played frame's `mediaTime`) and
 * what a `<video>` element's `currentTime` and `requestVideoFrameCallback`'s
 * `mediaTime` count. So a frame's time is the video time it shows at, with no
 * offset, where the browser keeps to it. Where it does not (an iPhone's,
 * playing or paused), the picture on the screen says which frame it is
 * (`frameSync.ts`).
 *
 * Pixels: the tracer reads a band of a portrait video's rows (`bandRows`)
 * scaled to at most `MAX_PIXELS` (`scaledSize`), with (0, 0) the centre of
 * the top left pixel; the video is shown whole. `toVideo` takes a tracer
 * point to the video's own pixels, and `containRect` says where the video's
 * picture lies in a box it is fitted into (`object-fit: contain`), letterbox
 * or not.
 */

/** How the frames the tracer read sit in the video as shown. */
export interface ReplayPicture {
  /** The tracer's frames, pixels. */
  width: number;
  height: number;
  /** The video as shown (`videoWidth` by `videoHeight` when it was read), pixels. */
  videoWidth: number;
  videoHeight: number;
  /** The rows of the shown picture the frames were read from, in `videoHeight` pixels (`bandRows`). */
  rows: { y: number; h: number };
}

/** A tracer point (frame pixels, a pixel's centre at its index) in a video shown `shownW` by `shownH` pixels, a pixel spanning its index to the next. */
export function toVideo(p: Point, pic: ReplayPicture, shownW = pic.videoWidth, shownH = pic.videoHeight): Point {
  const kx = shownW / pic.videoWidth;
  const ky = shownH / pic.videoHeight;
  return {
    x: ((p.x + 0.5) * pic.videoWidth * kx) / pic.width,
    y: (pic.rows.y + ((p.y + 0.5) * pic.rows.h) / pic.height) * ky
  };
}

/** Where a `w` by `h` picture lies when fitted whole, centred, into a `boxW` by `boxH` box, and its scale. */
export function containRect(boxW: number, boxH: number, w: number, h: number): { x: number; y: number; w: number; h: number; scale: number } {
  if (!(w > 0 && h > 0 && boxW > 0 && boxH > 0)) return { x: 0, y: 0, w: 0, h: 0, scale: 0 };
  const scale = Math.min(boxW / w, boxH / h);
  return { x: (boxW - w * scale) / 2, y: (boxH - h * scale) / 2, w: w * scale, h: h * scale, scale };
}

/** The place in `times` (ascending) nearest `t`; -1 for none. */
export function nearestFrame(times: readonly number[], t: number): number {
  if (!times.length) return -1;
  let lo = 0;
  let hi = times.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 && Math.abs(times[lo - 1] - t) <= Math.abs(times[lo] - t) ? lo - 1 : lo;
}

/** The time of a fractional frame (the laydown's `release.at`), between the frames either side; null outside the frames. */
export function timeOfFrame(times: readonly number[], at: number): number | null {
  if (!times.length || !Number.isFinite(at) || at < 0 || at > times.length - 1) return null;
  const i = Math.floor(at);
  if (i >= times.length - 1) return times[times.length - 1];
  return times[i] + (at - i) * (times[i + 1] - times[i]);
}

/** One point of the ball's run down the lane: when it was there, and where (lane u, feet). */
export interface TrackPoint {
  t: number;
  u: number;
  v: number;
}

/** A reading's spot, and when the ball reaches it. */
export interface ReplayMark {
  key: ShotKey;
  /** Lane u and feet of the spot. */
  u: number;
  v: number;
  /** The video time the marker appears at. */
  t: number;
  /** The reading: a handed board, or mph for a speed. */
  value: number;
  /** The board's distance, feet, where the reading names one (the breakpoint). */
  feet: number | null;
  /** The ball was not seen there: read off the fitted path, or over only part of the stretch. */
  estimated: boolean;
}

/** The ball as the tracer saw it on a frame, in that frame's pixels. */
export interface Disc {
  cx: number;
  cy: number;
  r: number;
}

/** Everything the replay draws, kept from a trace once its frames are gone. */
export interface Replay {
  picture: ReplayPicture;
  /** Each frame's time in the video, ascending. */
  times: number[];
  /** Each frame's lane mapping (lane u, v to that frame's pixels), steadied against its neighbours' (`steadyLanes`); null where it has none. */
  lanes: (Mat3 | null)[];
  /** The ball on each frame where the tracer saw or followed it. */
  discs: (Disc | null)[];
  /** The ball's run, ascending in time and in feet; empty when it has none to draw. */
  track: TrackPoint[];
  /** The readings' spots in the order the ball reaches them; the speeds have their own place in the corner. */
  marks: ReplayMark[];
  /** The video's stretch to play, seconds: the times of its first and last frames. */
  start: number;
  end: number;
  /** A small print of each frame's picture, for telling which one the video is showing by the picture (`frameSync.ts`); null where none was made. */
  prints: FramePrints | null;
}

/** Played this long before the laydown, seconds: the release and the ball's last bit of swing. */
export const LEAD_S = 0.5;
/** And this long after the ball reaches the pins, seconds: the pins flying. */
export const TAIL_S = 0.8;

/**
 * The ball's run down the lane in time: from the foul line at the laydown
 * (its timing from the ball followed back to the foul line, else the fitted
 * motion's), through each sighting on the lane up to where the fitted path is
 * drawn (`drawTo`), to the pins where the ball was followed there
 * (`followedPins`). Across is the fitted path's u (the laydown's and the
 * pins' own boards at their ends, met in a straight line), so the line is
 * smooth where the sightings scatter; the down lane distance at a time is the
 * sightings' own, less those off the smooth run through them (`RUN_STRAY`),
 * never past where the tracer has them. Each point is later
 * and further than the one before.
 */
export function ballTrack(output: TraceOutput, times: readonly number[]): TrackPoint[] {
  const r = output.result;
  if (!r.ok) return [];
  const hand = r.hand;
  const end = r.drawTo ?? r.to;
  const anchors: { t: number; v: number }[] = [];
  const lay = r.metrics.laydown.value;
  if (lay !== null) {
    const rel = output.debug.release;
    const t = rel ? timeOfFrame(times, rel.at) : timeAtFeet(r.motion, 0);
    if (t !== null && Number.isFinite(t)) anchors.push({ t, v: 0 });
  }
  const seen = r.sightings.filter((s) => !s.airborne && s.v >= r.from - 1e-9 && s.v <= end + 1e-9).sort((a, b) => a.t - b.t);
  // A sighting well off the curve the ring is placed by (`laneDiscs`) is left
  // out: one read a few feet too far kept out every one after it until the
  // ball caught up, and the line's head ran ahead of the ball for 13 frames
  // (IMG_3387, 2027-01-01).
  const on = r.sightings.filter((s) => !s.airborne);
  for (const s of seen) {
    const run = runAt(on, s.t);
    if (run !== null && Math.abs(s.v - run) > Math.max(0.5, RUN_STRAY * run)) continue;
    const last = anchors[anchors.length - 1];
    if (!last || (s.t > last.t && s.v > last.v)) anchors.push({ t: s.t, v: s.v });
  }
  const followed = followedPins({ result: r, debug: output.debug }, hand);
  const pinsT = followed ? times[followed.frame] : undefined;
  if (followed && pinsT !== undefined) {
    const last = anchors[anchors.length - 1];
    if (!last || (pinsT > last.t && PIN_V > last.v)) anchors.push({ t: pinsT, v: PIN_V });
  }
  if (anchors.length < 2) return [];
  const startV = anchors[0].v;
  const lastV = anchors[anchors.length - 1].v;
  const startU = lay !== null && startV === 0 ? laneU(lay, hand) : pathU(r.path, startV);
  const pins = r.metrics.pins.value;
  const endU = followed && pins !== null && lastV === PIN_V ? laneU(pins, hand) : pathU(r.path, Math.min(lastV, end));
  const fitFrom = Math.max(r.from, startV);
  const fitTo = Math.min(end, lastV);
  // Across the lane at v feet: the fitted path where it was fitted, met in a straight line from each end's own board.
  const uAt = (v: number): number => {
    if (v < fitFrom) return fitFrom > startV ? startU + ((pathU(r.path, fitFrom) - startU) * (v - startV)) / (fitFrom - startV) : startU;
    if (v > fitTo) return lastV > fitTo ? pathU(r.path, fitTo) + ((endU - pathU(r.path, fitTo)) * (v - fitTo)) / (lastV - fitTo) : endU;
    return pathU(r.path, v);
  };
  return anchors.map((a) => ({ t: a.t, v: a.v, u: uAt(a.v) }));
}

/** Where the ball is on its run at `t`: between the points either side, in a straight line; null before the run starts. */
export function headAt(track: readonly TrackPoint[], t: number): TrackPoint | null {
  if (!track.length || t < track[0].t) return null;
  const last = track[track.length - 1];
  if (t >= last.t) return last;
  let i = 1;
  while (track[i].t < t) i++;
  const a = track[i - 1];
  const b = track[i];
  const k = (t - a.t) / (b.t - a.t);
  return { t, u: a.u + k * (b.u - a.u), v: a.v + k * (b.v - a.v) };
}

/** When the ball's run reaches `v` feet: the first point's time short of it, the last one's past it; null without a run. */
export function timeAtV(track: readonly TrackPoint[], v: number): number | null {
  if (!track.length) return null;
  if (v <= track[0].v) return track[0].t;
  const last = track[track.length - 1];
  if (v >= last.v) return last.t;
  let i = 1;
  while (track[i].v < v) i++;
  const a = track[i - 1];
  const b = track[i];
  return a.t + ((v - a.v) * (b.t - a.t)) / (b.v - a.v);
}

/**
 * The trail at `t`: the run's points passed so far and the ball's place now,
 * with a point every `stepFt` feet between them so a curve in the path is
 * drawn as one (lane u, v). Empty before the run starts.
 */
export function trailAt(track: readonly TrackPoint[], t: number, uAt: (v: number) => number = (v) => uOnTrack(track, v), stepFt = 1): { u: number; v: number }[] {
  const head = headAt(track, t);
  if (!head) return [];
  const out: { u: number; v: number }[] = [{ u: track[0].u, v: track[0].v }];
  for (let v = Math.floor(track[0].v / stepFt + 1) * stepFt; v < head.v - 1e-9; v += stepFt) out.push({ u: uAt(v), v });
  if (head.v > track[0].v) out.push({ u: head.u, v: head.v });
  return out;
}

/** The run's u at `v` feet, between its points in a straight line. */
export function uOnTrack(track: readonly TrackPoint[], v: number): number {
  if (!track.length) return NaN;
  if (v <= track[0].v) return track[0].u;
  const last = track[track.length - 1];
  if (v >= last.v) return last.u;
  let i = 1;
  while (track[i].v < v) i++;
  const a = track[i - 1];
  const b = track[i];
  return a.u + ((v - a.v) * (b.u - a.u)) / (b.v - a.v);
}

/**
 * The readings' spots on the lane (the laydown on the foul line, the
 * touchdown, the arrows where the ball crosses them (`arrowsFeetOf`), the
 * breakpoint, the board at the pins on the head pin's row), each with the time the ball's run reaches it (its end,
 * for a spot past where the tracer followed it), and the two speeds, which
 * appear as the ball leaves the stretch they were measured over. In the order
 * they appear.
 */
export function replayMarks(result: TrackResult, track: readonly TrackPoint[]): ReplayMark[] {
  if (!track.length) return [];
  const m = result.metrics;
  const hand = result.hand;
  const spots: { key: ShotKey; value: number | null; v: number | null; state: string; feet?: number | null }[] = [
    { key: "laydown", value: m.laydown.value, v: 0, state: m.laydown.state },
    { key: "touchdown", value: m.touchdown.value, v: m.touchdownFeet.value, state: m.touchdown.state },
    { key: "arrows", value: m.arrows.value, v: arrowsFeetOf(m.arrows.value), state: m.arrows.state },
    { key: "breakpoint", value: m.breakpoint.value, v: m.breakpointFeet.value, state: m.breakpoint.state, feet: m.breakpointFeet.value },
    { key: "pins", value: m.pins.value, v: PIN_V, state: m.pins.state }
  ];
  const out: ReplayMark[] = [];
  for (const s of spots) {
    if (s.value === null || s.v === null) continue;
    const t = timeAtV(track, s.v);
    if (t === null) continue;
    out.push({ key: s.key, u: laneU(s.value, hand), v: s.v, t, value: s.value, feet: s.feet ?? null, estimated: s.state !== "measured" });
  }
  const last = track[track.length - 1];
  for (const key of ["launchSpeed", "entrySpeed"] as const) {
    const metric = m[key];
    if (metric.value === null) continue;
    const stretch = speedStretch(key, result);
    const at = stretch.length ? stretch[stretch.length - 1] : null;
    const t = Math.min(at ? at.t : last.t, last.t);
    out.push({ key, u: at ? at.u : last.u, v: at ? at.v : last.v, t: Math.max(t, track[0].t), value: metric.value, feet: null, estimated: metric.state !== "measured" });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** Whether a mark is shown at `t`: from the moment the ball reaches it. */
export const markShown = (mark: ReplayMark, t: number): boolean => t >= mark.t - 1e-6;

/**
 * A time within this share of the gap to a neighbouring frame is that frame's
 * own: a played frame's `mediaTime` is its stamp to the microsecond, and a
 * browser that rounds it a little still lands on the frame it shows.
 */
const SNAP = 0.25;

/**
 * Where the video's frame at `t` sits among the tracer's frames: the frame's
 * own place (a whole number) when the tracer read it, else a place between
 * the two frames either side (a frame of a 60 fps video read at 30, or one
 * the read missed); null outside the frames.
 */
export function frameAt(times: readonly number[], t: number): number | null {
  const n = times.length;
  if (!n || !Number.isFinite(t)) return null;
  const i = nearestFrame(times, t);
  const gap = Math.min(i > 0 ? times[i] - times[i - 1] : Infinity, i < n - 1 ? times[i + 1] - times[i] : Infinity);
  if (Math.abs(times[i] - t) <= (Number.isFinite(gap) ? SNAP * gap : 0) + 1e-6) return i;
  if (t < times[0] || t > times[n - 1]) return null;
  const a = times[i] <= t ? i : i - 1;
  return a + (t - times[a]) / (times[a + 1] - times[a]);
}

/**
 * The time of the frame a paused video shows at `currentTime` `t`: the last
 * of the tracer's frames at or before it. A seek lands on a time, not a
 * frame, and the picture shown is the frame that time falls in, never the
 * next one, which the nearest stamp would be in the frame's second half.
 */
export function shownTime(times: readonly number[], t: number): number {
  if (!times.length || !Number.isFinite(t)) return t;
  const i = nearestFrame(times, t);
  const at = times[i] <= t + 1e-4 ? i : i - 1;
  return at >= 0 ? times[at] : t;
}

/** How far past a frame's stamp a seek to it aims, seconds: inside the frame, whatever the browser's rounding, and short of the next one at 120 fps. */
export const SEEK_PAST_S = 0.002;

/** Where to seek the video to show the frame nearest `t`: just past its stamp, so the frame shown is that one and never the one before. */
export function seekTime(times: readonly number[], t: number): number {
  const i = nearestFrame(times, t);
  return i < 0 ? t : times[i] + SEEK_PAST_S;
}

/** The ball's ring at `t`: the tracer's own on a frame it saw it on, else between the frames either side it saw it on, a couple of frames apart at most. */
export function discAt(replay: Pick<Replay, "times" | "discs">, t: number): Disc | null {
  const { times, discs } = replay;
  const at = frameAt(times, t);
  if (at === null) return null;
  if (Number.isInteger(at) && discs[at]) return discs[at];
  const n = times.length;
  const step = n > 1 ? (times[n - 1] - times[0]) / (n - 1) : Infinity;
  const tt = Number.isInteger(at) ? times[at] : t;
  let a = Math.floor(at);
  while (a >= 0 && !discs[a]) a--;
  let b = Math.ceil(at);
  while (b < n && !discs[b]) b++;
  if (a >= 0 && b < n && times[b] - times[a] < 2.5 * step) {
    const k = (tt - times[a]) / (times[b] - times[a]);
    const p = discs[a]!;
    const q = discs[b]!;
    return { cx: p.cx + k * (q.cx - p.cx), cy: p.cy + k * (q.cy - p.cy), r: p.r + k * (q.r - p.r) };
  }
  // A frame next to one the ball was seen on: that one's, when it is the nearer.
  const near = [a, b].filter((j) => j >= 0 && j < n && Math.abs(times[j] - tt) <= 0.5 * step + 1e-9);
  near.sort((x, y) => Math.abs(times[x] - tt) - Math.abs(times[y] - tt));
  return near.length ? discs[near[0]] : null;
}

/** Between two mappings, `k` of the way from `A` to `B`, each scaled to the same last entry first. */
export function lerpMapping(A: Mat3, B: Mat3, k: number): Mat3 {
  const a = normalize(A);
  const b = normalize(B);
  return a.map((x, i) => x + k * (b[i] - x)) as Mat3;
}

/**
 * The lane mapping to draw with at `t`: the frame's own where the tracer has
 * one; between the frames either side that have one, in proportion to the
 * time, so a moving camera's lane moves on smoothly through a frame the
 * tracer did not read rather than holding and jumping; the nearest frame's at
 * either end; the calibration frame's when no frame has one.
 */
export function laneAt(replay: Pick<Replay, "times" | "lanes">, t: number, fallback: Mat3 | null): Mat3 | null {
  const { times, lanes } = replay;
  const n = times.length;
  if (!n) return fallback;
  const at = frameAt(times, t) ?? (t < times[0] ? 0 : n - 1);
  if (Number.isInteger(at) && lanes[at]) return lanes[at];
  let a = Math.floor(at);
  while (a >= 0 && !lanes[a]) a--;
  let b = Math.ceil(at);
  while (b < n && !lanes[b]) b++;
  if (a >= 0 && b < n) {
    const tt = Number.isInteger(at) ? times[at] : t;
    return lerpMapping(lanes[a]!, lanes[b]!, (tt - times[a]) / (times[b] - times[a]));
  }
  if (a >= 0) return lanes[a];
  if (b < n) return lanes[b];
  return fallback;
}

/** The lane points a mapping is steadied by: both gutter edges at the foul line, the arrows' stretch, the middle of the lane and the pin deck. */
const STEADY_POINTS: Point[] = [0, 20, 40, 60].flatMap((v) => [{ x: LEFT_U, y: v }, { x: RIGHT_U, y: v }]);
/** The mappings steadied together are those within this long either side of a frame, seconds, and at least two frames either side. */
export const STEADY_S = 0.05;
/** A frame whose lane sits further than this off its neighbours' smooth course counts less in it, pixels (the tracer's). */
const STEADY_PX = 1;

/**
 * Each frame's lane mapping steadied against its neighbours': a camera held
 * in the hand is registered a pixel or a few off on some frames, alone, and
 * the lane drawn with it jumps there and back. Each frame's lane is put on
 * the smooth course of the frames around it: the lane's points (`STEADY_POINTS`)
 * through each frame's mapping, a curve of the second degree in time fitted
 * to each over `STEADY_S` either side, a frame that sits off it counted less
 * (twice over, so one bad frame does not pull the rest), and the mapping
 * through the points where the curves put them. The window is symmetric and
 * the curve follows a camera that speeds up or slows down, so the lane keeps
 * up with a moving camera, with no lag. A frame with too few neighbours
 * either side, and one with no mapping, keep their own.
 */
export function steadyLanes(times: readonly number[], lanes: readonly (Mat3 | null)[]): (Mat3 | null)[] {
  const n = times.length;
  const pts = lanes.map((H) => (H ? STEADY_POINTS.map((p) => apply(H, p)) : null));
  const gaps = times.slice(1).map((x, i) => x - times[i]).sort((a, b) => a - b);
  const step = gaps.length ? gaps[gaps.length >> 1] : 0;
  const reach = step > 0 ? Math.max(2, Math.round(STEADY_S / step)) : 2;
  const finite = (q: Point[] | null): q is Point[] => !!q && q.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  return lanes.map((H, i) => {
    if (!H || !finite(pts[i])) return H;
    const near: number[] = [];
    for (let j = Math.max(0, i - reach); j <= Math.min(n - 1, i + reach); j++) if (finite(pts[j])) near.push(j);
    if (near.filter((j) => j < i).length < 2 || near.filter((j) => j > i).length < 2) return H;
    const dt = near.map((j) => times[j] - times[i]);
    const seen = near.map((j) => pts[j]!);
    let w = near.map(() => 1);
    for (let round = 0; ; round++) {
      // Each lane point's course in x and in y, a + b dt + c dt^2.
      const courses = STEADY_POINTS.map((_, k) => [quadratic(dt, seen.map((q) => q[k].x), w), quadratic(dt, seen.map((q) => q[k].y), w)] as const);
      if (courses.some(([cx, cy]) => !cx || !cy)) return H;
      const at = (c: readonly number[] | null, x: number) => c![0] + c![1] * x + c![2] * x * x;
      if (round === 2) {
        try {
          return solveHomography(STEADY_POINTS, courses.map(([cx, cy]) => ({ x: at(cx, 0), y: at(cy, 0) })));
        } catch {
          return H;
        }
      }
      w = seen.map((q, m) => {
        const off = Math.max(...courses.map(([cx, cy], k) => Math.hypot(q[k].x - at(cx, dt[m]), q[k].y - at(cy, dt[m]))));
        return off <= STEADY_PX ? 1 : STEADY_PX / off;
      });
    }
  });
}

/** The weighted least squares curve a + b x + c x^2 through (x, y): [a, b, c], null when the points do not fix one. */
function quadratic(x: readonly number[], y: readonly number[], w: readonly number[]): [number, number, number] | null {
  const S = [0, 0, 0, 0, 0];
  const T = [0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    let p = w[i];
    for (let k = 0; k < 5; k++) {
      S[k] += p;
      if (k < 3) T[k] += p * y[i];
      p *= x[i];
    }
  }
  try {
    const [a, b, c] = solveLinear(
      [
        [S[0], S[1], S[2]],
        [S[1], S[2], S[3]],
        [S[2], S[3], S[4]]
      ],
      T
    );
    return [a, b, c];
  } catch {
    return null;
  }
}

/**
 * The part of the video to show, in its own pixels: the lane from a few feet
 * behind the foul line to past the pin deck, a few boards either side, on
 * every frame's mapping (so a camera that moves keeps it in view), with a
 * margin, and at least three quarters as wide as it is tall. The whole video
 * when there is no lane to go by.
 */
export function replayView(replay: Pick<Replay, "lanes" | "picture">, H0: Mat3 | null): { x: number; y: number; w: number; h: number } {
  const pic = replay.picture;
  const whole = { x: 0, y: 0, w: pic.videoWidth, h: pic.videoHeight };
  const Hs = [...replay.lanes.filter((H): H is Mat3 => !!H), ...(H0 ? [H0] : [])];
  const pts: Point[] = [];
  for (const H of Hs) for (const [u, v] of [[-3, -1.5], [43, -1.5], [-3, 63], [43, 63]]) pts.push(toVideo(apply(H, { x: u, y: v }), pic));
  const ok = pts.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (!ok.length) return whole;
  const W = pic.videoWidth;
  const Hh = pic.videoHeight;
  let x0 = Math.max(0, Math.min(...ok.map((p) => p.x)));
  let x1 = Math.min(W, Math.max(...ok.map((p) => p.x)));
  const y0 = Math.max(0, Math.min(...ok.map((p) => p.y)) - 0.04 * Hh);
  const y1 = Math.min(Hh, Math.max(...ok.map((p) => p.y)) + 0.02 * Hh);
  const grow = Math.max(0, (y1 - y0) * 0.75 - (x1 - x0)) / 2;
  x0 = Math.max(0, x0 - grow);
  x1 = Math.min(W, x1 + grow);
  if (!(x1 - x0 > 8 && y1 - y0 > 8)) return whole;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** The ball's run across the lane is fitted over the sightings this long either side of each, seconds (`steadyDiscs`). */
export const DISC_REACH_S = 0.1;
/**
 * Its run down the lane over this long either side, seconds. How far the
 * ball has rolled changes only slowly with time (it loses a few percent of
 * its speed over the lane), so a longer stretch can be fitted, and there a
 * run of bad sightings is outvoted. On IMG_2438 (the owner, 2026-12-09) the
 * detector took part of the reflection under the ball on frames 36, 37, 40
 * and 41, 1.5 to 2 ft short of where its speed puts it; within a tenth of a
 * second they were most of the neighbours, and they pulled the good rings
 * on frames 35 and 38 down off the ball, up to a radius. Fitted over half a
 * second, with the sightings far off the curve left out altogether
 * (`robustQuadAt`'s "drop"), the good ones stay put and the bad ones go
 * where the ball is.
 */
export const DISC_REACH_V_S = 0.5;
/** A sighting further than this share of its radius from where the run puts it is drawn where the run puts it. */
export const DISC_OFF = 0.25;

/**
 * The ball's ring on each frame it was seen on, held to its run down the
 * lane (2026-12-08, the owner on IMG_2436: the ring "wants to jump" off the
 * ball, up and to the right, on a straight ball). A sighting is the
 * detector's circle on that frame alone, and now and then it takes part of
 * the reflection, the bowler or the lane's shine with the ball. The ball
 * itself only rolls: where it is on the lane (u across, v down) changes
 * smoothly with time. So each sighting's place on the lane is set against a
 * curve of the second degree in time through its neighbours' (itself left
 * out, the others weighed down where they sit off the curve): within
 * `DISC_REACH_S` across the lane, where a hook turns it quickly, and within
 * `DISC_REACH_V_S` down it, and where its circle lies more than `DISC_OFF` of its
 * radius up or down the picture from where the curve puts the ball, in that frame's own picture
 * (`H`, the tracer's mapping, so a camera that moves carries the ring with
 * it), the circle is moved there, its size kept. A sighting with too few
 * neighbours keeps its own place. Pure; the readings do not use it.
 */
export function steadyDiscs<S extends { frame: number; t: number; u: number; v: number; cx: number; cy: number; r: number; airborne: boolean }>(
  sightings: readonly S[],
  H: (frame: number) => Mat3 | null
): S[] {
  const on = sightings.filter((s) => !s.airborne).sort((a, b) => a.t - b.t);
  return sightings.map((s) => {
    if (s.airborne) return s;
    const near = on.filter((o) => o !== s && Math.abs(o.t - s.t) <= DISC_REACH_S + 1e-9);
    if (near.filter((o) => o.t < s.t).length < 2 || near.filter((o) => o.t > s.t).length < 2) return s;
    const h = H(s.frame);
    if (!h) return s;
    const u = robustQuadAt(near.map((o) => ({ x: o.t - s.t, y: o.u })), 0.3);
    const v = robustQuadAt(
      on.filter((o) => o !== s && Math.abs(o.t - s.t) <= DISC_REACH_V_S + 1e-9).map((o) => ({ x: o.t - s.t, y: o.v })),
      0.3,
      "drop"
    );
    if (u === null || v === null) return s;
    const was = apply(h, { x: s.u, y: s.v });
    const now = apply(h, { x: u, y: v });
    // Only up or down the picture: a ring that took the reflection under the
    // ball, or the lane's shine above it, is off that way and not across, and
    // the run across is fitted over too short a stretch to outvote a few bad
    // frames in a row, so moving it sideways too pushed good rings off the
    // ball (IMG_2438 frame 38).
    const dy = now.y - was.y;
    if (!Number.isFinite(dy) || Math.abs(dy) <= DISC_OFF * s.r) return s;
    return { ...s, cy: s.cy + dy };
  });
}

/** The sightings' typical offset from the lane's ring is taken over this long either side, seconds (`laneDiscs`). */
export const RES_REACH_S = 0.5;
/** Over this long from the first sighting on the lane, the ring goes over from the sighting's own to the lane's, seconds (`replayOf`): the ball can still hop there. */
export const LAND_BLEND_S = 0.17;

/**
 * The ring on each frame from the lane rather than from that frame's
 * sighting, from the first sighting on the lane to the last.
 *
 * A sighting is the detector's circle on that one frame, and on a light ball
 * on a shiny lane it often takes part of the reflection with the ball, or
 * loses an edge to the lane's shine: on IMG_2438 (the owner, 2026-12-09)
 * about half the frames past 15 ft were 15 to 20 px low, alternating with
 * frames right on the ball, so a ring drawn from them kept dropping off the
 * ball and coming back, and on a frame with none near it there was no ring.
 * The ball itself only rolls: how far down the lane it is changes smoothly
 * with time, and across the lane it is on the fitted path. So the ring is
 * placed where a ball of its real size (`expectedRadiusPx`) sits on the lane
 * there, in the frame's own picture (`H`, the replay's mapping for that
 * frame): v from a curve in time through the sightings' within
 * `DISC_REACH_V_S` (far ones left out), u the run's (`uOnTrack`), the
 * centre one radius up from the point under the ball. What the lane's
 * mapping gets a little wrong, the sightings correct: the ring is moved by
 * their middle offset from the lane's ring within `RES_REACH_S` (and sized by
 * their middle share of its radius), the middle so that a run of bad ones
 * cannot pull it.
 */
export function laneDiscs(
  sightings: readonly { frame: number; t: number; u: number; v: number; cx: number; cy: number; r: number; airborne: boolean }[],
  times: readonly number[],
  H: (frame: number) => Mat3 | null,
  track: readonly TrackPoint[]
): { frame: number; cx: number; cy: number; r: number }[] {
  const on = sightings.filter((s) => !s.airborne).sort((a, b) => a.t - b.t);
  if (on.length < 5 || track.length < 2) return [];
  const atLane = (t: number, h: Mat3) => {
    const v = runAt(on, t);
    if (v === null) return null;
    const u = uOnTrack(track, v);
    const under = apply(h, { x: u, y: v });
    const r = expectedRadiusPx(h, u, v);
    if (!(r > 0) || !Number.isFinite(under.x) || !Number.isFinite(under.y)) return null;
    const d = downAt(h, under);
    return { x: under.x - r * d.x, y: under.y - r * d.y, r };
  };
  const off: { t: number; ex: number; ey: number; q: number }[] = [];
  for (const s of on) {
    const h = H(s.frame);
    const m = h && atLane(s.t, h);
    if (m) off.push({ t: s.t, ex: s.cx - m.x, ey: s.cy - m.y, q: s.r / m.r });
  }
  const out: { frame: number; cx: number; cy: number; r: number }[] = [];
  const t0 = on[0].t;
  const t1 = on[on.length - 1].t;
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    if (t < t0 - 1e-9 || t > t1 + 1e-9) continue;
    const h = H(i);
    const m = h && atLane(t, h);
    if (!m) continue;
    const near = off.filter((e) => Math.abs(e.t - t) <= RES_REACH_S + 1e-9);
    if (near.length < 3) continue;
    const mid = (k: "ex" | "ey" | "q") => median(near.map((e) => e[k]));
    out.push({ frame: i, cx: m.x + mid("ex"), cy: m.y + mid("ey"), r: m.r * mid("q") });
  }
  return out;
}

/** How far down the lane the ball is at `t`, feet: a curve in time through the sightings on the lane within `DISC_REACH_V_S`, far ones left out. */
function runAt(on: readonly { t: number; v: number }[], t: number): number | null {
  return robustQuadAt(on.filter((o) => Math.abs(o.t - t) <= DISC_REACH_V_S + 1e-9).map((o) => ({ x: o.t - t, y: o.v })), 0.3, "drop");
}

/** A sighting this share of the distance off the run through its neighbours (half a foot at least) does not time the ball (`ballTrack`). */
const RUN_STRAY = 0.05;

/** A ring further than this share of its radius from where the ball's own movement puts it is not on the ball (`ringsBack`). */
export const RING_STRAY = 0.35;
/** The rings the movement is read from, and the frames in a row with none on the ball before the walk back stops. */
const RING_RUN = 5;
const RING_MISSES = 3;

/**
 * The rings on the frames before `from`, walked back from it: where the ball
 * is let go the tracer has more than one idea of where it is (a sighting, the
 * ball followed back to the foul line, the lane's ring), and each can take
 * the hand, the reflection or the floor under a ball still in the air for it.
 * On IMG_3387 (the owner, 2027-01-01) the ring sat up to a radius and a half
 * above the ball and two below it there. The ball moves smoothly across the
 * picture, so each frame keeps the ring nearest where the last `RING_RUN`
 * frames' movement puts it, within `RING_STRAY` of its radius, and a frame
 * with none has no ring: none is better than one off the ball.
 */
export function ringsBack(options: readonly (readonly Disc[])[], times: readonly number[], from: number): (Disc | null)[] {
  const out: (Disc | null)[] = options.slice(0, from).map(() => null);
  const run: { t: number; d: Disc }[] = [];
  for (let i = Math.min(from + RING_RUN, options.length) - 1; i >= from; i--) if (options[i][0]) run.push({ t: times[i], d: options[i][0] });
  if (run.length < 3) return options.slice(0, from).map((o) => o[0] ?? null);
  for (let i = from - 1, misses = 0; i >= 0 && misses < RING_MISSES; i--) {
    const last = run.slice(-RING_RUN);
    const line = (k: "cx" | "cy") => {
      const mt = last.reduce((a, o) => a + o.t, 0) / last.length;
      const my = last.reduce((a, o) => a + o.d[k], 0) / last.length;
      const slope = last.reduce((a, o) => a + (o.t - mt) * (o.d[k] - my), 0) / last.reduce((a, o) => a + (o.t - mt) ** 2, 0);
      return my + slope * (times[i] - mt);
    };
    const x = line("cx");
    const y = line("cy");
    const off = (d: Disc) => Math.hypot(d.cx - x, d.cy - y) / d.r;
    const best = options[i].reduce<Disc | null>((a, d) => (!a || off(d) < off(a) ? d : a), null);
    if (best && off(best) <= RING_STRAY) {
      out[i] = best;
      run.push({ t: times[i], d: best });
      misses = 0;
    } else misses++;
  }
  return out;
}

function median(xs: number[]): number {
  const a = [...xs].sort((x, y) => x - y);
  const h = a.length >> 1;
  return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2;
}

/**
 * A curve of the second degree (a line with fewer than 5 points) through
 * `pts`, at x = 0, far points weighed down (`floor` the least spread, in y's
 * units): past twice the spread by the square of how far ("weigh", Huber's),
 * or, with "drop", smoothly less out to three times it and not at all beyond
 * (Tukey's), so that a run of bad points cannot pull the curve. Null with
 * fewer than 3, or too few left to fix the curve.
 */
function robustQuadAt(pts: { x: number; y: number }[], floor: number, far: "weigh" | "drop" = "weigh"): number | null {
  if (pts.length < 3) return null;
  const deg = pts.length >= 5 ? 2 : 1;
  let w = pts.map(() => 1);
  let c: number[] = [];
  for (let it = 0; it < 4; it++) {
    const m = deg + 1;
    const A = Array.from({ length: m }, () => new Array<number>(m).fill(0));
    const b = new Array<number>(m).fill(0);
    pts.forEach((p, i) => {
      const row = [1, p.x, p.x * p.x].slice(0, m);
      for (let r = 0; r < m; r++) {
        b[r] += w[i] * row[r] * p.y;
        for (let k = 0; k < m; k++) A[r][k] += w[i] * row[r] * row[k];
      }
    });
    for (let r = 0; r < m; r++) A[r][r] += 1e-9;
    const x = solveLinear(A, b);
    if (!x) return null;
    c = x;
    const res = pts.map((p) => p.y - (c[0] + c[1] * p.x + (deg === 2 ? c[2] * p.x * p.x : 0)));
    const abs = res.map(Math.abs).sort((a, b2) => a - b2);
    const sigma = Math.max(floor, 1.4826 * abs[abs.length >> 1]);
    w = res.map((r) =>
      far === "drop" ? (Math.abs(r) < 3 * sigma ? (1 - (r / (3 * sigma)) ** 2) ** 2 : 0) : Math.abs(r) <= 2 * sigma ? 1 : ((2 * sigma) / Math.abs(r)) ** 2
    );
    if (w.filter((x) => x > 0).length < deg + 2) return null;
  }
  return c[0];
}

/**
 * What a replay draws, from a trace and the frames it was given: each
 * frame's time and lane mapping, the ball on each frame (a sighting, the
 * ball followed back to the foul line or on to the pins), its run, the
 * readings' spots, and the stretch to play. Null for a failed trace or a run
 * too short to draw.
 */
export function replayOf(output: TraceOutput, times: readonly number[], picture: ReplayPicture, prints: FramePrints | null = null): Replay | null {
  const r = output.result;
  if (!r.ok || !times.length) return null;
  const { debug } = output;
  const n = times.length;
  const geometry = debug.geometry ?? [];
  const first = debug.first ?? 0;
  const lanes = steadyLanes(
    times,
    Array.from({ length: n }, (_, i) => {
      const g = geometry[i - first];
      return g && g.ok !== false && g.H ? g.H : null;
    })
  );
  // Each frame's rings, the one to draw first.
  const options: Disc[][] = Array.from({ length: n }, () => []);
  const put = (frame: number, d: Disc, over: boolean) => {
    if (frame < 0 || frame >= n || !(d.r > 0)) return;
    const o = { cx: d.cx, cy: d.cy, r: d.r };
    if (over) options[frame].unshift(o);
    else options[frame].push(o);
  };
  for (const d of debug.release?.track ?? []) put(d.frame, d, false);
  for (const d of debug.toPins ?? []) put(d.frame, d, false);
  const H = (frame: number) => {
    const g = geometry[frame - first];
    return g && g.ok !== false && g.H ? g.H : null;
  };
  const track = ballTrack(output, times);
  // Each sighting's own ring (steadied), then on the lane the lane's ring
  // over it (`laneDiscs`), gone over to from the sighting's own across
  // `LAND_BLEND_S` from the first one on the lane, where the ball can hop.
  const steady = steadyDiscs(r.sightings, H);
  for (const s of steady) put(s.frame, s, true);
  const own = new Map(steady.filter((s) => !s.airborne).map((s) => [s.frame, s]));
  const onLane = laneDiscs(r.sightings, times, (frame) => lanes[frame] ?? null, track);
  const landed = onLane.length ? times[onLane[0].frame] : 0;
  for (const d of onLane) {
    const w = Math.min(1, (times[d.frame] - landed) / LAND_BLEND_S);
    const o = own.get(d.frame);
    if (o && w < 1) put(d.frame, d, true);
    put(d.frame, o && w < 1 ? { cx: o.cx + w * (d.cx - o.cx), cy: o.cy + w * (d.cy - o.cy), r: o.r + w * (d.r - o.r) } : d, true);
  }
  if (track.length < 2) return null;
  const discs: (Disc | null)[] = options.map((o) => o[0] ?? null);
  const settled = onLane.find((d) => times[d.frame] - landed >= LAND_BLEND_S);
  if (settled) ringsBack(options, times, settled.frame).forEach((d, i) => (discs[i] = d));
  const marks = replayMarks(r, track);
  // Each end on a frame, so the replay opens and rests on a frame the overlay is drawn for.
  const from = Math.max(times[0], track[0].t - LEAD_S);
  const to = Math.min(times[n - 1], track[track.length - 1].t + TAIL_S);
  const start = times.find((x) => x >= from - 1e-9) ?? times[n - 1];
  const end = [...times].reverse().find((x) => x <= to + 1e-9) ?? times[0];
  return { picture, times: [...times], lanes, discs, track, marks, start, end: Math.max(end, start), prints: prints && prints.norms.length === n ? prints : null };
}

/**
 * Which side of its spot a mark's label goes, so it stays off the path: away
 * from the way the ball is moving across the picture there (`dx`, screen
 * pixels from a few feet before the spot to a few after), and for the
 * breakpoint, where the path turns back, out toward the gutter it came
 * nearest (`u` against the lane's middle).
 */
export function labelSide(key: ShotKey, u: number, dx: number): "left" | "right" {
  if (key === "breakpoint") return u < (LEFT_U + RIGHT_U) / 2 ? "left" : "right";
  return dx > 0 ? "left" : "right";
}

/** A label to place: its spot on the screen, which side it leans to, and its width. */
export interface LabelSpot {
  at: Point;
  side: "left" | "right";
  width: number;
}

/** Labels stand this far out from their spot, screen pixels, a leader joining them. */
export const LABEL_GAP = 16;

/**
 * Where each label goes, screen pixels: `LABEL_GAP` out from its spot on its
 * side (the other side where it would run out of the box), inside the box,
 * and each one at least `height` above the one before it on its side (the
 * ball's later spots are further up the picture), so no two cover each
 * other. `x` is the label's leading edge on the right, its trailing edge on
 * the left; `y` its middle.
 */
export function placeLabels(spots: readonly LabelSpot[], box: { w: number; h: number }, height: number, pad = 6): { x: number; y: number; side: "left" | "right" }[] {
  const lastY = { left: Infinity, right: Infinity };
  return spots.map((s) => {
    let side = s.side;
    const fits = (sd: "left" | "right") => (sd === "right" ? s.at.x + LABEL_GAP + s.width <= box.w - pad : s.at.x - LABEL_GAP - s.width >= pad);
    if (!fits(side)) {
      const other = side === "right" ? "left" : "right";
      if (fits(other)) side = other;
    }
    let x = side === "right" ? s.at.x + LABEL_GAP : s.at.x - LABEL_GAP;
    if (side === "right") x = Math.max(pad, Math.min(x, box.w - pad - s.width));
    else x = Math.min(box.w - pad, Math.max(x, pad + s.width));
    let y = Math.min(Math.max(s.at.y, pad + height / 2), box.h - pad - height / 2);
    if (y > lastY[side] - height) y = lastY[side] - height;
    y = Math.max(y, pad + height / 2);
    lastY[side] = y;
    return { x, y, side };
  });
}
