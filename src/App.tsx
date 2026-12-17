import { i18n } from "@lingui/core";
import { watchKeyboardInsets } from "./lib/keyboardInset";
import type { MessageDescriptor } from "@lingui/core";
import { msg, t } from "@lingui/core/macro";
import {
  BarChart3,
  History,
  Home,
  Settings,
  type LucideIcon
} from "lucide-react";
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore
} from "react";
import { DashboardView } from "./views/DashboardView";
import { NoSessionView } from "./views/NoSessionView";
import { FirstRun } from "./components/FirstRun";
import { ActiveSessionView } from "./views/ActiveSessionView";
import { HistoryView } from "./views/HistoryView";
// Eager, unlike the other pushed screens: its field has to focus inside the
// tap that opened it, or iOS keeps the keyboard down (ADR-247).
import { SearchView } from "./views/SearchView";
import type { SearchTarget, SessionFacet } from "./lib/search";
import { rememberScroll, restoreScroll, setRemembered } from "./lib/viewMemory";
import { localDateKey } from "./lib/dates";
import { PinIcon } from "./components/icons";
import { useBoot } from "./views/useBoot";
import { setUpdateSafe } from "./lib/swUpdate";
import {
  addGameToSession,
  createSession,
  getDriftModel,
  getResumableForSession,
  deleteSessionIfEmpty,
  getResumableToday,
  setDriftModel as persistDriftModel,
  setHandedness as persistHandedness,
  setLiveActivityProOpen,
  type ResumableGame
} from "./services/bowlingRepository";
import { reportSessionStarted } from "./services/usageReporter";
import { keepArsenalPhotos, warmArsenalImages } from "./services/ballImageCache";
import { syncCatalogForArsenal } from "./services/ballCatalogRepository";
import type { NewSessionFormValues } from "./components/SessionForm";
import { HandednessContext } from "./lib/handednessContext";
import { ProAccessContext, ProStoreContext } from "./lib/useProAccess";
import { ProOfferContext } from "./lib/proOffer";
import { useAppliedPalette } from "./lib/palette";
import { appProAccess } from "./lib/pro";
import { useProStore } from "./lib/proStore";
import { DriftModelContext } from "./lib/driftModelContext";
import { DEFAULT_DRIFT_MODEL, type DriftModel } from "./lib/driftModel";
import type { Handedness, LineSpec } from "./types/bowling";
import { decodeLineParams } from "./lib/lineShare";
import { LaneVisualizerLazy } from "./components/LaneVisualizerLazy";
import { OverlayLoading } from "./components/OverlayLoading";
import { UpdateToast } from "./components/UpdateToast";
import { shouldResetScroll } from "./lib/viewportScroll";
import { listenForStatusTap } from "./lib/statusTap";
import { navReducer, type AppView, type Overlay } from "./lib/appNavigation";
import { markLanesPrompted } from "./lib/lanePrompt";
import { initialNavFromHash } from "./lib/appRoute";
import { useHistoryRoute } from "./lib/useHistoryRoute";
import { useNativeBackSwipe } from "./lib/backGesture";
import { isIOSApp } from "./lib/platform";
import { useNativeTabBar } from "./lib/nativeTabBar";
import { GetTheAppBar } from "./components/GetTheAppBar";
import { getTheAppOffer } from "./lib/getTheAppOffer";
import { getOpenSheets, subscribeSheets } from "./lib/sheetBackStack";

// Pushed screens, loaded when pushed: the catalog carries the whole ball list
// UI and the arsenal its editor, and neither is on the path to scoring a game.
/**
 * Stats and Settings are whole screens that a bowler reaches after the core
 * loop, and neither shares much with it, so they leave the first-paint bundle.
 * Dashboard, Active, History and the first run stay eager: they are the loop,
 * they share most of their code, and one of them is what the app paints first.
 */
const StatsView = lazy(() => import("./views/StatsView").then((m) => ({ default: m.StatsView })));
const SettingsView = lazy(() =>
  import("./views/SettingsView").then((m) => ({ default: m.SettingsView }))
);

const ArsenalView = lazy(() => import("./views/ArsenalView").then((m) => ({ default: m.ArsenalView })));
const CatalogView = lazy(() => import("./views/CatalogView").then((m) => ({ default: m.CatalogView })));
const LaneNotesView = lazy(() => import("./views/LaneNotesView").then((m) => ({ default: m.LaneNotesView })));
const OilPatternsView = lazy(() => import("./views/OilPatternsView").then((m) => ({ default: m.OilPatternsView })));
const BackupRestoreView = lazy(() =>
  import("./views/BackupRestoreView").then((m) => ({ default: m.BackupRestoreView }))
);
const SpareLinesView = lazy(() =>
  import("./views/SpareLinesView").then((m) => ({ default: m.SpareLinesView }))
);
const OpenFramesView = lazy(() =>
  import("./views/OpenFramesView").then((m) => ({ default: m.OpenFramesView }))
);
const GameTrendView = lazy(() =>
  import("./views/GameTrendView").then((m) => ({ default: m.GameTrendView }))
);
const GuidesView = lazy(() => import("./views/GuidesView").then((m) => ({ default: m.GuidesView })));
// Lazy like its siblings: the diagram and its geometry are a chunk nobody who
// never opens the lab should download.
const LayoutLabView = lazy(() =>
  import("./views/LayoutLabView").then((m) => ({ default: m.LayoutLabView }))
);
const GamePlanView = lazy(() =>
  import("./views/GamePlanView").then((m) => ({ default: m.GamePlanView }))
);
const ProOfferView = lazy(() =>
  import("./views/ProOfferView").then((m) => ({ default: m.ProOfferView }))
);

/**
 * The two screens that are heaviest to open cold, fetched once the app has
 * painted and settled. They are still not in the first-paint bundle, so a
 * cold start costs nothing more, but by the time a bowler taps Layouts or the
 * line visualizer the code is already here and the tap opens straight onto it.
 */
function prefetchHeavyScreens() {
  const fetchThem = () => {
    void import("./views/LayoutLabView");
    void import("./components/LaneVisualizer");
    // Not a screen, but the same bargain: the arsenal's photos, so no screen
    // that pictures a ball has to wait on the network for one. The catalog
    // syncs first when the arsenal has a linked ball, which points each one at
    // its catalog photo today (ADR-143), so the warm-up fetches current files.
    // The store app keeps them on the phone's disk instead (ADR-218).
    void syncCatalogForArsenal()
      .catch(() => false)
      .then(() => Promise.all([warmArsenalImages(), keepArsenalPhotos()]));
  };
  window.setTimeout(fetchThem, 3000);
}

type NavItem = {
  view: AppView;
  /** A descriptor, not a string: the list is built at import, before the
   *  language is chosen, and is read in render (docs/I18N.md). */
  label: MessageDescriptor;
  icon: LucideIcon;
};

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { view: "dashboard", label: msg({ message: "Home", comment: "Tab name: the first screen, a summary of your bowling" }), icon: Home },
  // "Score", not "Active": the tab is named for what you do there, and
  // "Active" named a state the tab is usually not in (ADR-115).
  { view: "active", label: msg({ message: "Score", comment: "Tab name, a verb: where you score a game as you bowl it" }), icon: PinIcon },
  { view: "history", label: msg({ message: "History", comment: "Tab name: the list of past sessions" }), icon: History },
  { view: "stats", label: msg({ message: "Stats", comment: "Tab name: averages and rates, short for statistics" }), icon: BarChart3 },
  { view: "settings", label: msg({ message: "Settings", comment: "Tab name" }), icon: Settings }
];

const MOBILE_NAV_ITEMS = NAV_ITEMS;

/** The same tabs for the phone's own bar, which picks each one's symbol (ADR-161). */
let nativeTabItems: { id: AppView; title: string }[] | null = null;
function nativeTabItemsOnce() {
  // Built on first use, after the language is chosen, and kept: the phone's
  // bar is handed this same list on every render.
  nativeTabItems ??= NAV_ITEMS.map(({ view, label }) => ({ id: view, title: i18n._(label) }));
  return nativeTabItems;
}

/** How long after leaving the Score tab an empty session is checked (ADR-116):
 *  long enough for the scorer's unmount flush of a tapped-in shot to land. */
const EMPTY_SESSION_GRACE_MS = 600;

/** The page's query string, guarded for a render with no window behind it.
 *  Shared content rides there rather than in the hash (`lib/lineShare.ts`). */
function currentSearch(): string {
  if (typeof window === "undefined") return "";
  return window.location.search;
}

// Read once, before the router normalises the hash: was the app opened at a
// particular screen, or just opened?
const launchedWithRoute = (() => {
  const hash = window.location.hash;
  return hash !== "" && hash !== "#" && hash !== "#/" && hash !== "#/home";
})();


/** Tabs whose screen is its own scroller rather than `<main>`: each pads that
 *  scroller's end by `--tab-clear` (ADR-171). */
const SELF_SCROLLING_VIEWS: readonly AppView[] = ["history", "stats", "settings"];

function App() {
  // Every "where am I" question (tab, session, Settings section, overlay
  // stack) is answered by one reducer, so the rules between them are readable
  // and testable in `lib/appNavigation.ts` rather than spread across handlers.
  const [nav, dispatch] = useReducer(navReducer, window.location.hash, initialNavFromHash);
  const {
    view,
    activeSessionId,
    openSessionStats,
    openSessionGameId,
    openSessionBallId,
    settingsSection,
    overlays
  } = nav;
  // Back is the browser's: see the note in useHistoryRoute for why every path
  // routes through it rather than dispatching a pop directly.
  const goBack = useHistoryRoute(nav, dispatch);
  useNativeBackSwipe();
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [startError, setStartError] = useState("");
  // The stored answer comes from the boot gate; this only holds the one the
  // user just gave, which is on screen before the write lands.
  const [chosenHandedness, setChosenHandedness] = useState<Handedness | null>(null);
  const [driftModel, setDriftModelState] = useState<DriftModel>(DEFAULT_DRIFT_MODEL);
  const [resumable, setResumable] = useState<ResumableGame | null>(null);
  // A line someone sent, read once at first render for the same reason the
  // layout lab reads its own link there: the sandbox should open on the line,
  // never on a flash of the default one before it arrives (ADR-110).
  // Pro, as this copy offers it: the purchase in the iOS app, the web's answer
  // anywhere else (ADR-154, ADR-158). Provided below to every locked card.
  const proStore = useProStore();
  const pro = useMemo(() => appProAccess(proStore), [proStore]);
  // The free web app offers the iPhone app on every tab (ADR-280).
  const appOffer = useMemo(() => getTheAppOffer(pro, typeof navigator === "undefined" ? "" : navigator.userAgent), [pro]);
  useAppliedPalette(!pro.locked);
  // The Live Activity is Pro (ADR-244), and what starts one runs outside
  // React: told before any effect, so the launch's tidy already knows.
  useLayoutEffect(() => setLiveActivityProOpen(!pro.locked), [pro.locked]);
  const [sharedLine] = useState(() => decodeLineParams(currentSearch()));
  // A realistic strike line; auto-hooks to the pocket (ADR-024), no seeded breakpoint.
  const [sandboxLine, setSandboxLine] = useState<LineSpec | undefined>(
    sharedLine?.line ?? { laydown: 20, target: 15, breakpoint: 8 }
  );
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Each tab is remounted on switch (the `key` on <main> below), so its scroll
  // offset is parked on the way out and put back before the next paint.
  const mainRef = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (!mainRef.current) return;
    return restoreScroll(mainRef.current, `view:${view}`);
  }, [view]);

  // Pushed screens (PushScreen owns each one's Escape / focus trap / drag-back);
  // these only maintain the stack.
  const pushOverlay = useCallback((overlay: Overlay) => dispatch({ type: "pushOverlay", overlay }), []);
  const popOverlay = useCallback(() => goBack({ type: "popOverlay" }), [goBack]);
  // The Pro page, which every locked card, the Home banner and Settings open
  // before anything charges (ADR-164).
  const openProOffer = useCallback(() => pushOverlay("pro"), [pushOverlay]);

  // Once, after the first paint (see prefetchHeavyScreens).
  useEffect(() => {
    prefetchHeavyScreens();
  }, []);

  // The on-screen keyboard resizes the (standalone) webview, which would shove
  // the bottom nav up to float above the keyboard. Instead we hide the nav
  // while a text field is focused, letting the scrollable <main> take the full
  // height and reveal the field; the nav reappears on blur. Tracking focus (not
  // viewport size) avoids the resize getting "stuck" after the keyboard closes.
  useEffect(() => {
    const isTextField = (el: Element | null) =>
      !!el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT");
    const onFocusIn = (e: FocusEvent) => {
      if (isTextField(e.target as Element)) setKeyboardOpen(true);
    };
    const onFocusOut = () => {
      // Defer so focus moving between fields doesn't flicker the nav.
      setTimeout(() => {
        if (!isTextField(document.activeElement)) setKeyboardOpen(false);
      }, 50);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  // Rotation recovery lives entirely in CSS: the shell is `fixed inset-0`, so
  // the browser resolves its box against the live viewport at paint time. No
  // measured pixel height, no `dvh`, nothing for iOS to hand back stale, which
  // is what five earlier attempts all foundered on. See `docs/VIEWPORT-BUG.md`
  // before reintroducing any JS viewport measurement here.
  //
  // That fixed the painting but not the *tapping*: after a rotation round-trip
  // iOS left the document scrolled (measured: 62px, ≈ the safe-area top inset).
  // The fixed shell keeps painting against the visual viewport while taps
  // resolve in layout space, so every touch target sat displaced by exactly
  // that offset until relaunch. Since this app never legitimately scrolls the
  // document, any non-zero offset is spurious, clamp it back to zero.
  useEffect(() => {
    const isTextField = (el: Element | null) =>
      !!el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT");
    const reset = () => {
      const offset = window.scrollY || document.scrollingElement?.scrollTop || 0;
      if (!shouldResetScroll(offset, isTextField(document.activeElement))) return;
      window.scrollTo(0, 0);
      if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    };
    const onOrientation = () => {
      // Twice: once for the flip, once after the rotation animation settles.
      setTimeout(reset, 50);
      setTimeout(reset, 500);
    };
    // Listening to scroll as well makes this self-healing rather than
    // rotation-specific, whatever knocks the document off zero, it comes back.
    window.addEventListener("orientationchange", onOrientation);
    window.addEventListener("scroll", reset, { passive: true });
    window.visualViewport?.addEventListener("scroll", reset);
    window.addEventListener("pageshow", reset);
    document.addEventListener("visibilitychange", reset);
    reset();
    return () => {
      window.removeEventListener("orientationchange", onOrientation);
      window.removeEventListener("scroll", reset);
      window.visualViewport?.removeEventListener("scroll", reset);
      window.removeEventListener("pageshow", reset);
      document.removeEventListener("visibilitychange", reset);
    };
  }, []);

  // A tap on the status bar scrolls the list in view to its top (statusTap.ts).
  useEffect(() => listenForStatusTap(), []);

  // Best-effort: ask the browser to make our storage persistent so it's
  // less likely to be evicted (Safari especially). Fire-and-forget; the
  // result is surfaced in Settings → Backup & restore, not here.
  useEffect(() => {
    if (navigator.storage?.persist) {
      navigator.storage
        .persisted()
        .then((already) => already || navigator.storage.persist())
        .catch(() => {});
    }
  }, []);

  // Where a waiting update may apply itself. Every shot is already persisted
  // and the session id is in the hash, so the only place a reload costs
  // anything is mid-entry: the Active tab, a keyboard up, a session being
  // started. Everywhere else the update lands with nothing to notice.
  useEffect(() => {
    setUpdateSafe(view !== "active" && !keyboardOpen && !isStartingSession);
  }, [view, keyboardOpen, isStartingSession]);

  // One gate rather than three mount effects, so the shell never paints an
  // empty Dashboard, then a welcome over it, then the real data (useBoot).
  const boot = useBoot(launchedWithRoute, activeSessionId);

  // In the iPhone app the tab bar is the phone's own (ADR-161). It steps aside
  // while anything covers it: a pushed screen, the line visualizer, a sheet or
  // dialog, or the keyboard. Elsewhere, or if the app has no such bar, the page
  // draws its own below.
  const openSheets = useSyncExternalStore(subscribeSheets, getOpenSheets, getOpenSheets);
  // First run owns the whole viewport, and the phone's bar sits above the page,
  // so it has to step aside too or it floats over the welcome.
  const firstRunShowing = boot.handednessKnown && (chosenHandedness ?? boot.handedness) === null;
  const nativeTabs = useNativeTabBar({
    enabled: boot.booted && isIOSApp(),
    items: nativeTabItemsOnce(),
    active: view,
    hidden: firstRunShowing || keyboardOpen || overlays.length > 0 || openSheets.length > 0,
    onSelect: (id) => dispatch({ type: "goTo", view: id as AppView })
  });
  const nativeTabBar = nativeTabs.status !== "failed";

  const handedness = chosenHandedness ?? boot.handedness;
  const hasSavedData = boot.hasSavedData;

  // If today has an unfinished game, jump straight into it. Not when the URL
  // already named a screen: a reload or a shared link asked for somewhere
  // specific, and that beats the convenience jump.
  useEffect(() => {
    if (boot.resumable) {
      dispatch({ type: "resumeAvailable", sessionId: boot.resumable.sessionId });
    }
  }, [boot.resumable]);

  // The home "resume" widget reflects (and jumps to) the currently active
  // session, whichever session is loaded in the Active tab. Falls back to
  // today's unfinished game when nothing is active. Refreshes on view change so
  // the game number stays current.
  const refreshResumable = useCallback(() => {
    if (activeSessionId != null) {
      getResumableForSession(activeSessionId)
        .then((r) => (r ? r : getResumableToday()))
        .then(setResumable)
        .catch(() => {});
    } else {
      getResumableToday().then(setResumable).catch(() => {});
    }
  }, [activeSessionId]);

  useEffect(() => {
    refreshResumable();
  }, [refreshResumable, view]);

  // Leaving the Score tab with nothing entered (no alley, description,
  // pattern, notes, lanes or a single shot) means the session was not wanted,
  // so it is deleted rather than left as an empty row in History (ADR-116).
  // Late by a beat: leaving also flushes a live shot the bowler tapped in but
  // did not commit, and that shot is input, so it gets to land first.
  // Read when the timer fires rather than captured, so moving on to a third tab
  // inside the grace still deletes, and coming straight back does not.
  const currentView = useRef(view);
  const previousView = useRef(view);
  useEffect(() => {
    currentView.current = view;
    const left = previousView.current === "active" && view !== "active";
    previousView.current = view;
    if (!left || activeSessionId == null) return;
    const sessionId = activeSessionId;
    window.setTimeout(() => {
      if (currentView.current === "active") return;
      deleteSessionIfEmpty(sessionId)
        .then((deleted) => {
          if (deleted) dispatch({ type: "sessionDeleted", sessionId });
        })
        .catch(() => {});
    }, EMPTY_SESSION_GRACE_MS);
  }, [view, activeSessionId]);

  // A session deleted from its own editor, pushed over a list, may be the
  // active one or the one the resume pill offers: drop it from navigation and
  // re-read what can be resumed.
  function handleSessionDeleted(sessionId: number) {
    dispatch({ type: "sessionDeleted", sessionId });
    refreshResumable();
  }

  useEffect(() => {
    getDriftModel().then(setDriftModelState).catch(() => {});
  }, []);

  async function chooseHandedness(value: Handedness) {
    setChosenHandedness(value);
    try {
      await persistHandedness(value);
    } catch {
      // best-effort; UI already reflects the choice
    }
  }

  function updateDriftModel(next: DriftModel) {
    setDriftModelState(next);
    void persistDriftModel(next).catch(() => {});
  }


  const goTo = (view: AppView) => dispatch({ type: "goTo", view });

  // Jump straight into a Settings section, skipping goTo's reset to the menu.
  // The dashboard's shortcuts push over the tab the user is on (see `Overlay`),
  // so the only jump straight to a Settings section is Settings' own menu.
  const goToBackup = () => pushOverlay("backup");

  // The web app's keyboard is drawn over the page (Safari does so whatever
  // the viewport's interactive-widget asks), so a sheet fixed to the bottom
  // stayed behind it with the field that was tapped. `--keyboard-inset` is how
  // much it covers while a field has focus, and what floats over the shell
  // (sheets, the lane panel, a dialog) moves up by it; the field is then
  // scrolled into the strip that shows, by as little as it takes (ADR-255).
  // In the apps the web view shrinks for the keyboard instead, and the inset
  // is zero.
  useEffect(() => watchKeyboardInsets(), []);

  async function handleStartSession(values: NewSessionFormValues, { askLanes = true } = {}) {
    setIsStartingSession(true);
    setStartError("");

    try {
      const sessionId = await createSession({
        alley_name: values.alley_name,
        description: values.description,
        date: values.date,
        oil_pattern_id: values.oil_pattern_id,
        general_notes: values.general_notes
      });

      const gameId = await addGameToSession(sessionId, {
        game_number: 1,
        lanes: values.lanes,
        start_lane: values.start_lane,
        lane_number: values.lanes[0]
      });
      if (!askLanes) markLanesPrompted(gameId);
      void reportSessionStarted();

      dispatch({ type: "openSession", sessionId });
    } catch (error) {
      setStartError(
        error instanceof Error ? error.message : t`Unable to start session.`
      );
    } finally {
      setIsStartingSession(false);
    }
  }

  /**
   * Straight to the pin deck, with nothing filled in (ADR-080). The whole form
   * is a set of details about a session, and every one of them can be added
   * afterwards from the same form; making a first-time bowler name an alley to
   * see the one screen worth seeing put a wall in front of the app. The lanes
   * are a detail too, so their sheet does not open over the deck either.
   */
  function handleScoreNow() {
    return handleStartSession(
      { alley_name: "", date: localDateKey(), lanes: [] },
      { askLanes: false }
    );
  }

  // `openStats` (a finished session) lands on the session page with the stats
  // sheet already up, there's no scoring left to do there.
  /**
   * Open a session from a list, as the thing it is.
   *
   * A session with a game still to finish is one you are bowling, so it loads
   * into the Active tab, which is the one place scoring happens. Any other
   * session is one you are reading, so it pushes over the list you opened it
   * from: back returns to the list, and the Active tab keeps whatever you were
   * actually bowling (ADR-084).
   *
   * The read decides, rather than the caller, because every caller is a list of
   * sessions and none of them knows which kind it is holding.
   */
  async function openSession(sessionId: number, openStats = false) {
    const resumable = await getResumableForSession(sessionId).catch(() => null);
    if (resumable) dispatch({ type: "openSession", sessionId, openStats });
    else dispatch({ type: "viewSession", sessionId, openStats });
  }

  /** Straight to one game of a session, from a stats drill-down. The ball goes
   *  too: the session sheet opens on that game with its shots lit up. */
  async function openSessionGame(sessionId: number, gameId: number, ballId?: number) {
    const resumable = await getResumableForSession(sessionId).catch(() => null);
    if (resumable) dispatch({ type: "openSession", sessionId, gameId, ballId });
    else dispatch({ type: "viewSession", sessionId, gameId, ballId });
  }

  /**
   * History, pushed, narrowed to one pattern, alley or event (ADR-247).
   *
   * The filter is History's own, shared with Stats (`useSessionFilters`), so
   * it is written whole: the one facet asked for, and everything else off, or
   * a lane or game left from earlier would narrow the answer to a question
   * nobody asked. The tab keeps it afterwards, as it keeps any filter.
   */
  function showSessions(facet: SessionFacet, value: string) {
    setRemembered("history:alley", facet === "alley" ? value : "");
    setRemembered("history:pattern", facet === "pattern" ? value : "");
    setRemembered("history:event", facet === "event" ? value : "");
    setRemembered<number | null>("history:game", null);
    setRemembered<string[]>("history:lanes", []);
    pushOverlay("history-push");
  }

  /** What a search result opens, pushed over the search so back returns to it. */
  function openSearchTarget(target: SearchTarget) {
    switch (target.kind) {
      case "pattern":
        return dispatch({ type: "openPattern", patternId: target.patternId });
      case "sessions":
        return showSessions(target.facet, target.value);
      case "arsenal-ball":
        return dispatch({ type: "openArsenalBall", ballId: target.ballId });
      case "catalog-ball":
        return dispatch({ type: "openCatalogBall", ballId: target.catalogId, push: true });
      case "guide":
        return dispatch({ type: "openGuide", guideId: target.guideId, push: true, term: target.term });
      case "screen":
        switch (target.screen) {
          case "line":
            return dispatch({ type: "openLineSandbox" });
          case "history":
            return pushOverlay("history-push");
          case "stats":
            return pushOverlay("stats-push");
          // A tab of its own with sections inside, so it is gone to, not
          // pushed: the search comes off with everything else on top.
          case "settings":
            return dispatch({ type: "goToSettingsSection", section: "menu" });
          default:
            return pushOverlay(target.screen);
        }
    }
  }

  // Thrown in render, not handled here: only AppErrorBoundary can tell a shell
  // older than its database from an ordinary crash.
  if (boot.error) throw boot.error;

  // Before the gate resolves the shell is one flat colour, which is the
  // background it would be painting anyway. A splash or a skeleton here would
  // be a flash on an installed device, which boots from precache.
  if (!boot.booted) {
    return (
      <div
        id="app-shell"
        className="fixed inset-0 flex flex-col overflow-hidden bg-surface-sunken text-ink"
      >
        <UpdateToast />
      </div>
    );
  }

  return (
    <ProAccessContext.Provider value={pro}>
    <ProStoreContext.Provider value={proStore}>
    <ProOfferContext.Provider value={openProOffer}>
    <HandednessContext.Provider value={handedness ?? "right"}>
    <DriftModelContext.Provider value={driftModel}>
    {/* `fixed inset-0` is load-bearing, not cosmetic, see the note above. */}
    <div
      id="app-shell"
      className="fixed inset-0 flex flex-col overflow-hidden bg-surface-sunken pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] text-ink"
      // How tall the tab bar is, for what has to clear it: the end of each
      // tab's scroll, and the floating action row. The bar floats over the
      // page, which runs behind it. The phone's own bar reports its height;
      // the page's is a 4.25rem capsule above the home indicator. Nothing
      // while the keyboard is up and the bar has gone. Held through a sheet or
      // a pushed screen, so nothing underneath moves while they cover it.
      style={
        {
          "--tab-bar-h": keyboardOpen
            ? "0px"
            : nativeTabBar
              ? `${nativeTabs.height}px`
              : appOffer
                ? "calc(7.75rem + max(env(safe-area-inset-bottom), 0.5rem))"
                : "calc(4.25rem + max(env(safe-area-inset-bottom), 0.5rem))"
        } as React.CSSProperties
      }
    >
      <header className="hidden shrink-0 border-b border-edge bg-surface sm:block">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-3 py-3 sm:px-6">
          {view === "dashboard" ? (
            <button
              type="button"
              onClick={() => goTo("dashboard")}
              className="text-base font-bold tracking-tight text-ink sm:text-lg"
            >
              Headpin
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-3">
            <nav className="hidden gap-1 sm:flex">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.view}
                  item={item}
                  active={view === item.view}
                  onClick={() => goTo(item.view)}
                />
              ))}
            </nav>
            {appOffer && <GetTheAppBar access={appOffer} wide />}
          </div>
        </div>
      </header>

      {/* Keyed on the view so each tab's content mounts fresh, which several
          screens rely on for their one-shot landing state. A tab switch does
          not animate: the tab bar is always on screen and the destination is
          already chosen, so travel only delays it (ADR-085). */}
      <main
        key={view}
        ref={mainRef}
        onScroll={(e) => rememberScroll(`view:${view}`, e.currentTarget.scrollTop)}
        // The safe-area top is padding inside the scroll rather than on the
        // shell, so a tab scrolls up under the status bar as an iOS screen
        // does, behind the scroll edge below (ADR-168).
        //
        // `--tab-clear` is how much of the screen's foot the tab bar covers:
        // its height on a phone, nothing on a wide screen where the bar is not
        // drawn. Whatever scrolls pads its end by it, so the last row can be
        // scrolled clear of the bar while every other row passes under it. A
        // tab that scrolls itself (History, Stats, Settings) pads its own
        // scroller: padding here as well shortened that scroller by the bar's
        // height, and the list stopped at a hard edge above it (ADR-171).
        className={`min-h-0 flex-1 overflow-y-auto overscroll-contain pt-[env(safe-area-inset-top)] ${
          // While a field has focus the tab bar is hidden and the keyboard
          // covers the foot instead, so the room kept for the bar is the
          // keyboard's: the last field can still be scrolled above it.
          keyboardOpen
            ? "[--tab-clear:var(--keyboard-inset,0px)]"
            : "[--tab-clear:var(--tab-bar-h)] sm:[--tab-clear:0px]"
        } ${
          // A tab that scrolls itself bounces in its own scroller instead.
          SELF_SCROLLING_VIEWS.includes(view) ? "" : "ios-bounce pb-[var(--tab-clear)]"
        }`}
      >
        <Suspense fallback={null}>
        {view === "dashboard" && (
          <DashboardView
            onStartSession={handleStartSession}
            isSubmitting={isStartingSession}
            error={startError}
            resumable={resumable}
            onResume={() => resumable && openSession(resumable.sessionId)}
            onOpenCatalog={() => pushOverlay("catalog")}
            onOpenLineVisualizer={() => dispatch({ type: "openLineSandbox" })}
            onOpenArsenal={() => pushOverlay("arsenal")}
            onOpenLaneNotes={() => pushOverlay("lanes")}
            onOpenOilPatterns={() => pushOverlay("oil-patterns")}
            onOpenSpareLines={() => pushOverlay("spares")}
            onOpenGuides={() => pushOverlay("guides")}
            onOpenLayoutLab={() => pushOverlay("layout-lab")}
            onOpenAlleyReport={() => pushOverlay("game-plan")}
            onOpenBackup={goToBackup}
            onOpenSearch={() => pushOverlay("search")}
          />
        )}
        {view === "active" && !activeSessionId && (
          <NoSessionView
            onStartSession={handleStartSession}
            onScoreNow={handleScoreNow}
            isSubmitting={isStartingSession}
            error={startError}
          />
        )}
        {view === "active" && activeSessionId && (
          <ActiveSessionView
            sessionId={activeSessionId}
            openStatsOnMount={openSessionStats}
            initialGameId={openSessionGameId ?? undefined}
            initialBallId={openSessionBallId ?? undefined}
            onGameOpened={() => dispatch({ type: "sessionGameOpened" })}
            // One-shot: without this the sheet would re-open on every remount
            // (tab switches remount this view).
            onStatsOpened={() => dispatch({ type: "statsOpened" })}
            onBack={() => goBack({ type: "leaveSession" })}
            onSessionDeleted={() =>
              activeSessionId != null && dispatch({ type: "sessionDeleted", sessionId: activeSessionId })
            }
            onOpenArsenal={() => pushOverlay("arsenal")}
          />
        )}
        {view === "history" && (
          <HistoryView
            onOpenSession={openSession}
            activeSessionId={activeSessionId}
          />
        )}
        {view === "stats" && (
          <StatsView
            onOpenSession={openSession}
            onOpenSessionGame={openSessionGame}
          />
        )}
        {view === "settings" && (
          <SettingsView
            section={settingsSection}
            // Leaving a section is a back; entering one is a navigation.
            onSectionChange={(section) =>
              section === "menu"
                ? goBack({ type: "goToSettingsSection", section: "menu" })
                : dispatch({ type: "goToSettingsSection", section })
            }
            handedness={handedness ?? "right"}
            onHandednessChange={chooseHandedness}
            driftModel={driftModel}
            onDriftModelChange={updateDriftModel}
            onOpenBackup={goToBackup}
            onOpenLineVisualizer={(patternId) => dispatch({ type: "openLineSandbox", patternId })}
            // Anything pushed over Settings covers a pattern sheet open in it.
            lineVisualizerOpen={overlays.length > 0}
            onShowPatternSessions={(name) => showSessions("pattern", name)}
            onOpenArsenal={() => pushOverlay("arsenal")}
            onOpenSpareLines={() => pushOverlay("spares")}
            onOpenLayoutLab={() => pushOverlay("layout-lab")}
            onOpenOilPatternsScreen={() => pushOverlay("oil-patterns")}
            onOpenCatalog={() => pushOverlay("catalog")}
            onOpenGuides={() => pushOverlay("guides")}
            onOpenLaneNotes={() => pushOverlay("lanes")}
          />
        )}
        </Suspense>
      </main>

      {/* The status bar's scroll edge: the clock and battery stay readable
          over a tab scrolled under them, and over an empty top it is the
          page's own color, so it shows nothing. Exactly the status bar's
          height: drawn half as tall again, it lay over the top of a tab's
          header and a Settings section's nav bar, and blurred their buttons
          into a haze (ADR-171). */}
      <div
        aria-hidden="true"
        className="scroll-edge pointer-events-none absolute inset-x-0 top-0 z-[5] h-[env(safe-area-inset-top)]"
      />

      {/* The page scrolls under the tab bar, the phone's or the page's own, and
          fades out a little as it passes beneath: the bars have no ground of
          their own, so the list shows through them as it does under a system
          bar (ADR-171). Not while the keyboard is up and the bar has gone. */}
      {!keyboardOpen && (
        <div
          aria-hidden="true"
          className="scroll-edge-bottom absolute inset-x-0 bottom-0 z-[5] h-[var(--tab-bar-h)] sm:hidden"
        />
      )}

      {/* A floating capsule with the active tab in a pill that slides between
          them, as iOS draws its tab bar. It floats over the tab, which scrolls
          behind it, fading a little under it, and the capsule is frosted over
          what passes beneath. The real Liquid Glass bends what is behind it, which
          needs UIKit, so the iPhone app draws the phone's own (ADR-161). The
          strip beside the capsule passes taps through to the page. */}
      {!nativeTabBar && (
      <nav className={`type-cap-dense pointer-events-none absolute inset-x-0 bottom-0 z-10 sm:hidden ${keyboardOpen ? "hidden" : ""}`}>
        <div className="pointer-events-auto relative px-3 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1">
          {/* The free web app's offer of the iPhone app, on every tab, with no
              close (ADR-280). `--tab-bar-h` counts it, so everything that
              clears the tab bar clears it too. */}
          {appOffer && (
            <div className="mb-2">
              <GetTheAppBar access={appOffer} />
            </div>
          )}
          <div className="relative grid grid-cols-5 rounded-full border border-edge/70 bg-surface/75 p-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_6px_20px_rgb(0_0_0/0.14)] backdrop-blur-xl backdrop-saturate-150">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/5)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
              style={{ transform: `translateX(${Math.max(0, MOBILE_NAV_ITEMS.findIndex((i) => i.view === view)) * 100}%)` }}
            >
              <span className="block h-full w-full rounded-full border border-edge/60 bg-ink/10 shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]" />
            </span>
            {MOBILE_NAV_ITEMS.map((item) => (
              <TabBarButton
                key={item.view}
                item={item}
                active={view === item.view}
                onClick={() => goTo(item.view)}
              />
            ))}
          </div>
        </div>
      </nav>
      )}

      {/* Overlay stack. Rendering in order is what layers them: equal z-index,
          so the later sibling paints on top, and popping reveals the one below
          rather than dropping back to the tab. */}
      {overlays.map((overlay, i) => (
        // One boundary to a screen, so one that is still loading shows its own
        // loading screen over the ones already open, instead of hiding them.
        <Suspense key={`${overlay}-${i}`} fallback={<OverlayLoading onBack={popOverlay} />}>
        {(() => {
        switch (overlay) {
          case "arsenal":
            return (
              <ArsenalView
                key={`arsenal-${i}`}
                onBack={popOverlay}
                initialBallId={nav.openArsenalBallId ?? undefined}
                // Pushed over the arsenal rather than replacing it, so back
                // returns to the list of balls the layout was opened from.
                onViewLayout={(seed) => dispatch({ type: "openLayoutLab", seed })}
                onOpenBallGraph={() => dispatch({ type: "openBallGraph" })}
              />
            );
          case "catalog":
            return (
              <CatalogView
                key={`catalog-${i}`}
                onBack={popOverlay}
                selectedBallId={nav.catalogBallId}
                ballTrail={nav.catalogBallTrail}
                onSelectBall={(ballId) => dispatch({ type: "openCatalogBall", ballId })}
                // A copy on a ball's page opens in the arsenal, pushed over
                // the catalog, so back returns to the ball (ADR-270).
                onOpenArsenalBall={(ballId) => dispatch({ type: "openArsenalBall", ballId })}
                initialSearch={nav.catalogSearch ?? undefined}
                openGraph={nav.catalogGraph}
              />
            );
          // Settings sections, pushed over the tab that opened them.
          case "lanes":
            return <LaneNotesView key={`lanes-${i}`} onBack={popOverlay} mode="overlay" />;
          case "oil-patterns":
            return (
              <OilPatternsView
                key={`oil-patterns-${i}`}
                onBack={popOverlay}
                mode="overlay"
                onOpenLineVisualizer={(patternId) => dispatch({ type: "openLineSandbox", patternId })}
                // Covered by whatever is pushed over it: the visualizer, or
                // History filtered to the pattern its sheet is showing.
                covered={i < overlays.length - 1}
                onShowSessions={(name) => showSessions("pattern", name)}
                initialPatternId={nav.openPatternId ?? undefined}
              />
            );
          case "backup":
            return <BackupRestoreView key={`backup-${i}`} onBack={popOverlay} mode="overlay" />;
          case "spares":
            return <SpareLinesView key={`spares-${i}`} onBack={popOverlay} />;
          case "guides":
            return (
              <GuidesView
                key={`guides-${i}`}
                onBack={popOverlay}
                openGuideId={nav.openGuideId}
                focusTerm={nav.openGuideTerm ?? undefined}
                onOpenGuide={(guideId) => dispatch({ type: "openGuide", guideId })}
              />
            );
          case "layout-lab":
            return (
              <LayoutLabView
                key={`layout-lab-${i}`}
                onBack={popOverlay}
                seed={nav.layoutSeed ?? undefined}
              />
            );
          // Stats drill-downs. They read the shared session filter themselves,
          // so there is nothing to thread through here.
          case "open-frames":
            return <OpenFramesView key={`open-frames-${i}`} onBack={popOverlay} />;
          case "game-trend":
            return <GameTrendView key={`game-trend-${i}`} onBack={popOverlay} />;
          // The Stats screen itself, pushed. Same component and the same
          // remembered filters as the tab, so the numbers a callout sent you to
          // are the numbers you land on.
          // A session you are reading, over the list you opened it from. The
          // Active tab is untouched underneath: it holds the session you are
          // bowling, if there is one (ADR-084).
          case "session":
            return nav.viewedSessionId == null ? null : (
              <ActiveSessionView
                key={`session-${i}-${nav.viewedSessionId}`}
                mode="push"
                sessionId={nav.viewedSessionId}
                openStatsOnMount={openSessionStats}
                initialGameId={openSessionGameId ?? undefined}
                initialBallId={openSessionBallId ?? undefined}
                onGameOpened={() => dispatch({ type: "sessionGameOpened" })}
                onStatsOpened={() => dispatch({ type: "statsOpened" })}
                onBack={popOverlay}
                onSessionDeleted={() =>
                  nav.viewedSessionId != null && handleSessionDeleted(nav.viewedSessionId)
                }
                onOpenArsenal={() => pushOverlay("arsenal")}
              />
            );
          case "stats-push":
            return (
              <StatsView
                key={`stats-push-${i}`}
                mode="push"
                onBack={popOverlay}
                onOpenSession={openSession}
                onOpenSessionGame={openSessionGame}
              />
            );
          case "history-push":
            return (
              <HistoryView
                key={`history-push-${i}`}
                mode="push"
                onBack={popOverlay}
                onOpenSession={openSession}
                activeSessionId={activeSessionId}
              />
            );
          case "search":
            return (
              <SearchView
                key={`search-${i}`}
                onClose={popOverlay}
                onOpen={openSearchTarget}
                onSearchCatalog={(query) => dispatch({ type: "openCatalogSearch", query })}
                active={i === overlays.length - 1}
              />
            );
          case "line":
            // A pushed screen like the rest (ADR-211): it slides in over the
            // screen that opened it, and back, the Pro page over it included,
            // goes through the same stack as every other push.
            return (
              <LaneVisualizerLazy
                key={`line-${i}`}
                presentation="push"
                title={t`Line sandbox`}
                line={sandboxLine}
                // Read-only without Pro: the line, shared or not, is drawn in
                // full and can be shared on, but not moved (ADR-154).
                onChange={pro.locked ? undefined : setSandboxLine}
                editLocked={pro.locked}
                // No shot behind this lane, so the hand is a question rather
                // than a fact, the same reason the sandbox picks its own
                // pattern (ADR-108).
                handSwitchable
                // A shared line opens as it was drawn: their hand, their
                // pattern, their leave if it was a spare (ADR-110).
                seedHand={sharedLine?.hand}
                seedPatternCatalogId={sharedLine?.patternCatalogId}
                seedPatternId={nav.lineSandboxPatternId ?? undefined}
                spare={sharedLine?.spare}
                leave={sharedLine?.leave}
                onClose={() => goBack({ type: "closeLineSandbox" })}
              />
            );
          case "pro":
            return <ProOfferView key={`pro-${i}`} onBack={popOverlay} />;
          case "game-plan":
            return (
              <GamePlanView
                key={`game-plan-${i}`}
                onBack={popOverlay}
                onStartScoring={() => void handleScoreNow()}
              />
            );
        }
        })()}
        </Suspense>
      ))}

      <UpdateToast />

      {/* The whole first run, not a dialog over an app the user has not seen
          yet. It owns the viewport until handedness exists, which a restore
          can also supply (ADR-072). */}
      {boot.handednessKnown && handedness === null && (
        <FirstRun onSelectHandedness={chooseHandedness} hasSavedData={hasSavedData} />
      )}
    </div>
    </DriftModelContext.Provider>
    </HandednessContext.Provider>
    </ProOfferContext.Provider>
    </ProStoreContext.Provider>
    </ProAccessContext.Provider>
  );
}

interface NavItemProps {
  item: NavItem;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function NavLink({ item, active, disabled, onClick }: NavItemProps) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? "bg-accent-fill text-accent-on-fill"
          : "text-ink-strong hover:bg-surface-muted"
      }`}
    >
      <Icon size={16} aria-hidden="true" />
      {i18n._(item.label)}
    </button>
  );
}

function TabBarButton({ item, active, disabled, onClick }: NavItemProps) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      disabled={disabled}
      // The label holds its base size (`type-cap-fixed`), as the iPhone's own
      // tab bar does at every Dynamic Type size: five labels share the width
      // of the phone, and even the dense cap of 1.2x ran "Estadísticas" past
      // its fifth.
      className={`type-cap-fixed relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-caption-2 disabled:cursor-not-allowed disabled:opacity-40 ${
        active ? "font-bold text-accent" : "font-medium text-ink-secondary"
      }`}
    >
      <Icon size={20} aria-hidden="true" />
      {i18n._(item.label)}
    </button>
  );
}

export default App;
