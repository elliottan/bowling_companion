import { describe, expect, it } from "vitest";
import { arrowsFeetOf } from "./pathFit";
import { apply, downAt, multiply, solveHomography } from "./homography";
import { BALL_DIAMETER_BOARDS, laneU } from "./laneModel";
import { trace, type TraceDebug, type TraceOutput } from "./pipeline";
import { PIN_V } from "./readingFrame";
import {
  ballTrack,
  containRect,
  discAt,
  frameAt,
  headAt,
  LABEL_GAP,
  labelSide,
  laneAt,
  LEAD_S,
  lerpMapping,
  markShown,
  nearestFrame,
  placeLabels,
  replayMarks,
  replayOf,
  replayView,
  ringsBack,
  SEEK_PAST_S,
  seekTime,
  shownTime,
  steadyDiscs,
  laneDiscs,
  steadyLanes,
  TAIL_S,
  timeAtV,
  timeOfFrame,
  toVideo,
  trailAt,
  uOnTrack,
  type Disc,
  type ReplayPicture,
  type TrackPoint
} from "./replay";
import { timeAt, truthAt } from "./synthetic";
import { roughMarks, standardShot, syntheticSource } from "./syntheticSource";
import type { BallSighting, Mat3, Metric, TrackResult } from "./types";

/** A picture read whole and at its own size. */
const WHOLE: ReplayPicture = { width: 400, height: 300, videoWidth: 400, videoHeight: 300, rows: { y: 0, h: 300 } };

describe("toVideo", () => {
  it("puts a frame pixel's centre on the video's own pixel, half a pixel in", () => {
    expect(toVideo({ x: 0, y: 0 }, WHOLE)).toEqual({ x: 0.5, y: 0.5 });
    expect(toVideo({ x: 399, y: 299 }, WHOLE)).toEqual({ x: 399.5, y: 299.5 });
  });

  it("scales a frame read smaller back up, and puts a band read of a portrait video back at its rows", () => {
    // A 1080 by 1920 portrait video, rows 576 to 1384 read at 961 by 719 (IMG_1996).
    const band: ReplayPicture = { width: 961, height: 719, videoWidth: 1080, videoHeight: 1920, rows: { y: 576, h: 808 } };
    const top = toVideo({ x: -0.5, y: -0.5 }, band);
    expect(top.x).toBeCloseTo(0, 9);
    expect(top.y).toBeCloseTo(576, 9);
    const bottom = toVideo({ x: 960.5, y: 718.5 }, band);
    expect(bottom.x).toBeCloseTo(1080, 9);
    expect(bottom.y).toBeCloseTo(1384, 9);
  });

  it("follows the video's size as the element gives it, where that differs from the one read", () => {
    expect(toVideo({ x: 199.5, y: 149.5 }, WHOLE, 800, 600)).toEqual({ x: 400, y: 300 });
  });

  it("puts a band read of a phone's portrait video where the element shows it, turned and fitted into its box", () => {
    // IMG_6602: HEVC stored 1920 by 1080 and turned a quarter, which the element gives as 1080 by 1920; rows 576 to 1384 read at 961 by 719.
    const band: ReplayPicture = { width: 961, height: 719, videoWidth: 1080, videoHeight: 1920, rows: { y: 576, h: 808 } };
    // The stage the whole picture is fitted into, 1075.5 by 1912 CSS px (the replay's at an iPhone's width).
    const fit = containRect(1075.5, 1912, 1080, 1920);
    const onScreen = (p: { x: number; y: number }) => {
      const q = toVideo(p, band, 1080, 1920);
      return { x: fit.x + q.x * fit.scale, y: fit.y + q.y * fit.scale };
    };
    // The band's corners on the picture's own edges and rows, whatever the box's rounding.
    const a = onScreen({ x: -0.5, y: -0.5 });
    const b = onScreen({ x: 960.5, y: 718.5 });
    expect(a.x).toBeCloseTo(fit.x, 9);
    expect(b.x).toBeCloseTo(fit.x + fit.w, 9);
    expect(a.y).toBeCloseTo(fit.y + (576 / 1920) * fit.h, 9);
    expect(b.y).toBeCloseTo(fit.y + (1384 / 1920) * fit.h, 9);
    // The same picture handed over at half size (a smaller rendition) lands on the same place.
    const half = toVideo({ x: 480, y: 359 }, band, 540, 960);
    const full = toVideo({ x: 480, y: 359 }, band, 1080, 1920);
    expect(half.x * 2).toBeCloseTo(full.x, 9);
    expect(half.y * 2).toBeCloseTo(full.y, 9);
  });
});

describe("containRect", () => {
  it("fits the picture whole and centred, with bars where the shapes differ", () => {
    // A portrait picture in a square box: bars left and right.
    expect(containRect(400, 400, 1080, 1920)).toEqual({ x: 87.5, y: 0, w: 225, h: 400, scale: 400 / 1920 });
    // A landscape picture in a tall box: bars top and bottom.
    const r = containRect(300, 600, 1920, 1080);
    expect(r.x).toBe(0);
    expect(r.w).toBe(300);
    expect(r.y).toBeCloseTo((600 - 168.75) / 2, 9);
    // The same shape: no bars.
    expect(containRect(270, 480, 1080, 1920)).toEqual({ x: 0, y: 0, w: 270, h: 480, scale: 0.25 });
  });

  it("is nothing before anything has a size", () => {
    expect(containRect(0, 0, 1080, 1920).scale).toBe(0);
    expect(containRect(300, 300, 0, 0).w).toBe(0);
  });
});

describe("frames and times", () => {
  const times = [1, 1.1, 1.2, 1.3];
  it("finds the frame nearest a time, the earlier one on a tie", () => {
    expect(nearestFrame(times, 0)).toBe(0);
    expect(nearestFrame(times, 1.14)).toBe(1);
    expect(nearestFrame(times, 1.16)).toBe(2);
    expect(nearestFrame(times, 1.15)).toBe(1);
    expect(nearestFrame(times, 9)).toBe(3);
    expect(nearestFrame([], 1)).toBe(-1);
  });

  it("times a fractional frame between the frames either side, and nothing outside them", () => {
    expect(timeOfFrame(times, 1.5)).toBeCloseTo(1.15, 9);
    expect(timeOfFrame(times, 3)).toBe(1.3);
    expect(timeOfFrame(times, 0)).toBe(1);
    expect(timeOfFrame(times, -0.1)).toBeNull();
    expect(timeOfFrame(times, 3.5)).toBeNull();
    expect(timeOfFrame(times, NaN)).toBeNull();
  });
});

const metric = (value: number | null, state: Metric["state"] = "measured"): Metric => ({ value, state: value === null ? "missing" : state });

/** A sighting at frame `i` (t = i / 10 s): rolling, `v` feet down, at lane u `u`. */
const sight = (i: number, v: number, u = 20, airborne = false): BallSighting => ({
  frame: i,
  t: i / 10,
  cx: 100 + i,
  cy: 300 - 4 * v,
  r: 10,
  contact: { x: 100 + i, y: 310 - 4 * v },
  u,
  v,
  weight: 1,
  airborne
});

/** A straight shot down board 20 (lane u 21), seen from 4 to 44 ft at 20 ft/s on frames 6 to 26, a tenth of a second apart: the ball at v = 20 t - 8 after the foul line at 0.4 s. */
function result(over: Partial<TrackResult> = {}): TrackResult {
  const sightings = [sight(3, -2, 21, true), ...Array.from({ length: 21 }, (_, k) => sight(6 + k, 20 * ((6 + k) / 10) - 8, 21))];
  return {
    ok: true,
    hand: "right",
    sightings,
    path: { kind: "hook", u0: 21, a: 0, s: 60, L: 2, k: 0 },
    from: 4,
    to: 44,
    rms: 0.1,
    metrics: {
      laydown: metric(20),
      touchdown: metric(20),
      touchdownFeet: metric(4),
      arrows: metric(20),
      breakpoint: metric(18, "estimated"),
      breakpointFeet: metric(42),
      pins: metric(17.5),
      entryAngle: metric(null),
      launchAngle: metric(null),
      speed: metric(13.6),
      speedAtPins: metric(13.6),
      launchSpeed: metric(13.7),
      entrySpeed: metric(13.5, "estimated")
    },
    motion: { v0: -8, w: 20, d: 0 },
    touchdownFrame: 6,
    pinFrame: null,
    ...over
  };
}

const TIMES = Array.from({ length: 30 }, (_, i) => i / 10);
const out = (r: TrackResult = result(), debug: Partial<TraceDebug> = {}): TraceOutput => ({ result: r, debug: { first: 0, geometry: [], ...debug } as TraceDebug });

describe("ballTrack", () => {
  it("runs from the laydown on the foul line through each rolling sighting, ascending in time and feet", () => {
    const track = ballTrack(out(), TIMES);
    // The laydown timed by the fitted motion: 0 ft at 0.4 s.
    expect(track[0]).toEqual({ t: 0.4, u: laneU(20, "right"), v: 0 });
    // The airborne sighting is not on it; every rolling one is.
    expect(track.slice(1).map((p) => p.t)).toEqual(Array.from({ length: 21 }, (_, k) => (6 + k) / 10));
    for (let i = 1; i < track.length; i++) {
      expect(track[i].t).toBeGreaterThan(track[i - 1].t);
      expect(track[i].v).toBeGreaterThan(track[i - 1].v);
    }
    // Across, the fitted path's u.
    expect(track[5].u).toBe(21);
  });

  it("times the laydown by the ball followed back to the foul line, where it was", () => {
    const track = ballTrack(out(result(), { release: { at: 4.5, track: [], reached: true, point: { x: 0, y: 0 }, u: 21 } }), TIMES);
    expect(track[0].t).toBeCloseTo(0.45, 9);
  });

  it("goes no further than the path is drawn, and on to the pins only where the ball was followed there", () => {
    const short = ballTrack(out(result({ drawTo: 40 })), TIMES);
    expect(short[short.length - 1].v).toBeLessThanOrEqual(40);
    const followed = ballTrack(out(result(), { pinsRead: { frame: 29, u: laneU(17.5, "right"), frames: [27, 28, 29] } }), TIMES);
    const end = followed[followed.length - 1];
    expect(end).toEqual({ t: TIMES[29], v: PIN_V, u: laneU(17.5, "right") });
    // A follow whose board is not the reading's is not the pins'.
    const other = ballTrack(out(result(), { pinsRead: { frame: 29, u: 5, frames: [29] } }), TIMES);
    expect(other[other.length - 1].v).toBe(44);
  });

  it("drops a sighting that goes back up the lane, and starts at the first sighting without a laydown", () => {
    const r = result({ metrics: { ...result().metrics, laydown: metric(null) } });
    r.sightings.splice(5, 0, { ...sight(8, 3, 21), t: 0.85 });
    const track = ballTrack(out(r), TIMES);
    expect(track[0].v).toBe(4);
    expect(track.some((p) => p.t === 0.85)).toBe(false);
  });

  it("leaves out a sighting read feet too far, which held the ball's place ahead until it caught up (IMG_3387)", () => {
    const r = result();
    const at = r.sightings.findIndex((s) => !s.airborne) + 8;
    r.sightings[at] = { ...r.sightings[at], v: r.sightings[at].v + 5 };
    const track = ballTrack(out(r), TIMES);
    expect(track.some((p) => p.t === r.sightings[at].t)).toBe(false);
    expect(track.some((p) => p.t === r.sightings[at + 1].t)).toBe(true);
  });

  it("has nothing for a failed trace or a single point", () => {
    expect(ballTrack({ result: { ok: false, failure: "too-short", detail: "" }, debug: {} as TraceDebug }, TIMES)).toEqual([]);
    expect(ballTrack(out(result({ sightings: [sight(6, 4)], metrics: { ...result().metrics, laydown: metric(null) } })), TIMES)).toEqual([]);
  });
});

const TRACK: TrackPoint[] = [
  { t: 1, u: 20, v: 0 },
  { t: 2, u: 10, v: 20 },
  { t: 3, u: 12, v: 60 }
];

describe("the ball along its run", () => {
  it("is nowhere before the run, between its points along it, and at its end after", () => {
    expect(headAt(TRACK, 0.9)).toBeNull();
    expect(headAt(TRACK, 1.5)).toEqual({ t: 1.5, u: 15, v: 10 });
    expect(headAt(TRACK, 2.5)).toEqual({ t: 2.5, u: 11, v: 40 });
    expect(headAt(TRACK, 9)).toEqual(TRACK[2]);
    expect(headAt([], 1)).toBeNull();
  });

  it("reaches a distance at the time its run says, its first point's short of it and its last's past it", () => {
    expect(timeAtV(TRACK, 15)).toBeCloseTo(1.75, 9);
    expect(timeAtV(TRACK, 40)).toBeCloseTo(2.5, 9);
    expect(timeAtV(TRACK, -3)).toBe(1);
    expect(timeAtV(TRACK, 70)).toBe(3);
    expect(timeAtV([], 1)).toBeNull();
    expect(uOnTrack(TRACK, 10)).toBe(15);
    expect(uOnTrack(TRACK, -1)).toBe(20);
    expect(uOnTrack(TRACK, 99)).toBe(12);
    expect(uOnTrack([], 1)).toBeNaN();
  });

  it("leaves a trail that grows with the ball, a point a foot and the ball's place at its head", () => {
    expect(trailAt(TRACK, 0.5)).toEqual([]);
    expect(trailAt(TRACK, 1)).toEqual([{ u: 20, v: 0 }]);
    const half = trailAt(TRACK, 1.25);
    expect(half.map((p) => p.v)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(half[half.length - 1].u).toBeCloseTo(17.5, 9);
    expect(trailAt(TRACK, 5)).toHaveLength(61);
    // Its own across where given.
    expect(trailAt(TRACK, 1.1, () => 0)[1]).toEqual({ u: 0, v: 1 });
  });
});

describe("replayMarks", () => {
  it("marks each reading's spot when the ball reaches it, the speeds as it leaves their stretch, in order", () => {
    const r = result();
    const track = ballTrack(out(r, { pinsRead: { frame: 29, u: laneU(17.5, "right"), frames: [29] } }), TIMES);
    const marks = replayMarks(r, track);
    const at = Object.fromEntries(marks.map((m) => [m.key, m]));
    expect(at.laydown.t).toBeCloseTo(0.4, 9);
    expect(at.laydown.v).toBe(0);
    expect(at.touchdown.v).toBe(4);
    // Board 20 crosses the arrows at the V's point, 16 ft: 1.2 s on the ball's run.
    expect(at.arrows.v).toBe(16);
    expect(at.arrows.t).toBeCloseTo(1.2, 9);
    expect(at.arrows.u).toBe(laneU(20, "right"));
    expect(at.breakpoint).toMatchObject({ v: 42, feet: 42, estimated: true, value: 18 });
    expect(at.pins).toMatchObject({ v: PIN_V, t: TIMES[29], estimated: false });
    // The launch speed's stretch ends with the last sighting inside 15 ft (frame 11, 14 ft).
    expect(at.launchSpeed.t).toBeCloseTo(1.1, 9);
    expect(at.entrySpeed.estimated).toBe(true);
    expect(marks.map((m) => m.t)).toEqual([...marks.map((m) => m.t)].sort((a, b) => a - b));
  });

  it("puts a spot past the ball's run at its end, and leaves out a reading with no value", () => {
    const r = result({ metrics: { ...result().metrics, arrows: metric(null), entrySpeed: metric(null) } });
    const track = ballTrack(out(r), TIMES);
    const marks = replayMarks(r, track);
    expect(marks.find((m) => m.key === "arrows")).toBeUndefined();
    expect(marks.find((m) => m.key === "entrySpeed")).toBeUndefined();
    expect(marks.find((m) => m.key === "pins")!.t).toBe(track[track.length - 1].t);
    expect(replayMarks(r, [])).toEqual([]);
  });

  it("shows a mark from the moment the ball reaches it", () => {
    const m = replayMarks(result(), ballTrack(out(), TIMES))[0];
    expect(markShown(m, m.t - 0.01)).toBe(false);
    expect(markShown(m, m.t)).toBe(true);
    expect(markShown(m, m.t + 1)).toBe(true);
  });
});

describe("the frame on screen", () => {
  const times = [1, 1.1, 1.2, 1.3];
  it("is a frame's own place at its stamp, or a little off it, and between two frames for one the tracer did not read", () => {
    expect(frameAt(times, 1.1)).toBe(1);
    expect(frameAt(times, 1.1 + 1e-4)).toBe(1);
    expect(frameAt(times, 1.2 - 0.02)).toBe(2);
    expect(frameAt(times, 1.15)).toBeCloseTo(1.5, 9);
    expect(frameAt(times, 1.27)).toBeCloseTo(2.7, 9);
    expect(frameAt(times, 0.9)).toBeNull();
    expect(frameAt(times, 1.5)).toBeNull();
    expect(frameAt(times, Number.NaN)).toBeNull();
    expect(frameAt([], 1)).toBeNull();
    expect(frameAt([2], 2)).toBe(0);
    expect(frameAt([2], 2.01)).toBeNull();
  });

  it("is the frame a seek lands in, never the next one, and a seek aims just inside a frame", () => {
    expect(shownTime(times, 1.19)).toBe(1.1);
    expect(shownTime(times, 1.2)).toBe(1.2);
    expect(shownTime(times, 1.2 - 5e-5)).toBe(1.2);
    expect(shownTime(times, 0.5)).toBe(0.5);
    expect(shownTime([], 0.5)).toBe(0.5);
    expect(seekTime(times, 1.16)).toBeCloseTo(1.2 + SEEK_PAST_S, 12);
    expect(shownTime(times, seekTime(times, 1.16))).toBe(1.2);
    expect(seekTime([], 3)).toBe(3);
  });
});

describe("discAt", () => {
  const times = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
  const discs = [null, { cx: 10, cy: 50, r: 6 }, { cx: 20, cy: 40, r: 5 }, null, { cx: 40, cy: 20, r: 4 }, null, null];
  it("is the tracer's own ring on a frame it saw the ball on, exactly, and between two frames' for a frame between them", () => {
    expect(discAt({ times, discs }, 0.1)).toEqual(discs[1]);
    // A played frame's time a hair off its stamp is still that frame, not a blend.
    expect(discAt({ times, discs }, 0.2 + 1e-4)).toEqual(discs[2]);
    const mid = discAt({ times, discs }, 0.15)!;
    expect(mid.cx).toBeCloseTo(15, 9);
    expect(mid.r).toBeCloseTo(5.5, 9);
    // A frame the tracer missed the ball on, between two it saw it on.
    const gap = discAt({ times, discs }, 0.3)!;
    expect(gap.cx).toBeCloseTo(30, 9);
    expect(gap.cy).toBeCloseTo(30, 9);
  });

  it("is the nearer frame's next to the last one seen, and nothing further off", () => {
    expect(discAt({ times, discs }, 0.44)).toEqual(discs[4]);
    expect(discAt({ times, discs }, 0)).toBeNull();
    expect(discAt({ times, discs }, 0.5)).toBeNull();
    expect(discAt({ times, discs }, 0.6)).toBeNull();
    expect(discAt({ times, discs }, 5)).toBeNull();
    expect(discAt({ times: [], discs: [] }, 0)).toBeNull();
    // Two frames seen too far apart are not joined.
    expect(discAt({ times, discs: [discs[1], null, null, null, discs[4], null, null] }, 0.2)).toBeNull();
  });
});

describe("steadyDiscs", () => {
  // A lane seen square on: u boards to x pixels, v feet to y pixels.
  const H: Mat3 = [10, 0, 0, 0, -10, 600, 0, 0, 1];
  const run = Array.from({ length: 30 }, (_, i) => {
    const t = i / 60;
    const u = 20 + 3 * t;
    const v = 2 + 20 * t;
    const p = apply(H, { x: u, y: v });
    return { frame: i, t, u, v, cx: p.x, cy: p.y - 12, r: 12, airborne: false };
  });

  it("leaves a ring on the ball's run where it is", () => {
    const out = steadyDiscs(run, () => H);
    out.forEach((s, i) => expect(s).toBe(run[i]));
  });

  it("puts a ring that strayed off the run back where the run has the ball on that frame, up or down only, its size kept", () => {
    // Frame 15 took part of the reflection with the ball: a board and a half right, half a foot short.
    const bad = run.map((s) => (s.frame === 15 ? { ...s, u: s.u + 1.5, v: s.v - 0.5, cx: s.cx + 15, cy: s.cy + 5 } : s));
    const out = steadyDiscs(bad, () => H);
    expect(out[15].cx).toBe(bad[15].cx);
    expect(out[15].cy).toBeCloseTo(run[15].cy, 6);
    expect(out[15].r).toBe(12);
    // Its neighbours, on the run, are not pulled toward it.
    expect(out[14]).toBe(bad[14]);
    expect(out[16]).toBe(bad[16]);
    // In the air, at either end with too few neighbours, or with no mapping, a sighting keeps its own.
    expect(steadyDiscs([{ ...bad[15], airborne: true }], () => H)[0].cx).toBe(bad[15].cx);
    const ends = bad.map((s) => (s.frame === 0 ? { ...s, cy: s.cy + 30, v: s.v - 3 } : s));
    expect(steadyDiscs(ends, () => H)[0].cy).toBe(ends[0].cy);
    expect(steadyDiscs(bad, () => null)[15].cy).toBe(bad[15].cy);
  });

  it("is not pulled off the ball by a run of bad rings around a good one (IMG_2438)", () => {
    // Frames 13, 14, 16 and 17 took the reflection, a foot and a half short; 15 is right.
    const off = new Set([13, 14, 16, 17]);
    const bad = run.map((s) => (off.has(s.frame) ? { ...s, v: s.v - 1.5, cy: s.cy + 15 } : s));
    const out = steadyDiscs(bad, () => H);
    expect(out[15]).toBe(bad[15]);
    for (const f of off) expect(out[f].cy).toBeCloseTo(run[f].cy, 6);
  });

  it("follows the picture's own mapping, so a camera that moves carries the ring with it", () => {
    const shiftedY = (f: number): Mat3 => [10, 0, 0, 0, -10, 600 + f, 0, 0, 1];
    const moving = run.map((s) => {
      const p = apply(shiftedY(s.frame), { x: s.u, y: s.v });
      return { ...s, cx: p.x, cy: p.y - 12 };
    });
    const bad = moving.map((s) => (s.frame === 10 ? { ...s, v: s.v - 2, cy: s.cy + 20 } : s));
    const out = steadyDiscs(bad, shiftedY);
    expect(out[10].cy).toBeCloseTo(moving[10].cy, 6);
  });
});

describe("ringsBack", () => {
  const ball = (i: number): Disc => ({ cx: 100 + i, cy: 300 - 2 * i, r: 15 });
  const times = Array.from({ length: 20 }, (_, i) => i / 60);

  it("keeps the ring nearest the ball's movement, and none where no ring is on the ball", () => {
    const options: Disc[][] = times.map((_, i) => [ball(i)]);
    options[8] = [{ ...ball(8), cy: ball(8).cy - 20 }, ball(8)];
    options[7] = [{ ...ball(7), cy: ball(7).cy + 25 }];
    const rings = ringsBack(options, times, 12);
    expect(rings).toHaveLength(12);
    expect(rings[8]).toEqual(ball(8));
    expect(rings[7]).toBeNull();
    for (const i of [0, 5, 6, 9, 11]) expect(rings[i]).toEqual(ball(i));
  });

  it("stops after a few frames with none on the ball", () => {
    const options: Disc[][] = times.map((_, i) => (i >= 5 && i <= 8 ? [] : [ball(i)]));
    const rings = ringsBack(options, times, 12);
    expect(rings[9]).toEqual(ball(9));
    expect(rings.slice(0, 9).every((d) => d === null)).toBe(true);
  });

  it("leaves the first choices where there is too little to go by", () => {
    expect(ringsBack([[ball(0)], [], [ball(2)]], times, 2)).toEqual([ball(0), null]);
  });
});

describe("laneDiscs", () => {
  // A lane seen square on: u boards to x pixels, v feet to y pixels; a ball is BALL_DIAMETER_BOARDS boards across.
  const H: Mat3 = [10, 0, 0, 0, -10, 600, 0, 0, 1];
  const R = (BALL_DIAMETER_BOARDS / 2) * 10;
  const times = Array.from({ length: 60 }, (_, i) => i / 30);
  const at = (t: number) => ({ u: 20 + 3 * t, v: 2 + 20 * t - t * t });
  const track = times.map((t) => ({ t, ...at(t) }));
  const truth = (i: number) => {
    const { u, v } = at(times[i]);
    return { cx: 10 * u, cy: 600 - 10 * v - R, r: R };
  };
  const run = times.map((t, i) => ({ frame: i, t, ...at(t), ...truth(i), airborne: false }));

  it("is a ball its real size on its run, which is where a clean sighting has it", () => {
    for (const d of laneDiscs(run, times, () => H, track)) {
      const want = truth(d.frame);
      expect(d.cx).toBeCloseTo(want.cx, 4);
      expect(d.cy).toBeCloseTo(want.cy, 4);
      expect(d.r).toBeCloseTo(want.r, 4);
    }
  });

  it("is not pulled off the ball by sightings that took the reflection, two in five (IMG_2438)", () => {
    const bad = run.map((s) => (s.frame % 5 === 1 || s.frame % 5 === 3 ? { ...s, v: s.v - 1.5, cy: s.cy + 15, r: s.r * 1.1 } : s));
    const out = laneDiscs(bad, times, () => H, track);
    expect(out.length).toBe(times.length);
    for (const d of out) {
      const want = truth(d.frame);
      expect(Math.hypot(d.cx - want.cx, d.cy - want.cy)).toBeLessThan(0.05 * R);
      expect(Math.abs(d.r - R)).toBeLessThan(0.02 * R);
    }
  });

  it("has a ring on a frame with no sighting, and follows the sightings where the lane's mapping is a little off", () => {
    const some = run.filter((s) => s.frame % 3 !== 0).map((s) => ({ ...s, cx: s.cx + 4, cy: s.cy - 3 }));
    const out = laneDiscs(some, times, () => H, track);
    const f30 = out.find((d) => d.frame === 30)!;
    expect(f30.cx).toBeCloseTo(truth(30).cx + 4, 6);
    expect(f30.cy).toBeCloseTo(truth(30).cy - 3, 6);
    // Too few sightings on the lane, no run, or no mapping: none.
    expect(laneDiscs(run.slice(0, 4), times, () => H, track)).toEqual([]);
    expect(laneDiscs(run, times, () => H, [])).toEqual([]);
    expect(laneDiscs(run, times, () => null, track)).toEqual([]);
  });
});

describe("laneAt", () => {
  const A: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const B: Mat3 = [2, 0, 4, 0, 2, 0, 0, 0, 1];
  const times = [0, 0.1, 0.2, 0.3];
  it("is the frame's own mapping, exactly, where it has one", () => {
    expect(laneAt({ times, lanes: [A, null, null, B] }, 0, null)).toBe(A);
    expect(laneAt({ times, lanes: [A, null, null, B] }, 0.3 - 1e-4, null)).toBe(B);
  });

  it("moves on between the frames either side that have one, in step with the time, rather than holding and jumping", () => {
    const H = laneAt({ times, lanes: [A, null, null, B] }, 0.1, null)!;
    const p = apply(H, { x: 3, y: 5 });
    const pa = apply(A, { x: 3, y: 5 });
    const pb = apply(B, { x: 3, y: 5 });
    expect(p.x).toBeCloseTo(pa.x + (pb.x - pa.x) / 3, 9);
    expect(p.y).toBeCloseTo(pa.y + (pb.y - pa.y) / 3, 9);
    // A frame of the video between two the tracer read.
    const half = laneAt({ times, lanes: [A, B, null, null] }, 0.05, null)!;
    expect(apply(half, { x: 0, y: 0 }).x).toBeCloseTo(2, 9);
  });

  it("is the nearest frame's at either end, else the calibration frame's", () => {
    expect(laneAt({ times, lanes: [null, null, null, B] }, 0.1, null)).toBe(B);
    expect(laneAt({ times, lanes: [A, null, null, null] }, 0.25, null)).toBe(A);
    expect(laneAt({ times, lanes: [A, null, null, B] }, 9, null)).toBe(B);
    expect(laneAt({ times, lanes: [A, null, null, B] }, -9, null)).toBe(A);
    expect(laneAt({ times, lanes: [null, null, null, null] }, 0.1, A)).toBe(A);
    expect(laneAt({ times: [], lanes: [] }, 0.1, B)).toBe(B);
  });

  it("blends two mappings whatever their scale", () => {
    const M = lerpMapping(A, B.map((x) => 3 * x) as Mat3, 0.5);
    expect(M).toEqual([1.5, 0, 2, 0, 1.5, 0, 0, 0, 1]);
  });
});

describe("steadyLanes", () => {
  // A lane seen in perspective, the camera moving across and in: each frame's mapping is the picture moved on.
  const base = solveHomography(
    [
      { x: 0.5, y: 0 },
      { x: 39.5, y: 0 },
      { x: 0.5, y: 60 },
      { x: 39.5, y: 60 }
    ],
    [
      { x: 100, y: 700 },
      { x: 500, y: 700 },
      { x: 270, y: 120 },
      { x: 330, y: 120 }
    ]
  );
  const times = Array.from({ length: 30 }, (_, i) => 1 + i / 60);
  const moved = (t: number, dx = 0): Mat3 => {
    const s = 1 + 0.4 * (t - 1);
    const tx = 30 * (t - 1) + 90 * (t - 1) ** 2 + dx;
    return multiply([s, 0, tx, 0, s, -20 * (t - 1), 0, 0, 1], base);
  };
  const at = (H: Mat3 | null, u: number, v: number) => apply(H!, { x: u, y: v });
  const off = (G: Mat3 | null, H: Mat3 | null) => Math.max(...[[0.5, 0], [39.5, 0], [0.5, 62.6], [39.5, 62.6]].map(([u, v]) => Math.hypot(at(G, u, v).x - at(H, u, v).x, at(G, u, v).y - at(H, u, v).y)));

  it("leaves a camera that moves smoothly, speeding up, where it is: no lag", () => {
    const lanes = times.map((t) => moved(t));
    const steady = steadyLanes(times, lanes);
    for (let i = 0; i < times.length; i++) expect(off(steady[i], lanes[i])).toBeLessThan(0.05);
  });

  it("puts a frame registered a few pixels off back on its neighbours' course, and the neighbours stay put", () => {
    const truth = times.map((t) => moved(t));
    const lanes = times.map((t, i) => (i === 12 ? moved(t, 4) : moved(t)));
    const steady = steadyLanes(times, lanes);
    expect(off(lanes[12], truth[12])).toBeGreaterThan(3.9);
    expect(off(steady[12], truth[12])).toBeLessThan(0.6);
    for (const i of [9, 10, 11, 13, 14, 15]) expect(off(steady[i], truth[i])).toBeLessThan(0.6);
  });

  it("keeps a frame's own mapping with too few neighbours either side, and no mapping where there is none", () => {
    const lanes: (Mat3 | null)[] = times.map((t) => moved(t, Math.sin(t * 50)));
    lanes[20] = null;
    lanes[19] = null;
    const steady = steadyLanes(times, lanes);
    expect(steady[0]).toBe(lanes[0]);
    expect(steady[1]).toBe(lanes[1]);
    expect(steady[29]).toBe(lanes[29]);
    expect(steady[20]).toBeNull();
    expect(steady[21]).toBe(lanes[21]);
    expect(steady[10]).not.toBe(lanes[10]);
    expect(steadyLanes([], [])).toEqual([]);
    expect(steadyLanes([1], [base])).toEqual([base]);
  });
});

describe("replayView", () => {
  // Boards 10 px apart from x = 100, a foot 8 px up from y = 600: the lane 400 px wide and 504 tall.
  const H: Mat3 = [10, 0, 100, 0, -8, 600, 0, 0, 1];
  const pic: ReplayPicture = { width: 1000, height: 800, videoWidth: 1000, videoHeight: 800, rows: { y: 0, h: 800 } };
  it("holds the lane from behind the foul line to past the deck with a margin, at least three quarters as wide as tall", () => {
    const v = replayView({ lanes: [H], picture: pic }, null);
    expect(v.y).toBeLessThan(600 - 63 * 8);
    expect(v.y + v.h).toBeGreaterThan(600 + 8);
    expect(v.x).toBeLessThanOrEqual(100 - 30 + 0.5);
    expect(v.x + v.w).toBeGreaterThanOrEqual(100 + 430);
    expect(v.w).toBeGreaterThanOrEqual(0.75 * v.h - 1);
  });

  it("takes in every frame's lane, so a camera that moves keeps it in view, and is the whole video with none", () => {
    const moved: Mat3 = [10, 0, 300, 0, -8, 600, 0, 0, 1];
    const both = replayView({ lanes: [H, moved], picture: pic }, null);
    expect(both.x + both.w).toBeGreaterThanOrEqual(300 + 430);
    expect(replayView({ lanes: [null], picture: pic }, null)).toEqual({ x: 0, y: 0, w: 1000, h: 800 });
    expect(replayView({ lanes: [], picture: pic }, H).h).toBeGreaterThan(500);
  });
});

describe("replayOf", () => {
  it("keeps each frame's lane and ball, the run and its marks, and plays from before the laydown to after the pins", () => {
    const I: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const r = result();
    const debug: Partial<TraceDebug> = {
      first: 2,
      geometry: [{ H: I, ok: true }, { H: I, ok: false }] as TraceDebug["geometry"],
      release: { at: 4, track: [{ frame: 4, cx: 1, cy: 2, r: 9, contrast: 30 }, { frame: 6, cx: 0, cy: 0, r: 9, contrast: 30 }], reached: true, point: { x: 0, y: 0 }, u: 21 },
      toPins: [{ frame: 28, cx: 5, cy: 6, r: 3, contrast: 20 }]
    };
    const replay = replayOf(out(r, debug), TIMES, WHOLE)!;
    expect(replay.lanes[2]).toBe(I);
    expect(replay.lanes[3]).toBeNull();
    expect(replay.lanes[0]).toBeNull();
    expect(replay.discs[4]).toEqual({ cx: 1, cy: 2, r: 9 });
    // A sighting's ring over the ball followed back on the same frame.
    expect(replay.discs[6]).toEqual({ cx: 106, cy: 300 - 4 * 4, r: 10 });
    expect(replay.discs[28]).toEqual({ cx: 5, cy: 6, r: 3 });
    expect(replay.start).toBeCloseTo(Math.max(0, 0.4 - LEAD_S), 9);
    expect(replay.end).toBeCloseTo(Math.min(TIMES[29], replay.track[replay.track.length - 1].t + TAIL_S), 9);
    expect(replay.marks.length).toBeGreaterThan(0);
    expect(replay.prints).toBeNull();
  });

  it("keeps the frames' prints where there is one for each frame", () => {
    const prints = { w: 2, h: 1, data: new Int8Array(2 * TIMES.length), norms: new Float32Array(TIMES.length) };
    expect(replayOf(out(), TIMES, WHOLE, prints)!.prints).toBe(prints);
    expect(replayOf(out(), TIMES, WHOLE, { ...prints, norms: new Float32Array(3) })!.prints).toBeNull();
  });

  it("is nothing for a failed trace, no frames, or no run", () => {
    expect(replayOf({ result: { ok: false, failure: "too-short", detail: "" }, debug: {} as TraceDebug }, TIMES, WHOLE)).toBeNull();
    expect(replayOf(out(), [], WHOLE)).toBeNull();
    expect(replayOf(out(result({ sightings: [], metrics: { ...result().metrics, laydown: metric(null) } })), TIMES, WHOLE)).toBeNull();
  });
});

describe("labels", () => {
  it("lean away from the ball's way across the picture, and the breakpoint's out to its gutter", () => {
    expect(labelSide("arrows", 25, 12)).toBe("left");
    expect(labelSide("arrows", 25, -12)).toBe("right");
    expect(labelSide("breakpoint", 35, 12)).toBe("right");
    expect(labelSide("breakpoint", 5, -12)).toBe("left");
  });

  it("stand out from their spot, inside the box, the other side where one would run out of it", () => {
    const box = { w: 300, h: 400 };
    const [right, left, flipped] = placeLabels(
      [
        { at: { x: 100, y: 350 }, side: "right", width: 80 },
        { at: { x: 200, y: 250 }, side: "left", width: 80 },
        { at: { x: 260, y: 150 }, side: "right", width: 80 }
      ],
      box,
      20
    );
    expect(right).toEqual({ x: 100 + LABEL_GAP, y: 350, side: "right" });
    expect(left).toEqual({ x: 200 - LABEL_GAP, y: 250, side: "left" });
    expect(flipped).toEqual({ x: 260 - LABEL_GAP, y: 150, side: "left" });
    // Too wide for either side: kept inside on its own.
    const [wide] = placeLabels([{ at: { x: 150, y: 200 }, side: "right", width: 280 }], box, 20);
    expect(wide.x).toBe(300 - 6 - 280);
  });

  it("stack upward on a side so that two never cover each other, and stay inside at the top", () => {
    const placed = placeLabels(
      [
        { at: { x: 200, y: 300 }, side: "left", width: 50 },
        { at: { x: 200, y: 295 }, side: "left", width: 50 },
        { at: { x: 200, y: 5 }, side: "left", width: 50 }
      ],
      { w: 400, h: 400 },
      20
    );
    expect(placed[0].y).toBe(300);
    expect(placed[1].y).toBe(280);
    expect(placed[2].y).toBe(16);
  });
});

describe("the replay of a traced synthetic shot", () => {
  const spec = standardShot({ hand: "right", body: true, fps: 30 });
  const src = syntheticSource(spec);
  const calib = src.count - 2;
  const traced = trace({ source: src, calibFrame: calib, marks: roughMarks(spec, calib), hand: "right" });
  const times = Array.from({ length: src.count }, (_, i) => src.frame(i).t);
  const first = src.frame(0);
  const replay = replayOf(traced, times, { width: first.width, height: first.height, videoWidth: first.width, videoHeight: first.height, rows: { y: 0, h: first.height } })!;

  it("has the ring on the ball and the ball on its run where it really was", () => {
    const r = traced.result as TrackResult;
    // How far a ring's point under the ball is from the real one, pixels.
    const miss = (frame: number, c: { cx: number; cy: number; r: number }) => {
      const truth = truthAt(spec, frame);
      const real = apply(truth.H, { x: truth.ball!.u, y: truth.ball!.v });
      const down = downAt(truth.H, real);
      return Math.hypot(c.cx + c.r * down.x - real.x, c.cy + c.r * down.y - real.y);
    };
    const on = r.sightings.filter((x) => !x.airborne && truthAt(spec, x.frame).ball);
    const rings = on.map((s) => miss(s.frame, discAt(replay, s.t)!));
    const seen = on.map((s) => miss(s.frame, s));
    // On the lane the ring is the lane's (`laneDiscs`), smoother than the detector's own circles and as near the ball.
    // On the lane the ring is the lane's (`laneDiscs`): a ball its real size on the fitted run, so within a fifth of a ball of the real one
    // here, where the detector, on a clean picture, is within a fraction of a pixel (it is on a real one that it scatters).
    on.forEach((s, i) => expect(rings[i]).toBeLessThan(truthAt(spec, s.frame).ball!.height > 0 ? seen[i] + 0.5 : 0.25 * s.r));
    for (const s of on) {
      const head = headAt(replay.track, s.t)!;
      expect(Math.abs(head.v - s.v)).toBeLessThan(0.01);
    }
    // The arrows marker comes up within a frame or two of the ball really crossing the arrows.
    const arrows = replay.marks.find((m) => m.key === "arrows")!;
    expect(Math.abs(arrows.t - timeAt(spec, arrowsFeetOf(r.metrics.arrows.value)))).toBeLessThan(2 / 30);
    expect(replay.marks.map((m) => m.key).sort()).toEqual(["arrows", "breakpoint", "entrySpeed", "launchSpeed", "laydown", "pins", "touchdown"]);
    // Every frame traced has its lane.
    expect(replay.lanes.filter(Boolean).length).toBeGreaterThan(0.8 * src.count);
  });
}, 60_000);
