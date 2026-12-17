import type { GrayFrame, Point } from "./types";

/**
 * The ball lands (owner, 2026-12-15): while it is in the air, the lane shows
 * as a bright band between the ball's underside and its mirror image, and
 * darker again further into the mirror image; once it rolls, the ball and its
 * mirror image meet, and from the ball's centre to its mirror image's the
 * picture only brightens. `landingBump` measures that: the brightness from
 * the ball's centre along "down" to its mirror image's, as a fraction from the
 * ball's own darkness to the lane's beside it, and the most any point along it
 * stands above some point further on. A rolling ball gives about 0 to 0.3, a
 * ball in the air 0.5 and over.
 *
 * Measured on the owner's landing frames: 6602189354812137706 0.57, 0.75 and
 * 0.62 on frames 58 to 60, 0.14 on 61 (the owner's); IMG_9365 0.57 on 182,
 * 0.31 on 183 (the owner's); IMG_2434 0.64 on 56, 0.05 on 58 (the owner's 57
 * or 58); IMG_1996 0.59 into frame 452, 0.05 on 454 (the owner's 448 to 453).
 * A white ball (IMG_2438) mirrors bright: it reads 0.4 to 0.6 on the lane
 * and lands by it on frame 82, the owner's 80.
 */
export function landingBump(f: GrayFrame, centre: Point, reflection: Point, r: number): number | null {
  const dx = reflection.x - centre.x;
  const dy = reflection.y - centre.y;
  const len = Math.hypot(dx, dy);
  if (!(len > 1) || !(r > 1)) return null;
  const ux = dx / len;
  const uy = dy / len;
  const at = (x: number, y: number): number | null => {
    const xi = Math.round(x);
    const yi = Math.round(y);
    return xi < 0 || yi < 0 || xi >= f.width || yi >= f.height ? null : f.data[yi * f.width + xi];
  };
  // Across the line, a quarter radius either side, every half pixel.
  const across = (along: number, half: number): number | null => {
    let sum = 0;
    let n = 0;
    for (let k = -half; k <= half; k += 0.5) {
      const v = at(centre.x + ux * along - uy * k, centre.y + uy * along + ux * k);
      if (v !== null) {
        sum += v;
        n++;
      }
    }
    return n ? sum / n : null;
  };
  const ball = across(0.4 * r, 0.3 * r);
  const sides = [1, -1].map((s) => at(centre.x + (ux * len) / 2 - uy * s * 1.6 * r, centre.y + (uy * len) / 2 + ux * s * 1.6 * r)).filter((v): v is number => v !== null);
  if (ball === null || !sides.length) return null;
  const lane = sides.reduce((a, b) => a + b, 0) / sides.length;
  const span = Math.max(1, lane - ball);
  const prof: number[] = [];
  for (let t = 0; t <= len; t += 0.5) {
    const v = across(t, 0.25 * r);
    if (v !== null) prof.push((v - ball) / span);
  }
  let bump = 0;
  let after = Infinity;
  for (let i = prof.length - 1; i >= 0; i--) {
    if (after < Infinity) bump = Math.max(bump, prof[i] - after);
    after = Math.min(after, prof[i]);
  }
  return bump;
}

/** At or under this the ball is rolling (`landingBump`). */
export const LANDED_BUMP = 0.4;

/**
 * The ball that is down for the next frame too may still be a little off the
 * lane in it: a ball that touches and bounces once (IMG_2986, the owner
 * 2026-12-17: "the ball bounces up and then comes back down", the touchdown
 * its first touch on frame 206) reads 0.32 on 207 and 0.43 on 208.
 */
export const CONFIRM_BUMP = 0.45;

/**
 * The first of `bumps` (in sighting order, `null` where not measured) under
 * `LANDED_BUMP` with the next measured one under `CONFIRM_BUMP`, or -1. The
 * touchdown is the ball's first touch, bounce or not. A lone low one between
 * high ones is the light catching the ball, not the landing (IMG_1996 frame
 * 446, 0.14 with 0.59 next).
 */
export function landedAt(bumps: readonly (number | null)[]): number {
  for (let i = 0; i < bumps.length; i++) {
    const b = bumps[i];
    if (b === null || b >= LANDED_BUMP) continue;
    const next = bumps.slice(i + 1).find((x) => x !== null);
    if (next === undefined || next < CONFIRM_BUMP) return i;
  }
  return -1;
}
