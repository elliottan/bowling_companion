import { t } from "@lingui/core/macro";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { formatNumber } from "../lib/format";
import { FrameSync, Pacer, PrintCanvas } from "../lib/shotTrack/frameSync";
import { apply } from "../lib/shotTrack/homography";
import { BACK_ROW_FT, LEFT_U, RIGHT_U } from "../lib/shotTrack/laneModel";
import {
  containRect,
  discAt,
  labelSide,
  laneAt,
  markShown,
  placeLabels,
  replayView,
  seekTime,
  shownTime,
  toVideo,
  trailAt,
  uOnTrack,
  type Replay,
  type ReplayMark
} from "../lib/shotTrack/replay";
import type { Mat3, Point } from "../lib/shotTrack/types";
import { IconButton } from "./ui/IconButton";
import { SegmentedControl } from "./ui/SegmentedControl";

/**
 * What the replay draws over the video, in the picture's own colors, as the
 * reading frames do (`ReadingFrameSheet`): bright yellow for the ball and the
 * spots it is read at, white for the lane and the labels' leaders, and the
 * path in a broadcast tracer's red. They sit on a moving photograph, whose
 * brightness is not the app's to choose.
 */
const RING = "#ffe600";
const TRAIL = "#ff3b30";
const LINE = "#ffffff";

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
    case "arrows":
      return t({ message: `Arrows ${board}`, comment: "A label on the shot replay at the aiming arrows, 15 feet down the lane: the board crossed there, as in Arrows 14.2" });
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
  // `currentTime`, taken back to the frame it falls in. The overlay is drawn
  // there and then (`flushSync`), so it goes on the screen with that frame:
  // left to React's own schedule it would be drawn a task later, after the
  // frame was painted, and every new frame would show for a moment with the
  // last one's ring and lane.
  //
  // The time is only the first guess: where the replay has its frames'
  // prints, the picture on the screen is printed too and says which frame it
  // is (`frameSync.ts`), as an iPhone's clock and the frames' stamps can be a
  // frame apart. A picture that cannot be read leaves the time.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let handle = 0;
    let raf = 0;
    const sync = new FrameSync(times, prints);
    const printer = prints && typeof document !== "undefined" ? new PrintCanvas({ w: prints.w, h: prints.h }, picture.videoWidth, canvasOf) : null;
    const pacer = new Pacer();
    let readable = !!printer;
    // The time to draw at for the clock's `t`, the picture's frame where it says so; `still`: a paused picture, always printed.
    const seen = (t: number, still = false) => {
      if (!readable || !printer || !(v.videoWidth > 0 && v.videoHeight > 0) || !(still || pacer.due())) return sync.pick(t, null).t;
      const k = v.videoHeight / picture.videoHeight;
      const began = performance.now();
      const p = printer.print(v, v.videoWidth, { y: picture.rows.y * k, h: picture.rows.h * k });
      pacer.took(performance.now() - began);
      // A canvas the video taints, or one that will not draw it, will not do better on the next frame.
      if (printer.failed) readable = false;
      return sync.pick(t, p).t;
    };
    const tick = (clock: number) => {
      const at = seen(clock);
      flushSync(() => setNow(at));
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
    const loop = () => {
      tick(shownTime(times, v.currentTime));
      if (!v.paused) raf = requestAnimationFrame(loop);
    };
    const onPlay = () => {
      setPlaying(true);
      if (!v.requestVideoFrameCallback) raf = requestAnimationFrame(loop);
    };
    const onPause = () => setPlaying(false);
    const onSeeked = () => setNow(seen(shownTime(times, v.currentTime), v.paused));
    if (v.requestVideoFrameCallback) handle = v.requestVideoFrameCallback(onFrame);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("seeked", onSeeked);
    return () => {
      if (handle) v.cancelVideoFrameCallback?.(handle);
      cancelAnimationFrame(raf);
      clearTimeout(again.current);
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
    // With reduced motion the replay waits on its last frame, every marker drawn.
    const at = seekTime(times, reduce ? end : start);
    v.currentTime = at;
    setNow(shownTime(times, at));
    if (!reduce) void v.play().catch(() => {});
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
  // The stage holds the whole picture, placed so the view fills the box.
  const k = { x: shown.w / replay.picture.videoWidth, y: shown.h / replay.picture.videoHeight };
  const stageStyle = {
    left: `${(-100 * view.x) / view.w}%`,
    top: `${(-100 * view.y) / view.h}%`,
    width: `${(100 * replay.picture.videoWidth) / view.w}%`,
    height: `${(100 * replay.picture.videoHeight) / view.h}%`
  };
  // Where the picture lies in the stage, letterboxed or not, and a tracer point on the screen.
  const fit = containRect(box.stageW, box.stageH, shown.w, shown.h);
  const screen = (p: Point): Point => {
    const q = toVideo(p, replay.picture, shown.w, shown.h);
    return { x: box.stageX + fit.x + q.x * fit.scale, y: box.stageY + fit.y + q.y * fit.scale };
  };
  const H = laneAt(replay, now, H0);
  const onLane = (u: number, v: number): Point | null => (H ? screen(apply(H, { x: u, y: v })) : null);
  const ready = box.w > 0 && fit.scale > 0;

  const trail = ready && H ? trailAt(replay.track, now).map((p) => onLane(p.u, p.v)!) : [];
  const disc = ready ? discAt(replay, now) : null;
  const ring = disc ? { c: screen({ x: disc.cx, y: disc.cy }), r: disc.r * (replay.picture.videoWidth / replay.picture.width) * k.x * fit.scale } : null;
  const boards = replay.marks.filter((m) => !isSpeed(m));
  const speeds = replay.marks.filter(isSpeed);

  const labelH = LABEL_H * scale;
  const spots = ready && H
    ? boards.map((m) => {
        // The way the ball crosses the picture about the spot, along its run.
        const near = (v: number) => onLane(uOnTrack(replay.track, v), v)!;
        const dx = near(m.v + SIDE_FT).x - near(m.v - SIDE_FT).x;
        return { at: onLane(m.u, m.v)!, side: labelSide(m.key, m.u, dx), width: (markLabel(m).length * 7 + 14) * scale };
      })
    : [];
  const placed = placeLabels(spots, box, labelH);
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
        {ready && (
          <svg data-testid="replay-overlay" viewBox={`0 0 ${box.w} ${box.h}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <g stroke={LINE} strokeOpacity={0.3} strokeWidth={1} strokeLinecap="round">
              {lane.map(([a, b], i) => (
                <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
              ))}
            </g>
            {trail.length > 1 && (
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
            {ring && <circle data-testid="replay-ball" cx={ring.c.x} cy={ring.c.y} r={Math.max(4, ring.r)} fill="none" stroke={RING} strokeWidth={2.5} />}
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
