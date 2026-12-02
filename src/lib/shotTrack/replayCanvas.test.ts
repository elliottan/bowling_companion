import { describe, expect, it } from "vitest";
import type { Replay } from "./replay";
import { FrameGrab, GRAB_MAX_PX, LINE, RING, TRAIL, paintReplay, picturePart, replayScene, rowsToCopy, type PictureCopy, type GrabSurface, type Paint2D } from "./replayCanvas";
import type { Mat3 } from "./types";

/** Boards 10 px apart from x = 100, a foot 8 px up from y = 600, in a 600 by 800 video read whole. */
const H: Mat3 = [10, 0, 100, 0, -8, 600, 0, 0, 1];
const REPLAY: Replay = {
  picture: { width: 600, height: 800, videoWidth: 600, videoHeight: 800, rows: { y: 0, h: 800 } },
  times: [0.1, 0.5, 1, 1.5],
  lanes: [H, H, H, H],
  discs: [null, { cx: 300, cy: 590, r: 12 }, { cx: 300, cy: 500, r: 9 }, null],
  track: [
    { t: 0.5, u: 21, v: 0 },
    { t: 1.5, u: 21, v: 20 }
  ],
  marks: [],
  start: 0.1,
  end: 1.5,
  prints: null
};
/** The picture whole in a 300 by 400 box. */
const BOX = { w: 300, h: 400, stageX: 0, stageY: 0, stageW: 300, stageH: 400 };
const SHOWN = { w: 600, h: 800 };

/** A 2D context that writes down what is drawn on it. */
function recorder() {
  const ops: [string, ...unknown[]][] = [];
  const state: Record<string, unknown> = {};
  const ctx = new Proxy(
    {},
    {
      get: (_t, k: string) => (k in state ? state[k] : (...a: unknown[]) => void ops.push([k, ...a])),
      set: (_t, k: string, v) => {
        state[k] = v;
        ops.push([`${k}=`, v]);
        return true;
      }
    }
  ) as unknown as Paint2D;
  return { ctx, ops };
}

describe("replayScene", () => {
  it("puts the ring, the path and the lane where the overlay drew them", () => {
    const s = replayScene(REPLAY, null, 1, BOX, SHOWN);
    expect(s.ready).toBe(true);
    // The frame at 1: its ball, half size on the screen, a pixel's centre.
    expect(s.ring!.c.x).toBeCloseTo(150.25, 6);
    expect(s.ring!.c.y).toBeCloseTo(250.25, 6);
    expect(s.ring!.r).toBeCloseTo(4.5, 6);
    expect(s.lane).toHaveLength(4);
    // The foul line, from the left gutter to the right, at y 600 in the video.
    expect(s.lane[2][0].y).toBeCloseTo(300.25, 6);
    expect(s.trail.length).toBeGreaterThan(2);
    expect(s.onLane(0, 0)).not.toBeNull();
  });

  it("draws nothing before the box is measured, and no lane without a mapping", () => {
    const s = replayScene(REPLAY, null, 1, { ...BOX, w: 0, stageW: 0, stageH: 0 }, SHOWN);
    expect(s.ready).toBe(false);
    expect(s.ring).toBeNull();
    expect(s.trail).toEqual([]);
    const none = replayScene({ ...REPLAY, lanes: [null, null, null, null] }, null, 1, BOX, SHOWN);
    expect(none.lane).toEqual([]);
    expect(none.onLane(0, 0)).toBeNull();
  });
});

/** A copy of the whole picture, `w` by `h`, `k` copy pixels a video pixel. */
const whole = (w: number, h: number, k: number): PictureCopy => ({ w, h, y0: 0, k });

describe("picturePart", () => {
  it("takes only the rows the copy holds, where they are on the screen", () => {
    // The video's rows 200 to 600 copied at half size: the box's y 100 to 300.
    const p = picturePart(BOX, SHOWN, { w: 300, h: 200, y0: 200, k: 0.5 })!;
    expect(p).toEqual({ sx: 0, sy: 0, sw: 300, sh: 200, dx: 0, dy: 100, dw: 300, dh: 200 });
  });

  it("is the whole copy where the picture fills the box", () => {
    expect(picturePart(BOX, SHOWN, whole(600, 800, 1))).toEqual({ sx: 0, sy: 0, sw: 600, sh: 800, dx: 0, dy: 0, dw: 300, dh: 400 });
  });

  it("cuts the picture to the box where the stage runs past it, in the copy's own pixels", () => {
    // The stage three times the box, a third of the way across and down: the middle ninth of the picture shows.
    const p = picturePart({ w: 300, h: 400, stageX: -300, stageY: -400, stageW: 900, stageH: 1200 }, SHOWN, whole(300, 400, 0.5))!;
    expect(p.dx).toBe(0);
    expect(p.dw).toBe(300);
    expect(p.sx).toBeCloseTo(100, 9);
    expect(p.sw).toBeCloseTo(100, 9);
    expect(p.sy).toBeCloseTo(133.333, 3);
    expect(p.sh).toBeCloseTo(133.333, 3);
  });

  it("letterboxes a picture of another shape, as the video is fitted", () => {
    // A square picture in a 300 by 400 box: 300 square, 50 down.
    expect(picturePart(BOX, { w: 100, h: 100 }, whole(100, 100, 1))).toEqual({ sx: 0, sy: 0, sw: 100, sh: 100, dx: 0, dy: 50, dw: 300, dh: 300 });
  });

  it("is none where nothing shows or nothing is known", () => {
    expect(picturePart({ ...BOX, stageX: 400 }, SHOWN, whole(600, 800, 1))).toBeNull();
    expect(picturePart(BOX, { w: 0, h: 0 }, whole(600, 800, 1))).toBeNull();
    expect(picturePart(BOX, SHOWN, whole(0, 800, 1))).toBeNull();
  });
});

describe("paintReplay", () => {
  const scene = replayScene(REPLAY, null, 1, BOX, SHOWN);
  const src = {} as CanvasImageSource;

  it("draws the picture first, then the lane, the path and the ring over it, at the screen's density", () => {
    const { ctx, ops } = recorder();
    paintReplay(ctx, { w: 300, h: 400, dpr: 3 }, src, picturePart(BOX, SHOWN, whole(600, 800, 1)), scene);
    const names = ops.map((o) => o[0]);
    expect(ops[0]).toEqual(["setTransform", 3, 0, 0, 3, 0, 0]);
    const image = names.indexOf("drawImage");
    expect(ops[image]).toEqual(["drawImage", src, 0, 0, 600, 800, 0, 0, 300, 400]);
    expect(names.indexOf("fillRect")).toBeLessThan(image);
    // The lane's edges, faint white; the path, a dark edge then the red; the ring last, in yellow.
    const strokes = ops.map((o, i) => [o, i] as const).filter(([o]) => o[0] === "stroke").map(([, i]) => i);
    expect(strokes).toHaveLength(4);
    expect(strokes[0]).toBeGreaterThan(image);
    const style = (at: number, key: string) => [...ops.slice(0, at)].reverse().find((o) => o[0] === `${key}=`)?.[1];
    expect([style(strokes[0], "strokeStyle"), style(strokes[0], "globalAlpha"), style(strokes[0], "lineWidth")]).toEqual([LINE, 0.3, 1]);
    expect([style(strokes[1], "strokeStyle"), style(strokes[1], "lineWidth")]).toEqual(["#000000", 7]);
    expect([style(strokes[2], "strokeStyle"), style(strokes[2], "globalAlpha"), style(strokes[2], "lineWidth")]).toEqual([TRAIL, 1, 4]);
    expect([style(strokes[3], "strokeStyle"), style(strokes[3], "lineWidth")]).toEqual([RING, 2.5]);
    const arc = ops.find((o) => o[0] === "arc")!;
    expect(arc[1]).toBeCloseTo(150.25, 6);
    expect(arc[2]).toBeCloseTo(250.25, 6);
    expect(arc[3]).toBeCloseTo(4.5, 6);
  });

  it("keeps a small ring big enough to see, and draws only what there is", () => {
    const { ctx, ops } = recorder();
    paintReplay(ctx, { w: 300, h: 400, dpr: 1 }, null, null, { lane: [], trail: [{ x: 1, y: 1 }], ring: { c: { x: 5, y: 5 }, r: 1 } });
    expect(ops.some((o) => o[0] === "drawImage")).toBe(false);
    expect(ops.filter((o) => o[0] === "stroke")).toHaveLength(1);
    expect(ops.find((o) => o[0] === "arc")![3]).toBe(4);
  });
});

describe("rowsToCopy", () => {
  it("holds the rows shown and the rows printed, a little over, within the video", () => {
    // In a 1920 high picture: the view 840 to 1170, the band 576 to 1384; the video itself at half size.
    expect(rowsToCopy({ y: 840, h: 330 }, { y: 576, h: 808 }, 1920, 960)).toEqual({ y: 286, h: 408 });
    expect(rowsToCopy({ y: 0, h: 1920 }, { y: 576, h: 808 }, 1920, 1920)).toEqual({ y: 0, h: 1920 });
  });
});

describe("FrameGrab", () => {
  /** A canvas that draws and reads back, or throws where told. */
  function surface(opts: { taint?: boolean; noContext?: boolean; throwDraw?: boolean } = {}) {
    const made: { w: number; h: number }[] = [];
    const draws: unknown[][] = [];
    let reads = 0;
    const make = (w: number, h: number): GrabSurface => {
      made.push({ w, h });
      return {
        width: w,
        height: h,
        getContext: () =>
          opts.noContext
            ? null
            : {
                imageSmoothingEnabled: false,
                drawImage: (...a: unknown[]) => {
                  if (opts.throwDraw) throw new Error("cannot draw");
                  draws.push(a);
                },
                getImageData: () => {
                  reads++;
                  if (opts.taint) throw new DOMException("tainted", "SecurityError");
                  return { data: new Uint8ClampedArray(4) };
                }
              }
      };
    };
    return { make, made, draws, reads: () => reads };
  }
  const video = {} as CanvasImageSource;

  it("copies the whole picture, reading it back only the first time", () => {
    const s = surface();
    const g = new FrameGrab(s.make);
    expect(g.grab(video, 1080, 1920)).toBe(true);
    expect(g.grab(video, 1080, 1920)).toBe(true);
    expect(s.made).toEqual([{ w: 1080, h: 1920 }]);
    expect(s.draws).toEqual([
      [video, 0, 0, 1080, 1920, 0, 0, 1080, 1920],
      [video, 0, 0, 1080, 1920, 0, 0, 1080, 1920]
    ]);
    expect(s.reads()).toBe(1);
    expect(g.failed).toBe(false);
  });

  it("copies only the rows asked for, within the picture, and says where they are", () => {
    const s = surface();
    const g = new FrameGrab(s.make);
    expect(g.grab(video, 1080, 1920, { y: 500, h: 800 })).toBe(true);
    expect(s.draws[0]).toEqual([video, 0, 500, 1080, 800, 0, 0, 1080, 800]);
    expect(g.copy).toEqual({ w: 1080, h: 800, y0: 500, k: 1 });
    g.grab(video, 1080, 1920, { y: 1800, h: 800 });
    expect(g.copy).toEqual({ w: 1080, h: 120, y0: 1800, k: 1 });
  });

  it("scales a large picture down, and follows a picture whose size changes", () => {
    const s = surface();
    const g = new FrameGrab(s.make);
    expect(g.grab(video, 3840, 2160)).toBe(true);
    const { width, height } = g.surface!;
    expect(width * height).toBeLessThanOrEqual(GRAB_MAX_PX * 1.001);
    expect(width / height).toBeCloseTo(16 / 9, 2);
    g.grab(video, 640, 480);
    expect([g.surface!.width, g.surface!.height]).toEqual([640, 480]);
    expect(s.made).toHaveLength(1);
  });

  it("gives up for good on a picture it cannot draw or read back", () => {
    for (const opts of [{ taint: true }, { noContext: true }, { throwDraw: true }]) {
      const g = new FrameGrab(surface(opts).make);
      expect(g.grab(video, 100, 100)).toBe(false);
      expect(g.failed).toBe(true);
      expect(g.grab(video, 100, 100)).toBe(false);
    }
  });

  it("waits for a picture with a size", () => {
    const s = surface();
    const g = new FrameGrab(s.make);
    expect(g.grab(video, 0, 0)).toBe(false);
    expect(g.failed).toBe(false);
    expect(s.made).toEqual([]);
  });
});
