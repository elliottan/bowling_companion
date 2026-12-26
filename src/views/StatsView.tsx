import { t } from "@lingui/core/macro";
import { TAB_TITLE, TAB_TITLE_ROW } from "../components/ui/typography";
import { useEffect, useMemo, useRef, useState } from "react";
import { ShareIosIcon } from "../components/icons";
import { Stats } from "../components/Stats";
import {
  SessionFilterButton,
  SessionFilterChips,
  SessionFilterSheet
} from "../components/SessionFilterBar";
import { FloatingHeader } from "../components/FloatingHeader";
import { IconButton } from "../components/ui/IconButton";
import { ShareCardDialog } from "../components/ShareCardDialog";
import {
  calculateBallPerformance,
  calculateCommonLeaves,
  calculateGameNumberMetrics,
  calculateSessionMetrics,
  calculateSessionTrend,
  calculateStats,
  finishedGamesOnly,
  type BowlingStats
} from "../lib/stats";
import { buildStatsCard, describeFilter } from "../lib/shareCard";
import { getBalls } from "../services/ballRepository";
import { useLiveQuery } from "dexie-react-hooks";
import { useHandedness } from "../lib/handednessContext";
import { useCopyDetails } from "../components/useCopyDetails";
import { useSessionFilters } from "./useSessionFilters";
import type { Ball } from "../types/bowling";
import { ErrorBanner } from "../components/ErrorBanner";
import { PushScreen } from "../components/PushScreen";
import { SegmentedControl } from "../components/ui/SegmentedControl";
import { rememberScroll, restoreScroll, useRememberedState } from "../lib/viewMemory";
import { localDateKey } from "../lib/dates";
import {
  calculateRecentForm,
  LAST_SESSIONS,
  sessionsInRange,
  STATS_RANGES,
  type StatsRange
} from "../lib/statsRange";

interface StatsViewProps {
  onOpenSession: (sessionId: number) => void;
  /** Open one game of a session directly, from a stats drill-down, carrying
   *  the ball it was about. */
  onOpenSessionGame?: (sessionId: number, gameId: number, ballId?: number) => void;
  /**
   * `tab` (default) is the Stats tab: its own screen, titled by its heading.
   * `push` is the same screen pushed over whatever opened it, which the game
   * plan does so that back returns to the callout that sent you here rather
   * than dropping you on a tab you never chose (ADR-083).
   */
  mode?: "tab" | "push";
  /** Required in `push` mode, ignored in `tab` mode. */
  onBack?: () => void;
}

const NO_BALLS: Ball[] = [];

/** The window, as the share card names it. "Last 10" alone is a count of
 *  nothing on a card seen out of context. */
function rangeOnCard(range: StatsRange): string | undefined {
  if (range === "last10") return t`Last 10 sessions`;
  if (range === "months3") return t`Last 3 months`;
  return undefined;
}

/** The range control's segments, short enough to share the header row with the
 *  title and both actions on a phone. The short label still says the whole
 *  name to a screen reader. */
function rangeOptionsList() {
  return STATS_RANGES.map((r) => {
    if (r.value === "last10") return { ...r, label: t`Last 10` };
    if (r.value === "months3") return { ...r, label: t({ message: "3 mo", comment: "Short for 3 months: a segment of a control, so it must stay very short" }), srLabel: t`3 months` };
    return { ...r, label: t`All` };
  });
}

const EMPTY: BowlingStats = {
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
};

export function StatsView({
  onOpenSession,
  onOpenSessionGame,
  mode = "tab",
  onBack
}: StatsViewProps) {
  const filters = useSessionFilters();
  const { activeLanes, isLoading } = filters;
  // Stats reads finished games only (ADR-216); History still lists them all.
  const finished = useMemo(() => finishedGamesOnly(filters.filtered), [filters.filtered]);
  const anyFinished = useMemo(() => finishedGamesOnly(filters.history).length > 0, [filters.history]);
  // How far back to read, on top of the shared filters. Stats only: History
  // is a list in date order and has no use for a window (ADR-126).
  const [rangePick, setRange] = useRememberedState<StatsRange>("stats:range", "all");
  // "Last 10" is offered only once there are ten sessions to read (ADR-208):
  // with fewer it reads exactly what All does, and a share card would call a
  // handful of nights "Last 10 sessions". A choice remembered from a time with
  // more, or under a broader filter, reads as All until there are ten again.
  const lastTenOpen = finished.length >= LAST_SESSIONS;
  const range: StatsRange = rangePick === "last10" && !lastTenOpen ? "all" : rangePick;
  const allRangeOptions = rangeOptionsList();
  const rangeOptions = lastTenOpen ? allRangeOptions : allRangeOptions.filter((o) => o.value !== "last10");
  const filtered = useMemo(
    () => sessionsInRange(finished, range, localDateKey(), activeLanes),
    [finished, range, activeLanes]
  );
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  // Anchored to the control that opened it, so it needs that control's box.

  const liveBalls = useLiveQuery(() => getBalls());
  const balls = liveBalls ?? NO_BALLS;
  const handedness = useHandedness();

  const stats = useMemo(
    () => calculateStats(filtered, activeLanes, handedness),
    [filtered, activeLanes, handedness]
  );
  const leaves = useMemo(
    () => calculateCommonLeaves(filtered, activeLanes),
    [filtered, activeLanes]
  );
  const sessionTrend = useMemo(
    () => calculateSessionTrend(filtered, activeLanes),
    [filtered, activeLanes]
  );
  const sessionMetrics = useMemo(
    () => calculateSessionMetrics(filtered, activeLanes, handedness),
    [filtered, activeLanes, handedness]
  );
  const gameNumberMetrics = useMemo(
    () => calculateGameNumberMetrics(filtered, activeLanes, handedness),
    [filtered, activeLanes, handedness]
  );
  const form = useMemo(
    () => calculateRecentForm(filtered, stats.averageScore, activeLanes, handedness),
    [filtered, stats.averageScore, activeLanes, handedness]
  );
  const ballDetails = useCopyDetails(balls);
  const ballPerformance = useMemo(
    () => calculateBallPerformance(filtered, balls, activeLanes, handedness),
    [filtered, balls, activeLanes, handedness]
  );

  // The share card describes the filtered set, not the whole history: the
  // numbers on screen are the filtered ones, and a picture that silently
  // widened its scope would be a lie.
  // The scope in words, for the share card and for the sheets the Stats cards
  // open, so a list read on its own still says which sessions it counts.
  const scopeLabel = useMemo(
    () =>
      describeFilter({
        alley: filters.alley,
        pattern: filters.pattern,
        event: filters.event,
        gameNumber: filters.gameNumber,
        lanes: activeLanes,
        range: rangeOnCard(range)
      }),
    [filters.alley, filters.pattern, filters.event, filters.gameNumber, activeLanes, range]
  );
  const shareCard = useMemo(() => buildStatsCard(stats, scopeLabel), [stats, scopeLabel]);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = scrollerRef.current;
    return el ? restoreScroll(el, "stats:scroll") : undefined;
  }, []);

  // Pushed, the nav bar already carries the title, so a second "Stats" under
  // it would name the screen twice. The two controls stay where they are: they
  // belong to the filter chips they sit above, and only one of them could have
  // moved into the nav bar's single trailing slot anyway.
  const body = (
    <section className="mx-auto flex h-full w-full max-w-3xl flex-col px-3 pt-3 sm:px-6 sm:pt-5">
      <FloatingHeader
        scrollerRef={scrollerRef}
        header={
          <>
            {/* One row: the title leading, and everything that acts on the
                numbers as one cluster at the trailing edge, the range then the
                two round actions, so the filter lands where History's does. The actions sat between the title and the range,
                each pushed by its own auto margin, and read as stranded in the
                middle of the row. */}
            <div className={`${TAB_TITLE_ROW} mb-3 flex-wrap gap-2`}>
              {mode === "tab" && <h1 className={TAB_TITLE}>{t`Stats`}</h1>}
              <div className="ml-auto flex shrink-0 items-center gap-2">
                {/* Hidden until there is something to narrow: on a device with
                    no games the empty state is the whole screen. */}
                {finished.length > 0 && (
                  <div className="min-w-44">
                    <SegmentedControl
                      label={t`Sessions counted`}
                      options={rangeOptions}
                      value={range}
                      onChange={setRange}
                      size="bar"
                    />
                  </div>
                )}
                <div className="flex shrink-0 items-center gap-1">
                  {/* Neither action has anything to act on before the first
                      finished game: there is nothing to filter, and the share
                      would be a card of zeros. */}
                  {anyFinished && (
                    <SessionFilterButton filters={filters} onOpen={() => setFiltersOpen(true)} />
                  )}
                  {/* The drill-downs are rows under the tiles (ADR-063b), so the
                      header keeps its one action besides the filter: the share. */}
                  {filtered.length > 0 && (
                    <IconButton label={t`Share these stats`} variant="round" onClick={() => setShareOpen(true)}>
                      <ShareIosIcon size={20} aria-hidden="true" />
                    </IconButton>
                  )}
                </div>
              </div>
            </div>

            <SessionFilterChips filters={filters} />
          </>
        }
        onScroll={(e) => rememberScroll("stats:scroll", e.currentTarget.scrollTop)}
      >
        <div className="px-3 pb-5 sm:px-6 sm:pb-8">
          {filters.error && (
            <ErrorBanner className="mb-3">
              {t`Your sessions could not be read. Reload the app, then try again.`}
            </ErrorBanner>
          )}
          <Stats
            stats={isLoading ? EMPTY : stats}
            isLoading={isLoading}
            leaves={leaves}
            ballPerformance={ballPerformance}
            ballDetails={ballDetails}
            sessionTrend={sessionTrend}
            sessionMetrics={sessionMetrics}
            gameNumberMetrics={gameNumberMetrics}
            onOpenGameNumber={filters.setGameNumber}
            memoryKey="history"
            form={form}
            scopeLabel={scopeLabel}
            empty={
              range === "months3" && finished.length > 0
                ? {
                    title: t`Nothing in the last 3 months`,
                    description: t`Your earlier games are under All.`
                  }
                : undefined
            }
            // "Game by game" and "Open frames" sat here too. Both are hidden
            // until they are worth opening: their screens and routes still
            // exist (`game-trend`, `open-frames`), only the rows are gone.
            // The Alley report moved to Home's Tools, next to the other
            // places you read, rather than sitting in the middle of Stats.
            onOpenSession={onOpenSession}
            onOpenGame={onOpenSessionGame}
          />
        </div>
      </FloatingHeader>
      {filtersOpen && (
        <SessionFilterSheet filters={filters} onClose={() => setFiltersOpen(false)} />
      )}

      <ShareCardDialog open={shareOpen} card={shareCard} onClose={() => setShareOpen(false)} />
    </section>
  );

  if (mode === "tab") return body;
  return (
    <PushScreen history="route" title={t`Stats`} onBack={onBack ?? (() => {})} active={!filtersOpen && !shareOpen}>
      {body}
    </PushScreen>
  );
}
