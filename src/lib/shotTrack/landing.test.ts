import { describe, expect, it } from "vitest";
import { LANDED_BUMP, landedAt, landingBump } from "./landing";
import type { GrayFrame } from "./types";

/** A bright lane with a dark ball at (cx, cy) and its mirror image `drop` below, at `mirror` grey. */
function scene(gap: number): { f: GrayFrame; centre: { x: number; y: number }; mirror: { x: number; y: number }; r: number } {
  const width = 120;
  const height = 160;
  const data = new Uint8Array(width * height).fill(220);
  const r = 15;
  const centre = { x: 60, y: 50 };
  const mirror = { x: 60, y: 50 + 2 * r + gap };
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (Math.hypot(x - centre.x, y - centre.y) <= r) data[y * width + x] = 30;
      else if (Math.hypot(x - mirror.x, y - mirror.y) <= r) data[y * width + x] = 120;
    }
  return { f: { width, height, data, t: 0 }, centre, mirror, r };
}

describe("landingBump", () => {
  it("is near nothing for a ball resting on its mirror image", () => {
    // On the lane the two discs run into each other: no lane shows between.
    const s = scene(-2);
    expect(landingBump(s.f, s.centre, s.mirror, s.r)).toBeLessThan(LANDED_BUMP);
  });

  it("is high for a bright band between the ball and its mirror image", () => {
    const s = scene(8);
    expect(landingBump(s.f, s.centre, s.mirror, s.r)).toBeGreaterThan(0.5);
  });

  it("measures nothing with no length to look along", () => {
    const s = scene(0);
    expect(landingBump(s.f, s.centre, s.centre, s.r)).toBeNull();
  });
});

describe("landedAt", () => {
  it("takes the first low bump the next measured one confirms", () => {
    // 6602189354812137706 frames 58 to 64.
    expect(landedAt([0.57, 0.75, 0.62, 0.14, 0.08, 0.04])).toBe(3);
  });

  it("passes a lone low bump between high ones", () => {
    // IMG_1996 frames 444 to 456, every other.
    expect(landedAt([0.6, 0.14, 0.59, 0.59, 0.4, 0.05, 0.09])).toBe(5);
  });

  it("skips what was not measured", () => {
    expect(landedAt([0.7, null, 0.2, null, 0.1])).toBe(2);
  });

  it("takes the first touch of a ball that bounces once", () => {
    // IMG_2986 frames 206 to 210: down on 207, up a little on 208.
    expect(landedAt([0.73, 0.32, 0.43, 0.41, 0.18])).toBe(1);
  });

  it("finds nothing where the bump never settles", () => {
    expect(landedAt([1.26, 0.56, 0.43, 0.54, 0.6, 0.5])).toBe(-1);
  });
});
