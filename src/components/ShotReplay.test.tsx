import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { framePrints } from "../lib/shotTrack/frameSync";
import { SEEK_PAST_S, type Replay } from "../lib/shotTrack/replay";
import { RING, TRAIL } from "../lib/shotTrack/replayCanvas";
import type { Mat3 } from "../lib/shotTrack/types";
import { ShotReplay } from "./ShotReplay";

/** Boards 10 px apart from x = 100, a foot 8 px up from y = 600, in a 600 by 800 video read whole. */
const H: Mat3 = [10, 0, 100, 0, -8, 600, 0, 0, 1];
const REPLAY: Replay = {
  picture: { width: 600, height: 800, videoWidth: 600, videoHeight: 800, rows: { y: 0, h: 800 } },
  times: [0.1, 0.5, 1, 1.5, 2, 2.5, 2.9],
  lanes: [H, H, H, H, H, H, H],
  discs: [null, { cx: 300, cy: 590, r: 12 }, { cx: 300, cy: 500, r: 9 }, null, null, null, null],
  track: [
    { t: 0.5, u: 21, v: 0 },
    { t: 1.5, u: 21, v: 20 },
    { t: 2.5, u: 18, v: 60 }
  ],
  marks: [
    { key: "laydown", u: 21, v: 0, t: 0.5, value: 20, feet: null, estimated: false },
    { key: "arrows", u: 21, v: 15, t: 1.25, value: 20, feet: null, estimated: false },
    { key: "launchSpeed", u: 21, v: 14, t: 1.3, value: 16.84, feet: null, estimated: false },
    { key: "breakpoint", u: 30, v: 40, t: 2, value: 11, feet: 40, estimated: true },
    { key: "pins", u: 18, v: 59.7, t: 2.5, value: 23, feet: null, estimated: false }
  ],
  start: 0.1,
  end: 2.9,
  prints: null
};

/** The video element as the browser would run it: a clock the test moves, play and pause that say so, and its frames handed out on request. */
let frameCallbacks: ((now: number, meta: { mediaTime: number }) => void)[] = [];
const media = { time: new WeakMap<HTMLMediaElement, number>(), paused: new WeakMap<HTMLMediaElement, boolean>() };
const play = vi.fn(function (this: HTMLMediaElement) {
  media.paused.set(this, false);
  this.dispatchEvent(new Event("play"));
  return Promise.resolve();
});
const pause = vi.fn(function (this: HTMLMediaElement) {
  media.paused.set(this, true);
  this.dispatchEvent(new Event("pause"));
});

/**
 * The canvases, as a browser's 2D contexts would draw them, written down:
 * each holds the frame of the video last drawn into it (`frame`), carried
 * from canvas to canvas, and reads back that frame's picture (`pictureOf`).
 * `showing`: the frame the video shows; `afterDraw`: the video moves on once
 * it has been drawn. `canvas`: "ok", none to be had, the video taints them,
 * or only the replay's own canvas has none.
 */
let showing = 0;
let afterDraw: (() => void) | null = null;
let canvas: "ok" | "none" | "tainted" | "noDisplay" = "ok";
let pictureOf: (w: number, h: number, frame: number) => Uint8ClampedArray = (w, h) => new Uint8ClampedArray(4 * w * h);
type Op = [string, ...unknown[]];
interface Fake {
  frame: number | null;
  ops: Op[];
}
const fakes = new WeakMap<object, Fake>();
function fakeContext(owner: HTMLCanvasElement): CanvasRenderingContext2D | null {
  if (canvas === "none" || (canvas === "noDisplay" && owner.dataset.testid === "replay-picture")) return null;
  if (!fakes.has(owner)) fakes.set(owner, { frame: null, ops: [] });
  const fake = fakes.get(owner)!;
  const state: Record<string, unknown> = {};
  return new Proxy(
    {},
    {
      get: (_t, k: string) => {
        if (k === "drawImage")
          return (src: object, ...a: unknown[]) => {
            if (src instanceof HTMLVideoElement) {
              fake.frame = showing;
              afterDraw?.();
            } else fake.frame = fakes.get(src)?.frame ?? null;
            fake.ops.push(["drawImage", fake.frame, ...a]);
          };
        if (k === "getImageData")
          return (_x: number, _y: number, w: number, h: number) => {
            if (canvas === "tainted") throw new DOMException("tainted", "SecurityError");
            return { data: pictureOf(w, h, fake.frame ?? 0) };
          };
        return k in state ? state[k] : (...a: unknown[]) => void fake.ops.push([k, ...a]);
      },
      set: (_t, k: string, v) => {
        state[k] = v;
        fake.ops.push([`${k}=`, v]);
        return true;
      }
    }
  ) as unknown as CanvasRenderingContext2D;
}

let reduce = false;
const realMatchMedia = window.matchMedia;

beforeEach(() => {
  frameCallbacks = [];
  reduce = false;
  showing = 0;
  afterDraw = null;
  canvas = "ok";
  play.mockClear();
  pause.mockClear();
  URL.createObjectURL = vi.fn(() => "blob:shot");
  URL.revokeObjectURL = vi.fn();
  Object.defineProperty(HTMLMediaElement.prototype, "load", { configurable: true, value: () => {} });
  Object.defineProperty(HTMLMediaElement.prototype, "play", { configurable: true, value: play });
  Object.defineProperty(HTMLMediaElement.prototype, "pause", { configurable: true, value: pause });
  Object.defineProperty(HTMLMediaElement.prototype, "paused", { configurable: true, get(this: HTMLMediaElement) { return media.paused.get(this) ?? true; } });
  Object.defineProperty(HTMLMediaElement.prototype, "currentTime", {
    configurable: true,
    get(this: HTMLMediaElement) {
      return media.time.get(this) ?? 0;
    },
    set(this: HTMLMediaElement, t: number) {
      media.time.set(this, t);
      this.dispatchEvent(new Event("seeked"));
    }
  });
  Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", { configurable: true, get: () => 600 });
  Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", { configurable: true, get: () => 800 });
  Object.defineProperty(HTMLVideoElement.prototype, "requestVideoFrameCallback", {
    configurable: true,
    value: (cb: (now: number, meta: { mediaTime: number }) => void) => frameCallbacks.push(cb)
  });
  Object.defineProperty(HTMLVideoElement.prototype, "cancelVideoFrameCallback", { configurable: true, value: () => {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return fakeContext(this);
  } as unknown as HTMLCanvasElement["getContext"]);
  // A print never looks slow on this clock, so `Pacer` never skips one: a loaded runner must not change which frame is printed.
  vi.spyOn(performance, "now").mockReturnValue(0);
  // The box the video is shown in: 300 by 400 on the screen, the view the whole picture (the lane fills it).
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 300, height: 400, right: 300, bottom: 400, x: 0, y: 0, toJSON: () => ({}) } as DOMRect);
  window.matchMedia = ((query: string) => ({ ...realMatchMedia(query), matches: reduce && query.includes("reduced-motion") })) as typeof window.matchMedia;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  window.matchMedia = realMatchMedia;
});

const video = () => document.querySelector("video")!;
/** The browser presents a frame at `t`. */
const present = (t: number) =>
  act(() => {
    media.time.set(video(), t);
    const cbs = frameCallbacks;
    frameCallbacks = [];
    for (const cb of cbs) cb(0, { mediaTime: t });
  });
const shown = (key: string) => screen.getByTestId(`replay-mark-${key}`).getAttribute("data-shown") === "true";

/** The replay's own canvas, and whether the picture on the screen is its. */
const pictureCanvas = () => screen.getByTestId("replay-picture") as HTMLCanvasElement;
const onCanvas = () => !pictureCanvas().hidden;

/** What the replay's canvas was last drawn with: the frame of the picture, and each stroke's color, path and circles. */
function lastPaint() {
  const ops = fakes.get(pictureCanvas())?.ops ?? [];
  const from = ops.map((o) => o[0]).lastIndexOf("setTransform");
  let frame: number | null = null;
  let style: unknown = null;
  let path: { x: number; y: number }[] = [];
  let arcs: { x: number; y: number; r: number }[] = [];
  const strokes: { style: unknown; path: { x: number; y: number }[]; arcs: { x: number; y: number; r: number }[] }[] = [];
  for (const [k, ...a] of ops.slice(from)) {
    const n = a as number[];
    if (k === "drawImage") frame = a[0] as number;
    else if (k === "strokeStyle=") style = a[0];
    else if (k === "beginPath") {
      path = [];
      arcs = [];
    } else if (k === "moveTo" || k === "lineTo") path.push({ x: n[0], y: n[1] });
    else if (k === "arc") arcs.push({ x: n[0], y: n[1], r: n[2] });
    else if (k === "stroke") strokes.push({ style, path, arcs });
  }
  return { frame, strokes };
}
/** The ring on the ball, wherever the replay draws it. */
function ball(): { x: number; y: number; r: number } | null {
  if (onCanvas()) return lastPaint().strokes.find((s) => s.style === RING)?.arcs[0] ?? null;
  const c = screen.queryByTestId("replay-ball");
  return c ? { x: Number(c.getAttribute("cx")), y: Number(c.getAttribute("cy")), r: Number(c.getAttribute("r")) } : null;
}
/** The path's points, wherever the replay draws it. */
function trail(): { x: number; y: number }[] {
  if (onCanvas()) return lastPaint().strokes.find((s) => s.style === TRAIL)?.path ?? [];
  const p = screen.queryByTestId("replay-trail")?.querySelector("polyline");
  return p ? p.getAttribute("points")!.split(" ").map((s) => ({ x: Number(s.split(",")[0]), y: Number(s.split(",")[1]) })) : [];
}

function renderReplay(onUnplayable = vi.fn(), replay: Replay = REPLAY) {
  const view = render(<ShotReplay src={new Blob(["x"], { type: "video/mp4" })} replay={replay} H0={H} onUnplayable={onUnplayable} />);
  fireEvent.loadedMetadata(video());
  return { ...view, onUnplayable };
}

describe("ShotReplay", () => {
  it("plays the chosen video at half speed from before the laydown", () => {
    renderReplay();
    expect(video().getAttribute("src")).toBe("blob:shot");
    // Just inside the first frame, so the browser shows that one.
    expect(video().currentTime).toBeCloseTo(0.1 + SEEK_PAST_S, 9);
    expect(video().playbackRate).toBe(0.5);
    expect(play).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "0.5×" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy();
    const slider = screen.getByRole("slider", { name: "Where in the shot" });
    expect(slider).toHaveAttribute("min", "0.1");
    expect(slider).toHaveAttribute("max", "2.9");
  });

  it("grows the path behind the ball and brings each reading up as the ball reaches it", () => {
    renderReplay();
    present(0.3);
    expect(trail()).toEqual([]);
    expect(shown("laydown")).toBe(false);
    present(1);
    // The path from the foul line to the ball: the laydown up, the arrows not yet.
    expect(trail()).toHaveLength(11);
    expect(shown("laydown")).toBe(true);
    expect(shown("arrows")).toBe(false);
    expect(screen.getByTestId("replay-label-laydown")).toHaveTextContent("Laydown 20");
    expect(screen.getByTestId("replay-label-arrows")).toHaveClass("opacity-0");
    // Read at one distance for every shot, and the label says which.
    expect(screen.getByTestId("replay-label-arrows")).toHaveTextContent("Arrows 20 at 15 ft");
    // The ball's ring on the frame it was seen on, the lane half the size on the screen.
    expect(ball()!.x).toBeCloseTo(150.25, 6);
    expect(ball()!.r).toBeCloseTo(4.5, 6);
    present(2.6);
    for (const key of ["laydown", "arrows", "breakpoint", "pins"]) expect(shown(key)).toBe(true);
    expect(screen.getByTestId("replay-label-breakpoint")).toHaveTextContent("Breakpoint 11 at 40 ft");
    expect(screen.getByTestId("replay-label-pins")).toHaveTextContent("Pins 23");
    expect(screen.getByTestId("replay-label-launchSpeed")).toHaveTextContent("Launch 16.8 mph");
    expect(ball()).toBeNull();
  });

  it("rests on the last frame, then plays again, until it is paused", () => {
    vi.useFakeTimers();
    renderReplay();
    play.mockClear();
    present(2.9);
    expect(pause).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Play again" })).toBeTruthy();
    act(() => vi.advanceTimersByTime(1500));
    expect(video().currentTime).toBeCloseTo(0.1 + SEEK_PAST_S, 9);
    expect(play).toHaveBeenCalledTimes(1);
    // Paused by the bowler: it stays where it is.
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    present(2.9);
    act(() => vi.advanceTimersByTime(3000));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("goes where the slider is dragged, paused, and changes speed", () => {
    renderReplay();
    // Dropped between two frames: the nearer one, never a time between them.
    fireEvent.change(screen.getByRole("slider", { name: "Where in the shot" }), { target: { value: "1.3" } });
    expect(video().currentTime).toBeCloseTo(1.5 + SEEK_PAST_S, 9);
    expect(pause).toHaveBeenCalled();
    expect(shown("arrows")).toBe(true);
    expect(shown("breakpoint")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "0.25×" }));
    expect(video().playbackRate).toBe(0.25);
    // Play from there.
    play.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(play).toHaveBeenCalled();
    expect(video().currentTime).toBeCloseTo(1.5 + SEEK_PAST_S, 9);
  });

  it("with reduced motion, waits on the last frame with every reading up, and plays once when asked", () => {
    reduce = true;
    vi.useFakeTimers();
    renderReplay();
    expect(play).not.toHaveBeenCalled();
    expect(video().currentTime).toBeCloseTo(2.9 + SEEK_PAST_S, 9);
    for (const key of ["laydown", "arrows", "breakpoint", "pins"]) expect(shown(key)).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Play again" }));
    expect(video().currentTime).toBeCloseTo(0.1 + SEEK_PAST_S, 9);
    expect(play).toHaveBeenCalledTimes(1);
    present(2.9);
    act(() => vi.advanceTimersByTime(5000));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("draws the picture and its overlay for a frame as the browser hands it over, before it is painted", () => {
    renderReplay();
    let during: ReturnType<typeof ball> = null;
    let hidden = true;
    act(() => {
      const cbs = frameCallbacks;
      frameCallbacks = [];
      for (const cb of cbs) cb(0, { mediaTime: 1 });
      // Still inside the frame's callback: what the screen is painted with next.
      during = ball();
      hidden = pictureCanvas().hidden;
    });
    expect(hidden).toBe(false);
    expect(during!.x).toBeCloseTo(150.25, 6);
    // The overlay's moving parts are the canvas's alone; the markers stay over it.
    expect(screen.queryByTestId("replay-ball")).toBeNull();
    expect(screen.getByTestId("replay-mark-laydown")).toBeTruthy();
  });

  it("shows the video's picture on its own canvas, at the screen's density, with the video playing on under it", () => {
    vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2);
    renderReplay();
    present(1);
    expect(onCanvas()).toBe(true);
    expect([pictureCanvas().width, pictureCanvas().height]).toEqual([600, 800]);
    // The picture the copy holds, the whole video in the 300 by 400 box.
    const image = fakes.get(pictureCanvas())!.ops.find((o) => o[0] === "drawImage")!;
    expect(image.slice(2)).toEqual([0, 0, 600, 800, 0, 0, 300, 400]);
    expect(video()).toBeVisible();
    expect(video().paused).toBe(false);
  });

  it("after a seek, shows the frame the time falls in, not the nearest one after it", () => {
    renderReplay();
    act(() => {
      video().currentTime = 1.4;
    });
    // 1.4 is in the frame at 1 (the next starts at 1.5): its ring, not the next frame's none.
    expect(ball()!.x).toBeCloseTo(150.25, 6);
  });

  it("back from the background, loads the video afresh and opens it paused on the frame it was on", () => {
    const loads = vi.fn(function (this: HTMLMediaElement) {
      // As a browser does: the video is loaded again from its source, and says so.
      this.dispatchEvent(new Event("loadedmetadata"));
    });
    Object.defineProperty(HTMLMediaElement.prototype, "load", { configurable: true, value: loads });
    let state: DocumentVisibilityState = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => state);
    renderReplay();
    play.mockClear();
    act(() => {
      fireEvent.loadedMetadata(video());
    });
    expect(play).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByRole("slider", { name: "Where in the shot" }), { target: { value: "1.4" } });
    play.mockClear();
    loads.mockClear();
    act(() => {
      state = "hidden";
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(video().paused).toBe(true);
    expect(loads).not.toHaveBeenCalled();
    act(() => {
      // The phone hands the video back a little off the frame it was paused on, and says nothing.
      media.time.set(video(), 1.47);
      state = "visible";
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(loads).toHaveBeenCalledTimes(1);
    expect(play).not.toHaveBeenCalled();
    expect(video().paused).toBe(true);
    expect(video().currentTime).toBeCloseTo(1 + SEEK_PAST_S, 9);
    expect(ball()!.x).toBeCloseTo(150.25, 6);
    // A second return, never having gone, loads nothing.
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(loads).toHaveBeenCalledTimes(1);
  });

  it("where no canvas can be had, the video shows itself with the whole overlay over it", () => {
    canvas = "none";
    renderReplay();
    present(1);
    expect(onCanvas()).toBe(false);
    expect(Number(screen.getByTestId("replay-ball").getAttribute("cx"))).toBeCloseTo(150.25, 6);
    expect(screen.getByTestId("replay-trail")).toBeTruthy();
  });

  it("goes back to the video and its overlay for good where its own canvas will not draw", () => {
    canvas = "noDisplay";
    renderReplay();
    present(1);
    expect(onCanvas()).toBe(false);
    expect(screen.getByTestId("replay-ball")).toBeTruthy();
    canvas = "ok";
    present(1.5);
    expect(onCanvas()).toBe(false);
  });

  it("without frame callbacks, draws a frame each refresh the clock has moved on", () => {
    Object.defineProperty(HTMLVideoElement.prototype, "requestVideoFrameCallback", { configurable: true, value: undefined });
    const refreshes: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => refreshes.push(cb));
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    renderReplay();
    const refresh = () => act(() => refreshes.splice(0).forEach((cb) => cb(0)));
    const images = () => fakes.get(pictureCanvas())?.ops.filter((o) => o[0] === "drawImage").length ?? 0;
    media.time.set(video(), 1.02);
    refresh();
    expect(onCanvas()).toBe(true);
    expect(ball()!.x).toBeCloseTo(150.25, 6);
    const drawn = images();
    // The same time: nothing new to draw.
    refresh();
    expect(images()).toBe(drawn);
    media.time.set(video(), 2.92);
    refresh();
    expect(images()).toBeGreaterThan(drawn);
    expect(pause).toHaveBeenCalled();
    expect(refreshes).toHaveLength(0);
  });

  it("says so when the video will not play here", () => {
    const { onUnplayable } = renderReplay();
    fireEvent.error(video());
    expect(onUnplayable).toHaveBeenCalled();
  });
});

describe("ShotReplay, by the picture", () => {
  /** A scene the camera pans across, 12 of a 240 wide picture's pixels a frame, light at (x, y) of a picture `w` wide. */
  const light = (x: number, y: number, w: number, frame: number) => {
    const u = (x * 240) / w + 12 * frame;
    const v = (y * 240) / w;
    return 120 + 50 * Math.sin(u / 9) * Math.cos(v / 13) + 30 * Math.sin((u + 2 * v) / 23) + 25 * Math.cos((3 * u - v) / 31);
  };
  const grayOf = (w: number, h: number, frame: number) => Uint8ClampedArray.from({ length: w * h }, (_, i) => light((i % w) + 0.5, Math.floor(i / w) + 0.5, w, frame));
  const pic = REPLAY.picture;
  const PRINTED: Replay = { ...REPLAY, prints: framePrints(REPLAY.times.map((_, i) => grayOf(pic.width, pic.height, i)), pic.width, pic.height) };
  /** The screen's picture of a frame, in color, made once. */
  const made = new Map<string, Uint8ClampedArray>();
  const colorOf = (w: number, h: number, frame: number) => {
    const key = `${w} ${h} ${frame}`;
    if (!made.has(key)) {
      const g = grayOf(w, h, frame);
      const data = new Uint8ClampedArray(4 * w * h);
      for (let i = 0; i < g.length; i++) data.set([g[i], g[i] * 0.9, g[i] * 0.8, 255], 4 * i);
      made.set(key, data);
    }
    return made.get(key)!;
  };
  const plain = pictureOf;

  beforeEach(() => {
    pictureOf = colorOf;
  });
  afterEach(() => {
    pictureOf = plain;
  });

  it("draws the overlay of the frame on the screen, where the browser's time names the one before", () => {
    renderReplay(vi.fn(), PRINTED);
    // The clock says the frame at 0.5 (the ball at y 590); the picture is the frame at 1 (the ball at y 500).
    showing = 2;
    present(0.5);
    expect(lastPaint().frame).toBe(2);
    expect(ball()!.y).toBeCloseTo(250.25, 6);
    // And paused, after a seek.
    act(() => {
      video().currentTime = 0.5 + SEEK_PAST_S;
    });
    expect(ball()!.y).toBeCloseTo(250.25, 6);
  });

  it("shows the picture it printed, with that picture's overlay, though the video moves on between two reads of it", () => {
    renderReplay(vi.fn(), PRINTED);
    // A callback heard late: the frame at 1 on the screen, and the next one up the moment it has been read.
    showing = 2;
    afterDraw = () => (showing = 3);
    present(0.5);
    const paint = lastPaint();
    expect(paint.frame).toBe(2);
    expect(paint.strokes.find((s) => s.style === RING)!.arcs[0].y).toBeCloseTo(250.25, 6);
  });

  it("goes by the time, over the video, where the picture cannot be read back", () => {
    canvas = "tainted";
    renderReplay(vi.fn(), PRINTED);
    showing = 2;
    present(0.5);
    expect(onCanvas()).toBe(false);
    expect(ball()!.y).toBeCloseTo(295.25, 6);
  });
});
