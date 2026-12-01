import { describe, expect, it } from "vitest";
import {
  BUDGET_MS,
  cellMeans,
  correlation,
  DRAW_K,
  FrameSync,
  framePrints,
  MARGIN,
  Pacer,
  paired,
  peaked,
  PRINT_W,
  PrintCanvas,
  printOf,
  printSize,
  REACH
} from "./frameSync";

/** A lane-like scene, light at (x, y) of a picture `w` wide: stripes and blobs that a camera panning `pan` pixels (in a 240 wide picture) moves across. */
function scene(x: number, y: number, w: number, pan: number): number {
  const u = (x * 240) / w + pan;
  const v = (y * 240) / w;
  return 120 + 50 * Math.sin(u / 9) * Math.cos(v / 13) + 30 * Math.sin((u + 2 * v) / 23) + 25 * Math.cos((3 * u - v) / 31);
}

/** A gray picture `w` by `h` of the scene panned `pan`. */
function gray(w: number, h: number, pan: number, tone: (g: number) => number = (g) => g): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = tone(scene(x + 0.5, y + 0.5, w, pan));
  return out;
}

/** The same as the screen shows it: color (a warm cast), toned (`tone`), four bytes a pixel. */
function rgba(w: number, h: number, pan: number, tone: (g: number) => number = (g) => g): Uint8ClampedArray {
  const g = gray(w, h, pan, tone);
  const out = new Uint8ClampedArray(4 * w * h);
  for (let i = 0; i < g.length; i++) {
    out[4 * i] = g[i] * 1.08;
    out[4 * i + 1] = g[i] * 0.97;
    out[4 * i + 2] = g[i] * 0.85;
    out[4 * i + 3] = 255;
  }
  return out;
}

/** The screen's print of the scene panned `pan`, drawn `DRAW_K` times the print's size as `PrintCanvas` reads it back. */
function screenPrint(size: { w: number; h: number }, pan: number, tone?: (g: number) => number): Float32Array {
  const w = size.w * DRAW_K;
  const h = size.h * DRAW_K;
  return printOf(cellMeans(rgba(w, h, pan, tone), w, h, size.w, size.h, 1, true), size.w, size.h)!;
}

const W = 240;
const H = 180;
/** Thirty frames a second; the camera pans 3 px a frame (a hand-held camera following the ball). */
const TIMES = Array.from({ length: 40 }, (_, i) => 1 + i / 30);
const PANNED = framePrints(TIMES.map((_, i) => gray(W, H, 3 * i)), W, H);
const SIZE = printSize(W, H);

describe("printSize", () => {
  it("is PRINT_W across with square cells, and keeps a reasonable height", () => {
    expect(printSize(1080, 808)).toEqual({ w: PRINT_W, h: 36 });
    expect(printSize(961, 719)).toEqual({ w: PRINT_W, h: 36 });
    expect(printSize(1000, 10)).toEqual({ w: PRINT_W, h: 8 });
    expect(printSize(100, 1000)).toEqual({ w: PRINT_W, h: 96 });
    expect(printSize(0, 0)).toEqual({ w: PRINT_W, h: PRINT_W });
  });
});

describe("cellMeans", () => {
  it("averages each cell's pixels, gray or color", () => {
    const g = Uint8ClampedArray.from([0, 2, 10, 20, 4, 6, 30, 40]);
    expect(Array.from(cellMeans(g, 4, 2, 2, 1))).toEqual([3, 25]);
    const c = new Uint8ClampedArray(4 * 2).fill(100);
    c[4] = 200;
    expect(cellMeans(c, 2, 1, 1, 1, 1, true)[0]).toBeCloseTo(100 + (0.299 * 100) / 2, 4);
  });

  it("reads every other pixel each way when asked, near enough the same", () => {
    const g = gray(480, 360, 0);
    const all = cellMeans(g, 480, 360, 48, 36);
    const half = cellMeans(g, 480, 360, 48, 36, 2);
    for (let i = 0; i < all.length; i++) expect(Math.abs(all[i] - half[i])).toBeLessThan(3);
  });
});

describe("printOf", () => {
  it("is zero mean and unit length, and the same through a change of brightness and contrast", () => {
    const cells = cellMeans(gray(W, H, 0), W, H, SIZE.w, SIZE.h);
    const p = printOf(cells, SIZE.w, SIZE.h)!;
    const sum = p.reduce((a, b) => a + b, 0);
    const len = Math.sqrt(p.reduce((a, b) => a + b * b, 0));
    expect(Math.abs(sum)).toBeLessThan(1e-4);
    expect(len).toBeCloseTo(1, 5);
    const q = printOf(cells.map((x) => 0.6 * x + 40), SIZE.w, SIZE.h)!;
    for (let i = 0; i < p.length; i++) expect(q[i]).toBeCloseTo(p[i], 5);
  });

  it("is null for a flat picture", () => {
    expect(printOf(new Float32Array(48 * 36).fill(80), 48, 36)).toBeNull();
  });
});

describe("framePrints", () => {
  it("keeps a byte a cell, and each frame's print matches its own picture best", () => {
    expect(PANNED.data.length).toBe(TIMES.length * SIZE.w * SIZE.h);
    expect(PANNED.norms.length).toBe(TIMES.length);
    const p = screenPrint(SIZE, 3 * 10);
    const c = TIMES.map((_, i) => correlation(PANNED, i, p));
    expect(c.indexOf(Math.max(...c))).toBe(10);
    expect(c[10]).toBeGreaterThan(0.97);
  });

  it("gives a flat frame no print, which matches nothing", () => {
    const prints = framePrints([new Uint8ClampedArray(W * H).fill(50), gray(W, H, 0)], W, H);
    expect(prints.norms[0]).toBe(0);
    expect(correlation(prints, 0, screenPrint(SIZE, 0))).toBe(0);
    expect(correlation(prints, 1, screenPrint(SIZE, 0))).toBeGreaterThan(0.97);
  });
});

describe("peaked and paired", () => {
  it("takes a frame that stands clear of both neighbours, and not one that only one side falls away from", () => {
    expect(peaked(0.93, 0.99, 0.95)).toBe(true);
    // A camera held still: every frame alike.
    expect(peaked(0.9895, 0.99, 0.9893)).toBe(false);
    // A picture between this frame and the next.
    expect(peaked(0.88, 0.97, 0.966)).toBe(false);
    expect(peaked(0.99 - MARGIN / 2, 0.99, 0.9)).toBe(false);
  });

  it("takes two neighbours that together stand clear of the frames beyond them", () => {
    expect(paired(0.7, 0.942, 0.968, 0.878)).toBe(true);
    expect(paired(0.95, 0.96, 0.97, 0.96)).toBe(false);
  });
});

describe("FrameSync", () => {
  it("goes by the clock alone with no picture, or no prints", () => {
    expect(new FrameSync(TIMES, PANNED).pick(1.5, null)).toEqual({ t: 1.5, frame: null, moved: false });
    expect(new FrameSync(TIMES, null).pick(1.5, screenPrint(SIZE, 0)).t).toBe(1.5);
    // A print of another size (a different video's) is no picture to go by.
    expect(new FrameSync(TIMES, PANNED).pick(1.5, new Float32Array(10)).frame).toBeNull();
  });

  it("draws the frame on the screen where the clock is frames off, and keeps the offset for frames the picture cannot tell", () => {
    const sync = new FrameSync(TIMES, PANNED);
    // The screen shows frame k + 2 while the clock says frame k (a clock behind the picture, as on the phone the other way round).
    for (let k = 5; k < 15; k++) {
      const pick = sync.pick(TIMES[k], screenPrint(SIZE, 3 * (k + 2)));
      expect(pick.frame).toBe(k + 2);
      expect(pick.t).toBeCloseTo(TIMES[k + 2], 9);
    }
    expect(sync.offset).toBeCloseTo(2 / 30, 9);
    // No picture this frame: the clock, shifted by what the picture last said.
    expect(sync.pick(TIMES[20], null).t).toBeCloseTo(TIMES[22], 9);
  });

  it("matches through a different tone (an HDR video's luma against the screen's tone-mapped color)", () => {
    const sync = new FrameSync(TIMES, PANNED);
    const tone = (g: number) => 255 * Math.pow(g / 255, 0.7) * 0.9 + 10;
    const pick = sync.pick(TIMES[20], screenPrint(SIZE, 3 * 19, tone));
    expect(pick.frame).toBe(19);
    expect(pick.moved).toBe(true);
    expect(pick.t).toBe(TIMES[19]);
  });

  it("keeps the clock where the frames look alike (a camera held still)", () => {
    const still = framePrints(TIMES.map(() => gray(W, H, 0)), W, H);
    const sync = new FrameSync(TIMES, still);
    const pick = sync.pick(TIMES[12] + 0.004, screenPrint(SIZE, 0));
    expect(pick.moved).toBe(false);
    expect(pick.t).toBeCloseTo(TIMES[12] + 0.004, 9);
    expect(sync.offset).toBe(0);
  });

  it("puts a picture between two frames read half way between them, where the read skipped a frame", () => {
    // A 30 fps video read at 15 at first (every other frame), then at 30.
    const shot = [...Array.from({ length: 10 }, (_, i) => 2 * i), ...Array.from({ length: 10 }, (_, i) => 20 + i)];
    const times = shot.map((f) => f / 30);
    const prints = framePrints(shot.map((f) => gray(W, H, 3 * f)), W, H);
    const sync = new FrameSync(times, prints);
    // Video frame 9 (between read frames 8 and 10), the clock a frame late.
    const pick = sync.pick(10 / 30, screenPrint(SIZE, 3 * 9));
    expect(pick.t).toBeCloseTo(9 / 30, 9);
    expect(pick.moved).toBe(true);
    // Where every frame was read, a picture is its own frame, never half way.
    const own = sync.pick(24 / 30, screenPrint(SIZE, 3 * 25));
    expect(own.t).toBeCloseTo(25 / 30, 9);
  });

  it("follows an offset that changes, and looks no further than REACH frames from the clock", () => {
    const sync = new FrameSync(TIMES, PANNED);
    expect(sync.pick(TIMES[10], screenPrint(SIZE, 3 * 11)).frame).toBe(11);
    expect(sync.pick(TIMES[20], screenPrint(SIZE, 3 * 23)).frame).toBe(23);
    // Each clear match counts: three at the new offset outweigh the one before.
    sync.pick(TIMES[21], screenPrint(SIZE, 3 * 24));
    sync.pick(TIMES[22], screenPrint(SIZE, 3 * 25));
    expect(sync.offset).toBeCloseTo(3 / 30, 9);
    // A picture further off than the window around the clock is not looked for.
    const far = new FrameSync(TIMES, PANNED).pick(TIMES[5], screenPrint(SIZE, 3 * (5 + REACH + 6)));
    expect(far.frame).not.toBe(5 + REACH + 6);
    expect(far.moved).toBe(false);
  });

  it("leaves a picture that is not the video's, and times outside the frames, to the clock", () => {
    const sync = new FrameSync(TIMES, PANNED);
    const other = printOf(cellMeans(Float32Array.from({ length: 144 * 108 }, (_, i) => ((i * 7919) % 251) * ((i % 3) + 1)), 144, 108, SIZE.w, SIZE.h), SIZE.w, SIZE.h)!;
    expect(sync.pick(TIMES[10], other)).toEqual({ t: TIMES[10], frame: null, moved: false });
    expect(sync.pick(0.2, screenPrint(SIZE, 0)).frame).toBeNull();
    expect(sync.pick(9, screenPrint(SIZE, 0)).frame).toBeNull();
    expect(new FrameSync([], PANNED).pick(1, screenPrint(SIZE, 0)).t).toBe(1);
  });
});

describe("Pacer", () => {
  it("prints every frame while prints are cheap, and every so many once they are not", () => {
    const pacer = new Pacer();
    expect(pacer.due()).toBe(true);
    pacer.took(0.4);
    expect([1, 2, 3].map(() => pacer.due())).toEqual([true, true, true]);
    const slow = new Pacer();
    slow.took(3 * BUDGET_MS);
    const due = Array.from({ length: 9 }, () => slow.due());
    expect(due.filter(Boolean).length).toBe(3);
  });
});

/** A canvas as `PrintCanvas` uses it, that shows `picture(w, h)` once drawn, or fails where asked. */
function fakeSurface(picture: (w: number, h: number) => Uint8ClampedArray, fail: "none" | "read" | "context" = "none") {
  const draws: number[][] = [];
  const make = (w: number, h: number) => ({
    width: w,
    height: h,
    getContext: () =>
      fail === "context"
        ? null
        : {
            imageSmoothingEnabled: false,
            drawImage: (...a: unknown[]) => draws.push([w, h, ...(a.slice(1) as number[])]),
            getImageData: (_x: number, _y: number, gw: number, gh: number) => {
              if (fail === "read") throw new DOMException("tainted", "SecurityError");
              return { data: picture(gw, gh) };
            }
          }
  });
  return { make, draws };
}

describe("PrintCanvas", () => {
  it("draws the band down in halving steps to DRAW_K times the print, and prints what it reads back", () => {
    const { make, draws } = fakeSurface((w, h) => rgba(w, h, 3 * 7));
    const canvas = new PrintCanvas(SIZE, 1080, make);
    const p = canvas.print({} as CanvasImageSource, 1080, { y: 576, h: 808 })!;
    // 576, 288, then 144 across: the band from the video first, then each canvas into the next.
    expect(draws.map((d) => d[0])).toEqual([576, 288, 144]);
    expect(draws[0].slice(2)).toEqual([0, 576, 1080, 808, 0, 0, 576, 432]);
    expect(canvas.failed).toBe(false);
    const c = TIMES.map((_, i) => correlation(PANNED, i, p));
    expect(c.indexOf(Math.max(...c))).toBe(7);
  });

  it("gives no print, and says it failed, where the picture cannot be read back or drawn", () => {
    const tainted = new PrintCanvas(SIZE, 1080, fakeSurface((w, h) => rgba(w, h, 0), "read").make);
    expect(tainted.print({} as CanvasImageSource, 1080, { y: 0, h: 810 })).toBeNull();
    expect(tainted.failed).toBe(true);
    const none = new PrintCanvas(SIZE, 1080, fakeSurface((w, h) => rgba(w, h, 0), "context").make);
    expect(none.print({} as CanvasImageSource, 1080, { y: 0, h: 810 })).toBeNull();
    expect(none.failed).toBe(true);
    // A flat picture (a frame not decoded yet) is no print, and no failure.
    const flat = new PrintCanvas(SIZE, 100, fakeSurface((w, h) => new Uint8ClampedArray(4 * w * h).fill(30)).make);
    expect(flat.print({} as CanvasImageSource, 100, { y: 0, h: 75 })).toBeNull();
    expect(flat.failed).toBe(false);
  });
});
