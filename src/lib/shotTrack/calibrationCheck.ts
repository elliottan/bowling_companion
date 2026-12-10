import { arrowFeet } from "../laneGeometry";
import { PIN_POSITIONS } from "../pinGeometry";
import { apply, downAt } from "./homography";
import { median, parabolaPeak, sample } from "./image";
import { BALL_DIAMETER_IN, expectedRadiusPx, imageToLane } from "./laneModel";
import type { GrayFrame, Mat3 } from "./types";

/**
 * The pins and arrows test of a calibration (plan 6.5, R8). Things whose lane
 * position is known are found in the picture and compared, in boards, with
 * where the mapping puts them. The pins test the far end, where pixels are
 * scarcest; the arrows the near end.
 */

export interface LandmarkError {
  name: string;
  /** Found minus expected, boards (lane u, so the sign is not handed). */
  error: number;
  /** Over several frames (`checkPinsOver`): how many frames it was found on, its error the median of theirs. */
  frames?: number;
}

/** A frame and the lane mapping on it. */
export interface PinView {
  frame: GrayFrame;
  H: Mat3;
}

export interface CalibrationReport {
  pins: LandmarkError[];
  arrows: LandmarkError[];
  /** Largest absolute pin error, boards, or null when no pin was found. */
  pinError: number | null;
  arrowError: number | null;
  /** True when either disagrees by more than a board (R8). */
  warn: boolean;
}

/**
 * The outer pins (7 and 10) and the head pin, each found as the brightest
 * column across a row a little above its base, where a pin is a white upright
 * on the dark pit. The row's column maps back to the lane at the pin's own
 * distance. `f` must be a frame before the ball reaches the pins.
 */
export function checkPins(f: GrayFrame, H: Mat3): LandmarkError[] {
  const out: LandmarkError[] = [];
  for (const n of [7, 10, 1] as const) {
    const pin = PIN_POSITIONS[n];
    const base = apply(H, { x: pin.board, y: pin.feet });
    const down = downAt(H, base);
    const across = { x: -down.y, y: down.x };
    const rBall = expectedRadiusPx(H, pin.board, pin.feet);
    const pinH = (15 / BALL_DIAMETER_IN) * 2 * rBall;
    const boardPx = rBall / 4;
    const half = Math.max(3, 3 * boardPx);
    const offs: number[] = [];
    const vals: number[] = [];
    for (let o = -half; o <= half + 1e-9; o += 0.5) {
      let s = 0;
      // Three rows up the pin's body, from a third to two thirds of its height.
      for (const up of [0.35, 0.5, 0.65]) s += sample(f, base.x + o * across.x - up * pinH * down.x, base.y + o * across.y - up * pinH * down.y);
      offs.push(o);
      vals.push(s / 3);
    }
    if (vals.some((v) => !Number.isFinite(v))) continue;
    let bi = 1;
    for (let i = 1; i < vals.length - 1; i++) if (vals[i] > vals[bi]) bi = i;
    if (bi === 0 || bi === vals.length - 1) continue;
    const lowest = Math.min(...vals);
    if (vals[bi] - lowest < 25) continue;
    // The pin is the bright run around the peak at half height; its middle is
    // the pin's axis (a flat-lit pin has no single brightest column).
    const half2 = (vals[bi] + lowest) / 2;
    let l = bi;
    while (l > 0 && vals[l - 1] >= half2) l--;
    let r = bi;
    while (r < vals.length - 1 && vals[r + 1] >= half2) r++;
    if (l === 0 || r === vals.length - 1) continue;
    const cross = (i: number, j: number) => offs[i] + ((half2 - vals[i]) / (vals[j] - vals[i])) * (offs[j] - offs[i]);
    const o = (cross(l - 1, l) + cross(r + 1, r)) / 2;
    const lane = imageToLane(H, { x: base.x + o * across.x, y: base.y + o * across.y });
    out.push({ name: `pin ${n}`, error: lane.u - pin.board });
  }
  return out;
}

/**
 * The arrows on boards 5 to 35, each found as the darkest stripe across a few
 * boards either side, in a band of the lane just behind its tip.
 */
export function checkArrows(f: GrayFrame, H: Mat3): LandmarkError[] {
  const out: LandmarkError[] = [];
  for (let b = 5; b <= 35; b += 5) {
    const tip = arrowFeet(b);
    const us: number[] = [];
    const vals: number[] = [];
    for (let u = b - 2.5; u <= b + 2.5 + 1e-9; u += 0.1) {
      let s = 0;
      let n = 0;
      for (let v = tip - 0.6; v <= tip - 0.1 + 1e-9; v += 0.1) {
        const q = apply(H, { x: u, y: v });
        const g = sample(f, q.x, q.y);
        if (Number.isFinite(g)) {
          s += g;
          n++;
        }
      }
      us.push(u);
      vals.push(n ? s / n : NaN);
    }
    if (vals.some((v) => !Number.isFinite(v))) continue;
    let bi = 1;
    for (let i = 1; i < vals.length - 1; i++) if (vals[i] < vals[bi]) bi = i;
    if (bi <= 1 || bi >= vals.length - 2) continue;
    const sorted = [...vals].sort((x, y) => x - y);
    const typical = sorted[sorted.length >> 1];
    if (typical - vals[bi] < 6) continue;
    const u = us[bi] + parabolaPeak(-vals[bi - 1], -vals[bi], -vals[bi + 1]) * 0.1;
    out.push({ name: `arrow ${b}`, error: u - b });
  }
  return out;
}

/**
 * The pins on several frames, each with its own lane mapping: per pin, the
 * median of its errors over the frames it was found on. On one frame a
 * bowler's shoulder or arm beside a pin moves the bright run the pin is
 * found by (IMG_2986: the shoulder beside the 7 pin put it 1.6 boards off on
 * the frame the check used, where the frames after it found it within 0.4),
 * while a pin that stands still is found in the same place on every frame
 * it shows on. A lane that is off is off on every frame, so the median keeps
 * that.
 */
export function checkPinsOver(views: PinView[]): LandmarkError[] {
  const errors = new Map<string, number[]>();
  for (const v of views) {
    for (const p of checkPins(v.frame, v.H)) {
      const list = errors.get(p.name) ?? [];
      list.push(p.error);
      errors.set(p.name, list);
    }
  }
  return [...errors].map(([name, e]) => ({ name, error: median(e), frames: e.length }));
}

/** The pins on `pinViews` (`checkPinsOver`: frames before the ball nears them), the arrows on one frame. */
export function calibrationReport(pinViews: PinView[], arrowFrame: GrayFrame | null, arrowH: Mat3 | null): CalibrationReport {
  const pins = checkPinsOver(pinViews);
  const arrows = arrowFrame && arrowH ? checkArrows(arrowFrame, arrowH) : [];
  const worst = (e: LandmarkError[]) => (e.length ? Math.max(...e.map((x) => Math.abs(x.error))) : null);
  const pinError = worst(pins);
  const arrowError = worst(arrows);
  return { pins, arrows, pinError, arrowError, warn: (pinError ?? 0) > 1 || (arrowError ?? 0) > 1 };
}

/** A pin counts toward `pinRowShift` once found on this many frames: one frame alone can be a shoulder beside it (`checkPinsOver`). */
export const SHIFT_PIN_FRAMES = 5;
/** Past this many boards the pins disagree with the lane by more than a lane that is roughly right can; the check is more likely wrong than the lane, and nothing is moved. */
export const MAX_PIN_SHIFT = 2;

/**
 * How far off the lane is across the pin deck at lane `u`, boards (found
 * minus expected, as `LandmarkError`): the pins' own errors, joined by
 * straight lines between them and held level past the outer ones, from
 * those found on `SHIFT_PIN_FRAMES` frames or more. 0 when none was, or
 * when one is off by more than `MAX_PIN_SHIFT`.
 *
 * The board at the pins is read through the same lane as the pins are
 * checked against, at the same distance, so where the lane puts the head pin
 * 0.74 boards low (6447, a phone panning from behind, the lane fitted to a
 * far end it could not see well) it puts the ball there 0.74 low too. The
 * pins in the picture are the nearest thing to a ruler at the far end; the
 * ball is read against them as a bowler would read it.
 */
export function pinRowShift(pins: LandmarkError[], u: number): number {
  const at = new Map(Object.entries(PIN_POSITIONS).map(([n, p]) => [`pin ${n}`, p.board]));
  const used = pins
    .filter((p) => (p.frames ?? 1) >= SHIFT_PIN_FRAMES && at.has(p.name) && Number.isFinite(p.error))
    .map((p) => ({ board: at.get(p.name)!, error: p.error }))
    .sort((a, b) => a.board - b.board);
  if (!used.length || used.some((p) => Math.abs(p.error) > MAX_PIN_SHIFT)) return 0;
  if (u <= used[0].board) return used[0].error;
  const last = used[used.length - 1];
  if (u >= last.board) return last.error;
  for (let i = 1; i < used.length; i++) {
    const a = used[i - 1];
    const b = used[i];
    if (u <= b.board) return a.error + ((u - a.board) / (b.board - a.board)) * (b.error - a.error);
  }
  return last.error;
}
