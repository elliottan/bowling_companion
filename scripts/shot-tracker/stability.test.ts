import { describe, expect, it } from "vitest";
import { spreads, tweakOf } from "./stability";

describe("tweakOf", () => {
  it("is nothing for the plain read and the phone's decode", () => {
    expect(tweakOf("0")).toBeNull();
    expect(tweakOf("phone")).toBeNull();
  });

  it("moves every level by an offset, clamped", () => {
    const g = Uint8ClampedArray.from([0, 1, 128, 254, 255]);
    expect([...tweakOf("+1")!(g)]).toEqual([1, 2, 129, 255, 255]);
    expect([...tweakOf("-2")!(g)]).toEqual([0, 0, 126, 252, 253]);
    // The frame given is left as it was.
    expect([...g]).toEqual([0, 1, 128, 254, 255]);
  });

  it("bends the levels by a gamma, keeping black and white", () => {
    const out = tweakOf("g1.02")!(Uint8ClampedArray.from([0, 128, 255]));
    expect(out[0]).toBe(0);
    expect(out[2]).toBe(255);
    expect(out[1]).toBeLessThan(128);
    expect(tweakOf("g0.98")!(Uint8ClampedArray.from([128]))[0]).toBeGreaterThan(128);
  });

  it("refuses a tweak it does not know", () => {
    expect(() => tweakOf("bright")).toThrow(/tweak bright/);
  });
});

describe("spreads", () => {
  it("gives each reading's largest minus smallest, and says when it was lost or changed state", () => {
    const s = spreads([
      { readings: { laydown: "17.6929", arrows: "12.1", pins: "14.67", entrySpeed: "10.5e" } },
      { readings: { laydown: "13.3400", arrows: "12.3", pins: null, entrySpeed: "15.5" } }
    ]);
    expect(s.laydown).toBe("4.35");
    expect(s.arrows).toBe("0.20");
    expect(s.pins).toBe("0.00 lost");
    expect(s.entrySpeed).toBe("5.00 state");
    expect(s.breakpoint).toBe("-");
  });
});
