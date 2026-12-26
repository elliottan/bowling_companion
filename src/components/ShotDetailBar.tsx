import { t } from "@lingui/core/macro";
/**
 * Everything recorded about a single shot beyond its pins: the ball, the
 * Intended and Actual lines (each a LineInput, each openable on the lane), and
 * the note. Owns the drift-model conversions that keep stance, slide and
 * laydown in step (ADR-030, ADR-032).
 */
import { Crosshair, Eye, Plus, Video } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useProAccess } from "../lib/useProAccess";
import { useDriftModel } from "../lib/driftModelContext";
import {
  deriveLaydown,
  deriveLaydownFromSlide,
  deriveSlide,
  deriveSlideFromLaydown,
  deriveStanceFromLaydown
} from "../lib/driftModel";
import { derivedApexForDisplay } from "../lib/laneGeometry";
import { spareLaydown, spareSlide, syncSpareLine, withSpareLaydown } from "../lib/spareWalk";
import { lineHasValue } from "../lib/lanes";
import { isPocketLeave } from "../lib/pins";
import { savedSpareLine } from "../lib/shotSeeding";
import { spareLinesShown } from "../lib/spareLines";
import { SpareLinePickerSheet } from "./SpareLinePickerSheet";
import type { Ball, LineSpec, PinNumber, ShotTrace, SpareLine } from "../types/bowling";
import { formatNumber } from "../lib/format";
import { laneLineOf, traceSpeed } from "../lib/shotTrace";
import { tracerAccess } from "../lib/tracerAccess";
import type { LockedProAccess } from "../lib/pro";
import { ProPill } from "./ui/ProLock";
import { useProEntry } from "./ui/useProAction";
import type { Manufacturer } from "../types/catalog";
import { BallPickerSheet } from "./BallPickerSheet";
import { CatalogBallImage } from "./CatalogBallImage";
import { LaneVisualizerLazy } from "./LaneVisualizerLazy";
import { LineInput } from "./LineInput";
import { lockedTapBlocker } from "./lockedTapBlocker";
import { Button } from "./ui/Button";
import { IconButton } from "./ui/IconButton";
import { FIELD_DENSE_TEXTAREA, FIELD_MICRO_LABEL as floatLabel } from "./ui/field";

/** A 44pt hit region that grows upward only, the way `IconButton compact`
 *  does, for a text control in an eyebrow row with the fields right under it. */
const UPWARD_TAP_TARGET =
  'after:absolute after:-inset-x-1 after:bottom-0 after:h-11 after:content-[""]';

interface ShotDetailBarProps {
  balls: Ball[];
  ballId: number | undefined;
  onBallChange: (id: number | undefined) => void;
  intended: LineSpec | undefined;
  onIntendedChange: (line: LineSpec | undefined) => void;
  actual: LineSpec | undefined;
  onActualChange: (line: LineSpec | undefined) => void;
  notes: string;
  onNotesChange: (notes: string) => void;
  onOpenArsenal?: () => void;
  /** Standing leave the shot faces (spare attempt), undefined on a fresh rack. */
  spareLeave?: PinNumber[];
  /** Every saved spare line, for the borrow-a-line control. */
  spareLines?: SpareLine[];
  /** Veto hook for a locked (completed) game, see LineInputProps. */
  onEditAttempt?: () => boolean;
  /** True while the game is locked, passed to the fields so a focus they were
   *  never granted cannot ask to edit. See LineInputProps. */
  locked?: boolean;
  /** The trace kept on this shot, if it was traced (ADR-285). */
  trace?: ShotTrace;
  /**
   * Opens the shot tracer for this shot; `use` keeps what it measured. Left
   * out where the tracer can't be opened from here, and then the shot only
   * shows a trace it already has.
   */
  onOpenTracer?: (spare: boolean, use: (saved: { trace: ShotTrace; line: LineSpec }) => void) => void;
  /** A trace kept: its line becomes the Actual line, and the trace is kept beside it, in one write. */
  onTraced?: (line: LineSpec, trace: ShotTrace) => void;
  /** True while the "Edit this completed game?" confirm (raised by
   *  onEditAttempt) is open, passed through to the nested LaneVisualizer so
   *  it suspends its own Escape/focus-trap while that confirm sits on top. */
  editPromptOpen?: boolean;
}

// Every field is always editable; remounting (via `key`) per selected shot
// resets local line text to that shot's stored values.
export function ShotDetailBar({
  balls,
  ballId,
  onBallChange,
  intended,
  onIntendedChange,
  actual,
  onActualChange,
  notes,
  onNotesChange,
  onOpenArsenal,
  spareLeave,
  spareLines = [],
  onEditAttempt,
  locked = false,
  editPromptOpen,
  trace,
  onOpenTracer,
  onTraced
}: ShotDetailBarProps) {
  const proAccess = useProAccess();
  const { locked: proLocked } = proAccess;
  const [showViz, setShowViz] = useState<"intended" | "actual" | null>(null);
  const [showLinePicker, setShowLinePicker] = useState(false);
  const [showBallPicker, setShowBallPicker] = useState(false);
  const blockLockedTap = lockedTapBlocker(onEditAttempt);
  const selectedBall = balls.find((b) => b.id === ballId);
  const selectedSnap = selectedBall?.catalog_snapshot;
  const driftModel = useDriftModel();
  const isSpareAttempt = !!spareLeave?.length;
  // A breakpoint is a straight-ball concept, not a spare-shot one (ADR-035
  // amends ADR-031): shooting a leave with a hooking ball has a real apex, and
  // the lane view already draws it. Only a plastic spare ball, aimed at the pin
  // rather than at a board down the lane, has no breakpoint to read.
  const hidesBreakpoint = isSpareAttempt && !!selectedBall?.is_spare_ball;

  // A spare thrown straight, so its laydown follows the walk toward the target
  // (ADR-291). A strike ball at a leave, or a pocket leave, is a strike line.
  const straightSpare =
    !!spareLeave?.length &&
    !isPocketLeave(spareLeave) &&
    (!selectedBall || !!selectedBall.is_spare_ball);

  const slideOf = (line: LineSpec) =>
    straightSpare
      ? spareSlide(line, driftModel)
      : line.stance != null
        ? deriveSlide(line.stance, driftModel)
        : undefined;
  const derivedSlide = intended && slideOf(intended);
  const derivedLaydown = straightSpare
    ? intended && spareLaydown(intended, driftModel)
    : intended?.laydown ??
      (intended?.stance != null ? deriveLaydown(intended.stance, driftModel) : undefined);

  // Legacy Actual lines (ADR-032) stored a stance. Show its derived slide so the
  // box is never blank; the stored row is left alone until the shot is edited.
  const actualView: LineSpec | undefined = actual
    ? {
        ...actual,
        slide:
          actual.slide ??
          (actual.stance != null ? deriveSlide(actual.stance, driftModel) : undefined)
      }
    : actual;
  const actualLaydown =
    actualView?.laydown ??
    (actualView?.slide != null
      ? deriveLaydownFromSlide(actualView.slide, driftModel)
      : undefined);

  const apexFor = (line: LineSpec | undefined, laydown: number | undefined) =>
    hidesBreakpoint || !line
      ? null
      : derivedApexForDisplay({ ...line, laydown });
  const derivedBreakpoint = apexFor(intended, derivedLaydown);
  const actualBreakpoint = apexFor(actualView, actualLaydown);

  // Keep stance/laydown in sync (ADR-030 drift model): whichever one the user
  // just edited (typed stance here, or dragged laydown in the visualizer)
  // drives the other. Only reacts to user edits routed through this handler,
  // carry-forward/prefill paths set intendedLine directly and skip it.
  // No guard here: every caller is already gated, the LineInput vets its own
  // edits, and the visualizer routes user drags through its onEditAttempt (its
  // auto-seed effects call onChange directly and must NOT raise the prompt).
  function handleIntendedChange(next: LineSpec | undefined, onLane = false) {
    if (!next) { onIntendedChange(next); return; }
    if (straightSpare) {
      onIntendedChange(syncSpareLine(intended, next, driftModel, { onLane }));
      return;
    }
    const merged = { ...next };
    if (merged.stance !== intended?.stance && merged.stance != null) {
      merged.laydown = deriveLaydown(merged.stance, driftModel);
    } else if (merged.laydown !== intended?.laydown && merged.laydown != null) {
      merged.stance = deriveStanceFromLaydown(merged.laydown, driftModel);
    }
    onIntendedChange(merged);
  }

  // Actual lines are slide-based (ADR-032): slide ⇄ laydown keep each other in
  // sync across the release offset, with no drift step. A legacy `stance` is
  // dropped on the first edit, slide is the field of record from then on.
  function handleActualChange(next: LineSpec | undefined) {
    if (!next) { onActualChange(next); return; }
    const merged = { ...next };
    if (merged.slide !== actualView?.slide && merged.slide != null) {
      merged.laydown = deriveLaydownFromSlide(merged.slide, driftModel);
    } else if (merged.laydown !== actualView?.laydown && merged.laydown != null) {
      merged.slide = deriveSlideFromLaydown(merged.laydown, driftModel);
    }
    if (merged.slide != null) delete merged.stance;
    onActualChange(merged);
  }

  /** The tracer's line comes in measured at the foul line, so its slide is derived (ADR-032), never typed. */
  function keepTrace(saved: { trace: ShotTrace; line: LineSpec }) {
    const line = laneLineOf(saved.line);
    if (line.laydown != null) line.slide = deriveSlideFromLaydown(line.laydown, driftModel);
    onTraced?.(line, saved.trace);
  }

  function openTracer() {
    if (!onOpenTracer) return;
    if (onEditAttempt && !onEditAttempt()) return;
    onOpenTracer(isSpareAttempt, keepTrace);
  }

  // One icon control per line, sitting in that line's eyebrow row. Full-width
  // "View … line" buttons cost 72px of the panel's height for two taps that are
  // reachable from the derived chain underneath as well. `compact` for the same
  // reason: a full 44px box would set the height of a row that otherwise holds
  // a 17px word, and this panel has to fit beside the pin grid without the page
  // scrolling. The 44pt hit region survives it.
  const viewButton = (which: "intended" | "actual") => (
    <IconButton
      compact
      label={which === "intended" ? t`View intended line` : t`View actual line`}
      title={which === "intended" ? t`View intended line on the lane` : t`View actual line on the lane`}
      onClick={() => setShowViz(which)}
    >
      <Eye size={14} aria-hidden="true" />
    </IconButton>
  );

  // Borrowing another leave's line is offered only where it helps: at a leave
  // this bowler has never written down. With a line already saved for it, the
  // box is already holding the right answer. A pocket leave is shot on the
  // strike line, so it never offers one (ADR-123).
  const hasSavedLine = Boolean(
    spareLeave && savedSpareLine(spareLines, spareLeave)?.line
  );
  const intendedActions =
    spareLeave && !hasSavedLine && !isPocketLeave(spareLeave) ? (
      <div className="flex items-center gap-1">
        <IconButton
          compact
          label={t`Use another leave's line`}
          title={t`Borrow a saved spare line for this shot`}
          onClick={() => setShowLinePicker(true)}
        >
          <Crosshair size={14} aria-hidden="true" />
        </IconButton>
        {viewButton("intended")}
      </div>
    ) : (
      viewButton("intended")
    );

  function copyIntended() {
    if (!intended) return;
    if (onEditAttempt && !onEditAttempt()) return;
    const { stance: _stance, ...rest } = intended;
    handleActualChange({ ...rest, slide: slideOf(intended) });
  }

  return (
    <div className="divide-y divide-edge rounded-xl border border-edge bg-surface px-2.5">
      {/* Ball: the chosen ball IS the control, its thumbnail and name, tapped to
          open the picker. No "Ball" eyebrow, no select chrome, no second icon. */}
      <div className="flex items-center py-1">
        {balls.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              if (onEditAttempt && !onEditAttempt()) return;
              setShowBallPicker(true);
            }}
            aria-label={
              selectedBall
                ? t`Ball: ${{ name: selectedBall.name }}. Tap to change`
                : t`Ball: none. Tap to change`
            }
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg py-0.5 text-left hover:bg-surface-muted"
          >
            <span className="h-7 w-7 shrink-0">
              {selectedSnap ? (
                <CatalogBallImage
                  src={selectedSnap.imageThumb}
                  alt=""
                  brand={selectedSnap.brand as Manufacturer}
                  size="thumb"
                />
              ) : (
                <span className="block h-full w-full rounded-full bg-edge" aria-hidden="true" />
              )}
            </span>
            <span
              className={`min-w-0 flex-1 truncate text-xs font-semibold ${
                selectedBall ? "text-ink" : "text-ink-secondary"
              }`}
            >
              {selectedBall?.name ?? t`No ball`}
              {selectedBall?.is_spare_ball && (
                <span className="ml-1.5 rounded-full border border-edge-strong px-1.5 py-0.5 text-caption-2 font-bold uppercase tracking-wide text-ink-secondary">
                  {t({ message: "Spare", context: "spare ball badge", comment: "Bowling term: marks a ball as a spare ball, the plastic ball used to shoot at spares. A small badge beside the ball name." })}
                </span>
              )}
            </span>
          </button>
        ) : (
          <Button variant="ghost" onClick={onOpenArsenal} className="text-xs">
            <Plus size={14} aria-hidden="true" />
            {t`Add a ball`}
          </Button>
        )}
      </div>

      {showBallPicker && (
        <BallPickerSheet
          balls={balls}
          ballId={ballId}
          onSelect={onBallChange}
          onClose={() => setShowBallPicker(false)}
          onOpenArsenal={onOpenArsenal}
        />
      )}

      <div className="py-2.5">
        <LineInput
          label={t`Intended`}
          value={intended}
          onChange={(l) => handleIntendedChange(l)}
          showPresets
          onEditAttempt={onEditAttempt}
          locked={locked}
          derivedSlide={derivedSlide}
          derivedLaydown={derivedLaydown}
          derivedBreakpoint={derivedBreakpoint}
          onLaydownTap={() => setShowViz("intended")}
          action={intendedActions}
        />
      </div>

      {/* Actual may stay blank. "As intended" copies the Intended line in, for
          a shot thrown as planned, and is the only thing that does: a focus
          used to autofill it, so a near miss on a control above recorded an
          Actual line the bowler never chose (ADR-114). The intended line is
          stance-based, so its foul-line board converts to a slide on the way in. */}
      <div className="py-2.5">
        <LineInput
          label={t`Actual`}
          value={actualView}
          onChange={handleActualChange}
          foulField="slide"
          onEditAttempt={onEditAttempt}
          locked={locked}
          derivedLaydown={actualLaydown}
          derivedBreakpoint={actualBreakpoint}
          onLaydownTap={() => setShowViz("actual")}
          action={
            !actual && lineHasValue(intended) && !locked ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={copyIntended}
                  className={`relative whitespace-nowrap text-caption-2 font-bold text-accent active:opacity-60 ${UPWARD_TAP_TARGET}`}
                >
                  {t`As intended`}
                </button>
                {viewButton("actual")}
              </div>
            ) : (
              viewButton("actual")
            )
          }
        />
        {(trace || onOpenTracer) && (
          <TraceRow trace={trace} access={proAccess} onOpen={onOpenTracer && onTraced ? openTracer : undefined} />
        )}
      </div>

      {showLinePicker && (
        <SpareLinePickerSheet
          spareLines={spareLinesShown(spareLines)}
          onPick={(line) => {
            if (onEditAttempt && !onEditAttempt()) return;
            handleIntendedChange({ ...intended, ...line });
            setShowLinePicker(false);
          }}
          onClose={() => setShowLinePicker(false)}
        />
      )}

      {showViz && (
        <LaneVisualizerLazy
          title={showViz === "actual" ? t`Actual line` : t`Intended line`}
          line={
            showViz === "actual"
              ? actualView
              : straightSpare && intended
                ? withSpareLaydown(intended, driftModel)
                : intended
          }
          // Drawn in full and not movable without Pro, here as in the sandbox:
          // the boards are still typed into the fields above, which is
          // recording and stays free (ADR-165).
          onChange={
            proLocked ? undefined : showViz === "actual" ? handleActualChange : (l) => handleIntendedChange(l, true)
          }
          // The Pro page opens above the lane, so back returns to it (ADR-175).
          editLocked={proLocked}
          onEditAttempt={onEditAttempt}
          // The actual line records where the ball finished, so it opens with the
          // foul line and arrows pinned: the first thing you can drag is the
          // final board, and the path re-solves back to what you entered.
          defaultLocks={showViz === "actual" ? ["laydown", "target"] : undefined}
          spare={isSpareAttempt}
          leave={spareLeave}
          onClose={() => setShowViz(null)}
          suspended={editPromptOpen}
        />
      )}

      {/* Notes: fixed height and scrolled internally rather than auto-grown, so
          a long note can't push the rest of the panel off-screen. The height is
          set for the phone, where index.css forces every form control to 16px
          to stop iOS zooming on focus: four lines at 16px, not the lines of 11px
          that the desktop size would suggest. */}
      <div className="py-2.5">
        <label className="block">
          <span className={`${floatLabel} pb-1`}>{t`Notes`}</span>
          <textarea
            value={notes}
            onPointerDown={blockLockedTap}
            onChange={(e) => {
              if (onEditAttempt && !onEditAttempt()) return;
              onNotesChange(e.target.value);
            }}
            onFocus={(e) => {
              // Same as the board fields: iOS grants focus the pointerdown veto
              // was supposed to deny, and a focused field re-raises the edit
              // prompt when the overlay restores focus on close.
              if (locked) e.currentTarget.blur();
            }}
            onBlur={() => {
              const trimmed = notes.trim();
              if (trimmed !== notes) onNotesChange(trimmed);
            }}
            rows={2}
            placeholder={t`This shot…`}
            className={`${FIELD_DENSE_TEXTAREA} h-28 overflow-y-auto text-caption-2`}
          />
        </label>
      </div>
    </div>
  );
}

/**
 * Under the Actual line: what a trace measured that a line can't hold (the
 * speed, the entry angle), and the way to trace the shot from a video
 * (ADR-285). Locked like the tracer's own row in Settings (ADR-282): open
 * with Pro or the free trace, a Pro mark once that is spent, and not shown in
 * the Android app.
 */
function TraceRow({ trace, access, onOpen }: { trace?: ShotTrace; access: ReturnType<typeof useProAccess>; onOpen?: () => void }) {
  const tracer = tracerAccess(access.locked);
  const canOpen = onOpen && tracer !== "hidden";
  if (!trace && !canOpen) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-3">
      {trace && (
        <p data-testid="shot-trace" className="py-1 text-caption-2 font-semibold text-ink">
          {traceLine(trace)}
        </p>
      )}
      {canOpen &&
        (tracer === "locked" && access.locked ? (
          <LockedTraceButton access={access} again={!!trace} />
        ) : (
          <TraceButton again={!!trace} onClick={onOpen} />
        ))}
    </div>
  );
}

function TraceButton({ again, onClick, trailing }: { again: boolean; onClick: () => void; trailing?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex min-h-11 min-w-0 items-center gap-1.5 text-left text-caption-2 font-bold text-accent active:opacity-60"
    >
      <Video size={14} aria-hidden="true" className="shrink-0" />
      {again ? t`Trace again` : t`Trace from video`}
      {trailing}
    </button>
  );
}

function LockedTraceButton({ access, again }: { access: LockedProAccess; again: boolean }) {
  const entry = useProEntry(access);
  return (
    <>
      <TraceButton again={again} onClick={entry.start} trailing={<ProPill srLabel={entry.label} />} />
      {entry.dialog}
    </>
  );
}

/** A trace in one line: the speed off the hand and the entry angle, where it read them. */
function traceLine(trace: ShotTrace): string {
  const speed = traceSpeed(trace);
  const angle = trace.entry_angle;
  if (speed !== undefined && angle !== undefined)
    return t`Traced: ${{ speed: formatNumber(speed, 1) }} mph, ${{ angle: formatNumber(angle, 1) }}° entry`;
  if (speed !== undefined) return t`Traced: ${{ speed: formatNumber(speed, 1) }} mph`;
  if (angle !== undefined) return t`Traced: ${{ angle: formatNumber(angle, 1) }}° entry`;
  return t`Traced from video`;
}
