import { describe, expect, it } from "vitest";
import {
  calculateBallPerformance,
  calculateCommonLeaves,
  calculateGameNumberMetrics,
  calculateOpenFrames,
  calculateGameMetrics,
  calculateSessionMetrics,
  calculateSessionTrend,
  calculateStats,
  filterSessionsBy,
  findRateLeaders,
  finishedGamesOnly
} from "./stats";
import type { Ball, Frame, Game, PinNumber, SessionSummary, Shot } from "../types/bowling";

const NONE: PinNumber[] = [];

function frame(
  n: number,
  s1: PinNumber[],
  s2?: PinNumber[],
  s3?: PinNumber[]
): Frame {
  const shots: Shot[] = [{ pins_standing: s1 }];
  if (s2 !== undefined) shots.push({ pins_standing: s2 });
  if (s3 !== undefined) shots.push({ pins_standing: s3 });
  return {
    game_id: 1,
    frame_number: n,
    shots,
    is_strike: s1.length === 0,
    is_spare: s1.length > 0 && s2?.length === 0
  };
}

function game(finalScore: number | undefined, frames: Frame[]): Game & { frames: Frame[] } {
  return { id: 1, session_id: 1, game_number: 1, final_score: finalScore, frames };
}

function session(alley: string, games: Array<Game & { frames: Frame[] }>): SessionSummary {
  return { session: { date: "2026-06-07", alley_name: alley }, games };
}

describe("finishedGamesOnly (ADR-216)", () => {
  it("keeps finished games, and drops a session left with none", () => {
    const strike = frame(1, NONE);
    const done = game(150, [strike]);
    const live = { ...game(undefined, [strike]), id: 2 };
    const kept = finishedGamesOnly([session("Mixed", [done, live]), session("Live only", [live])]);

    expect(kept).toHaveLength(1);
    expect(kept[0].games).toEqual([done]);
  });

  it("leaves a game still being bowled out of the first-ball rates", () => {
    const stats = calculateStats(finishedGamesOnly([session("Live", [game(undefined, [frame(1, NONE)])])]));
    expect(stats.totalGames).toBe(0);
    expect(stats.pocketPct).toBeNull();
    expect(stats.strikePct).toBeNull();
  });
});

describe("calculateStats", () => {
  it("returns null metrics for no data", () => {
    const stats = calculateStats([]);
    expect(stats).toEqual({
      totalSessions: 0,
      totalGames: 0,
      completedGames: 0,
      averageScore: null,
      highGame: null,
      lowGame: null,
      strikePct: null,
      sparePct: null,
      pocketPct: null,
      carryPct: null,
      firstBallAverage: null,
      strikeOnStrikePct: null,
      bestStreak: null,
      byAlley: []
    });
  });

  it("scores a perfect game as 100% strikes", () => {
    const frames = [
      ...Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)),
      frame(10, NONE, NONE, NONE)
    ];
    const stats = calculateStats([session("Perfect Lanes", [game(300, frames)])]);

    expect(stats.completedGames).toBe(1);
    expect(stats.averageScore).toBe(300);
    expect(stats.highGame).toBe(300);
    expect(stats.strikePct).toBe(100);
    expect(stats.sparePct).toBeNull(); // no spare opportunities
  });

  it("reads a perfect game as every strike followed by a strike, and a streak of twelve", () => {
    const frames = [
      ...Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)),
      frame(10, NONE, NONE, NONE)
    ];
    const stats = calculateStats([session("Perfect Lanes", [game(300, frames)])]);
    // Twelve strikes, eleven of which had a ball after them.
    expect(stats.strikeOnStrikePct).toBe(100);
    expect(stats.bestStreak).toBe(12);
  });

  describe("strike on strike", () => {
    /** X X 9/ X 7- ... : the frames after the 4th are open so only the opening
     *  strikes matter. */
    const open = (from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => frame(from + i, [10], [10]));

    it("counts the next ball after each strike, across frames", () => {
      // Strikes in 1, 2 and 4. Frame 1 is followed by a strike, 2 by the 3rd
      // frame's first ball (a leave), and 4 by an open frame's first ball.
      const frames = [
        frame(1, NONE),
        frame(2, NONE),
        frame(3, [9], NONE),
        frame(4, NONE),
        ...open(5, 10)
      ];
      const stats = calculateStats([session("A", [game(120, frames)])]);
      expect(stats.strikeOnStrikePct).toBe(33); // 1 of 3
      expect(stats.bestStreak).toBe(2);
    });

    it("follows a 10th frame strike into its bonus balls, and not past the last ball", () => {
      // 10th: strike, strike, 9. Two strikes have a ball after them (one is
      // followed by a strike, one by a 9) and the last ball has none.
      const frames = [...open(1, 9), frame(10, NONE, NONE, [9])];
      const stats = calculateStats([session("A", [game(100, frames)])]);
      expect(stats.strikeOnStrikePct).toBe(50);
      expect(stats.bestStreak).toBe(2);
    });

    it("does not carry a streak or a pair from one game into the next", () => {
      const strikeGame = [...open(1, 8), frame(9, NONE), frame(10, NONE, [9], [10])];
      const nextGame = [frame(1, NONE), ...open(2, 10)];
      const stats = calculateStats([session("A", [game(100, strikeGame), game(100, nextGame)])]);
      // Game one: strikes in 9 and 10. 9 is followed by a strike, the 10th's
      // first ball is followed by a 9 (the next ball is a spare try, not a
      // fresh rack). Game two opens with a strike followed by a leave.
      expect(stats.bestStreak).toBe(2);
      expect(stats.strikeOnStrikePct).toBe(33); // 1 of 3
    });

    it("is null until a strike has a ball after it", () => {
      const frames = [...open(1, 9), frame(10, [10], [10])];
      expect(calculateStats([session("A", [game(90, frames)])]).strikeOnStrikePct).toBeNull();
      expect(calculateStats([session("A", [game(90, frames)])]).bestStreak).toBe(0);
    });
  });

  it("counts spare opportunities and conversions", () => {
    // 9 open frames (no strike, no spare), 10th open.
    const frames = [
      frame(1, [10], NONE), // spare made (9 then clear)
      frame(2, [10], [10]), // spare opportunity missed
      ...Array.from({ length: 7 }, (_, i) => frame(i + 3, [10], [10])),
      frame(10, [10], [10])
    ];
    const stats = calculateStats([session("Spare Lanes", [game(90, frames)])]);

    // Frames 1-9: 9 first-ball opps, 0 strikes. 10th ball1 opp, 0 strikes.
    expect(stats.strikePct).toBe(0);
    // Spare opps: frames 1-9 each have a 2nd ball (9) + 10th (1) = 10.
    // Made: only frame 1. 1/10 = 10%.
    expect(stats.sparePct).toBe(10);
  });

  it("averages only completed games and groups by alley", () => {
    const open = [
      ...Array.from({ length: 9 }, (_, i) => frame(i + 1, [10], [10])),
      frame(10, [10], [10])
    ];
    const sessions: SessionSummary[] = [
      session("Alley A", [game(150, open), game(undefined, open)]),
      session("Alley B", [game(120, open)])
    ];
    const stats = calculateStats(sessions);

    expect(stats.totalGames).toBe(3);
    expect(stats.completedGames).toBe(2);
    expect(stats.averageScore).toBe(135); // (150 + 120) / 2
    expect(stats.highGame).toBe(150);
    expect(stats.byAlley).toEqual([
      { alley: "Alley A", games: 1, average: 150, high: 150 },
      { alley: "Alley B", games: 1, average: 120, high: 120 }
    ]);
  });
});

describe("calculateCommonLeaves", () => {
  it("returns empty array for no sessions", () => {
    expect(calculateCommonLeaves([])).toEqual([]);
  });

  it("counts leaves and conversions correctly", () => {
    // Frame leaving the 10-pin, converted
    const f1 = frame(1, [10 as PinNumber], NONE);
    // Frame leaving the 10-pin, not converted
    const f2 = frame(2, [10 as PinNumber], [10 as PinNumber]);
    // Frame leaving pins 7 and 10
    const f3 = frame(3, [7 as PinNumber, 10 as PinNumber], NONE);
    const sessions: SessionSummary[] = [
      session("Lanes", [game(undefined, [f1, f2, f3])])
    ];
    const result = calculateCommonLeaves(sessions);

    // 10-pin leave appears twice, most frequent
    expect(result[0].pins).toEqual([10]);
    expect(result[0].attempts).toBe(2);
    expect(result[0].conversions).toBe(1);
    expect(result[0].conversionPct).toBe(50);

    // Three fresh-rack balls behind it, so two 10 pins is two thirds of them.
    expect(result[0].sharePct).toBe(67);

    // 7-10 split appears once
    expect(result[1].pins).toEqual([7, 10]);
    expect(result[1].attempts).toBe(1);
    expect(result[1].conversions).toBe(1);
    expect(result[1].conversionPct).toBe(100);
  });

  it("ignores strikes", () => {
    const strikeFrames = Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE));
    const sessions: SessionSummary[] = [
      session("Lanes", [game(undefined, strikeFrames)])
    ];
    expect(calculateCommonLeaves(sessions)).toEqual([]);
  });

  it("sorts by frequency descending", () => {
    // 7-pin leave once, 10-pin leave three times
    const f1 = frame(1, [10 as PinNumber], NONE);
    const f2 = frame(2, [10 as PinNumber], NONE);
    const f3 = frame(3, [10 as PinNumber], NONE);
    const f4 = frame(4, [7 as PinNumber], NONE);
    const sessions: SessionSummary[] = [
      session("Lanes", [game(undefined, [f1, f2, f3, f4])])
    ];
    const result = calculateCommonLeaves(sessions);

    expect(result[0].pins).toEqual([10]);
    expect(result[0].attempts).toBe(3);
    expect(result[1].pins).toEqual([7]);
    expect(result[1].attempts).toBe(1);
  });

  it("tie-breaks equal attempts by fewer pins, then lower pin number", () => {
    // Three leaves each with 1 attempt: [3,10], [7], [10]
    // Expected order: [7] (1 pin, lower) before [10] (1 pin, higher) before [3,10] (2 pins)
    const f1 = frame(1, [3 as PinNumber, 10 as PinNumber], NONE);
    const f2 = frame(2, [10 as PinNumber], NONE);
    const f3 = frame(3, [7 as PinNumber], NONE);
    const sessions: SessionSummary[] = [
      session("Lanes", [game(undefined, [f1, f2, f3])])
    ];
    const result = calculateCommonLeaves(sessions);

    expect(result).toHaveLength(3);
    // All have 1 attempt; then fewer pins first; then lower pin first
    expect(result[0].pins).toEqual([7]);   // 1-pin, pin 7 (lower)
    expect(result[1].pins).toEqual([10]);  // 1-pin, pin 10 (higher)
    expect(result[2].pins).toEqual([3, 10]); // 2-pins
  });
});

describe("filterSessionsBy", () => {
  const makeSession = (
    alley: string,
    oilPattern: string | undefined,
    gamesData: Array<{ lane?: string }>
  ): SessionSummary => ({
    session: { date: "2026-06-01", alley_name: alley, oil_pattern: oilPattern },
    games: gamesData.map((g, i) => ({
      id: i + 1,
      session_id: 1,
      game_number: i + 1,
      lane_number: g.lane,
      frames: []
    }))
  });

  it("returns all sessions when no filter applied", () => {
    const sessions = [
      makeSession("Alley A", "Sport", [{ lane: "1" }]),
      makeSession("Alley B", "House", [{ lane: "2" }])
    ];
    expect(filterSessionsBy(sessions, {})).toHaveLength(2);
  });

  it("filters by alley name (case-insensitive)", () => {
    const sessions = [
      makeSession("Bowlero", undefined, [{}]),
      makeSession("AMF", undefined, [{}])
    ];
    const result = filterSessionsBy(sessions, { alleyName: "bowlero" });
    expect(result).toHaveLength(1);
    expect(result[0].session.alley_name).toBe("Bowlero");
  });

  it("filters by oil pattern (contains, case-insensitive)", () => {
    const sessions = [
      makeSession("Lanes A", "PBA Wolf", [{}]),
      makeSession("Lanes B", "House Shot", [{}]),
      makeSession("Lanes C", "PBA Bear", [{}])
    ];
    const result = filterSessionsBy(sessions, { oilPattern: "pba" });
    expect(result).toHaveLength(2);
    expect(result.map((s) => s.session.alley_name)).toEqual(["Lanes A", "Lanes C"]);
  });

  it("filters games by lane number within a session", () => {
    const sessions = [
      makeSession("Alley", undefined, [{ lane: "5" }, { lane: "6" }, { lane: "5" }])
    ];
    const result = filterSessionsBy(sessions, { laneNumber: "5" });
    expect(result).toHaveLength(1);
    expect(result[0].games).toHaveLength(2);
  });

  it("excludes sessions where no games match the lane filter", () => {
    const sessions = [
      makeSession("Alley A", undefined, [{ lane: "1" }]),
      makeSession("Alley B", undefined, [{ lane: "2" }])
    ];
    const result = filterSessionsBy(sessions, { laneNumber: "3" });
    expect(result).toHaveLength(0);
  });

  it("matches either lane of a cross-lane game", () => {
    const sessions: SessionSummary[] = [
      {
        session: { date: "2026-06-01", alley_name: "Cross", oil_pattern: undefined },
        games: [
          { id: 1, session_id: 1, game_number: 1, lanes: ["9", "10"], lane_number: "9", frames: [] }
        ]
      }
    ];
    // The second lane of the pair must still match (was the cross-lane bug).
    expect(filterSessionsBy(sessions, { laneNumber: "10" })).toHaveLength(1);
    expect(filterSessionsBy(sessions, { laneNumber: "9" })).toHaveLength(1);
    expect(filterSessionsBy(sessions, { laneNumber: "11" })).toHaveLength(0);
  });
});

describe("spare rate: real-split exclusion", () => {
  it("a real split is excluded from spare rate numerator AND denominator", () => {
    // Frame 1: real split [4,6], not converted (should be excluded entirely)
    // Frame 2: normal leave [10], not converted (spare opp, not made)
    // Expected: sparePct = 0/1 = 0% (only frame 2 counts)
    const f1 = frame(1, [4 as PinNumber, 6 as PinNumber], [4 as PinNumber, 6 as PinNumber]);
    const f2 = frame(2, [10 as PinNumber], [10 as PinNumber]);
    const sessions: SessionSummary[] = [session("Lanes", [game(undefined, [f1, f2])])];
    const stats = calculateStats(sessions);
    expect(stats.sparePct).toBe(0); // 0/1
  });

  it("a baby split IS counted as a spare opportunity", () => {
    // Frame 1: baby split [3,10], converted (spare opp, made)
    // Frame 2: baby split [9,10], not converted (spare opp, not made)
    // Expected: sparePct = 1/2 = 50%
    const f1 = frame(1, [3 as PinNumber, 10 as PinNumber], NONE);
    const f2 = frame(2, [9 as PinNumber, 10 as PinNumber], [9 as PinNumber, 10 as PinNumber]);
    const sessions: SessionSummary[] = [session("Lanes", [game(undefined, [f1, f2])])];
    const stats = calculateStats(sessions);
    expect(stats.sparePct).toBe(50); // 1/2
  });

  it("a washout is excluded from spare rate numerator AND denominator", () => {
    // Frame 1: washout [1,2,10], not converted (excluded entirely)
    // Frame 2: normal leave [10], converted (spare opp, made)
    // Expected: sparePct = 1/1 = 100% (only frame 2 counts)
    const f1 = frame(
      1,
      [1 as PinNumber, 2 as PinNumber, 10 as PinNumber],
      [1 as PinNumber, 2 as PinNumber, 10 as PinNumber]
    );
    const f2 = frame(2, [10 as PinNumber], NONE);
    const sessions: SessionSummary[] = [session("Lanes", [game(undefined, [f1, f2])])];
    const stats = calculateStats(sessions);
    expect(stats.sparePct).toBe(100); // 1/1
  });

  it("real split exclusion does not affect strike% count", () => {
    // Frame 1: strike. Frame 2: real split [7,10] not converted.
    // strikeOpps = 2, strikes = 1 → 50%
    const f1 = frame(1, NONE);
    const f2 = frame(2, [7 as PinNumber, 10 as PinNumber], [7 as PinNumber, 10 as PinNumber]);
    const sessions: SessionSummary[] = [session("Lanes", [game(undefined, [f1, f2])])];
    const stats = calculateStats(sessions);
    expect(stats.strikePct).toBe(50);
    expect(stats.sparePct).toBeNull(); // no spare opps (only split left, excluded)
  });
});

describe("frame-level lane filtering", () => {
  // Cross-lane: frame 1 (lane 9, strike), frame 2 (lane 10, open).
  const crossLane: SessionSummary[] = [
    {
      session: { date: "2026-06-07", alley_name: "Cross" },
      games: [
        {
          id: 1,
          session_id: 1,
          game_number: 1,
          lanes: ["9", "10"],
          start_lane: "9",
          frames: [frame(1, NONE), frame(2, [10] as PinNumber[], [10] as PinNumber[])]
        }
      ]
    }
  ];

  it("strike% counts every frame when no lane filter", () => {
    expect(calculateStats(crossLane).strikePct).toBe(50); // 1 strike of 2 frames
  });

  it("strike% counts only frames on the selected lane", () => {
    expect(calculateStats(crossLane, ["9"]).strikePct).toBe(100); // odd frames
    expect(calculateStats(crossLane, ["10"]).strikePct).toBe(0); // even frames
  });

  it("common leaves respect the lane filter", () => {
    expect(calculateCommonLeaves(crossLane, ["9"])).toHaveLength(0);
    expect(calculateCommonLeaves(crossLane, ["10"]).length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Pocket and carry
// ---------------------------------------------------------------------------

/** A frame whose first ball leaves `leave`, with an explicit pocket verdict. */
function frameWithPocket(n: number, leave: PinNumber[], pocket?: boolean): Frame {
  const f = frame(n, leave, leave.length ? NONE : undefined);
  f.shots[0].pocket_hit = pocket;
  return f;
}

describe("pocket and carry", () => {
  it("infers the pocket from the leave when no verdict was recorded", () => {
    // 10-pin (pocket), 3-6-10 (not), strike (pocket, and a carry).
    const s = session("Jurong", [
      game(180, [frame(1, [10], NONE), frame(2, [3, 6, 10], [3, 6, 10]), frame(3, NONE)])
    ]);
    const stats = calculateStats([s]);
    expect(stats.pocketPct).toBe(67); // 2 of 3
    expect(stats.carryPct).toBe(50); // 1 strike from 2 pocket hits
  });

  it("lets a recorded verdict override the inference", () => {
    // A crossover strike the bowler flagged as not-pocket.
    const s = session("Jurong", [game(180, [frameWithPocket(1, NONE, false), frame(2, [10], NONE)])]);
    const stats = calculateStats([s]);
    expect(stats.pocketPct).toBe(50);
    expect(stats.carryPct).toBe(0); // the only strike was not a pocket hit
  });

  it("mirrors the inference for a left-hander", () => {
    // The 2 is a lefty pocket pin, so leaving it is never a lefty pocket hit.
    // For a right-hander the same leave is an ordinary light hit.
    const s = session("Jurong", [game(150, [frame(1, [2], NONE)])]);
    expect(calculateStats([s], undefined, "right").pocketPct).toBe(100);
    expect(calculateStats([s], undefined, "left").pocketPct).toBe(0);
  });

  it("counts only fresh-rack balls, including the 10th frame bonus balls", () => {
    // 10th: strike, strike, 3-pin left. Three fresh-rack balls, two strikes,
    // and the last one is not a pocket hit.
    const s = session("Jurong", [game(200, [frame(10, NONE, NONE, [3])])]);
    const stats = calculateStats([s]);
    expect(stats.strikePct).toBe(67);
    expect(stats.pocketPct).toBe(67);
    expect(stats.carryPct).toBe(100);
  });
});

describe("leaves in the 10th frame", () => {
  it("counts a leave made by a bonus ball at a full rack", () => {
    // Strike, strike, then a 9 count: three fresh-rack balls, and the last one
    // leaves the 10 pin. Reading shot 1 alone missed it entirely.
    const s = session("Jurong", [game(259, [frame(10, NONE, NONE, [10])])]);
    const leaves = calculateCommonLeaves([s]);
    expect(leaves.map((l) => [l.pins, l.attempts, l.conversions])).toEqual([[[10], 1, 0]]);
  });

  it("does not score the last ball's leave as a missed spare", () => {
    // Strike, strike, then a 9 count. No ball can follow it, so it is a leave
    // that happened with no spare chance: out of the rate, not a 0%.
    const s = session("Jurong", [game(259, [frame(10, NONE, NONE, [10])])]);
    const [ten] = calculateCommonLeaves([s]);
    expect(ten.attempts).toBe(1);
    expect(ten.chances).toBe(0);
    expect(ten.conversionPct).toBeNull();
  });

  it("keeps a frame still being bowled out of the rate", () => {
    // Ball 1 left the 10 pin and ball 2 has not been thrown yet.
    const s = session("Jurong", [game(undefined, [frame(3, [10 as PinNumber])])]);
    const [ten] = calculateCommonLeaves([s]);
    expect(ten.attempts).toBe(1);
    expect(ten.chances).toBe(0);
    expect(ten.conversionPct).toBeNull();
  });

  it("mixes chance and no-chance instances of the same leave", () => {
    // 10 pin left three times: made once, missed once, and once off the last
    // ball of the 10th. Rate reads 1 of 2, with the third counted as left.
    const s = session("Jurong", [
      game(160, [
        frame(1, [10 as PinNumber], NONE),
        frame(2, [10 as PinNumber], [10 as PinNumber]),
        frame(10, NONE, NONE, [10])
      ])
    ]);
    const [ten] = calculateCommonLeaves([s]);
    expect(ten.attempts).toBe(3);
    expect(ten.chances).toBe(2);
    expect(ten.conversions).toBe(1);
    expect(ten.conversionPct).toBe(50);
  });

  it("counts the ball-2 leave after a 10th-frame strike, and its conversion", () => {
    // Strike, then 9, then spare: the leave belongs to ball 2 and ball 3 made it.
    const s = session("Jurong", [game(200, [frame(10, NONE, [7], NONE)])]);
    const leaves = calculateCommonLeaves([s]);
    expect(leaves.map((l) => [l.pins, l.attempts, l.conversions])).toEqual([[[7], 1, 1]]);
  });

  it("still ignores a spare attempt, which is not thrown at a full rack", () => {
    // 8 then a spare: one leave, converted. The spare ball leaves nothing.
    const s = session("Jurong", [game(150, [frame(10, [2, 4], NONE, NONE)])]);
    const leaves = calculateCommonLeaves([s]);
    expect(leaves.map((l) => [l.pins, l.attempts, l.conversions])).toEqual([[[2, 4], 1, 1]]);
  });
});

describe("calculateSessionTrend", () => {
  const night = (
    date: string,
    games: Array<{ score?: number; lanes?: string[] }>
  ): SessionSummary => ({
    session: { id: 1, date, alley_name: "Jurong", description: "League night" },
    games: games.map((g, i) => ({
      id: i + 1,
      session_id: 1,
      game_number: i + 1,
      final_score: g.score,
      lanes: g.lanes,
      frames: []
    })) as SessionSummary["games"]
  });

  it("names the oil pattern a night was bowled on", () => {
    const bowled = night("2026-08-05", [{ score: 200 }]);
    bowled.session.oil_pattern = " 2019 PBA Bear 41 ";
    expect(calculateSessionTrend([bowled])[0].oilPattern).toBe("2019 PBA Bear 41");
    expect(calculateSessionTrend([night("2026-08-05", [{ score: 200 }])])[0].oilPattern).toBeUndefined();
  });

  it("averages a night's completed games, oldest night first", () => {
    const trend = calculateSessionTrend([
      night("2026-08-05", [{ score: 200 }, { score: 220 }]),
      night("2026-06-01", [{ score: 150 }])
    ]);
    expect(trend.map((p) => [p.date, p.average])).toEqual([
      ["2026-06-01", 150],
      ["2026-08-05", 210]
    ]);
  });

  it("leaves out a game that never touched a selected lane", () => {
    const trend = calculateSessionTrend(
      [night("2026-08-05", [{ score: 300, lanes: ["3", "4"] }, { score: 100, lanes: ["9", "10"] }])],
      ["3"]
    );
    expect(trend[0].scores).toEqual([300]);
    expect(trend[0].average).toBe(300);
  });

  it("drops a night whose games were all on other lanes", () => {
    const trend = calculateSessionTrend(
      [night("2026-08-05", [{ score: 200, lanes: ["5", "6"] }])],
      ["3"]
    );
    expect(trend).toEqual([]);
  });

  it("drops a night with nothing scored yet rather than plotting a zero", () => {
    expect(calculateSessionTrend([night("2026-08-05", [{}])])).toEqual([]);
  });
});

describe("calculateBallPerformance", () => {
  const balls: Ball[] = [
    { id: 1, name: "Phaze II", is_spare_ball: false },
    { id: 2, name: "Hy-Road", is_spare_ball: false }
  ];

  function ballFrame(n: number, ballId: number | undefined, leave: PinNumber[]): Frame {
    const f = frame(n, leave, leave.length ? NONE : undefined);
    f.shots[0].ball_id = ballId;
    return f;
  }

  it("splits rates by ball and by game number", () => {
    const g1: Game & { frames: Frame[] } = {
      id: 1,
      session_id: 1,
      game_number: 1,
      final_score: 200,
      frames: [ballFrame(1, 1, NONE), ballFrame(2, 1, [10])]
    };
    const g2: Game & { frames: Frame[] } = {
      id: 2,
      session_id: 1,
      game_number: 2,
      final_score: 150,
      frames: [ballFrame(1, 1, [3, 6, 10]), ballFrame(2, 2, NONE)]
    };
    const report = calculateBallPerformance(session("Jurong", [g1, g2]) && [session("Jurong", [g1, g2])], balls);

    const phaze = report.balls.find((b) => b.ballId === 1)!;
    expect(phaze.firstBalls).toBe(3);
    expect(phaze.strikePct).toBe(33);
    expect(phaze.pocketPct).toBe(67);
    expect(phaze.carryPct).toBe(50);
    expect(phaze.byGame.map((c) => [c.gameNumber, c.firstBalls, c.strikes])).toEqual([
      [1, 2, 1],
      [2, 1, 0]
    ]);
    // Equal attempts, so the tie-break decides: fewer pins first, the way the
    // leaves card orders them.
    expect(phaze.leaves.map((l) => l.pins)).toEqual([[10], [3, 6, 10]]);
  });

  it("names the games behind each per-game cell, newest session first", () => {
    const g1: Game & { frames: Frame[] } = {
      id: 11,
      session_id: 1,
      game_number: 1,
      final_score: 200,
      frames: [ballFrame(1, 1, NONE), ballFrame(2, 1, [10])]
    };
    const g2: Game & { frames: Frame[] } = {
      id: 22,
      session_id: 2,
      game_number: 1,
      final_score: 150,
      frames: [ballFrame(1, 1, NONE)]
    };
    const older: SessionSummary = {
      session: { id: 1, date: "2026-06-01", alley_name: "Jurong" },
      games: [g1]
    };
    const newer: SessionSummary = {
      session: { id: 2, date: "2026-08-19", alley_name: "Serangoon", oil_pattern: "Chromium" },
      games: [g2]
    };

    const cell = calculateBallPerformance([older, newer], balls).balls[0].byGame[0];
    expect(cell.firstBalls).toBe(3);
    expect(cell.sessions).toEqual([
      {
        sessionId: 2,
        gameId: 22,
        date: "2026-08-19",
        alley: "Serangoon",
        event: undefined,
        lanes: [],
        oilPattern: "Chromium",
        firstBalls: 1,
        pocket: 1,
        strikes: 1,
        pocketStrikes: 1
      },
      {
        sessionId: 1,
        gameId: 11,
        date: "2026-06-01",
        alley: "Jurong",
        event: undefined,
        lanes: [],
        oilPattern: undefined,
        firstBalls: 2,
        pocket: 2,
        strikes: 1,
        pocketStrikes: 1
      }
    ]);
  });

  it("leaves out games with no id, which there is nothing to navigate to", () => {
    const g: Game & { frames: Frame[] } = {
      session_id: 1,
      game_number: 1,
      final_score: 150,
      frames: [ballFrame(1, 1, NONE)]
    };
    const report = calculateBallPerformance([session("Jurong", [g])], balls);
    expect(report.balls[0].byGame[0].firstBalls).toBe(1);
    expect(report.balls[0].byGame[0].sessions).toEqual([]);
  });

  it("attributes a 10th-frame bonus-ball leave to the ball that threw it", () => {
    const tenth: Frame = {
      game_id: 1,
      frame_number: 10,
      shots: [
        { pins_standing: NONE, ball_id: 1 },
        { pins_standing: NONE, ball_id: 1 },
        { pins_standing: [10], ball_id: 2 }
      ],
      is_strike: true,
      is_spare: false
    };
    const g: Game & { frames: Frame[] } = {
      id: 1,
      session_id: 1,
      game_number: 1,
      final_score: 259,
      frames: [tenth]
    };
    const report = calculateBallPerformance([session("Jurong", [g])], balls);
    expect(report.balls.find((b) => b.ballId === 1)!.leaves).toEqual([]);
    expect(report.balls.find((b) => b.ballId === 2)!.leaves.map((l) => l.pins)).toEqual([[10]]);
  });

  it("reports fresh-rack balls with no ball recorded instead of dropping them", () => {
    const g: Game & { frames: Frame[] } = {
      id: 1,
      session_id: 1,
      game_number: 1,
      final_score: 150,
      frames: [ballFrame(1, undefined, NONE), ballFrame(2, 1, NONE)]
    };
    const report = calculateBallPerformance([session("Jurong", [g])], balls);
    expect(report.unattributed).toBe(1);
    expect(report.balls).toHaveLength(1);
  });

  it("reports each leave as a share of that ball's own fresh-rack balls", () => {
    // Four balls with ball 1, one of which left the 10 pin: 25%. Ball 2 threw
    // once and left it too, which is 100% of what it threw.
    const g: Game & { frames: Frame[] } = {
      id: 1,
      session_id: 1,
      game_number: 1,
      final_score: 150,
      frames: [
        ballFrame(1, 1, [10]),
        ballFrame(2, 1, NONE),
        ballFrame(3, 1, NONE),
        ballFrame(4, 1, NONE),
        ballFrame(5, 2, [10])
      ]
    };
    const report = calculateBallPerformance([session("Jurong", [g])], balls);
    expect(report.balls.find((b) => b.ballId === 1)!.leaves[0].sharePct).toBe(25);
    expect(report.balls.find((b) => b.ballId === 2)!.leaves[0].sharePct).toBe(100);
  });

  it("sorts by balls thrown, so one lucky strike cannot top the list", () => {
    const worked = Array.from({ length: 20 }, (_, i) => ballFrame((i % 9) + 1, 1, [3]));
    const lucky = [ballFrame(1, 2, NONE)];
    const g: Game & { frames: Frame[] } = {
      id: 1,
      session_id: 1,
      game_number: 1,
      final_score: 150,
      frames: [...worked, ...lucky]
    };
    const report = calculateBallPerformance([session("Jurong", [g])], balls);
    expect(report.balls[0].ballId).toBe(1); // 20 balls
    expect(report.balls[1].strikePct).toBe(100); // 1 ball, still shown raw
    expect(report.balls[1].firstBalls).toBe(1);
  });

  it("gives each ball its own first ball average, overall and by game", () => {
    // Ball 1: a strike (10) and a 9 (one pin left) in game 1, a 7 in game 2.
    const g1 = numberedGame(1, 150, [ballFrame(1, 1, NONE), ballFrame(2, 1, [10])]);
    const g2 = numberedGame(2, 150, [ballFrame(1, 1, [3, 6, 10]), ballFrame(2, 2, NONE)]);
    const phaze = calculateBallPerformance([session("Jurong", [g1, g2])], balls).balls.find(
      (b) => b.ballId === 1
    )!;
    expect(phaze.firstBallAverage).toBe(8.7);
    expect(phaze.byGame.map((c) => [c.gameNumber, c.firstBallPins, c.firstBalls])).toEqual([
      [1, 19, 2],
      [2, 7, 1]
    ]);
  });

  it("credits strike on strike to the ball that threw the follow-up (ADR-139)", () => {
    // Strike with 1, strike with 1, then 2 follows a strike and leaves the 10,
    // then 1 strikes and the game ends with nothing after it.
    const g = numberedGame(1, 200, [
      ballFrame(1, 1, NONE),
      ballFrame(2, 1, NONE),
      ballFrame(3, 2, [10]),
      ballFrame(4, 1, NONE)
    ]);
    const report = calculateBallPerformance([session("Jurong", [g])], balls);
    const phaze = report.balls.find((b) => b.ballId === 1)!;
    const hyRoad = report.balls.find((b) => b.ballId === 2)!;
    expect(phaze.strikeOnStrikePct).toBe(100);
    expect(phaze.byGame[0]).toMatchObject({ followUpOpps: 1, followUps: 1 });
    expect(hyRoad.strikeOnStrikePct).toBe(0);
    expect(hyRoad.byGame[0]).toMatchObject({ followUpOpps: 1, followUps: 0 });
  });

  it("has no strike on strike for a ball never thrown after a strike", () => {
    const g = numberedGame(1, 150, [ballFrame(1, 1, [10]), ballFrame(2, 1, NONE)]);
    const phaze = calculateBallPerformance([session("Jurong", [g])], balls).balls[0];
    expect(phaze.strikeOnStrikePct).toBeNull();
  });

  it("keeps the overall strike on strike equal to the sum of the balls when every ball is tagged", () => {
    const g = numberedGame(1, 200, [
      ballFrame(1, 1, NONE),
      ballFrame(2, 2, NONE),
      ballFrame(3, 1, NONE),
      ballFrame(4, 2, [10])
    ]);
    const report = calculateBallPerformance([session("Jurong", [g])], balls);
    const opps = report.balls.reduce((n, b) => n + b.byGame[0].followUpOpps, 0);
    const made = report.balls.reduce((n, b) => n + b.byGame[0].followUps, 0);
    expect(Math.round((made / opps) * 100)).toBe(
      calculateStats([session("Jurong", [g])]).strikeOnStrikePct
    );
  });
});

function numberedGame(
  gameNumber: number,
  finalScore: number | undefined,
  frames: Frame[]
): Game & { frames: Frame[] } {
  return { id: gameNumber, session_id: 1, game_number: gameNumber, final_score: finalScore, frames };
}

/** Nine strikes and a 10th that opens on the given leave, left standing. */
function gameOpeningOn(leave: PinNumber[], finalScore = 200): Game & { frames: Frame[] } {
  return game(finalScore, [
    ...Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)),
    frame(10, leave, leave)
  ]);
}

describe("filterSessionsBy game number", () => {
  const strikes = Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)).concat(
    frame(10, NONE, NONE, NONE)
  );

  const sessions: SessionSummary[] = [
    {
      session: { date: "2026-06-07", alley_name: "Sea Bowl" },
      games: [numberedGame(1, 200, strikes), numberedGame(2, 180, strikes)]
    },
    {
      session: { date: "2026-06-14", alley_name: "Sea Bowl" },
      games: [numberedGame(1, 210, strikes)]
    }
  ];

  it("keeps only that position in the night", () => {
    const filtered = filterSessionsBy(sessions, { gameNumber: 2 });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].games.map((g) => g.final_score)).toEqual([180]);
  });

  it("drops a session that never reached that game", () => {
    expect(filterSessionsBy(sessions, { gameNumber: 3 })).toEqual([]);
  });

  it("slices the whole stats block, not just the trend", () => {
    const stats = calculateStats(filterSessionsBy(sessions, { gameNumber: 1 }));
    expect(stats.completedGames).toBe(2);
    expect(stats.averageScore).toBe(205);
  });
});

describe("calculateOpenFrames", () => {
  it("reports nothing for no data", () => {
    const report = calculateOpenFrames([]);
    expect(report.games).toBe(0);
    expect(report.openFramesPerGame).toBeNull();
    expect(report.pinsLostPerGame).toBeNull();
    expect(report.leaves).toEqual([]);
    expect(report.trend).toEqual([]);
  });

  it("counts every open frame in the headline, splits included", () => {
    const sessions = [
      session("Sea Bowl", [
        gameOpeningOn([10]),
        gameOpeningOn([7, 10]),
        gameOpeningOn([1, 2, 10])
      ])
    ];
    const report = calculateOpenFrames(sessions);
    expect(report.openFrames).toBe(3);
    expect(report.openFramesPerGame).toBe(1);
  });

  it("breaks the same opens into makeable, washout and split", () => {
    const sessions = [
      session("Sea Bowl", [
        gameOpeningOn([10]),
        gameOpeningOn([7, 10]),
        gameOpeningOn([1, 2, 10])
      ])
    ];
    const report = calculateOpenFrames(sessions);
    expect(report.makeable.openFrames).toBe(1);
    expect(report.split.openFrames).toBe(1);
    expect(report.washout.openFrames).toBe(1);
    // The three account for every open, with nothing double counted.
    expect(report.makeable.openFrames + report.split.openFrames + report.washout.openFrames).toBe(
      report.openFrames
    );
  });

  it("prices an open frame at the rule of thumb", () => {
    const sessions = [session("Sea Bowl", [gameOpeningOn([10]), gameOpeningOn([10])])];
    const report = calculateOpenFrames(sessions);
    expect(report.openFramesPerGame).toBe(1);
    expect(report.pinsLostPerGame).toBe(11);
  });

  it("keeps splits and washouts off the leave list", () => {
    const sessions = [
      session("Sea Bowl", [gameOpeningOn([7, 10]), gameOpeningOn([1, 2, 10]), gameOpeningOn([10])])
    ];
    expect(calculateOpenFrames(sessions).leaves.map((l) => l.pins)).toEqual([[10]]);
  });

  it("reports a leave as opens a game, not as a raw count", () => {
    // Three 10 pins missed across four games.
    const sessions = [
      session("Sea Bowl", [
        gameOpeningOn([10]),
        gameOpeningOn([10]),
        gameOpeningOn([10]),
        gameOpeningOn([2, 4, 5])
      ])
    ];
    const tenPin = calculateOpenFrames(sessions).leaves[0];
    expect(tenPin).toMatchObject({ pins: [10], misses: 3 });
    expect(tenPin.perGame).toBe(0.8);
  });

  it("keeps a converted leave off the list but in its rate", () => {
    const g = game(190, [
      ...Array.from({ length: 8 }, (_, i) => frame(i + 1, NONE)),
      frame(9, [10], NONE),
      frame(10, [10], [10])
    ]);
    const report = calculateOpenFrames([session("Sea Bowl", [g])]);
    expect(report.openFrames).toBe(1);
    expect(report.leaves[0]).toMatchObject({
      pins: [10],
      chances: 2,
      conversions: 1,
      misses: 1,
      conversionPct: 50
    });
  });

  it("drops a leave that was never missed", () => {
    const g = game(190, [
      ...Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)),
      frame(10, [10], NONE, NONE)
    ]);
    expect(calculateOpenFrames([session("Sea Bowl", [g])]).leaves).toEqual([]);
  });

  it("ignores a game still being bowled", () => {
    const inProgress = game(undefined, [frame(1, [10], [10])]);
    const report = calculateOpenFrames([session("Sea Bowl", [inProgress])]);
    expect(report.games).toBe(0);
    expect(report.openFrames).toBe(0);
    expect(report.trend).toEqual([]);
  });

  it("plots every open per night, oldest first", () => {
    const clean = game(200, [
      ...Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)),
      frame(10, [10], NONE, NONE)
    ]);
    const sessions: SessionSummary[] = [
      {
        session: { id: 2, date: "2026-06-14", alley_name: "Sea Bowl" },
        games: [clean]
      },
      {
        session: { id: 1, date: "2026-06-07", alley_name: "Sea Bowl" },
        games: [gameOpeningOn([10]), gameOpeningOn([7, 10])]
      }
    ];
    const { trend } = calculateOpenFrames(sessions);
    expect(trend.map((t) => t.date)).toEqual(["2026-06-07", "2026-06-14"]);
    // The split counts on the line even though it is not on the leave list.
    expect(trend[0]).toMatchObject({ games: 2, openFrames: 2, perGame: 1 });
    expect(trend[1]).toMatchObject({ games: 1, openFrames: 0, perGame: 0 });
  });
});

describe("first ball average", () => {
  it("is null with nothing thrown", () => {
    expect(calculateStats([]).firstBallAverage).toBeNull();
  });

  it("is ten for a perfect game", () => {
    const frames = [
      ...Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)),
      frame(10, NONE, NONE, NONE)
    ];
    expect(calculateStats([session("Sea Bowl", [game(300, frames)])]).firstBallAverage).toBe(10);
  });

  it("averages the pins each fresh-rack ball knocked down", () => {
    // Nine first balls leaving one pin, and a 10th of 9 then a miss.
    const frames = [
      ...Array.from({ length: 9 }, (_, i) => frame(i + 1, [10], NONE)),
      frame(10, [10], [10])
    ];
    // Ten fresh-rack balls, every one of them a 9.
    expect(calculateStats([session("Sea Bowl", [game(150, frames)])]).firstBallAverage).toBe(9);
  });

  it("counts the 10th frame's bonus balls, like strike and pocket do", () => {
    const frames = [
      ...Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)),
      // Strike, strike, then a 4: three fresh-rack balls of 10, 10 and 4.
      frame(10, NONE, NONE, [1, 2, 3, 4, 5, 6])
    ];
    const stats = calculateStats([session("Sea Bowl", [game(280, frames)])]);
    // Eleven balls: nine tens, one ten, one four.
    expect(stats.firstBallAverage).toBe(9.5);
  });
});

describe("calculateGameNumberMetrics", () => {
  it("returns nothing for no data", () => {
    expect(calculateGameNumberMetrics([])).toEqual([]);
  });

  it("lists the nights behind each slot, newest first, with the whole night", () => {
    const night = (id: number, date: string, scores: Array<number | undefined>, lanes?: string[]): SessionSummary => ({
      session: { id, date, alley_name: "Sea Bowl", oil_pattern: "Bear" },
      games: scores.map((score, i) => ({
        id: id * 10 + i + 1,
        session_id: id,
        game_number: i + 1,
        final_score: score,
        lanes,
        frames: []
      })) as SessionSummary["games"]
    });
    const sessions = [
      night(1, "2026-06-07", [200, 180, 150], ["3", "4"]),
      night(2, "2026-06-14", [190, undefined]),
      night(3, "2026-06-21", [210, 170], ["9", "10"])
    ];

    const slot2 = calculateGameNumberMetrics(sessions).find((p) => p.gameNumber === 2)!;
    // Night 2's game 2 was never finished, so it is not one of the slot's games.
    expect(slot2.sessions.map((s) => [s.sessionId, s.gameId])).toEqual([[3, 32], [1, 12]]);
    expect(slot2.sessions[1]).toMatchObject({
      date: "2026-06-07",
      oilPattern: "Bear",
      lanes: ["3", "4"],
      scores: [200, 180, 150]
    });

    // The lane filter keeps the game that touched a selected lane.
    const onPair = calculateGameNumberMetrics(sessions, ["9"]).find((p) => p.gameNumber === 2)!;
    expect(onPair.sessions.map((s) => s.sessionId)).toEqual([3]);
  });

  it("groups by position in the night, oldest slot first", () => {
    const strikes = Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)).concat(
      frame(10, NONE, NONE, NONE)
    );
    const opens = Array.from({ length: 9 }, (_, i) => frame(i + 1, [10], [10])).concat(
      frame(10, [10], [10])
    );
    const sessions: SessionSummary[] = [
      {
        session: { date: "2026-06-07", alley_name: "Sea Bowl" },
        games: [numberedGame(1, 300, strikes), numberedGame(2, 120, opens)]
      },
      {
        session: { date: "2026-06-14", alley_name: "Sea Bowl" },
        games: [numberedGame(1, 200, strikes), numberedGame(2, 140, opens)]
      }
    ];

    const trend = calculateGameNumberMetrics(sessions);
    expect(trend.map((p) => p.gameNumber)).toEqual([1, 2]);
    expect(trend[0].games).toBe(2);
    expect(trend[0].stats).toMatchObject({ averageScore: 250, strikePct: 100 });
    expect(trend[1].games).toBe(2);
    expect(trend[1].stats).toMatchObject({ averageScore: 130, strikePct: 0 });
  });

  it("keeps a thin slot in the list, with its count", () => {
    const strikes = Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)).concat(
      frame(10, NONE, NONE, NONE)
    );
    const sessions: SessionSummary[] = [
      {
        session: { date: "2026-06-07", alley_name: "Sea Bowl" },
        games: [numberedGame(1, 200, strikes), numberedGame(2, 180, strikes), numberedGame(3, 150, strikes)]
      },
      {
        session: { date: "2026-06-14", alley_name: "Sea Bowl" },
        games: [numberedGame(1, 210, strikes), numberedGame(2, 190, strikes)]
      }
    ];

    const trend = calculateGameNumberMetrics(sessions);
    expect(trend).toHaveLength(3);
    expect(trend[2]).toMatchObject({ gameNumber: 3, games: 1 });
    expect(trend[2].stats.averageScore).toBe(150);
  });

  it("carries the same first-ball rates as the whole-history stats", () => {
    // Every first ball a pocket hit; nine of ten carry.
    const carried = Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)).concat(
      frame(10, [10], NONE, NONE)
    );
    const sessions: SessionSummary[] = [
      {
        session: { date: "2026-06-07", alley_name: "Sea Bowl" },
        games: [numberedGame(1, 240, carried)]
      }
    ];
    const trend = calculateGameNumberMetrics(sessions);
    const whole = calculateStats(sessions);
    // One slot, one session: the slice and the whole are the same call.
    expect(trend[0].stats).toEqual(whole);
  });

  it("counts an unscored game's frames but not its average", () => {
    const opens = Array.from({ length: 9 }, (_, i) => frame(i + 1, [10], [10])).concat(
      frame(10, [10], [10])
    );
    const sessions: SessionSummary[] = [
      {
        session: { date: "2026-06-07", alley_name: "Sea Bowl" },
        games: [numberedGame(1, undefined, opens)]
      }
    ];
    const trend = calculateGameNumberMetrics(sessions);
    expect(trend[0].games).toBe(0);
    expect(trend[0].stats).toMatchObject({ averageScore: null, strikePct: 0 });
  });
});

describe("findRateLeaders", () => {
  function ballPerf(
    ballId: number,
    firstBalls: number,
    pocketPct: number | null,
    carryPct: number | null,
    strikePct: number | null
  ) {
    return {
      ballId,
      name: `Ball ${ballId}`,
      imageThumb: null,
      brand: null,
      firstBalls,
      pocketPct,
      carryPct,
      strikePct,
      firstBallAverage: null,
      strikeOnStrikePct: null,
      byGame: [],
      leaves: []
    };
  }

  it("crowns nothing without two balls to compare", () => {
    expect(findRateLeaders([])).toEqual({ pocketPct: null, carryPct: null, strikePct: null });
    expect(findRateLeaders([ballPerf(1, 50, 60, 50, 30)])).toEqual({
      pocketPct: null,
      carryPct: null,
      strikePct: null
    });
  });

  it("takes the best in each column independently", () => {
    const leaders = findRateLeaders([
      ballPerf(1, 40, 70, 40, 28),
      ballPerf(2, 40, 55, 62, 34)
    ]);
    expect(leaders).toEqual({ pocketPct: 70, carryPct: 62, strikePct: 34 });
  });

  it("ignores a ball under the minimum, however good it looks", () => {
    const leaders = findRateLeaders([
      ballPerf(1, 40, 70, 40, 28),
      ballPerf(2, 40, 55, 62, 34),
      // Three balls thrown, all of them strikes. Not a leader.
      ballPerf(3, 3, 100, 100, 100)
    ]);
    expect(leaders).toEqual({ pocketPct: 70, carryPct: 62, strikePct: 34 });
  });

  it("needs two ELIGIBLE balls, not two balls", () => {
    const leaders = findRateLeaders([ballPerf(1, 40, 70, 40, 28), ballPerf(2, 4, 90, 90, 90)]);
    expect(leaders).toEqual({ pocketPct: null, carryPct: null, strikePct: null });
  });

  it("returns the value, so a tie can light both balls", () => {
    const leaders = findRateLeaders([
      ballPerf(1, 40, 64, 40, 28),
      ballPerf(2, 40, 64, 62, 34)
    ]);
    expect(leaders.pocketPct).toBe(64);
  });

  it("skips a null rate rather than treating it as zero", () => {
    const leaders = findRateLeaders([
      ballPerf(1, 40, 70, null, 28),
      ballPerf(2, 40, 55, null, 34)
    ]);
    expect(leaders.carryPct).toBeNull();
    expect(leaders.pocketPct).toBe(70);
  });
});

describe("calculateSessionMetrics", () => {
  const strikes = [
    ...Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)),
    frame(10, NONE, NONE, NONE)
  ];
  // Every fresh-rack ball leaves the 10 pin, the 10th frame's bonus ball
  // included, so this game has no strike in it anywhere.
  const nines = [
    ...Array.from({ length: 9 }, (_, i) => frame(i + 1, [10], NONE)),
    frame(10, [10], NONE, [10])
  ];

  it("returns nothing for no data", () => {
    expect(calculateSessionMetrics([])).toEqual([]);
  });

  it("gives one point per night, oldest first", () => {
    const sessions: SessionSummary[] = [
      {
        session: { id: 2, date: "2026-06-14", alley_name: "Sea Bowl" },
        games: [game(180, nines)]
      },
      {
        session: { id: 1, date: "2026-06-07", alley_name: "Sea Bowl" },
        games: [game(300, strikes)]
      }
    ];
    const points = calculateSessionMetrics(sessions);
    expect(points.map((p) => p.date)).toEqual(["2026-06-07", "2026-06-14"]);
    expect(points[0].stats.strikePct).toBe(100);
    expect(points[1].stats.strikePct).toBe(0);
  });

  it("agrees with the whole-history block when there is one night", () => {
    const sessions = [session("Sea Bowl", [game(300, strikes)])];
    const [point] = calculateSessionMetrics(sessions);
    const whole = calculateStats(sessions);
    // The graph and the tile above it are the same call, so they cannot drift.
    expect(point.stats).toEqual(whole);
  });

  it("drops a night with nothing scored yet", () => {
    const sessions = [
      {
        session: { id: 1, date: "2026-06-07", alley_name: "Sea Bowl" },
        games: [game(undefined, [frame(1, [10], [10])])]
      }
    ];
    expect(calculateSessionMetrics(sessions)).toEqual([]);
  });

  it("carries the games behind each point", () => {
    const sessions = [session("Sea Bowl", [game(300, strikes), game(180, nines)])];
    expect(calculateSessionMetrics(sessions)[0].games).toBe(2);
  });

  it("drops a night that never touched a selected lane", () => {
    const onEleven: Game & { frames: Frame[] } = {
      id: 1,
      session_id: 1,
      game_number: 1,
      lanes: ["11"],
      final_score: 300,
      frames: strikes
    };
    const sessions = [session("Sea Bowl", [onEleven])];
    expect(calculateSessionMetrics(sessions, ["12"])).toEqual([]);
    expect(calculateSessionMetrics(sessions, ["11"])).toHaveLength(1);
  });
});

describe("calculateGameMetrics", () => {
  const strikes = [
    ...Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)),
    frame(10, NONE, NONE, NONE)
  ];
  const nines = [
    ...Array.from({ length: 9 }, (_, i) => frame(i + 1, [10], NONE)),
    frame(10, [10], NONE, [10])
  ];

  it("returns nothing for a session with no frames", () => {
    expect(calculateGameMetrics(session("Sea Bowl", []))).toEqual([]);
  });

  it("gives one point per game, in game order", () => {
    const s: SessionSummary = {
      session: { id: 1, date: "2026-06-07", alley_name: "Sea Bowl" },
      games: [numberedGame(2, 150, nines), numberedGame(1, 300, strikes)]
    };
    const points = calculateGameMetrics(s);
    expect(points.map((p) => p.gameNumber)).toEqual([1, 2]);
    expect(points[0].stats.strikePct).toBe(100);
    expect(points[1].stats.strikePct).toBe(0);
  });

  it("keeps a game still being bowled, because that is the one you care about", () => {
    const halfDone = [
      ...Array.from({ length: 5 }, (_, i) => frame(i + 1, NONE)),
      frame(6, [10], [10])
    ];
    const s: SessionSummary = {
      session: { id: 1, date: "2026-06-07", alley_name: "Sea Bowl" },
      games: [numberedGame(1, undefined, halfDone)]
    };
    const [point] = calculateGameMetrics(s);
    // Five strikes off six fresh-rack balls, with no score yet.
    expect(point.stats.strikePct).toBe(83);
    expect(point.stats.averageScore).toBeNull();
  });

  it("agrees with the block for that game on its own", () => {
    const s: SessionSummary = {
      session: { id: 1, date: "2026-06-07", alley_name: "Sea Bowl" },
      games: [numberedGame(1, 300, strikes)]
    };
    const [point] = calculateGameMetrics(s);
    expect(point.stats).toEqual(calculateStats([s]));
  });

  it("carries the lanes the game was bowled on", () => {
    const onPair: Game & { frames: Frame[] } = {
      id: 7,
      session_id: 1,
      game_number: 1,
      lanes: ["11", "12"],
      final_score: 300,
      frames: strikes
    };
    const s: SessionSummary = {
      session: { id: 1, date: "2026-06-07", alley_name: "Sea Bowl" },
      games: [onPair]
    };
    expect(calculateGameMetrics(s)[0]).toMatchObject({ gameId: 7, lanes: ["11", "12"] });
  });
});

describe("filterSessionsBy event", () => {
  const strikes = Array.from({ length: 9 }, (_, i) => frame(i + 1, NONE)).concat(
    frame(10, NONE, NONE, NONE)
  );
  const night = (event: string | undefined, date: string): SessionSummary => ({
    session: { id: Number(date.replace(/-/g, "")), date, alley_name: "Sea Bowl", description: event },
    games: [numberedGame(1, 200, strikes)]
  });

  const sessions = [night("League", "2026-06-07"), night("Practice", "2026-06-14"), night(undefined, "2026-06-21")];

  it("keeps only the nights with that description", () => {
    const filtered = filterSessionsBy(sessions, { event: "League" });
    expect(filtered.map((s) => s.session.date)).toEqual(["2026-06-07"]);
  });

  it("ignores case, since the picker offers what was already typed", () => {
    expect(filterSessionsBy(sessions, { event: "league" })).toHaveLength(1);
  });

  it("drops a night with no description rather than matching it to everything", () => {
    expect(filterSessionsBy(sessions, { event: "League" }).map((s) => s.session.description)).toEqual([
      "League"
    ]);
  });

  it("combines with the other filters", () => {
    const mixed = [...sessions, {
      session: { id: 99, date: "2026-06-28", alley_name: "Palace", description: "League" },
      games: [numberedGame(1, 180, strikes)]
    }];
    const filtered = filterSessionsBy(mixed, { event: "League", alleyName: "Sea Bowl" });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].session.alley_name).toBe("Sea Bowl");
  });
});

describe("spare rate across the 10th frame's bonus balls (ADR-092)", () => {
  const only = (frames: Frame[]) => calculateStats([session("Tenth Lanes", [game(0, frames)])]);

  it("counts a spare shot with the 12th ball", () => {
    // Strike, then 9 leaving the 10-pin, then the ball that made it.
    const stats = only([frame(10, NONE, [10], NONE)]);
    expect(stats.sparePct).toBe(100);
  });

  it("counts the miss too", () => {
    const stats = only([frame(10, NONE, [10], [10])]);
    expect(stats.sparePct).toBe(0);
  });

  it("leaves the last ball's own leave out, since no ball can follow it", () => {
    const stats = only([frame(10, NONE, NONE, [10])]);
    expect(stats.sparePct).toBeNull();
  });

  it("still reads frames 1 to 9 off ball one", () => {
    const stats = only([frame(3, [10], NONE), frame(4, [7], [7])]);
    expect(stats.sparePct).toBe(50);
  });
});

describe("filterSessionsBy oil pattern, lane by lane (ADR-278)", () => {
  const ten = (n: number) =>
    Array.from({ length: n }, (_, i) => frame(i + 1, NONE));
  // Lanes 1 and 2, frame 1 on 1: lane 2 on Badger, so the even frames are.
  const split = {
    id: 1,
    session_id: 1,
    game_number: 1,
    lanes: ["1", "2"],
    start_lane: "1",
    lane_pattern_ids: [null, 5],
    final_score: 200,
    frames: ten(9)
  };
  const whole = { id: 2, session_id: 1, game_number: 2, lanes: ["1", "2"], start_lane: "2", final_score: 180, frames: ten(9) };
  const sessions: SessionSummary[] = [
    {
      session: {
        id: 1,
        date: "2026-06-07",
        alley_name: "Sea Bowl",
        oil_pattern_id: 4,
        oil_pattern: "Chromium",
        lane_pattern_names: { 5: "Badger" }
      },
      games: [split, whole]
    }
  ];

  it("keeps a game wholly on the pattern, and only a split game's frames on it", () => {
    const [chromium] = filterSessionsBy(sessions, { oilPattern: "chromium" });
    expect(chromium.games.map((g) => g.final_score)).toEqual([undefined, 180]);
    expect(chromium.games[0].frames.map((f) => f.frame_number)).toEqual([1, 3, 5, 7, 9]);
    expect(chromium.games[0].frames_on_pattern).toBe(true);
    expect(chromium.games[1].frames).toHaveLength(9);
  });

  it("finds a night by a pattern only one lane was on", () => {
    const [badger] = filterSessionsBy(sessions, { oilPattern: "badger" });
    expect(badger.games).toHaveLength(1);
    expect(badger.games[0].frames.map((f) => f.frame_number)).toEqual([2, 4, 6, 8]);
    expect(filterSessionsBy(sessions, { oilPattern: "shark" })).toEqual([]);
  });

  it("keeps a split game whole for a list of nights", () => {
    const [badger] = filterSessionsBy(sessions, { oilPattern: "badger", wholeGames: true });
    expect(badger.games).toEqual([split]);
  });

  it("counts a split game's balls in the rates and not its score in the average", () => {
    const finished = finishedGamesOnly(filterSessionsBy(sessions, { oilPattern: "chromium" }));
    const stats = calculateStats(finished);
    expect(stats.completedGames).toBe(1);
    expect(stats.averageScore).toBe(180);
    expect(stats.totalGames).toBe(2);
  });
});

