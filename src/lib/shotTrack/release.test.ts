import { describe, expect, it } from "vitest";
import { makeFrame } from "./image";
import { atFoulLineTime, CHAIN_GAP_FRAMES, chainCandidates, findDisc, fitOutline, FOLLOW_GROWTH, FOLLOW_STRAY, followBack, followedDisc, followPrediction, followForward, MATCH_MIN, onTheRun, overFoulLine, REFACE_RUN, REFACE_STEP, runsOf } from "./release";
import type { GrayFrame, Mat3 } from "./types";

// A lane seen square on: x = 100 + 10 u, y = 400 - 5 v (the foul line is row 400).
const H: Mat3 = [10, 0, 100, 0, -5, 400, 0, 0, 1];
const R = 8;

/** A dark ball on a light lane, with a light "hand" over its top. */
function frameWith(cx: number, bottom: number): GrayFrame {
  const f = makeFrame(400, 480, 0, 200);
  const cy = bottom - R;
  for (let y = 0; y < f.height; y++) {
    for (let x = 0; x < f.width; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= R) f.data[y * f.width + x] = y < cy - 0.5 * R ? 180 : 30;
    }
  }
  return f;
}

function follow(path: (k: number) => { cx: number; bottom: number }) {
  const frames = Array.from({ length: 11 }, (_, k) => frameWith(path(k).cx, path(k).bottom));
  const last = path(10);
  return overFoulLine((i) => frames[i] ?? null, () => H, 10, { cx: last.cx, cy: last.bottom - R, r: R });
}

describe("the ball over the foul line", () => {
  it("reads the last frame the ball sits on the line, not where it comes lowest", () => {
    // On the line's row from frame 1.5 to 6.5 (lowest at frame 4); the last frame on it is 6.5.
    const r = follow((k) => ({ cx: 300 - 5 * k, bottom: Math.round(406 - 0.8 * (k - 4) ** 2) }));
    expect(r).not.toBeNull();
    expect(r!.reached).toBe(true);
    // The hand over the ball's top pulls the found disc down a pixel or so: a frame of slack.
    expect(Math.abs(r!.at - 6.5)).toBeLessThanOrEqual(1);
    expect(Math.abs(r!.u - (300 - 5 * 6.5 - 100) / 10)).toBeLessThan(0.6);
  });

  it("reads where the ball comes lowest when it never reaches the line", () => {
    // Lowest at frame 5, still 5 px short of the line, then rising again further back.
    const r = follow((k) => ({ cx: 300 - 5 * k, bottom: Math.round(395 - (k - 5) ** 2) }));
    expect(r).not.toBeNull();
    expect(r!.reached).toBe(false);
    expect(Math.abs(r!.at - 5)).toBeLessThanOrEqual(1);
    expect(Math.abs(r!.u - 17.5)).toBeLessThan(0.6);
  });

  it("gives up when the ball cannot be followed", () => {
    const blank = makeFrame(400, 480, 0, 200);
    const first = frameWith(250, 390);
    const r = overFoulLine((i) => (i === 10 ? first : blank), () => H, 10, { cx: 250, cy: 382, r: R });
    expect(r).toBeNull();
  });
});

describe("the laydown by time", () => {
  const frames = Array.from({ length: 11 }, (_, k) => frameWith(300 - 5 * k, 380 - k));

  it("reads the ball between the two frames either side of the time it is on the foul line, straight down to the line", () => {
    const r = atFoulLineTime((i) => frames[i] ?? null, () => H, 10, { cx: 250, cy: 370 - R, r: R }, 4.5)!;
    expect(r.by).toBe("time");
    expect(r.at).toBe(4.5);
    expect(r.track[r.track.length - 1].frame).toBe(4);
    // The center at 4.5 is column 277.5; down is straight down on this lane, onto row 400.
    expect(Math.abs(r.point.x - 277.5)).toBeLessThan(0.6);
    expect(r.point.y).toBeCloseTo(400, 6);
    expect(Math.abs(r.u - 17.75)).toBeLessThan(0.06);
  });

  it("is null when the time is not before the first sighting or too far back, or the ball is lost before it", () => {
    const at = (i: number) => frames[i] ?? null;
    expect(atFoulLineTime(at, () => H, 10, { cx: 250, cy: 362, r: R }, 10)).toBeNull();
    expect(atFoulLineTime(at, () => H, 100, { cx: 250, cy: 362, r: R }, 20)).toBeNull();
    const blank = makeFrame(400, 480, 0, 200);
    expect(atFoulLineTime((i) => (i === 10 ? frames[10] : blank), () => H, 10, { cx: 250, cy: 362, r: R }, 6.5)).toBeNull();
    expect(atFoulLineTime((i) => (i >= 8 ? frames[i] : null), () => H, 10, { cx: 250, cy: 362, r: R }, 6.5)).toBeNull();
    expect(atFoulLineTime(() => null, () => H, 10, { cx: 250, cy: 362, r: R }, 6.5)).toBeNull();
  });
});

describe("following the ball forward", () => {
  /** A dark ball with a highlight on its face, so it has a face to match, beside a white "pin" on its left. */
  const ballAt = (cx: number, cy: number, pin = true) => {
    const f = makeFrame(400, 480, 0, 120);
    for (let y = 0; y < f.height; y++) {
      for (let x = 0; x < f.width; x++) {
        // Drawn with soft edges (the share of the pixel covered), so a ball between pixels shows it.
        const cover = Math.max(0, Math.min(1, R + 0.5 - Math.hypot(x - cx, y - cy)));
        const face = 40 + 60 * Math.max(0, Math.min(1, 2.5 - Math.hypot(x - cx - 3, y - cy + 2)));
        const back = pin && x < cx - R - 1 && x > cx - R - 9 && y < cy + R ? 240 : 120;
        f.data[y * f.width + x] = cover * face + (1 - cover) * back;
      }
    }
    return f;
  };
  const path = (k: number) => ({ cx: 200 - 1.3 * k, cy: 300 });

  it("held to the ball's size and row, finds its column by its face to a fraction of a pixel", () => {
    const frames = Array.from({ length: 8 }, (_, k) => ballAt(path(k).cx, path(k).cy));
    const track = followForward((i) => frames[i] ?? null, 0, { cx: 200, cy: 300, r: R }, 6, 0.6, () => ({ cy: 300, r: R }));
    expect(track.map((d) => d.frame)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const d of track) {
      expect(Math.abs(d.cx - path(d.frame).cx)).toBeLessThan(0.3);
      expect(Math.abs(d.cy - 300)).toBeLessThan(0.3);
      expect(d.r).toBe(R);
    }
  });

  it("stops where the face no longer matches or there is no prediction or frame", () => {
    const frames = [ballAt(200, 300), ballAt(198.7, 300), makeFrame(400, 480, 0, 120)];
    const at = (i: number) => frames[i] ?? null;
    expect(followForward(at, 0, { cx: 200, cy: 300, r: R }, 2, 0.6, () => ({ cy: 300, r: R })).map((d) => d.frame)).toEqual([1]);
    expect(followForward(at, 0, { cx: 200, cy: 300, r: R }, 2, 0.6, (i) => (i < 2 ? { cy: 300, r: R } : null))).toHaveLength(1);
    expect(followForward((i) => (i === 0 ? frames[0] : null), 0, { cx: 200, cy: 300, r: R }, 2, 0.6, () => ({ cy: 300, r: R }))).toEqual([]);
    expect(MATCH_MIN).toBeGreaterThan(0);
  });

  /** The ball with its highlight turned round its center by `turn` radians (its face changes as it rolls on). */
  const turnedAt = (cx: number, cy: number, turn: number, cover?: { x0: number; x1: number }) => {
    const f = makeFrame(400, 480, 0, 120);
    const hx = cx + 3 * Math.cos(turn);
    const hy = cy + 3 * Math.sin(turn);
    for (let y = Math.floor(cy - 3 * R); y <= cy + 3 * R; y++) {
      for (let x = Math.floor(cx - 3 * R); x <= cx + 3 * R; x++) {
        const cov = Math.max(0, Math.min(1, R + 0.5 - Math.hypot(x - cx, y - cy)));
        const face = 40 + 60 * Math.max(0, Math.min(1, 2 - Math.hypot(x - hx, y - hy)));
        let v = cov * face + (1 - cov) * 120;
        // An arm over the ball: one flat gray, no rim.
        if (cover && x >= cover.x0 && x <= cover.x1) v = 90;
        f.data[y * f.width + x] = v;
      }
    }
    return f;
  };

  it("matches the ball again by the last frame's face once its face has changed, on the ball's own run", () => {
    const frames = Array.from({ length: 12 }, (_, k) => turnedAt(path(k).cx, 300, (k * Math.PI) / 7));
    const track = followForward((i) => frames[i] ?? null, 0, { cx: 200, cy: 300, r: R }, 11, 0.6, () => ({ cy: 300, r: R }), [-3, -2, -1].map((k) => ({ frame: k, cx: path(k).cx })));
    expect(track.map((d) => d.frame)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    for (const d of track) expect(Math.abs(d.cx - path(d.frame).cx)).toBeLessThan(1);
  });

  it("does not match it again where an arm covers it, or with no run to hold it to", () => {
    const arm = (k: number) => (k >= 6 ? { x0: 0, x1: 400 } : undefined);
    const frames = Array.from({ length: 12 }, (_, k) => turnedAt(path(k).cx, 300, (k * Math.PI) / 7, arm(k)));
    const before = [-3, -2, -1].map((k) => ({ frame: k, cx: path(k).cx }));
    const covered = followForward((i) => frames[i] ?? null, 0, { cx: 200, cy: 300, r: R }, 11, 0.6, () => ({ cy: 300, r: R }), before);
    expect(Math.max(...covered.map((d) => d.frame))).toBeLessThan(6);
    // The first face alone, with nothing seen before the start: lost where it no longer matches.
    const clear = Array.from({ length: 12 }, (_, k) => turnedAt(path(k).cx, 300, (k * Math.PI) / 7));
    const alone = followForward((i) => clear[i] ?? null, 0, { cx: 200, cy: 300, r: R }, 11, 0.6, () => ({ cy: 300, r: R }));
    expect(alone.length).toBeLessThan(11);
  });

  /**
   * The ball whose face changes all at once from frame `at` on (IMG_2986 on
   * frame 184: onto the pin deck its upper half lights up), its rim as plain
   * as before; `cover` lays an arm over it.
   */
  const litAt = (cx: number, cy: number, lit: boolean, cover?: { x0: number; x1: number }) => {
    const f = makeFrame(400, 480, 0, 120);
    for (let y = Math.floor(cy - 3 * R); y <= cy + 3 * R; y++) {
      for (let x = Math.floor(cx - 3 * R); x <= cx + 3 * R; x++) {
        const cov = Math.max(0, Math.min(1, R + 0.5 - Math.hypot(x - cx, y - cy)));
        const face = lit ? (y < cy - 1 && Math.abs(x - cx + 2) < 4 ? 100 : 30) : 40 + 60 * Math.max(0, Math.min(1, 2.5 - Math.hypot(x - cx - 3, y - cy - 2)));
        let v = cov * face + (1 - cov) * 160;
        if (cover && x >= cover.x0 && x <= cover.x1) v = 90;
        f.data[y * f.width + x] = v;
      }
    }
    return f;
  };

  it("places the ball by its rim where neither face matches, on the ball's own run, and follows its new face on", () => {
    const frames = Array.from({ length: 12 }, (_, k) => litAt(path(k).cx, 300, k >= 5));
    const before = [-3, -2, -1].map((k) => ({ frame: k, cx: path(k).cx }));
    const track = followForward((i) => frames[i] ?? null, 0, { cx: 200, cy: 300, r: R }, 11, 0.6, () => ({ cy: 300, r: R }), before);
    expect(track.map((d) => d.frame)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    for (const d of track) expect(Math.abs(d.cx - path(d.frame).cx)).toBeLessThan(1);
    // An arm over it where its face changes: no rim, no run on.
    const arm = Array.from({ length: 12 }, (_, k) => litAt(path(k).cx, 300, k >= 5, k >= 5 ? { x0: 0, x1: 400 } : undefined));
    expect(Math.max(...followForward((i) => arm[i] ?? null, 0, { cx: 200, cy: 300, r: R }, 11, 0.6, () => ({ cy: 300, r: R }), before).map((d) => d.frame))).toBe(4);
    // Placed by its rim off the run (the change jumps it across the picture): lost there.
    const jump = Array.from({ length: 12 }, (_, k) => litAt(path(k).cx + (k >= 5 ? 4 : 0), 300, k >= 5));
    expect(Math.max(...followForward((i) => jump[i] ?? null, 0, { cx: 200, cy: 300, r: R }, 11, 0.6, () => ({ cy: 300, r: R }), before).map((d) => d.frame))).toBe(4);
  });

  it("onTheRun holds a step to the run's own across the picture", () => {
    const run = [0, 1, 2, 3].map((k) => ({ frame: k, cx: 200 - 1.3 * k }));
    expect(onTheRun(run, 4, 200 - 1.3 * 4, R)).toBe(true);
    expect(onTheRun(run, 4, 200 - 1.3 * 3 - 1.3 - 0.9 * REFACE_STEP * R, R)).toBe(true);
    expect(onTheRun(run, 4, 200 - 1.3 * 3 + 1.3, R)).toBe(false);
    expect(onTheRun(run, 5, 200 - 1.3 * 5, R)).toBe(true);
    expect(onTheRun(run.slice(0, 2), 2, 200 - 2.6, R)).toBe(false);
    // Only the last REFACE_RUN frames set the step: a ball that slowed across the picture.
    const slowed = [...[0, 1, 2, 3, 4, 5].map((k) => ({ frame: k, cx: 200 - 5 * k })), ...[6, 7, 8, 9, 10, 11].map((k) => ({ frame: k, cx: 175 - (k - 5) }))];
    expect(REFACE_RUN).toBeLessThanOrEqual(6);
    expect(onTheRun(slowed, 12, 175 - 7, R)).toBe(true);
  });

  it("left free, follows the ball by its darkness and outline", () => {
    const frames = Array.from({ length: 5 }, (_, k) => ballAt(path(k).cx, path(k).cy, false));
    const track = followForward((i) => frames[i] ?? null, 0, { cx: 200, cy: 300, r: R }, 4);
    expect(track).toHaveLength(4);
    for (const d of track) expect(Math.abs(d.cx - path(d.frame).cx)).toBeLessThan(1);
    expect(followForward(() => null, 0, { cx: 200, cy: 300, r: R }, 4)).toEqual([]);
  });

  it("findDisc keeps to its reach up and down", () => {
    const f = ballAt(200, 310, false);
    expect(Math.abs(findDisc(f, { x: 200, y: 300 }, [R], 12)!.cy - 310)).toBeLessThanOrEqual(2);
    expect(findDisc(f, { x: 200, y: 300 }, [R], 12, 2)!.cy).toBe(302);
  });
});

describe("carrying the ball on by the candidates left out", () => {
  // 6602's far end as the detector saw it: the ball 6 pixels across, a pixel
  // left a frame, its mirror image 9 pixels below on some frames.
  const start = { frame: 102, cx: 536, cy: 342, r: 5.8 };
  const at = (frame: number, x: number, y = 342, r = 6.3) => ({ frame, x, y, r });

  it("takes each frame's candidate nearest where the ball was, across frames with none", () => {
    const cands = [at(106, 532), at(106, 532, 351, 7.6), at(107, 532, 344), at(108, 531), at(110, 530), at(111, 528), at(114, 526)];
    expect(chainCandidates(cands, start, 119).map((c) => [c.frame, c.y])).toEqual([[106, 342], [107, 344], [108, 342], [110, 342], [111, 342], [114, 342]]);
    // Not past the frame it is asked to stop at.
    expect(chainCandidates(cands, start, 108).map((c) => c.frame)).toEqual([106, 107, 108]);
  });

  it("stops at a gap longer than it bridges", () => {
    const cands = [at(103, 535), at(104 + CHAIN_GAP_FRAMES + 1, 530)];
    expect(chainCandidates(cands, start, 119).map((c) => c.frame)).toEqual([103]);
    expect(chainCandidates([at(103 + CHAIN_GAP_FRAMES, 533)], start, 119).map((c) => c.frame)).toEqual([103 + CHAIN_GAP_FRAMES]);
  });

  it("leaves out a candidate too far across, up or down, or of another size", () => {
    expect(chainCandidates([at(103, 540)], start, 119)).toEqual([]);
    expect(chainCandidates([at(103, 536, 345)], start, 119)).toEqual([]);
    expect(chainCandidates([at(103, 536, 342, 9)], start, 119)).toEqual([]);
    expect(chainCandidates([at(103, 536, 342, 3.5)], start, 119)).toEqual([]);
  });
});

describe("a followed-back ball keeps a ball's size", () => {
  /** A dark ball of radius `r`, with a dark smear of `smear` pixels to its right (its speed in the air). */
  function smeared(r: number, smear: number): GrayFrame {
    const f = makeFrame(200, 200, 0, 200);
    for (let y = 0; y < f.height; y++) {
      for (let x = 0; x < f.width; x++) {
        const dx = x < 100 ? x - 100 : Math.max(0, x - 100 - smear);
        if (Math.hypot(dx, y - 100) <= r) f.data[y * f.width + x] = 30;
      }
    }
    return f;
  }

  it("keeps the outline fit when it is a ball's size", () => {
    const f = smeared(20, 0);
    const rough = findDisc(f, { x: 100, y: 100 }, [19, 20, 21], 6)!;
    const d = followedDisc(f, rough, 19.5);
    expect(Math.abs(d.cx - 100)).toBeLessThan(1);
    expect(Math.abs(d.r - 20)).toBeLessThan(1);
  });

  it("falls back to the darkness match when the outline takes in the smear (IMG_2438 frame 71)", () => {
    const f = smeared(20, 14);
    const rough = findDisc(f, { x: 107, y: 100 }, [20, 20.8, 21.6], 18)!;
    // Left free, the outline fit wraps the smear.
    expect(fitOutline(f, rough).r).toBeGreaterThan(20 * FOLLOW_GROWTH);
    const d = followedDisc(f, rough, 20);
    expect(d.r).toBeLessThanOrEqual(20 * FOLLOW_GROWTH);
    expect(d).toEqual(rough);
  });

  it("predicts the next frame back from the motion so far, its growth capped", () => {
    expect(followPrediction([{ cx: 10, cy: 10, r: 20 }])).toBeNull();
    expect(followPrediction([{ cx: 10, cy: 10, r: 20 }, { cx: 16, cy: 12, r: 21 }])).toEqual({ cx: 22, cy: 14, r: 21 * 1.05 });
    // Along the curve through three: steps of 5 then 7 go on with 9.
    const three = followPrediction([{ cx: 0, cy: 0, r: 16 }, { cx: 5, cy: 2, r: 18 }, { cx: 12, cy: 4, r: 25 }])!;
    expect(three.cx).toBeCloseTo(21, 9);
    expect(three.cy).toBeCloseTo(6, 9);
    expect(three.r).toBeCloseTo(25 * FOLLOW_GROWTH, 9);
  });

  it("puts a ball under the hand where its motion puts it, not on its smear (IMG_2438 frames 69 to 71)", () => {
    // Followed back from the right, 6 pixels a frame: the motion puts it at 100.
    const track = [{ cx: 118, cy: 100, r: 20 }, { cx: 112, cy: 100, r: 20 }, { cx: 106, cy: 100, r: 20 }];
    const blurred = followBack(smeared(20, 14), track)!;
    expect(blurred.cx).toBeCloseTo(100, 9);
    expect(blurred.cy).toBeCloseTo(100, 9);
    expect(blurred.r).toBeCloseTo(20, 9);
    expect(blurred.contrast).toBeGreaterThan(0);
    // A clear ball near the motion is taken as found.
    const clear = followBack(smeared(20, 0), [{ cx: 116, cy: 100, r: 20 }, { cx: 111, cy: 100, r: 20 }, { cx: 106, cy: 100, r: 20 }])!;
    expect(Math.hypot(clear.cx - 100.5, clear.cy - 100)).toBeLessThan(FOLLOW_STRAY * 20);
    expect(Math.abs(clear.cx - 100)).toBeLessThan(1);
  });

  it("believes the disc found after a frame put where the motion put it (IMG_3387, the ball let go above the lane)", () => {
    const track = [{ cx: 118, cy: 100, r: 20 }, { cx: 112, cy: 100, r: 20 }, { cx: 106, cy: 100, r: 20, held: true }];
    const found = followBack(smeared(20, 14), track)!;
    expect(found.held).toBeUndefined();
    expect(Math.abs(found.cx - 100)).toBeGreaterThan(FOLLOW_STRAY * 20);
    expect(followBack(smeared(20, 14), track.map((t) => ({ ...t, held: false })))!.held).toBe(true);
  });

  it("does not judge by motion that is still bending fast (the ball coming down onto the lane)", () => {
    // Steps of 2 then 8: carried on, the curve would put it at 116; too bent to go by.
    const kinked = [{ cx: 90, cy: 100, r: 20 }, { cx: 92, cy: 100, r: 20 }, { cx: 100, cy: 100, r: 20 }];
    const d = followBack(smeared(20, 0), kinked)!;
    expect(Math.abs(d.cx - 100)).toBeLessThan(1);
  });
});

describe("the disc search by running sums", () => {
  // The search as it was, a pixel at a time: the same offsets, the same order.
  function bruteDisc(f: GrayFrame, near: { x: number; y: number }, radii: number[], reach: number, reachY = reach) {
    const sets = radii.map((radius) => {
      const r = Number(radius.toFixed(1));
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
      return { inner, ring };
    });
    const mean = (x: number, y: number, offs: number[]) => {
      let s = 0;
      for (let k = 0; k < offs.length; k += 2) {
        const px = x + offs[k];
        const py = y + offs[k + 1];
        if (px < 0 || py < 0 || px >= f.width || py >= f.height) return NaN;
        s += f.data[py * f.width + px];
      }
      return s / (offs.length / 2);
    };
    let best: { cx: number; cy: number; r: number; contrast: number } | null = null;
    radii.forEach((r, k) => {
      for (let y = Math.round(near.y - reachY); y <= Math.round(near.y + reachY); y++) {
        for (let x = Math.round(near.x - reach); x <= Math.round(near.x + reach); x++) {
          const c = mean(x, y, sets[k].ring) - mean(x, y, sets[k].inner);
          if (Number.isFinite(c) && (!best || c > best.contrast)) best = { cx: x, cy: y, r, contrast: c };
        }
      }
    });
    return best;
  }

  it("turns offsets into runs along rows that cover exactly them", () => {
    expect([...runsOf([-1, -2, 0, -2, 1, -2, -3, 0, 3, 0, 0, 1])]).toEqual([-2, -1, 1, 0, -3, -3, 0, 3, 3, 1, 0, 0]);
  });

  it("finds the same disc, with the same contrast to the last bit, as summing a pixel at a time, at the picture's edge too", () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    // An 8-bit picture, as the reader gives one: a dark ball on a textured, noisy lane.
    const W = 120;
    const H = 90;
    const data = new Uint8ClampedArray(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) data[y * W + x] = 160 + 60 * Math.sin(x / 7) * Math.cos(y / 5) + 30 * rand() - (Math.hypot(x - 30, y - 70) < 9 ? 90 : 0);
    const f: GrayFrame = { width: W, height: H, data, t: 0 };
    for (const [near, radii, reach, reachY] of [
      [{ x: 30, y: 70 }, [8, 8.32, 8.64], 7, 7],
      [{ x: 60.4, y: 40.6 }, [5.5], 12, 4],
      [{ x: 4, y: 3 }, [3, 3.2], 6, 6],
      [{ x: 117, y: 88 }, [10], 9, 9]
    ] as const) {
      expect(findDisc(f, near, [...radii], reach, reachY)).toEqual(bruteDisc(f, near, [...radii], reach, reachY));
    }
    // A picture of fractions is summed a pixel at a time, as before.
    const fr: GrayFrame = { ...f, data: Float32Array.from(f.data, (v) => v + 0.3) };
    expect(findDisc(fr, { x: 30, y: 70 }, [8], 6)).toEqual(bruteDisc(fr, { x: 30, y: 70 }, [8], 6));
  });
});
