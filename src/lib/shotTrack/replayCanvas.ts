import { apply } from "./homography";
import { BACK_ROW_FT, LEFT_U, RIGHT_U } from "./laneModel";
import { containRect, discAt, laneAt, toVideo, trailAt, type Replay } from "./replay";
import type { Mat3, Point } from "./types";

/**
 * The replay's picture and its overlay drawn together, on one canvas
 * (`components/ShotReplay.tsx`).
 *
 * A playing `<video>` is put on the screen by the compositor, on its own: a
 * new frame shows the moment it is decoded, and the page hears of it after
 * (`requestVideoFrameCallback`, or a frame loop reading `currentTime`). On an
 * iPhone that is a refresh or more later, so an overlay drawn over the video
 * in the page, however quickly, showed every new frame for a moment with the
 * last frame's ring, then caught up: the ring sat behind the ball and jumped
 * on, over and over, while a paused picture was right. So while the canvas
 * can be drawn, the picture on the screen is not the video's but a copy of
 * it: each time the page hears of a frame, the video's picture is drawn once
 * into a canvas (`FrameGrab`), which frame it is is told from that copy
 * (`frameSync.ts`), and the copy and the overlay for that frame are drawn
 * together (`paintReplay`). What is captured is what is shown, with its own
 * ring and lane: the two can be late together, never apart.
 *
 * Everything here is either pure (where the overlay goes for a time) or
 * draws through the narrow surface interfaces below, so the tests can hold
 * the canvas.
 */

/** What the replay draws over the video, in the picture's own colors (`ReadingFrameSheet`): yellow for the ball, white for the lane, the path in a broadcast tracer's red. */
export const RING = "#ffe600";
export const TRAIL = "#ff3b30";
export const LINE = "#ffffff";

/** The video's place on the screen: the box it is shown in, and the stage inside it the whole picture is fitted into, CSS pixels from the box's corner. */
export interface ReplayBox {
  w: number;
  h: number;
  stageX: number;
  stageY: number;
  stageW: number;
  stageH: number;
}

/** The overlay's moving parts at a time, CSS pixels in the box. */
export interface ReplayScene {
  /** The box is measured and the picture has a size: there is somewhere to draw. */
  ready: boolean;
  /** A lane point (u, feet) on the screen; null without a lane mapping. */
  onLane: (u: number, v: number) => Point | null;
  /** The lane's edges: both gutters, the foul line, the back row. */
  lane: [Point, Point][];
  /** The ball's path so far, the ball's place last; empty before it starts. */
  trail: Point[];
  /** The ring on the ball, where the tracer had it. */
  ring: { c: Point; r: number } | null;
}

/** Where the overlay's moving parts are at video time `t`, with the picture `shown` (`videoWidth` by `videoHeight`) fitted into the stage. */
export function replayScene(replay: Replay, H0: Mat3 | null, t: number, box: ReplayBox, shown: { w: number; h: number }): ReplayScene {
  const pic = replay.picture;
  const k = shown.w / pic.videoWidth;
  const fit = containRect(box.stageW, box.stageH, shown.w, shown.h);
  const screen = (p: Point): Point => {
    const q = toVideo(p, pic, shown.w, shown.h);
    return { x: box.stageX + fit.x + q.x * fit.scale, y: box.stageY + fit.y + q.y * fit.scale };
  };
  const H = laneAt(replay, t, H0);
  const onLane = (u: number, v: number): Point | null => (H ? screen(apply(H, { x: u, y: v })) : null);
  const ready = box.w > 0 && fit.scale > 0;
  const trail = ready && H ? trailAt(replay.track, t).map((p) => onLane(p.u, p.v)!) : [];
  const disc = ready ? discAt(replay, t) : null;
  const ring = disc ? { c: screen({ x: disc.cx, y: disc.cy }), r: disc.r * (pic.videoWidth / pic.width) * k * fit.scale } : null;
  const lane: [Point, Point][] = H
    ? (
        [
          [[LEFT_U, 0], [LEFT_U, BACK_ROW_FT]],
          [[RIGHT_U, 0], [RIGHT_U, BACK_ROW_FT]],
          [[LEFT_U, 0], [RIGHT_U, 0]],
          [[LEFT_U, BACK_ROW_FT], [RIGHT_U, BACK_ROW_FT]]
        ] as const
      ).map(([a, b]) => [onLane(a[0], a[1])!, onLane(b[0], b[1])!])
    : [];
  return { ready, onLane, lane, trail, ring };
}

/** A part of a source picture and where it goes: `drawImage`'s nine numbers less the source. */
export interface PicturePart {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

/** A copy of the picture (`FrameGrab`): `w` by `h` pixels, holding the video's rows from `y0` down at its full width, `k` copy pixels a video pixel. */
export interface PictureCopy {
  w: number;
  h: number;
  y0: number;
  k: number;
}

/**
 * The part of a copy of the picture that shows in the box, and where it goes
 * there, CSS pixels: the picture (`shown`, the video's own size) fitted into
 * the stage (`object-fit: contain`, as the video is), cut to the box and to
 * the rows the copy holds. Null where none of it shows.
 */
export function picturePart(box: ReplayBox, shown: { w: number; h: number }, copy: PictureCopy): PicturePart | null {
  const fit = containRect(box.stageW, box.stageH, shown.w, shown.h);
  if (!(fit.scale > 0 && copy.w > 0 && copy.h > 0 && copy.k > 0 && box.w > 0 && box.h > 0)) return null;
  const x0 = box.stageX + fit.x;
  const y0 = box.stageY + fit.y;
  const top = y0 + copy.y0 * fit.scale;
  const dx = Math.max(0, x0);
  const dy = Math.max(0, y0, top);
  const dw = Math.min(box.w, x0 + fit.w) - dx;
  const dh = Math.min(box.h, y0 + fit.h, top + (copy.h / copy.k) * fit.scale) - dy;
  if (!(dw > 0 && dh > 0)) return null;
  const k = copy.k / fit.scale;
  return { sx: (dx - x0) * k, sy: (dy - top) * k, sw: dw * k, sh: dh * k, dx, dy, dw, dh };
}

/** The drawing calls `paintReplay` makes: a 2D context, as far as it goes. */
export interface Paint2D {
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  drawImage(src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, r: number, from: number, to: number): void;
  stroke(): void;
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  globalAlpha: number;
  lineWidth: number;
  lineCap: CanvasLineCap;
  lineJoin: CanvasLineJoin;
  imageSmoothingEnabled: boolean;
}

/**
 * The picture and the overlay's moving parts on a canvas `size.w` by
 * `size.h` CSS pixels, `size.dpr` device pixels each: the box's black, the
 * part of the picture `part` of `src` that shows, then the lane's edges, the
 * path and the ring, as the overlay drew them (the same colors, widths and
 * opacities).
 */
export function paintReplay(ctx: Paint2D, size: { w: number; h: number; dpr: number }, src: CanvasImageSource | null, part: PicturePart | null, scene: Pick<ReplayScene, "lane" | "trail" | "ring">): void {
  ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, size.w, size.h);
  if (src && part) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(src, part.sx, part.sy, part.sw, part.sh, part.dx, part.dy, part.dw, part.dh);
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (scene.lane.length) {
    ctx.beginPath();
    for (const [a, b] of scene.lane) {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.strokeStyle = LINE;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  if (scene.trail.length > 1) {
    ctx.beginPath();
    scene.trail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.strokeStyle = "#000000";
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = TRAIL;
    ctx.globalAlpha = 1;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  if (scene.ring) {
    ctx.beginPath();
    ctx.arc(scene.ring.c.x, scene.ring.c.y, Math.max(4, scene.ring.r), 0, 2 * Math.PI);
    ctx.strokeStyle = RING;
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/**
 * How the picture's canvases are made: opaque (the picture covers them), in
 * the default sRGB, and never `desynchronized`, which would let the canvas
 * reach the screen apart from the rest of the page. Not in Display P3: in
 * Chromium a video drawn into a P3 canvas cost 14 ms a frame against 0.6 in
 * sRGB, and a phone's wide color or HDR video is shown as sRGB on the canvas
 * either way.
 */
export const PICTURE_CANVAS: CanvasRenderingContext2DSettings = { alpha: false };

/** A copy of the picture holds at most this many pixels: a 1080p frame whole, a 4K one scaled to it. */
export const GRAB_MAX_PX = 1920 * 1080;

/** The part of a canvas a grab needs: one that can draw a video and read a pixel back. */
export interface GrabSurface {
  width: number;
  height: number;
  getContext(kind: "2d", options?: CanvasRenderingContext2DSettings): {
    drawImage(src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number): void;
    getImageData(x: number, y: number, w: number, h: number): unknown;
    imageSmoothingEnabled: boolean;
  } | null;
}

/**
 * The rows of a video `videoH` pixels high a copy needs, in its own pixels:
 * those the replay shows (`view`) and those printed (`band`), each given in a
 * picture `picH` high, a few rows' margin, within the picture.
 */
export function rowsToCopy(view: { y: number; h: number }, band: { y: number; h: number }, picH: number, videoH: number): { y: number; h: number } {
  const k = videoH / picH;
  const y = Math.max(0, Math.floor(Math.min(view.y, band.y) * k) - 2);
  const end = Math.min(videoH, Math.ceil(Math.max(view.y + view.h, band.y + band.h) * k) + 2);
  return { y, h: Math.max(0, end - y) };
}

/**
 * One copy of the video's picture, taken each time the page hears of a new
 * frame: the picture shown (`paintReplay`) and the picture printed to tell
 * which frame it is (`PrintCanvas`) are both this copy, never two reads of a
 * video that may have moved on between them. The video's full width over the
 * rows asked for (`rowsToCopy`), scaled to `GRAB_MAX_PX` at most. `failed`:
 * the video could not be drawn, or the copy could not be read back (a
 * tainted canvas); it will not do better on the next frame, and the replay
 * goes back to the video and an overlay on it.
 */
export class FrameGrab {
  failed = false;
  surface: GrabSurface | null = null;
  /** What the surface holds, after a grab. */
  copy: PictureCopy | null = null;
  private checked = false;

  constructor(private readonly make: (w: number, h: number) => GrabSurface) {}

  /** Copies the picture `src` is showing, `w` by `h` pixels, its `rows` (all of them by default); whether there is a copy. */
  grab(src: CanvasImageSource, w: number, h: number, rows: { y: number; h: number } = { y: 0, h }): boolean {
    if (this.failed || !(w > 0 && h > 0)) return false;
    const y0 = Math.max(0, Math.min(h - 1, rows.y));
    const rh = Math.max(1, Math.min(h - y0, rows.h));
    const k = Math.min(1, Math.sqrt(GRAB_MAX_PX / (w * rh)));
    const cw = Math.max(1, Math.round(w * k));
    const ch = Math.max(1, Math.round(rh * k));
    try {
      if (!this.surface) this.surface = this.make(cw, ch);
      const s = this.surface;
      if (s.width !== cw || s.height !== ch) {
        s.width = cw;
        s.height = ch;
      }
      const ctx = s.getContext("2d", PICTURE_CANVAS);
      if (!ctx) throw new Error("no 2D context");
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(src, 0, y0, w, rh, 0, 0, cw, ch);
      this.copy = { w: cw, h: ch, y0, k: cw / w };
      // Read back once: a canvas the video taints throws here, and would show a picture nothing can check.
      if (!this.checked) {
        ctx.getImageData(0, 0, 1, 1);
        this.checked = true;
      }
      return true;
    } catch {
      this.failed = true;
      return false;
    }
  }
}
