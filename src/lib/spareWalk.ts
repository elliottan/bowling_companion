import type { LineSpec } from "../types/bowling";
import {
  deriveLaydown,
  deriveSlide,
  deriveSlideFromLaydown,
  syncStanceLaydown,
  type DriftModel
} from "./driftModel";
import { arrowFeet } from "./laneGeometry";

/**
 * Where a straight spare ball is laid down, for a bowler who walks toward their
 * target (ADR-291).
 *
 * The ball travels one straight line from the hand at the start of the approach,
 * over the foul line, to the target at the arrows. So the laydown sits part of
 * the way between where the ball starts and the target, and moves about half as
 * far as the feet do. That is what makes the 3-6-9 system work: 3 boards with
 * the feet is about one pin at the deck.
 *
 * For a spare ball line only. A strike line, and a leave shot with a strike
 * ball, keep the drift model as it is (ADR-030). Boards are hand-relative
 * (ADR-028), so nothing here mirrors for the hand.
 */

/** Feet behind the foul line where the walk starts: the first set of approach
 *  dots. The other set is at 15 ft, which moves a laydown by half a board. */
export const APPROACH_FEET = 12;

const STANCE_MAX = 50; // the approach is wider than the lane; matches the stance field

const snap = (b: number, max: number) => Math.max(1, Math.min(max, Math.round(b * 2) / 2));

/** The walk is assumed only while no drift is set. A drift the bowler measured
 *  says how they walk, and wins. */
export function walksToTarget(model: DriftModel): boolean {
  const { outside, middle, inside } = model.drift;
  return outside === 0 && middle === 0 && inside === 0;
}

/** A line carrying a breakpoint is a strike line (ADR-024), whatever it is shot at. */
const usesWalk = (line: LineSpec, model: DriftModel) =>
  walksToTarget(model) && line.breakpoint == null;

/** How much of the sideways gap to the target is left at the foul line. */
const gapLeft = (target: number) => arrowFeet(target) / (arrowFeet(target) + APPROACH_FEET);

function laydownFor(stance: number, target: number | undefined, model: DriftModel): number {
  if (target == null) return deriveLaydown(stance, model);
  const start = stance - model.release_offset;
  return snap(target + (start - target) * gapLeft(target), 39);
}

function stanceFor(laydown: number, target: number, model: DriftModel): number {
  return snap(target + (laydown - target) / gapLeft(target) + model.release_offset, STANCE_MAX);
}

/**
 * The laydown to show for a spare ball line. A stored one is used only when it
 * was set on the lane, which always leaves a `final_board` behind: any other
 * was written by the app from the stance, and lines saved before ADR-291 hold
 * the old answer.
 */
export function spareLaydown(line: LineSpec, model: DriftModel): number | undefined {
  const setOnLane = line.laydown != null && line.final_board != null;
  if (line.stance == null || setOnLane) return line.laydown;
  if (!usesWalk(line, model)) return line.laydown ?? deriveLaydown(line.stance, model);
  return laydownFor(line.stance, line.target, model);
}

/** The slide board that goes with `spareLaydown`. */
export function spareSlide(line: LineSpec, model: DriftModel): number | undefined {
  if (line.stance == null) return undefined;
  const laydown = spareLaydown(line, model);
  return usesWalk(line, model) && laydown != null
    ? deriveSlideFromLaydown(laydown, model)
    : deriveSlide(line.stance, model);
}

/** The line as it is drawn: with its laydown filled in. Never written back by itself. */
export function withSpareLaydown(line: LineSpec, model: DriftModel): LineSpec {
  const laydown = spareLaydown(line, model);
  return laydown === line.laydown ? line : { ...line, laydown };
}

/**
 * `syncStanceLaydown` for a spare ball line. A typed stance or target moves the
 * laydown, and a dragged laydown moves the stance. On the lane the pegs stay
 * where they are put (ADR-015), so there a new target leaves the laydown alone.
 */
export function syncSpareLine(
  prev: LineSpec | undefined,
  next: LineSpec,
  model: DriftModel,
  { onLane = false }: { onLane?: boolean } = {}
): LineSpec {
  if (!usesWalk(next, model)) return syncStanceLaydown(prev, next, model);
  const stanceMoved = next.stance !== prev?.stance;
  const targetMoved = next.target !== prev?.target;
  if (next.stance != null && (stanceMoved || (targetMoved && !onLane))) {
    return { ...next, laydown: laydownFor(next.stance, next.target, model) };
  }
  // Against the laydown the lane was showing, which may not be the stored one:
  // otherwise opening the lane would read as a drag and rewrite the stance.
  const shown = prev && spareLaydown(prev, model);
  const dragged = next.laydown !== prev?.laydown && next.laydown !== shown;
  if (dragged && next.laydown != null && next.target != null) {
    return { ...next, stance: stanceFor(next.laydown, next.target, model) };
  }
  return next;
}
