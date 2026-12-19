import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentProps } from "react";
import type { ShotFound } from "../lib/shotTrack/shotStart";
import type { LanesFound } from "../lib/shotTrack/laneFind";
import type { TraceInput, TraceOutput } from "../lib/shotTrack/pipeline";
import type { Notes } from "../lib/shotTrack/notes";
import type { ReadingShot } from "../lib/shotTrack/readingFrame";
import type { GrayFrame, Mat3, TrackError, TrackResult } from "../lib/shotTrack/types";
import { PRO_OPEN, type ProAccess } from "../lib/pro";
import { ProAccessContext } from "../lib/useProAccess";
import type { FindMessage, SearchRequest } from "../shotTracer/protocol";
import { WorkerCrash } from "../shotTracer/pool";
import { SEEK_PARTS } from "../shotTracer/readShot";
import { ShotTracerView } from "./ShotTracerView";

const readVideoFrames = vi.hoisted(() => vi.fn());
const scanVideo = vi.hoisted(() => vi.fn());
vi.mock("../shotTracer/videoFrames", () => ({ readVideoFrames, scanVideo }));
/** The iPhone app's own camera (`nativeCamera.ts`): none unless a test gives one, as on the web. */
const nativeCamera = vi.hoisted(() => ({ plugin: null as null | { available: () => Promise<{ available: boolean }>; record: ReturnType<typeof vi.fn> } }));
vi.mock("../lib/nativeCamera", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/nativeCamera")>()),
  loadCamera: () => Promise.resolve(nativeCamera.plugin),
  recordedFile: (path: string) => Promise.resolve(new File(["x"], path, { type: "video/quicktime" }))
}));
/** The file's sample table (`readVideoTrack`): by default the file cannot be read, as the test's stand-in file cannot. */
const track = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("../lib/shotTrack/mp4", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/shotTrack/mp4")>()),
  readVideoTrack: track.read
}));
/** The search for the ball in a part's frames (`findBall`): not seen unless a test says. */
const NOT_SEEN = { seen: null, earlier: null, candidates: 0, why: "no candidates" };
const ballSearch = vi.hoisted(() => vi.fn());
vi.mock("../lib/shotTrack/ballFind", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/shotTrack/ballFind")>()),
  findBall: ballSearch
}));

/** The pool's lane searches and traces, each answered by the test, and the pools made. */
const pooled = vi.hoisted(() => ({
  pools: [] as { size: number; terminated: boolean }[],
  finds: [] as { frames: GrayFrame[]; resolve: (v: unknown) => void; reject: (e: Error) => void }[],
  traces: [] as { frames: GrayFrame[]; input: Omit<TraceInput, "source">; resolve: (v: unknown) => void; reject: (e: Error) => void }[]
}));
/** The search on the screen's own thread (`ShotSearch`), when its worker fails: the frames it was given, and its answer. */
const mainSearch = vi.hoisted(() => ({ pushed: [] as { t: number; data: Uint8ClampedArray }[], answer: null as unknown }));
vi.mock("../lib/shotTrack/shotStart", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/shotTrack/shotStart")>()),
  ShotSearch: class {
    push(f: { t: number; data: Uint8ClampedArray }) {
      mainSearch.pushed.push(f);
    }
    finish() {
      return mainSearch.answer;
    }
  }
}));
vi.mock("../shotTracer/pool", () => ({
  WorkerCrash: class extends Error {},
  Pool: class {
    terminated = false;
    constructor(readonly size: number) {
      pooled.pools.push(this);
    }
    terminate() {
      this.terminated = true;
    }
  },
  findInPool: (_pool: unknown, frames: GrayFrame[]) => new Promise((resolve, reject) => pooled.finds.push({ frames, resolve, reject })),
  traceInPool: (_pool: unknown, frames: GrayFrame[], input: Omit<TraceInput, "source">) =>
    new Promise((resolve, reject) => pooled.traces.push({ frames, input, resolve, reject }))
}));

/**
 * A stand-in for the search worker: it records what it was sent and is
 * answered by the test. `mode`: says it is ready once started (as the real
 * one does), fails to load (an error event Safari leaves empty), never says
 * anything, or throws on its first frame.
 */
class FakeWorker {
  static all: FakeWorker[] = [];
  static mode: "ready" | "load" | "silent" | "throw" = "ready";
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  posted: unknown[] = [];
  terminated = false;
  constructor() {
    FakeWorker.all.push(this);
    const mode = FakeWorker.mode;
    setTimeout(() => {
      if (mode === "ready" || mode === "throw") this.onmessage?.({ data: { kind: "ready" } } as MessageEvent);
      if (mode === "load") this.onerror?.({ message: "", filename: "", lineno: 0, colno: 0 });
    }, 0);
  }
  postMessage(m: unknown) {
    this.posted.push(m);
    if (FakeWorker.mode === "throw" && (m as SearchRequest).kind === "frame" && this.posted.length === 1) {
      setTimeout(() => this.onmessage?.({ data: { kind: "error", message: "boom", at: "push@search.worker.js:1:2" } } as MessageEvent), 0);
    }
  }
  terminate() {
    this.terminated = true;
  }
  reply(data: unknown) {
    act(() => this.onmessage?.({ data } as MessageEvent));
  }
}

const searcher = (): FakeWorker | undefined => FakeWorker.all[FakeWorker.all.length - 1];
/** The latest lane search, answered as the finder would (`LanesFound`), or failed. */
const find = () => {
  const f = pooled.finds[pooled.finds.length - 1];
  return f && { ...f, reply: (answer: LanesFound) => act(() => f.resolve(answer)), fail: () => act(() => f.reject(new Error("worker 0: failed"))) };
};
/** The latest trace, answered with its output, or failed. */
const trace = () => {
  const t = pooled.traces[pooled.traces.length - 1];
  return t && { ...t, reply: (out: TraceOutput) => act(() => t.resolve(out)), fail: () => act(() => t.reject(new Error("worker 1: failed"))) };
};
const pools = () => pooled.pools;

const W = 8;
const H = 6;
/** What the reader gives for a plan: a frame every `1 / fps` seconds of the stretch, with their own times. */
const fakeVideo = (plan: { from: number; to: number; fps: number }) => {
  const count = Math.max(0, Math.ceil((plan.to - plan.from) * plan.fps - 1e-9));
  return {
    width: W,
    height: H,
    gray: Array.from({ length: count }, () => new Uint8ClampedArray(W * H).fill(100)),
    times: Array.from({ length: count }, (_, i) => plan.from + i / plan.fps),
    src: 1 / plan.fps,
    step: 1 / plan.fps,
    missing: 0
  };
};
/** The plan of the `n`th read. */
const plan = (n: number) => readVideoFrames.mock.calls[n][2] as { from: number; to: number; fps: number; band: unknown; after?: { t: number; src: number } };

/** The first look: two small frames, then the video's size and length. */
function scanning(video: { width: number; height: number; duration: number }) {
  scanVideo.mockImplementation(async (_f: Blob, onFrame: (f: unknown) => void, onProgress: (x: number) => void) => {
    onFrame({ width: 4, height: 2, data: new Uint8ClampedArray(8), t: 0 });
    onProgress(0.5);
    onFrame({ width: 4, height: 2, data: new Uint8ClampedArray(8), t: 0.1 });
    return video;
  });
}

const SHOT: ShotFound = { start: 11.4, release: 12, pinHit: 14.6, confidence: 0.9, run: [{ t: 12, x: 0.5, y: 0.6 }] };

const I: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** The frames on a 0.15 s grid are searched (from 11.7 s, every 9th of 204): the search's frames 0 and 2 are the read's 6 and 24. */
const LANES = [
  { frame: 6, H: I, weight: 1, guess: false },
  { frame: 24, H: I, weight: 2, guess: false }
] satisfies (FindMessage & { frame: number })["lanes"];

/** The finder's answer: the lane found best on the search's third frame, on two frames in all. */
const found = (evidence: Partial<(FindMessage & { frame: number })["evidence"]> = {}): LanesFound => {
  const e = { guess: null, support: { left: 0.6, right: 0.6 }, pinsUsed: 3, camera: 22, ...evidence };
  const lane = (index: number) => ({ index, H: I, ...e });
  return {
    lanes: [{ found: lane(0), quality: 1 }, { found: lane(2), quality: 2 }],
    best: lane(2),
    camera: 22
  } as unknown as LanesFound;
};
/** The finder found no lane. */
const NONE: LanesFound = { lanes: [], best: null, camera: NaN };

const metric = (value: number | null) => ({ value, state: value === null ? ("not-seen" as const) : ("measured" as const) });
/** A traced shot, its lane mapping the picture's pixels as boards and feet. */
const TRACED: TrackResult = {
  ok: true,
  hand: "right",
  sightings: [],
  path: { kind: "hook", u0: 20, a: 0, s: 30, L: 20, k: 0 },
  from: 0,
  to: 60,
  rms: 0.2,
  metrics: {
    laydown: metric(23.8),
    touchdown: metric(23),
    touchdownFeet: metric(2),
    arrows: metric(16.9),
    breakpoint: metric(7.7),
    breakpointFeet: metric(43),
    pins: metric(16.7),
    speed: metric(15.3),
    launchSpeed: metric(17.4),
    entrySpeed: metric(14.6)
  } as TrackResult["metrics"],
  motion: { v0: 0, w: 20, d: 0 },
  touchdownFrame: null,
  pinFrame: null
};
/** The tracer's output: `result`, the calibration frame's mapping, and what it learned of the lane. */
interface Evidence {
  kept: number;
  dropped: number;
  /** Of `dropped`, not the traced lane at all. */
  elsewhere?: number;
  pinCheck: number | null;
  /** Pins the check found: one unless given (none without a `pinCheck`). */
  pins?: number;
}
const out = (result: TrackResult | TrackError, evidence?: Evidence, H0: Mat3 | null = [0.2, 0, 0, 0, -0.08, 5.5, 0, 0, 1]) =>
  ({
    result,
    debug: {
      H0,
      lanes: evidence && { kept: Array(evidence.kept).fill({}), dropped: Array(evidence.dropped).fill({}), elsewhere: Array(evidence.elsewhere ?? 0).fill({}), checks: [] },
      calibration: evidence && { pinError: evidence.pinCheck, pins: Array(evidence.pins ?? (evidence.pinCheck === null ? 0 : 1)).fill({}) }
    }
  }) as unknown as TraceOutput;
const done = (evidence?: Evidence) => out(TRACED, evidence);

/** Picks a video; with the diagnostics on unless `diagnostics` says not, as most of these read them. */
/** Pro as the screen sees it: open, unless a test locks it. */
let pro: ProAccess = PRO_OPEN;
const LOCKED: ProAccess = { locked: true, appStoreUrl: "https://apps.apple.com/app/id1" };

/** Set to open the screen from a shot, as the scorer does (ADR-285). */
let useForShot: ComponentProps<typeof ShotTracerView>["onUse"];

function pickFile(diagnostics = true) {
  const view = render(
    <ProAccessContext.Provider value={pro}>
      <ShotTracerView handedness="right" onBack={vi.fn()} diagnostics={diagnostics} onUse={useForShot} />
    </ProAccessContext.Provider>
  );
  const input = document.querySelectorAll<HTMLInputElement>('input[type="file"]')[1];
  fireEvent.change(input, { target: { files: [new File(["x"], "shot.mp4", { type: "video/mp4" })] } });
  return view;
}

/** Picks a video and answers the search with `shot`. */
async function searchFinds(shot: ShotFound | null, diagnostics = true) {
  pickFile(diagnostics);
  await waitFor(() => expect(searcher()?.posted.some((m) => (m as SearchRequest).kind === "done")).toBe(true));
  searcher()!.reply({ kind: "found", found: shot });
}

/** Whether the lane search `k` is on a part read to look for the lane or the ball (1.6 s), not on the whole read. */
const onPart = (k: number) => {
  const fr = pooled.finds[k].frames;
  return fr.length > 0 && fr[fr.length - 1].t - fr[0].t < 1.65;
};

/** The latest read's plan. */
const lastPlan = () => plan(readVideoFrames.mock.calls.length - 1);

/**
 * Answers "no lane" to the lane search on each part read to look for it
 * (`readShot`, after a first part with none) while `more` holds, from search
 * `k` on: until the whole read's search (not a part's), or the screen ends.
 */
async function noLaneInParts(k: number, more: () => boolean = () => true) {
  for (; ; k++) {
    await waitFor(() => expect(pooled.finds.length > k || !!screen.queryByRole("alert")).toBe(true));
    if (screen.queryByRole("alert") || !onPart(k) || !more()) return;
    find()!.reply(NONE);
  }
}

/**
 * The lane looked for on the read's first part, to say where the shot ends:
 * answered, and the rest read. With no lane there, the other parts the lane
 * is then looked for in (`readShot`) show none either.
 */
async function firstFind(answer: LanesFound = NONE) {
  await waitFor(() => expect(find()).toBeTruthy());
  find()!.reply(answer);
  for (let k = 1; ; k++) {
    await waitFor(() => expect(pooled.finds.length).toBeGreaterThan(k));
    if (answer.best || !onPart(k)) return;
    find()!.reply(NONE);
  }
}

/**
 * Answers the lane search on each part the ball is then looked for in with
 * `answer`, until the screen says how it ended; how many parts were read.
 */
async function answerParts(answer: LanesFound): Promise<number> {
  let answered = 1;
  for (;;) {
    await waitFor(() => expect(pooled.finds.length > answered || !!screen.queryByRole("alert")).toBe(true));
    if (screen.queryByRole("alert")) return answered;
    find()!.reply(answer);
    answered++;
  }
}

/** Picks a video, the shot is found, the video read and the lane search started. */
async function chooseVideo(diagnostics = true) {
  await searchFinds(SHOT, diagnostics);
  await firstFind();
}

describe("ShotTracerView", () => {
  beforeEach(() => {
    nativeCamera.plugin = null;
    pro = PRO_OPEN;
    useForShot = undefined;
    localStorage.clear();
    FakeWorker.all = [];
    FakeWorker.mode = "ready";
    mainSearch.pushed.length = 0;
    // jsdom plays no video: the replay's element is loaded and let go as a browser's would be, silently.
    Object.defineProperty(HTMLMediaElement.prototype, "load", { configurable: true, value: () => {} });
    mainSearch.answer = SHOT;
    pooled.pools.length = 0;
    pooled.finds.length = 0;
    pooled.traces.length = 0;
    vi.stubGlobal("Worker", FakeWorker);
    // jsdom draws nothing; the picture's effect only needs a null context.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.spyOn(console, "info").mockImplementation(() => {});
    track.read.mockReset();
    track.read.mockRejectedValue(new Error("not an mp4"));
    readVideoFrames.mockReset();
    readVideoFrames.mockImplementation(async (_f: Blob, _p: unknown, p: { from: number; to: number; fps: number }) => fakeVideo(p));
    scanVideo.mockReset();
    scanning({ width: 1920, height: 1080, duration: 30 });
    ballSearch.mockReset();
    ballSearch.mockReturnValue(NOT_SEEN);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("opens on recording or choosing a video, and says nothing of lines to drag", () => {
    render(
      <ProAccessContext.Provider value={PRO_OPEN}>
        <ShotTracerView handedness="right" onBack={vi.fn()} />
      </ProAccessContext.Provider>
    );
    expect(screen.getByRole("button", { name: /Record a shot/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Choose a video/ })).toBeTruthy();
    expect(screen.getByText(/the shot is found in it/)).toBeTruthy();
    expect(screen.queryByText(/lines|drag|slide|move/i)).toBeNull();
    const inputs = document.querySelectorAll<HTMLInputElement>('input[type="file"]');
    expect(inputs).toHaveLength(2);
    expect(inputs[0].getAttribute("capture")).toBe("environment");
    expect(inputs[1].accept).toBe("video/*");
  });

  it("looks for the shot first, the small frames going to the search as they come", async () => {
    let finish!: (v: unknown) => void;
    scanVideo.mockImplementation(async (_f: Blob, onFrame: (f: unknown) => void, onProgress: (x: number) => void) => {
      onFrame({ width: 4, height: 2, data: new Uint8ClampedArray(8), t: 0.25 });
      onProgress(0.4);
      return new Promise((r) => (finish = r));
    });
    pickFile();
    expect(await screen.findByText("Looking for the shot…")).toBeTruthy();
    await waitFor(() => expect(searcher()?.posted).toHaveLength(1));
    expect(searcher()!.posted[0]).toMatchObject({ kind: "frame", width: 4, height: 2, t: 0.25 });
    expect(readVideoFrames).not.toHaveBeenCalled();
    await act(async () => finish({ width: 1920, height: 1080, duration: 30 }));
    await waitFor(() => expect(searcher()!.posted[searcher()!.posted.length - 1]).toEqual({ kind: "done" }));
  });

  it("reads from just before the shot it found to when the ball has left the deck, with no trim step", async () => {
    await searchFinds(SHOT);
    await waitFor(() => expect(find()).toBeTruthy());
    expect(readVideoFrames).toHaveBeenCalledTimes(1);
    // The first part, at 60 a second; a landscape video is read whole.
    expect(plan(0)).toMatchObject({ from: 11.6, fps: 60, band: null });
    expect(plan(0).to).toBeCloseTo(13.2, 9);
    expect(searcher()!.terminated).toBe(true);
    // The lane looked for on a few of its frames.
    expect(find()!.frames.length).toBeLessThanOrEqual(10);
    find()!.reply(NONE);
    // No lane there: other parts are looked at for it, each 1.6 s at 60 a second.
    await waitFor(() => expect(readVideoFrames).toHaveBeenCalledTimes(2));
    expect(plan(1).to - plan(1).from).toBeCloseTo(1.6, 9);
    expect(plan(1).fps).toBe(60);
    await noLaneInParts(1);
    // In none: the window ends where the pins were seen hit, and the rest is read to it.
    expect(lastPlan().from).toBeCloseTo(13.2, 9);
    expect(lastPlan().to).toBeCloseTo(14.6 + 0.4, 9);
    expect(lastPlan().fps).toBe(60);
    expect(lastPlan().after?.t).toBeCloseTo(11.6 + 95 / 60, 9);
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("traces the frames from the first part's start to the end, each with its own time", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    const t = trace()!.frames.map((f) => f.t);
    expect(t[0]).toBeCloseTo(11.6, 9);
    expect(t[t.length - 1]).toBeLessThan(15);
    expect(t.slice(1).every((x, i) => x > t[i])).toBe(true);
  });

  it("reads only the lane's band of a portrait video: the clips' own, then round where the run starts", async () => {
    scanning({ width: 1080, height: 1920, duration: 30 });
    await searchFinds({ ...SHOT, run: [{ t: 12, x: 0.5, y: 0.45 }] });
    await waitFor(() => expect(find()).toBeTruthy());
    expect(plan(0).band).toEqual({ top: 0.3, bottom: 0.72 });
    find()!.reply(NONE);
    // No lane in any part of the clips' band: the run's band next.
    await noLaneInParts(1, () => (lastPlan().band as { top: number }).top === 0.3);
    const band = lastPlan().band as { top: number; bottom: number };
    expect(band.top).toBeCloseTo(0.15, 9);
    expect(band.bottom).toBeCloseTo(0.59, 9);
  });

  it("reads the sample clips' band when the run's is much the same", async () => {
    scanning({ width: 1080, height: 1920, duration: 30 });
    await chooseVideo();
    expect(plan(0).band).toEqual({ top: 0.3, bottom: 0.72 });
  });

  it("reads a short video whole when no shot is found in it", async () => {
    scanning({ width: 1920, height: 1080, duration: 4.65 });
    await searchFinds(null);
    await waitFor(() => expect(find()).toBeTruthy());
    expect(readVideoFrames).toHaveBeenCalledTimes(1);
    expect(plan(0)).toMatchObject({ from: 0, to: 4.65 });
    // 4.65 s does not fit at 60: read at 30.
    expect(plan(0).fps).toBe(30);
  });

  it("says the shot couldn't be found when the first look only guessed and the lane shows no ball on it", async () => {
    await searchFinds({ ...SHOT, guessed: true });
    await waitFor(() => expect(find()).toBeTruthy());
    // The lane is found, but the run (one point) goes nowhere up it, and no ball is seen in the part.
    find()!.reply(found());
    // The video is then looked through a part at a time, the lane found on each and no ball seen.
    const parts = await answerParts(found());
    expect((await screen.findByRole("alert")).textContent).toBe("The shot couldn't be found in this video.");
    expect(parts).toBeGreaterThan(1);
    expect(readVideoFrames).toHaveBeenCalledTimes(parts);
    expect(readVideoFrames.mock.calls.length).toBeLessThanOrEqual(1 + SEEK_PARTS);
    expect(ballSearch).toHaveBeenCalledTimes(parts);
    expect(screen.getByTestId("tracer-details").textContent).toContain("looked again");
    expect(trace()).toBeUndefined();
  });

  it("shows under the details the first part's frame the lane was found on, with the lane drawn", async () => {
    await searchFinds({ ...SHOT, guessed: true });
    await waitFor(() => expect(find()).toBeTruthy());
    find()!.reply(found());
    await answerParts(found());
    await screen.findByRole("alert");
    const seen = screen.getByTestId("tracer-seen");
    // The look's frame, then the first part's best frame (the search's third, the read's 24th: 11.6 s + 24 / 60).
    expect(seen.querySelectorAll("canvas")).toHaveLength(2);
    expect(within(seen).getByText("0.1 s")).toBeTruthy();
    expect(within(seen).getByText("12 s")).toBeTruthy();
    expect(within(seen).getAllByTestId("lane-lines")).toHaveLength(1);
  });

  it("puts in the details what the first look wrote of the frames it was given", async () => {
    scanVideo.mockImplementation(async (_f: Blob, onFrame: (f: unknown) => void, _p: unknown, notes: Notes) => {
      notes.set("frame", "coded 1920x1088, display 1920x1080, visible 0,0 1920x1080, NV12, color bt709/bt709/bt709 full");
      notes.set("look", "2 of 2 grid frames, planes NV12 full 2");
      notes.set("look check", "#0 canvas diff 1.9, upside down 80.2 (turned 90 as the track says)");
      onFrame({ width: 4, height: 2, data: new Uint8ClampedArray(8), t: 0 });
      return { width: 1080, height: 1920, duration: 30 };
    });
    await searchFinds(null);
    const details = (await screen.findByTestId("tracer-details")).textContent!;
    expect(details).toContain("frame: coded 1920x1088, display 1920x1080, visible 0,0 1920x1080, NV12, color bt709/bt709/bt709 full");
    expect(details).toContain("look: 2 of 2 grid frames, planes NV12 full 2");
    expect(details).toContain("look check: #0 canvas diff 1.9, upside down 80.2 (turned 90 as the track says)");
  });

  it("says the shot couldn't be found in a long video, what to try, and offers another", async () => {
    await searchFinds(null);
    expect((await screen.findByRole("alert")).textContent).toBe("The shot couldn't be found in this video.");
    expect(screen.getByText(/Film from behind the bowler, with the whole lane in view from the foul line to the pins/)).toBeTruthy();
    expect(readVideoFrames).not.toHaveBeenCalled();
    // What the tracer did, for a screenshot from the phone.
    const details = screen.getByTestId("tracer-details").textContent!;
    expect(details).toMatch(/^Details: app: Headpin /);
    expect(details).toContain("search: no run found; read from nowhere s");
    expect(details).toMatch(/times: look [\d.]+, read 0\.0, lane 0\.0, trace 0\.0 s/);
    // And what it saw: the look's frame nearest a quarter, a half and three quarters (here the last of two), with no lane.
    const seen = screen.getByTestId("tracer-seen");
    expect(within(seen).getByText(/^What the tracer saw: the first look/)).toBeTruthy();
    expect(within(seen).getAllByText("0.1 s")).toHaveLength(1);
    expect(seen.querySelectorAll("canvas")).toHaveLength(1);
    expect(within(seen).queryByTestId("lane-lines")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Another video" }));
    expect(screen.getByRole("button", { name: /Choose a video/ })).toBeTruthy();
  });

  it("says a video is unreadable when the first look cannot read it, and what the reader said", async () => {
    scanVideo.mockRejectedValue(new Error("playback: no data after 10 s (WebCodecs codec hvc1.2.4.L150.B0 not supported)"));
    pickFile();
    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't be read/);
    // The reason under the sentence, not in it.
    expect(screen.getByText("Details: playback: no data after 10 s (WebCodecs codec hvc1.2.4.L150.B0 not supported)")).toBeTruthy();
    expect(readVideoFrames).not.toHaveBeenCalled();
  });

  it("says a video is unreadable when too little of it could be read, and how it was read", async () => {
    readVideoFrames.mockImplementation(async (_f: Blob, _p: unknown, p: { from: number; to: number; fps: number }) => ({ ...fakeVideo(p), gray: [], times: [], via: "WebCodecs vp09" }));
    await searchFinds(SHOT);
    expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't be read/);
    expect(screen.getByText("Details: only 0 frames read (WebCodecs vp09)")).toBeTruthy();
    expect(screen.getByTestId("tracer-details").textContent).toContain("search: release 12.00 s, pins 14.60 s, confidence 0.90, 1 run");
  });

  it("looks for the lane every 0.15 s of the video, in a pool of workers", async () => {
    await chooseVideo();
    expect(screen.getByText("Finding the lane…")).toBeTruthy();
    const { frames } = find()!;
    // 11.6 to 15.0 s at 60: 204 frames, of which those on a grid of 0.15 s from
    // the video's start (11.7 s on), every 9th, each with its own time.
    expect(frames.map((f) => Math.round((f.t - 11.6) * 60))).toEqual(Array.from({ length: 22 }, (_, i) => 6 + i * 9));
    expect(frames[0].data.byteLength).toBe(W * H);
    // In a pool of workers, one fewer than the cores reported, at most four.
    expect(pools()).toHaveLength(1);
    expect(pools()[0].size).toBe(Math.min(4, Math.max(1, navigator.hardwareConcurrency - 1)));
  });

  it("traces straight away with the found lanes", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(screen.getByText("Tracing the shot…")).toBeTruthy());
    const { input } = trace()!;
    expect(input.calibFrame).toBe(24);
    expect(input.lanes).toEqual(LANES);
    expect(input.hand).toBe("right");
    // The setting stands only where the video cannot tell whose hand it was.
    expect(input.handFromVideo).toBe(true);
  });

  it("shows the readings with the lane drawn on the picture, and no doubt when the lane is sure", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    act(() => trace()!.input.onProgress?.("ball", 0.5));
    trace()!.reply(done({ kept: 3, dropped: 1, pinCheck: 0.2 }));
    expect(await screen.findByText("Board 23.8")).toBeTruthy();
    expect(screen.getByText("Board 7.7 at 43 ft")).toBeTruthy();
    // The touchdown beside the laydown: where the ball first touches the lane.
    expect(screen.getByText("Touchdown")).toBeTruthy();
    expect(screen.getByText("Board 23 at 2 ft")).toBeTruthy();
    // Two speeds, at the foul line and at the pins, in place of one.
    expect(screen.getByText("Launch speed")).toBeTruthy();
    expect(screen.getByText("17.4 mph")).toBeTruthy();
    expect(screen.getByText("Entry speed")).toBeTruthy();
    expect(screen.getByText("14.6 mph")).toBeTruthy();
    expect(screen.queryByText("15.3 mph")).toBeNull();
    // Both edges, the foul line and the pin row, under the path.
    const lane = screen.getByTestId("lane-lines");
    expect(lane.querySelectorAll("line")).toHaveLength(4);
    // Then the ring on the foul line that marks the laydown, and the path from it.
    expect(lane.nextElementSibling?.tagName).toBe("circle");
    expect(lane.parentElement?.querySelector("polyline")).toBeTruthy();
    expect(screen.queryByText(/The lane may be off/)).toBeNull();
    expect(screen.getByRole("button", { name: "Another video" })).toBeTruthy();
    // How it was read and how long each stage took, for runs on a phone.
    expect(screen.getByText(/^Read by \?\. Looking [\d.]+ s, reading [\d.]+ s, lane [\d.]+ s, tracing [\d.]+ s\.$/)).toBeTruthy();
    expect(screen.getByTestId("tracer-details").textContent).toMatch(/lane: found on 2 of 22, best frame 24[\s\S]*trace: 0 sightings, 0\.0 to 60\.0 ft/);
  });

  it("plays the shot back over the video chosen in place of the picture, and shows the picture where the video won't play", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    const frames = trace()!.frames;
    // The ball rolling down the middle, seen on twenty frames from 4 ft.
    const sightings = frames.slice(20, 40).map((f, k) => ({ frame: 20 + k, t: f.t, cx: 4, cy: 3, r: 1, contact: { x: 4, y: 4 }, u: 20, v: 4 + 2 * k, weight: 1, airborne: false }));
    trace()!.reply(out({ ...TRACED, sightings, from: 4, to: 42, motion: { v0: 4 - 20 * frames[20].t, w: 20, d: 0 } }));
    expect(await screen.findByTestId("shot-replay")).toBeTruthy();
    expect(screen.queryByTestId("lane-lines")).toBeNull();
    expect(screen.getByRole("slider", { name: "Where in the shot" })).toBeTruthy();
    // The readings are listed under it as before.
    expect(screen.getByText("Board 23.8")).toBeTruthy();
    fireEvent.error(document.querySelector("video")!);
    expect(screen.queryByTestId("shot-replay")).toBeNull();
    expect(screen.getByTestId("lane-lines")).toBeTruthy();
  });

  /** A frame behind a reading: a 12 by 10 crop with the ball, the cross and the line drawn. */
  const part = (frame: number, t: number, feet: number | null = null) => ({
    frame, t, width: 12, height: 10, gray: new Uint8ClampedArray(120).fill(90), feet,
    disc: { cx: 6, cy: 5, r: 3 }, cross: { x: 6, y: 8 }, line: [{ x: 6, y: 0 }, { x: 6, y: 10 }] as [{ x: number; y: number }, { x: number; y: number }]
  });
  const SHOTS: ReadingShot[] = [
    { reading: "laydown", estimated: false, parts: [part(12, 0.4, 0)] },
    { reading: "breakpoint", estimated: true, parts: [part(62, 2.1, 40)] },
    { reading: "launchSpeed", estimated: false, parts: [part(13, 0.43, 1.1), part(30, 1, 14.5)] },
    { reading: "entrySpeed", estimated: true, parts: [part(70, 2.33, 45.5)] }
  ];

  /** The file shows a frame every 10 ms from 0 s: a frame's number is its time in centiseconds. */
  const centis = () => track.read.mockResolvedValue({ samples: Array.from({ length: 400 }, (_, i) => ({ t: i / 100 })) });

  async function resultWithShots(shots: ReadingShot[] | null = SHOTS) {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply({ ...done(), shots: shots ?? undefined });
    await screen.findByText("Board 23.8");
  }

  it("opens the frame a reading was taken on when its row is tapped, and only rows that have one are buttons", async () => {
    centis();
    await resultWithShots();
    expect(screen.getByRole("button", { name: "Laydown, show the frame" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Breakpoint, show the frame" })).toBeTruthy();
    // No frame behind the touchdown, arrows and pins: plain rows.
    for (const name of ["Touchdown", "Arrows", "At the pins"]) expect(screen.queryByRole("button", { name: `${name}, show the frame` })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Laydown, show the frame" }));
    const sheet = await screen.findByRole("dialog", { name: "Laydown" });
    // The reading, then the frame's number and time, with the ball, the cross and the board's line over it.
    expect(within(sheet).getByText("Board 23.8")).toBeTruthy();
    expect(within(sheet).getByText("Video frame 40 at 0.40 s")).toBeTruthy();
    expect(within(sheet).getByRole("img", { name: "Video frame 40 at 0.40 s" })).toBeTruthy();
    expect(within(sheet).getAllByTestId("reading-ball")).toHaveLength(1);
    expect(within(sheet).getAllByTestId("reading-cross")).toHaveLength(1);
    expect(within(sheet).getAllByTestId("reading-line")).toHaveLength(1);
    expect(within(sheet).getByText(/The ring is the ball, the cross is where the board is read/)).toBeTruthy();
    expect(within(sheet).queryByTestId("reading-estimated")).toBeNull();
  });

  it("closes the frame with its close button, Escape, or a tap outside", async () => {
    await resultWithShots();
    const open = () => fireEvent.click(screen.getByRole("button", { name: "Laydown, show the frame" }));
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    open();
    await screen.findByRole("dialog", { name: "Laydown" });
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    open();
    const sheet = await screen.findByRole("dialog", { name: "Laydown" });
    // The backdrop is the dialog's first child.
    fireEvent.click(sheet.firstElementChild!);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    // The result is as it was.
    expect(screen.getByText("Board 23.8")).toBeTruthy();
  });

  it("says an estimated reading is estimated, and why the picture is the nearest frame", async () => {
    await resultWithShots();
    fireEvent.click(screen.getByRole("button", { name: "Breakpoint, show the frame" }));
    const sheet = await screen.findByRole("dialog", { name: "Breakpoint" });
    expect(within(sheet).getByText("Board 7.7 at 43 ft")).toBeTruthy();
    expect(within(sheet).getByTestId("reading-estimated").textContent).toMatch(/Estimated: the ball wasn't seen at this spot/);
  });

  it("shows the spot alone, with no ring, for an estimated reading where the ball was not seen near it", async () => {
    await resultWithShots([{ reading: "arrows", estimated: true, parts: [{ ...part(40, 1.2, null), disc: null }] }]);
    fireEvent.click(screen.getByRole("button", { name: "Arrows, show the frame" }));
    const sheet = await screen.findByRole("dialog", { name: "Arrows" });
    expect(within(sheet).queryByTestId("reading-ball")).toBeNull();
    expect(within(sheet).getAllByTestId("reading-cross")).toHaveLength(1);
    expect(within(sheet).getAllByTestId("reading-line")).toHaveLength(1);
    expect(within(sheet).queryByText(/The ring is the ball/)).toBeNull();
    expect(within(sheet).getByText("The cross is where the board is read, and the line is that board.")).toBeTruthy();
    expect(within(sheet).getByTestId("reading-estimated").textContent).toMatch(/wasn't seen near this spot, so the cross is where the fitted path puts it on the frame it should be there/);
  });

  it("shows the first and the last frame of the stretch a speed was measured over", async () => {
    centis();
    await resultWithShots();
    fireEvent.click(screen.getByRole("button", { name: "Launch speed, show the frame" }));
    const sheet = await screen.findByRole("dialog", { name: "Launch speed" });
    expect(within(sheet).getByText("17.4 mph")).toBeTruthy();
    expect(within(sheet).getByText("First frame: video frame 43 at 0.43 s, 1.1 ft down the lane")).toBeTruthy();
    expect(within(sheet).getByText("Last frame: video frame 100 at 1.00 s, 14.5 ft down the lane")).toBeTruthy();
    expect(within(sheet).getAllByTestId("reading-ball")).toHaveLength(2);
    expect(within(sheet).getByText(/the line is the row where its distance is read/)).toBeTruthy();
    expect(within(sheet).queryByTestId("reading-estimated")).toBeNull();
  });

  it("shows one frame for a speed read over one, and says an estimated speed is", async () => {
    centis();
    await resultWithShots();
    fireEvent.click(screen.getByRole("button", { name: "Entry speed, show the frame" }));
    const sheet = await screen.findByRole("dialog", { name: "Entry speed" });
    expect(within(sheet).getAllByTestId("reading-ball")).toHaveLength(1);
    expect(within(sheet).getByText("Video frame 233 at 2.33 s")).toBeTruthy();
    expect(within(sheet).getByTestId("reading-estimated").textContent).toMatch(/seen over only part of this stretch/);
  });

  it("draws the ball alone for a frame with no lane mapping", async () => {
    await resultWithShots([{ reading: "laydown", estimated: false, parts: [{ ...part(12, 0.4, 0), cross: null, line: null }] }]);
    fireEvent.click(screen.getByRole("button", { name: "Laydown, show the frame" }));
    const sheet = await screen.findByRole("dialog", { name: "Laydown" });
    expect(within(sheet).getAllByTestId("reading-ball")).toHaveLength(1);
    expect(within(sheet).queryByTestId("reading-cross")).toBeNull();
    expect(within(sheet).queryByTestId("reading-line")).toBeNull();
  });

  it("counts a frame by the video's own step when the file's table can't be read", async () => {
    await resultWithShots();
    fireEvent.click(screen.getByRole("button", { name: "Laydown, show the frame" }));
    const sheet = await screen.findByRole("dialog", { name: "Laydown" });
    // The stand-in video steps 1/60 s: 0.4 s is its frame 24.
    expect(within(sheet).getByText("Video frame 24 at 0.40 s")).toBeTruthy();
  });

  it("makes no row a button when the trace kept no frames", async () => {
    await resultWithShots(null);
    expect(screen.queryByRole("button", { name: /show the frame/ })).toBeNull();
    // The values still line up: every row keeps the chevron's room.
    expect(screen.getByText("Board 23.8")).toBeTruthy();
  });

  it("says which hand the boards are counted from, from the video, with no switch", async () => {
    const pts = Array.from({ length: 12 }, (_, i) => ({ v: 1 + i, u: 24 + 0.2 * (1 + i), w: 1, t: 0.5 + i * 0.05 }));
    const readOff = {
      path: { kind: "hook" as const, u0: 24, a: 0.2, s: 50, L: 5, k: 0 }, seen: pts.map((p) => p.v), points: pts, touchdown: 1,
      motion: { v0: -10, w: 20, d: 0 }, tFirst: 0.5, tLast: 1.05, speedMeasured: false
    };
    const handFound = { hand: "left" as const, by: "video" as const, confidence: 1, cues: [{ name: "release" as const, vote: -1, boards: -12.3 }] };
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(out({ ...TRACED, hand: "left", readOff, handFound }));
    const hand = await screen.findByTestId("tracer-hand");
    expect(hand.textContent).toBe("Left-handed (from the video)");
    // The bowler is never asked: no switch on the result.
    expect(screen.queryByRole("button", { name: "Left-handed" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Right-handed" })).toBeNull();
    expect(screen.getByText("Board 23.8")).toBeTruthy();
    // The cues stay in the details.
    expect(screen.getByTestId("tracer-details").textContent).toMatch(/hand: left from the video, confidence 1\.00; release -12\.3 boards \(-1\.00\)/);
  });

  it("says in one line when the video showed no cue and the setting was used", async () => {
    const handFound = { hand: "right" as const, by: "setting" as const, confidence: 0, cues: [] };
    const readOff = { path: TRACED.path, seen: [1, 30], touchdown: 1, motion: TRACED.motion, tFirst: 0, tLast: 2, speedMeasured: false };
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(out({ ...TRACED, readOff, handFound }));
    expect((await screen.findByTestId("tracer-hand")).textContent).toBe("Hand not clear in the video: counted as right-handed, the app's setting");
    expect(screen.queryByRole("button", { name: "Left-handed" })).toBeNull();
  });

  it("says a left-handed setting the same way", async () => {
    const handFound = { hand: "left" as const, by: "setting" as const, confidence: 0, cues: [] };
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(out({ ...TRACED, hand: "left", handFound }));
    expect((await screen.findByTestId("tracer-hand")).textContent).toBe("Hand not clear in the video: counted as left-handed, the app's setting");
  });

  it("shows no hand line for a trace that did not read the hand", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(done());
    expect(await screen.findByText("Board 23.8")).toBeTruthy();
    expect(screen.queryByTestId("tracer-hand")).toBeNull();
  });

  it("says the lane may be off when the found lanes disagree, with nothing to move", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(done({ kept: 1, dropped: 19, pinCheck: null }));
    expect(await screen.findByText("The lane may be off. Check its lines on the picture.")).toBeTruthy();
    // The readings are still shown, not blocked.
    expect(screen.getByText("Board 23.8")).toBeTruthy();
    expect(screen.queryByText(/move/i)).toBeNull();
    expect(screen.getAllByRole("button").map((b) => b.textContent)).not.toContain("Move the lines and trace again");
  });

  it("does not doubt a lane the pins place for found lanes that were never on it (IMG_2986)", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(done({ kept: 5, dropped: 20, elsewhere: 18, pinCheck: 0.4, pins: 3 }));
    expect(await screen.findByText("Board 23.8")).toBeTruthy();
    expect(screen.queryByText("The lane may be off. Check its lines on the picture.")).toBeNull();
  });

  it("says the entry speed was not seen when the ball was not followed to the pins", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    const metrics = { ...TRACED.metrics, entrySpeed: { value: null, state: "missing" as const } };
    trace()!.reply(out({ ...TRACED, metrics }));
    const row = (await screen.findByText("Entry speed")).closest("div")!;
    expect(row.textContent).toContain("Not seen");
    expect(row.textContent).not.toContain("mph");
    expect(screen.getByText("17.4 mph")).toBeTruthy();
  });

  it("says the lane may be off when the finder guessed the foul line", async () => {
    await chooseVideo();
    find()!.reply(found({ guess: { foul: "typical-camera" } }));
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(done());
    expect(await screen.findByText(/The lane may be off/)).toBeTruthy();
  });

  it("says when the ball couldn't be followed, and what to try", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(out({ ok: false, failure: "ball-not-found", detail: "" }, undefined, null));
    expect((await screen.findByRole("alert")).textContent).toBe("The ball couldn't be followed down the lane.");
    expect(screen.getByText(/hold the phone still/)).toBeTruthy();
  });

  it("says when the camera moves too much, or the tracer could not work the lane out", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(out({ ok: false, failure: "too-shaky", detail: "" }, undefined, null));
    expect((await screen.findByRole("alert")).textContent).toBe("The camera moves too much to follow the lane.");
  });

  it("says the video couldn't be read when the tracer itself fails", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.fail();
    expect((await screen.findByRole("alert")).textContent).toBe("This video couldn't be read.");
  });

  it("says the lane couldn't be found, with no lines to drag, when the finder misses it", async () => {
    await chooseVideo();
    find()!.reply(NONE);
    expect((await screen.findByRole("alert")).textContent).toBe("The lane couldn't be found in this video.");
    expect(trace()).toBeUndefined();
    expect(screen.queryByRole("button", { name: /Trace the shot/ })).toBeNull();
    expect(screen.getByTestId("tracer-details").textContent).toContain("lane: not found on 204 frames");
  });

  it("goes to the run's band when no part of the clips' band holds a lane", async () => {
    scanning({ width: 1080, height: 1920, duration: 30 });
    await searchFinds({ ...SHOT, run: [{ t: 12, x: 0.5, y: 0.95 }] });
    await waitFor(() => expect(find()).toBeTruthy());
    find()!.reply(NONE);
    expect(plan(0).band).toEqual({ top: 0.3, bottom: 0.72 });
    // The first band's other parts, then the second band's first part.
    const inFirst = () => (lastPlan().band as { bottom: number }).bottom === 0.72;
    await noLaneInParts(1, inFirst);
    const second = readVideoFrames.mock.calls.length - 1;
    expect(second).toBeGreaterThan(1);
    expect((plan(second).band as { bottom: number }).bottom).toBe(1);
    expect(plan(second).fps).toBe(60);
    expect(plan(second).from).toBeCloseTo(11.6, 9);
    // The last band: its other parts, then on to the end, then the lane on the whole.
    const finds = pooled.finds.length;
    find()!.reply(NONE);
    await noLaneInParts(finds);
    expect(onPart(pooled.finds.length - 1)).toBe(false);
    find()!.reply(NONE);
    expect((await screen.findByRole("alert")).textContent).toBe("The lane couldn't be found in this video.");
  });

  it("reads on from the ball seen in the first part, with no other part read", async () => {
    // Seen crossing the foul line at 12.4 s at 24 ft/s.
    ballSearch.mockReturnValue({ seen: { foul: 12.4, speed: 24, sightings: [] }, earlier: null, candidates: 30, why: "30 sightings" });
    await searchFinds(SHOT);
    await waitFor(() => expect(find()).toBeTruthy());
    find()!.reply(found());
    await waitFor(() => expect(readVideoFrames).toHaveBeenCalledTimes(2));
    // The rest from the first part's end to the deck end at that speed.
    expect(plan(1).from).toBeCloseTo(13.2, 9);
    expect(plan(1).to).toBeGreaterThan(12.4 + 62 / 24);
    expect(ballSearch).toHaveBeenCalledTimes(1);
  });

  it("tries the next band when the lane is found on the first part but not on the whole read", async () => {
    ballSearch.mockReturnValue({ seen: { foul: 12.4, speed: 24, sightings: [] }, earlier: null, candidates: 30, why: "30 sightings" });
    scanning({ width: 1080, height: 1920, duration: 30 });
    await searchFinds({ ...SHOT, run: [{ t: 12, x: 0.5, y: 0.95 }] });
    await waitFor(() => expect(find()).toBeTruthy());
    find()!.reply(found());
    await waitFor(() => expect(pooled.finds).toHaveLength(2));
    find()!.fail();
    await waitFor(() => expect(readVideoFrames).toHaveBeenCalledTimes(3));
    expect(plan(0).band).toEqual({ top: 0.3, bottom: 0.72 });
    expect((plan(2).band as { bottom: number }).bottom).toBe(1);
  });

  it("says the video couldn't be read when the shot search never answers, rather than waiting for ever", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      pickFile();
      await waitFor(() => expect(searcher()?.posted.some((m) => (m as SearchRequest).kind === "done")).toBe(true));
      expect(screen.getByText("Looking for the shot…")).toBeTruthy();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(61_000);
      });
      expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't be read/);
      expect(searcher()!.terminated).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("ends a first look that stops giving frames on the error screen, saying what it last did", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      // A frame, then nothing, and never an end: a browser wait that never settles.
      scanVideo.mockImplementation((_f: Blob, onFrame: (f: unknown) => void, onProgress: (x: number) => void) => {
        onFrame({ width: 4, height: 2, data: new Uint8ClampedArray(8), t: 0.4 });
        onProgress(0.1);
        return new Promise(() => {});
      });
      pickFile();
      expect(await screen.findByText("Looking for the shot…")).toBeTruthy();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(89_000);
      });
      expect(screen.queryByRole("alert")).toBeNull();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2000);
      });
      expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't be read/);
      expect(screen.getAllByText(/the look at the video \(last: frame at 0\.40 s\) stalled: no answer in 90 s/).length).toBeGreaterThan(0);
      expect(readVideoFrames).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("ends a read that stops moving on the error screen, saying which read stalled", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      readVideoFrames.mockImplementation(() => new Promise(() => {}));
      await searchFinds(SHOT);
      expect(await screen.findByText("Reading the video…")).toBeTruthy();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(91_000);
      });
      expect((await screen.findByRole("alert")).textContent).toMatch(/couldn't be read/);
      expect(screen.getAllByText(/the read from [\d.]+ to [\d.]+ s \(last: nothing yet\) stalled: no answer in 90 s/).length).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("takes a lane search that never answers for a lane not found", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await searchFinds(SHOT);
      await waitFor(() => expect(find()).toBeTruthy());
      find()!.reply(NONE);
      await noLaneInParts(1);
      const stuck = pools()[pools().length - 1];
      await act(async () => {
        await vi.advanceTimersByTimeAsync(61_000);
      });
      expect((await screen.findByRole("alert")).textContent).toBe("The lane couldn't be found in this video.");
      expect(stuck.terminated).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops the lane search when the screen closes", async () => {
    const view = pickFile();
    await waitFor(() => expect(searcher()?.posted.some((m) => (m as SearchRequest).kind === "done")).toBe(true));
    searcher()!.reply({ kind: "found", found: SHOT });
    await waitFor(() => expect(find()).toBeTruthy());
    view.unmount();
    expect(pools()[0].terminated).toBe(true);
  });

  it("drops a search's late answer once another video is chosen", async () => {
    await searchFinds(null);
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Another video" }));
    const first = searcher()!;
    expect(first.terminated).toBe(true);
    first.reply({ kind: "found", found: SHOT });
    expect(readVideoFrames).not.toHaveBeenCalled();
  });
  /** The lane found, the shot traced: the details block of the result screen. */
  async function traceToEnd(): Promise<string> {
    await firstFind();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(done());
    expect(await screen.findByText("Board 23.8")).toBeTruthy();
    return screen.getByTestId("tracer-details").textContent!;
  }

  it("searches on the screen's own thread with the same frames when the search worker never loads, and says why", async () => {
    FakeWorker.mode = "load";
    pickFile();
    const details = await traceToEnd();
    // The frames the worker was sent, kept and searched here, in order.
    expect(mainSearch.pushed.map((f) => f.t)).toEqual([0, 0.1]);
    expect(mainSearch.pushed.every((f) => f.data.byteLength === 8)).toBe(true);
    expect(details).toMatch(
      /search worker: 2 frames sent; did not load: no message \(file none, line 0, column 0\), from \S*search\.worker\S*; the search ran on the main thread because the worker did not load/
    );
    expect(details).toContain("search: release 12.00 s, pins 14.60 s, confidence 0.90");
    expect(searcher()!.terminated).toBe(true);
  });

  it("searches on the screen's own thread when the search worker throws while working, and says what it threw", async () => {
    FakeWorker.mode = "throw";
    pickFile();
    const details = await traceToEnd();
    expect(mainSearch.pushed.map((f) => f.t)).toEqual([0, 0.1]);
    expect(details).toContain(
      "search worker: 2 frames sent; threw while working: boom; at push@search.worker.js:1:2; the search ran on the main thread because the worker threw"
    );
    expect(details).toContain("search: release 12.00 s");
  });

  it("searches on the screen's own thread when the search worker never says it is ready", async () => {
    FakeWorker.mode = "silent";
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      pickFile();
      await waitFor(() => expect(searcher()?.posted).toHaveLength(2));
      expect(find()).toBeUndefined();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_100);
      });
      const details = await traceToEnd();
      expect(mainSearch.pushed.map((f) => f.t)).toEqual([0, 0.1]);
      expect(details).toMatch(/search worker: 2 frames sent; never said it was ready in 5 s, from \S*search\.worker\S*; the search ran on the main thread because the worker never got ready/);
      expect(details).toContain("search: release 12.00 s");
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not search on the screen's own thread when the worker answers", async () => {
    await searchFinds(SHOT);
    await waitFor(() => expect(find()).toBeTruthy());
    expect(mainSearch.pushed).toHaveLength(0);
  });

  it("runs the lane search again on the screen's own thread when a pool worker fails while working", async () => {
    await searchFinds(SHOT);
    await waitFor(() => expect(find()).toBeTruthy());
    const first = pooled.finds[0];
    act(() => first.reject(new WorkerCrash("worker 0 threw while working: no message")));
    await waitFor(() => expect(pooled.finds).toHaveLength(2));
    // The same frames, in a pool of one on this thread; the broken pool stopped.
    expect(pooled.finds[1].frames.map((f) => f.t)).toEqual(first.frames.map((f) => f.t));
    expect(pools()).toHaveLength(2);
    expect(pools()[0].terminated).toBe(true);
    expect(pools()[1].size).toBe(1);
    find()!.reply(NONE);
    await noLaneInParts(2);
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    trace()!.reply(done());
    expect(await screen.findByText("Board 23.8")).toBeTruthy();
    expect(screen.getByTestId("tracer-details").textContent).toContain(
      "pool: worker 0 threw while working: no message; the lane search ran again on the main thread"
    );
  });

  it("runs the trace again on the screen's own thread when a pool worker fails while working", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    const first = pooled.traces[0];
    act(() => first.reject(new WorkerCrash("worker 1 threw while working: no message")));
    await waitFor(() => expect(pooled.traces).toHaveLength(2));
    expect(pooled.traces[1].frames.map((f) => f.t)).toEqual(first.frames.map((f) => f.t));
    expect(pooled.traces[1].input.calibFrame).toBe(24);
    expect(pools()[pools().length - 1].size).toBe(1);
    trace()!.reply(done());
    expect(await screen.findByText("Board 23.8")).toBeTruthy();
    expect(screen.getByTestId("tracer-details").textContent).toContain("pool: worker 1 threw while working: no message; the trace ran again on the main thread");
  });

  it("says the video couldn't be read when a pool worker fails after the frames went to it", async () => {
    await chooseVideo();
    find()!.reply(found());
    await waitFor(() => expect(trace()).toBeTruthy());
    const first = pooled.traces[0];
    // The last job moves the frames to its worker: the screen has them no more.
    for (const f of first.frames) structuredClone(f.data.buffer, { transfer: [f.data.buffer as ArrayBuffer] });
    act(() => first.reject(new WorkerCrash("worker 1 threw while working: no message")));
    expect((await screen.findByRole("alert")).textContent).toBe("This video couldn't be read.");
    expect(pooled.traces).toHaveLength(1);
    // The trace itself failed, not the video: the same one again, read from the start.
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Looking for the shot…")).toBeTruthy();
  });

  describe("with the diagnostics off, as every bowler has them", () => {
    it("shows the trace, a line of what it found and the readings, and nothing written for tuning", async () => {
      await chooseVideo(false);
      find()!.reply(found());
      await waitFor(() => expect(trace()).toBeTruthy());
      trace()!.reply(done({ kept: 3, dropped: 1, pinCheck: 0.2 }));
      expect(await screen.findByText("Board 23.8")).toBeTruthy();
      expect(screen.getByTestId("tracer-summary").textContent).toBe("Board 16.9 at the arrows. Broke on board 7.7 at 43 ft. 17.4 mph off the hand.");
      expect(screen.getByRole("button", { name: "Another video" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
      expect(screen.queryByText(/^Read by /)).toBeNull();
      expect(screen.queryByTestId("tracer-details")).toBeNull();
      expect(screen.queryByTestId("tracer-seen")).toBeNull();
    });

    it("says the shot wasn't found and what to try, without the details or the pictures", async () => {
      await searchFinds(null, false);
      expect((await screen.findByRole("alert")).textContent).toMatch(/shot couldn't be found/);
      expect(screen.getByText(/Film from behind the bowler/)).toBeTruthy();
      expect(screen.queryByTestId("tracer-details")).toBeNull();
      expect(screen.queryByTestId("tracer-seen")).toBeNull();
      // Nothing to gain from the same video again.
      expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    });

    it("says a video couldn't be read without the reader's words, and offers it again", async () => {
      scanVideo.mockRejectedValueOnce(new Error("playback: no data after 10 s (WebCodecs codec hvc1.2.4.L150.B0 not supported)"));
      pickFile(false);
      expect((await screen.findByRole("alert")).textContent).toBe("This video couldn't be read. Try it again, or choose another one.");
      expect(screen.queryByText(/^Details:/)).toBeNull();
      expect(screen.queryByTestId("tracer-details")).toBeNull();
      expect(scanVideo).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
      await waitFor(() => expect(scanVideo).toHaveBeenCalledTimes(2));
      expect(scanVideo.mock.calls[1][0]).toBe(scanVideo.mock.calls[0][0]);
    });

    it("offers the next shot straight to the camera, with Pro", async () => {
      await chooseVideo(false);
      find()!.reply(found());
      await waitFor(() => expect(trace()).toBeTruthy());
      trace()!.reply(done());
      await screen.findByText("Board 23.8");
      const clicked = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
      fireEvent.click(screen.getByRole("button", { name: "Record the next shot" }));
      expect(clicked).toHaveBeenCalledTimes(1);
      expect((clicked.mock.contexts[0] as HTMLInputElement).getAttribute("capture")).toBe("environment");
      expect(screen.getByRole("button", { name: /Choose a video/ })).toBeTruthy();
    });

    it("keeps the trace on the shot it was opened from, in place of the next shot", async () => {
      const kept = vi.fn();
      useForShot = kept;
      await chooseVideo(false);
      find()!.reply(found());
      await waitFor(() => expect(trace()).toBeTruthy());
      trace()!.reply(done());
      await screen.findByText("Board 23.8");
      expect(screen.queryByRole("button", { name: "Record the next shot" })).toBeNull();
      expect(screen.getByRole("button", { name: "Another video" })).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Use for this shot" }));
      expect(kept).toHaveBeenCalledTimes(1);
      const saved = kept.mock.calls[0][0];
      expect(saved.trace.v).toBe(1);
      expect(saved.trace.points.length).toBeGreaterThan(1);
      expect(Object.keys(saved.line).length).toBeGreaterThan(0);
    });

    it("gives a bowler without Pro one free trace, then offers Pro in place of the next", async () => {
      pro = LOCKED;
      render(
        <ProAccessContext.Provider value={pro}>
          <ShotTracerView handedness="right" onBack={vi.fn()} diagnostics={false} />
        </ProAccessContext.Provider>
      );
      expect(screen.getByText(/Your first trace is free/)).toBeTruthy();
      cleanup();
      await chooseVideo(false);
      find()!.reply(found());
      await waitFor(() => expect(trace()).toBeTruthy());
      trace()!.reply(done());
      expect(await screen.findByText("Board 23.8")).toBeTruthy();
      expect(localStorage.getItem("tracer-free-used")).toBe("1");
      expect(screen.getByText("That was your free trace. Trace every shot with Headpin Pro.")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Get the app" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Record the next shot" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Another video" })).toBeNull();
    });

    it("keeps the free trace when the trace fails", async () => {
      pro = LOCKED;
      await searchFinds(null, false);
      expect((await screen.findByRole("alert")).textContent).toMatch(/shot couldn't be found/);
      expect(localStorage.getItem("tracer-free-used")).toBeNull();
      expect(screen.getByRole("button", { name: "Another video" })).toBeTruthy();
    });

    it("opens on Pro once the free trace is spent", () => {
      localStorage.setItem("tracer-free-used", "1");
      render(
        <ProAccessContext.Provider value={LOCKED}>
          <ShotTracerView handedness="right" onBack={vi.fn()} diagnostics={false} />
        </ProAccessContext.Provider>
      );
      expect(screen.getByText(/The shot tracer comes with Headpin Pro/)).toBeTruthy();
      expect(screen.getByRole("button", { name: "Get the app" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: /Record a shot/ })).toBeNull();
    });

    it("films with the app's own camera where there is one, reading only the band its outline is drawn over", async () => {
      const record = vi.fn().mockResolvedValue({ path: "file:///tmp/shot-1.mov", width: 1080, height: 1920, fps: 60, duration: 6 });
      nativeCamera.plugin = { available: () => Promise.resolve({ available: true }), record };
      scanning({ width: 1080, height: 1920, duration: 6 });
      const clicked = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
      render(
        <ProAccessContext.Provider value={PRO_OPEN}>
          <ShotTracerView handedness="right" onBack={vi.fn()} diagnostics={false} />
        </ProAccessContext.Provider>
      );
      // The camera is asked for as the screen opens; until it answers, the button would use the system camera.
      await act(async () => {});
      fireEvent.click(screen.getByRole("button", { name: /Record a shot/ }));
      await waitFor(() => expect(record).toHaveBeenCalledTimes(1));
      expect(clicked).not.toHaveBeenCalled();
      expect(record.mock.calls[0][0].strings.lineUp).toMatch(/Line the lane up with the outline/);
      expect(await screen.findByText("Looking for the shot…")).toBeTruthy();
      expect((scanVideo.mock.calls[0][0] as File).name).toBe("file:///tmp/shot-1.mov");
      await waitFor(() => expect(searcher()?.posted.some((m) => (m as SearchRequest).kind === "done")).toBe(true));
      searcher()!.reply({ kind: "found", found: SHOT });
      await waitFor(() => expect(readVideoFrames).toHaveBeenCalled());
      expect(readVideoFrames.mock.calls[0][2].band).toEqual({ top: 0.3, bottom: 0.72 });
    });

    it("says so when the camera is not allowed, and leaves choosing a video", async () => {
      const record = vi.fn().mockRejectedValue(Object.assign(new Error("The camera is not allowed"), { code: "denied" }));
      nativeCamera.plugin = { available: () => Promise.resolve({ available: true }), record };
      render(
        <ProAccessContext.Provider value={PRO_OPEN}>
          <ShotTracerView handedness="right" onBack={vi.fn()} diagnostics={false} />
        </ProAccessContext.Provider>
      );
      await act(async () => {});
      fireEvent.click(screen.getByRole("button", { name: /Record a shot/ }));
      expect((await screen.findByRole("alert")).textContent).toMatch(/isn't allowed to use the camera/);
      expect(screen.getByRole("button", { name: /Choose a video/ })).toBeTruthy();
    });

    it("stays put when the camera is cancelled", async () => {
      const record = vi.fn().mockResolvedValue({ cancelled: true });
      nativeCamera.plugin = { available: () => Promise.resolve({ available: true }), record };
      render(
        <ProAccessContext.Provider value={PRO_OPEN}>
          <ShotTracerView handedness="right" onBack={vi.fn()} diagnostics={false} />
        </ProAccessContext.Provider>
      );
      await act(async () => {});
      fireEvent.click(screen.getByRole("button", { name: /Record a shot/ }));
      await waitFor(() => expect(record).toHaveBeenCalledTimes(1));
      expect(scanVideo).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: /Record a shot/ })).toBeTruthy();
    });

    it("asks to keep the app open while it works", async () => {
      pickFile(false);
      expect(await screen.findByText("This takes a few seconds. Keep Headpin open until it's done.")).toBeTruthy();
    });
  });
});
