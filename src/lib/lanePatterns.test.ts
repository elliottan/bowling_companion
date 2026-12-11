import { describe, expect, it } from "vitest";
import {
  framePatternId,
  framePatternName,
  gamePatternIds,
  gameSlotCount,
  hasLaneOverride,
  lanePatternSlot,
  normalizeLanePatternIds,
  overridePatternIds,
  sessionPatternNames,
  slotPatternId,
  withSlotPattern
} from "./lanePatterns";
import type { Game } from "../types/bowling";

/** A game on lanes 7 and 8, frame 1 on 8, lane 8 on pattern 5. */
const pair: Pick<Game, "lanes" | "start_lane" | "lane_number" | "lane_pattern_ids"> = {
  lanes: ["7", "8"],
  start_lane: "8",
  lane_pattern_ids: [null, 5]
};

describe("lanePatternSlot", () => {
  it("follows the lane a frame is on, whichever lane starts", () => {
    expect(lanePatternSlot(pair, 1)).toBe(1);
    expect(lanePatternSlot(pair, 2)).toBe(0);
    expect(lanePatternSlot(pair, 10)).toBe(0);
    expect(lanePatternSlot({ ...pair, start_lane: "7" }, 1)).toBe(0);
  });

  it("is slot 0 for one lane, none, or no game", () => {
    expect(lanePatternSlot({ lanes: ["4"] }, 2)).toBe(0);
    expect(lanePatternSlot({ lanes: [] }, 2)).toBe(0);
    expect(lanePatternSlot({ lane_number: "4" }, 2)).toBe(0);
    expect(lanePatternSlot(undefined, 2)).toBe(0);
  });
});

describe("a frame's pattern", () => {
  it("is the lane's override, else the session's", () => {
    expect(framePatternId(3, pair, 1)).toBe(5);
    expect(framePatternId(3, pair, 2)).toBe(3);
    expect(slotPatternId(3, undefined, 1)).toBe(3);
    expect(framePatternId(undefined, { lanes: ["7"] }, 1)).toBeUndefined();
  });

  it("ignores the second slot while the game is on one lane", () => {
    expect(framePatternId(3, { lanes: ["7"], lane_pattern_ids: [null, 5] }, 2)).toBe(3);
    expect(gamePatternIds(3, { lanes: ["7"], lane_pattern_ids: [null, 5] })).toEqual([3]);
  });

  it("lists each pattern a game was on once", () => {
    expect(gamePatternIds(3, pair)).toEqual([3, 5]);
    expect(gamePatternIds(3, { lanes: ["7", "8"] })).toEqual([3]);
    expect(gamePatternIds(3, { lanes: ["7", "8"], lane_pattern_ids: [6, 6] })).toEqual([6]);
    expect(gameSlotCount(pair)).toBe(2);
    expect(gameSlotCount({ lanes: ["7"] })).toBe(1);
  });

  it("knows when a game leaves the session's pattern", () => {
    expect(hasLaneOverride(3, pair)).toBe(true);
    expect(hasLaneOverride(3, { lanes: ["7", "8"] })).toBe(false);
    expect(hasLaneOverride(3, { lanes: ["7"], lane_pattern_ids: [9] })).toBe(true);
  });
});

describe("storing overrides", () => {
  it("keeps no copy of the session's pattern and no trailing nulls", () => {
    expect(normalizeLanePatternIds(3, [3, 5])).toEqual([null, 5]);
    expect(normalizeLanePatternIds(3, [5, 3])).toEqual([5]);
    expect(normalizeLanePatternIds(3, [3, 3])).toBeUndefined();
    expect(normalizeLanePatternIds(3, [null, undefined])).toBeUndefined();
    expect(normalizeLanePatternIds(3, undefined)).toBeUndefined();
    expect(normalizeLanePatternIds(undefined, [4, 5, 6])).toEqual([4, 5]);
  });

  it("sets and clears one slot", () => {
    expect(withSlotPattern(3, undefined, 1, 5)).toEqual([null, 5]);
    expect(withSlotPattern(3, [null, 5], 0, 6)).toEqual([6, 5]);
    expect(withSlotPattern(3, [6, 5], 1, undefined)).toEqual([6]);
    expect(withSlotPattern(3, [6], 0, 3)).toBeUndefined();
  });

  it("collects the patterns a session's games point at", () => {
    expect(overridePatternIds([{ lane_pattern_ids: [null, 5] }, { lane_pattern_ids: [6, 5] }, {}])).toEqual([5, 6]);
  });
});

describe("pattern names", () => {
  const session = { oil_pattern_id: 3, oil_pattern: "Chromium", lane_pattern_names: { 5: "Badger" } };

  it("names a frame's pattern", () => {
    expect(framePatternName(session, pair, 1)).toBe("Badger");
    expect(framePatternName(session, pair, 2)).toBe("Chromium");
  });

  it("names a pattern a session holds only by name", () => {
    expect(framePatternName({ oil_pattern: "House" }, { lanes: ["1"] }, 1)).toBe("House");
  });

  it("names every pattern a night was bowled on", () => {
    expect(sessionPatternNames(session, [pair])).toEqual(["Chromium", "Badger"]);
    expect(sessionPatternNames(session, [])).toEqual(["Chromium"]);
    // Every lane overridden: the night never touched its own pattern.
    expect(sessionPatternNames(session, [{ lanes: ["7"], lane_pattern_ids: [5] }])).toEqual(["Badger"]);
  });
});
