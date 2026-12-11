import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../db/bowlingDb";
import type { PinNumber } from "../types/bowling";
import { addOilPattern, collapseCatalogDuplicates, removeOilPattern } from "./ballRepository";
import {
  addGameToSession,
  addNextGameToSession,
  createSession,
  getEarlierSessionFrames,
  getGamesPerPattern,
  getSessionDetails,
  getSessionHistory,
  saveFrame,
  setGameLanePattern,
  updateSession
} from "./bowlingRepository";

/** A frame that leaves `pins` and makes them off `stance`. */
function spare(frame_number: number, pins: PinNumber[], stance: number) {
  return {
    frame_number,
    is_strike: false,
    is_spare: true,
    shots: [{ pins_standing: pins }, { pins_standing: [] as PinNumber[], intended: { stance, target: 10 } }]
  };
}

/**
 * A lane on a different pattern from its session (ADR-278): stored on the game,
 * slot for slot beside its lanes, and never as a copy of the session's own.
 */
describe("lane patterns", () => {
  let chromium: number;
  let badger: number;

  beforeEach(async () => {
    await db.delete();
    await db.open();
    chromium = await addOilPattern("Chromium");
    badger = await addOilPattern("Badger");
  });

  async function splitNight(date = "2026-11-01", alley = "Sea Bowl") {
    const sessionId = await createSession({ date, alley_name: alley, oil_pattern_id: chromium });
    const gameId = await addGameToSession(sessionId, { game_number: 1, lanes: ["7", "8"], start_lane: "7" });
    await setGameLanePattern(gameId, 1, badger);
    return { sessionId, gameId };
  }

  it("stores a lane's pattern, and nothing for the session's own", async () => {
    const { gameId } = await splitNight();
    expect((await db.games.get(gameId))?.lane_pattern_ids).toEqual([null, badger]);
    await setGameLanePattern(gameId, 0, chromium);
    expect((await db.games.get(gameId))?.lane_pattern_ids).toEqual([null, badger]);
    await setGameLanePattern(gameId, 1, undefined);
    expect((await db.games.get(gameId))?.lane_pattern_ids).toBeUndefined();
    await expect(setGameLanePattern(999, 0, badger)).rejects.toThrow();
  });

  it("carries the lanes' patterns into the next game, slot for slot", async () => {
    const { sessionId } = await splitNight();
    const next = await addNextGameToSession(sessionId);
    const game = await db.games.get(next);
    expect(game?.lanes).toEqual(["7", "8"]);
    expect(game?.start_lane).toBe("8");
    expect(game?.lane_pattern_ids).toEqual([null, badger]);
  });

  it("names the lanes' patterns on the session it reads back", async () => {
    const { sessionId } = await splitNight();
    const details = await getSessionDetails(sessionId);
    expect(details?.session.oil_pattern).toBe("Chromium");
    expect(details?.session.lane_pattern_names).toEqual({ [badger]: "Badger" });
    const [history] = await getSessionHistory();
    expect(history.session.lane_pattern_names).toEqual({ [badger]: "Badger" });
  });

  it("drops a lane's override once the session is on that pattern", async () => {
    const { sessionId, gameId } = await splitNight();
    await updateSession(sessionId, { date: "2026-11-01", alley_name: "Sea Bowl", oil_pattern_id: badger });
    expect((await db.games.get(gameId))?.lane_pattern_ids).toBeUndefined();
  });

  it("counts a split game for both patterns", async () => {
    await splitNight();
    const counts = await getGamesPerPattern();
    expect(counts.get(chromium)).toBe(1);
    expect(counts.get(badger)).toBe(1);
  });

  it("archives a pattern only a lane was on, rather than deleting it", async () => {
    await splitNight();
    expect(await removeOilPattern(badger)).toEqual({ outcome: "archived", sessions: 1 });
    const unused = await addOilPattern("Shark");
    expect(await removeOilPattern(unused)).toEqual({ outcome: "deleted" });
  });

  it("repoints a lane when its pattern collapses into another", async () => {
    const { gameId } = await splitNight();
    await db.oil_patterns.update(badger, { catalog_id: "kegel-badger" });
    const keep = await addOilPattern("Badger (Kegel)");
    await db.oil_patterns.update(keep, { catalog_id: "kegel-badger" });
    await db.transaction("rw", db.oil_patterns, db.sessions, db.games, () =>
      collapseCatalogDuplicates(keep, "kegel-badger")
    );
    expect((await db.games.get(gameId))?.lane_pattern_ids).toEqual([null, keep]);
    // Collapsed into the session's own, the lane simply follows the session.
    await db.oil_patterns.update(chromium, { catalog_id: "kegel-chromium" });
    const other = await addOilPattern("Chromium copy");
    await db.oil_patterns.update(other, { catalog_id: "kegel-chromium" });
    await db.games.update(gameId, { lane_pattern_ids: [other] });
    await db.transaction("rw", db.oil_patterns, db.sessions, db.games, () =>
      collapseCatalogDuplicates(chromium, "kegel-chromium")
    );
    expect((await db.games.get(gameId))?.lane_pattern_ids).toBeUndefined();
  });

  it("seeds from earlier frames on the lane's pattern, whatever the night's", async () => {
    // Frame 1 on lane 7 (Chromium), frame 2 on lane 8 (Badger).
    const { gameId } = await splitNight("2026-10-01");
    await saveFrame(gameId, spare(1, [10], 30));
    await saveFrame(gameId, spare(2, [10], 22));
    const current = { id: 999, date: "2026-11-08", alley_name: "Sea Bowl", oil_pattern_id: chromium };
    const stance = (frames: Awaited<ReturnType<typeof getEarlierSessionFrames>>) =>
      frames.map((f) => f.shots[1].intended?.stance);
    expect(stance(await getEarlierSessionFrames(current))).toEqual([30]);
    expect(stance(await getEarlierSessionFrames(current, badger))).toEqual([22]);
    // A night on Badger finds the Badger lane of a Chromium night.
    expect(stance(await getEarlierSessionFrames({ ...current, oil_pattern_id: badger }))).toEqual([22]);
    expect(await getEarlierSessionFrames(current, 12345)).toEqual([]);
  });
});
