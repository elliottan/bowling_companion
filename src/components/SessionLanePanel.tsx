import { t } from "@lingui/core/macro";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { formatNumber } from "../lib/format";
import { freshRackShotIndices, laneForFrame } from "../lib/lanes";
import { knockedDownCount } from "../lib/pins";
import { calculateGameScore } from "../lib/scoring";
import {
  calculateBallPerformance,
  calculateCommonLeaves,
  calculateGameMetrics,
  calculateStats
} from "../lib/stats";
import { useHandedness } from "../lib/handednessContext";
import { useCopyDetails } from "./useCopyDetails";
import { useOverlay } from "../lib/useOverlay";
import { useSheetDismiss } from "../lib/useSheetDismiss";
import { getBalls } from "../services/ballRepository";
import type { Ball, Frame, LineSpec, SessionSummary, Shot } from "../types/bowling";
import type { Manufacturer } from "../types/catalog";
import { CatalogBallImage } from "./CatalogBallImage";
import { LaneNotesTab } from "./LaneNotesTab";
import { MiniPins } from "./MiniPins";
import { Stats } from "./Stats";
import { SegmentedControl } from "./ui/SegmentedControl";

import type { PanelSelection, SessionPanelTab } from "../lib/sessionPanel";

export type { PanelSelection, SessionPanelTab };

interface SessionLanePanelProps {
  summary: SessionSummary;
  currentGameId?: number;
  /** Viewport px the panel's top edge sits at: just under the screen's game
   *  chips, so the session header and the chips stay in view above it. */
  top?: number;
  /** The tab on screen. The screen owns it, because its header picks one: the
   *  identity block the sheet, the series total the stats. Omitted, the panel
   *  keeps its own, starting on `defaultTab`. */
  tab?: SessionPanelTab;
  onTabChange?: (tab: SessionPanelTab) => void;
  defaultTab?: SessionPanelTab;
  /** The game chosen with the screen's chips (see `tapGameChip`). Omitted,
   *  the panel keeps its own. */
  selection?: PanelSelection;
  onSelectionChange?: (selection: PanelSelection) => void;
  /** Land on the sheet with the shots thrown with this ball lit up, the way a
   *  ball-performance drill-down arrives. */
  highlightBallId?: number;
  /** Tap a frame in the sheet to jump to it in score entry. */
  onSelectFrame?: (gameId: number, frameNumber: number, shotIndex: number) => void;
  onClose: () => void;
  /** False while a dialog the screen opened (the share, the session editor)
   *  is up over the panel, so Escape and the focus trap are that dialog's. */
  active?: boolean;
  /** The screen under the panel is leaving: slide down with it, and take no
   *  taps. The panel stays mounted until the screen unmounts it, so its back
   *  entry goes with the screen's in one step (useHistoryRoute's goBack). */
  leaving?: boolean;
}

function formatLine(line?: LineSpec): string | null {
  if (!line) return null;
  const parts = [line.stance, line.target, line.breakpoint].map((n) => (n != null ? String(n) : "·"));
  return parts.join("/");
}

/**
 * Bottom-sheet "cheat sheet" with three tabs: the session sheet
 * (every first-ball shot, current game first), per-session stats, and lane
 * notes for this alley.
 *
 * It rises only as far as the screen's game chips, not to the top. The header
 * above them (the alley, the date, the series) is the same session the panel
 * is about, so it stays on screen rather than being drawn a second time inside
 * the panel, and the chips above are the panel's chips. That is also why it
 * carries no close: the drag, Escape and the screen's own controls are the
 * way out, and the panel no longer fills the screen.
 */
export function SessionLanePanel({
  summary,
  currentGameId,
  top = 0,
  tab: tabProp,
  onTabChange,
  defaultTab = "sheet",
  selection: selectionProp,
  onSelectionChange,
  highlightBallId,
  onSelectFrame,
  onClose,
  active = true,
  leaving = false
}: SessionLanePanelProps) {
  const [ownTab, setOwnTab] = useState<SessionPanelTab>(defaultTab);
  const tab = tabProp ?? ownTab;
  const setTab = (next: SessionPanelTab) => {
    setOwnTab(next);
    onTabChange?.(next);
  };
  // One game, chosen once, read by both tabs: the stats scope to it and the
  // sheet scrolls to it, so a game picked on either tab is still the game when
  // the other one is reached. The token re-fires the scroll on a re-tap.
  //
  // Nothing chosen is the whole series, which is what the stats show and what
  // the chips look like on the sheet: only the stats mark a selection, because
  // only there does it change what is on screen. Scrolling is a place, not a
  // state, so the sheet leaves its chips plain.
  const [ownSelection, setOwnSelection] = useState<PanelSelection>({ gameId: undefined, token: 0 });
  const selection = selectionProp ?? ownSelection;
  // With nothing chosen the sheet still opens on the game being scored.
  const focusGameId = selection.gameId ?? currentGameId;
  // Which shots are lit on the sheet: a History drill-down names a game and a
  // ball on the way in, and a ball's column here names one later. The token
  // restarts the flash when the same ball is asked for twice.
  const [highlight, setHighlight] = useState<{
    gameId?: number;
    ballId?: number;
    token: number;
  }>({ gameId: currentGameId, ballId: highlightBallId, token: 0 });

  const chooseGame = (gameId: number | undefined) => {
    const next = { gameId, token: selection.token + 1 };
    setOwnSelection(next);
    onSelectionChange?.(next);
  };

  /** Show a game on the sheet: switch tab, scroll to it, light the ball's shots. */
  const goToGame = (gameId: number, ballId?: number) => {
    setTab("sheet");
    chooseGame(gameId);
    setHighlight((prev) => ({ gameId, ballId, token: prev.token + 1 }));
  };

  // The app's one sheet motion: slide up on mount, drag down to dismiss, slide
  // back down on close. `dragHandlers` go on the drag pill AND the tab row, and
  // the hook skips a press that landed on a button so the tabs still work.
  const { dismiss, rootStyle, panelStyle, exiting, dragHandlers, bodyDragRef } = useSheetDismiss(onClose);

  // The panes scroll only while the panel is at rest. iOS Safari hands every
  // scrolling box to a native scroll view of its own, and those do not follow
  // an animated transform on an ancestor: while the panel slid up, its frames
  // and charts were drawn at their resting place over the scorer, with no
  // panel behind them, no handle and no Sheet/Stats/Lanes bar, and the real
  // panel appeared only when the slide ended. A box that cannot scroll is
  // painted with its panel, so the panel moves as one piece.
  const [settled, setSettled] = useState(
    () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
  );
  useEffect(() => {
    // animationend is the signal; this is the net under it, should the event
    // never come (an interrupted animation, a backgrounded tab).
    const timer = window.setTimeout(() => setSettled(true), 400);
    return () => window.clearTimeout(timer);
  }, []);
  const scrollable = settled && !exiting && !leaving;
  const requestClose = useCallback(() => dismiss(), [dismiss]);

  // Escape + focus trap + focus restore, tied to the animated dismissal rather
  // than `onClose`, so Escape plays the same exit as the drag.
  const overlayRef = useOverlay<HTMLDivElement>(requestClose, active);

  const currentGame = summary.games.find((g) => g.id === currentGameId);
  const currentLanes = currentGame?.lanes ?? (currentGame?.lane_number ? [currentGame.lane_number] : []);
  const sortedLanes = [...currentLanes]
    .filter(Boolean)
    .sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));

  const tabs: SessionPanelTab[] = ["sheet", "stats", "lanes"];

  // Portal to body: a transformed ancestor (a pushed screen sliding in) would
  // otherwise become the containing block for this fixed overlay and shove it
  // off-screen.
  return createPortal(
    // Starts at `top`, not at the top of the screen: the header and the chips
    // above it stay live, so a tap on them reaches the screen rather than a
    // backdrop that would close the panel.
    <div
      // overflow-clip, not hidden: a hidden box is still a scroll container,
      // and focus or scrollIntoView can scroll it, lifting the panel out of
      // place. A clipping box cannot be scrolled at all.
      // Its foot rides on the web app's keyboard while a field in it has
      // focus, rather than sitting behind it (ADR-255).
      className="fixed inset-x-0 bottom-[var(--keyboard-inset,0px)] z-50 flex justify-center overflow-clip"
      role="dialog"
      aria-label={t`Session sheet`}
      style={{ ...rootStyle, top, ...(leaving && { pointerEvents: "none" as const }) }}
    >
      <div
        ref={overlayRef}
        // will-change: the panel is one composited layer for the whole slide,
        // header included, rather than being repainted on every frame of it.
        // Inset from the sides and the foot, every corner rounded, as an iOS
        // 26 sheet floats (ADR-186); the clip keeps the panes inside the curve.
        className={`mb-2 flex h-[calc(100%-0.5rem)] w-[calc(100%-1rem)] max-w-lg flex-col overflow-hidden rounded-[38px] bg-surface shadow-2xl ring-1 ring-edge/60 will-change-transform ${
          exiting ? "" : "animate-slide-up"
        }`}
        style={
          leaving
            ? { ...panelStyle, transform: "translateY(100%)", transition: "transform 220ms cubic-bezier(0.32, 0.72, 0, 1)" }
            : panelStyle
        }
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) setSettled(true);
        }}
      >
        <div
          className="flex touch-none cursor-grab justify-center pb-2 pt-3 active:cursor-grabbing"
          {...dragHandlers}
        >
          <div className="h-1.5 w-10 rounded-full bg-edge-strong" />
        </div>

        {/* One of three, so a segmented control rather than three chips: chips
            read as filters that could all be on at once (DESIGN-LANGUAGE §4). */}
        <div className="touch-none border-b border-edge px-4 pb-2" {...dragHandlers}>
          <SegmentedControl
            label={t`Session sheet section`}
            value={tab}
            onChange={setTab}
            options={[
              { value: "sheet", label: t`Sheet` },
              { value: "stats", label: t({ message: "Stats", comment: "Tab name: averages and rates, short for statistics" }) },
              { value: "lanes", label: t`Lanes` }
            ]}
          />
        </div>

        {/* The tabs switch with the control above, not a sideways swipe: a
            swipe across a sheet full of frames and charts kept changing tab
            when it meant to scroll or tap. The panes sit on top of each other
            and the hidden ones keep their layout, so the sheet can scroll to
            a game while another tab is showing. */}
        {/* Pulled down from the top of whichever pane is showing, the sheet
            moves, as every other sheet's body does (ADR-229). */}
        <div ref={bodyDragRef} className="relative min-h-0 flex-1 overflow-hidden">
          {[
            <div key="sheet" className="px-4 py-3">
              <SessionSheetTab
                summary={summary}
                currentGameId={currentGameId}
                focusGameId={focusGameId}
                focusToken={selection.token}
                highlight={highlight}
                onSelectFrame={onSelectFrame}
              />
            </div>,
            <div key="stats" className="px-4 py-3">
              {/* Two different questions, two answers. A game chip above
                  scopes these numbers to that game and stays put. A game
                  picked out of a chart or a ball's column is a request to
                  see it, so that one goes to the sheet. */}
              <StatsTab
                summary={summary}
                gameId={selection.gameId}
                onGoToGame={goToGame}
                onClearGame={() => chooseGame(undefined)}
              />
            </div>,
            <div key="lanes" className="px-4 py-3">
              <LaneNotesTab alley={summary.session.alley_name} currentLanes={sortedLanes} />
            </div>
          ].map((pane, i) => (
            <div
              key={tabs[i]}
              aria-hidden={tabs[i] !== tab}
              data-sheet-pane=""
              className={`absolute inset-0 overscroll-contain ${
                scrollable ? "overflow-y-auto" : "overflow-hidden"
              } ${tabs[i] === tab ? "" : "invisible"}`}
            >
              {pane}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Per-session stats: the History Stats pane scoped to a single session. */
function StatsTab({
  summary,
  gameId,
  onGoToGame,
  onClearGame
}: {
  summary: SessionSummary;
  /** Scope every number below to this game. Undefined is the whole series. */
  gameId?: number;
  /** Show a game on the sheet, with the shots of `ballId` lit if one is named. */
  onGoToGame?: (gameId: number, ballId?: number) => void;
  onClearGame?: () => void;
}) {
  const [balls, setBalls] = useState<Ball[]>([]);

  useEffect(() => {
    getBalls().then(setBalls).catch(() => {});
  }, []);

  const handedness = useHandedness();
  // The scoped session the numbers are read from. The chart below keeps the
  // whole series: it is how another game is picked, so narrowing it to the one
  // already chosen would take the picker away.
  const scoped = useMemo(
    () =>
      gameId == null ? summary : { ...summary, games: summary.games.filter((g) => g.id === gameId) },
    [summary, gameId]
  );
  const scopedNumber = summary.games.find((g) => g.id === gameId)?.game_number;
  const stats = useMemo(
    () => calculateStats([scoped], undefined, handedness),
    [scoped, handedness]
  );
  const leaves = useMemo(() => calculateCommonLeaves([scoped]), [scoped]);
  const ballDetails = useCopyDetails(balls);
  const ballPerformance = useMemo(
    () => calculateBallPerformance([scoped], balls, undefined, handedness),
    [scoped, balls, handedness]
  );
  // Off the whole session, not the scoped one: the chart is how another game
  // is picked, so narrowing it to the game already chosen would take the
  // picker away. Same reasoning as `games` below.
  const gameMetrics = useMemo(
    () => calculateGameMetrics(summary, handedness),
    [summary, handedness]
  );

  return (
    <>
    {scopedNumber !== undefined && (
      <button
        type="button"
        onClick={onClearGame}
        className="mb-2 flex w-full items-center justify-between gap-2 rounded-lg border border-accent-fill bg-accent-soft px-3 py-2 text-left text-xs font-semibold text-accent"
      >
        <span>Game {scopedNumber} only</span>
        <span className="text-ink-secondary">Tap to clear</span>
      </button>
    )}
    <Stats
      stats={stats}
      leaves={leaves}
      ballPerformance={ballPerformance}
      ballDetails={ballDetails}
      memoryKey="session"
      onOpenGame={onGoToGame && ((_sessionId, id, ballId) => onGoToGame(id, ballId))}
      // A game picked off the score line: show me that game.
      onOpenGameId={onGoToGame && ((id) => onGoToGame(id))}
      games={summary.games}
      gameMetrics={gameMetrics}
    />
    </>
  );
}

function SessionSheetTab({
  summary,
  currentGameId,
  focusGameId,
  focusToken,
  highlight,
  onSelectFrame
}: {
  summary: SessionSummary;
  currentGameId?: number;
  focusGameId?: number;
  focusToken: number;
  highlight?: { gameId?: number; ballId?: number; token: number };
  onSelectFrame?: (gameId: number, frameNumber: number, shotIndex: number) => void;
}) {
  const [balls, setBalls] = useState<Ball[]>([]);

  useEffect(() => {
    getBalls().then(setBalls).catch(() => {});
  }, []);

  const ballOf = (id?: number) => balls.find((b) => b.id === id);

  // Chronological order, latest game at the bottom.
  const games = [...summary.games].sort((a, b) => a.game_number - b.game_number);

  // Auto-scroll to the game the sheet was opened from, and to whichever game
  // is asked for afterwards.
  //
  // Not `scrollIntoView`: it aligns to the viewport and scrolls every ancestor
  // on the way, which inside this sheet lands the heading a panel's height too
  // far up. Scrolling the pane itself puts the game where "start" was meant to
  // put it.
  const focusRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = focusRef.current;
    if (!el) return;
    const scroller = scrollParent(el);
    if (!scroller) return;
    const top =
      el.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop -
      FOCUS_MARGIN;
    if (typeof scroller.scrollTo === "function") {
      scroller.scrollTo({ top, behavior: focusToken ? "smooth" : "auto" });
    } else {
      scroller.scrollTop = top;
    }
  }, [focusGameId, focusToken]);

  return (
    <>
      {games.map((game) => {
        const score = calculateGameScore(game.frames);
        const total = game.final_score ?? (score.isComplete ? score.total : `${formatNumber(score.total)}+`);
        return (
          <section
            key={game.id}
            ref={game.id === focusGameId ? focusRef : undefined}
            className="mb-4 scroll-mt-2 last:mb-0"
          >
            <div className="mb-1.5 flex items-center gap-2">
              <h3 className="text-sm font-bold text-ink">{t`Game ${{ gameNumber: game.game_number }}`}</h3>
              {/* A finished game is never "current", even if score entry is
                  parked on it. */}
              {game.id === currentGameId && game.final_score === undefined && !score.isComplete && (
                <span className="rounded-full bg-accent-fill px-1.5 py-0.5 text-caption-2 font-bold uppercase tracking-wide text-accent-on-fill">
                  {t({ message: "Current", comment: "Badge on the game being scored right now." })}
                </span>
              )}
              <span className="ml-auto text-base font-extrabold text-accent">{typeof total === "number" ? formatNumber(total) : total}</span>
            </div>
            {game.frames.length === 0 ? (
              <p className="text-xs text-ink-secondary">{t`No shots yet.`}</p>
            ) : (
              <GameGrid
                game={game}
                ballOf={ballOf}
                highlightBallId={
                  highlight && game.id === highlight.gameId ? highlight.ballId : undefined
                }
                highlightToken={highlight?.token ?? 0}
                onSelectFrame={
                  onSelectFrame && game.id
                    ? (frameNumber, shotIndex) => onSelectFrame(game.id as number, frameNumber, shotIndex)
                    : undefined
                }
              />
            )}
          </section>
        );
      })}
    </>
  );
}

/** A few pixels above the game heading, so it does not sit on the pane's edge. */
const FOCUS_MARGIN = 8;

/** The sheet's own tab pane. Found by its marker rather than by its overflow:
 *  the pane is not scrollable while the panel slides in, and the scroll to the
 *  current game happens then. A box that clips can still be scrolled by code. */
function scrollParent(el: HTMLElement): HTMLElement | null {
  return el.closest<HTMLElement>("[data-sheet-pane]");
}

const emptyCell = (n: number) => (
  <span className="text-caption-2 font-bold uppercase leading-none text-ink-secondary">{t({ message: `F${{ frame: n }}`, comment: "Short for Frame, with its number: F1 to F10." })}</span>
);

// Cross-lane: columns are FIXED by lane number (lower = left, higher = right),
// so the physical left lane always sits on the left. Each frame lands in the
// column matching its actual lane, so the frame cells alternate columns.
// Single-lane: a single full-width column in frame order, centred when the
// game has nothing but its decks.
function GameGrid({
  game,
  ballOf,
  highlightBallId,
  highlightToken,
  onSelectFrame
}: {
  game: SessionSummary["games"][number];
  ballOf: (id?: number) => Ball | undefined;
  /** Shots thrown with this ball flash when the grid appears. */
  highlightBallId?: number;
  highlightToken: number;
  /** Tap a shot to jump to it in score entry. */
  onSelectFrame?: (frameNumber: number, shotIndex: number) => void;
}) {
  const lanes = game.lanes ?? (game.lane_number ? [game.lane_number] : []);
  const byNumber = new Map(game.frames.map((f) => [f.frame_number, f]));

  const cell = (n: number, frame?: Frame) =>
    frame ? (
      <FrameCell
        frame={frame}
        ballOf={ballOf}
        highlightBallId={highlightBallId}
        highlightToken={highlightToken}
        onSelect={onSelectFrame && ((shotIndex) => onSelectFrame(n, shotIndex))}
      />
    ) : (
      emptyCell(n)
    );

  if (lanes.length < 2) {
    const laneLabel = lanes[0];
    // A game with nothing beside its decks (no ball, line or note on any
    // shot) is a column of decks alone, so it sits in the middle of the card
    // instead of hugging its left edge. The column is one deck wide (the xs
    // deck: four 0.75rem pins and three 0.125rem gaps), so every row's deck
    // and frame number line up.
    const bare = !game.frames.some((f) =>
      f.shots.some((s) => s.ball_id != null || s.intended || s.actual || s.notes)
    );
    return (
      <div className="overflow-hidden rounded-lg border border-edge">
        <div className="border-b border-edge bg-surface-muted py-1 text-center text-caption-2 font-bold uppercase tracking-wide text-ink-secondary">
          {laneLabel ? t`Lane ${{ lane: laneLabel }}` : t`Lane`}
        </div>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
          const frame = byNumber.get(n);
          return (
            <div key={n} className="border-b border-edge p-1.5 last:border-b-0">
              {bare ? <div className="mx-auto w-[3.375rem]">{cell(n, frame)}</div> : cell(n, frame)}
            </div>
          );
        })}
      </div>
    );
  }

  const [leftLane, rightLane] = [...lanes].sort((a, b) => Number(a) - Number(b) || a.localeCompare(b));
  const pairs = [
    [1, 2],
    [3, 4],
    [5, 6],
    [7, 8],
    [9, 10]
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-edge">
      <div className="grid grid-cols-2 bg-surface-muted text-center text-caption-2 font-bold uppercase tracking-wide text-ink-secondary">
        <div className="border-b border-r border-edge py-1">{t`Lane ${{ lane: leftLane }}`}</div>
        <div className="border-b border-edge py-1">{t`Lane ${{ lane: rightLane }}`}</div>
      </div>
      <div className="grid grid-cols-2">
        {pairs.map((pair, rowIdx) => {
          const leftN = pair.find((n) => laneForFrame(game, n) === leftLane) ?? pair[0];
          const rightN = pair.find((n) => laneForFrame(game, n) === rightLane) ?? pair[1];
          const lf = byNumber.get(leftN);
          const rf = byNumber.get(rightN);
          const last = rowIdx === pairs.length - 1;
          return (
            <div key={rowIdx} className="contents">
              <div className={`border-r border-edge p-1.5 ${last ? "" : "border-b border-edge"}`}>
                {cell(leftN, lf)}
              </div>
              <div className={`p-1.5 ${last ? "" : "border-b border-edge"}`}>
                {cell(rightN, rf)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The ball a shot was thrown with, in the corner of its line. The catalog picture
 * when there is one, and the ball's initial when there is not: an uncatalogued
 * ball still needs to be told apart from the one beside it.
 */
function BallCorner({ ball }: { ball: Ball }) {
  const snapshot = ball.catalog_snapshot;
  return (
    <span
      className="pointer-events-none absolute right-0 top-0 h-4 w-4 shrink-0 overflow-hidden rounded-full"
      title={ball.name}
    >
      {snapshot ? (
        <CatalogBallImage
          src={snapshot.imageThumb}
          alt=""
          brand={snapshot.brand as Manufacturer}
          size="thumb"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-full bg-surface-muted text-caption-2 font-bold uppercase text-ink-secondary">
          {ball.name.trim().charAt(0)}
        </span>
      )}
    </span>
  );
}

/**
 * The shots thrown at a full rack ("first" / strike attempts). Frames 1–9 are
 * just the first ball. The 10th frame can have several: any ball whose previous
 * ball cleared the deck (a strike, or a spare that reset the pins) is fresh.
 */
function freshRackShots(frame: Frame): Array<{ shot: Shot; index: number }> {
  return freshRackShotIndices(frame.shots).map((i) => ({ shot: frame.shots[i], index: i }));
}

function shotSymbol(shot: Shot): string {
  const down = knockedDownCount(shot.pins_standing);
  if (down === 10) return "X";
  return down === 0 ? "-" : String(down);
}

/** One shot line, a button when the sheet can jump to it, a plain row otherwise. */
function Row({
  onSelect,
  frameNumber,
  flash = false,
  children
}: {
  onSelect?: () => void;
  frameNumber: number;
  /** Briefly tint this shot: it is one the drill-down was about. */
  flash?: boolean;
  children: ReactNode;
}) {
  const className = `flex w-full items-start gap-1.5 rounded text-left ${
    flash ? "animate-ball-flash" : ""
  }`;
  if (!onSelect) return <div className={className}>{children}</div>;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={t`Go to frame ${{ frameNumber }}`}
      className={`${className} active:bg-surface-muted`}
    >
      {children}
    </button>
  );
}

function FrameCell({
  frame,
  ballOf,
  highlightBallId,
  highlightToken,
  onSelect
}: {
  frame: Frame;
  ballOf: (id?: number) => Ball | undefined;
  highlightBallId?: number;
  highlightToken: number;
  /** Tap this shot to review it in score entry. Index is into `frame.shots`. */
  onSelect?: (shotIndex: number) => void;
}) {
  const shots = freshRackShots(frame);
  return (
    <div className="flex flex-col gap-1.5">
      {shots.map(({ shot, index }, i) => {
        const intended = formatLine(shot.intended);
        const actual = formatLine(shot.actual);
        // Each shot's ball in the corner of its own line: reading down a game
        // then says which ball was up without reading a word of it, the 10th's
        // second and third fresh racks included, which had the name alone.
        const ball = ballOf(shot.ball_id);
        const name = ball?.name;
        const symbol = shotSymbol(shot);
        return (
          // Pin deck left, ball + lines + notes right, reads across in one
          // line per shot instead of a tall stacked column. The deck's bottom
          // rows narrow to one pin, so the frame number and the count tuck into
          // the empty corners beside it.
          // Each fresh-rack shot is its own tap target, so a 10th frame lands
          // on the shot that was actually tapped.
          // The token is in the key so a second drill-down into the same ball
          // replays the flash: a CSS animation only runs on mount.
          <Row
            key={`${i}-${highlightToken}`}
            onSelect={onSelect && (() => onSelect(index))}
            frameNumber={frame.frame_number}
            flash={highlightBallId != null && shot.ball_id === highlightBallId}
          >
            <div className="relative shrink-0">
              <MiniPins standing={shot.pins_standing} />
              {i === 0 && (
                <span className="absolute bottom-0 left-0 text-caption-2 font-bold uppercase leading-none text-ink-secondary">
                  {t({ message: `F${{ frame: frame.frame_number }}`, comment: "Short for Frame, with its number: F1 to F10." })}
                </span>
              )}
              <span className="absolute bottom-0 right-0 text-xs font-bold leading-none text-accent">
                {symbol}
              </span>
            </div>
            <div className="relative min-w-0 flex-1 text-caption-2 leading-tight">
              {ball && <BallCorner ball={ball} />}
              {/* Room for the corner icon beside the name. */}
              {name && <p className="truncate pr-5 font-medium text-ink">{name}</p>}
              {intended && <p className="text-ink-secondary">{intended}</p>}
              {actual && <p className="text-ink-secondary">{actual}</p>}
              {shot.notes && <p className="break-words text-ink-secondary">{shot.notes}</p>}
            </div>
          </Row>
        );
      })}
    </div>
  );
}
