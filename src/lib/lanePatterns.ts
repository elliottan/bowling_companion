import { laneForFrame } from "./lanes";
import type { Game, Session } from "../types/bowling";

/**
 * Which oil pattern a frame was bowled on (ADR-278).
 *
 * A session names the pattern of the night (`Session.oil_pattern_id`), and a
 * game may override it for one lane or both (`Game.lane_pattern_ids`). The
 * overrides sit slot for slot beside `Game.lanes`: slot 0 is the first lane,
 * slot 1 the second. A slot with no override is on the session's pattern.
 *
 * Nothing here stores a pattern per frame. As with the lane itself
 * (`laneForFrame`), the frame's pattern is derived, so changing a lane's
 * pattern re-files every frame bowled on it.
 */

type GameLanes = Pick<Game, "lanes" | "start_lane" | "lane_number">;
type GamePatterns = GameLanes & Pick<Game, "lane_pattern_ids">;

/** The lanes a game names, the legacy single lane included. */
function gameLaneList(game: GameLanes): string[] {
  return game.lanes ?? (game.lane_number ? [game.lane_number] : []);
}

/**
 * The slot a frame is bowled in: the index in `lanes` of the lane it is on.
 * A game on one lane, or on none yet, has only slot 0.
 */
export function lanePatternSlot(game: GameLanes | undefined, frameNumber: number): 0 | 1 {
  if (!game) return 0;
  const lanes = gameLaneList(game);
  if (lanes.length < 2) return 0;
  return lanes.indexOf(laneForFrame(game, frameNumber) ?? "") === 1 ? 1 : 0;
}

/** The pattern a slot of a game is on: its override, or the session's. */
export function slotPatternId(
  sessionPatternId: number | undefined,
  game: Pick<Game, "lane_pattern_ids"> | undefined,
  slot: number
): number | undefined {
  return game?.lane_pattern_ids?.[slot] ?? sessionPatternId;
}

/** The pattern a frame was bowled on. */
export function framePatternId(
  sessionPatternId: number | undefined,
  game: GamePatterns | undefined,
  frameNumber: number
): number | undefined {
  return slotPatternId(sessionPatternId, game, lanePatternSlot(game, frameNumber));
}

/** How many slots a game has: two for a pair, one otherwise. */
export function gameSlotCount(game: GameLanes | undefined): 1 | 2 {
  return game && gameLaneList(game).length >= 2 ? 2 : 1;
}

/** Every pattern a game was bowled on, each once, slot 0's first. */
export function gamePatternIds(
  sessionPatternId: number | undefined,
  game: GamePatterns
): Array<number | undefined> {
  const out: Array<number | undefined> = [];
  for (let slot = 0; slot < gameSlotCount(game); slot++) {
    const id = slotPatternId(sessionPatternId, game, slot);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

/** Whether any lane of the game is on a pattern other than the session's. */
export function hasLaneOverride(sessionPatternId: number | undefined, game: GamePatterns): boolean {
  return gamePatternIds(sessionPatternId, game).some((id) => id !== sessionPatternId);
}

/**
 * The overrides as they are stored: a slot on the session's pattern holds
 * null rather than a copy of it, trailing nulls are dropped, and no override
 * at all is `undefined`, so a game on the session's pattern stores nothing.
 * Keeping the copy out is what lets a change of the session's pattern move
 * every lane that was simply following it.
 */
export function normalizeLanePatternIds(
  sessionPatternId: number | undefined,
  ids: ReadonlyArray<number | null | undefined> | undefined
): Array<number | null> | undefined {
  if (!ids) return undefined;
  const out = ids.slice(0, 2).map((id) => (id == null || id === sessionPatternId ? null : id));
  while (out.length > 0 && out[out.length - 1] == null) out.pop();
  return out.length > 0 ? out : undefined;
}

/** One slot's override set (or cleared, with `undefined`), normalized. */
export function withSlotPattern(
  sessionPatternId: number | undefined,
  current: ReadonlyArray<number | null> | undefined,
  slot: number,
  patternId: number | undefined
): Array<number | null> | undefined {
  const next: Array<number | null> = [current?.[0] ?? null, current?.[1] ?? null];
  next[slot] = patternId ?? null;
  return normalizeLanePatternIds(sessionPatternId, next);
}

/** Every pattern id a session's games point at besides the session's own. */
export function overridePatternIds(games: ReadonlyArray<Pick<Game, "lane_pattern_ids">>): number[] {
  const out = new Set<number>();
  for (const g of games) for (const id of g.lane_pattern_ids ?? []) if (id != null) out.add(id);
  return [...out];
}

/**
 * A pattern's name for a frame of a hydrated session. The session carries its
 * own pattern's name (`oil_pattern`) and the names of the overrides its games
 * use (`lane_pattern_names`), both resolved at read time (ADR-037).
 */
export function framePatternName(
  session: Pick<Session, "oil_pattern_id"> & { oil_pattern?: string; lane_pattern_names?: Record<number, string> },
  game: GamePatterns,
  frameNumber: number
): string | undefined {
  const id = framePatternId(session.oil_pattern_id, game, frameNumber);
  return patternNameOf(session, id);
}

/** Every pattern name a hydrated session's games were bowled on. */
export function sessionPatternNames(
  session: Pick<Session, "oil_pattern_id"> & { oil_pattern?: string; lane_pattern_names?: Record<number, string> },
  games: ReadonlyArray<GamePatterns>
): string[] {
  const names = new Set<string>();
  const own = session.oil_pattern?.trim();
  const anyOnSession =
    games.length === 0 || games.some((g) => gamePatternIds(session.oil_pattern_id, g).includes(session.oil_pattern_id));
  if (own && anyOnSession) names.add(own);
  for (const g of games) {
    for (const id of gamePatternIds(session.oil_pattern_id, g)) {
      const name = patternNameOf(session, id)?.trim();
      if (name) names.add(name);
    }
  }
  return [...names];
}

function patternNameOf(
  session: Pick<Session, "oil_pattern_id"> & { oil_pattern?: string; lane_pattern_names?: Record<number, string> },
  id: number | undefined
): string | undefined {
  // Checked first: a session with a name and no id (one saved before ADR-037,
  // or a hand-built one) is still on its pattern.
  if (id === session.oil_pattern_id) return session.oil_pattern;
  if (id == null) return undefined;
  return session.lane_pattern_names?.[id];
}
