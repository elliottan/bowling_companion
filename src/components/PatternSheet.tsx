import { ArrowUpRight, ChevronRight, History, Pencil } from "lucide-react";
import { plural, t } from "@lingui/core/macro";
import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import type { OilPattern } from "../types/bowling";
import {
  headlineRatio, oilStats, patternClass, patternLength, PATTERN_CLASS_LABEL, trackZoneRatios,
} from "../lib/oilPattern";
import { GROUP_HEADING } from "./ui/typography";
import { PatternLaneMap, PatternPassTable, PatternTrackZones } from "./PatternFigures";
import { IconButton } from "./ui/IconButton";
import { PushScreen } from "./PushScreen";
import { LaneViewIcon } from "./icons";
import { catalogSheet, type KeptSheet } from "../services/patternCatalog";
import { countSessionsOnPattern } from "../services/bowlingRepository";
import { formatFixed, formatNumber, formatRatio } from "../lib/format";

/**
 * A pattern sheet, in the app (ADR-106).
 *
 * The same numbers a bowler would go to the PDF for, read off the load table
 * the app already has: the totals, the lane drawing and every pass. It exists so a
 * pattern from the catalog needs no link out at all. A link is a worse version
 * of this, one that needs signal, leaves the app, and lands on a document in
 * whichever of Kegel's three layouts that sheet happens to use.
 *
 * Nothing here is stored. Every figure is derived from the passes, the same way
 * the lane draws them (ADR-101), so the sheet and the lane cannot disagree.
 *
 * A place you go into from the pattern list, so it is a push (DESIGN-LANGUAGE
 * §1), with the visualizer as its one trailing action. It is not a route, so
 * `backCloses` lets the platform's back pop it before the list underneath.
 */

interface PatternSheetProps {
  pattern: OilPattern;
  onClose: () => void;
  /** Jump to the line visualizer with this pattern already drawn on the lane.
   *  Omitted where the pattern has no load table to draw (nothing would show
   *  up) or the caller has no visualizer to send you to. */
  onOpenInLineVisualizer?: () => void;
  /** False while the visualizer it opened is up on top. The sheet stays open
   *  under it, so closing the visualizer comes back here and not to the list,
   *  but it lets go of back and Escape, which belong to the visualizer. */
  active?: boolean;
  /** Open the pattern's editor. At the foot of the sheet rather than in its
   *  bar, which already carries its one action (DESIGN-LANGUAGE §1). */
  onEdit?: () => void;
  /** Open History filtered to this pattern. Omitted where the caller has no
   *  History to send you to (the session form's own copy of the list). */
  onShowSessions?: () => void;
}

export function PatternSheet({
  pattern,
  onClose,
  onOpenInLineVisualizer,
  active = true,
  onEdit,
  onShowSessions
}: PatternSheetProps) {
  // Live, so a session saved on this pattern from under the sheet counts.
  const sessionCount = useLiveQuery(
    () => (pattern.id != null && onShowSessions ? countSessionsOnPattern(pattern.id) : 0),
    [pattern.id, onShowSessions != null]
  );
  const stats = useMemo(() => oilStats(pattern.passes), [pattern.passes]);
  const ratio = useMemo(() => headlineRatio(pattern.passes), [pattern.passes]);
  const zones = useMemo(() => trackZoneRatios(pattern.passes), [pattern.passes]);
  const shape = patternClass(ratio);
  const feet = patternLength(pattern);

  const keptSheet = useKeptSheet(pattern.catalog_id);
  const [viewing, setViewing] = useState(false);

  const forward = (pattern.passes ?? []).filter((p) => p.direction === "forward");
  const reverse = (pattern.passes ?? []).filter((p) => p.direction === "reverse");

  return (
    <PushScreen
      history="layer"
      title={pattern.name}
      onBack={onClose}
      active={active}
      trailing={
        onOpenInLineVisualizer && stats.length > 0 ? (
          <IconButton label={t`Try in the line visualizer`} onClick={onOpenInLineVisualizer} variant="round">
            <LaneViewIcon size={22} aria-hidden="true" />
          </IconButton>
        ) : undefined
      }
    >
        <div className="mx-auto w-full max-w-3xl space-y-4 px-3 py-4 sm:px-6">
          {/* First, because it is the bowler's own: what they have bowled on
              this pattern, as History filtered to it (ADR-247). Only once
              there is a session, since an empty History is no answer. */}
          {onShowSessions && sessionCount != null && sessionCount > 0 && (
            <button type="button" onClick={onShowSessions} className={SHEET_ROW}>
              <span className="flex min-w-0 items-center gap-2">
                <History size={16} aria-hidden="true" className="shrink-0 text-accent" />
                <span className="min-w-0">
                  {plural(sessionCount, {
                    one: "Your # session on this pattern",
                    other: "Your # sessions on this pattern"
                  })}
                </span>
              </span>
              <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ink-tertiary" />
            </button>
          )}
          {stats.length === 0 ? (
            <p className="text-sm text-ink-secondary">
              {feet != null
                ? t`${{ feet: formatNumber(Math.round(feet)) }} ft. This pattern has no load table, so there is nothing more to show.`
                : t`This pattern has no load table, so there is nothing to show.`}
            </p>
          ) : (
            <>
              {/* The four figures a sheet leads with. */}
              <dl className="grid grid-cols-2 gap-2">
                <Figure label={t`Distance`} value={t`${{ feet: formatNumber(Math.round(stats.length)) }} ft`} />
                <Figure label={t`Volume`} value={t`${{ volume: formatFixed(stats.volumeMl, 2) }} mL`} />
                <Figure
                  label={t`Ratio`}
                  value={ratio != null ? formatRatio(ratio, 2) : t`unknown`}
                  note={shape ? PATTERN_CLASS_LABEL[shape] : undefined}
                />
                <Figure
                  label={t`Forward / reverse`}
                  value={t`${{ forward: formatFixed(stats.forwardMl, 2) }} / ${{ reverse: formatFixed(stats.reverseMl, 2) }} mL`}
                />
              </dl>

              <section>
                <h3 className={GROUP_HEADING}>{t`Oil on the lane`}</h3>
                <p className="mt-0.5 text-xs text-ink-tertiary">
                  {t({
                    message:
                      "The lane as the sheet draws it: boards across, feet up from the foul line, darker where there is more oil. The faint wash is where the machine only buffs, laying no oil of its own.",
                    comment: "Bowling terms: boards are the 39 strips of wood across a lane, the foul line marks where the lane starts, buffing spreads oil without adding any"
                  })}
                </p>
                <PatternLaneMap passes={pattern.passes ?? []} length={stats.length} />
              </section>

              {zones.length > 0 && (
                <section>
                  <h3 className={GROUP_HEADING}>{t({ message: "Track zones", comment: "Bowling term: bands of boards across the lane, as an oil pattern sheet prints them" })}</h3>
                  <p className="mt-0.5 text-xs text-ink-tertiary">
                    {t({
                      message:
                        "How many times more oil the middle carries than each band of boards, read left to right across the lane as the sheet prints it.",
                      comment: "Bowling term: boards are the strips of wood across a lane"
                    })}
                  </p>
                  <PatternTrackZones zones={zones} />
                </section>
              )}

              <PatternPassTable direction="forward" passes={forward} />
              {reverse.length > 0 && <PatternPassTable direction="reverse" passes={reverse} />}
            </>
          )}

          {keptSheet ? (
            <button
              type="button"
              onClick={() => setViewing(true)}
              className={SHEET_ROW}
            >
              {t`Original pattern sheet`}
              <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ink-tertiary" />
            </button>
          ) : (
            pattern.url && (
              // A link the bowler typed for a pattern of their own. It leaves
              // the app, so it carries the outward arrow (DESIGN-LANGUAGE §4).
              <a href={pattern.url} target="_blank" rel="noopener noreferrer" className={SHEET_ROW}>
                {t`Original pattern sheet`}
                <ArrowUpRight size={16} aria-hidden="true" className="shrink-0 text-ink-tertiary" />
              </a>
            )
          )}

          {onEdit && (
            <button type="button" onClick={onEdit} className={SHEET_ROW}>
              {t`Edit pattern`}
              <Pencil size={16} aria-hidden="true" className="shrink-0 text-ink-tertiary" />
            </button>
          )}
        </div>
        {viewing && keptSheet && (
          <SheetViewer title={pattern.name} sheet={keptSheet} onClose={() => setViewing(false)} />
        )}
    </PushScreen>
  );
}

const SHEET_ROW =
  "flex w-full items-center justify-between gap-2 rounded-xl border border-edge bg-surface px-3 py-2.5 text-left text-sm font-semibold text-ink active:bg-surface-muted";

/** How far the sheet zooms: a tap goes to TAP_ZOOM, a pinch anywhere up to MAX_ZOOM. */
const TAP_ZOOM = 2.5;
const MAX_ZOOM = 5;
const clampZoom = (scale: number) => Math.min(MAX_ZOOM, Math.max(1, scale));

/**
 * The original sheet, in the app (ADR-136). Its pages were drawn as images when
 * the sheet was kept, so this needs no PDF reader and works on a phone whose
 * browser will not show a PDF inline. The PDF itself is the one trailing action,
 * for printing or sharing.
 *
 * Zoom is the viewer's own, by a tap or a pinch, and never the page's. This
 * screen is a `position: fixed` layer pushed from inside other fixed layers (the
 * pattern list opens from the session sheet), and iOS moves nested fixed layers
 * apart when the page is pinch-zoomed, which showed the pattern screen beside
 * the sheet (docs/VIEWPORT-BUG.md, "Pinch zoom"). So a pinch here is taken by
 * the viewer: `touch-action` leaves the browser panning only, and Safari's own
 * gesture events, which it fires whatever `touch-action` says, are cancelled.
 * Either way the spot under the fingers stays under them.
 */
function SheetViewer({ title, sheet, onClose }: { title: string; sheet: KeptSheet; onClose: () => void }) {
  const [scale, setScale] = useState(1);
  // The pinch listeners outlive a render, so they read the scale from here.
  const scaleRef = useRef(1);
  const across = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  // Where the zoom is centred, as a fraction of the pages, and where that spot
  // is on screen, so it stays put while everything around it grows.
  const focus = useRef<{ fx: number; fy: number; x: number; y: number } | null>(null);

  const zoomTo = useCallback((next: number, x: number, y: number) => {
    const pages = pagesRef.current;
    if (!pages) return;
    const box = pages.getBoundingClientRect();
    // A page not laid out yet has no spot to hold; it just zooms.
    focus.current =
      box.width > 0 && box.height > 0
        ? { fx: (x - box.left) / box.width, fy: (y - box.top) / box.height, x, y }
        : null;
    setScale(clampZoom(next));
  }, []);

  useLayoutEffect(() => {
    scaleRef.current = scale;
    const spot = focus.current;
    const row = across.current;
    const pages = pagesRef.current;
    if (!spot || !row || !pages) return;
    const box = pages.getBoundingClientRect();
    row.scrollLeft += box.left + spot.fx * box.width - spot.x;
    const down = row.parentElement?.closest<HTMLElement>(".overflow-y-auto");
    if (down) down.scrollTop += box.top + spot.fy * box.height - spot.y;
    focus.current = null;
  }, [scale]);

  // Native listeners, because a pinch has to be able to cancel the page's own
  // zoom, and React's touch handlers are passive.
  useEffect(() => {
    const row = across.current;
    if (!row) return;
    let pinch: { distance: number; scale: number } | null = null;
    const span = (touches: TouchList) =>
      Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);

    const start = (event: TouchEvent) => {
      if (event.touches.length === 2) pinch = { distance: span(event.touches), scale: scaleRef.current };
    };
    const move = (event: TouchEvent) => {
      if (!pinch || event.touches.length !== 2) return;
      event.preventDefault();
      const [a, b] = [event.touches[0], event.touches[1]];
      const distance = span(event.touches);
      if (pinch.distance > 0) {
        zoomTo((pinch.scale * distance) / pinch.distance, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      }
    };
    const end = (event: TouchEvent) => {
      if (event.touches.length < 2) pinch = null;
    };
    const cancelPageZoom = (event: Event) => event.preventDefault();

    row.addEventListener("touchstart", start, { passive: true });
    row.addEventListener("touchmove", move, { passive: false });
    row.addEventListener("touchend", end);
    row.addEventListener("touchcancel", end);
    for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
      row.addEventListener(type, cancelPageZoom, { passive: false });
    }
    return () => {
      row.removeEventListener("touchstart", start);
      row.removeEventListener("touchmove", move);
      row.removeEventListener("touchend", end);
      row.removeEventListener("touchcancel", end);
      for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
        row.removeEventListener(type, cancelPageZoom);
      }
    };
  }, [zoomTo]);

  const zoomed = scale > 1;
  return (
    <PushScreen
      history="layer"
      title={title}
      onBack={onClose}
      // The original sheet is the page, and it zooms: it starts at the top,
      // with its name in the bar (ADR-226).
      largeTitle={false}
      trailing={
        <IconButton
          label={t`Open the PDF`}
          variant="round"
          onClick={() => window.open(sheet.pdf, "_blank", "noopener,noreferrer")}
        >
          <ArrowUpRight size={20} aria-hidden="true" />
        </IconButton>
      }
    >
      {/* The screen scrolls down the page; this scrolls across it when zoomed.
          Panning only: a pinch is the viewer's, never the page's. */}
      <div
        ref={across}
        data-role="sheet-viewer"
        className="scrollbar-none min-h-full overflow-x-auto overscroll-x-none bg-surface-muted [touch-action:pan-x_pan-y]"
      >
        <div
          ref={pagesRef}
          className={`mx-auto space-y-2 p-2 ${zoomed ? "max-w-none" : "w-full max-w-3xl"}`}
          style={zoomed ? { width: `${scale * 100}%` } : undefined}
        >
          {sheet.pages.map((page, i) => (
            <button
              key={page}
              type="button"
              aria-label={zoomed ? t`Zoom out` : t`Zoom in`}
              onClick={(event: MouseEvent<HTMLButtonElement>) =>
                zoomTo(zoomed ? 1 : TAP_ZOOM, event.clientX, event.clientY)
              }
              className={`block w-full [touch-action:pan-x_pan-y] ${zoomed ? "cursor-zoom-out" : "cursor-zoom-in"}`}
            >
              <img
                src={page}
                alt={t`${{ title }}, page ${{ page: i + 1 }} of ${{ pages: sheet.pages.length }}`}
                className="block w-full rounded bg-white shadow-sm"
              />
            </button>
          ))}
        </div>
      </div>
    </PushScreen>
  );
}

/** Our copy of a catalog pattern's sheet, once the catalog has said where. */
function useKeptSheet(catalogId: string | undefined): KeptSheet | undefined {
  const [sheet, setSheet] = useState<KeptSheet>();
  useEffect(() => {
    if (!catalogId) return;
    let live = true;
    void catalogSheet(catalogId).then((found) => live && setSheet(found));
    return () => {
      live = false;
    };
  }, [catalogId]);
  return catalogId ? sheet : undefined;
}

function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl border border-edge bg-surface px-3 py-2">
      <dt className="text-xs text-ink-tertiary">{label}</dt>
      <dd className="text-lg font-bold tabular-nums text-ink">
        {value}
        {note && <span className="ml-1.5 text-xs font-semibold text-ink-secondary">{note}</span>}
      </dd>
    </div>
  );
}
