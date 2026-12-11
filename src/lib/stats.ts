import { t } from "@lingui/core/macro";
import { isBabySplit, isSplit, isWashout, resolvePocketHit } from "./pins";
import { freshRackShotIndices, laneForFrame } from "./lanes";
import { framePatternName, gamePatternIds } from "./lanePatterns";
import type {
  Ball,
  Frame,
  Game,
  Handedness,
  PinNumber,
  SessionSummary,
  Shot
} from "../types/bowling";

type GameWithFrames = Game & { frames: Frame[] };

/** A full rack. */
const PINS = 10;

/**
 * What one open frame gives up, near enough (ADR-059). A converted spare is
 * worth ten plus the next ball, and an open is worth what was on the deck, so
 * the true figure depends on the leave and the ball after it. This is the
 * bowler's rule of thumb, applied as a rule of thumb: the screen says "about".
 */
const PINS_PER_OPEN = 11;

/** Lanes a game was bowled on (for game-level Avg/High inclusion). */
function gameLanes(game: Game): string[] {
  return game.lanes ?? (game.lane_number ? [game.lane_number] : []);
}

/** A session's oil pattern by name, or nothing when none was named. */
function patternOf(session: { oil_pattern?: string }): string | undefined {
  return session.oil_pattern?.trim() || undefined;
}

/** Empty/undefined filter = all lanes. Game counts if it touches a selected lane. */
function gameTouchesLanes(game: Game, filter?: Set<string>): boolean {
  if (!filter || filter.size === 0) return true;
  return gameLanes(game).some((l) => filter.has(l));
}

/** Whether a specific frame was bowled on one of the selected lanes. */
function frameOnSelectedLane(game: Game, frameNumber: number, filter?: Set<string>): boolean {
  if (!filter || filter.size === 0) return true;
  const lane = laneForFrame(game, frameNumber);
  return lane != null && filter.has(lane);
}

export interface AlleyStats {
  alley: string;
  games: number;
  average: number | null;
  high: number | null;
}

export interface BowlingStats {
  totalSessions: number;
  totalGames: number;
  completedGames: number;
  averageScore: number | null;
  highGame: number | null;
  lowGame: number | null;
  strikePct: number | null;
  sparePct: number | null;
  /** Share of fresh-rack balls that found the pocket (ADR-046). */
  pocketPct: number | null;
  /** Share of pocket hits that struck: the carry rate. Strikes the bowler
   *  flagged as crossovers are excluded from both sides, so this stays a rate
   *  of pocket balls carrying and cannot exceed 100. */
  carryPct: number | null;
  /** Pins knocked down by the average fresh-rack ball, to one decimal. The
   *  same population as strike and pocket, so the three describe one ball. */
  firstBallAverage: number | null;
  /** Share of strikes that the very next ball struck too (ADR-124). */
  strikeOnStrikePct: number | null;
  /** Most strikes in a row in one game (ADR-124); null with nothing thrown. */
  bestStreak: number | null;
  byAlley: AlleyStats[];
}

/**
 * Only finished games, for the Stats screen (ADR-216). A game still being
 * bowled has a first ball or two and no score, and counted in it made the
 * pocket and strike rates read off a handful of balls beside "0 games". A
 * session left with no finished game drops out too.
 */
export function finishedGamesOnly(sessions: SessionSummary[]): SessionSummary[] {
  return sessions
    .map((s) => ({
      ...s,
      // A finished game cut down to its frames on one pattern has no score of
      // its own any more, and is still a finished game's frames (ADR-278).
      games: s.games.filter((g) => typeof g.final_score === "number" || g.frames_on_pattern === true)
    }))
    .filter((s) => s.games.length > 0);
}

/**
 * Aggregate stats across all sessions. Pure, consumes the SessionSummary[]
 * the repository already builds. Averages and the high game use COMPLETED
 * games only (final_score set); strike/spare rates use every ball actually
 * thrown across all games.
 *
 * Strike % = strike frames / first-ball opportunities. The 10th frame can
 * carry up to three fresh-rack balls, each a strike opportunity.
 * Spare % = spares made / spare opportunities, where an opportunity is a
 * non-strike frame in which a second ball was thrown at a makeable leave,
 * real splits and washouts are excluded (ADR-036).
 */
export function calculateStats(
  sessions: SessionSummary[],
  selectedLanes?: string[],
  handedness: Handedness = "right"
): BowlingStats {
  const filter = selectedLanes && selectedLanes.length ? new Set(selectedLanes) : undefined;
  const allGames = sessions.flatMap((s) =>
    s.games.map((g) => ({ alley: s.session.alley_name, game: g as GameWithFrames }))
  );

  const completedScores: number[] = [];
  const alleyMap = new Map<string, number[]>();
  let strikeOpps = 0;
  let strikes = 0;
  let spareOpps = 0;
  let spares = 0;
  let pocketHits = 0;
  let pocketStrikes = 0;
  let firstBallPins = 0;
  let firstBalls = 0;
  let followUpOpps = 0;
  let followUps = 0;
  let bestStreak = 0;

  for (const { alley, game } of allGames) {
    // Avg/High are whole-game scores: include a game if it touched a selected lane.
    if (typeof game.final_score === "number" && gameTouchesLanes(game, filter)) {
      completedScores.push(game.final_score);
      if (!alleyMap.has(alley)) alleyMap.set(alley, []);
      alleyMap.get(alley)!.push(game.final_score);
    }

    // Strike/spare rates are per-frame: count only frames on selected lanes.
    for (const frame of game.frames) {
      if (!frameOnSelectedLane(game, frame.frame_number, filter)) continue;
      const tally = tallyFrame(frame);
      strikeOpps += tally.strikeOpps;
      strikes += tally.strikes;
      spareOpps += tally.spareOpps;
      spares += tally.spares;
      for (const shot of freshRackShots(frame)) {
        firstBalls++;
        firstBallPins += PINS - shot.pins_standing.length;
        if (!resolvePocketHit(shot, handedness)) continue;
        pocketHits++;
        if (shot.pins_standing.length === 0) pocketStrikes++;
      }
    }
  }

  for (const { game } of allGames) {
    const run = strikeRuns(game, filter);
    followUpOpps += run.followUpOpps;
    followUps += run.followUps;
    bestStreak = Math.max(bestStreak, run.bestStreak);
  }

  const byAlley: AlleyStats[] = [...alleyMap.entries()]
    .map(([alley, scores]) => ({
      alley,
      games: scores.length,
      average: average(scores),
      high: scores.length ? Math.max(...scores) : null
    }))
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0));

  return {
    totalSessions: sessions.length,
    totalGames: allGames.length,
    completedGames: completedScores.length,
    averageScore: average(completedScores),
    highGame: completedScores.length ? Math.max(...completedScores) : null,
    lowGame: completedScores.length ? Math.min(...completedScores) : null,
    strikePct: rate(strikes, strikeOpps),
    sparePct: rate(spares, spareOpps),
    pocketPct: rate(pocketHits, strikeOpps),
    carryPct: rate(pocketStrikes, pocketHits),
    firstBallAverage: pinsPerBall(firstBallPins, firstBalls),
    strikeOnStrikePct: rate(followUps, followUpOpps),
    bestStreak: firstBalls === 0 ? null : bestStreak,
    byAlley
  };
}

/**
 * What a game's strikes did next (ADR-124).
 *
 * The balls are read as one sequence of fresh-rack throws in the order they
 * were bowled, so a strike in the 9th is followed by the 10th's first ball, and
 * a 10th of strike, strike, strike runs three in a row. A strike followed by a
 * ball that is not a fresh rack cannot happen (a strike clears the deck), so
 * "the next fresh-rack ball" is always "the next ball". The last strike of a
 * game, or of a game still being bowled, has no next ball and is not an
 * opportunity, the same way a leave off the 10th's last ball is not a spare
 * chance.
 *
 * A pair is attributed to the frame the first strike was thrown in, so a lane
 * filter keeps the strikes thrown on the selected lanes whichever lane the
 * follow-up landed on.
 */
function strikeRuns(
  game: GameWithFrames,
  filter?: Set<string>
): { followUpOpps: number; followUps: number; bestStreak: number } {
  let bestStreak = 0;
  let streak = 0;
  for (const ball of freshRackSequence(game, filter)) {
    streak = clears(ball.shot.pins_standing) ? streak + 1 : 0;
    if (ball.counted) bestStreak = Math.max(bestStreak, streak);
  }
  const pairs = strikeFollowUps(game, filter);
  return {
    followUpOpps: pairs.length,
    followUps: pairs.filter((next) => clears(next.pins_standing)).length,
    bestStreak
  };
}

/** A game's fresh-rack balls in the order they were thrown, each marked with
 *  whether its frame is on a selected lane. */
function freshRackSequence(
  game: GameWithFrames,
  filter?: Set<string>
): Array<{ shot: Shot; counted: boolean }> {
  return [...game.frames]
    .sort((a, b) => a.frame_number - b.frame_number)
    .flatMap((frame) =>
      freshRackShots(frame).map((shot) => ({
        shot,
        counted: frameOnSelectedLane(game, frame.frame_number, filter)
      }))
    );
}

/** The ball thrown straight after each counted strike (ADR-124): one entry per
 *  strike-on-strike opportunity, the follow-up shot itself. */
function strikeFollowUps(game: GameWithFrames, filter?: Set<string>): Shot[] {
  const balls = freshRackSequence(game, filter);
  return balls.flatMap((ball, i) => {
    const next = balls[i + 1];
    if (!clears(ball.shot.pins_standing) || !ball.counted || !next) return [];
    return [next.shot];
  });
}

interface FrameTally {
  strikeOpps: number;
  strikes: number;
  spareOpps: number;
  spares: number;
}

/**
 * Spare % measures makeable leaves only: a real (non-baby) split or a washout
 * is not a spare opportunity. See ADR-036.
 */
function isUnmakeable(standing: PinNumber[]): boolean {
  if (isWashout(standing)) return true;
  return isSplit(standing) && !isBabySplit(standing);
}

/**
 * The balls in a frame that were thrown at a full rack: shot 1 always, plus the
 * 10th frame's bonus balls whenever the previous ball cleared the deck. These
 * are the strike opportunities, and equally the pocket opportunities, since a
 * shot at a leave has no pocket to hit. Shares `freshRackShotIndices` with the
 * seeding rules so "fresh rack" means one thing in this codebase.
 */
function freshRackShots(frame: Frame): Shot[] {
  return freshRackShotIndices(frame.shots).map((i) => frame.shots[i]);
}

/**
 * Leaves made in a frame: one per fresh-rack ball that did not strike, paired
 * with whether a ball followed it and whether that ball cleared it.
 *
 * Reading `shots[0]` alone misses the 10th frame, where a bonus ball is thrown
 * at a full rack and can leave pins of its own. A 10th of strike, strike, 9
 * makes a leave on the third ball, and it used to be counted nowhere.
 *
 * `chance` is false when no ball followed the leave: the 10th frame's last
 * ball, which no spare attempt can follow, and a frame still being bowled.
 * Both are leaves that happened, and neither is a spare missed, so they count
 * as attempts but stay out of the conversion rate.
 */
function leaveEvents(
  frame: Frame
): Array<{ shot: Shot; leave: PinNumber[]; chance: boolean; converted: boolean }> {
  const out: Array<{ shot: Shot; leave: PinNumber[]; chance: boolean; converted: boolean }> = [];
  for (const index of freshRackShotIndices(frame.shots)) {
    const shot = frame.shots[index];
    if (shot.pins_standing.length === 0) continue; // struck, nothing left
    const next = frame.shots[index + 1];
    out.push({
      shot,
      leave: [...shot.pins_standing].sort((a, b) => a - b) as PinNumber[],
      chance: Boolean(next),
      converted: Boolean(next && next.pins_standing.length === 0)
    });
  }
  return out;
}

function tallyFrame(frame: Frame): FrameTally {
  const fresh = freshRackShots(frame);
  const t: FrameTally = {
    strikeOpps: fresh.length,
    strikes: fresh.filter((s) => clears(s.pins_standing)).length,
    spareOpps: 0,
    spares: 0
  };

  // A spare attempt is a makeable leave that a ball followed, wherever in the
  // frame it was left (ADR-092). Reading ball 1 alone was right for frames 1 to
  // 9 and blind in the 10th, where a bonus ball leaves pins of its own: a 10th
  // of strike, 9, spare made a spare that no rate counted.
  for (const { leave, chance, converted } of leaveEvents(frame)) {
    if (!chance || isUnmakeable(leave)) continue;
    t.spareOpps++;
    if (converted) t.spares++;
  }
  return t;
}

/** A ball that leaves no pins standing knocked them all down. */
function clears(standing?: PinNumber[]): boolean {
  return Array.isArray(standing) && standing.length === 0;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

function rate(made: number, opportunities: number): number | null {
  if (opportunities === 0) return null;
  return Math.round((made / opportunities) * 100);
}

/** Pins per fresh-rack ball, to one decimal: the first ball average. */
export function pinsPerBall(pins: number, balls: number): number | null {
  if (balls === 0) return null;
  return Math.round((pins / balls) * 10) / 10;
}

// ---------------------------------------------------------------------------
// Leave stats
// ---------------------------------------------------------------------------

export interface LeaveStats {
  pins: PinNumber[];
  /** Times this leave was left, every one of them. */
  attempts: number;
  /** Attempts that a ball followed, so the spare could be made or missed.
   *  Fewer than `attempts` when the leave came off the 10th frame's last ball
   *  or off a frame still in progress. */
  chances: number;
  conversions: number;
  /** conversions / chances, null when there was never a chance. */
  conversionPct: number | null;
  /** attempts / fresh-rack balls thrown, so a leave count can be read against
   *  how much was thrown to produce it. A ball with three hundred balls behind
   *  it leaves more 10 pins than a ball with thirty, without leaving them any
   *  more often. Null when nothing was thrown. */
  sharePct: number | null;
}

export function calculateCommonLeaves(
  sessions: SessionSummary[],
  selectedLanes?: string[]
): LeaveStats[] {
  const filter = selectedLanes && selectedLanes.length ? new Set(selectedLanes) : undefined;
  const leaveMap = new Map<string, LeaveStats>();

  const allFrames = sessions.flatMap((s) =>
    s.games.flatMap((g) =>
      g.frames.filter((f) => frameOnSelectedLane(g, f.frame_number, filter))
    )
  );

  // The denominator for `sharePct`: every fresh-rack ball that could have left
  // something, whether or not it did.
  let freshRackBalls = 0;

  for (const frame of allFrames) {
    freshRackBalls += freshRackShots(frame).length;
    for (const { leave, chance, converted } of leaveEvents(frame)) {
      const key = leave.join("-");
      if (!leaveMap.has(key)) {
        leaveMap.set(key, {
          pins: leave,
          attempts: 0,
          chances: 0,
          conversions: 0,
          conversionPct: null,
          sharePct: null
        });
      }
      const entry = leaveMap.get(key)!;
      entry.attempts++;
      if (chance) entry.chances++;
      if (converted) entry.conversions++;
    }
  }

  return [...leaveMap.values()]
    .map((entry) => ({
      ...entry,
      conversionPct: rate(entry.conversions, entry.chances),
      sharePct: rate(entry.attempts, freshRackBalls)
    }))
    .sort(
      (a, b) =>
        b.attempts - a.attempts ||
        a.pins.length - b.pins.length ||
        comparePins(a.pins, b.pins)
    );
}

// ---------------------------------------------------------------------------
// Ball performance
// ---------------------------------------------------------------------------

/** One session's contribution to a ball's game-number column, so the cell can
 *  name the games it is made of and link to them. */
export interface BallGameSession {
  sessionId: number;
  gameId: number;
  date: string;
  alley: string;
  /** What the night was: the session's own description ("SIA Bilateral"). */
  event?: string;
  /** The lanes that game was bowled on, in the order they are played. */
  lanes: string[];
  oilPattern?: string;
  firstBalls: number;
  pocket: number;
  strikes: number;
  /** Strikes off a pocket hit, so a row can report carry as well as pocket. */
  pocketStrikes: number;
}

export interface BallGameCell {
  gameNumber: number;
  firstBalls: number;
  pocket: number;
  strikes: number;
  /** Strikes thrown off a pocket hit, the numerator of carry. */
  pocketStrikes: number;
  /** Pins the cell's fresh-rack balls knocked down, for its first ball average. */
  firstBallPins: number;
  /** Balls this ball threw straight after a strike, and how many struck
   *  (ADR-139). */
  followUpOpps: number;
  followUps: number;
  /** The games behind this cell, newest session first. Games with no id are
   *  left out: there is nothing to navigate to. */
  sessions: BallGameSession[];
}

export interface BallPerformance {
  ballId: number;
  name: string;
  imageThumb: string | null;
  brand: string | null;
  firstBalls: number;
  /** Rates across every game in view. Raw, like the per-game cells: one number
   *  per ball means one definition of that number (ADR-048). */
  pocketPct: number | null;
  carryPct: number | null;
  strikePct: number | null;
  /** Pins its average fresh-rack ball knocked down, to one decimal. */
  firstBallAverage: number | null;
  /** Of the balls it threw straight after a strike, the share that struck
   *  (ADR-139). */
  strikeOnStrikePct: number | null;
  byGame: BallGameCell[];
  leaves: LeaveStats[];
}

/** Fewest fresh-rack balls a ball needs before its rate is allowed to lead a
 *  column. Under this a single lucky night wins, which is exactly the reading
 *  ADR-047 shrinks the aggregate rates to avoid. */
export const RATE_LEADER_MIN_BALLS = 10;

/** The best rate in each column, or `null` where there is nothing to crown. */
export interface RateLeaders {
  pocketPct: number | null;
  carryPct: number | null;
  strikePct: number | null;
}

export interface BallPerformanceReport {
  balls: BallPerformance[];
  /** Fresh-rack balls thrown with no ball recorded, so attributable to nothing. */
  unattributed: number;
}

/**
 * The leading rate in each column, for balls with enough behind them.
 *
 * Values rather than a winning ball, so a tie lights every ball that ties
 * rather than picking one of them arbitrarily.
 *
 * Nothing leads until two balls qualify: "best of one" is not a comparison,
 * and a lone highlighted row reads as a recommendation the data cannot make.
 */
export function findRateLeaders(balls: BallPerformance[]): RateLeaders {
  const eligible = balls.filter((b) => b.firstBalls >= RATE_LEADER_MIN_BALLS);
  if (eligible.length < 2) return { pocketPct: null, carryPct: null, strikePct: null };

  const best = (pick: (b: BallPerformance) => number | null): number | null => {
    const values = eligible.flatMap((b) => {
      const value = pick(b);
      return value === null ? [] : [value];
    });
    return values.length === 0 ? null : Math.max(...values);
  };

  return {
    pocketPct: best((b) => b.pocketPct),
    carryPct: best((b) => b.carryPct),
    strikePct: best((b) => b.strikePct)
  };
}

/** A cell under construction: its own totals plus one entry per game feeding it. */
interface CellAccumulator {
  cell: Omit<BallGameCell, "sessions">;
  sessions: Map<number, BallGameSession>;
}

interface BallAccumulator {
  firstBalls: number;
  pocket: number;
  pocketStrikes: number;
  strikes: number;
  firstBallPins: number;
  followUpOpps: number;
  followUps: number;
  byGame: Map<number, CellAccumulator>;
  leaves: Map<string, LeaveStats>;
}

function emptyAccumulator(): BallAccumulator {
  return {
    firstBalls: 0,
    pocket: 0,
    pocketStrikes: 0,
    strikes: 0,
    firstBallPins: 0,
    followUpOpps: 0,
    followUps: 0,
    byGame: new Map(),
    leaves: new Map()
  };
}

/** One night on the History trend line: its average, and the games behind it. */
export interface SessionTrendPoint {
  sessionId?: number;
  date: string;
  alley: string;
  event?: string;
  /** The oil pattern the night was bowled on, by name. */
  oilPattern?: string;
  average: number;
  scores: number[];
}

/**
 * Average by session, oldest first, for the History trend.
 *
 * The lane filter applies per game, not per session: a score belongs to the
 * pair it was bowled on and cannot be split below that, so a game that never
 * touched a selected lane leaves the line, and a session left with no games
 * leaves it entirely. Sessions with nothing scored yet are dropped rather than
 * plotted at zero.
 */
export function calculateSessionTrend(
  sessions: SessionSummary[],
  selectedLanes?: string[]
): SessionTrendPoint[] {
  const filter = selectedLanes && selectedLanes.length ? new Set(selectedLanes) : undefined;

  return [...sessions]
    .sort((a, b) => a.session.date.localeCompare(b.session.date))
    .flatMap((s) => {
      const scores = s.games
        .filter((g) => !filter || gameLanes(g).some((l) => filter.has(l)))
        .flatMap((g) => (g.final_score !== undefined ? [g.final_score] : []));
      if (scores.length === 0) return [];
      return [
        {
          sessionId: s.session.id,
          date: s.session.date,
          alley: s.session.alley_name,
          event: s.session.description,
          oilPattern: patternOf(s.session),
          average: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
          scores
        }
      ];
    });
}

/** One night, with the whole stats block computed for it alone. */
export interface SessionMetricPoint {
  sessionId?: number;
  date: string;
  alley: string;
  event?: string;
  oilPattern?: string;
  /** Completed games behind this point, so a thin night can be drawn as one. */
  games: number;
  stats: BowlingStats;
}

/**
 * Every stat, by session, oldest first (ADR-061b).
 *
 * One entry per night carrying a whole `BowlingStats`, rather than a function
 * per metric. That is the point: the graph of strike % is `calculateStats`
 * run over one night, so it cannot drift from the strike % on the tile above
 * it. A per-metric calculator would have been a second definition of every
 * rate, which is what ADR-048 is about.
 *
 * Sessions with nothing scored yet are dropped rather than plotted at zero.
 * The lane filter applies inside `calculateStats`, per frame, so a game across
 * two lanes still counts on the pair it was bowled on.
 */
export function calculateSessionMetrics(
  sessions: SessionSummary[],
  selectedLanes?: string[],
  handedness: Handedness = "right"
): SessionMetricPoint[] {
  const filter = selectedLanes && selectedLanes.length ? new Set(selectedLanes) : undefined;

  return [...sessions]
    .sort((a, b) => a.session.date.localeCompare(b.session.date))
    .flatMap((s) => {
      const games = s.games.filter((g) => gameTouchesLanes(g, filter));
      if (games.length === 0) return [];
      const stats = calculateStats([{ session: s.session, games }], selectedLanes, handedness);
      if (stats.completedGames === 0) return [];
      return [
        {
          sessionId: s.session.id,
          date: s.session.date,
          alley: s.session.alley_name,
          event: s.session.description,
          oilPattern: patternOf(s.session),
          games: stats.completedGames,
          stats
        }
      ];
    });
}

/** One game of a session, with the whole stats block computed for it alone. */
export interface GameMetricPoint {
  gameId?: number;
  gameNumber: number;
  lanes: string[];
  stats: BowlingStats;
}

/**
 * Every stat, by game, for one session (ADR-061b).
 *
 * The same trick as `calculateSessionMetrics` at a finer grain, and for the
 * same reason: a game's strike rate is `calculateStats` run over that game, so
 * it cannot disagree with the session total above it.
 *
 * Unlike the session version this keeps a game that has not been scored yet.
 * There, an unscored night is a night that has not happened and would plot at
 * nothing; here it is the game in front of you, and its strike rate through
 * six frames is the most interesting number on the screen. Its average comes
 * back null and breaks the line, which is the honest shape.
 */
export function calculateGameMetrics(
  session: SessionSummary,
  handedness: Handedness = "right"
): GameMetricPoint[] {
  return [...session.games]
    .sort((a, b) => a.game_number - b.game_number)
    .flatMap((game) => {
      const frames = (game as GameWithFrames).frames ?? [];
      if (frames.length === 0) return [];
      return [
        {
          gameId: game.id,
          gameNumber: game.game_number,
          lanes: gameLanes(game),
          stats: calculateStats([{ session: session.session, games: [game] }], undefined, handedness)
        }
      ];
    });
}

/**
 * Per-ball pocket, carry and strike rates, broken out by game number, plus the
 * leaves each ball produced (ADR-047, amended by ADR-048).
 *
 * Only fresh-rack balls count, and only those with a `ball_id`; the rest are
 * reported as `unattributed` rather than silently dropped, so a half-tagged
 * history reads as incomplete instead of authoritative.
 *
 * Ball choice is not random. A ball pulled only when the lanes are burnt will
 * show a worse rate for reasons that are nothing to do with the ball. These
 * numbers describe what happened, not what would have happened with a
 * different ball.
 */
export function calculateBallPerformance(
  sessions: SessionSummary[],
  balls: Ball[],
  selectedLanes?: string[],
  handedness: Handedness = "right"
): BallPerformanceReport {
  const filter = selectedLanes && selectedLanes.length ? new Set(selectedLanes) : undefined;
  const byId = new Map(balls.filter((b) => b.id != null).map((b) => [b.id!, b]));
  const acc = new Map<number, BallAccumulator>();
  let unattributed = 0;

  // The cell a ball's throws in one game land in, made on first use.
  const cellFor = (entry: BallAccumulator, gameNumber: number): CellAccumulator => {
    const slot = entry.byGame.get(gameNumber) ?? {
      cell: {
        gameNumber,
        firstBalls: 0,
        pocket: 0,
        strikes: 0,
        pocketStrikes: 0,
        firstBallPins: 0,
        followUpOpps: 0,
        followUps: 0
      },
      sessions: new Map<number, BallGameSession>()
    };
    entry.byGame.set(gameNumber, slot);
    return slot;
  };

  for (const s of sessions) {
    for (const game of s.games) {
      for (const frame of game.frames) {
        if (!frameOnSelectedLane(game, frame.frame_number, filter)) continue;

        for (const shot of freshRackShots(frame)) {
          const struck = clears(shot.pins_standing);
          if (shot.ball_id == null) {
            unattributed++;
            continue;
          }
          if (!acc.has(shot.ball_id)) acc.set(shot.ball_id, emptyAccumulator());
          const entry = acc.get(shot.ball_id)!;
          const pocket = resolvePocketHit(shot, handedness);
          const pins = PINS - shot.pins_standing.length;
          entry.firstBalls++;
          entry.firstBallPins += pins;
          if (struck) entry.strikes++;
          if (pocket) entry.pocket++;
          if (pocket && struck) entry.pocketStrikes++;

          const slot = cellFor(entry, game.game_number);
          slot.cell.firstBalls++;
          slot.cell.firstBallPins += pins;
          if (struck) slot.cell.strikes++;
          if (pocket) slot.cell.pocket++;
          if (pocket && struck) slot.cell.pocketStrikes++;

          if (s.session.id != null && game.id != null) {
            const contribution = slot.sessions.get(game.id) ?? {
              sessionId: s.session.id,
              gameId: game.id,
              date: s.session.date,
              alley: s.session.alley_name,
              event: s.session.description,
              lanes: gameLanes(game),
              oilPattern: s.session.oil_pattern,
              firstBalls: 0,
              pocket: 0,
              strikes: 0,
              pocketStrikes: 0
            };
            contribution.firstBalls++;
            if (struck) contribution.strikes++;
            if (pocket) contribution.pocket++;
            if (pocket && struck) contribution.pocketStrikes++;
            slot.sessions.set(game.id, contribution);
          }
        }

        // A leave belongs to the ball that made it, which in the 10th is not
        // always the ball that threw shot 1.
        for (const { shot, leave, chance, converted } of leaveEvents(frame)) {
          if (shot.ball_id == null) continue;
          const entry = acc.get(shot.ball_id);
          if (!entry) continue;
          const key = leave.join("-");
          const stat = entry.leaves.get(key) ?? {
            pins: leave,
            attempts: 0,
            chances: 0,
            conversions: 0,
            conversionPct: null,
            sharePct: null
          };
          stat.attempts++;
          if (chance) stat.chances++;
          if (converted) stat.conversions++;
          entry.leaves.set(key, stat);
        }
      }

      // Strike on strike, per ball (ADR-139): the same pairs as ADR-124,
      // credited to the ball that threw the follow-up, since its result is the
      // one being read. The lane filter still goes by the first strike's frame.
      for (const next of strikeFollowUps(game as GameWithFrames, filter)) {
        if (next.ball_id == null) continue;
        const entry = acc.get(next.ball_id);
        if (!entry) continue;
        const struck = clears(next.pins_standing);
        const cell = cellFor(entry, game.game_number).cell;
        entry.followUpOpps++;
        cell.followUpOpps++;
        if (struck) {
          entry.followUps++;
          cell.followUps++;
        }
      }
    }
  }

  const perBall = [...acc.entries()].map(([ballId, e]) => ({
    ballId,
    name: byId.get(ballId)?.name ?? t`Ball #${ballId}`,
    imageThumb: byId.get(ballId)?.catalog_snapshot?.imageThumb ?? null,
    brand: byId.get(ballId)?.catalog_snapshot?.brand ?? null,
    firstBalls: e.firstBalls,
    pocketPct: rate(e.pocket, e.firstBalls),
    carryPct: rate(e.pocketStrikes, e.pocket),
    strikePct: rate(e.strikes, e.firstBalls),
    firstBallAverage: pinsPerBall(e.firstBallPins, e.firstBalls),
    strikeOnStrikePct: rate(e.followUps, e.followUpOpps),
    byGame: [...e.byGame.values()]
      .map((slot) => ({
        ...slot.cell,
        sessions: [...slot.sessions.values()].sort((x, y) => y.date.localeCompare(x.date))
      }))
      .sort((a, b) => a.gameNumber - b.gameNumber),
    leaves: [...e.leaves.values()]
      .map((l) => ({
        ...l,
        conversionPct: rate(l.conversions, l.chances),
        // Against this ball's own fresh-rack balls, so the share answers "how
        // often does this ball leave that", not "how much do I throw it".
        sharePct: rate(l.attempts, e.firstBalls)
      }))
      .sort(
        (a, b) =>
          b.attempts - a.attempts ||
          a.pins.length - b.pins.length ||
          comparePins(a.pins, b.pins)
      )
  }));

  // Most-thrown first. Sorting by rate puts the ball thrown once and struck
  // with above the ball with three hundred balls behind it (ADR-048).
  return {
    balls: perBall.sort((a, b) => b.firstBalls - a.firstBalls || a.name.localeCompare(b.name)),
    unattributed
  };
}

/** Element-wise numeric compare of two ascending pin lists. */
function comparePins(a: PinNumber[], b: PinNumber[]): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}

// ---------------------------------------------------------------------------
// Session filtering
// ---------------------------------------------------------------------------

export interface FilterOptions {
  oilPattern?: string;
  alleyName?: string;
  /** The session's own description: "League", "Practice", "SIA Bilateral".
   *  Matched exactly, since these come from a picker built out of the values
   *  already used rather than being typed again. */
  event?: string;
  laneNumber?: string;
  /** With `oilPattern`, keep a game bowled partly on the pattern whole, as a
   *  list of nights does. Without it, such a game keeps only the frames that
   *  were on the pattern and no score (ADR-278), which is what a stat wants. */
  wholeGames?: boolean;
  /** Keep only this position in the night: every third game, say. Filtering the
   *  games here rather than teaching each calculator about it is what lets the
   *  whole Stats screen slice by game with no calculator changes. */
  gameNumber?: number;
}

export function filterSessionsBy(
  sessions: SessionSummary[],
  filter: FilterOptions
): SessionSummary[] {
  return sessions.reduce<SessionSummary[]>((acc, s) => {
    if (filter.gameNumber != null) {
      const games = s.games.filter((g) => g.game_number === filter.gameNumber);
      if (games.length === 0) return acc;
      s = { session: s.session, games };
    }

    if (filter.oilPattern) {
      const games = gamesOnPattern(s, filter.oilPattern, filter.wholeGames === true);
      if (games.length === 0) return acc;
      s = { session: s.session, games };
    }

    if (filter.alleyName) {
      if (s.session.alley_name.toLowerCase() !== filter.alleyName.toLowerCase()) return acc;
    }

    if (filter.event) {
      if ((s.session.description ?? "").toLowerCase() !== filter.event.toLowerCase()) return acc;
    }

    if (filter.laneNumber) {
      const wanted = filter.laneNumber.toLowerCase();
      const filteredGames = s.games.filter((g) => {
        const lanes = g.lanes ?? (g.lane_number ? [g.lane_number] : []);
        return lanes.some((l) => l.toLowerCase() === wanted);
      });
      if (filteredGames.length === 0) return acc;
      acc.push({ session: s.session, games: filteredGames });
      return acc;
    }

    acc.push(s);
    return acc;
  }, []);
}

/**
 * A session's games on a pattern, matched by name as the filter always has
 * been (any part of it, any case). A lane may be on a different pattern from
 * its session (ADR-278), so this is a question about each lane:
 *
 * - a game with every lane on the pattern is kept as it is;
 * - a game with no lane on it is dropped;
 * - a game with one lane on it keeps only that lane's frames and loses its
 *   score, since 200 is not a score on either pattern. `frames_on_pattern`
 *   says it was finished, so the stats still count its balls. `whole` keeps
 *   it as it is instead, for a list of nights.
 */
function gamesOnPattern(s: SessionSummary, pattern: string, whole: boolean): SessionSummary["games"] {
  const wanted = pattern.toLowerCase();
  const matches = (name: string | undefined) => (name?.toLowerCase() ?? "").includes(wanted);
  const nameOf = (id: number | undefined) =>
    id === s.session.oil_pattern_id ? s.session.oil_pattern : id == null ? undefined : s.session.lane_pattern_names?.[id];
  return s.games.flatMap((g) => {
    const hits = gamePatternIds(s.session.oil_pattern_id, g).map((id) => matches(nameOf(id)));
    if (!hits.some(Boolean)) return [];
    if (whole || hits.every(Boolean)) return [g];
    return [
      {
        ...g,
        final_score: undefined,
        frames_on_pattern: typeof g.final_score === "number",
        frames: g.frames.filter((f) => matches(framePatternName(s.session, g, f.frame_number)))
      }
    ];
  });
}

// ---------------------------------------------------------------------------
// Open frames
// ---------------------------------------------------------------------------

/** One leave, and how often it goes open. */
export interface OpenFrameLeave {
  pins: PinNumber[];
  /** Times this leave was thrown at, so it could be made or missed. */
  chances: number;
  conversions: number;
  misses: number;
  conversionPct: number | null;
  /** Opens a game. What the row is read on: a raw count of 10-pin misses says
   *  as much about being right-handed as about shooting spares. */
  perGame: number | null;
}

/** Opens of one kind, against the games they happened in. */
export interface OpenFrameKind {
  openFrames: number;
  perGame: number | null;
}

/** One night, and how often it went open. */
export interface OpenFrameTrendPoint {
  sessionId?: number;
  date: string;
  alley: string;
  games: number;
  openFrames: number;
  perGame: number;
}

export interface OpenFrameReport {
  /** Completed games in view: the denominator of every per-game figure here. */
  games: number;
  /** Every open frame, whatever left it open. */
  openFrames: number;
  openFramesPerGame: number | null;
  /** `openFramesPerGame` at `PINS_PER_OPEN`. A rule of thumb, labelled as one. */
  pinsLostPerGame: number | null;
  /** The same opens, split by what caused them. They sum to `openFrames`. */
  makeable: OpenFrameKind;
  washout: OpenFrameKind;
  split: OpenFrameKind;
  /** Makeable leaves only, most often first. Splits belong to the first ball,
   *  so ranking them among spares you missed would be reading the wrong page. */
  leaves: OpenFrameLeave[];
  /** By session, oldest first. Every open, matching the headline. */
  trend: OpenFrameTrendPoint[];
}

/**
 * How often frames go open, on what, and roughly what that costs (ADR-058,
 * amended by ADR-059).
 *
 * The headline counts **every** open frame, because that is what an open frame
 * is on the scoresheet and a bowler counting their own night counts all of
 * them. The three kinds are broken out under it rather than filtered away, so
 * a night full of splits reads as a first-ball problem instead of quietly
 * shrinking the number.
 *
 * The leave list stays makeable-only: it is a list of spares to go and work
 * on, and no amount of spare shooting removes a 7-10.
 *
 * Only completed games count, matching `calculateStats`. A frame in a game
 * still being bowled is unfinished, not open.
 */
export function calculateOpenFrames(
  sessions: SessionSummary[],
  selectedLanes?: string[]
): OpenFrameReport {
  const filter = selectedLanes && selectedLanes.length ? new Set(selectedLanes) : undefined;
  const leaveMap = new Map<string, OpenFrameLeave>();
  const trend: OpenFrameTrendPoint[] = [];
  let games = 0;
  let openFrames = 0;
  let makeable = 0;
  let washout = 0;
  let split = 0;

  for (const s of [...sessions].sort((a, b) => a.session.date.localeCompare(b.session.date))) {
    let sessionGames = 0;
    let sessionOpens = 0;

    for (const game of s.games) {
      if (typeof game.final_score !== "number") continue;
      if (!gameTouchesLanes(game, filter)) continue;
      sessionGames++;

      for (const frame of game.frames) {
        if (!frameOnSelectedLane(game, frame.frame_number, filter)) continue;
        for (const { leave, chance, converted } of leaveEvents(frame)) {
          if (!chance) continue;

          const kind = openFrameKind(leave);
          if (!converted) {
            sessionOpens++;
            if (kind === "washout") washout++;
            else if (kind === "split") split++;
            else makeable++;
          }

          // The list is the spare game, so splits and washouts stay off it.
          if (kind !== "makeable") continue;
          const key = leave.join("-");
          if (!leaveMap.has(key)) {
            leaveMap.set(key, {
              pins: leave,
              chances: 0,
              conversions: 0,
              misses: 0,
              conversionPct: null,
              perGame: null
            });
          }
          const entry = leaveMap.get(key)!;
          entry.chances++;
          if (converted) entry.conversions++;
          else entry.misses++;
        }
      }
    }

    if (sessionGames === 0) continue;
    games += sessionGames;
    openFrames += sessionOpens;
    trend.push({
      sessionId: s.session.id,
      date: s.session.date,
      alley: s.session.alley_name,
      games: sessionGames,
      openFrames: sessionOpens,
      perGame: round1(sessionOpens / sessionGames)
    });
  }

  const leaves = [...leaveMap.values()]
    .map((l) => ({
      ...l,
      conversionPct: rate(l.conversions, l.chances),
      perGame: perGame(l.misses, games)
    }))
    .filter((l) => l.misses > 0)
    .sort((a, b) => b.misses - a.misses || b.chances - a.chances || comparePins(a.pins, b.pins));

  return {
    games,
    openFrames,
    openFramesPerGame: perGame(openFrames, games),
    pinsLostPerGame: games === 0 ? null : Math.round((openFrames / games) * PINS_PER_OPEN),
    makeable: { openFrames: makeable, perGame: perGame(makeable, games) },
    washout: { openFrames: washout, perGame: perGame(washout, games) },
    split: { openFrames: split, perGame: perGame(split, games) },
    leaves,
    trend
  };
}

/** Which of the three a leave belongs to. Exactly one, since a standing head
 *  pin and a missing one are exclusive. Matches the split the leaves card on
 *  Stats already draws. */
function openFrameKind(leave: PinNumber[]): "makeable" | "washout" | "split" {
  if (isWashout(leave)) return "washout";
  if (isSplit(leave) && !isBabySplit(leave)) return "split";
  return "makeable";
}

/** One decimal. `null` when there is nothing to divide by. */
function perGame(total: number, games: number): number | null {
  if (games === 0) return null;
  return round1(total / games);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

// ---------------------------------------------------------------------------
// Game-number trend
// ---------------------------------------------------------------------------

/** One slot of the night, with the whole stats block for it. */
export interface GameNumberMetricPoint {
  gameNumber: number;
  /** Completed games in this slot. Thin slots are real and stay in the list. */
  games: number;
  stats: BowlingStats;
  /** The nights behind the slot, newest first, so a point can name them. */
  sessions: GameSlotSession[];
}

/** One night's game in a slot: where it was, and every score of that night,
 *  so the slot's own game can be shown among the others. */
export interface GameSlotSession {
  sessionId: number;
  gameId: number;
  date: string;
  alley: string;
  event?: string;
  oilPattern?: string;
  lanes: string[];
  /** Every game of the night in order, null for one never finished. */
  scores: Array<number | null>;
}

/**
 * How you bowl by position in the night (ADR-056, ADR-061b): every game 1
 * against every game 2, and so on, first slot first.
 *
 * This is not the same question as the session trend, which asks whether you
 * are improving over months. This one holds the calendar still and asks what
 * happens between the first frame of the night and the last.
 *
 * Built like the other two metric series: narrow the games to the slot, then
 * run `calculateStats` over what is left. Every rate on the screen therefore
 * comes from one calculator, whichever axis it happens to be plotted on.
 *
 * The slots thin out fast: most nights are three games, so game 4 and beyond
 * carry a handful between them. The count rides on every point rather than
 * being hidden behind a rate, and callers decide what is too thin to show.
 */
export function calculateGameNumberMetrics(
  sessions: SessionSummary[],
  selectedLanes?: string[],
  handedness: Handedness = "right"
): GameNumberMetricPoint[] {
  const slots = [
    ...new Set(sessions.flatMap((s) => s.games.map((g) => g.game_number)))
  ].sort((a, b) => a - b);

  const filter = selectedLanes && selectedLanes.length ? new Set(selectedLanes) : undefined;

  return slots.flatMap((gameNumber) => {
    const inSlot = filterSessionsBy(sessions, { gameNumber });
    if (inSlot.length === 0) return [];
    const stats = calculateStats(inSlot, selectedLanes, handedness);
    if (stats.totalGames === 0) return [];
    return [{ gameNumber, games: stats.completedGames, stats, sessions: slotSessions(sessions, gameNumber, filter) }];
  });
}

/** The finished games in one slot that the lane filter keeps, newest night
 *  first, each with the rest of its night. */
function slotSessions(
  sessions: SessionSummary[],
  gameNumber: number,
  filter: Set<string> | undefined
): GameSlotSession[] {
  return sessions
    .flatMap((s) => {
      const game = s.games.find((g) => g.game_number === gameNumber);
      if (!game || game.id == null || s.session.id == null) return [];
      if (game.final_score === undefined || !gameTouchesLanes(game, filter)) return [];
      const night = [...s.games].sort((a, b) => a.game_number - b.game_number);
      return [
        {
          sessionId: s.session.id,
          gameId: game.id,
          date: s.session.date,
          alley: s.session.alley_name,
          event: s.session.description,
          oilPattern: patternOf(s.session),
          lanes: gameLanes(game),
          scores: night.map((g) => g.final_score ?? null)
        }
      ];
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.sessionId - a.sessionId);
}
