import { describe, expect, it } from "vitest";
import { apply, invert, multiply } from "./homography";
import { anchoredHomography, FloorTrack, laneMarksOf, PlanePass, TRAVEL_AHEAD_S, type FrameGeometry } from "./registration";
import { boxBlur, makeFrame, warp } from "./image";
import type { Mat3, Point } from "./types";

/**
 * Following the floor once the camera has traveled (`PlanePass.follow`):
 * the fit held to the predicted floor (`anchoredHomography`), the camera's
 * travel carried on (`FloorTrack`), and the whole pass on a floor the bowler
 * covers while the camera keeps moving.
 */

const I: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const grid = (n: number): Point[] => Array.from({ length: n }, (_, k) => ({ x: 20 + (k % 10) * 28, y: 15 + Math.floor(k / 10) * 22 }));
const controls: Point[] = [{ x: 30, y: 220 }, { x: 290, y: 220 }, { x: 120, y: 20 }, { x: 200, y: 20 }, { x: 160, y: 120 }];

describe("a homography held to its prediction", () => {
  const truth: Mat3 = [1.02, 0.04, 3, -0.01, 0.98, -2, 0.00004, 0.00002, 1];
  // The prediction a pixel off the truth.
  const prior: Mat3 = multiply([1, 0, 0.8, 0, 1, -0.6, 0, 0, 1], truth);

  it("goes where plenty of agreeing patches put it", () => {
    const P = grid(80);
    const fit = anchoredHomography(P, P.map((p) => apply(truth, p)), prior, controls, 12, 1.5);
    expect(fit.inliers.length).toBe(80);
    for (const c of controls) expect(dist(apply(fit.H, c), apply(truth, c))).toBeLessThan(0.5 * dist(apply(prior, c), apply(truth, c)));
  });

  it("stays on the prediction with nothing to go on, and is barely moved by a few patches", () => {
    expect(anchoredHomography([], [], prior, controls, 12, 1.5).H.map((v, k) => v - prior[k]).every((d) => Math.abs(d) < 1e-9)).toBe(true);
    const P = grid(80).slice(0, 4);
    const fit = anchoredHomography(P, P.map((p) => apply(truth, p)), prior, controls, 12, 1.5);
    // The far controls, nowhere near the four patches, stay within a few tenths of a pixel of the prediction.
    for (const c of controls.slice(2, 4)) expect(dist(apply(fit.H, c), apply(prior, c))).toBeLessThan(0.5);
  });

  it("does not take a pattern repeating a board over", () => {
    // A third of the patches matched one repeat (12 pixels) over: far outside
    // the prediction's reach, they are left out however consistent they are.
    const P = grid(90);
    const Q = P.map((p, k) => (k % 3 === 0 ? apply(multiply([1, 0, 12, 0, 1, 0, 0, 0, 1], truth), p) : apply(truth, p)));
    const fit = anchoredHomography(P, Q, prior, controls, 12, 1.5);
    expect(fit.inliers.length).toBe(60);
    for (const c of controls) expect(dist(apply(fit.H, c), apply(truth, c))).toBeLessThan(0.5 * dist(apply(prior, c), apply(truth, c)));
  });
});

describe("the camera's travel carried on", () => {
  const shift = (x: number): Mat3 => [1, 0, x, 0, 1, 0, 0, 0, 1];

  it("predicts nothing before two measured frames", () => {
    const track = new FloorTrack(controls);
    expect(track.predict(0.1)).toBeNull();
    track.add(0, shift(1));
    expect(track.predict(0.1)).toBeNull();
    // Two frames at one time give no speed.
    track.add(0, shift(1));
    expect(track.predict(0.1)).toBeNull();
  });

  it("carries the travel on at its speed, for a quarter second at most", () => {
    const track = new FloorTrack(controls);
    for (let k = 0; k <= 4; k++) track.add(k / 30, shift(0.6 * k));
    const at = (t: number) => apply(track.predict(t)!, controls[0]).x - controls[0].x;
    // 18 pixels a second: 0.6 a frame.
    expect(at(5 / 30)).toBeCloseTo(3, 6);
    expect(at(8 / 30)).toBeCloseTo(4.8, 6);
    expect(at(2)).toBeCloseTo(2.4 + 18 * TRAVEL_AHEAD_S, 6);
    // Either way in time (the backward pass).
    const back = new FloorTrack(controls);
    for (let k = 0; k <= 4; k++) back.add(-k / 30, shift(0.6 * k));
    expect(apply(back.predict(-5 / 30)!, controls[0]).x - controls[0].x).toBeCloseTo(3, 6);
    back.clear();
    expect(back.predict(-5 / 30)).toBeNull();
  });

  it("measures the speed over the last measured frames only", () => {
    const track = new FloorTrack(controls);
    // Still for a second, then 0.6 pixels a frame.
    for (let k = 0; k <= 30; k++) track.add(k / 30, shift(0));
    for (let k = 1; k <= 8; k++) track.add(1 + k / 30, shift(0.6 * k));
    expect(apply(track.predict(1 + 9 / 30)!, controls[0]).x - controls[0].x).toBeCloseTo(5.4, 6);
  });
});

describe("the floor followed while the camera keeps traveling", () => {
  // A textured floor filling the picture (as in planeTrack.test.ts), the
  // camera traveling all through: the near floor slides further than the far,
  // a shear no turn can make.
  const W = 320;
  const H = 240;
  let seed = 11;
  const rnd = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return seed / 4294967296;
  };
  const noise = makeFrame(W + 160, H + 80);
  for (let i = 0; i < noise.data.length; i++) {
    const x = i % noise.width;
    const y = Math.floor(i / noise.width);
    const strong = (Math.floor(x / 24) + Math.floor(y / 24)) % 3 === 0;
    noise.data[i] = 128 + (strong ? 127 : 15) * (2 * rnd() - 1);
  }
  const tex = boxBlur(noise, 2);
  const H0: Mat3 = [5, 0, 60, 0, -3.2, 230, 0, 0, 1];
  const lens = { f: 400, cx: (W - 1) / 2, cy: (H - 1) / 2 };
  const pic = (k: number): FrameGeometry => ({ index: k, ok: true, S: I, H: H0, marks: laneMarksOf(H0), share: 1, turn: [0, 0, 0], zoom: 1, lens });
  /** The pass over frames 1 to 15, the floor sheared by `rate` a frame, `hidden(k, x, y)` the pixels the bowler covers. */
  const run = (rate: number, hidden: (k: number, x: number, y: number) => boolean) => {
    const floorOf = (k: number): Mat3 => [1, rate * k, 0, 0, 1, 0, 0, 0, 1];
    const frame = (k: number) => {
      const f = warp(tex, multiply([1, 0, 80, 0, 1, 40, 0, 0, 1], invert(floorOf(k))), 0, 0, W, H);
      const out = makeFrame(W, H, k / 30);
      for (let i = 0; i < out.data.length; i++) out.data[i] = hidden(k, i % W, Math.floor(i / W)) || !Number.isFinite(f.data[i]) ? 128 : f.data[i];
      return out;
    };
    const pass = new PlanePass(frame(0), H0, { focal: 400 });
    const geo = Array.from({ length: 15 }, (_, j) => pass.step(pic(j + 1), frame(j + 1)));
    // Where the pass and the truth put the foul line's left end in frame k, pixels apart.
    const foulGap = (k: number) => {
      const p = apply(H0, { x: 0.5, y: 0 });
      return dist(apply(geo[k - 1].S, p), apply(floorOf(k), p));
    };
    // How far apart frames j and k put the foul line's left end: the error of holding j's floor on to k.
    const held = (j: number, k: number) => {
      const p = apply(H0, { x: 0.5, y: 0 });
      return dist(apply(floorOf(j), p), apply(floorOf(k), p));
    };
    return { geo, foulGap, held };
  };

  it("measures the floor on what the bowler leaves uncovered", () => {
    // 1.4 pixels a frame at the foul line; frames 8 to 11 the bowler over
    // the near left of the floor, the foul line's end among it.
    const { geo, foulGap, held } = run(0.006, (k, x, y) => k >= 8 && k <= 11 && x < 190 && y > 90);
    for (const k of [5, 7, 12, 15]) {
      expect(geo[k - 1].plane).toBeGreaterThan(0);
      expect(foulGap(k)).toBeLessThan(0.3);
    }
    // Where it is covered the prediction holds it back by under a frame's
    // travel (1.5 pixels), where the floor of frame 7 held on would be 5.5
    // pixels out by frame 11.
    for (const k of [8, 9, 10, 11]) {
      expect(geo[k - 1].plane).toBeGreaterThan(0);
      expect(foulGap(k)).toBeLessThan(1.5);
    }
    expect(foulGap(11)).toBeLessThan(held(7, 11) / 3);
  });

  it("finds the floor again past frames it could not see, where the camera traveled beyond the patch search", () => {
    // 6.9 pixels a frame at the foul line, and frames 8 and 9 covered whole:
    // on frame 10 the floor is 21 pixels from the last one measured, out of
    // reach of a search around it; the travel carried on finds it.
    const { geo, foulGap } = run(0.03, (k) => k === 8 || k === 9);
    expect(geo[7].plane).toBeUndefined();
    expect(geo[8].plane).toBeUndefined();
    for (const k of [10, 11, 15]) {
      expect(geo[k - 1].plane).toBeGreaterThan(0);
      expect(foulGap(k)).toBeLessThan(0.5);
    }
  });
});
