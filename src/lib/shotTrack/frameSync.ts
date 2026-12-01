import { nearestFrame } from "./replay";

/**
 * Which of the tracer's frames the replay's video is showing, told by the
 * picture rather than the clock (`components/ShotReplay.tsx`).
 *
 * The replay draws a frame's overlay at the video time the browser reports
 * for the frame on the screen. That only lands when the browser's time and
 * the tracer's frame stamps are the same clock to within a frame, and on an
 * iPhone they are not always: the ring sat a frame ahead of the ball while it
 * played and while it was paused, and the lane lines slid off a moving
 * camera's lane, while the still frames drew the same ring right on the ball.
 * So each tracer frame keeps a small print of its picture, and the picture on
 * the screen is printed the same way and compared with the frames around the
 * one its time names. The time is the prior: the picture overrides it only
 * where one frame clearly stands above the frames either side of it
 * (`peaked`), or two neighbours do (`paired`: a picture between two frames
 * read), and how far the picture and the clock disagree is kept as a running
 * offset (the middle of the last few clear matches), so frames that look
 * alike (a camera held still, the ball small) keep the clock's frame, shifted
 * by what the picture last said.
 *
 * A print: the frame's band, averaged over a grid `PRINT_W` cells across
 * (as many down as keep the cells square), less each cell's 3 by 3
 * neighbourhood (what moves frame to frame is edges, not shading), then
 * zero mean and unit length. That leaves the color against the gray, an HDR
 * video's tone mapping against its luma plane, and a brighter or darker
 * screen all comparing alike: the correlation of two prints of the same
 * frame is about 0.97 through all of them, and the frames either side are
 * further off by a few thousandths, which is what the matching goes by.
 */

/** A print's cells across. */
export const PRINT_W = 48;
/** The screen's picture is drawn this many times the print's size before it is averaged down (`PrintCanvas`). */
export const DRAW_K = 3;
/** The frames either side of the clock's one a print is compared with. */
export const REACH = 4;
/** A frame is the picture's only where it correlates better than each frame either side by at least this much (`peaked`). */
export const MARGIN = 0.0015;
/** And by at least this share of the larger of the two drops: a picture between two frames the tracer read (a 60 fps video read at 30) matches both, one a little better. */
export const PEAK = 0.4;
/** Below this correlation a print is not the frame's at all (a picture that failed to draw, a different video). */
export const MIN_CORR = 0.6;
/** The offset is the middle of this many of the last confident matches. */
const KEEP = 5;

/** The prints of a video's frames: `w` by `h` each, one after the other, with each one's length as stored. */
export interface FramePrints {
  w: number;
  h: number;
  data: Int8Array;
  norms: Float32Array;
}

/** A print's grid for a picture `width` by `height`: `PRINT_W` across, square cells, between 8 and 96 down. */
export function printSize(width: number, height: number): { w: number; h: number } {
  const h = width > 0 && height > 0 ? Math.round((PRINT_W * height) / width) : PRINT_W;
  return { w: PRINT_W, h: Math.max(8, Math.min(96, h)) };
}

/**
 * The mean of a picture over a `w` by `h` grid of cells, each pixel in the
 * cell its centre falls in. `step` reads every `step`th pixel each way, for
 * a large picture whose cells hold hundreds. `rgba`: four bytes a pixel,
 * taken to gray (Rec. 601, as `toGray`); else one.
 */
export function cellMeans(px: ArrayLike<number>, width: number, height: number, w: number, h: number, step = 1, rgba = false): Float32Array {
  const sum = new Float32Array(w * h);
  const count = new Float32Array(w * h);
  const col = new Int32Array(width);
  for (let x = 0; x < width; x++) col[x] = Math.min(w - 1, Math.floor(((x + 0.5) * w) / width));
  for (let y = 0; y < height; y += step) {
    const row = Math.min(h - 1, Math.floor(((y + 0.5) * h) / height)) * w;
    const at = y * width;
    for (let x = 0; x < width; x += step) {
      const c = row + col[x];
      if (rgba) {
        const k = 4 * (at + x);
        sum[c] += 0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2];
      } else sum[c] += px[at + x];
      count[c]++;
    }
  }
  for (let i = 0; i < sum.length; i++) sum[i] = count[i] > 0 ? sum[i] / count[i] : 0;
  return sum;
}

/** A print from a grid of cell means: each cell less its 3 by 3 neighbourhood's mean (the edges repeated), then zero mean and unit length; null for a flat picture. */
export function printOf(cells: Float32Array, w: number, h: number): Float32Array | null {
  const out = new Float32Array(w * h);
  const at = (x: number, y: number) => cells[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  let mean = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += at(x + dx, y + dy);
      const v = cells[y * w + x] - s / 9;
      out[y * w + x] = v;
      mean += v;
    }
  mean /= out.length;
  let norm = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] -= mean;
    norm += out[i] * out[i];
  }
  norm = Math.sqrt(norm);
  if (!(norm > 1e-6)) return null;
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out;
}

/**
 * The prints of the tracer's gray frames (`width` by `height`, the band it
 * read), stored a signed byte a cell: a 48 by 36 print is 1.7 kB, so three
 * hundred frames keep half a megabyte. A flat frame's print is all zeros, and
 * matches nothing.
 */
export function framePrints(frames: readonly ArrayLike<number>[], width: number, height: number): FramePrints {
  const { w, h } = printSize(width, height);
  const n = w * h;
  const data = new Int8Array(frames.length * n);
  const norms = new Float32Array(frames.length);
  // Hundreds of pixels a cell: every other one each way is plenty, and a quarter of the work.
  const step = width / w >= 8 ? 2 : 1;
  // A unit print's cells are about 1 / sqrt(n) each: scaled so a cell a few times that still fits a byte.
  const scale = 32 * Math.sqrt(n);
  frames.forEach((f, i) => {
    const p = printOf(cellMeans(f, width, height, w, h, step), w, h);
    if (!p) return;
    let norm = 0;
    for (let k = 0; k < n; k++) {
      const q = Math.max(-127, Math.min(127, Math.round(p[k] * scale)));
      data[i * n + k] = q;
      norm += q * q;
    }
    norms[i] = Math.sqrt(norm);
  });
  return { w, h, data, norms };
}

/** How well a stored print matches a unit print, -1 to 1; 0 for a frame with none. */
export function correlation(prints: FramePrints, i: number, p: Float32Array): number {
  const norm = prints.norms[i];
  if (!(norm > 0)) return 0;
  const n = prints.w * prints.h;
  const o = i * n;
  let s = 0;
  for (let k = 0; k < n; k++) s += prints.data[o + k] * p[k];
  return s / norm;
}

/**
 * Whether a frame whose print correlates `c` with the picture's is clearly
 * the picture's, against the frames either side (`a`, `b`): better than each
 * by `MARGIN` at least, and by a fair share (`PEAK`) of the larger drop. A
 * camera held still and a ball too small to count leave the frames alike,
 * and a picture between two frames read matches both; neither says which.
 */
export function peaked(a: number, c: number, b: number): boolean {
  const da = c - a;
  const db = c - b;
  return Math.min(da, db) >= Math.max(MARGIN, PEAK * Math.max(da, db));
}

/**
 * Whether two neighbouring frames (correlations `b` and `c`) are together
 * clearly the picture's, against the frames beyond them (`a`, `d`): the
 * poorer of the two better than either beyond by `MARGIN` at least, and by a
 * fair share (`PEAK`) of how far the better one stands above them. A picture
 * between two frames the tracer read.
 */
export function paired(a: number, b: number, c: number, d: number): boolean {
  const beyond = Math.max(a, d);
  const gap = Math.min(b, c) - beyond;
  return gap >= Math.max(MARGIN, PEAK * (Math.max(b, c) - beyond));
}

/** What a match says: the frame the picture is, and whether the picture said it clearly. */
export interface Pick {
  /** The video time to draw at: a frame's own stamp where the picture chose it (half way between two for a picture between them), else the clock's time shifted by the offset. */
  t: number;
  /** The frame the picture matched best, or null where it was not asked or could not tell. */
  frame: number | null;
  /** The picture overrode the clock. */
  moved: boolean;
}

/**
 * The frame on the screen, from the clock and the picture. Holds the
 * running offset between them, seconds (the picture's frame's stamp less the
 * clock's time), the middle of the last few clear matches.
 */
export class FrameSync {
  /** The picture's time less the clock's, seconds. */
  offset = 0;
  private recent: number[] = [];

  /** The video's own frame period, as near as the frames read tell it: the shortest gap between two of them. */
  private readonly period: number;

  constructor(
    private readonly times: readonly number[],
    private readonly prints: FramePrints | null
  ) {
    let gap = Infinity;
    for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] > 1e-6) gap = Math.min(gap, times[i] - times[i - 1]);
    this.period = gap;
  }

  /**
   * The time to draw at for the clock's `t` and the screen's print `p`
   * (null: no picture to go by, and the clock with the last offset stands).
   */
  pick(t: number, p: Float32Array | null): Pick {
    const shifted = t + this.offset;
    const { times, prints } = this;
    const n = times.length;
    if (!p || !prints || !n || prints.w * prints.h !== p.length || prints.norms.length !== n) return { t: shifted, frame: null, moved: false };
    const prior = nearestFrame(times, shifted);
    const step = n > 1 ? (times[n - 1] - times[0]) / (n - 1) : 0;
    // Outside the frames read there is nothing to compare with.
    if (shifted < times[0] - step || shifted > times[n - 1] + step) return { t: shifted, frame: null, moved: false };
    const lo = Math.max(0, prior - REACH);
    const hi = Math.min(n - 1, prior + REACH);
    // The window and a frame beyond each end, for the best one's neighbours.
    const c = new Map<number, number>();
    for (let i = Math.max(0, lo - 1); i <= Math.min(n - 1, hi + 1); i++) c.set(i, correlation(prints, i, p));
    let best = lo;
    for (let i = lo; i <= hi; i++) if (c.get(i)! > c.get(best)!) best = i;
    const bestC = c.get(best)!;
    if (!(bestC >= MIN_CORR) || best === 0 || best === n - 1) return { t: shifted, frame: null, moved: false };
    const at = (i: number) => {
      if (!c.has(i)) c.set(i, correlation(prints, i, p));
      return c.get(i)!;
    };
    if (peaked(at(best - 1), bestC, at(best + 1))) {
      // The picture is this frame: it moves the offset, and it is what is drawn.
      this.note(times[best] - t);
      return { t: times[best], frame: best, moved: best !== prior };
    }
    // A picture between two frames read (where the read skipped one) matches both, and stands clear of the frames beyond them: it is half way between.
    const a = Math.min(best, at(best - 1) > at(best + 1) ? best - 1 : best + 1);
    if (a > 0 && a + 2 < n && times[a + 1] - times[a] > 1.5 * this.period && paired(at(a - 1), at(a), at(a + 1), at(a + 2))) {
      const mid = (times[a] + times[a + 1]) / 2;
      this.note(mid - t);
      return { t: mid, frame: best, moved: Math.abs(mid - shifted) > 1e-6 };
    }
    return { t: shifted, frame: best, moved: false };
  }

  private note(dt: number): void {
    this.recent.push(dt);
    if (this.recent.length > KEEP) this.recent.shift();
    const sorted = [...this.recent].sort((a, b) => a - b);
    this.offset = sorted[sorted.length >> 1];
  }
}

/** A print may take this long on average, milliseconds, before the picture is printed only every so many frames. */
export const BUDGET_MS = 8;

/**
 * How often to print the picture: every frame while a print takes less than
 * `BUDGET_MS` on average, else every so many, the clock and the offset
 * carrying the frames between. A phone draws the video on its GPU and a print
 * is a fraction of a millisecond; a browser that converts each frame on the
 * CPU first can take several.
 */
export class Pacer {
  private cost = 0;
  private count = 0;

  /** Whether this frame is one to print. */
  due(): boolean {
    if (this.cost <= BUDGET_MS) return true;
    this.count++;
    return this.count % Math.ceil(this.cost / BUDGET_MS) === 0;
  }

  /** A print took `ms`. */
  took(ms: number): void {
    this.cost = this.cost > 0 ? 0.8 * this.cost + 0.2 * ms : ms;
  }
}

/** The part of a drawing surface the screen's print needs: a 2D context that can draw a video and read its pixels back. */
interface Surface {
  width: number;
  height: number;
  getContext(kind: "2d"): {
    drawImage(src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number): void;
    drawImage(src: CanvasImageSource, dx: number, dy: number, dw: number, dh: number): void;
    getImageData(x: number, y: number, w: number, h: number): { data: Uint8ClampedArray };
    imageSmoothingEnabled: boolean;
  } | null;
}

/**
 * The print of the picture a video element is showing, the band `rows` of
 * its height (in `videoHeight` pixels) as the tracer read it. Drawn in halving
 * steps down to `DRAW_K` times the print's size (a single draw from a full
 * size frame samples a few of its pixels and aliases), read back small, and
 * averaged down. Null when the picture cannot be read: drawing throws, or
 * the canvas is tainted (`getImageData` throws).
 */
export class PrintCanvas {
  /** The picture could not be drawn or read back (a tainted canvas, no 2D context): it will not be on the next frame either. A flat picture is not a failure. */
  failed = false;
  private readonly steps: { surface: Surface; w: number; h: number }[] = [];

  constructor(
    private readonly size: { w: number; h: number },
    srcW: number,
    make: (w: number, h: number) => Surface
  ) {
    let w = size.w * DRAW_K;
    let h = size.h * DRAW_K;
    const sizes = [{ w, h }];
    while (w * 2 < srcW && sizes.length < 6) {
      w *= 2;
      h *= 2;
      sizes.push({ w, h });
    }
    for (const s of sizes.reverse()) this.steps.push({ surface: make(s.w, s.h), ...s });
  }

  /** The print of the picture `src` shows, its rows `y` to `y + h` (`srcW` by `srcH` pixels as it is drawn); null where it cannot be read. */
  print(src: CanvasImageSource, srcW: number, rows: { y: number; h: number }): Float32Array | null {
    try {
      let from: CanvasImageSource = src;
      let last: ReturnType<Surface["getContext"]> = null;
      for (const [i, s] of this.steps.entries()) {
        const ctx = s.surface.getContext("2d");
        if (!ctx) {
          this.failed = true;
          return null;
        }
        ctx.imageSmoothingEnabled = true;
        if (i === 0) ctx.drawImage(from, 0, rows.y, srcW, rows.h, 0, 0, s.w, s.h);
        else ctx.drawImage(from, 0, 0, s.w, s.h);
        from = s.surface as unknown as CanvasImageSource;
        last = ctx;
      }
      const end = this.steps[this.steps.length - 1];
      const px = last!.getImageData(0, 0, end.w, end.h).data;
      return printOf(cellMeans(px, end.w, end.h, this.size.w, this.size.h, 1, true), this.size.w, this.size.h);
    } catch {
      this.failed = true;
      return null;
    }
  }
}
