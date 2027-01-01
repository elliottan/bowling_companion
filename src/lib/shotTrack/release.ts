import { ARC_MIN, ARC_REACH, arcFit } from "./ballDetect";
import { sample } from "./image";
import { downAt, intersect, lineThrough, mapLine } from "./homography";
import { imageToLane } from "./laneModel";
import type { GrayFrame, Mat3, Point } from "./types";
import * as fdlibm from "./detMath";

/**
 * The laydown as the owner reads it (2026-11-13): the board under the ball's
 * centre in the frame where the ball sits right above the foul line in the
 * picture, in the hand or in the air, not where it lands.
 *
 * The ball is not a sighting before it lands (the hand and the body are on
 * it), so it is followed back from its first sighting by its own darkness: a
 * disc darker than the lane round its lower half and sides (the hand is over
 * its top). Each step back it may move a few radii and grow a little (it is
 * nearer the camera). It is read in the last frame it sits on the foul line
 * in the picture before it goes out over the lane: followed back from its
 * first sighting, where its bottom first comes down onto the foul line's row,
 * on the foul line straight below its centre (the owner, 2026-11-13, after
 * trying the first frame on the line: shot-06 about 18, frame 33.4). A ball
 * carried over the line never reaches the row (shot-02, shot-03, shot-05: 14
 * to 21 pixels short); it is read where it comes lowest.
 */

export interface ReleaseFrame {
  frame: number;
  /** Disc centre and radius in that frame's pixels. */
  cx: number;
  cy: number;
  r: number;
  /** How much darker the disc is than the lane round it, grey levels. */
  contrast: number;
  /** Put where the ball's motion puts it, the disc found having strayed (`followBack`). */
  held?: boolean;
}

export interface OverFoulLine {
  /** The ball as followed back, latest first. */
  track: ReleaseFrame[];
  /** Fractional frame at which the ball's bottom is last on the foul line's row, or comes closest to it. */
  at: number;
  /** The ball's bottom reached the foul line's row (rather than only coming closest to it). */
  reached: boolean;
  /** Picture point on the foul line straight below the ball's centre then. */
  point: Point;
  /** Lane u there. */
  u: number;
  /**
   * How it was read: `time` when the ball's crossing of the foul line was
   * timed from its touchdown and speed (`atFoulLineTime`), `image` when read
   * where its bottom meets the foul line's row or comes lowest.
   */
  by?: "time" | "image";
  /** With `time`: the reading the picture alone gives, for a cross-check. */
  image?: { at: number; u: number; reached: boolean };
}

/** Mean of the picture over a set of offsets around (x, y); NaN when any falls outside. */
function meanAt(f: GrayFrame, x: number, y: number, offs: Int16Array, reach = Infinity): number {
  let s = 0;
  const n = offs.length / 2;
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi - reach >= 0 && yi - reach >= 0 && xi + reach < f.width && yi + reach < f.height) {
    // Every offset within `reach` of the middle, and all of those inside the picture.
    const d = f.data;
    const w = f.width;
    const at = yi * w + xi;
    for (let k = 0; k < offs.length; k += 2) s += d[at + offs[k + 1] * w + offs[k]];
    return s / n;
  }
  for (let k = 0; k < offs.length; k += 2) {
    const px = xi + offs[k];
    const py = yi + offs[k + 1];
    if (px < 0 || py < 0 || px >= f.width || py >= f.height) return NaN;
    s += f.data[py * f.width + px];
  }
  return s / n;
}

type DiscOffsets = { inner: Int16Array; ring: Int16Array; innerRuns: Int16Array; ringRuns: Int16Array; reach: number; box: { left: number; right: number; top: number; bottom: number } };
const offsetCache = new Map<string, DiscOffsets>();

/**
 * Pixel offsets inside 0.8 r, and in the ring 1.2 r to 1.6 r below and beside
 * the centre (not the top third), for r to a tenth of a pixel: kept by that
 * tenth, so they are made from it (made from the first r asked for, every
 * radius within the tenth took that radius's offsets, and a reading depended
 * on what had been asked before). Each also as runs along rows (`runsOf`),
 * with the box both sets reach (left, right, top, bottom, as offsets).
 */
function offsets(radius: number): DiscOffsets {
  const key = radius.toFixed(1);
  const known = offsetCache.get(key);
  if (known) return known;
  const r = Number(key);
  const inner: number[] = [];
  const ring: number[] = [];
  const R = Math.ceil(1.6 * r);
  for (let j = -R; j <= R; j++) {
    for (let i = -R; i <= R; i++) {
      const d = Math.hypot(i, j);
      if (d <= 0.8 * r) inner.push(i, j);
      else if (d >= 1.2 * r && d <= 1.6 * r && j > -0.5 * d) ring.push(i, j);
    }
  }
  // How far any offset reaches from the middle, pixels.
  const xs = [...inner, ...ring].filter((_, k) => k % 2 === 0);
  const ys = [...inner, ...ring].filter((_, k) => k % 2 === 1);
  const box = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  const out = { inner: Int16Array.from(inner), ring: Int16Array.from(ring), innerRuns: runsOf(inner), ringRuns: runsOf(ring), reach: R, box };
  offsetCache.set(key, out);
  return out;
}

/**
 * Offsets (i, j pairs, row by row, each row left to right, as `offsets` makes
 * them) as runs along rows: [j, first i, last i] for each stretch of
 * neighbouring columns. A run sums with two lookups into its row's running
 * sums (`findDisc`), so a disc's mean costs a few lookups a row, not one a
 * pixel.
 */
export function runsOf(offs: readonly number[]): Int16Array {
  const out: number[] = [];
  for (let k = 0; k < offs.length; k += 2) {
    const n = out.length;
    if (n && out[n - 3] === offs[k + 1] && out[n - 1] === offs[k] - 1) out[n - 1] = offs[k];
    else out.push(offs[k + 1], offs[k], offs[k]);
  }
  return Int16Array.from(out);
}

/**
 * The darkest-against-its-surroundings disc near `near`, with a radius from
 * `radii`, within `reach` pixels across and `reachY` (default `reach`) up and
 * down. Every centre and radius is tried; the means come from each row's
 * running sums over the part of the picture the discs can reach (`runsOf`),
 * which add the same whole pixel values as a pixel-by-pixel sum, so the
 * answer is the same to the last bit, several times sooner (IMG_2986: half of
 * the trace was here). A disc not wholly inside the picture has no mean
 * (`meanAt` gives NaN) and is passed over, as before; a picture of fractions,
 * whose sums would round differently, is summed pixel by pixel (`meanAt`).
 */
export function findDisc(f: GrayFrame, near: Point, radii: number[], reach: number, reachY = reach): { cx: number; cy: number; r: number; contrast: number } | null {
  let best: { cx: number; cy: number; r: number; contrast: number } | null = null;
  const x0 = Math.round(near.x - reach);
  const x1 = Math.round(near.x + reach);
  const y0 = Math.round(near.y - reachY);
  const y1 = Math.round(near.y + reachY);
  const sets = radii.map(offsets);
  const R = Math.max(0, ...sets.map((o) => o.reach));
  // Running sums along each row of the part of the picture any disc reaches.
  const rx0 = Math.max(0, x0 - R);
  const rx1 = Math.min(f.width - 1, x1 + R);
  const ry0 = Math.max(0, y0 - R);
  const ry1 = Math.min(f.height - 1, y1 + R);
  const whole = !(f.data instanceof Float32Array);
  const pw = rx1 - rx0 + 2;
  const pre = new Int32Array(whole ? Math.max(0, pw * (ry1 - ry0 + 1)) : 0);
  for (let y = ry0; whole && y <= ry1; y++) {
    const from = y * f.width + rx0;
    const to = (y - ry0) * pw;
    let sum = 0;
    for (let c = 0; c <= rx1 - rx0; c++) {
      sum += f.data[from + c];
      pre[to + c + 1] = sum;
    }
  }
  const runMean = (x: number, y: number, runs: Int16Array, n: number): number => {
    let sum = 0;
    for (let k = 0; k < runs.length; k += 3) {
      const row = (y + runs[k] - ry0) * pw + x - rx0;
      sum += pre[row + runs[k + 2] + 1] - pre[row + runs[k + 1]];
    }
    return sum / n;
  };
  for (let ri = 0; ri < radii.length; ri++) {
    const r = radii[ri];
    const o = sets[ri];
    const nInner = o.inner.length / 2;
    const nRing = o.ring.length / 2;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        let c: number;
        if (!whole) c = meanAt(f, x, y, o.ring, o.reach) - meanAt(f, x, y, o.inner, o.reach);
        // A pixel of either set outside the picture: no mean.
        else if (x + o.box.left < 0 || y + o.box.top < 0 || x + o.box.right >= f.width || y + o.box.bottom >= f.height) continue;
        else c = runMean(x, y, o.ringRuns, nRing) - runMean(x, y, o.innerRuns, nInner);
        if (Number.isFinite(c) && (!best || c > best.contrast)) best = { cx: x, cy: y, r, contrast: c };
      }
    }
  }
  return best;
}

/**
 * The disc fitted to the ball's own outline: along rays from the rough centre
 * over its lower half and sides (the hand covers its top), where the picture
 * turns from the dark ball to the lighter lane, then a circle through those
 * points with the radius free, twice, dropping points more than 2 pixels off.
 * The darkness match alone keeps the radius it was given, and a ball nearer
 * the camera than that is matched off-centre (the owner, shot-01). The rough
 * disc is kept when too few rays find an edge or the fit strays.
 */
export function fitOutline(f: GrayFrame, d: { cx: number; cy: number; r: number; contrast: number }): { cx: number; cy: number; r: number; contrast: number } {
  let cx = d.cx;
  let cy = d.cy;
  let r = d.r;
  for (let round = 0; round < 3; round++) {
    const pts: { x: number; y: number }[] = [];
    for (let deg = -30; deg <= 210; deg += 6) {
      const a = (deg * Math.PI) / 180;
      const dx = fdlibm.cos(a);
      const dy = fdlibm.sin(a);
      let best = 0;
      let at = -1;
      for (let t = 0.6 * r; t <= 1.6 * r; t += 0.5) {
        const inner = sample(f, cx + dx * (t - 1), cy + dy * (t - 1));
        const outer = sample(f, cx + dx * (t + 1), cy + dy * (t + 1));
        const g = outer - inner;
        if (Number.isFinite(g) && g > best) {
          best = g;
          at = t;
        }
      }
      if (at > 0 && best >= 12) pts.push({ x: cx + dx * at, y: cy + dy * at });
    }
    let use = pts;
    let fit: { cx: number; cy: number; r: number } | null = null;
    for (let pass = 0; pass < 2; pass++) {
      if (use.length < 10) break;
      fit = circleThrough(use);
      if (!fit) break;
      const f0 = fit;
      use = use.filter((p) => Math.abs(Math.hypot(p.x - f0.cx, p.y - f0.cy) - f0.r) <= 2);
    }
    if (!fit || fit.r < 0.75 * d.r || fit.r > 1.6 * d.r || Math.hypot(fit.cx - d.cx, fit.cy - d.cy) > d.r) break;
    cx = fit.cx;
    cy = fit.cy;
    r = fit.r;
  }
  return { cx, cy, r, contrast: d.contrast };
}

/**
 * Most a followed-back ball's radius changes from one frame to the next. Going
 * back in time it comes nearer the camera and grows, a few percent a frame
 * (IMG_2438: 43.4, 44.2, 45.6). A ball in the air under the hand smears
 * sideways with its speed, and the outline fit took the whole smear (IMG_2438
 * frame 71, the owner 2026-12-08: "completely off"): 45.6 to 58.0 in a frame,
 * 23 pixels off the ball.
 */
export const FOLLOW_GROWTH = 1.1;

/** The outline-fitted disc, or the darkness match when the fit changes the size more than a ball can in a frame (`FOLLOW_GROWTH`). */
export function followedDisc(
  f: GrayFrame,
  rough: { cx: number; cy: number; r: number; contrast: number },
  lastR: number
): { cx: number; cy: number; r: number; contrast: number } {
  const d = fitOutline(f, rough);
  return d.r > lastR * FOLLOW_GROWTH || d.r < lastR / FOLLOW_GROWTH ? rough : d;
}

/**
 * Most a followed-back ball's centre may stray from where its motion on the
 * frames already followed puts it, as a share of its radius. Under the hand
 * the ball smears sideways, and the darkness match centres on the smear, not
 * the ball: on IMG_2438 frames 69 to 71 the ring sat 12 to 16 pixels right of
 * the ball (the owner, 2026-12-09, drawing its edges), where frames 72 to 74
 * moved it 7 pixels a frame, smoothly, and carried back put it on the edges
 * drawn. A ball's motion changes little from
 * one frame to the next; the tracer's own steps there, 6 pixels a frame, vary
 * by under 1.
 */
export const FOLLOW_STRAY = 0.15;

/**
 * Frames in a row the ball is put where its motion puts it (`followBack`)
 * before the disc found is believed again. Each guess carries the last one
 * on, so they always look smooth: on IMG_3387 (2027-01-01), the ball let go
 * above the lane, the guesses went on down for six frames, two radii under
 * the ball in plain sight, and the laydown read 7.5 for 8.6.
 */
export const MAX_HELD = 1;

/**
 * Where the ball should be on the frame before the track's last, by its
 * motion: carried on from its last three frames along the curve through them
 * (the swing bends its path; at the bottom of it the ball turns from falling
 * to rising in a few frames), or its last two in a straight line, and its
 * radius growing as it did over them, at most `FOLLOW_GROWTH` a frame. Null
 * with one frame.
 */
export function followPrediction(track: { cx: number; cy: number; r: number }[]): { cx: number; cy: number; r: number } | null {
  const n = track.length;
  if (n < 2) return null;
  const a = track[n - 1];
  const b = track[n - 2];
  const g = (x: number) => Math.max(1 / FOLLOW_GROWTH, Math.min(FOLLOW_GROWTH, x));
  if (n < 3) return { cx: 2 * a.cx - b.cx, cy: 2 * a.cy - b.cy, r: a.r * g(a.r / b.r) };
  const c = track[n - 3];
  return { cx: 3 * a.cx - 3 * b.cx + c.cx, cy: 3 * a.cy - 3 * b.cy + c.cy, r: a.r * g(Math.sqrt(a.r / c.r)) };
}

/**
 * Whether the track's last three frames move smoothly enough to judge the
 * next by: their path bends (its second difference) by no more than `stray`
 * pixels. Where it bends more the motion is changing too fast to carry on: a
 * ball coming down onto the lane at its touchdown, or turning at the bottom
 * of the swing. Two frames give no bend to go by.
 */
function smoothly(track: { cx: number; cy: number }[], stray: number): boolean {
  const n = track.length;
  if (n < 3) return false;
  const [a, b, c] = [track[n - 1], track[n - 2], track[n - 3]];
  return Math.hypot(a.cx - 2 * b.cx + c.cx, a.cy - 2 * b.cy + c.cy) <= stray;
}

/**
 * The ball on the frame before the track's last, followed back by its
 * darkness, and held to its motion: where the frames followed so far move
 * smoothly (`smoothly`) and the disc found strays from `followPrediction` by
 * more than `FOLLOW_STRAY` of a radius, the ball is
 * put where its motion puts it. Searching again near that point does not
 * do: the smear is darker than the ball's own edge, and the match slides to
 * the edge of whatever window it is given. After `MAX_HELD` frames put there
 * the disc found is taken as it is. `contrast` is the wide search's,
 * which says whether the ball is still there at all. Null when it is not
 * found.
 */
export function followBack(f: GrayFrame, track: { cx: number; cy: number; r: number; held?: boolean }[]): { cx: number; cy: number; r: number; contrast: number; held?: boolean } | null {
  const last = track[track.length - 1];
  const rough = findDisc(f, { x: last.cx, y: last.cy }, [last.r, last.r * 1.04, last.r * 1.08], Math.max(4, 0.9 * last.r));
  if (!rough) return null;
  const d = followedDisc(f, rough, last.r);
  const stray = FOLLOW_STRAY * last.r;
  if (!smoothly(track, stray)) return d;
  const p = followPrediction(track)!;
  if (Math.hypot(d.cx - p.cx, d.cy - p.cy) <= stray) return d;
  if (track.slice(-MAX_HELD).filter((t) => t.held).length >= MAX_HELD) return d;
  return { ...p, contrast: rough.contrast, held: true };
}

/** Least-squares circle through points (Kasa), or null when they do not fix one. */
function circleThrough(pts: { x: number; y: number }[]): { cx: number; cy: number; r: number } | null {
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  let suu = 0, svv = 0, suv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
  for (const p of pts) {
    const u = p.x - mx;
    const v = p.y - my;
    suu += u * u;
    svv += v * v;
    suv += u * v;
    suuu += u * u * u;
    svvv += v * v * v;
    suvv += u * v * v;
    svuu += v * u * u;
  }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-9) return null;
  const b1 = 0.5 * (suuu + suvv);
  const b2 = 0.5 * (svvv + svuu);
  const uc = (b1 * svv - b2 * suv) / det;
  const vc = (suu * b2 - suv * b1) / det;
  const r = Math.sqrt(uc * uc + vc * vc + (suu + svv) / n);
  return Number.isFinite(r) ? { cx: mx + uc, cy: my + vc, r } : null;
}

/**
 * Follows the ball back from its first sighting (frame `first`, disc
 * `start`) through earlier frames until its bottom is below the foul line's
 * row in the picture, and reads where it was right above the line. `frame(i)`
 * gives a frame and `H(i)` its lane mapping. Null when the ball cannot be
 * followed (its contrast fades to under a third of the start's) or never
 * reaches the line within `maxBack` frames.
 */
export function overFoulLine(
  frame: (i: number) => GrayFrame | null,
  H: (i: number) => Mat3 | null,
  first: number,
  start: { cx: number; cy: number; r: number },
  maxBack = 30
): OverFoulLine | null {
  const below = (i: number, p: { cx: number; cy: number; r: number }) => {
    const h = H(i);
    if (!h) return null;
    const foul = mapLine(h, [0, 1, 0]);
    // The foul line's row straight below the ball's centre.
    const fy = -(foul[0] * p.cx + foul[2]) / foul[1];
    return { fy, gap: p.cy + p.r - fy };
  };
  const f0 = frame(first);
  if (!f0) return null;
  const rough0 = findDisc(f0, { x: start.cx, y: start.cy }, [start.r], Math.max(2, 0.3 * start.r));
  if (!rough0) return null;
  const d0 = fitOutline(f0, rough0);
  const track: ReleaseFrame[] = [{ frame: first, ...d0 }];
  const first0 = below(first, d0);
  if (!first0) return null;
  const gaps: number[] = [first0.gap];
  const read = (i: number, cx: number, at: number, reached: boolean): OverFoulLine => {
    const h = H(i)!;
    const foul = mapLine(h, [0, 1, 0]);
    const point = { x: cx, y: -(foul[0] * cx + foul[2]) / foul[1] };
    return { track, at, reached, point, u: imageToLane(h, point).u };
  };
  for (let i = first - 1; i >= Math.max(0, first - maxBack); i--) {
    const f = frame(i);
    if (!f || !H(i)) break;
    const d = followBack(f, track);
    if (!d || d.contrast < d0.contrast / 3) break;
    const now = below(i, d)!;
    track.push({ frame: i, ...d });
    gaps.push(now.gap);
    const k = gaps.length - 1;
    // The last frame the ball sits on the line (the owner, 2026-11-13: shot-06
    // about 18): followed back from the lane, where its bottom first comes
    // down onto the foul line's row, between two frames.
    if (gaps[k - 1] <= 0 && now.gap > 0) {
      const s = now.gap / (now.gap - gaps[k - 1]);
      return read(i, d.cx + s * (track[k - 1].cx - d.cx), i + s, true);
    }
    // Two frames in a row higher in the picture than the one before them:
    // that one was where the ball came lowest. Going further back the ball is
    // up in the swing.
    if (k >= 3 && gaps[k] < gaps[k - 1] && gaps[k - 1] < gaps[k - 2] && gaps[k - 2] >= gaps[k - 3]) {
      const j = k - 2;
      const [a, b, c] = [gaps[j + 1], gaps[j], gaps[j - 1]];
      const den = a - 2 * b + c;
      const off = den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / den)) : 0;
      // off > 0 leans to the earlier frame (j + 1 in the track), < 0 to the later one.
      const cx = off >= 0 ? track[j].cx + off * (track[j + 1].cx - track[j].cx) : track[j].cx - off * (track[j - 1].cx - track[j].cx);
      return read(track[j].frame, cx, track[j].frame - off, false);
    }
  }
  return null;
}

/** Where the ball should be on frame `i`, from the lane and its motion: its center's row and its radius, pixels, and "down" there when known; `cx` is where it was on the frame before. */
export type FollowPrediction = (i: number, cx: number) => { cy: number; r: number; down?: Point } | null;

/**
 * The laydown by time (the owner, 2026-11-16: bowlers finish at different
 * distances from the foul line, so where the ball comes lowest in the picture
 * need not be over the line): the ball is followed back from its first
 * sighting on the lane (frame `first`, disc `start`) by its darkness, as
 * `overFoulLine` does, to the fractional frame `at` at which its timing puts
 * it on the foul line (its touchdown distance over its speed, before the
 * touchdown), and read there: its center between the two frames either side,
 * and the lane u where the line from that center straight down in the lane
 * ("down", `downAt`) meets the foul line. Null when the ball is lost before
 * `at` or `at` is not before `first`.
 */
export function atFoulLineTime(
  frame: (i: number) => GrayFrame | null,
  H: (i: number) => Mat3 | null,
  first: number,
  start: { cx: number; cy: number; r: number },
  at: number
): OverFoulLine | null {
  if (!(at < first) || at < first - 60) return null;
  const f0 = frame(first);
  if (!f0) return null;
  const rough0 = findDisc(f0, { x: start.cx, y: start.cy }, [start.r], Math.max(2, 0.3 * start.r));
  if (!rough0) return null;
  const track: ReleaseFrame[] = [{ frame: first, ...fitOutline(f0, rough0) }];
  const lo = Math.floor(at);
  for (let i = first - 1; i >= lo; i--) {
    const f = frame(i);
    if (!f || !H(i)) return null;
    const d = followBack(f, track);
    if (!d || d.contrast < rough0.contrast / 3) return null;
    track.push({ frame: i, ...d });
  }
  const a = track[track.length - 1];
  const b = track.length >= 2 ? track[track.length - 2] : a;
  const s = at - lo;
  const c = { x: a.cx + s * (b.cx - a.cx), y: a.cy + s * (b.cy - a.cy) };
  const h = H(lo)!;
  const d = downAt(h, c);
  const point = intersect(lineThrough(c, { x: c.x + d.x, y: c.y + d.y }), mapLine(h, [0, 1, 0]));
  if (!point) return null;
  return { track, at, reached: true, point, u: imageToLane(h, point).u, by: "time" };
}

/**
 * The ball followed forward by its darkness from a sighting (`start`, in
 * frame `from`) to frame `to`, while it stays at least `minContrast` of its
 * first darkness against what is round it. In front of the rack the pins hide
 * parts of it and its circle slides onto its mirror image, so only its centre
 * across the picture is to be trusted (the owner, shot-01: the board at the
 * pins is read just before the ball meets them).
 *
 * With `predict`, the circle is held to the ball's own size and row (2026-11-16:
 * left free, the outline fit grew the circle frame after frame among the
 * pins, to twice the ball on shot-01 and 1.3 times on shot-02, and slid it
 * down onto the mirror image and sideways onto a pin, so the board read off
 * it fell by two while the ball hooked on), and it is found by the ball's own
 * face rather than its darkness against what is round it: in front of the
 * rack that is a white pin on one side and the dark gap between pins on the
 * other, and the darkness match leaned a pixel or more toward the pin. The
 * picture inside 0.8 of a radius on the starting frame is matched (zero-mean
 * correlation, to a quarter pixel) along the column within 0.6 radii and
 * within a sixth of a radius of the row predicted (from the row before); the follow stops when the
 * best match correlates under `MATCH_MIN` (the ball hidden, or among the
 * falling pins) by the first face, the last frame's and, where the face has
 * changed all at once, the ball's rim alone on its own run.
 */
export function followForward(
  frame: (i: number) => GrayFrame | null,
  from: number,
  start: { cx: number; cy: number; r: number },
  to: number,
  minContrast = 0.6,
  predict?: FollowPrediction,
  before: { frame: number; cx: number }[] = []
): ReleaseFrame[] {
  const f0 = frame(from);
  if (!f0) return [];
  const rough0 = findDisc(f0, { x: start.cx, y: start.cy }, [0.95, 1, 1.05].map((k) => k * start.r), Math.max(2, 0.3 * start.r));
  if (!rough0) return [];
  if (predict) return followFace(frame, f0, from, start, to, rough0.contrast, predict, before);
  let d = fitOutline(f0, rough0);
  const out: ReleaseFrame[] = [];
  for (let i = from + 1; i <= to; i++) {
    const f = frame(i);
    if (!f) break;
    const next = findDisc(f, { x: d.cx, y: d.cy }, [0.96, 0.98, 1].map((k) => k * d.r), Math.max(3, 0.6 * d.r));
    if (!next || next.contrast < minContrast * rough0.contrast) break;
    d = fitOutline(f, next);
    out.push({ frame: i, ...d });
  }
  return out;
}

/** A chain of candidates (`chainCandidates`) goes on over at most this many frames with none in a row. */
export const CHAIN_GAP_FRAMES = 4;

/**
 * The ball carried on past a sighting by the detector's own candidates (the
 * change against the empty lane) that the run left out, from frame to frame
 * in the picture: each frame's candidate nearest where the ball was, within
 * `0.6` of its radius a frame across and a third of it up or down, of about
 * its size (within a third), over gaps of up to `CHAIN_GAP_FRAMES` frames
 * with none. A ball that slows at the far end is left out of the run, whose
 * pace is one straight line in time (`associate`), though the change still
 * shows it frame after frame (2026-11-27, 6602: seen to 52 ft, then
 * candidates on nine of the next twelve frames, one per frame, a pixel to
 * the left each time, 4 to 8 ft short of the run's line). Where the ball is
 * in the picture is what this keeps; its place down the lane, a foot or
 * two a pixel row there, is not used. Pure.
 */
export function chainCandidates<T extends { frame: number; x: number; y: number; r: number }>(
  cands: T[],
  start: { frame: number; cx: number; cy: number; r: number },
  to: number
): T[] {
  const out: T[] = [];
  let at = { frame: start.frame, x: start.cx, y: start.cy, r: start.r };
  for (let i = start.frame + 1; i <= to && i - at.frame <= CHAIN_GAP_FRAMES + 1; i++) {
    const n = i - at.frame;
    let best: { c: T; d: number } | null = null;
    for (const c of cands) {
      if (c.frame !== i) continue;
      const dx = Math.abs(c.x - at.x);
      const dy = Math.abs(c.y - at.y);
      if (dx > Math.max(1.5, 0.6 * at.r) * n || dy > Math.max(1, at.r / 3) * n) continue;
      if (Math.abs(c.r / at.r - 1) > 1 / 3) continue;
      const d = Math.hypot(dx, dy);
      if (!best || d < best.d) best = { c, d };
    }
    if (!best) continue;
    at = { frame: i, x: best.c.x, y: best.c.y, r: best.c.r };
    out.push(best.c);
  }
  return out;
}

/** The face match must correlate at least this well for the follow to go on. */
export const MATCH_MIN = 0.6;

/** `followForward` with a prediction: the ball's face matched along its predicted row. */
function followFace(
  frame: (i: number) => GrayFrame | null,
  f0: GrayFrame,
  from: number,
  start: { cx: number; cy: number; r: number },
  to: number,
  contrast: number,
  predict: FollowPrediction,
  before: { frame: number; cx: number }[]
): ReleaseFrame[] {
  const offs: [number, number][] = [];
  const R = 0.8 * start.r;
  for (let j = -Math.floor(R); j <= R; j++) for (let i = -Math.floor(R); i <= R; i++) if (Math.hypot(i, j) <= R) offs.push([i, j]);
  // A face: the picture inside 0.8 of a radius, less its mean, and its norm.
  const faceAt = (f: GrayFrame, x: number, y: number): { fz: number[]; fn: number } | null => {
    const face = offs.map(([i, j]) => sample(f, x + i, y + j));
    if (face.some((v) => !Number.isFinite(v))) return null;
    const fm = face.reduce((a, b) => a + b, 0) / face.length;
    const fz = face.map((v) => v - fm);
    return { fz, fn: Math.sqrt(fz.reduce((a, b) => a + b * b, 0)) || 1 };
  };
  const first = offs.length < 9 ? null : faceAt(f0, start.cx, start.cy);
  if (!first) return [];
  const ncc = (f: GrayFrame, x: number, y: number, { fz, fn }: { fz: number[]; fn: number } = first): number => {
    let m = 0;
    const vals = new Array<number>(offs.length);
    for (let k = 0; k < offs.length; k++) {
      const v = sample(f, x + offs[k][0], y + offs[k][1]);
      if (!Number.isFinite(v)) return -1;
      vals[k] = v;
      m += v;
    }
    m /= offs.length;
    let sxy = 0;
    let syy = 0;
    for (let k = 0; k < offs.length; k++) {
      const z = vals[k] - m;
      sxy += z * fz[k];
      syy += z * z;
    }
    return syy > 0 ? sxy / (fn * Math.sqrt(syy)) : -1;
  };
  const out: ReleaseFrame[] = [];
  let cx = start.cx;
  // The row is predicted as a change from where the ball was: how far the
  // last frame's row sat from its prediction is carried on (the prediction's
  // own row can be a pixel or two out where a foot down the lane is one).
  const p0 = predict(from, cx);
  let off = p0 ? start.cy - p0.cy : 0;
  // The face the follow matches: the first frame's until it no longer
  // matches, then the last frame's it matched (`REFACE_STEP`).
  let face = first;
  let refaced = false;
  let last = { f: f0, x: start.cx, y: start.cy };
  const search = (f: GrayFrame, p: { cy: number; r: number }, against: { fz: number[]; fn: number }) => {
    const yc = p.cy + off;
    let best = { x: cx, y: yc, c: -Infinity };
    const rx = Math.max(3, 0.6 * p.r);
    const ry = Math.max(1, p.r / 6);
    for (let y = yc - ry; y <= yc + ry + 1e-9; y += 0.25) {
      for (let x = cx - rx; x <= cx + rx + 1e-9; x += 0.25) {
        const c = ncc(f, x, y, against);
        if (c > best.c) best = { x, y, c };
      }
    }
    return best;
  };
  for (let i = from + 1; i <= to; i++) {
    const f = frame(i);
    const p = f ? predict(i, cx) : null;
    if (!f || !p) break;
    let best = search(f, p, face);
    let fromLast = false;
    if (best.c < MATCH_MIN) {
      // The ball's face changes as it nears the pins (their white behind
      // its edge, the picture's sharpening): matched again by the last
      // frame's face, held to the ball's own run (`onTheRun`).
      const prev = faceAt(last.f, last.x, last.y);
      if (prev) {
        best = search(f, p, prev);
        fromLast = true;
        face = prev;
      }
    }
    if (best.c < MATCH_MIN) {
      // Neither face matches: the face changed all at once (2026-11-30,
      // IMG_2986 traced from frame 202: onto the pin deck on frame 184 its
      // upper half lights up, 0.36 against both faces, and the follow stopped
      // three frames short of the pins, which were then read off the line
      // the ball was on, 14.4 where the ball is on 16.2). The ball is placed
      // by its rim alone where it is to be (its size and row known, across
      // the column the face is searched in), held as a later face is
      // (`REFACE_RIM` of it round the ball, on the ball's own run), and
      // followed on by the face it shows there.
      const run = [...before.filter((b) => b.frame < from), { frame: from, cx: start.cx }, ...out];
      const a = arcFit(f, p.down ?? { x: 0, y: 1 }, { x: cx, y: p.cy + off }, p.r, Math.max(3, 0.6 * p.r), true);
      const nf = a && a.support >= REFACE_RIM && onTheRun(run, i, a.cx, p.r) ? faceAt(f, a.cx, a.cy) : null;
      if (!a || !nf) break;
      face = nf;
      refaced = true;
      cx = a.cx;
      off = a.cy - p.cy;
      last = { f, x: a.cx, y: a.cy };
      out.push({ frame: i, cx: a.cx, cy: a.cy, r: p.r, contrast: 0 });
      continue;
    }
    // The face's match carries any offset of the circle it started from;
    // the rim, where it shows, puts the center on the ball itself
    // (`arcFit`, its size known), all the way round: on the dry pin deck its
    // lower rim shows, and against the pit often only that and a side do.
    const a = arcFit(f, p.down ?? { x: 0, y: 1 }, { x: best.x, y: best.y }, p.r, ARC_REACH * p.r, true);
    const rim = a && a.support >= ARC_MIN;
    const at = rim ? { x: a.cx, y: a.cy } : best;
    if ((fromLast || refaced) && !(a && a.support >= REFACE_RIM && onTheRun([...before.filter((b) => b.frame < from), { frame: from, cx: start.cx }, ...out], i, at.x, p.r))) break;
    refaced ||= fromLast;
    cx = at.x;
    off = at.y - p.cy;
    last = { f, x: best.x, y: best.y };
    out.push({ frame: i, cx: at.x, cy: at.y, r: p.r, contrast: contrast * best.c });
  }
  return out;
}

/** Across the picture, how far a frame matched by a later face may step from the run's own step, in the ball's radii. */
export const REFACE_STEP = 0.25;
/** A frame matched by a later face must show this much of the ball's rim round it (`arcFit`'s support): an arm over the ball hides it. */
export const REFACE_RIM = 0.5;
/** The run's step is taken over its last this many frames followed or seen. */
export const REFACE_RUN = 6;

/**
 * Whether a center at column `x` on frame `i` goes on with the ball's run
 * across the picture: its step from the frame before within `REFACE_STEP`
 * radii of the run's mean step over the frames followed so far (from the
 * start), and not against it. Pure.
 */
export function onTheRun(run: { frame: number; cx: number }[], i: number, x: number, r: number): boolean {
  const tail = run.slice(-REFACE_RUN);
  if (tail.length < 3) return false;
  const a = tail[0];
  const b = tail[tail.length - 1];
  const step = (b.cx - a.cx) / (b.frame - a.frame);
  const now = (x - b.cx) / (i - b.frame);
  return Math.abs(now - step) <= REFACE_STEP * r;
}

/** Lane u at the picture column `x` on the lane line `v` feet (board lines run nearly upright at the far end). */
export function uAtColumn(H: Mat3, x: number, v: number): number {
  const l = mapLine(H, [0, 1, -v]);
  const y = -(l[0] * x + l[2]) / l[1];
  return imageToLane(H, { x, y }).u;
}
