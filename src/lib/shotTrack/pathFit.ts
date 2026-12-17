import type { Handedness } from "../../types/bowling";
import { BOARD_FT, CONTACT_IN, handedBoard, hookSlope, hookU, LEFT_U, RIGHT_U, type HookShape } from "./laneModel";
import { arrowFeet } from "../laneGeometry";
import { PIN_POSITIONS } from "../pinGeometry";
import { entrySpeed, launchSpeed } from "./speeds";
import type { Metric, MetricState, PathModel, TrackMetrics } from "./types";
import * as fdlibm from "./detMath";

/** Fitting the path, the distance against time, and the metrics (plan 7.5, 7.6). */

export interface PathPoint {
  v: number;
  u: number;
  /** 0 to 1. */
  w: number;
  /** Down-lane uncertainty of this sighting, feet. */
  sv?: number;
  /** When it was seen, seconds. */
  t?: number;
}

/** Nelder-Mead minimiser, deterministic. */
export function nelderMead(f: (x: number[]) => number, x0: number[], scale: number[], iters = 600): { x: number[]; f: number } {
  const n = x0.length;
  let simplex = [x0, ...x0.map((_, i) => x0.map((v, j) => (i === j ? v + scale[j] : v)))];
  let values = simplex.map(f);
  for (let it = 0; it < iters; it++) {
    const order = values.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
    simplex = order.map((i) => simplex[i]);
    values = order.map((i) => values[i]);
    if (Math.abs(values[n] - values[0]) < 1e-10 * (1 + Math.abs(values[0]))) break;
    const centroid = x0.map((_, j) => simplex.slice(0, n).reduce((s, p) => s + p[j], 0) / n);
    const at = (t: number) => centroid.map((c, j) => c + t * (simplex[n][j] - c));
    const xr = at(-1);
    const fr = f(xr);
    if (fr < values[0]) {
      const xe = at(-2);
      const fe = f(xe);
      if (fe < fr) {
        simplex[n] = xe;
        values[n] = fe;
      } else {
        simplex[n] = xr;
        values[n] = fr;
      }
    } else if (fr < values[n - 1]) {
      simplex[n] = xr;
      values[n] = fr;
    } else {
      const xc = at(fr < values[n] ? -0.5 : 0.5);
      const fc = f(xc);
      if (fc < Math.min(fr, values[n])) {
        simplex[n] = xc;
        values[n] = fc;
      } else {
        for (let i = 1; i <= n; i++) {
          simplex[i] = simplex[i].map((v, j) => simplex[0][j] + 0.5 * (v - simplex[0][j]));
          values[i] = f(simplex[i]);
        }
      }
    }
  }
  let bi = 0;
  for (let i = 1; i <= n; i++) if (values[i] < values[bi]) bi = i;
  return { x: simplex[bi], f: values[bi] };
}

const huber = (r: number, d: number) => (Math.abs(r) <= d ? 0.5 * r * r : d * (Math.abs(r) - 0.5 * d));

// Wide on purpose. Real shots bend from the first feet on (shot-05's slope
// across falls steadily from the laydown to 44 ft), and with the skid held to
// 15 ft or more and the bend to 30 ft or less the fit ran into both limits and
// flattened the breakpoint away.
export const S_RANGE: [number, number] = [0, 55];
export const L_RANGE: [number, number] = [2, 60];

/**
 * The sightings the fit may use: a handful seen again after a long unseen
 * stretch (the ball behind the bowler, say) cannot be told from something
 * else that moved, and a path fitted across the gap is a guess. Groups are
 * split where consecutive sightings are more than `gapFt` apart; groups of
 * fewer than `min` are dropped, unless none is that big, when the biggest
 * stays.
 */
export function withoutIslands<T extends { v: number }>(pts: T[], gapFt = 15, min = 8): T[] {
  const sorted = [...pts].sort((a, b) => a.v - b.v);
  const groups: T[][] = [];
  for (const p of sorted) {
    const g = groups[groups.length - 1];
    if (g && p.v - g[g.length - 1].v <= gapFt) g.push(p);
    else groups.push([p]);
  }
  const big = groups.filter((g) => g.length >= min);
  const keep = new Set((big.length ? big : groups.sort((a, b) => b.length - a.length).slice(0, 1)).flat());
  return pts.filter((p) => keep.has(p));
}

function shape(x: number[]): HookShape {
  return { u0: x[0], a: x[1], s: x[2], L: x[3], k: x[4] };
}

function cost(p: HookShape, pts: PathPoint[]): number {
  let c = 0;
  for (const q of pts) {
    // Far sightings are uncertain in v, which matters where the path is steep.
    const sl = hookSlope(p, q.v);
    const sigma = Math.sqrt(0.25 + (sl * (q.sv ?? 0)) ** 2);
    c += q.w * huber((q.u - hookU(p, q.v)) / sigma, 1.5);
  }
  const out = (x: number, [lo, hi]: [number, number]) => (x < lo ? lo - x : x > hi ? x - hi : 0);
  return c + 1e3 * (out(p.s, S_RANGE) ** 2 + out(p.L, L_RANGE) ** 2);
}

export interface PathFit {
  path: PathModel;
  rms: number;
}

/** Weighted RMS of the across residual, boards. */
export function residualRms(pts: PathPoint[], at: (v: number) => number): number {
  const sw = pts.reduce((s, q) => s + q.w, 0) || 1;
  return Math.sqrt(pts.reduce((s, q) => s + q.w * (q.u - at(q.v)) ** 2, 0) / sw);
}

/**
 * Board against feet with the shape a ball makes: skid, a quadratic bend,
 * roll. Five unknowns, Nelder-Mead from three starts. A ball with no hook
 * fits with k near zero, and that is a valid answer. The path is always this
 * shape: straight, then one bend whose curvature keeps its sign, then
 * straight (the owner, 2026-11-20: "The ball cannot move left and right like
 * that"). Above 0.7 board RMS the sightings are noisy (a small video, a
 * panning camera) and the path is marked `rough`: its bend is not taken as a
 * measured breakpoint. A smoothing spline through them was used before, and
 * it wove with the noise.
 */
export function fitPath(pts: PathPoint[]): PathFit {
  const vs = pts.map((p) => p.v);
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const early = pts.filter((p) => p.v <= lo + Math.max(10, 0.3 * (hi - lo)));
  let u0 = early.reduce((s, p) => s + p.u, 0) / early.length;
  let a = 0;
  if (early.length >= 2) {
    const mv = early.reduce((s, p) => s + p.v, 0) / early.length;
    const num = early.reduce((s, p) => s + (p.v - mv) * (p.u - u0), 0);
    const den = early.reduce((s, p) => s + (p.v - mv) ** 2, 0);
    a = den > 0 ? num / den : 0;
    u0 -= a * mv;
  }
  let best: { x: number[]; f: number } | null = null;
  for (const s of [25, 35, 45]) {
    const r = nelderMead((x) => cost(shape(x), pts), [u0, a, s, 12, -Math.sign(a || 1) * 0.02], [1, 0.05, 5, 5, 0.01], 1500);
    const again = nelderMead((x) => cost(shape(x), pts), r.x, [0.3, 0.02, 2, 2, 0.005], 1500);
    if (!best || again.f < best.f) best = again;
  }
  const p = shape(best!.x);
  p.s = Math.min(S_RANGE[1], Math.max(S_RANGE[0], p.s));
  p.L = Math.min(L_RANGE[1], Math.max(L_RANGE[0], p.L));
  const rms = residualRms(pts, (v) => hookU(p, v));
  return rms <= ROUGH_RMS ? { path: { kind: "hook", ...p }, rms } : { path: { kind: "hook", ...p, rough: true }, rms };
}

/** Over this RMS across, boards, the ball's shape fits its sightings loosely (`PathModel.rough`). */
export const ROUGH_RMS = 0.7;

/** The fitted path's u at v feet. A spline from an older trace: linear between its knots, held flat-sloped beyond. */
export function pathU(p: PathModel, v: number): number {
  if (p.kind === "hook" || !p.knots || p.knots.length < 2) return hookU(p, v);
  const k = p.knots;
  if (v <= k[0][0]) return k[0][1] + ((k[1][1] - k[0][1]) / (k[1][0] - k[0][0])) * (v - k[0][0]);
  for (let i = 1; i < k.length; i++) {
    if (v <= k[i][0]) return k[i - 1][1] + ((k[i][1] - k[i - 1][1]) * (v - k[i - 1][0])) / (k[i][0] - k[i - 1][0]);
  }
  const n = k.length - 1;
  return k[n][1] + ((k[n][1] - k[n - 1][1]) / (k[n][0] - k[n - 1][0])) * (v - k[n][0]);
}

export interface MotionPoint {
  t: number;
  v: number;
  w: number;
}

/**
 * Distance against time, v(t) = v0 + w t + d t^2 / 2 with d at or below zero
 * (a ball only slows). Weighted, iteratively reweighted for robustness.
 */
export function fitMotion(pts: MotionPoint[]): { v0: number; w: number; d: number } {
  let wts = pts.map((p) => p.w);
  let res = { v0: 0, w: 0, d: 0 };
  for (let it = 0; it < 6; it++) {
    res = solveMotion(pts, wts, true);
    if (res.d > 0) res = solveMotion(pts, wts, false);
    const r = pts.map((p) => p.v - (res.v0 + res.w * p.t + 0.5 * res.d * p.t * p.t));
    const sw = wts.reduce((s, x) => s + x, 0) || 1;
    const sigma = Math.max(0.2, Math.sqrt(r.reduce((s, x, i) => s + wts[i] * x * x, 0) / sw));
    wts = pts.map((p, i) => p.w * (Math.abs(r[i]) <= 2 * sigma ? 1 : (2 * sigma) / Math.abs(r[i])));
  }
  return res;
}

function solveMotion(pts: MotionPoint[], wts: number[], quad: boolean): { v0: number; w: number; d: number } {
  const m = quad ? 3 : 2;
  const A = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const b = new Array<number>(m).fill(0);
  pts.forEach((p, i) => {
    const row = [1, p.t, 0.5 * p.t * p.t].slice(0, m);
    for (let r = 0; r < m; r++) {
      b[r] += wts[i] * row[r] * p.v;
      for (let c = 0; c < m; c++) A[r][c] += wts[i] * row[r] * row[c];
    }
  });
  for (let r = 0; r < m; r++) A[r][r] += 1e-9;
  for (let c = 0; c < m; c++) {
    for (let r = c + 1; r < m; r++) {
      const f = A[r][c] / A[c][c];
      for (let k = c; k < m; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const x = new Array<number>(m).fill(0);
  for (let r = m - 1; r >= 0; r--) {
    let s = b[r];
    for (let k = r + 1; k < m; k++) s -= A[r][k] * x[k];
    x[r] = s / A[r][r];
  }
  return { v0: x[0], w: x[1], d: quad ? x[2] : 0 };
}

export const FTS_TO_MPH = 3600 / 5280;

/** Time at which v(t) reaches `v`, or null. */
export function timeAtFeet(m: { v0: number; w: number; d: number }, v: number): number | null {
  if (Math.abs(m.d) < 1e-9) return m.w > 0 ? (v - m.v0) / m.w : null;
  const disc = m.w * m.w + 2 * m.d * (v - m.v0);
  if (disc < 0) return null;
  return (-m.w + Math.sqrt(disc)) / m.d;
}

/**
 * Where the ball's centre is when it first touches a pin, following the path:
 * the first pin whose centre comes within a ball-plus-pin radius of it. That
 * instant is when the pins start to move (the pin anchor of plan 7.6).
 */
export function pinContactFeet(path: PathModel): number | null {
  return firstPinContact((v) => pathU(path, v));
}

/** Feet at which a ball whose lane u at v feet is `uAt(v)` first touches a pin, or null. */
export function firstPinContact(uAt: (v: number) => number): number | null {
  const reach = CONTACT_IN / 12;
  let bestV: number | null = null;
  for (const pin of Object.values(PIN_POSITIONS)) {
    // The rack is symmetric, so a pin's board reads the same in lane u.
    for (let v = pin.feet - reach; v <= pin.feet; v += 0.01) {
      const dx = (uAt(v) - pin.board) * BOARD_FT;
      if (Math.hypot(dx, pin.feet - v) <= reach) {
        if (bestV === null || v < bestV) bestV = v;
        break;
      }
    }
  }
  return bestV;
}

export interface MetricInput {
  path: PathModel;
  hand: Handedness;
  /** Feet of the sightings used in the fit (not airborne). */
  seen: number[];
  /** Feet of the touchdown, when the touchdown frame was found. */
  touchdown: number | null;
  motion: { v0: number; w: number; d: number };
  /** Seconds of the first and last sighting. */
  tFirst: number;
  tLast: number;
  /** The distance scale came from the foul line or the arrows, and the pin anchor was found. */
  speedMeasured: boolean;
  /**
   * Average speed between the two sharp events, the touchdown and the first
   * frame the rack moves (plan 7.6), when both were seen, ft/s. It does not
   * lean on the far distance scale, so it is preferred to the fit.
   */
  anchoredSpeed?: number;
  /**
   * Lane u under the ball where it sits right above the foul line in the
   * picture, followed back from its first sighting (`release.ts`). When
   * given, it is the laydown, measured.
   */
  overFoulLineU?: number;
  /**
   * Lane u of the ball just before it meets the pins, followed to the frame
   * before the rack moves (`pipeline.ts`). When given, it is the board at the
   * pins, measured.
   */
  pinsU?: number;
  /** The ball was followed to near the pins but the moment it meets them is hidden. */
  pinsEstimated?: boolean;
  /**
   * The sightings the path was fitted to. With them the laydown and the
   * arrows are read off the sightings around them, not off the whole path.
   */
  points?: PathPoint[];
  /** When the rack was first seen to move, seconds: the ball has met the pins by then. */
  rackMovesAt?: number;
}

/** Weighted straight line y = a + b x through the points, or null with fewer than two distinct x. */
function line(xs: number[], ys: number[], ws: number[]): { a: number; b: number } | null {
  const sw = ws.reduce((s, w) => s + w, 0);
  if (!(sw > 0)) return null;
  const mx = xs.reduce((s, x, i) => s + ws[i] * x, 0) / sw;
  const my = ys.reduce((s, y, i) => s + ws[i] * y, 0) / sw;
  const den = xs.reduce((s, x, i) => s + ws[i] * (x - mx) ** 2, 0);
  if (!(den > 0)) return null;
  const b = xs.reduce((s, x, i) => s + ws[i] * (x - mx) * (ys[i] - my), 0) / den;
  return { a: my - b * mx, b };
}

/**
 * The ball's board where it first meets a pin, from its last sightings alone
 * (from 54 ft on), in lane u, or null when there are too few. Each of board
 * and distance is a straight line against time through those sightings: next
 * to the rack a pixel is about a foot, so a sighting's own distance jumps
 * about, but a line through several of them holds. The ball meets the pin
 * when that line reaches `contactV`, or when the rack is first seen to move,
 * whichever is sooner; sightings after either are the ball among the pins and
 * are not used.
 */
export function boardAtPins(pts: PathPoint[], contactV: number, rackMovesAt?: number): number | null {
  // Which sightings are from 54 ft to contact is judged by the line through
  // them, not by each sighting's own distance, which jumps about.
  const near = pts.filter((p) => p.t !== undefined && p.w > 0 && p.v >= PINS_FROM_FT - 4 && (rackMovesAt === undefined || p.t < rackMovesAt));
  if (near.length < 4) return null;
  const all = line(near.map((p) => p.t!), near.map((p) => p.v), near.map((p) => p.w));
  if (!all || !(all.b > 0)) return null;
  const late = near.filter((p) => {
    const v = all.a + all.b * p.t!;
    return v >= PINS_FROM_FT && v <= contactV + 0.2;
  });
  if (late.length < 4) return null;
  const ts = late.map((p) => p.t!);
  const ws = late.map((p) => p.w);
  if (Math.max(...ts) - Math.min(...ts) < 0.03) return null;
  const vt = line(ts, late.map((p) => p.v), ws);
  const ut = line(ts, late.map((p) => p.u), ws);
  if (!vt || !ut) return null;
  let tc = vt.b > 0 ? (contactV - vt.a) / vt.b : Math.max(...ts);
  if (rackMovesAt !== undefined) tc = Math.min(tc, rackMovesAt);
  // Never run the line on past the rack's first movement or far beyond the last sighting.
  tc = Math.min(tc, Math.max(...ts) + 0.1);
  return ut.a + ut.b * tc;
}

/** The board at the pins is read off the sightings from here on, feet. */
export const PINS_FROM_FT = 54;

/** Feet of sightings a local reading takes in, either side of where it reads (from the first sighting on, for the laydown). */
export const LOCAL_SPAN_FT = 10;

/**
 * The ball followed back to the foul line is read there unless it is further
 * than this, boards, from the line its first feet on the lane run back to.
 * On the 16 clips of the regression check the two lie 0.05 to 0.9 apart.
 */
export const LAYDOWN_LINE_TOL = 1.5;

/**
 * The touchdown and the arrows are read off one straight line through the
 * sightings from the first to this far, feet: the ball skids straight there
 * (on the 16 clips of the regression check the line moves the arrows 0.0 to
 * 0.34 board from the 10 ft around them), and two readings off one line lie
 * on it. The laydown is the ball itself at the foul line (`metrics`).
 */
export const SKID_LINE_TO_FT = 20;

/**
 * The board at `at` feet from the sightings between `lo` and `hi` feet alone:
 * a weighted straight line through them, with far outliers weighed down. Null
 * with fewer than `minCount` sightings there or less than `minSpan` feet of
 * them.
 *
 * The whole path has one bend, and a shot that curves gently from the foul
 * line and then turns hard near the pins pulls its straight start away from
 * the sightings (shot-02: 0.7 board at the foul line). Over 10 ft every shot
 * is straight enough for a line.
 */
export function localU(pts: PathPoint[], lo: number, hi: number, at: number, minCount = 6, minSpan = 4): number | null {
  const near = pts.filter((p) => p.v >= lo && p.v <= hi && p.w > 0);
  if (near.length < minCount) return null;
  const vs = near.map((p) => p.v);
  if (Math.max(...vs) - Math.min(...vs) < minSpan) return null;
  let wts = near.map((p) => p.w);
  let u0 = 0;
  let a = 0;
  for (let it = 0; it < 5; it++) {
    const sw = wts.reduce((s, w) => s + w, 0);
    const mv = near.reduce((s, p, i) => s + wts[i] * p.v, 0) / sw;
    const mu = near.reduce((s, p, i) => s + wts[i] * p.u, 0) / sw;
    const den = near.reduce((s, p, i) => s + wts[i] * (p.v - mv) ** 2, 0);
    a = den > 0 ? near.reduce((s, p, i) => s + wts[i] * (p.v - mv) * (p.u - mu), 0) / den : 0;
    u0 = mu - a * mv;
    const r = near.map((p) => p.u - (u0 + a * p.v));
    // The spread from the median residual, so one wild sighting does not set it.
    const abs = r.map(Math.abs).sort((x, y) => x - y);
    const sigma = Math.max(0.15, 1.4826 * abs[abs.length >> 1]);
    wts = near.map((p, i) => p.w * (Math.abs(r[i]) <= 2 * sigma ? 1 : ((2 * sigma) / Math.abs(r[i])) ** 2));
  }
  return u0 + a * at;
}

/** A bend of at least this many boards over the path's bend says which way the ball turns; a smaller one is taken as a hook (`bendSign`). */
export const BACKUP_MIN_BOARDS = 2;

/**
 * Which way the path bends in the bowler's handed boards: 1 for a hook (the
 * ball goes out toward the bowler's own gutter, then comes back), -1 for a
 * backup ball, which bends the other way (2026-12-08, IMG_2438: a
 * left-hander's backup, out from 22 to about 25 and back to 19 at the pins,
 * had its turn looked for at the lowest board and got no breakpoint). Only a
 * bend of `BACKUP_MIN_BOARDS` or more is taken as a backup: a straight ball's
 * slight bend says nothing either way.
 */
export function bendSign(path: PathModel, hand: Handedness): 1 | -1 {
  const bend = path.k * path.L * path.L * (hand === "right" ? -1 : 1);
  return bend <= -BACKUP_MIN_BOARDS ? -1 : 1;
}

/** A breakpoint is this far down the lane, feet, or it is not one (they lie at 30 to 50 ft; a turn nearer the foul line is the path's shape, not the ball's). */
export const BREAKPOINT_FT: [number, number] = [24, 56];
/** Measured with sightings this close on both sides of it, feet... */
export const BP_SEEN_FT = 5;
/** ...estimated with sightings this close, and missing beyond. */
export const BP_REACH_FT = 15;
/** More boards than this from the breakpoint back to the pins is more hook than a ball has. */
export const MAX_HOOK_BOARDS = 20;
/** An estimated board at the pins this far from the straight line through the last 10 ft seen, run on, is not the ball's direction. */
export const PINS_LINE_TOL = 3;

/**
 * The breakpoint's state: missing unless it lies inside the path (not at its
 * ends), in `BREAKPOINT_FT`, with sightings on both sides within
 * `BP_REACH_FT`; measured with sightings within `BP_SEEN_FT` on both sides
 * on a path whose shape fits them (a hook, not rough), else estimated.
 */
export function breakpointState(bpV: number | null, lo: number, hi: number, seen: number[], path: PathModel): MetricState {
  if (bpV === null || !(bpV > lo + 0.5 && bpV < hi - 0.5)) return "missing";
  if (bpV < BREAKPOINT_FT[0] || bpV > BREAKPOINT_FT[1]) return "missing";
  const within = (d: number) => seen.some((s) => s < bpV && s >= bpV - d) && seen.some((s) => s > bpV && s <= bpV + d);
  if (!within(BP_REACH_FT)) return "missing";
  return within(BP_SEEN_FT) && path.kind === "hook" && !path.rough ? "measured" : "estimated";
}

/**
 * The board the ball would reach the pins on (`contactV`, feet) with no
 * hook, from the path's furthest point out (`bpV`, its board `board(bpV)`):
 * that board where the path turns there, and where it is furthest out at
 * its start (`lo`) and never comes back, the line it runs on there carried
 * on to the pins. Hook is the board at the pins past this (2026-11-25,
 * IMG_2938: a left-hander's spare at the 10 pin, board 8 at the foul line
 * to 39 at the pins on a straight line, was dropped as 31 boards of hook).
 */
export function hookFrom(board: (v: number) => number, bpV: number, lo: number, contactV: number): number {
  const at = board(bpV);
  if (bpV > lo + 0.5) return at;
  const slope = board(bpV + 1) - at;
  return slope > 0 ? at + slope * (contactV - bpV) : at;
}

/**
 * Whether a board at the pins can stand: on the lane (a ball off it meets no
 * pin), and, when estimated, within `PINS_LINE_TOL` of where the straight
 * line through the last 10 ft of sightings runs on to `contactV` (a reading
 * that turns away from the way the ball was going is the path's guess, not
 * the ball's). Without sightings there, an estimate does not stand.
 */
export function pinsPlausible(board: number, state: MetricState, pts: PathPoint[], to: number, contactV: number, hand: Handedness): boolean {
  if (!(board >= LEFT_U && board <= RIGHT_U)) return false;
  if (state !== "estimated") return true;
  const u = localU(pts, to - LOCAL_SPAN_FT, to, contactV, 4, 3);
  return u !== null && Math.abs(handedBoard(u, hand) - board) <= PINS_LINE_TOL;
}

/**
 * How far each of the laydown, the touchdown and the arrows is trusted when
 * the three are put on one straight line (`straightThrough`), by its state.
 * The touchdown counts least: it is read where the ball has only just come
 * down, nearest the camera and seen at its steepest, and against the owner's
 * counts it was the one off (2026-12-15, seven shots counted by eye: the
 * touchdown read up to 0.87 board low, the laydown and the arrows within
 * 0.47). Measured laydown and arrows carry the line; an estimated one leans
 * on it less.
 */
export const LINE_WEIGHT = { laydown: { measured: 1, estimated: 0.3 }, touchdown: 0.1, arrows: { measured: 1, estimated: 0.3 } } as const;

/**
 * The laydown (0 ft), the touchdown (`touchdownFeet`) and the arrows
 * (`arrowsFeet`, where the ball crosses them) put on one straight line: the weighted least-squares line through the three
 * (`LINE_WEIGHT`), each then read off it. The ball skids straight from the
 * foul line past the arrows, so the three lie on one line (2026-12-14, the
 * owner: "the 3-4 points need to draw a line, and you should assign
 * confidence levels to each and then try to fit the line towards the more
 * confident readings"). The breakpoint is not on it: the ball has turned by
 * then. A reading that is missing stays missing, and with the laydown or the
 * arrows missing there is no line, so the three stand as read.
 */
export function straightThrough(laydown: Metric, touchdown: Metric, touchdownFeet: number | null, arrows: Metric, arrowsFeet = 15): [Metric, Metric, Metric] {
  // Two readings already lie on the line through them.
  if (laydown.value === null || arrows.value === null || touchdown.value === null || touchdownFeet === null) return [laydown, touchdown, arrows];
  const w = (m: Metric, by: { measured: number; estimated: number }) => (m.state === "measured" ? by.measured : by.estimated);
  const pts: [number, number, number][] = [
    [0, laydown.value, w(laydown, LINE_WEIGHT.laydown)],
    [touchdownFeet, touchdown.value, LINE_WEIGHT.touchdown],
    [arrowsFeet, arrows.value, w(arrows, LINE_WEIGHT.arrows)]
  ];
  const sw = pts.reduce((a, [, , wt]) => a + wt, 0);
  const mx = pts.reduce((a, [x, , wt]) => a + wt * x, 0) / sw;
  const my = pts.reduce((a, [, y, wt]) => a + wt * y, 0) / sw;
  const sxx = pts.reduce((a, [x, , wt]) => a + wt * (x - mx) ** 2, 0);
  const slope = pts.reduce((a, [x, y, wt]) => a + wt * (x - mx) * (y - my), 0) / sxx;
  const at = (x: number) => my + slope * (x - mx);
  return [{ ...laydown, value: at(0) }, { ...touchdown, value: at(touchdownFeet) }, { ...arrows, value: at(arrowsFeet) }];
}

/** What the readings are read off, without the hand they are counted from: kept with a result so another hand reads it again (`handedMetrics`). */
export type ReadOff = Omit<MetricInput, "hand">;

/**
 * `metrics`, with the arrows estimated where the sightings stop short of
 * where the ball crosses them (`arrowsCrossing`): a trace seen near the foul
 * line only reads them off the line through what it saw (shot-04, seen to
 * 13.6 ft).
 */
export function handedMetrics(inp: MetricInput): TrackMetrics {
  const met = metrics(inp);
  if (inp.seen.length && Math.max(...inp.seen) < arrowsFeetOf(met.arrows.value) && met.arrows.state === "measured") met.arrows = { ...met.arrows, state: "estimated" };
  return met;
}

/**
 * Where a ball read at handed board `board` at the arrows crossed them: the
 * V's distance on that board (`arrowFeet`), the outer arrows' (12 ft) beyond
 * them; 15 ft with no reading. The arrows reading is the board at that
 * distance, so the one gives the other (`arrowsCrossing`).
 */
export function arrowsFeetOf(board: number | null): number {
  return board === null || !Number.isFinite(board) ? 15 : arrowFeet(Math.min(Math.max(board, 5), 35));
}

/**
 * The distance at which a ball on the line `boardAt` (handed board at a
 * distance) crosses the arrows. The arrows stand in a V, every five boards,
 * the middle one (board 20) furthest out (`arrowFeet`: 16 ft, the outer ones
 * at 12), and the arrows reading is the board where the ball crosses that V,
 * as the owner counts it (2026-12-17: IMG_2431, a ball near board 10 read at
 * the 2nd arrow, about 13.3 ft, not at 15). `boardAt` changes little over a
 * foot, so a few rounds settle it.
 */
export function arrowsCrossing(boardAt: (v: number) => number | null): number {
  let v = 15;
  for (let i = 0; i < 4; i++) {
    const b = boardAt(v);
    if (b === null || !Number.isFinite(b)) return v;
    v = arrowsFeetOf(b);
  }
  return v;
}

const M = (value: number | null, state: MetricState): Metric => (value === null || !Number.isFinite(value) ? { value: null, state: "missing" } : { value, state });

/** The metrics and their states (plan 7.5, R11), in handed boards, feet, degrees and mph. */
export function metrics(inp: MetricInput): TrackMetrics {
  const { path, hand, seen } = inp;
  const from = Math.min(...seen);
  const to = Math.max(...seen);
  const board = (v: number) => handedBoard(pathU(path, v), hand);
  const near = (v: number, d: number) => seen.some((s) => Math.abs(s - v) <= d);
  const skidCount = seen.filter((v) => v <= path.s).length;
  // The laydown and the arrows are read off the sightings around them where
  // there are enough; the whole path's board is the fallback.
  const pts = inp.points ?? [];
  const local = (lo: number, hi: number, at: number) => {
    const u = localU(pts, lo, hi, at);
    return u === null ? board(at) : handedBoard(u, hand);
  };
  // The skid, from the first sighting to 20 ft, as one straight line
  // (`SKID_LINE_TO_FT`): the touchdown and the arrows are read off it, so the
  // two lie on one line, as the ball does (2026-12-12, the owner: "the
  // laydown to touchdown to arrows is still not a straight line across many
  // videos"). The laydown is not: it is the ball itself at the foul line (below).
  const skid = from <= 6 ? (at: number) => localU(pts, from, SKID_LINE_TO_FT, at) : () => null;
  const onSkid = (at: number, otherwise: () => number) => {
    const u = skid(at);
    return u === null ? otherwise() : handedBoard(u, hand);
  };
  const board0 = from <= 6 ? onSkid(0, () => local(from, from + LOCAL_SPAN_FT, 0)) : board(0);
  // The arrows are read where the ball crosses their V (`arrowsCrossing`),
  // on the skid line, or where the sightings run there.
  const arrowsFeet = arrowsCrossing((v) => onSkid(v, () => local(v - LOCAL_SPAN_FT / 2, v + LOCAL_SPAN_FT / 2, v)));
  const boardArrows = onSkid(arrowsFeet, () => local(arrowsFeet - LOCAL_SPAN_FT / 2, arrowsFeet + LOCAL_SPAN_FT / 2, arrowsFeet));

  // The laydown is the board over the foul line (0 ft), wherever the ball
  // comes down: one distance for every shot, so shots compare. The touchdown
  // is seen within 6 ft of it, so the line through the first 10 ft of
  // sightings runs back a few feet at most. Where the ball lands is reported
  // beside it.
  //
  // The laydown is the ball itself, followed back to the foul line, read
  // there. From 0.121.3 to 0.121.4 it was read off the skid line run back to
  // the foul line instead, on the reasoning that a ball seen in the air is
  // not over the board under it: run back, the line sat 0.1 to 1.1 boards
  // below the ball on every one of 12 clips. The owner's count settled it the
  // other way (2026-12-14, IMG_2986, the board under the ball at the foul
  // line, counted to the board's middle: 18.9; the ball followed back read
  // 18.6, the skid line 18.1): the ball is where it is seen, and its first
  // feet on the lane drift a little off the line it then skids on. "Laydown
  // should always be the ball at the foul line."
  //
  // The skid line stands in only where the ball followed back is off the line
  // through its first 10 ft by more than `LAYDOWN_LINE_TOL`, which is the ball
  // still in the hand, not over the foul line (2026-12-08, IMG_2438: a backup
  // ball followed back in the hand read 22.4, its first 10 ft on the lane run
  // back to 20.0; the owner: 20 to 21), and where the ball was not followed.
  const followed = inp.overFoulLineU !== undefined ? handedBoard(inp.overFoulLineU, hand) : null;
  const onLine = from <= 6 ? localU(pts, from, from + LOCAL_SPAN_FT, 0) : null;
  const laydownRead =
    followed !== null
      ? M(onLine !== null && Math.abs(followed - handedBoard(onLine, hand)) > LAYDOWN_LINE_TOL ? board0 : followed, "measured")
      : inp.touchdown !== null ? M(board0, "measured") : from <= 30 ? M(board0, "estimated") : M(null, "missing");
  const touchdownRead = inp.touchdown !== null ? M(onSkid(inp.touchdown, () => board(inp.touchdown!)), "measured") : M(null, "missing");
  const touchdownFeet = inp.touchdown !== null ? M(inp.touchdown, "measured") : M(null, "missing");
  const arrowsRead = near(arrowsFeet, 3) ? M(boardArrows, "measured") : from <= 30 && skidCount >= 6 ? M(boardArrows, "estimated") : M(null, "missing");
  // The three then go on one straight line, as the ball does through its
  // skid, weighted by how far each is trusted (`straightThrough`).
  const [laydown, touchdown, arrows] = straightThrough(laydownRead, touchdownRead, inp.touchdown, arrowsRead, arrowsFeet);

  // Breakpoint: the point furthest out before the ball turns back. For a
  // hook that is the lowest handed board (furthest toward the bowler's own
  // gutter); for a backup ball, which bends the other way, the highest
  // (`turn`).
  const turn = bendSign(path, hand);
  let bpV: number | null = null;
  let bpB = Infinity;
  const lo = Math.max(0, from);
  const hi = Math.min(60, to + 5);
  for (let v = lo; v <= hi; v += 0.25) {
    const b = board(v);
    if (turn * b < turn * bpB || bpV === null) {
      bpB = b;
      bpV = v;
    }
  }
  const bpState = breakpointState(bpV, lo, hi, seen, path);

  // Not read at all when the ball was last seen short of 54 ft (the owner,
  // shot-05: last seen at 52.8 ft, the pins cannot be seen, and "about 9.2"
  // was too sure of itself).
  const seenState: MetricState = to >= 57 ? "measured" : to >= 54 ? "estimated" : "missing";
  let pinState = seenState;
  // The board at the pins is read off the last sightings alone, like the
  // laydown: a ball turns hardest in its last feet (shot-01: a board a foot),
  // and the whole path, one bend and then straight, runs under it. Their
  // distance is taken from when they were seen (the fitted distance against
  // time): next to the rack a pixel is a foot, so a sighting's own distance
  // jumps about, and its time does not.
  //
  // It is read where the ball first meets a pin (the owner's reading of
  // shot-06: about 18, a high pocket, where 60 ft read 19.5), and only from
  // sightings before then: after it the ball is deflected by the pins.
  const m = inp.motion;
  // Where it meets a pin depends on its board there: two rounds settle it.
  let contactV = 60;
  let lastU: number | null = null;
  for (let round = 0; round < 3; round++) {
    lastU = boardAtPins(pts, contactV, inp.rackMovesAt);
    const at = lastU ?? pathU(path, contactV);
    contactV = firstPinContact(() => at) ?? 60;
  }
  lastU = boardAtPins(pts, contactV, inp.rackMovesAt);
  const board60 = lastU === null ? board(contactV) : handedBoard(lastU, hand);
  let pinsValue: number | null = inp.pinsU !== undefined ? handedBoard(inp.pinsU, hand) : pinState === "missing" ? null : board60;
  if (inp.pinsU !== undefined) pinState = inp.pinsEstimated ? "estimated" : "measured";
  // The gates (2026-11-22, IMG_0047 on the owner's phone: breakpoint at
  // 14 ft, the pins 36.7 estimated, off a path that swung across the lane
  // past the last sighting). Never a wrong number rather than none.
  if (pinsValue !== null && !pinsPlausible(pinsValue, pinState, pts, to, contactV, hand)) pinsValue = null;
  let breakpoint = bpState === "missing" ? M(null, "missing") : M(bpB, bpState);
  let breakpointFeet = bpState === "missing" ? M(null, "missing") : M(bpV, bpState);
  if (pinsValue !== null && Number.isFinite(bpB) && turn * pinsValue - hookFrom((v) => turn * board(v), bpV!, lo, contactV) > MAX_HOOK_BOARDS) {
    // More hook than a ball has, from the path's furthest point out to the
    // pins, wherever that is: the far end of the path is not the ball's.
    pinsValue = null;
    breakpoint = M(null, "missing");
    breakpointFeet = M(null, "missing");
  }
  if (pinsValue === null) pinState = "missing";
  const pins = M(pinsValue, pinState);
  const entry = (fdlibm.atan(Math.abs(board(60) - board(54)) * BOARD_FT / 6) * 180) / Math.PI;
  const entryAngle = seenState === "missing" || pinsValue === null ? M(null, "missing") : M(entry, seenState);
  const skidSpan = seen.filter((v) => v <= path.s);
  const launch = (fdlibm.atan(Math.abs(path.a) * BOARD_FT) * 180) / Math.PI;
  const launchAngle =
    skidSpan.length >= 2 && Math.max(...skidSpan) - Math.min(...skidSpan) >= 10 ? M(launch, "measured") : M(launch, from <= 30 ? "estimated" : "missing");

  const vAt = (t: number) => m.v0 + m.w * t + 0.5 * m.d * t * t;
  // Two readings: the slope of the fitted distance against time over the
  // visible range, and the two sharp events. Measured only when they agree
  // within 1.5 mph; otherwise the slope, as estimated.
  const slope = ((vAt(inp.tLast) - vAt(inp.tFirst)) / (inp.tLast - inp.tFirst)) * FTS_TO_MPH;
  const anchored = inp.anchoredSpeed !== undefined ? inp.anchoredSpeed * FTS_TO_MPH : null;
  const agree = anchored !== null && Math.abs(anchored - slope) <= 1.5;
  const avg = agree ? anchored : slope;
  const spState: MetricState = inp.speedMeasured && agree ? "measured" : "estimated";
  const sane = (x: number) => x >= 8 && x <= 26;
  const speed = sane(avg) ? M(avg, spState) : M(null, "missing");
  const t60 = timeAtFeet(m, 60);
  const endSpeed = t60 !== null ? (m.w + m.d * t60) * FTS_TO_MPH : NaN;
  const speedAtPins = to >= 52 && sane(endSpeed) ? M(endSpeed, spState) : M(null, "missing");
  // The launch and entry speeds from the sightings in their own stretches,
  // each at its own time (`speeds.ts`); none without timed sightings.
  const timed = pts.flatMap((p) => (p.t !== undefined ? [{ t: p.t, v: p.v, w: p.w }] : []));
  const launchSpeedM = launchSpeed(timed);
  const entrySpeedM = entrySpeed(timed, inp.rackMovesAt);
  return {
    laydown, touchdown, touchdownFeet, arrows, breakpoint, breakpointFeet, pins, entryAngle, launchAngle, speed, speedAtPins,
    launchSpeed: launchSpeedM, entrySpeed: entrySpeedM
  };
}
