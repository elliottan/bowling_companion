// History with some weeks behind it, for every piece of creative that shows
// the bowler's past nights: the feature reel and the App Store screenshots.
//
// The saved bowler (SHOTS_STATE, from npm run shots) bowled five nights in one
// sitting, one game most nights; a league bowler's list reads as weeks apart,
// three or four games a night, each on a pattern. Game 1 of each night stays as
// bowled; the games after it are written straight to the database from these
// cards.
// About a 185 bowler: four or five strikes a game, a missed spare or two,
// and a last night whose game 3 fell apart (the transition short opens on it).
const MORE_GAMES = [
  ["X X 9/ 81 X 9/ 8/ X 9/ 9/8", "8/ X X 9- 9/ X 7/ 9/ X 81"],
  ["X 9/ X X 8/ 9- X 9/ 8/ 9/X", "9/ 81 X X 7/ 9/ X 9/ 8/ X9/", "8/ X 9/ X 9- X X 9/ 81 9/8"],
  ["9/ X 8/ X X 9- 9/ X 8/ 9/X", "X X 8/ 9/ 7- X 9/ X 9/ 81"],
  ["7/ X X 81 9/ X 9/ 8/ X 9/9", "X 9/ 9/ X 8- X 9/ X 7/ X81", "8/ X 9/ X 81 X X 9/ 7/ 9/X"],
  ["X 9/ 81 X X 8/ 9/ X 9/ X81", "9- 8/ 72 X 9- 8/ X 9/ X 9-"]
];
const NIGHTS = [
  { date: "2026-09-16", lanes: ["3", "4"], pattern: /PBA Bear/ },
  { date: "2026-09-23", lanes: ["15", "16"], pattern: /PBA Chameleon/ },
  { date: "2026-09-30", lanes: ["23", "24"], pattern: /Mercury/ },
  { date: "2026-10-07", lanes: ["7", "8"], pattern: /PBA Cheetah/ },
  { date: "2026-10-14", lanes: ["11", "12"], pattern: /PBA Shark/ }
];

/** Writes the history into the app's database. `target` is the app's page or
 *  frame; reload it afterwards, so every screen reads the new rows. */
export async function seedHistory(target) {
  await target.evaluate(
    async ({ more, nights }) => {
      const { db } = await import("/src/db/bowlingDb.ts");
      const { calculateGameScore, isStrike } = await import("/src/lib/scoring.ts");
      const { syncPatternCatalog } = await import("/src/services/patternCatalog.ts");
      await syncPatternCatalog().catch(() => {});
      const patterns = await db.oil_patterns.toArray();
      // The leave a first ball of a count leaves, by whether the spare was
      // made, in turn: single pins mostly made, the 10 and the 7 the ones that
      // get away, and splits rarely made, as a league bowler's sheet reads.
      const LEAVES = {
        made: {
          9: [[10], [7], [6], [2], [10], [4], [3], [5], [10], [6], [8], [9], [7], [3], [2]],
          8: [[6, 10], [2, 8], [3, 10], [3, 6], [4, 7], [3, 10], [2, 4]],
          7: [[3, 6, 10], [2, 4, 7], [6, 9, 10], [1, 2, 4]]
        },
        missed: {
          9: [[10], [7], [10], [4], [6], [10], [2], [7], [9]],
          8: [[3, 10], [7, 10], [6, 10], [2, 8], [4, 7], [3, 6], [2, 10]],
          7: [[4, 7, 10], [2, 4, 10]],
          6: [[4, 6, 7, 10]]
        }
      };
      const turn = {};
      const leaveOf = (n, made) => {
        const list = LEAVES[made ? "made" : "missed"][n] ?? LEAVES.missed[n];
        if (!list) return ALL.slice(0, 10 - n);
        const key = `${made}${n}`;
        turn[key] = (turn[key] ?? -1) + 1;
        return list[turn[key] % list.length];
      };
      const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const shotsOf = (token, ballId) => {
        const shots = [];
        let standing = ALL;
        for (const [j, ch] of [...token].entries()) {
          if (ch === "X" || ch === "/") standing = [];
          else if (ch !== "-") {
            const n = Number(ch);
            // A fill ball's count has no spare to shoot, so it leaves a pin
            // the sheet won't miss rather than spend one of the turns.
            if (standing.length === 10) standing = j === token.length - 1 && j > 0 ? ALL.filter((p) => ![1, 2, 3].includes(p)).reverse().slice(0, 10 - n) : leaveOf(n, token[j + 1] === "/");
            else standing = standing.slice(0, standing.length - n);
          }
          shots.push({ pins_standing: [...standing].sort((a, b) => a - b), ball_id: ballId });
          if (standing.length === 0) standing = ALL;
        }
        return shots;
      };
      const sessions = (await db.sessions.toArray()).sort((a, b) => a.id - b.id);
      for (const [i, s] of sessions.entries()) {
        const night = nights[i];
        if (!night) break;
        const games = (await db.games.where("session_id").equals(s.id).toArray()).sort((a, b) => a.game_number - b.game_number);
        const firstFrames = await db.frames.where("game_id").equals(games[0].id).toArray();
        const ballId = firstFrames[0]?.shots[0]?.ball_id;
        // Game 1 stays as bowled, scores and all, but its leaves come from
        // the same turns, so the sheet's leaves read as one bowler's.
        for (const fr of firstFrames) {
          const [a, b] = fr.shots;
          if (!a || a.pins_standing.length === 0 || a.pins_standing.length > 4 || !b) continue;
          const n = 10 - a.pins_standing.length;
          const made = b.pins_standing.length === 0;
          const leave = leaveOf(n, made);
          const left = made ? [] : leave.slice(0, Math.max(1, b.pins_standing.length));
          await db.frames.update(fr.id, { shots: [{ ...a, pins_standing: leave }, { ...b, pins_standing: left }, ...fr.shots.slice(2)] });
        }
        for (const g of games.slice(1)) {
          await db.frames.where("game_id").equals(g.id).delete();
          await db.games.delete(g.id);
        }
        for (const [k, card] of more[i].entries()) {
          const gameId = await db.games.add({ session_id: s.id, game_number: k + 2, lanes: night.lanes, start_lane: night.lanes[0] });
          const frames = card.split(" ").map((token, f) => {
            const shots = shotsOf(token, ballId);
            const fr = { game_id: gameId, frame_number: f + 1, shots };
            return { ...fr, is_strike: isStrike(fr), is_spare: !isStrike(fr) && shots.length > 1 && shots[1].pins_standing.length === 0 };
          });
          await db.frames.bulkAdd(frames);
          await db.games.update(gameId, { final_score: calculateGameScore(frames).total });
        }
        await db.games.update(games[0].id, { lanes: night.lanes, start_lane: night.lanes[0] });
        const pattern = patterns.find((p) => new RegExp(night.pattern).test(p.name));
        const date = s.date.length > 10 ? night.date + s.date.slice(10) : night.date;
        await db.sessions.update(s.id, { date, oil_pattern_id: pattern?.id });
      }
    },
    { more: MORE_GAMES, nights: NIGHTS.map((n) => ({ ...n, pattern: n.pattern.source })) }
  );
}
