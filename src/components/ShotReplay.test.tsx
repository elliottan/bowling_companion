import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEEK_PAST_S, type Replay } from "../lib/shotTrack/replay";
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
  end: 2.9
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

let reduce = false;
const realMatchMedia = window.matchMedia;

beforeEach(() => {
  frameCallbacks = [];
  reduce = false;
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

function renderReplay(onUnplayable = vi.fn()) {
  const view = render(<ShotReplay src={new Blob(["x"], { type: "video/mp4" })} replay={REPLAY} H0={H} onUnplayable={onUnplayable} />);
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
    expect(screen.queryByTestId("replay-trail")).toBeNull();
    expect(shown("laydown")).toBe(false);
    present(1);
    // The path from the foul line to the ball: the laydown up, the arrows not yet.
    const trail = screen.getByTestId("replay-trail").querySelector("polyline")!;
    const points = trail.getAttribute("points")!.split(" ");
    expect(points.length).toBe(11);
    expect(shown("laydown")).toBe(true);
    expect(shown("arrows")).toBe(false);
    expect(screen.getByTestId("replay-label-laydown")).toHaveTextContent("Laydown 20");
    expect(screen.getByTestId("replay-label-arrows")).toHaveClass("opacity-0");
    // The ball's ring on the frame it was seen on, the lane half the size on the screen.
    const ball = screen.getByTestId("replay-ball");
    expect(Number(ball.getAttribute("cx"))).toBeCloseTo(150.25, 6);
    expect(Number(ball.getAttribute("r"))).toBeCloseTo(4.5, 6);
    present(2.6);
    for (const key of ["laydown", "arrows", "breakpoint", "pins"]) expect(shown(key)).toBe(true);
    expect(screen.getByTestId("replay-label-breakpoint")).toHaveTextContent("Breakpoint 11 at 40 ft");
    expect(screen.getByTestId("replay-label-pins")).toHaveTextContent("Pins 23");
    expect(screen.getByTestId("replay-label-launchSpeed")).toHaveTextContent("Launch 16.8 mph");
    expect(screen.queryByTestId("replay-ball")).toBeNull();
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

  it("draws the overlay for a frame as the browser hands it over, before it is painted", () => {
    renderReplay();
    const cx = () => Number(screen.queryByTestId("replay-ball")?.getAttribute("cx"));
    let during = NaN;
    act(() => {
      const cbs = frameCallbacks;
      frameCallbacks = [];
      for (const cb of cbs) cb(0, { mediaTime: 1 });
      // Still inside the frame's callback: what the screen is painted with next.
      during = cx();
    });
    expect(during).toBeCloseTo(150.25, 6);
  });

  it("after a seek, shows the frame the time falls in, not the nearest one after it", () => {
    renderReplay();
    act(() => {
      video().currentTime = 1.4;
    });
    // 1.4 is in the frame at 1 (the next starts at 1.5): its ring, not the next frame's none.
    expect(Number(screen.getByTestId("replay-ball").getAttribute("cx"))).toBeCloseTo(150.25, 6);
  });

  it("says so when the video will not play here", () => {
    const { onUnplayable } = renderReplay();
    fireEvent.error(video());
    expect(onUnplayable).toHaveBeenCalled();
  });
});
