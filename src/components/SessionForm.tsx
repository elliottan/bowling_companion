import { Settings2, X } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { localDateKey } from "../lib/dates";
import { createPortal } from "react-dom";
import { t } from "@lingui/core/macro";
import { OilPatternManager } from "./OilPatternManager";
import { PushScreen } from "./PushScreen";
import { IconButton } from "./ui/IconButton";
import { FIELD, FIELD_LABEL } from "./ui/field";
import { DateButton } from "./ui/DateButton";
import { SuggestInput } from "./ui/SuggestInput";
import type { CreateSessionInput } from "../services/bowlingRepository";
import type { OilPattern } from "../types/bowling";
import { addOilPattern, getAllOilPatterns, getOilPattern, getOilPatterns } from "../services/ballRepository";
import { getDistinctAlleys, getDistinctDescriptions } from "../services/bowlingRepository";
import { patternLabel } from "../lib/oilPattern";

export interface NewSessionFormValues extends CreateSessionInput {
  lanes: string[];
  start_lane?: string;
  /** Starting a session only: the pattern game 1's second lane is on, where
   *  the pair is split between two (ADR-278). */
  second_lane_pattern_id?: number;
}

export interface SessionFormInitial {
  alley_name?: string;
  date?: string;
  description?: string;
  oil_pattern_id?: number;
  general_notes?: string;
}

interface SessionFormProps {
  onSubmit: (values: NewSessionFormValues) => Promise<void> | void;
  isSubmitting?: boolean;
  /** Prefill for the edit flow; blank for create. */
  initial?: SessionFormInitial;
  /** Id of the rendered <form>, so the sheet's bar can submit it. */
  formId: string;
  /** Reports whether the form has enough to submit, so the sheet's commit can
   *  disable itself. The bar lives outside this component (DESIGN-LANGUAGE §6)
   *  but the field it depends on lives inside. */
  onCanSubmitChange?: (canSubmit: boolean) => void;
}

// Room on the right for the clear button, so a long pattern name does not run
// under it.
const patternClass = `${FIELD} pr-10`;

function findPatternByName(patterns: readonly OilPattern[], text: string): OilPattern | undefined {
  const q = text.trim().toLowerCase();
  return q ? patterns.find((op) => op.name.toLowerCase() === q) : undefined;
}

const today = () => localDateKey();

export function SessionForm({
  onSubmit,
  isSubmitting = false,
  initial,
  formId,
  onCanSubmitChange
}: SessionFormProps) {
  const [alleyName, setAlleyName] = useState(initial?.alley_name ?? "");
  const [date, setDate] = useState(initial?.date ?? today());
  const [description, setDescription] = useState(initial?.description ?? "");

  const [alleys, setAlleys] = useState<string[]>([]);
  const [descriptions, setDescriptions] = useState<string[]>([]);

  const [oilPatterns, setOilPatterns] = useState<OilPattern[]>([]);
  // Typed, like the alley: a name that matches a pattern is that pattern, and
  // one that matches none becomes a new pattern when the session is saved.
  const [patternText, setPatternText] = useState("");
  // The other lane of the pair on a different pattern (ADR-278). Offered when
  // a session is started, as a quiet link, since most nights have one pattern.
  const [splitPair, setSplitPair] = useState(false);
  const [secondPatternText, setSecondPatternText] = useState("");
  const [showPatternManager, setShowPatternManager] = useState(false);
  const isCreate = initial == null;

  // The picker offers active patterns only, but a session being edited may
  // point at an archived one, keep it selectable so saving can't clear it.
  const loadPatterns = useCallback(async (selectedId?: number) => {
    const active = await getOilPatterns();
    if (selectedId == null || active.some((op) => op.id === selectedId)) return active;
    const archived = await getOilPattern(selectedId);
    return archived ? [...active, archived] : active;
  }, []);

  // Mount only: the form is remounted (via `key`) whenever the prefill changes,
  // so re-running on `initial` would refetch the same three lists for nothing.
  useEffect(() => {
    loadPatterns(initial?.oil_pattern_id)
      .then((list) => {
        setOilPatterns(list);
        const current = list.find((op) => op.id === initial?.oil_pattern_id);
        if (current) setPatternText((prev) => prev || current.name);
      })
      .catch(() => {});
    getDistinctAlleys().then(setAlleys).catch(() => {});
    getDistinctDescriptions().then(setDescriptions).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Nothing here is required (ADR-080). A bowler standing at the lane with a
  // ball on the return can start scoring and name the alley afterwards, and the
  // commit in the sheet's bar is live from the moment the sheet opens.
  const canSubmit = !isSubmitting;
  useEffect(() => {
    onCanSubmitChange?.(canSubmit);
  }, [canSubmit, onCanSubmitChange]);

  const matchedPattern = useMemo(() => findPatternByName(oilPatterns, patternText), [oilPatterns, patternText]);
  const matchedSecondPattern = useMemo(
    () => findPatternByName(oilPatterns, secondPatternText),
    [oilPatterns, secondPatternText]
  );

  const patternSuggestions = useMemo(
    () =>
      oilPatterns.map((op) => ({
        value: op.name,
        label: op.archived ? t`${{ pattern: patternLabel(op) }} (archived)` : patternLabel(op)
      })),
    [oilPatterns]
  );

  // Patterns may have been renamed, added, archived or deleted while the
  // manager was open, and the current selection may no longer exist.
  async function closePatternManager() {
    setShowPatternManager(false);
    const before = matchedPattern?.id;
    const refreshed = await loadPatterns(before).catch(() => null);
    if (!refreshed) return;
    setOilPatterns(refreshed);
    if (before == null) return;
    // Follow a rename, and let go of a pattern that was deleted, rather than
    // saving its old name back as a new one.
    const now = refreshed.find((op) => op.id === before);
    setPatternText(now ? now.name : "");
  }

  /** The pattern a typed name means, adding it when it is a new one. */
  async function resolvePattern(text: string, matched: OilPattern | undefined): Promise<number | undefined> {
    const name = text.trim();
    if (!name) return undefined;
    if (matched?.id != null) return matched.id;
    // Archived patterns are not offered, but typing one's name still means it.
    const existing = findPatternByName(await getAllOilPatterns(), name);
    if (existing?.id != null) return existing.id;
    return addOilPattern(name);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const oilPatternId = await resolvePattern(patternText, matchedPattern);
    const secondId =
      isCreate && splitPair ? await resolvePattern(secondPatternText, matchedSecondPattern) : undefined;
    await onSubmit({
      alley_name: alleyName.trim(),
      description: description.trim() || undefined,
      lanes: [],
      start_lane: undefined,
      date,
      oil_pattern_id: oilPatternId,
      // No field for it: nothing showed a session's notes, so the form stopped
      // asking. A session that already has some keeps them.
      general_notes: initial?.general_notes,
      second_lane_pattern_id: secondId !== oilPatternId ? secondId : undefined
    });
  }

  return (
    <>
      <form id={formId} onSubmit={handleSubmit}>
        <div className="space-y-3">
          <Field label={t`Alley`}>
            <SuggestInput
              value={alleyName}
              onChange={setAlleyName}
              suggestions={alleys}
              placeholder="Pinecrest Lanes"
            />
          </Field>

          <Field label={t`Date`}>
            <div>
              <DateButton required value={date} onChange={setDate} />
            </div>
          </Field>

          <Field label={t`Description`}>
            <SuggestInput
              value={description}
              onChange={setDescription}
              suggestions={descriptions}
              placeholder={t`League, practice, tournament…`}
            />
          </Field>

          {/* Not a <Field>: the header carries its own action button, which a
              wrapping <label> would turn into a second way to focus the field. */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="oil-pattern" className={`${FIELD_LABEL} mb-0`}>
                {t`Oil pattern`}
              </label>
              <IconButton
                onClick={() => setShowPatternManager(true)}
                label={t`Manage oil patterns`}
                className="-my-2 text-accent"
              >
                <Settings2 size={18} aria-hidden="true" />
              </IconButton>
            </div>

            <div className="relative">
              <SuggestInput
                id="oil-pattern"
                value={patternText}
                onChange={setPatternText}
                suggestions={patternSuggestions}
                placeholder="Kegel Chromium"
                className={patternClass}
              />
              {patternText !== "" && (
                <button
                  type="button"
                  aria-label={t`Clear oil pattern`}
                  onClick={() => setPatternText("")}
                  className="absolute inset-y-0 right-1 my-auto flex h-8 w-8 items-center justify-center rounded-full text-ink-tertiary hover:bg-surface-muted hover:text-ink-secondary"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
            {patternText.trim() !== "" && !matchedPattern && (
              <p className="text-xs text-ink-secondary">
                {t`A new pattern. Saving adds it to your oil patterns, where you can give it a load table.`}
              </p>
            )}
            {isCreate && !splitPair && (
              <button
                type="button"
                onClick={() => setSplitPair(true)}
                className="relative -mb-2 block min-h-11 py-2.5 text-left text-sm font-semibold text-accent active:opacity-60"
              >
                {t`Other lane has a different pattern`}
              </button>
            )}
          </div>

          {isCreate && splitPair && (
            <div className="space-y-1.5">
              <label htmlFor="second-lane-pattern" className={`${FIELD_LABEL} mb-0`}>
                {t`Second lane's pattern`}
              </label>
              <div className="relative">
                <SuggestInput
                  id="second-lane-pattern"
                  value={secondPatternText}
                  onChange={setSecondPatternText}
                  suggestions={patternSuggestions}
                  placeholder="Kegel Badger"
                  className={patternClass}
                />
                <button
                  type="button"
                  aria-label={t`Both lanes on one pattern`}
                  onClick={() => {
                    setSecondPatternText("");
                    setSplitPair(false);
                  }}
                  className="absolute inset-y-0 right-1 my-auto flex h-8 w-8 items-center justify-center rounded-full text-ink-tertiary hover:bg-surface-muted hover:text-ink-secondary"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <p className="text-xs text-ink-secondary">
                {secondPatternText.trim() !== "" && !matchedSecondPattern
                  ? t`A new pattern. Saving adds it to your oil patterns, where you can give it a load table.`
                  : t`The higher-numbered lane of game 1's pair. Change either lane later from the game's lanes.`}
              </p>
            </div>
          )}

        </div>

      </form>

      {/* Portalled out of the <form>: the manager hosts its own <form>, and
          nesting one inside another is invalid HTML. It also sits outside the
          <form> in the React tree: a portal's events bubble up the React tree,
          so rendering it inside would fire the session form's submit handler
          when the pattern dialog is saved. */}
      {showPatternManager &&
        createPortal(
          // A PushScreen rather than a hand-rolled `fixed inset-0`: that one had
          // no Escape and no platform back, so Android's back closed the
          // session form underneath and threw away everything typed into it.
          // Going through PushScreen puts it on `useOverlay` and the sheet back
          // stack, where back closes the topmost layer and nothing else.
          // On the top layer: the session form is a sheet (z-60), and a shell
          // push (z-55) slid in under the sheet that opened it.
          <PushScreen history="layer" title={t`Oil patterns`} onBack={closePatternManager} layer="top">
            <div className="mx-auto w-full max-w-3xl">
              <OilPatternManager />
            </div>
          </PushScreen>,
          document.body
        )}
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={FIELD_LABEL}>{label}</span>
      {children}
    </label>
  );
}
