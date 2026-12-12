import { t } from "@lingui/core/macro";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { formatNumber } from "../lib/format";
import { FrameSync, Pacer, PrintCanvas } from "../lib/shotTrack/frameSync";
import { labelSide, markShown, placeLabels, replayView, seekTime, shownTime, uOnTrack, type Replay, type ReplayMark } from "../lib/shotTrack/replay";
import { FrameGrab, LINE, PICTURE_CANVAS, RING, TRAIL, paintReplay, picturePart, replayScene, rowsToCopy, type GrabSurface } from "../lib/shotTrack/replayCanvas";
import type { Mat3 } from "../lib/shotTrack/types";
import { IconButton } from "./ui/IconButton";
import { SegmentedControl } from "./ui/SegmentedControl";

// What the replay draws over the video is in the picture's own colors, as the
// reading frames do (`ReadingFrameSheet`), from `replayCanvas.ts`: bright
// yellow for the ball and the spots it is read at, white for the lane and the
// labels' leaders, and the path in a broadcast tracer's red. They sit on a
// moving photograph, whose brightness is not the app's to choose.

/** The speeds the replay plays at; a shot is over in two or three seconds, so it opens at half. */
const RATES = ["1", "0.5", "0.25"] as const;
type Rate = (typeof RATES)[number];
const FIRST_RATE: Rate = "0.5";

/** How long the replay rests on the last frame, all its markers up, before it plays again, milliseconds. */
const HOLD_MS = 1500;

/** A label's height, CSS pixels at the default text size, for keeping two apart. */
const LABEL_H = 22;
/** A label leans away from the ball's way across the picture over this many feet either side of its spot. */
const SIDE_FT = 5;

type FrameVideo = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** A canvas for printing the picture on the screen (`PrintCanvas`), never attached to the page. */
function canvasOf(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** The text size the app is set to, as a multiple of the default (`--type-scale`), for a label's width. */
function typeScale(): number {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--type-scale"));
  return Number.isFinite(v) && v > 0 ? v : 1;
}

/** A reading's label on the replay: its name and its board, or its speed. */
function markLabel(m: ReplayMark): string {
  const board = formatNumber(m.value, 1);
  switch (m.key) {
    case "laydown":
      return t({ message: `Laydown ${board}`, comment: "A label on the shot replay at the foul line: the laydown board, as in Laydown 18.6" });
    case "touchdown":
      return t({ message: `Touchdown ${board}`, comment: "A label on the shot replay: the board where the ball first touches the lane, as in Touchdown 18" });
    case "arrows": {
      // Read at one distance for every shot, so shots compare, not on the arrow the ball rolls over (the arrows stand 12 to 16 ft down the lane): the label says so.
      const feet = formatNumber(15);
      return t({ message: `Arrows ${board} at ${feet} ft`, comment: "A label on the shot replay: the board the ball crosses 15 feet down the lane, where the aiming arrows are, as in Arrows 14.2 at 15 ft" });
    }
    case "breakpoint": {
      if (m.feet === null) return t({ message: `Breakpoint ${board}`, comment: "A label on the shot replay: the breakpoint's board, as in Breakpoint 7.5" });
      const feet = formatNumber(Math.round(m.feet));
      return t({ message: `Breakpoint ${board} at ${feet} ft`, comment: "A label on the shot replay: the breakpoint's board and its distance down the lane, as in Breakpoint 7.5 at 42 ft" });
    }
    case "pins":
      return t({ message: `Pins ${board}`, comment: "A label on the shot replay at the head pin: the board the ball meets the pins on, as in Pins 17.5" });
    case "launchSpeed": {
      const speed = formatNumber(m.value, 1);
      return t({ message: `Launch ${speed} mph`, comment: "On the shot replay: the ball's speed over the first 15 feet, as in Launch 17.4 mph" });
    }
    case "entrySpeed": {
      const speed = formatNumber(m.value, 1);
      return t({ message: `Entry ${speed} mph`, comment: "On the shot replay: the ball's speed over the last feet before the pins, as in Entry 15.1 mph" });
    }
  }
}

const isSpeed = (m: ReplayMark) => m.key === "launchSpeed" || m.key === "entrySpeed";

/**
 * The shot played back from the laydown to the pins in the video itself, the
 * broadcast tracer's way: the ball's path grows behind it, each reading is
 * marked and labelled where the ball reaches it, the ring is on the ball, and
 * the speeds come up in the corner as the ball leaves the stretch each was
 * measured over. It plays at half speed and goes round again after a pause on
 * the last frame; with reduced motion it waits, on the last frame with
 * everything drawn, for the play button. `onUnplayable`: the video will not
 * play here, and the screen shows its still picture instead.
 */
export function ShotReplay({ src, replay, H0, onUnplayable }: { src: Blob; replay: Replay; H0: Mat3 | null; onUnplayable: () => void }) {
  const video = useRef<FrameVideo | null>(null);
  const outer = useRef<HTMLDivElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  // The canvas the picture and the overlay's moving parts are drawn on together (`replayCanvas.ts`), the copy of the picture it is drawn from, and that copy's time.
  const display = useRef<HTMLCanvasElement | null>(null);
  const grab = useRef<FrameGrab | null>(null);
  const grabbedAt = useRef<number | null>(null);
  const viewRows = useRef({ y: 0, h: replay.picture.videoHeight });
  // Draws the copy of the picture with the overlay at a time; whether it could.
  const paint = useRef<(t: number) => boolean>(() => false);
  // The picture on the screen is the canvas's: false until the first copy is drawn, and for good once a copy fails.
  const [onCanvas, setOnCanvas] = useState(false);
  const [now, setNow] = useState(replay.start);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<Rate>(FIRST_RATE);
  const [shown, setShown] = useState({ w: replay.picture.videoWidth, h: replay.picture.videoHeight });
  const [box, setBox] = useState({ w: 0, h: 0, stageX: 0, stageY: 0, stageW: 0, stageH: 0 });
  const [reduce] = useState(reducedMotion);
  const [scale] = useState(typeScale);
  // Whether the replay goes round again by itself: until the bowler pauses it, and never with reduced motion.
  const looping = useRef(!reduce);
  const again = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The time to open on when the video is loaded afresh on coming back from the background, paused there, instead of the start.
  const resumeAt = useRef<number | null>(null);
  const { start, end, times, prints, picture } = replay;

  // The file chosen, played from memory: nothing leaves the phone.
  useEffect(() => {
    const v = video.current;
    if (!v || typeof URL.createObjectURL !== "function") return;
    const u = URL.createObjectURL(src);
    v.src = u;
    return () => {
      v.removeAttribute("src");
      v.load();
      URL.revokeObjectURL(u);
    };
  }, [src]);

  // The video's place on the screen: the box, and the stage inside it the whole picture is fitted into.
  useLayoutEffect(() => {
    const o = outer.current;
    const s = stage.current;
    if (!o || !s) return;
    const measure = () => {
      const a = o.getBoundingClientRect();
      const b = s.getBoundingClientRect();
      setBox({ w: a.width, h: a.height, stageX: b.left - a.left, stageY: b.top - a.top, stageW: b.width, stageH: b.height });
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    return () => ro.disconnect();
  }, []);

  // The clock: the frame on screen, and the end of the shot. Where the
  // browser has `requestVideoFrameCallback`, its `mediaTime` is the frame
  // being shown, to the microsecond; elsewhere a frame loop reads
  // `currentTime` each time it moves, taken back to the frame it falls in.
  //
  // The time is only the first guess: where the replay has its frames'
  // prints, the picture is printed too and says which frame it is
  // (`frameSync.ts`), as an iPhone's clock and the frames' stamps can be a
  // frame apart. A picture that cannot be read leaves the time.
  //
  // And the page always hears of a frame after the video has put it on the
  // screen, a refresh or more on an iPhone, where the video is composited on
  // its own: an overlay drawn over the playing video, however quickly, showed
  // each new frame for a moment with the last one's ring. So the picture is
  // copied once each time (`FrameGrab`), printed from the copy, and the copy
  // and the overlay for its frame are drawn on one canvas over the video
  // (`replayCanvas.ts`): late, on such a phone, but always together. The rest
  // of the overlay (the readings' markers and labels) is committed in the
  // same task (`flushSync`), so it goes on the screen with them. Where the
  // copy cannot be made or read, the video shows itself with the whole
  // overlay over it, as before.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let handle = 0;
    let raf = 0;
    let sync = new FrameSync(times, prints);
    const printer = prints && typeof document !== "undefined" ? new PrintCanvas({ w: prints.w, h: prints.h }, picture.videoWidth, canvasOf) : null;
    const pacer = new Pacer();
    let readable = !!printer;
    const copier = typeof document !== "undefined" ? new FrameGrab(canvasOf as (w: number, h: number) => GrabSurface) : null;
    grab.current = copier;
    let copying = !!copier;
    // The time to draw at for the clock's `t`, the picture's frame where it says so, from the copy where there is one; `still`: a paused picture, always printed.
    const seen = (t: number, still: boolean, copy: boolean) => {
      if (!readable || !printer || !(v.videoWidth > 0 && v.videoHeight > 0) || !(still || pacer.due())) return sync.pick(t, null).t;
      const kv = v.videoHeight / picture.videoHeight;
      const c = copy ? copier!.copy! : { w: v.videoWidth, y0: 0, k: 1 };
      const began = performance.now();
      const p = printer.print((copy ? copier!.surface : v) as CanvasImageSource, c.w, { y: (picture.rows.y * kv - c.y0) * c.k, h: picture.rows.h * kv * c.k });
      pacer.took(performance.now() - began);
      // A canvas the video taints, or one that will not draw it, will not do better on the next frame.
      if (printer.failed) readable = false;
      return sync.pick(t, p).t;
    };
    // The picture now and its overlay, for the clock's `t`, on the screen together.
    const show = (t: number, still: boolean) => {
      const copy = copying && copier!.grab(v, v.videoWidth, v.videoHeight, rowsToCopy(viewRows.current, picture.rows, picture.videoHeight, v.videoHeight));
      if (copier?.failed) copying = false;
      const at = seen(t, still, copy);
      let drawn = false;
      if (copy) {
        drawn = paint.current(at);
        if (drawn) grabbedAt.current = at;
        else copying = false;
      }
      flushSync(() => {
        setNow(at);
        setOnCanvas(drawn);
      });
      return at;
    };
    const tick = (clock: number) => {
      const at = show(clock, false);
      if (at >= end - 1e-3 && !v.paused) {
        v.pause();
        if (looping.current) {
          clearTimeout(again.current);
          again.current = setTimeout(() => {
            if (!looping.current) return;
            v.currentTime = seekTime(times, start);
            void v.play().catch(() => {});
          }, HOLD_MS);
        }
      }
    };
    const onFrame = (_: number, meta: { mediaTime: number }) => {
      tick(meta.mediaTime);
      handle = v.requestVideoFrameCallback!(onFrame);
    };
    // Without frame callbacks: each refresh, a new frame where the clock has moved (the copy and its print are the cost, so not on a refresh that has none).
    let last = NaN;
    const loop = () => {
      const ct = v.currentTime;
      if (ct !== last) {
        last = ct;
        tick(shownTime(times, ct));
      }
      if (!v.paused) raf = requestAnimationFrame(loop);
    };
    const onPlay = () => {
      setPlaying(true);
      last = NaN;
      if (!v.requestVideoFrameCallback) raf = requestAnimationFrame(loop);
    };
    const onPause = () => setPlaying(false);
    const onSeeked = () => void show(shownTime(times, v.currentTime), v.paused);
    // Back from the background (another app, the phone locked): an iPhone
    // may hand the video back with its decoder let go, where a seek moves
    // its clock but never its picture, and the picture it plays on from is
    // not the clock's, so the ring went one way and the ball the other, and
    // stayed so. Seeking again was not enough. So the replay pauses
    // as the page goes, and on its return loads the video afresh, which
    // rebuilds its decoder, and opens it paused on the frame it was on
    // (`loaded`). What the frames' prints had learned of the clock is for
    // the old decoder, and goes with it.
    let away = false;
    const onHidden = (e: Event) => {
      if (away || (e.type !== "pagehide" && document.visibilityState !== "hidden")) return;
      away = true;
      looping.current = false;
      clearTimeout(again.current);
      v.pause();
    };
    const onVisible = (e: Event) => {
      if (document.visibilityState !== "visible") return;
      if (!away && !(e as PageTransitionEvent).persisted) return;
      away = false;
      looping.current = false;
      clearTimeout(again.current);
      sync = new FrameSync(times, prints);
      resumeAt.current = shownTime(times, v.currentTime);
      v.pause();
      v.load();
    };
    if (v.requestVideoFrameCallback) handle = v.requestVideoFrameCallback(onFrame);
    document.addEventListener("visibilitychange", onHidden);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pagehide", onHidden);
    window.addEventListener("pageshow", onVisible);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("seeked", onSeeked);
    return () => {
      if (handle) v.cancelVideoFrameCallback?.(handle);
      cancelAnimationFrame(raf);
      clearTimeout(again.current);
      document.removeEventListener("visibilitychange", onHidden);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", onHidden);
      window.removeEventListener("pageshow", onVisible);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("seeked", onSeeked);
    };
  }, [start, end, times, prints, picture]);

  useEffect(() => {
    const v = video.current;
    if (v) v.playbackRate = Number(rate);
  }, [rate]);

  function loaded() {
    const v = video.current;
    if (!v) return;
    if (v.videoWidth > 0 && v.videoHeight > 0) setShown({ w: v.videoWidth, h: v.videoHeight });
    v.playbackRate = Number(rate);
    const back = resumeAt.current;
    resumeAt.current = null;
    // With reduced motion the replay waits on its last frame, every marker drawn; loaded again from the background, on the frame it was on.
    const at = seekTime(times, back ?? (reduce ? end : start));
    v.currentTime = at;
    setNow(shownTime(times, at));
    if (back === null && !reduce) void v.play().catch(() => {});
  }

  function toggle() {
    const v = video.current;
    if (!v) return;
    if (!v.paused) {
      looping.current = false;
      clearTimeout(again.current);
      v.pause();
      return;
    }
    looping.current = !reduce;
    if (v.currentTime >= end - 0.02 || v.currentTime < start - 0.02) {
      v.currentTime = seekTime(times, start);
      setNow(shownTime(times, v.currentTime));
    }
    void v.play().catch(() => {});
  }

  function scrub(to: number) {
    const v = video.current;
    if (!v) return;
    looping.current = false;
    clearTimeout(again.current);
    v.pause();
    // The frame nearest where the thumb is, never a time between two frames.
    const at = seekTime(times, to);
    v.currentTime = at;
    setNow(shownTime(times, at));
  }

  const view = useMemo(() => replayView(replay, H0), [replay, H0]);
  // The rows the box shows, which the copy of the picture holds besides the band it prints.
  useLayoutEffect(() => {
    viewRows.current = { y: view.y, h: view.h };
  }, [view]);
  // The stage holds the whole picture, placed so the view fills the box.
  const stageStyle = {
    left: `${(-100 * view.x) / view.w}%`,
    top: `${(-100 * view.y) / view.h}%`,
    width: `${(100 * replay.picture.videoWidth) / view.w}%`,
    height: `${(100 * replay.picture.videoHeight) / view.h}%`
  };
  // Where the picture lies in the stage, letterboxed or not, and the overlay's moving parts on the screen.
  const { ready, onLane, trail, ring, lane } = replayScene(replay, H0, now, box, shown);
  const boards = replay.marks.filter((m) => !isSpeed(m));
  const speeds = replay.marks.filter(isSpeed);

  const labelH = LABEL_H * scale;
  const spots = ready && lane.length
    ? boards.map((m) => {
        // The way the ball crosses the picture about the spot, along its run.
        const near = (v: number) => onLane(uOnTrack(replay.track, v), v)!;
        const dx = near(m.v + SIDE_FT).x - near(m.v - SIDE_FT).x;
        return { at: onLane(m.u, m.v)!, side: labelSide(m.key, m.u, dx), width: (markLabel(m).length * 7 + 14) * scale };
      })
    : [];
  const placed = placeLabels(spots, box, labelH);

  // The canvas's drawing, for the props and the box as they are now: the copy of the picture, and the overlay at `t` over it.
  useLayoutEffect(() => {
    paint.current = (t: number) => {
      const c = display.current;
      const surface = grab.current?.surface;
      const copy = grab.current?.copy;
      if (!c || !surface || !copy) return false;
      try {
        const dpr = window.devicePixelRatio || 1;
        const w = Math.max(1, Math.round(box.w * dpr));
        const h = Math.max(1, Math.round(box.h * dpr));
        if (c.width !== w) c.width = w;
        if (c.height !== h) c.height = h;
        const ctx = c.getContext("2d", PICTURE_CANVAS);
        if (!ctx) return false;
        paintReplay(ctx, { w: box.w, h: box.h, dpr }, surface as unknown as CanvasImageSource, picturePart(box, shown, copy), replayScene(replay, H0, t, box, shown));
        return true;
      } catch {
        return false;
      }
    };
  });
  // The box resized, or the picture's size known: the copy drawn again, with its own frame's overlay.
  useLayoutEffect(() => {
    if (onCanvas && grabbedAt.current !== null) paint.current(grabbedAt.current);
  }, [onCanvas, box, shown, replay, H0]);

  const rateLabel = (r: Rate) => {
    const n = formatNumber(Number(r), 2);
    return t({ message: `${n}×`, comment: "A playback speed of the shot replay, as in 0.5× for half speed" });
  };
  const atEnd = !playing && now >= end - 0.02;

  return (
    <figure data-testid="shot-replay" className="space-y-2">
      <div ref={outer} className="relative overflow-hidden rounded-xl bg-black type-cap-dense" style={{ aspectRatio: `${view.w} / ${view.h}` }}>
        <div ref={stage} className="absolute" style={stageStyle}>
          <video
            ref={(el) => {
              video.current = el;
              if (el) {
                // Set as properties, not only attributes: iOS plays a video inline and by itself only once it is muted.
                el.muted = true;
                el.defaultMuted = true;
                el.playsInline = true;
              }
            }}
            muted
            playsInline
            preload="auto"
            disablePictureInPicture
            aria-label={t`Replay of the shot, from the laydown to the pins`}
            className="absolute inset-0 h-full w-full object-contain"
            onLoadedMetadata={loaded}
            onError={onUnplayable}
          />
        </div>
        {/* Over the video, which plays on under it (never hidden: a phone stops decoding a video it is not showing): the picture and the overlay's moving parts, drawn together. */}
        <canvas ref={display} data-testid="replay-picture" aria-hidden="true" hidden={!onCanvas} className="pointer-events-none absolute inset-0 h-full w-full" />
        {ready && (
          <svg data-testid="replay-overlay" viewBox={`0 0 ${box.w} ${box.h}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            {!onCanvas && (
              <g stroke={LINE} strokeOpacity={0.3} strokeWidth={1} strokeLinecap="round">
                {lane.map(([a, b], i) => (
                  <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
                ))}
              </g>
            )}
            {!onCanvas && trail.length > 1 && (
              <g data-testid="replay-trail" fill="none" strokeLinejoin="round" strokeLinecap="round">
                <polyline points={trail.map((p) => `${p.x},${p.y}`).join(" ")} stroke="#000000" strokeOpacity={0.35} strokeWidth={7} />
                <polyline points={trail.map((p) => `${p.x},${p.y}`).join(" ")} stroke={TRAIL} strokeWidth={4} />
              </g>
            )}
            {boards.map((m, i) => {
              const p = spots[i]?.at;
              const l = placed[i];
              if (!p || !l) return null;
              const on = markShown(m, now);
              return (
                <g key={m.key} data-testid={`replay-mark-${m.key}`} data-shown={on} opacity={on ? 1 : 0} className="transition-opacity duration-200 motion-reduce:transition-none">
                  <line x1={p.x} y1={p.y} x2={l.x} y2={l.y} stroke={LINE} strokeOpacity={0.85} strokeWidth={1.25} />
                  <circle cx={p.x} cy={p.y} r={5} fill={m.estimated ? "none" : RING} stroke={m.estimated ? RING : "#000000"} strokeOpacity={m.estimated ? 1 : 0.5} strokeWidth={m.estimated ? 2 : 1} />
                </g>
              );
            })}
            {!onCanvas && ring && <circle data-testid="replay-ball" cx={ring.c.x} cy={ring.c.y} r={Math.max(4, ring.r)} fill="none" stroke={RING} strokeWidth={2.5} />}
          </svg>
        )}
        {ready &&
          boards.map((m, i) => {
            const l = placed[i];
            if (!l) return null;
            const on = markShown(m, now);
            return (
              <span
                key={m.key}
                data-testid={`replay-label-${m.key}`}
                aria-hidden={!on}
                className={`pointer-events-none absolute whitespace-nowrap rounded-md bg-black/70 px-1.5 py-0.5 text-caption font-semibold tabular-nums text-white transition-opacity duration-200 motion-reduce:transition-none ${on ? "opacity-100" : "opacity-0"}`}
                style={{ left: l.x, top: l.y, transform: `translate(${l.side === "left" ? "-100%" : "0"}, -50%)` }}
              >
                {markLabel(m)}
              </span>
            );
          })}
        {speeds.length > 0 && (
          <div className="pointer-events-none absolute bottom-2 left-2 flex flex-col items-start gap-1">
            {speeds.map((m) => {
              const on = markShown(m, now);
              return (
                <span
                  key={m.key}
                  data-testid={`replay-label-${m.key}`}
                  aria-hidden={!on}
                  className={`whitespace-nowrap rounded-md bg-black/70 px-1.5 py-0.5 text-caption font-semibold tabular-nums text-white transition-opacity duration-200 motion-reduce:transition-none ${on ? "opacity-100" : "opacity-0"}`}
                >
                  {markLabel(m)}
                </span>
              );
            })}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <IconButton variant="round" label={playing ? t`Pause` : atEnd ? t`Play again` : t`Play`} onClick={toggle}>
          {playing ? <Pause size={20} aria-hidden="true" /> : atEnd ? <RotateCcw size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
        </IconButton>
        <input
          type="range"
          aria-label={t`Where in the shot`}
          min={start}
          max={end}
          step={0.001}
          value={Math.min(end, Math.max(start, now))}
          onChange={(e) => scrub(Number(e.target.value))}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-accent-fill"
        />
        <div className="shrink-0">
          <SegmentedControl label={t`Replay speed`} options={RATES.map((r) => ({ value: r, label: rateLabel(r) }))} value={rate} onChange={setRate} />
        </div>
      </div>
    </figure>
  );
}
