import { describe, expect, it } from "vitest";
import type { LineSpec, PinNumber } from "../types/bowling";
import { DEFAULT_DRIFT_MODEL, deriveLaydown, syncStanceLaydown } from "./driftModel";
import { BALL_PIN_BOARDS, skidBoardAt } from "./laneGeometry";
import { spareAimPoint } from "./spareAim";
import { spareLaydown, spareSlide, syncSpareLine, withSpareLaydown } from "./spareWalk";

const model = DEFAULT_DRIFT_MODEL;
const measured = { ...model, drift: { outside: 0, middle: 0, inside: 2 } };

/** Boards between where a straight ball ends up and the pin. */
function missBy(line: LineSpec, pin: PinNumber): number {
  const aim = spareAimPoint([pin], "right")!;
  return Math.abs(skidBoardAt(spareLaydown(line, model)!, line.target!, aim.feet) - aim.board);
}

describe("a spare line walked toward its target", () => {
  it.each([[10, 36], [6, 33], [3, 30]] as const)(
    "3-6-9 from a 10 pin line: the %i pin, feet on %i over 20, ends at the pin",
    (pin, stance) => {
      expect(missBy({ stance, target: 20 }, pin)).toBeLessThan(2);
    }
  );

  // The usual advice for a right-hander's 10 pin: feet on about 35, over the
  // middle arrow or a little right of it.
  it.each([20, 19, 18.5])("feet on 35 over %d hits the 10 pin", (target) => {
    expect(missBy({ stance: 35, target }, 10)).toBeLessThan(BALL_PIN_BOARDS);
  });

  it("moves the slide with the laydown, a release offset apart", () => {
    const line = { stance: 36, target: 20 };
    expect(spareLaydown(line, model)).toBe(25.5);
    expect(spareSlide(line, model)).toBe(31.5);
  });

  it("falls back to the plain laydown until there is a target", () => {
    expect(spareLaydown({ stance: 36 }, model)).toBe(30);
    expect(spareSlide({ target: 20 }, model)).toBeUndefined();
  });
});

describe("what it leaves alone", () => {
  it("replaces a laydown the app wrote from the stance", () => {
    const old = { stance: 36, target: 20, laydown: 30 };
    expect(withSpareLaydown(old, model)).toEqual({ ...old, laydown: 25.5 });
    expect(old.laydown).toBe(30);
  });

  it("keeps a laydown set on the lane", () => {
    const line = { stance: 36, target: 20, laydown: 30, final_board: 3 };
    expect(withSpareLaydown(line, model)).toBe(line);
    expect(spareSlide(line, model)).toBe(36);
  });

  it("keeps to the drift a bowler measured", () => {
    const line = { stance: 36, target: 20 };
    expect(spareLaydown(line, measured)).toBe(deriveLaydown(36, measured));
    expect(spareSlide(line, measured)).toBe(34);
    const next = { stance: 33, target: 20 };
    expect(syncSpareLine(line, next, measured)).toEqual(syncStanceLaydown(line, next, measured));
  });

  it("keeps a strike line on the drift model", () => {
    const strike = { stance: 25, target: 12, breakpoint: 7 };
    expect(spareLaydown(strike, model)).toBe(19);
    expect(spareSlide(strike, model)).toBe(25);
  });
});

describe("syncSpareLine", () => {
  const line = { stance: 36, target: 20, laydown: 30 }; // saved before ADR-291

  it("moves the laydown for a typed stance or target", () => {
    expect(syncSpareLine(line, { ...line, stance: 33 }, model).laydown).toBe(24);
    expect(syncSpareLine(line, { ...line, target: 22 }, model).laydown).toBe(26.5);
  });

  it("does not refill a stance being cleared", () => {
    expect(syncSpareLine(line, { ...line, stance: undefined }, model).stance).toBeUndefined();
  });

  it("does not read opening the lane as a drag", () => {
    const seeded = { ...withSpareLaydown(line, model), final_board: 3, final_distance: 62.6 };
    expect(syncSpareLine(line, seeded, model, { onLane: true })).toEqual(seeded);
  });

  it("on the lane, a new target leaves the laydown and a dragged laydown moves the stance", () => {
    const shown = { ...line, laydown: 25.5, final_board: 3 };
    expect(syncSpareLine(shown, { ...shown, target: 21 }, model, { onLane: true })).toEqual({ ...shown, target: 21 });
    const dragged = syncSpareLine(shown, { ...shown, laydown: 24 }, model, { onLane: true });
    expect(dragged).toEqual({ ...shown, laydown: 24, stance: 33 });
  });
});
