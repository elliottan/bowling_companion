import { db } from "../db/bowlingDb";
import { calculateGameScore } from "../lib/scoring";
import { localDateKey } from "../lib/dates";
import { nextGameStartLane } from "../lib/lanes";
import {
  gamePatternIds,
  normalizeLanePatternIds,
  overridePatternIds,
  withSlotPattern
} from "../lib/lanePatterns";
import { considerRatingPrompt } from "./ratingPrompt";
import { reportGameFinished } from "./usageReporter";
import { buildLiveActivityState, currentAppearance, type LiveActivityState } from "../lib/liveActivity";
import { liveActivity } from "../lib/nativeLiveActivity";
import { isIOSApp } from "../lib/platform";
import {
  migrateLegacyLaydownOffset,
  parseDriftModel,
  serializeDriftModel,
  type DriftModel
} from "../lib/driftModel";
import type { BackupNudgeState } from "../lib/backupNudge";
import { earlierSessionCandidates, earlierSessionFrames } from "../lib/shotSeeding";
import { DEFAULT_TEXT_SIZE, isTextSizeId, type TextSizeId } from "../lib/textScale";
import type { PapMeasurement } from "../lib/ballLayout";
import type {
  Frame,
  Game,
  GripStyle,
  Handedness,
  HydratedSession,
  LayoutSystem,
  OilPattern,
  Session,
  SessionSummary
} from "../types/bowling";

const HANDEDNESS_KEY = "handedness";
const LAYDOWN_OFFSET_KEY = "laydown_offset";
const DRIFT_MODEL_KEY = "drift_model";
const BACKUP_NUDGE_SNOOZED_UNTIL_KEY = "backup_nudge_snoozed_until";
const PAP_KEY = "pap";
const GRIP_STYLE_KEY = "grip_style";
const DEFAULT_BALL_WEIGHT_KEY = "default_ball_weight";
const LAYOUT_SYSTEM_KEY = "layout_system";
const BOWLER_NAME_KEY = "bowler_name";
const LIVE_ACTIVITY_KEY = "live_activity";

/** Whether the game in progress is shown on the Lock Screen (ADR-221). On
 *  unless the bowler turned it off, so a stored "off" is the only thing kept. */
export async function getLiveActivityEnabled(): Promise<boolean> {
  return (await getSetting(LIVE_ACTIVITY_KEY)) !== "off";
}

/** Turning it off takes down what is showing; turning it on waits for the next
 *  ball, which is what starts one. */
export async function setLiveActivityEnabled(enabled: boolean): Promise<void> {
  await setSetting(LIVE_ACTIVITY_KEY, enabled ? "on" : "off");
  if (!enabled) liveActivity.stop();
}

/**
 * Whether Pro is open, as the shell last said (ADR-244). The Live Activity is
 * Pro, and the paths that start one run outside React, so the shell hands the
 * answer down here before any effect runs (`App`), as it hands the palette to
 * `<html>`. Open until told: where nothing sells Pro nothing tells it, and the
 * iPhone app tells it before the first launch tidy.
 */
let liveActivityProOpen = true;

/** Pro closing (a refund, a family share withdrawn) takes down what is
 *  showing; Pro opening waits for the next ball, as turning the switch on does. */
export function setLiveActivityProOpen(open: boolean): void {
  const closing = liveActivityProOpen && !open;
  liveActivityProOpen = open;
  if (closing && isIOSApp()) liveActivity.stop();
}

/** The bowler's switch, and Pro: both have to be on for the Lock Screen. */
async function liveActivityAllowed(): Promise<boolean> {
  return liveActivityProOpen && (await getLiveActivityEnabled());
}

/** What the Lock Screen should say of a game, or null when the game, its
 *  session or its first ball is gone. */
async function readLiveActivityState(gameId: number): Promise<LiveActivityState | null> {
  const game = await db.games.get(gameId);
  const session = game ? await db.sessions.get(game.session_id) : undefined;
  if (!game || !session) return null;
  const frames = await db.frames.where("game_id").equals(gameId).toArray();
  return buildLiveActivityState(session, game, frames, currentAppearance());
}

/**
 * On launch, settles what an earlier run left on the Lock Screen (ADR-222): an
 * app closed mid-game leaves its activity up, and the game may since have
 * been finished, deleted or restored over. A game still being bowled is
 * brought up to date; anything else, or everything while the bowler has the
 * feature off, is taken down.
 */
export async function tidyLiveActivity(): Promise<void> {
  if (!isIOSApp()) return;
  try {
    const enabled = await liveActivityAllowed();
    liveActivity.tidy(async (gameId) => {
      if (!enabled) return null;
      const state = await readLiveActivityState(gameId);
      return state ? { gameId, state } : null;
    });
  } catch {
    // The Lock Screen's loss only.
  }
}

/** A game's number changed under the Lock Screen (ADR-222): redraw it if it is
 *  the one showing. */
async function refreshLiveActivity(gameId: number): Promise<void> {
  try {
    const state = await readLiveActivityState(gameId);
    if (state) liveActivity.refresh({ gameId, state });
  } catch {
    // The Lock Screen's loss only.
  }
}

/**
 * Brings the Lock Screen up to date with a game after a ball, an undo or an
 * edit was saved (ADR-221). Never awaited by the save that asks for it, and it
 * reads nothing at all off the iPhone app, so a recorded shot pays nothing for
 * it. Whatever fails here is the Lock Screen's loss, never the game's.
 */
async function syncLiveActivity(gameId: number): Promise<void> {
  if (!isIOSApp()) return;
  try {
    if (!(await liveActivityAllowed())) return;
    const state = await readLiveActivityState(gameId);
    if (!state) {
      // An undo took the first ball back: there is no game to show.
      liveActivity.stop(gameId);
    } else if (state.done) {
      liveActivity.finish({ gameId, state });
    } else {
      liveActivity.show({ gameId, state });
    }
  } catch {
    // Nothing to do: the next ball tries again.
  }
}

/**
 * The scorer opened on a game: if it is half bowled, put it on the Lock Screen
 * (ADR-221), so a game resumed after the app was closed is shown again. A
 * finished game is left alone: reading an old score is not bowling it.
 */
export async function resumeLiveActivity(gameId: number): Promise<void> {
  if (!isIOSApp()) return;
  try {
    const game = await db.games.get(gameId);
    if (game && game.final_score === undefined) await syncLiveActivity(gameId);
  } catch {
    // The Lock Screen's loss only.
  }
}
const TEXT_SIZE_KEY = "text_size";

/** Longest name Home will greet. A greeting is one line on a phone. */
export const BOWLER_NAME_MAX = 24;

/** Read a key-value app setting (undefined if unset). */
export async function getSetting(key: string): Promise<string | undefined> {
  return (await db.settings.get(key))?.value;
}

/** Write a key-value app setting. */
export async function setSetting(key: string, value: string): Promise<void> {
  await db.settings.put({ key, value });
}

/** Whether this device holds any bowling history at all. The question the
 *  first run really asks is "are you new here", and this is that question. */
export async function hasSavedData(): Promise<boolean> {
  return (await db.sessions.count()) > 0;
}

/** Stored handedness, or null if the user has never chosen one. */
export async function getHandedness(): Promise<Handedness | null> {
  const v = await getSetting(HANDEDNESS_KEY);
  return v === "right" || v === "left" ? v : null;
}

export async function setHandedness(value: Handedness): Promise<void> {
  await setSetting(HANDEDNESS_KEY, value);
}

/**
 * The bowler's own positive axis point, as "over,up" in inches.
 *
 * A setting rather than a field on anything, because it belongs to the bowler
 * and not to a ball: it is measured once off a thrown shot and then every
 * layout, on every ball in the arsenal, is read against it. The layout lab
 * fills from it so nobody re-types their own axis on each visit.
 *
 * Null when never measured, which the lab shows as its own default rather than
 * pretending a stored answer exists.
 */
export async function getPap(): Promise<PapMeasurement | null> {
  return parsePap(await getSetting(PAP_KEY));
}

export async function setPap(pap: PapMeasurement): Promise<void> {
  await setSetting(PAP_KEY, `${pap.over},${pap.up}`);
}

/** Exported for its tests: a stored string is user data and can be anything. */
export function parsePap(raw: string | undefined): PapMeasurement | null {
  if (!raw) return null;
  const [over, up] = raw.split(",").map(Number);
  if (!Number.isFinite(over) || !Number.isFinite(up)) return null;
  return { over, up };
}

/**
 * One-handed or two-handed, the other thing about a bowler every layout is read
 * against. Null when never chosen, which callers show as one-handed: it is far
 * and away the common grip, and a toggle that opens on neither answer is a
 * question nobody asked.
 */
export async function getGripStyle(): Promise<GripStyle | null> {
  const v = await getSetting(GRIP_STYLE_KEY);
  return v === "1h" || v === "2h" ? v : null;
}

export async function setGripStyle(value: GripStyle): Promise<void> {
  await setSetting(GRIP_STYLE_KEY, value);
}

/**
 * The weight the bowler throws (ADR-262): the catalog reads its specs at it, a
 * ball comes into a comparison at it, and a ball added to the arsenal starts
 * at it. Null when never chosen, which callers show as 15 lb, the weight
 * every catalog ball's top-level numbers are for.
 */
export async function getDefaultBallWeight(): Promise<number | null> {
  return parseBallWeight(await getSetting(DEFAULT_BALL_WEIGHT_KEY));
}

export async function setDefaultBallWeight(value: number): Promise<void> {
  await setSetting(DEFAULT_BALL_WEIGHT_KEY, String(value));
}

/** Exported for its tests: a stored string is user data and can be anything. */
export function parseBallWeight(raw: string | undefined): number | null {
  const n = Number(raw);
  return raw && Number.isInteger(n) && n >= 6 && n <= 16 ? n : null;
}

/**
 * The in-app Text size (ADR-219), as a `TextSizeId`. Null when never chosen,
 * which is the default size. Kept here so a backup carries it; the page also
 * keeps a copy in localStorage so it can size the first paint.
 */
export async function getTextSize(): Promise<TextSizeId | null> {
  const v = await getSetting(TEXT_SIZE_KEY);
  return isTextSizeId(v) ? v : null;
}

/** Store the size, or forget it when it goes back to the default. */
export async function setTextSize(value: TextSizeId): Promise<void> {
  if (value === DEFAULT_TEXT_SIZE) await db.settings.delete(TEXT_SIZE_KEY);
  else await setSetting(TEXT_SIZE_KEY, value);
}

/**
 * What the bowler wants to be called, for the greeting on Home. Null when never
 * given, which Home answers with the greeting alone: nobody has to have a name
 * to keep score.
 */
export async function getBowlerName(): Promise<string | null> {
  const v = (await getSetting(BOWLER_NAME_KEY))?.trim();
  return v ? v : null;
}

/** Store the name, or forget it when the field is cleared. */
export async function setBowlerName(value: string): Promise<void> {
  const name = value.trim().slice(0, BOWLER_NAME_MAX);
  if (name) await setSetting(BOWLER_NAME_KEY, name);
  else await db.settings.delete(BOWLER_NAME_KEY);
}

/**
 * Which notation layouts are written in: dual angle or Storm VLS.
 *
 * A preference rather than a field on anything, because it is a choice about
 * reading, not about a ball: a bowler who thinks in VLS thinks in VLS for the
 * whole arsenal. A ball may still override it (`BallLayoutSpec.system`), which
 * is what the toggle in the ball form writes.
 *
 * Null when never chosen. Callers show dual angle, which is the notation the
 * app's own geometry and every preset are written in.
 */
export async function getLayoutSystem(): Promise<LayoutSystem | null> {
  const v = await getSetting(LAYOUT_SYSTEM_KEY);
  return v === "dual" || v === "vls" ? v : null;
}

export async function setLayoutSystem(value: LayoutSystem): Promise<void> {
  await setSetting(LAYOUT_SYSTEM_KEY, value);
}

/**
 * The bowler's drift model (ADR-030): zone-based drift + release offset.
 * Reads the new `drift_model` setting; falls back to migrating the legacy
 * `laydown_offset` setting (still read, never deleted) and materializes the
 * migrated result back to `drift_model` so the migration is idempotent.
 */
export async function getDriftModel(): Promise<DriftModel> {
  const raw = await getSetting(DRIFT_MODEL_KEY);
  const parsed = parseDriftModel(raw);
  if (parsed) return parsed;

  const legacy = await getSetting(LAYDOWN_OFFSET_KEY);
  const migrated = migrateLegacyLaydownOffset(legacy);
  await setSetting(DRIFT_MODEL_KEY, serializeDriftModel(migrated));
  return migrated;
}

export async function setDriftModel(model: DriftModel): Promise<void> {
  await setSetting(DRIFT_MODEL_KEY, serializeDriftModel(model));
}

export type CreateSessionInput = Omit<Session, "id">;
export type AddGameInput = Omit<Game, "id" | "session_id" | "final_score">;
export type SaveFrameInput = Omit<Frame, "game_id">;

export async function createSession(input: CreateSessionInput): Promise<number> {
  const id = await db.sessions.add(input);
  return Number(id);
}

export interface UpdateSessionInput {
  alley_name: string;
  date: string;
  description?: string;
  oil_pattern_id?: number;
  general_notes?: string;
}

/**
 * Resolve `oil_pattern_id` into the display fields (ADR-037). The DB never
 * stores a copy of the name, so renaming a pattern is correct by construction.
 */
async function hydrateSession(session: Session, games: Game[]): Promise<HydratedSession> {
  const overrideIds = overridePatternIds(games);
  const ids = [...new Set([...(session.oil_pattern_id == null ? [] : [session.oil_pattern_id]), ...overrideIds])];
  if (ids.length === 0) return session;
  const patterns = await db.oil_patterns.bulkGet(ids);
  return withPatternNames(
    session,
    overrideIds,
    new Map(patterns.flatMap((p) => (p?.id == null ? [] : [[p.id, p] as const])))
  );
}

/** The session with its pattern's name and link, and the names of the patterns
 *  its lanes override it with (ADR-037, ADR-278). */
function withPatternNames(
  session: Session,
  overrideIds: number[],
  patternById: Map<number, OilPattern>
): HydratedSession {
  const pattern = session.oil_pattern_id == null ? undefined : patternById.get(session.oil_pattern_id);
  const names: Record<number, string> = {};
  for (const id of overrideIds) {
    const p = patternById.get(id);
    if (p) names[id] = p.name;
  }
  return {
    ...session,
    ...(pattern ? { oil_pattern: pattern.name, oil_pattern_url: pattern.url } : {}),
    ...(Object.keys(names).length > 0 ? { lane_pattern_names: names } : {})
  };
}

/** Edit a session's alley, date, description, oil pattern, and notes. */
export async function updateSession(
  sessionId: number,
  input: UpdateSessionInput
): Promise<void> {
  await db.transaction("rw", db.sessions, db.games, async () => {
    await db.sessions.update(sessionId, {
      alley_name: input.alley_name,
      date: input.date,
      description: input.description?.trim() || undefined,
      oil_pattern_id: input.oil_pattern_id,
      general_notes: input.general_notes?.trim() || undefined
    });
    // A lane overridden with what is now the session's own pattern is simply on
    // the session's pattern (ADR-278), and is stored as no override.
    const games = await db.games.where("session_id").equals(sessionId).toArray();
    for (const game of games) {
      if (!game.lane_pattern_ids || game.id == null) continue;
      const next = normalizeLanePatternIds(input.oil_pattern_id, game.lane_pattern_ids);
      if (JSON.stringify(next) !== JSON.stringify(game.lane_pattern_ids)) {
        await db.games.update(game.id, { lane_pattern_ids: next });
      }
    }
  });
}

export async function addGameToSession(
  sessionId: number,
  input: AddGameInput
): Promise<number> {
  const session = await db.sessions.get(sessionId);

  if (!session) {
    throw new Error(`Cannot add game. Session ${sessionId} was not found.`);
  }

  const id = await db.games.add({ ...input, session_id: sessionId });
  return Number(id);
}

export async function getSessionDetails(
  sessionId: number
): Promise<SessionSummary | null> {
  const session = await db.sessions.get(sessionId);

  if (!session) {
    return null;
  }

  const games = await db.games
    .where("session_id")
    .equals(sessionId)
    .sortBy("game_number");

  const gamesWithFrames = await Promise.all(
    games.map(async (game) => {
      if (!game.id) {
        return { ...game, frames: [] };
      }

      const frames = await db.frames
        .where("game_id")
        .equals(game.id)
        .sortBy("frame_number");

      return { ...game, frames };
    })
  );

  return {
    session: await hydrateSession(session, games),
    games: gamesWithFrames
  };
}

export interface LaneConfig {
  lanes?: string[];
  start_lane?: string;
  lane_pattern_ids?: Array<number | null>;
}

export async function addNextGameToSession(
  sessionId: number,
  override?: LaneConfig
): Promise<number> {
  // Atomic: read existing games + insert next in a single transaction
  // to prevent duplicate game_number on rapid double-tap.
  return db.transaction("rw", db.sessions, db.games, async () => {
    const session = await db.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Cannot add game. Session ${sessionId} was not found.`);
    }

    const games = await db.games.where("session_id").equals(sessionId).toArray();
    const nextGameNumber = games.length + 1;
    const previous = games.sort((a, b) => a.game_number - b.game_number)[games.length - 1];

    // Carry the lane pair; flip the start lane (cross-lane) unless overridden.
    const lanes = override?.lanes ?? previous?.lanes;
    const start_lane =
      override?.start_lane ?? (previous ? nextGameStartLane(previous) : undefined);
    // Each lane keeps the pattern it was on, slot for slot (ADR-278): a split
    // pattern goes on until it is changed.
    const lane_pattern_ids = normalizeLanePatternIds(session.oil_pattern_id, previous?.lane_pattern_ids);

    const id = await db.games.add({
      session_id: sessionId,
      game_number: nextGameNumber,
      lanes,
      start_lane,
      lane_number: lanes?.[0],
      ...(lane_pattern_ids ? { lane_pattern_ids } : {})
    });
    return Number(id);
  });
}

export async function updateGameLanes(
  gameId: number,
  config: LaneConfig
): Promise<void> {
  await db.games.update(gameId, {
    lanes: config.lanes,
    start_lane: config.start_lane,
    lane_number: config.lanes?.[0],
    // Given only when the slots move with the lanes (a pair reordered).
    ...("lane_pattern_ids" in config ? { lane_pattern_ids: config.lane_pattern_ids } : {})
  });
}

/**
 * Put one lane of a game on a pattern, or back on the session's with
 * `undefined` (ADR-278). A pattern that is the session's own is stored as no
 * override at all, so the lane follows the session if that changes.
 */
export async function setGameLanePattern(
  gameId: number,
  slot: 0 | 1,
  patternId: number | undefined
): Promise<void> {
  await db.transaction("rw", db.sessions, db.games, async () => {
    const game = await db.games.get(gameId);
    if (!game) throw new Error(`Cannot set a lane's pattern. Game ${gameId} was not found.`);
    const session = await db.sessions.get(game.session_id);
    const next = withSlotPattern(session?.oil_pattern_id, game.lane_pattern_ids, slot, patternId);
    await db.games.update(gameId, { lane_pattern_ids: next });
  });
}

/** Distinct alley names from past sessions, most-recent first, for autocomplete. */
export async function getDistinctAlleys(): Promise<string[]> {
  return distinctSessionField((s) => s.alley_name);
}

/** Distinct session descriptions, most-recent first, for autocomplete. */
export async function getDistinctDescriptions(): Promise<string[]> {
  return distinctSessionField((s) => s.description);
}

async function distinctSessionField(pick: (s: Session) => string | undefined): Promise<string[]> {
  const sessions = await db.sessions.orderBy("date").reverse().toArray();
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of sessions) {
    const value = pick(s)?.trim();
    if (value && !seen.has(value.toLowerCase())) {
      seen.add(value.toLowerCase());
      out.push(value);
    }
  }
  return out;
}

export async function updateGameNotes(gameId: number, notes: string): Promise<void> {
  const trimmed = notes.trim();
  await db.games.update(gameId, { notes: trimmed.length ? trimmed : undefined });
}

export async function saveFrame(gameId: number, frame: SaveFrameInput): Promise<number> {
  const game = await db.games.get(gameId);
  if (!game) {
    throw new Error(`Cannot save frame. Game ${gameId} was not found.`);
  }

  let finishedNow = false;
  let finalScore = 0;
  const id = await db.transaction("rw", db.frames, db.games, async () => {
    const wasFinished = (await db.games.get(gameId))?.final_score !== undefined;
    const existing = await db.frames
      .where("[game_id+frame_number]")
      .equals([gameId, frame.frame_number])
      .first()
      .catch(() => undefined);

    const payload: Frame = {
      ...frame,
      game_id: gameId,
      id: existing?.id ?? frame.id
    };

    const savedId = await db.frames.put(payload);
    const frames = await db.frames.where("game_id").equals(gameId).toArray();
    const score = calculateGameScore(frames);

    // Cleared as well as set: an undo can rewrite the tenth frame into an
    // unfinished one, and a stale final_score would keep the game complete.
    await db.games.update(gameId, {
      final_score: score.isComplete ? score.total : undefined
    });
    finishedNow = score.isComplete && !wasFinished;
    finalScore = score.total;

    return savedId;
  });

  // Only the ball that finishes a game counts, not an edit to one already
  // finished, so a corrected tenth frame is not a second game (ADR-120), and
  // so an edit never asks for a rating (ADR-218).
  if (finishedNow) {
    void reportGameFinished();
    void considerRatingPrompt(finalScore);
  }
  void syncLiveActivity(gameId);
  return Number(id);
}

/**
 * Remove one frame of a game, for an undo that emptied it (ADR-079). The
 * game's final score is recomputed the same way `saveFrame` does, and cleared
 * when the game is no longer complete: taking a shot back off the tenth frame
 * un-finishes the game.
 */
export async function deleteFrame(gameId: number, frameNumber: number): Promise<void> {
  await db.transaction("rw", db.frames, db.games, async () => {
    await db.frames
      .where("[game_id+frame_number]")
      .equals([gameId, frameNumber])
      .delete();

    const frames = await db.frames.where("game_id").equals(gameId).toArray();
    const score = calculateGameScore(frames);
    await db.games.update(gameId, {
      final_score: score.isComplete ? score.total : undefined
    });
  });
  void syncLiveActivity(gameId);
}

/** Delete a session and all of its games + frames. */
export async function deleteSession(sessionId: number): Promise<void> {
  const gameIds = await db.transaction("rw", db.sessions, db.games, db.frames, async () => {
    const games = await db.games.where("session_id").equals(sessionId).toArray();
    for (const game of games) {
      if (game.id) await db.frames.where("game_id").equals(game.id).delete();
    }
    await db.games.where("session_id").equals(sessionId).delete();
    await db.sessions.delete(sessionId);
    return games.flatMap((g) => (g.id === undefined ? [] : [g.id]));
  });
  // A game that is gone has no business on the Lock Screen (ADR-221).
  for (const gameId of gameIds) liveActivity.stop(gameId);
}

/**
 * Whether a session holds nothing the bowler put there: no alley, description,
 * pattern or notes, and no game with a lane, a note or a single shot. The date
 * does not count, because the form fills it in. A session like that is one
 * started and walked away from (ADR-116).
 */
async function isEmptySession(session: Session): Promise<boolean> {
  if (session.alley_name?.trim()) return false;
  if (session.description?.trim()) return false;
  if (session.general_notes?.trim()) return false;
  if (session.oil_pattern_id != null) return false;
  const games = await db.games.where("session_id").equals(session.id!).toArray();
  for (const game of games) {
    if (game.notes?.trim()) return false;
    if ((game.lanes ?? []).some((l) => l.trim()) || game.lane_number?.trim()) return false;
    const frames = await db.frames.where("game_id").equals(game.id!).toArray();
    if (frames.some((f) => f.shots.length > 0)) return false;
  }
  return true;
}

/** Delete a session that holds nothing the bowler put there (ADR-116).
 *  Returns whether it was deleted. */
export async function deleteSessionIfEmpty(sessionId: number): Promise<boolean> {
  return db.transaction("rw", db.sessions, db.games, db.frames, async () => {
    const session = await db.sessions.get(sessionId);
    if (!session || !(await isEmptySession(session))) return false;
    await deleteSession(sessionId);
    return true;
  });
}

/** Delete every empty session but `keep`, for launch: closing the app is the
 *  other way to walk away from one (ADR-116). Returns how many went. */
export async function pruneEmptySessions(keep: number | null = null): Promise<number> {
  const ids = (await db.sessions.toCollection().primaryKeys()) as number[];
  let pruned = 0;
  for (const id of ids) if (id !== keep && (await deleteSessionIfEmpty(id))) pruned++;
  return pruned;
}

/**
 * Delete a single game and its frames, then renumber the session's remaining
 * games to stay 1..N contiguous. If it was the only game, the session is
 * deleted too. Returns whether the parent session was removed.
 */
export async function deleteGame(
  gameId: number
): Promise<{ sessionDeleted: boolean; sessionId: number }> {
  // Games whose number moved down, which the Lock Screen may be showing.
  const renumbered: number[] = [];
  const result = await db.transaction("rw", db.sessions, db.games, db.frames, async () => {
    const game = await db.games.get(gameId);
    if (!game) throw new Error(`Cannot delete game. Game ${gameId} was not found.`);
    const sessionId = game.session_id;

    await db.frames.where("game_id").equals(gameId).delete();
    await db.games.delete(gameId);

    const remaining = (await db.games.where("session_id").equals(sessionId).toArray()).sort(
      (a, b) => a.game_number - b.game_number
    );

    if (remaining.length === 0) {
      await db.sessions.delete(sessionId);
      return { sessionDeleted: true, sessionId };
    }

    for (let i = 0; i < remaining.length; i++) {
      const want = i + 1;
      if (remaining[i].id && remaining[i].game_number !== want) {
        await db.games.update(remaining[i].id!, { game_number: want });
        renumbered.push(remaining[i].id!);
      }
    }
    return { sessionDeleted: false, sessionId };
  });
  liveActivity.stop(gameId);
  if (isIOSApp()) for (const id of renumbered) void refreshLiveActivity(id);
  return result;
}

export interface ResumableGame {
  sessionId: number;
  alleyName: string;
  gameNumber: number;
}

/**
 * An unfinished game (no final score yet) from a session dated today, most
 * recent session first, used to offer "jump back in" on launch.
 */
export async function getResumableToday(): Promise<ResumableGame | null> {
  const today = localDateKey();
  const sessions = (await db.sessions.where("date").equals(today).toArray()).sort(
    (a, b) => (b.id ?? 0) - (a.id ?? 0)
  );
  for (const s of sessions) {
    if (s.id == null) continue;
    const games = await db.games.where("session_id").equals(s.id).sortBy("game_number");
    const unfinished = games.find((g) => g.final_score === undefined);
    if (unfinished) {
      return { sessionId: s.id, alleyName: s.alley_name, gameNumber: unfinished.game_number };
    }
  }
  return null;
}

/**
 * Resume info for a specific session, the most recent unfinished game, or
 * `null` if every game in the session is finished. Used so the home widget
 * only offers to resume a session that actually has an unfinished game.
 */
export async function getResumableForSession(sessionId: number): Promise<ResumableGame | null> {
  const session = await db.sessions.get(sessionId);
  if (!session || session.id == null) return null;
  const games = await db.games.where("session_id").equals(session.id).sortBy("game_number");
  if (games.length === 0) return null;
  const target = games.find((g) => g.final_score === undefined);
  if (!target) return null;
  return { sessionId: session.id, alleyName: session.alley_name, gameNumber: target.game_number };
}

/** The last backup this device made or restored (ADR-275), or none. */
async function getLastBackup() {
  const row = await db.backup_state.get("last_backup");
  return row?.key === "last_backup" ? row : undefined;
}

/** Assembles the state needed to decide whether to show the backup nudge.
 *  Reads only the last-backup row, never the write counter, so a scorer that
 *  watches this is not woken by every ball it saves. */
export async function getBackupNudgeState(): Promise<BackupNudgeState> {
  const [lastBackup, snoozedUntil, totalSessions] = await Promise.all([
    getLastBackup(),
    getSetting(BACKUP_NUDGE_SNOOZED_UNTIL_KEY),
    db.sessions.count()
  ]);

  return {
    lastBackupAt: lastBackup?.at ?? null,
    sessionsAtLastBackup: lastBackup?.sessions ?? 0,
    totalSessions,
    snoozedUntil: snoozedUntil ?? null,
    now: new Date()
  };
}

export interface BackupStatus {
  /** When the last backup was made, or null for never. */
  lastBackupAt: string | null;
  /** Sessions added since it, never below zero. */
  newSessions: number;
  /** Nothing the backup holds has been written since it (ADR-275). False
   *  when that is not known, for a backup from before the counter. */
  unchanged: boolean;
}

/** What the Settings row says about the last backup (ADR-275). Two small
 *  reads and a count, whatever the size of the history. */
export async function getBackupStatus(): Promise<BackupStatus> {
  const [lastBackup, counter, totalSessions] = await Promise.all([
    getLastBackup(),
    db.backup_state.get("revision"),
    db.sessions.count()
  ]);
  if (!lastBackup) return { lastBackupAt: null, newSessions: 0, unchanged: false };
  const revision = counter?.key === "revision" ? counter.value : 0;
  return {
    lastBackupAt: lastBackup.at,
    newSessions: Math.max(0, totalSessions - lastBackup.sessions),
    unchanged: lastBackup.revision !== null && lastBackup.revision === revision
  };
}

/** Snooze the backup nudge until the given ISO timestamp ("Later" action). */
export async function setBackupNudgeSnoozedUntil(iso: string): Promise<void> {
  await setSetting(BACKUP_NUDGE_SNOOZED_UNTIL_KEY, iso);
}

/**
 * Everything, newest night first: sessions, their games, and every frame.
 *
 * Three reads and a regroup, not a query per row. It used to walk the list and
 * fetch each session's games and each game's frames one at a time, plus a
 * `sessions.get` for a row it had already read and an `oil_patterns.get` per
 * session. On a five-year history that was 3,336 IndexedDB requests and 332ms;
 * the same data in bulk is 3 requests and 161ms (ADR-066).
 */
/**
 * How many games have been scored to the end, counted off the games table.
 *
 * For gating a surface on "is there enough history to say anything yet", which
 * is a question about volume, not about shots. Nothing here touches frames, so
 * it stays cheap enough to sit behind a live query on Home (ADR-066).
 */
export async function getCompletedGameCount(): Promise<number> {
  return db.games.filter((g) => g.final_score !== undefined).count();
}

/**
 * Every frame from earlier sessions at this house on this pattern, for the
 * scorer's line seeding (ADR-140), read without loading the whole history.
 *
 * The sessions are few and are read whole; only the matching ones' games and
 * frames are read after them, by index. That also keeps a live query on this
 * quiet while a game is bowled: the frames saved belong to the current
 * session, which is never one of those read, so a ball entered does not
 * re-run it. Loading every frame ever bowled, as it used to, re-ran it on
 * every ball, and cost most of a second at ten years of data.
 */
export async function getEarlierSessionFrames(
  current: Pick<Session, "id" | "date" | "alley_name" | "oil_pattern_id">,
  patternId: number | undefined = current.oil_pattern_id
): Promise<Frame[]> {
  // The matching itself is `earlierSessionCandidates`'s, so this cannot drift
  // from it: this only decides what to read before handing it over.
  const sessions = earlierSessionCandidates(await db.sessions.toArray(), current);
  const sessionIds = sessions.flatMap((s) => (s.id == null ? [] : [s.id]));
  if (sessionIds.length === 0) return [];

  // Only the games with a lane on the pattern are worth their frames
  // (ADR-278): at a house bowled on two patterns, the other one's are not.
  const patternOf = new Map(sessions.map((s) => [s.id, s.oil_pattern_id] as const));
  const games = (await db.games.where("session_id").anyOf(sessionIds).toArray()).filter((g) =>
    gamePatternIds(patternOf.get(g.session_id), g).includes(patternId)
  );
  const gameIds = games.flatMap((g) => (g.id == null ? [] : [g.id]));
  const frames = gameIds.length === 0 ? [] : await db.frames.where("game_id").anyOf(gameIds).toArray();

  const framesByGame = new Map<number, Frame[]>();
  for (const frame of frames) {
    const list = framesByGame.get(frame.game_id);
    if (list) list.push(frame);
    else framesByGame.set(frame.game_id, [frame]);
  }
  for (const list of framesByGame.values()) list.sort((a, b) => a.frame_number - b.frame_number);

  return earlierSessionFrames(
    sessions.map((session) => ({
      session,
      games: games
        .filter((g) => g.session_id === session.id)
        .map((g) => ({ ...g, frames: (g.id != null && framesByGame.get(g.id)) || [] }))
    })),
    current,
    patternId
  );
}

export async function getSessionHistory(): Promise<SessionSummary[]> {
  return loadSessions("all");
}

/**
 * The same shape, for screens that list nights rather than compute over them.
 *
 * **Frames are loaded only for games with no `final_score`.** A scored game
 * comes back with `frames: []`, because the list only reads frames to show a
 * running total for a game still being bowled. That makes this an order of
 * magnitude cheaper (12ms against 332ms on a five-year history) and it makes it
 * WRONG for anything that counts shots: every stats calculator here must be fed
 * `getSessionHistory`, never this.
 */
/** How many sessions were bowled on a pattern, by its id. Read off the indexed
 *  column alone, so a pattern's sheet can offer its sessions without loading
 *  any of them. */
export async function countSessionsOnPattern(patternId: number): Promise<number> {
  return db.sessions.where("oil_pattern_id").equals(patternId).count();
}

/**
 * How many games were bowled on each pattern, by its id. Games, not sessions:
 * a night of six games on a pattern says more about knowing it than a single
 * game does. Every game row counts, finished or not. Read off the session and
 * game rows alone, without a frame: a lane's pattern lives on its game.
 */
export async function getGamesPerPattern(): Promise<Map<number, number>> {
  const [sessions, games] = await Promise.all([db.sessions.toArray(), db.games.toArray()]);
  const patternOf = new Map<number, number | undefined>();
  for (const s of sessions) if (s.id != null) patternOf.set(s.id, s.oil_pattern_id);
  const counts = new Map<number, number>();
  // A game whose lanes were on two patterns has been bowled on both (ADR-278).
  for (const g of games) {
    if (!patternOf.has(g.session_id)) continue;
    for (const pattern of gamePatternIds(patternOf.get(g.session_id), g)) {
      if (pattern != null) counts.set(pattern, (counts.get(pattern) ?? 0) + 1);
    }
  }
  return counts;
}

export async function getSessionList(): Promise<SessionSummary[]> {
  return loadSessions("unscored");
}

/** Sessions, games and frames in bulk, grouped in memory. `frames` decides
 *  whether every game gets its frames or only the ones still being bowled. */
async function loadSessions(frames: "all" | "unscored"): Promise<SessionSummary[]> {
  const [sessions, games, patterns] = await Promise.all([
    db.sessions.toArray(),
    db.games.toArray(),
    db.oil_patterns.toArray()
  ]);

  const wanted =
    frames === "all" ? games : games.filter((g) => g.final_score === undefined);
  const wantedIds = wanted.flatMap((g) => (g.id == null ? [] : [g.id]));
  // `anyOf` on an empty set still round-trips, and a history with nothing in
  // progress is the common case for the list.
  const frameRows =
    wantedIds.length === 0
      ? []
      : frames === "all"
        ? await db.frames.toArray()
        : await db.frames.where("game_id").anyOf(wantedIds).toArray();

  const framesByGame = new Map<number, Frame[]>();
  for (const frame of frameRows) {
    const list = framesByGame.get(frame.game_id);
    if (list) list.push(frame);
    else framesByGame.set(frame.game_id, [frame]);
  }
  for (const list of framesByGame.values()) {
    list.sort((a, b) => a.frame_number - b.frame_number);
  }

  const gamesBySession = new Map<number, Array<Game & { frames: Frame[] }>>();
  for (const game of games) {
    const withFrames = { ...game, frames: (game.id && framesByGame.get(game.id)) || [] };
    const list = gamesBySession.get(game.session_id);
    if (list) list.push(withFrames);
    else gamesBySession.set(game.session_id, [withFrames]);
  }
  for (const list of gamesBySession.values()) {
    list.sort((a, b) => a.game_number - b.game_number);
  }

  // One pass over the patterns rather than a lookup per session (ADR-037 still
  // holds: the name is never stored on the session, only resolved for display).
  const patternById = new Map(patterns.flatMap((p) => (p.id == null ? [] : [[p.id, p] as const])));

  return [...sessions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .flatMap((session): SessionSummary[] => {
      if (session.id == null) return [{ session, games: [] }];
      const sessionGames = gamesBySession.get(session.id) ?? [];
      return [
        {
          session: withPatternNames(session, overridePatternIds(sessionGames), patternById),
          games: sessionGames
        }
      ];
    });
}
