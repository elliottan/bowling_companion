import { plural, t } from "@lingui/core/macro";
import { BarChart3, ChevronLeft, Plus, Trash2, X } from "lucide-react";
import { ShareIosIcon } from "../components/icons";
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ActiveGameScorer } from "../components/ActiveGameScorer";
import { SaveCopyPrompt } from "../components/SaveCopyPrompt";
import { createPortal } from "react-dom";
import { ShareCardDialog } from "../components/ShareCardDialog";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ErrorBanner } from "../components/ErrorBanner";
import { OilPatternContext } from "../lib/oilPatternContext";
import { getOilPattern, getOilPatterns } from "../services/ballRepository";
import { ChoiceInput } from "../components/ui/SuggestInput";
import { patternLabel } from "../lib/oilPattern";
import { framePatternId, gameSlotCount, hasLaneOverride, slotPatternId } from "../lib/lanePatterns";
import type { LaneSeedContext, TracerProps } from "../components/ActiveGameScorer";
import { SessionFormDialog } from "../components/SessionFormDialog";
import { SessionHeaderText } from "../components/SessionHeaderText";
import { laneSummary } from "../lib/sessionLabels";
import { PushScreen } from "../components/PushScreen";
import { SessionLanePanel } from "../components/SessionLanePanel";
import {
  gameChipOn,
  tapGameChip,
  type PanelSelection,
  type SessionPanelTab
} from "../lib/sessionPanel";
import { Button } from "../components/ui/Button";
import { Chip, TAP_TARGET_44 } from "../components/ui/Chip";
import { IconButton } from "../components/ui/IconButton";
import { FormSheet } from "../components/ui/FormSheet";
import { FIELD } from "../components/ui/field";
import type { NewSessionFormValues } from "../components/SessionForm";
import { useLiveQuery } from "dexie-react-hooks";
import { backupUrgency as urgencyOf, snoozeMs } from "../lib/backupNudge";
import { isStandalone } from "../lib/installPrompt";
import { calculateGameScore } from "../lib/scoring";
import { calculateStats } from "../lib/stats";
import { buildSessionCard } from "../lib/shareCard";
import {
  SHARE_OFFER_KEY,
  answerShareOffer,
  parseShareOffer,
  shouldOfferShare
} from "../lib/shareOffer";
import { useHandedness } from "../lib/handednessContext";
import {
  addNextGameToSession,
  deleteGame,
  deleteSession,
  getBackupNudgeState,
  getSessionDetails,
  getEarlierSessionFrames,
  getSetting,
  resumeLiveActivity,
  deleteFrame,
  saveFrame,
  setBackupNudgeSnoozedUntil,
  setGameLanePattern,
  setSetting,
  updateGameLanes,
  updateSession
} from "../services/bowlingRepository";
import type { Frame, Game, OilPattern, SessionSummary } from "../types/bowling";

/** A stable empty list, so the scorer's seeding is not re-run for nothing. */
const NO_FRAMES: Frame[] = [];
const NO_PATTERNS: ReadonlyMap<number, OilPattern> = new Map();
import { GROUP_HEADING } from "../components/ui/typography";
import type { UndoResult } from "../lib/frameController";
import { alleyLabel } from "../lib/sessionLabels";
import { markLanesPrompted, shouldPromptLanes } from "../lib/lanePrompt";

// The tracer is the app's heaviest screen, loaded only when a shot asks for it (ADR-285).
const ShotTracerView = lazy(() => import("./ShotTracerView").then((m) => ({ default: m.ShotTracerView })));


/** How long a pushed screen takes to slide in (`animate-push-in` in index.css). */
const PUSH_IN_MS = 280;

interface ActiveSessionViewProps {
  sessionId: number;
  /** Open the session panel on the Stats tab as soon as the view mounts. */
  openStatsOnMount?: boolean;
  /** Fired once the stats sheet has been auto-opened, so the flag can reset. */
  onStatsOpened?: () => void;
  /** Land on this game rather than the latest one (a stats drill-down). */
  initialGameId?: number;
  /** The ball that drill-down was about: the session sheet opens on the game
   *  with the shots it threw lit up. */
  initialBallId?: number;
  /** Fired once that game has been selected, so the flag can reset. */
  onGameOpened?: () => void;
  onBack: () => void;
  /** Called when the last game is deleted and the session no longer exists. */
  onSessionDeleted: () => void;
  /** Jump to Arsenal to manage balls. */
  onOpenArsenal: () => void;
  /**
   * `tab` (default) is the Active tab: the session you are bowling, with the
   * tab bar as its navigation. `push` is a session you are reading, pushed over
   * the list you opened it from, so it carries a nav bar and a back control
   * (ADR-084).
   */
  mode?: "tab" | "push";
}

const isPositiveInt = (s: string) => /^\d+$/.test(s.trim());

/** The lane a slot of a game is: the first or second of its pair. */
function laneForSlot(game: Game, slot: 0 | 1): string | undefined {
  return (game.lanes ?? (game.lane_number ? [game.lane_number] : []))[slot];
}

// The game a ball recorded on this screen just finished, the only game the
// share offer is ever made for. Module-level so a tab switch, which remounts
// this view, does not lose a still-unanswered offer.
let justFinishedGameId: number | null = null;

/** Space between the game chips and the top of the session sheet, in px. */
const SHEET_GAP = 10;

export function ActiveSessionView({
  sessionId,
  openStatsOnMount = false,
  onStatsOpened,
  initialGameId,
  initialBallId,
  onGameOpened,
  onBack,
  onSessionDeleted,
  onOpenArsenal,
  mode = "tab"
}: ActiveSessionViewProps) {
  const [sessionDetails, setSessionDetails] = useState<SessionSummary | null>(null);
  // The session's pattern, and the patterns of the active game's lanes, in
  // full, load table and all, by id: the hydrated session only carries the
  // names and the link (ADR-037), and the lane needs the passes.
  const [patternsById, setPatternsById] = useState<ReadonlyMap<number, OilPattern>>(NO_PATTERNS);
  const [activeGameId, setActiveGameId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingGame, setIsAddingGame] = useState(false);
  const [error, setError] = useState("");
  const [confirmDeleteGame, setConfirmDeleteGame] = useState<number | null>(null);
  const [confirmDeleteSession, setConfirmDeleteSession] = useState(false);
  // A game drill-down lands on the session sheet, scrolled to that game: the
  // question it was asked from ("what did this ball do in game 3") is answered
  // by the frames, not by the scorer parked on one of them.
  const [landOnSheet] = useState(openStatsOnMount || initialGameId != null);
  const [showSheet, setShowSheet] = useState(false);
  // Landing on the sheet is staged: the screen arrives first, and the sheet
  // rises once it has. Both at once (the push sliding in, the sheet sliding
  // up, and the scorer and the stats charts mounting in the same commit) is
  // what made opening a finished session stutter.
  const [landed, setLanded] = useState(false);
  // Captured at mount: the drill-down flags are one-shot, and the reset lands
  // in the same commit as the loaded session, so reading the prop later would
  // find it already cleared and the sheet would open with nothing lit.
  const [landingBallId] = useState(initialBallId);
  // A finished session opened from History lands on its stats: the scorecard
  // of a night already bowled is one tab along, and the numbers are what a
  // look back is for. A game drill-down still lands on the sheet, where the
  // frames it asked about are.
  const [sheetTab, setSheetTab] = useState<SessionPanelTab>(
    openStatsOnMount && initialGameId == null ? "stats" : "sheet"
  );
  // The game chosen with the chips while the panel is up (`tapGameChip`).
  const [panelSelection, setPanelSelection] = useState<PanelSelection>({ token: 0 });
  // Where the panel's top edge sits: just under the game chips, measured.
  const chipRowRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [sheetTop, setSheetTop] = useState(0);
  const [showEdit, setShowEdit] = useState(false);
  // The screen is on its way out: the sheet slides down with it.
  const [leaving, setLeaving] = useState(false);
  // Frame handed to the scorer when one is tapped in the session sheet.
  const [focusFrame, setFocusFrame] = useState<{ frameNumber: number; shotIndex: number; token: number } | undefined>();

  // Inline lane editor
  const [laneA, setLaneA] = useState("");
  const [laneB, setLaneB] = useState("");
  const [startSide, setStartSide] = useState<"A" | "B">("A");
  const [laneError, setLaneError] = useState("");
  const [showLaneEditor, setShowLaneEditor] = useState(false);

  // The backup ask, in session (ADR-068). Only in a browser tab: installed,
  // storage is durable and the dashboard nudge is soon enough.
  const installed = isStandalone();
  const nudge = useLiveQuery(() => getBackupNudgeState());
  const saveCopyUrgency = !installed && nudge ? urgencyOf(nudge, installed) : "none";

  const handedness = useHandedness();
  const [shareOpen, setShareOpen] = useState(false);
  // Persisted, so a relaunch does not re-ask (lib/shareOffer.ts).
  const shareOfferRaw = useLiveQuery(async () => ({ raw: await getSetting(SHARE_OFFER_KEY) }));
  const shareOfferState = shareOfferRaw ? parseShareOffer(shareOfferRaw.raw) : null;

  // Mirrors the module-level id so finishing a game re-renders.
  const [finishedHere, setFinishedHere] = useState(justFinishedGameId);

  function handleSaveCopyLater() {
    void setBackupNudgeSnoozedUntil(new Date(Date.now() + snoozeMs(installed)).toISOString());
  }

  /** Closes an overdue nudge without recording anything, so it is back on the
   *  next launch. ADR-067 refuses to let it be silenced for good; ADR-073 still
   *  lets it be got out of the way. */
  const [saveCopyHidden, setSaveCopyHidden] = useState(false);

  useEffect(() => {
    if (openStatsOnMount) onStatsOpened?.();
    // Mount-only: the flag is consumed by the initial state above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeGame = useMemo(
    () => sessionDetails?.games.find((g) => g.id === activeGameId) ?? null,
    [activeGameId, sessionDetails]
  );

  // A game opened half bowled is on the Lock Screen again (ADR-221). Only the
  // session being bowled, never one opened from History to be read.
  useEffect(() => {
    if (mode === "tab" && activeGameId != null) void resumeLiveActivity(activeGameId);
  }, [mode, activeGameId]);

  const loaded = sessionDetails != null;
  useEffect(() => {
    if (!landOnSheet || landed || !loaded) return;
    // A push waits out its own slide-in; a tab has none, so one frame for the
    // screen to paint is enough.
    const t = window.setTimeout(() => {
      setLanded(true);
      setShowSheet(true);
    }, mode === "push" ? PUSH_IN_MS : 16);
    return () => window.clearTimeout(t);
  }, [landOnSheet, landed, loaded, mode]);

  // The panel rises to just under the game chips, so it follows them: measured
  // when it opens, and again whenever anything could have moved them (a
  // rotation, the keyboard, a scroll of the page behind). It stops a little
  // short of them: flush, its rounded top touched the chips and read cramped.
  useLayoutEffect(() => {
    if (!showSheet) return;
    const measure = () => {
      const row = chipRowRef.current;
      if (row) setSheetTop(Math.max(0, Math.round(row.getBoundingClientRect().bottom) + SHEET_GAP));
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [showSheet, sessionDetails]);

  // The screen holds still under the sheet, as iOS holds the screen behind a
  // presented sheet. A pull on the strip above the sheet bounced the screen's
  // scroller (ADR-188), and the sheet, which hangs from the chips, came down
  // with it. The scroller is the push's or, on the Score tab, `<main>`, so it
  // is found from the header rather than handed down. Where the reader had
  // scrolled to is kept: a scroller that cannot scroll still holds its offset.
  useEffect(() => {
    if (!showSheet) return;
    const scroller = scrollerOf(headerRef.current);
    if (!scroller) return;
    const before = scroller.style.overflowY;
    scroller.style.overflowY = "hidden";
    return () => {
      scroller.style.overflowY = before;
    };
  }, [showSheet]);

  /** Open the panel on a tab, with the header scrolled back into view first:
   *  the panel stops under the chips, so they have to be on screen. */
  function openSheet(tab: SessionPanelTab) {
    // Pushed, the large title goes up under the bar first, so the sheet that
    // hangs from the chips gets the room it had before there was one, and the
    // bar shows the name.
    revealHeader(headerRef.current, mode !== "tab");
    setSheetTab(tab);
    setShowSheet(true);
  }

  // The lane fields follow the stored game, except while the bowler is typing
  // in them. Each field saves on blur, and the refresh after that save hands
  // back a new `lanes` array: re-syncing on it replaced whatever was already in
  // the second box with the stored "" whenever the write was slower than the
  // move to the next field. A different game always re-syncs.
  const laneFieldsGameId = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (showLaneEditor && laneFieldsGameId.current === activeGame?.id) return;
    laneFieldsGameId.current = activeGame?.id;
    const lanes = activeGame?.lanes ?? (activeGame?.lane_number ? [activeGame.lane_number] : []);
    setLaneA(lanes[0] ?? "");
    setLaneB(lanes[1] ?? "");
    setStartSide(activeGame?.start_lane && activeGame.start_lane === lanes[1] ? "B" : "A");
    setLaneError("");
  }, [activeGame?.id, activeGame?.lanes, activeGame?.lane_number, activeGame?.start_lane, showLaneEditor]);

  // Auto-open the lane editor at most once per game, and only while the game
  // has no recorded shots yet. Tab switches remount this view, without the
  // guards the dialog re-opened on every return while lanes stayed unset.
  // The inline "Set lanes" row remains the manual entry point after dismissal.
  useEffect(() => {
    if (!activeGame?.id || !shouldPromptLanes(activeGame.id)) return;
    const lanes = activeGame.lanes ?? (activeGame.lane_number ? [activeGame.lane_number] : []);
    const lanesUnset = lanes.filter((l) => l && l.trim()).length === 0;
    const frames = (activeGame as Game & { frames: Frame[] }).frames ?? [];
    const hasShots = frames.some((f) => f.shots.length > 0);
    if (lanesUnset && !hasShots) {
      markLanesPrompted(activeGame.id);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- a once-per-game prompt, recorded in the module-level guard beside it
      setShowLaneEditor(true);
    }
    // Keyed on the game id alone: this fires once per game, and re-running it
    // whenever any other field of `activeGame` changes would re-open the editor
    // mid-game.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGame?.id]);

  // `side` defaults to current state but the start-lane toggle passes it
  // explicitly to avoid saving a stale value before the state update lands.
  async function saveLanes(side: "A" | "B" = startSide) {
    if (!activeGame?.id) return;
    const a = laneA.trim();
    const b = laneB.trim();
    if ((a && !isPositiveInt(a)) || (b && !isPositiveInt(b)) || (!a && b)) {
      setLaneError(t`Enter whole numbers for both lanes.`);
      return;
    }
    setLaneError("");
    let lanes = [a, b].filter(Boolean);
    // The starting lane is tracked by value so it survives the lower-on-left
    // reorder below.
    const startValue = lanes.length === 2 ? (side === "A" ? a : b) : lanes[0];
    // Lower-numbered lane goes on the left. This runs on blur (not while typing),
    // so digits aren't shuffled mid-entry.
    if (lanes.length === 2 && Number(lanes[1]) < Number(lanes[0])) {
      lanes = [lanes[1], lanes[0]];
      setLaneA(lanes[0]);
      setLaneB(lanes[1]);
      setStartSide(startValue === lanes[0] ? "A" : "B");
    }
    const start_lane = lanes.length === 2 ? startValue : lanes[0];
    await updateGameLanes(activeGame.id, { lanes, start_lane });
    await refreshSession(activeGame.id);
  }

  async function refreshSession(nextActiveGameId?: number) {
    const details = await getSessionDetails(sessionId);
    if (!details) throw new Error(t`Session not found.`);
    setSessionDetails(details);
    const selected =
      details.games.find((g) => g.id === nextActiveGameId) ??
      details.games[details.games.length - 1] ??
      null;
    setActiveGameId(selected?.id ?? null);
  }

  // The pattern each lane of the active game is on: its own, or the session's
  // (ADR-278). Slot 1 only means anything on a pair.
  const sessionPatternId = sessionDetails?.session.oil_pattern_id;
  const slotPatterns = [
    slotPatternId(sessionPatternId, activeGame ?? undefined, 0),
    slotPatternId(sessionPatternId, activeGame ?? undefined, 1)
  ] as const;
  const [slot0PatternId, slot1PatternId] = slotPatterns;

  // Earlier nights at this house on each lane's pattern, for a leave this
  // session has not faced yet: the line it was last made with there opens it
  // (ADR-140, ADR-278).
  const seedSession = sessionDetails?.session;
  const earlierBySlot = useLiveQuery(
    async () => {
      if (!seedSession) return undefined;
      const first = await getEarlierSessionFrames(seedSession, slot0PatternId);
      const second =
        slot1PatternId === slot0PatternId ? first : await getEarlierSessionFrames(seedSession, slot1PatternId);
      return [first, second] as const;
    },
    [seedSession?.id, seedSession?.date, seedSession?.alley_name, slot0PatternId, slot1PatternId]
  );

  // What each lane's shots are seeded from: only what was bowled on its
  // pattern. With no lane overridden both are this session's whole history.
  const laneSeeds = useMemo<LaneSeedContext[] | undefined>(() => {
    if (!sessionDetails || !activeGame) return undefined;
    const all = sessionDetails.games as Array<Game & { frames: Frame[] }>;
    const onPattern = (g: Game & { frames: Frame[] }, id: number | undefined) =>
      g.frames.filter((f) => framePatternId(sessionPatternId, g, f.frame_number) === id);
    const build = (slot: 0 | 1): LaneSeedContext => {
      const id = slot === 0 ? slot0PatternId : slot1PatternId;
      return {
        sessionFrames: all.filter((g) => g.id !== activeGame.id).flatMap((g) => onPattern(g, id)),
        earlierSessionFrames: earlierBySlot?.[slot] ?? NO_FRAMES,
        previousGames: all
          .filter((g) => g.game_number < activeGame.game_number)
          .map((g) => ({ game: g, frames: onPattern(g, id) }))
      };
    };
    const first = build(0);
    return [first, slot1PatternId === slot0PatternId ? first : build(1)];
  }, [sessionDetails, activeGame, sessionPatternId, slot0PatternId, slot1PatternId, earlierBySlot]);

  // Follows the ids, so editing the session or a lane to a different pattern
  // re-draws the lane without a reload.
  useEffect(() => {
    let isMounted = true;
    const ids = [...new Set([sessionPatternId, slot0PatternId, slot1PatternId])].filter(
      (id): id is number => id != null
    );
    Promise.all(ids.map((id) => getOilPattern(id)))
      .then((rows) => {
        if (!isMounted) return;
        const map = new Map<number, OilPattern>();
        rows.forEach((p) => { if (p?.id != null) map.set(p.id, p); });
        setPatternsById(map);
      })
      .catch(() => { if (isMounted) setPatternsById(NO_PATTERNS); });
    return () => { isMounted = false; };
  }, [sessionPatternId, slot0PatternId, slot1PatternId]);
  const oilPattern = sessionPatternId == null ? null : patternsById.get(sessionPatternId) ?? null;
  const lanePatterns = useMemo(
    () => [slot0PatternId, slot1PatternId].map((id) => (id == null ? null : patternsById.get(id) ?? null)),
    [slot0PatternId, slot1PatternId, patternsById]
  );

  // The patterns a lane can be put on, read only while the lane editor is up.
  const pickablePatterns = useLiveQuery(
    async () => (showLaneEditor ? getOilPatterns() : []),
    [showLaneEditor]
  );

  useEffect(() => {
    let isMounted = true;
    async function load() {
      setIsLoading(true);
      setError("");
      try {
        const details = await getSessionDetails(sessionId);
        if (!isMounted) return;
        if (!details) throw new Error(t`Session not found.`);
        setSessionDetails(details);
        // A drill-down names the game; otherwise carry on from the latest.
        const requested = initialGameId
          ? details.games.find((g) => g.id === initialGameId)
          : undefined;
        const landing = requested ?? details.games[details.games.length - 1] ?? null;
        setActiveGameId(landing?.id ?? null);
        if (requested) onGameOpened?.();
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : t`Unable to load session.`);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
    // initialGameId is read on load only: it is a one-shot landing instruction,
    // and re-running on its reset would yank the game back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  async function handleFrameComplete(frame: Frame) {
    if (!activeGame?.id) throw new Error(t`No active game selected.`);
    await saveFrame(activeGame.id, frame);
    await refreshSession(activeGame.id);
  }

  /** Persist an undo (ADR-079): rewrite the frame it changed, or delete the one
   *  it emptied. Either way the session is re-read, so the scorecard, the
   *  series total and the game chips all follow. */
  async function handleUndoShot(result: UndoResult) {
    if (!activeGame?.id) throw new Error(t`No active game selected.`);
    if (result.changedFrame) await saveFrame(activeGame.id, result.changedFrame);
    else if (result.deletedFrameNumber !== null) {
      await deleteFrame(activeGame.id, result.deletedFrameNumber);
    }
    await refreshSession(activeGame.id);
  }

  async function handleAddGame() {
    if (isAddingGame) return;
    setError("");
    setIsAddingGame(true);
    try {
      const nextGameId = await addNextGameToSession(sessionId);
      await refreshSession(nextGameId);
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Unable to add game.`);
    } finally {
      setIsAddingGame(false);
    }
  }

  async function handleDeleteGame() {
    const gameId = confirmDeleteGame;
    setConfirmDeleteGame(null);
    if (gameId == null) return;
    try {
      const result = await deleteGame(gameId);
      if (result.sessionDeleted) {
        onSessionDeleted();
        return;
      }
      await refreshSession(activeGameId ?? undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Unable to delete game.`);
    }
  }

  async function handleDeleteSession() {
    setConfirmDeleteSession(false);
    try {
      await deleteSession(sessionId);
      setShowEdit(false);
      onSessionDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Unable to delete session.`);
    }
  }

  async function handleSaveEdit(values: NewSessionFormValues) {
    try {
      await updateSession(sessionId, values);
      setShowEdit(false);
      await refreshSession(activeGameId ?? undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : t`Unable to update session.`);
    }
  }

  if (isLoading) {
    return (
      <section className="mx-auto w-full max-w-5xl px-4 py-6 text-sm text-ink-secondary">
        Loading…
      </section>
    );
  }

  if (!sessionDetails || !activeGame) {
    return (
      <section className="mx-auto w-full max-w-5xl px-4 py-6">
        <ErrorBanner>{error || t`No active game was found for this session.`}</ErrorBanner>
        {/* A session with no game is a session waiting for one, so the way out
            of this screen is forward as well as back. */}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => void handleAddGame()}>
            <Plus size={16} aria-hidden="true" />
            {t`Add game`}
          </Button>
          <Button variant="secondary" onClick={onBack}>
            <ChevronLeft size={16} aria-hidden="true" />
            {t`Back`}
          </Button>
        </div>
      </section>
    );
  }

  const games = sessionDetails.games;
  // The chips + button can add a game at any time.
  const canAddGame = !isAddingGame;
  // Series total = sum of every game's score (final, or running if unfinished).
  const seriesTotal = games.reduce(
    (sum, g) => sum + (g.final_score ?? calculateGameScore((g as Game & { frames: Frame[] }).frames).total),
    0
  );
  // Average over completed games only, an in-progress game would drag it down.
  const finalScores = games.flatMap((g) => (g.final_score !== undefined ? [g.final_score] : []));
  const seriesAvg = finalScores.length
    ? Math.round(finalScores.reduce((a, b) => a + b, 0) / finalScores.length)
    : null;

  // The card the share sheet draws. Built from the same numbers the header
  // shows, so the picture and the screen can never disagree.
  const sessionStats = calculateStats([sessionDetails], undefined, handedness);
  const shareCard = buildSessionCard({
    alleyName: alleyLabel(sessionDetails.session.alley_name),
    event: sessionDetails.session.description,
    date: sessionDetails.session.date,
    scores: games.map(
      (g) => g.final_score ?? calculateGameScore((g as Game & { frames: Frame[] }).frames).total
    ),
    finalScores,
    strikePct: sessionStats.strikePct,
    sparePct: sessionStats.sparePct
  });

  // The offer to share, made when a game is finished on this screen and
  // nowhere else (lib/shareOffer.ts), and never on top of the backup prompt:
  // one asks for something the user needs and the other for something
  // optional, so they must not compete for the same strip of screen.
  const offerShare =
    mode === "tab" &&
    shareOfferState != null &&
    saveCopyUrgency === "none" &&
    shouldOfferShare(
      shareOfferState,
      sessionId,
      finishedHere != null && finishedHere === activeGame.id && activeGame.final_score !== undefined
    );

  function answerShare(answer: "share" | "dismiss") {
    justFinishedGameId = null;
    setFinishedHere(null);
    if (shareOfferState) {
      void setSetting(
        SHARE_OFFER_KEY,
        JSON.stringify(answerShareOffer(shareOfferState, sessionId, answer))
      );
    }
    if (answer === "share") setShareOpen(true);
  }

  // Confirm copy names the game being deleted (the pressed chip's game, which
  // may not be the active one) and its score when it has one.
  const gameToDelete = games.find((g) => g.id === confirmDeleteGame);
  const deleteGameScore =
    gameToDelete &&
    (gameToDelete.final_score ??
      (((gameToDelete as Game & { frames: Frame[] }).frames.length > 0
        ? calculateGameScore((gameToDelete as Game & { frames: Frame[] }).frames).total
        : undefined)));
  const deleteGameMessage = (() => {
    if (!gameToDelete) return "";
    const gameNumber = gameToDelete.game_number;
    return deleteGameScore
      ? t`Game ${gameNumber} (score ${deleteGameScore}) and its frames will be permanently deleted.`
      : t`Game ${gameNumber} and its frames will be permanently deleted.`;
  })();
  // One whole message per count, so a language with its own plural forms for
  // "game" can have them (the alley's name goes in as it was typed).
  const alley = alleyLabel(sessionDetails.session.alley_name);
  const gameCount = games.length;
  const deleteSessionMessage = plural(gameCount, {
    one: `"${alley}" and its game will be permanently deleted. This can't be undone.`,
    other: `"${alley}" and all # games will be permanently deleted. This can't be undone.`
  });

  const lanes = laneSummary(games);

  // The lane editor's pattern rows: one per lane of a pair, labelled with the
  // lane, or one for the game when it is on a single lane or none yet.
  const editorLanes = [laneA.trim(), laneB.trim()].filter(Boolean);
  const laneSlots: Array<{ slot: 0 | 1; label?: string }> =
    gameSlotCount(activeGame) === 2 && editorLanes.length === 2
      ? [
          { slot: 0, label: editorLanes[0] },
          { slot: 1, label: editorLanes[1] }
        ]
      : [{ slot: 0 }];
  const sessionPatternName = sessionDetails.session.oil_pattern;
  const patternNameById = (id: number) =>
    patternsById.get(id)?.name ??
    sessionDetails.session.lane_pattern_names?.[id] ??
    (pickablePatterns ?? []).find((p) => p.id === id)?.name;
  const laneOptions = (pickablePatterns ?? []).map((p) => ({ value: p.name, label: patternLabel(p) }));

  // The header names the lanes' patterns only when one is not the session's,
  // so a night on one pattern reads as it always has.
  const lanePatternLine = hasLaneOverride(sessionPatternId, activeGame)
    ? (gameSlotCount(activeGame) === 2
        ? ([0, 1] as const).map((slot) => {
            const lane = laneForSlot(activeGame, slot);
            const name = lanePatternName(slot) ?? t`no pattern`;
            return lane ? t`${{ lane }}: ${{ pattern: name }}` : name;
          })
        : [lanePatternName(0) ?? t`no pattern`]
      ).join(" \u00b7 ")
    : null;

  function lanePatternName(slot: 0 | 1): string | undefined {
    const id = slot === 0 ? slot0PatternId : slot1PatternId;
    return id == null ? undefined : patternNameById(id);
  }

  async function saveLanePattern(slot: 0 | 1, name: string) {
    if (!activeGame?.id) return;
    const picked = name ? (pickablePatterns ?? []).find((p) => p.name === name) : undefined;
    try {
      await setGameLanePattern(activeGame.id, slot, picked?.id);
      await refreshSession(activeGame.id);
    } catch (err) {
      setLaneError(err instanceof Error ? err.message : t`Unable to save the lane's pattern.`);
    }
  }

  // The session's bar: what it is, then its stats, its share and its score.
  // Tapping what it is edits it, with no glyph to say so, as a contact's name
  // does; with the sheet up the same tap puts the sheet away instead, since the
  // sheet is what the bowler is looking at and the bar is the way back out.
  //
  // Pushed, the identity is the screen's large title (ADR-226): the alley and
  // the line under it whole at the top of the page, however long the bowler
  // typed them, and in the bar on one line once they have scrolled away. They
  // used to live only in the bar, a 48px band the alley wrapped out of, onto
  // the event line and the lanes under it. On the Score tab there is no bar,
  // so the identity heads the page beside its actions.
  const identity = (variant: "page" | "bar" | "row", className: string, shown = true) => (
    // The oil-pattern link inside stops propagation so it still opens the
    // pattern's sheet.
    <div
      role="button"
      tabIndex={shown ? 0 : -1}
      aria-hidden={shown ? undefined : true}
      onClick={tapIdentity}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          tapIdentity();
        }
      }}
      className={`rounded-md active:bg-surface-muted ${className}`}
      aria-label={showSheet ? t`Close session sheet` : t`Edit session`}
    >
      <SessionHeaderText
        session={sessionDetails.session}
        variant={variant}
        heading={variant === "bar" ? "p" : mode === "tab" ? "h2" : "h1"}
      />
    </div>
  );
  const sessionHeading = identity("page", "mx-auto block w-full max-w-5xl px-3 pt-1 sm:px-6");
  const sessionBar = (compact: boolean) => (
    <>
      {mode === "tab"
        ? identity("row", "min-w-0 flex-1 px-1")
        : identity(
            "bar",
            `min-w-0 flex-1 px-1 transition-opacity duration-200 ${compact ? "opacity-100" : "pointer-events-none opacity-0"}`,
            compact
          )}
      {/* Both of the bar's ways into the stats close the sheet again when
          it is up, as the identity does: the control that opened it is where
          the thumb goes to put it away. */}
      <IconButton
        label={t`Session stats`}
        title={t`Session stats`}
        variant="round"
        className="shrink-0"
        aria-expanded={showSheet}
        onClick={toggleStats}
      >
        <BarChart3 size={18} aria-hidden="true" />
      </IconButton>
      <IconButton
        label={t`Share this session`}
        variant="round"
        className="shrink-0"
        onClick={() => setShareOpen(true)}
      >
        <ShareIosIcon size={18} aria-hidden="true" />
      </IconButton>
      <button
        type="button"
        onClick={toggleStats}
        aria-expanded={showSheet}
        aria-label={showSheet ? t`Close session stats` : t`Open session stats`}
        // Capped as a dense readout: at full size the series took a third of
        // the bar and cut the alley's name to its first word.
        className="type-cap-dense ml-1 shrink-0 rounded-md text-right active:bg-surface-muted"
      >
        <span className="block text-2xl font-extrabold leading-none text-accent">
          {seriesTotal}
        </span>
        {seriesAvg !== null && (
          <span className="block text-xs font-semibold text-ink-secondary">{t({ message: `${{ avg: seriesAvg }} avg`, comment: "Short for average: a session's average score, the number first" })}</span>
        )}
      </button>
    </>
  );

  function toggleStats() {
    if (showSheet) setShowSheet(false);
    else openSheet("stats");
  }

  function tapIdentity() {
    // The editor opens over nothing: with the sheet up the tap only closes it.
    if (showSheet) setShowSheet(false);
    else setShowEdit(true);
  }

  const body = (
    <OilPatternContext.Provider value={oilPattern}>
    <div>
      <section ref={headerRef} className="mx-auto w-full max-w-5xl px-3 pt-2 sm:px-6">
        {/* Pushed, the bar is the nav bar's; on the Score tab there is no bar,
            so it heads the page. */}
        {mode === "tab" && <div className="flex items-center gap-1">{sessionBar(false)}</div>}
        {lanes && (
          <button
            type="button"
            onClick={() => openSheet("sheet")}
            aria-label={t`Open session sheet and lane notes`}
            className="block max-w-full truncate rounded-md text-left text-xs text-ink-secondary active:bg-surface-muted"
          >
            {lanes}
          </button>
        )}
        {lanePatternLine && (
          <button
            type="button"
            onClick={() => setShowLaneEditor(true)}
            aria-label={t`Oil on this game's lanes: ${{ patterns: lanePatternLine }}. Edit`}
            className="block max-w-full truncate rounded-md text-left text-xs text-ink-secondary active:bg-surface-muted"
          >
            {t`Oil: ${{ patterns: lanePatternLine }}`}
          </button>
        )}

        {/* py-1, not pb-1: overflow-x-auto forces overflow-y to auto, which
            clips at the padding box. The Chip tap region overhangs its box 4px
            top and bottom, so both sides need padding or the top 4px is dead. */}
        <div ref={chipRowRef} className="scrollbar-none mt-2 flex items-center gap-2 overflow-x-auto overscroll-x-none py-1">
          {games.map((g) => {
            const frames = (g as Game & { frames: Frame[] }).frames;
            return (
              <Chip
                key={g.id}
                // With the panel up the chips are its chips: on the stats tab
                // the one scoping the numbers is on, elsewhere none are.
                selected={
                  showSheet ? gameChipOn(sheetTab, panelSelection, g.id) : g.id === activeGameId
                }
                onClick={() => {
                  if (!g.id) return;
                  if (showSheet) {
                    const next = tapGameChip(sheetTab, panelSelection, g.id);
                    setSheetTab(next.tab);
                    setPanelSelection(next.selection);
                    return;
                  }
                  setActiveGameId(g.id);
                }}
                className="shrink-0 gap-1.5"
              >
                G{g.game_number}
                {g.final_score !== undefined ? (
                  <span className="opacity-80">· {g.final_score}</span>
                ) : (
                  frames.length > 0 && (
                    <span className="opacity-80">· {calculateGameScore(frames).total}+</span>
                  )
                )}
              </Chip>
            );
          })}
          {/* Chip-height (h-9), not the 44pt IconButton: it sits in the chip
              row and a taller box makes the row look ragged. Tap target is
              expanded vertically the same way Chip does it. It also wears
              Chip's own unselected skin, because a `bg-ink` slab was the only
              near-black object in light mode and out-shouted the selected
              game chip beside it. Not there while the sheet is up: with it
              up the chips are the sheet's, and a new game started under it
              was a tap meant for a chip (ADR-207). */}
          {!showSheet && (
          <button
            type="button"
            onClick={() => void handleAddGame()}
            disabled={!canAddGame}
            aria-label={t`New game`}
            title={t`New game`}
            className={`relative inline-flex h-9 w-11 shrink-0 items-center justify-center rounded-full border border-edge-strong bg-surface text-accent hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50 ${TAP_TARGET_44}`}
          >
            <Plus size={16} aria-hidden="true" />
          </button>
          )}
        </div>


        {error && (
          <ErrorBanner className="mt-3">{error}</ErrorBanner>
        )}

        {/* Gated on a finished game in THIS session, not on the session count
            alone. A night that has just been created is already one session
            "behind", and asking someone to back up before they have thrown a
            ball is how a prompt teaches itself to be ignored (ADR-068). */}
        {saveCopyUrgency !== "none" && finalScores.length > 0 && !saveCopyHidden && (
          <SaveCopyPrompt
            urgency={saveCopyUrgency}
            onLater={handleSaveCopyLater}
            onDismiss={() => setSaveCopyHidden(true)}
          />
        )}

        {/* Not a warning: accent, not amber. Nothing is at risk here, the app
            is only offering. */}
        {offerShare && (
          <div className="mt-3 flex items-center gap-3 rounded-lg border border-accent-soft bg-accent-soft p-3">
            <p className="flex-1 text-sm font-semibold text-accent">
              {t`Game ${{ gameNumber: activeGame.game_number }} is in the books. Share the session?`}
            </p>
            <button
              type="button"
              onClick={() => answerShare("share")}
              className={`relative shrink-0 text-xs font-bold text-accent underline hover:no-underline ${TAP_TARGET_44}`}
            >
              {t`Share`}
            </button>
            {/* Named, not just "Dismiss": the line-capture prompt below it also has a
                dismiss, and two identical labels on one screen leave a screen
                reader user with no way to tell them apart. */}
            <IconButton label={t`Dismiss share offer`} onClick={() => answerShare("dismiss")} className="shrink-0">
              <X size={16} aria-hidden="true" />
            </IconButton>
          </div>
        )}
      </section>

      <ActiveGameScorer
        gameKey={activeGame.id}
        initialFrames={(activeGame as Game & { frames: Frame[] }).frames}
        laneSeeds={laneSeeds}
        lanePatterns={lanePatterns}
        mode="session"
        game={activeGame}
        focusFrame={focusFrame}
        onFrameComplete={handleFrameComplete}
        onGameComplete={() => {
          justFinishedGameId = activeGame.id ?? null;
          setFinishedHere(justFinishedGameId);
        }}
        onUndoShot={handleUndoShot}
        onEditLanes={() => setShowLaneEditor(true)}
        onOpenArsenal={onOpenArsenal}
        renderTracer={(p: TracerProps) => (
          <Suspense fallback={null}>
            <ShotTracerView handedness={handedness} history="layer" spare={p.spare} onUse={p.onUse} onBack={p.onBack} />
          </Suspense>
        )}
      />


      {showSheet && (
        <SessionLanePanel
          summary={sessionDetails}
          currentGameId={activeGame.id}
          top={sheetTop}
          tab={sheetTab}
          onTabChange={setSheetTab}
          selection={panelSelection}
          onSelectionChange={setPanelSelection}
          highlightBallId={landingBallId}
          onSelectFrame={(gameId, frameNumber, shotIndex) => {
            setActiveGameId(gameId);
            setFocusFrame((prev) => ({ frameNumber, shotIndex, token: (prev?.token ?? 0) + 1 }));
            setShowSheet(false);
          }}
          onClose={() => setShowSheet(false)}
          active={!shareOpen && !showEdit}
          leaving={leaving}
        />
      )}

      {/* Portalled to the body, like the sheet, and above it: a dialog inside
          the pushed screen shares that screen's stacking context, and painted
          under the sheet whatever its z-index. Share and edit open over the
          sheet and leave it where it was. */}
      {createPortal(
        <ShareCardDialog
          open={shareOpen}
          card={shareCard}
          onClose={() => setShareOpen(false)}
        />,
        document.body
      )}

      {createPortal(<SessionFormDialog
        open={showEdit}
        title={t`Edit session`}
        submitLabel={t`Save`}
        initial={{
          alley_name: sessionDetails.session.alley_name,
          date: sessionDetails.session.date,
          description: sessionDetails.session.description,
          oil_pattern_id: sessionDetails.session.oil_pattern_id,
          general_notes: sessionDetails.session.general_notes
        }}
        onSubmit={handleSaveEdit}
        onCancel={() => setShowEdit(false)}
        active={confirmDeleteGame === null && !confirmDeleteSession}
      >
        {/* Deleting sits with what it deletes, in the session's own editor,
            rather than behind a long press on a chip or a History row: a hold
            is a gesture nobody finds, and the one found by accident (ADR-184). */}
        <section className="mt-6 border-t border-edge pt-4" aria-label={t`Games`}>
          <h3 className={GROUP_HEADING}>{t`Games`}</h3>
          <ul className="mt-1 divide-y divide-edge">
            {games.map((g) => {
              const frames = (g as Game & { frames: Frame[] }).frames;
              const score = g.final_score ?? (frames.length > 0 ? `${calculateGameScore(frames).total}+` : null);
              return (
                <li key={g.id} className="flex items-center gap-2 py-1">
                  <span className="flex-1 text-sm text-ink">
                    {t`Game ${{ gameNumber: g.game_number }}`}
                    {score != null && <span className="text-ink-secondary"> · {score}</span>}
                  </span>
                  <IconButton
                    label={t`Delete game ${{ gameNumber: g.game_number }}`}
                    variant="danger"
                    onClick={() => g.id != null && setConfirmDeleteGame(g.id)}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </IconButton>
                </li>
              );
            })}
          </ul>
        </section>
        <Button variant="danger-ghost" onClick={() => setConfirmDeleteSession(true)} className="mt-4 w-full">
          <Trash2 size={16} aria-hidden="true" />
          {t`Delete session`}
        </Button>
      </SessionFormDialog>, document.body)}

      {/* Over the editor, so portalled beside it. */}
      {createPortal(
        <>
          <ConfirmDialog
            open={confirmDeleteGame != null}
            title={t`Delete this game?`}
            message={deleteGameMessage}
            onConfirm={handleDeleteGame}
            onCancel={() => setConfirmDeleteGame(null)}
          />
          <ConfirmDialog
            open={confirmDeleteSession}
            title={t`Delete this session?`}
            message={deleteSessionMessage}
            onConfirm={handleDeleteSession}
            onCancel={() => setConfirmDeleteSession(false)}
          />
        </>,
        document.body
      )}

      {/* Lanes save as you type, so the sheet carries a close and no commit. */}
      {showLaneEditor && (
        <FormSheet
          title={t`Game ${{ gameNumber: activeGame?.game_number ?? 1 }} lanes`}
          onClose={() => setShowLaneEditor(false)}
        >
            <p className="text-xs text-ink-secondary">
              {t`Sets the pair for this game only.`}
            </p>

            <span className={`mt-4 block ${GROUP_HEADING}`}>{t`Lane pair`}</span>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                value={laneA}
                onChange={(e) => setLaneA(e.target.value.replace(/\D/g, ""))}
                onBlur={() => saveLanes()}
                inputMode="numeric"
                aria-label={t`First lane`}
                placeholder="12"
                className={`${FIELD} h-11 w-16 text-center`}
              />
              <span aria-hidden="true" className="text-ink-secondary">/</span>
              <input
                value={laneB}
                onChange={(e) => setLaneB(e.target.value.replace(/\D/g, ""))}
                onBlur={() => saveLanes()}
                inputMode="numeric"
                aria-label={t`Second lane`}
                placeholder="13"
                className={`${FIELD} h-11 w-16 text-center`}
              />
            </div>

            {laneA.trim() && laneB.trim() && (
              <div className="mt-4">
                {/* Named for the game being changed: the same dialog is opened
                    from every game, and the fix is usually to one of them. */}
                <span className={`block ${GROUP_HEADING}`}>
                  {t`Game ${{ gameNumber: activeGame?.game_number ?? 1 }}, frame 1 starts on`}
                </span>
                <div className="mt-1.5 flex items-center gap-2">
                  {(["A", "B"] as const).map((side) => {
                    const lane = side === "A" ? laneA.trim() : laneB.trim();
                    return (
                      <Chip
                        key={side}
                        selected={startSide === side}
                        onClick={() => { setStartSide(side); void saveLanes(side); }}
                      >
                        {lane}
                      </Chip>
                    );
                  })}
                </div>
              </div>
            )}

            {laneError && <ErrorBanner className="mt-2">{laneError}</ErrorBanner>}

            {/* A lane on a different pattern from the session's (ADR-278).
                Blank is the session's, so the usual night is left alone. */}
            <span className={`mt-4 block ${GROUP_HEADING}`}>{t`Oil pattern`}</span>
            <div className="mt-1.5 space-y-2">
              {laneSlots.map(({ slot, label }) => {
                const override = activeGame.lane_pattern_ids?.[slot] ?? undefined;
                const chosen = override == null ? undefined : patternNameById(override);
                return (
                  <div key={slot} className="flex items-center gap-2">
                    {label && (
                      <span className="w-16 shrink-0 text-sm text-ink-secondary">{label}</span>
                    )}
                    <div className="min-w-0 flex-1">
                      <ChoiceInput
                        id={`lane-pattern-${slot}`}
                        value={chosen ?? ""}
                        onChange={(name) => void saveLanePattern(slot, name)}
                        options={laneOptions}
                        placeholder={
                          sessionPatternName
                            ? t`Session's: ${{ pattern: sessionPatternName }}`
                            : t`Session's: none`
                        }
                        ariaLabel={label ? t`Oil pattern on lane ${{ lane: label }}` : t`Oil pattern for this game`}
                        clearLabel={t`Back to the session's pattern`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-ink-secondary">
              {t`Pick one only where a lane is on a different pattern from the session's. The next game starts with the same.`}
            </p>
        </FormSheet>
      )}
    </div>
    </OilPatternContext.Provider>
  );

  if (mode === "tab") return body;
  // "Session" until the session is read, which is a frame, rather than an
  // empty bar.
  return (
    <PushScreen
      history="route"
      title={sessionDetails ? alleyLabel(sessionDetails.session.alley_name) : t`Session`}
      heading={sessionHeading}
      bar={sessionBar}
      onBack={onBack}
      // The sheet is portalled out of the screen, so it is told to go with it.
      onLeave={() => setLeaving(true)}
      active={
        !showSheet && !shareOpen && !showEdit && !showLaneEditor && confirmDeleteGame === null
      }
    >
      {body}
    </PushScreen>
  );
}

/**
 * Scroll the session header back into view inside whatever scrolls it, when it
 * has gone up under the top. Its own container rather than `scrollIntoView`,
 * which also scrolls the document and is how the viewport bug starts
 * (docs/VIEWPORT-BUG.md).
 */
function revealHeader(header: HTMLElement | null, flush = false) {
  const scroller = scrollerOf(header);
  if (!header || !scroller) return;
  // Measured from under the bar, which is the scroller's top padding, since
  // the bar floats over the scroller's top. `flush` brings the header up to
  // there even when it is lower down, to scroll a large title above it away.
  const top = scroller.getBoundingClientRect().top + (parseFloat(getComputedStyle(scroller).paddingTop) || 0);
  const above = header.getBoundingClientRect().top - top;
  if (above < 0 || (flush && above > 0)) scroller.scrollTop += above;
}

/** The nearest box that scrolls the session header: the push's scroller, or
 *  `<main>` on the Score tab. */
function scrollerOf(header: HTMLElement | null): HTMLElement | null {
  let scroller = header?.parentElement ?? null;
  while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) {
    scroller = scroller.parentElement;
  }
  return scroller;
}
