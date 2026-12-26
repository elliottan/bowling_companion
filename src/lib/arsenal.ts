import { t } from "@lingui/core/macro";
import type { Ball, LayoutSystem } from "../types/bowling";
import { formatLayoutSpec, layoutSystemFor } from "./ballLayout";

/** The balls in the bag, the ones a shot or a spare ball is chosen from. A
 *  retired ball (ADR-133) is left out here and kept everywhere a ball already
 *  thrown is named. */
export function activeBalls<T extends Pick<Ball, "retired">>(balls: readonly T[]): T[] {
  return balls.filter((b) => !b.retired);
}

const nameKey = (ball: Ball) => ball.name.trim().toLowerCase();

/** Copies of one ball: the same catalog ball, or the same name typed by hand. */
const isCopy = (a: Ball, b: Ball) =>
  (a.catalog_ref_id != null && a.catalog_ref_id === b.catalog_ref_id) || nameKey(a) === nameKey(b);

/** A drilling in words: the numbers in the notation asked for, else the text a
 *  ball entered before `layout_spec` still carries (ADR-095). */
const layoutText = (ball: Ball, system: LayoutSystem) =>
  ball.layout_spec ? formatLayoutSpec(ball.layout_spec, system) : ball.layout?.trim() ?? "";

/**
 * What tells a ball apart from the other copies of it, by ball id: its weight
 * when their weights differ, its layout when their layouts do, both when both
 * do. Bowlers drill one ball several ways, and a list of names shows those as
 * the same row twice. A ball with no copy, or whose copies match it in both,
 * has no entry, so its row stays a name alone.
 */
export function copyDetails(balls: readonly Ball[], preference: LayoutSystem): Map<number, string> {
  const details = new Map<number, string>();
  for (const ball of balls) {
    if (ball.id == null) continue;
    const copies = balls.filter((b) => isCopy(ball, b));
    const differs = (read: (b: Ball) => unknown) => new Set(copies.map(read)).size > 1;
    const parts: string[] = [];
    if (ball.weight != null && differs((b) => b.weight)) parts.push(t`${{ weight: ball.weight }} lb`);
    // Compared in one notation, so a layout kept as VLS on one copy and dual
    // angle on the other is not taken for two; shown in the ball's own.
    if (differs((b) => layoutText(b, preference))) {
      parts.push(layoutText(ball, layoutSystemFor(ball.layout_spec, preference)));
    }
    const text = parts.filter(Boolean).join(" · ");
    if (text) details.set(ball.id, text);
  }
  return details;
}
