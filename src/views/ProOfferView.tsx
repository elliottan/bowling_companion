import { i18n, type MessageDescriptor } from "@lingui/core";
import { msg, t } from "@lingui/core/macro";
import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { ProMark } from "../components/ui/ProMark";
import { PushScreen } from "../components/PushScreen";
import { Button } from "../components/ui/Button";
import { useProAction } from "../components/ui/useProAction";
import {
  BallDetailSample,
  BallsSample,
  FirstBallSample,
  GamePlanSample,
  LayoutSample,
  LineSample,
  ThemesSample,
  TracerSample
} from "../components/ProOfferSamples";
import { IslandPreview, LockScreenPreview, WatchPreview } from "../components/LiveActivityPreviews";
import { sampleLiveActivityState } from "../lib/liveActivitySample";
import { useProAccess, useProOwned, useProStoreContext } from "../lib/useProAccess";
import { isAndroidApp } from "../lib/platform";
import { storeAsking, storeDidNotAnswer, storeNotBought } from "../lib/storeWords";

/**
 * What Headpin Pro is, before anything charges (ADR-164): a picture and a
 * sentence for each thing it adds, and then the one button (ADR-176).
 * The purchase, the steps to move games over from the web and Restore purchase
 * all live here and nowhere else a bowler is asked to pay.
 *
 * The copy is short on purpose and says why each thing is useful, not how it
 * works. The pictures are the screens' own components with sample numbers
 * (`ProOfferSamples`), so they look like what Pro opens and follow the theme.
 */
interface ProOfferViewProps {
  onBack: () => void;
}

/** `iPhoneOnly`: left out of the Android app, which has no Live Activity and no shot tracer yet (ADR-282). */
const FEATURES: Array<{ title: MessageDescriptor; why: MessageDescriptor; sample: ReactNode; iPhoneOnly?: true }> = [
  {
    title: msg`Move your line`,
    why: msg`Drag the laydown, target and breakpoint on the lane, shape the hook, and watch the path follow. It works in the line visualizer, on your spare lines and on any shot you have scored.`,
    sample: <LineSample />
  },
  {
    title: msg`Try your layouts`,
    why: msg`Change the angles and the pin buffer, see what the ball will do before you drill it, and see each ball in your arsenal drawn with its own layout.`,
    sample: <LayoutSample />
  },
  {
    title: msg`Deeper stats`,
    why: msg`Pocket, carry and strike rates, overall and for each ball, game by game.`,
    sample: (
      <div className="space-y-2">
        <FirstBallSample />
        <BallsSample />
      </div>
    )
  },
  {
    title: msg`Game plan`,
    why: msg`Your estimated average with each ball, by alley, lane pair and pattern. Open a ball to see its rates against your others and the leaves it costs you most.`,
    sample: (
      <div className="space-y-2">
        <GamePlanSample />
        <BallDetailSample />
      </div>
    )
  },
  {
    title: msg`Shot tracer`,
    why: msg`Film a shot and see your laydown, arrows, breakpoint and speed, with the line drawn over the video.`,
    sample: <TracerSample />,
    iPhoneOnly: true
  },
  {
    title: msg`Live Activity`,
    why: msg`In the iPhone app, your score follows you as you bowl, updated with every ball: on the Lock Screen, in the Dynamic Island and on your Apple Watch.`,
    sample: <LiveActivitySample />,
    iPhoneOnly: true
  },
  {
    title: msg`More colors`,
    why: msg`Ocean, Sunset, Grape and Rose, next to the Felt green.`,
    sample: <ThemesSample />
  }
];

export function ProOfferView({ onBack }: ProOfferViewProps) {
  const access = useProAccess();
  // The Android app does not offer what only an iPhone has (ADR-277).
  const android = isAndroidApp();
  const features = android ? FEATURES.filter((f) => !f.iPhoneOnly) : FEATURES;
  return (
    // Above every sheet: a lock inside one opens this page, and closing it goes
    // back to that sheet as it was (ADR-175).
    <PushScreen
      history="route"
      title={t`Headpin Pro`}
      onBack={onBack}
      layer="top"
      footer={
        // The button stays in reach while the page scrolls above it.
        <div className="border-t border-edge bg-surface-sunken px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          <div className="mx-auto w-full max-w-xl">{access.locked ? <Purchase access={access} /> : <Owned />}</div>
        </div>
      }
    >
      <div className="mx-auto w-full max-w-xl px-3 pb-4 pt-4 sm:px-6">
        <header className="text-center">
          <ProMark size={72} className="mx-auto rounded-2xl shadow-md" />
          <h2 className="mt-3 text-2xl font-bold text-ink">{t`Headpin Pro`}</h2>
          <p className="mt-1 text-sm text-ink-secondary">{t`Pay once and it is yours, with every Pro feature added later included. No subscription, no account.`}</p>
        </header>

        <ul className="mt-5 space-y-3">
          {features.map((f) => (
            <li key={f.title.id} className="rounded-xl border border-edge bg-surface p-3 shadow-sm">
              {/* The words lead, as a heading over the picture, so a bowler
                  reads what a feature is before looking at it. */}
              <h3 className="text-base font-bold text-ink">{i18n._(f.title)}</h3>
              <p className="mt-0.5 text-sm text-ink-secondary">{i18n._(f.why)}</p>
              <div className="mt-3">{f.sample}</div>
            </li>
          ))}
        </ul>
      </div>
    </PushScreen>
  );
}

function Purchase({ access }: { access: Extract<ReturnType<typeof useProAccess>, { locked: true }> }) {
  const action = useProAction(access);
  const store = useProStoreContext();
  const [restoring, setRestoring] = useState(false);
  const [restored, setRestored] = useState<string | null>(null);

  async function restore() {
    if (!store || restoring) return;
    setRestoring(true);
    setRestored(null);
    try {
      setRestored((await store.restore()) ? t`Headpin Pro is restored.` : storeNotBought());
    } catch (err) {
      setRestored(storeDidNotAnswer(err instanceof Error ? err.message : ""));
    } finally {
      setRestoring(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      <Button
        variant="primary"
        size="lg"
        className="w-full"
        disabled={action.busy || action.unavailable}
        onClick={action.start}
      >
        {action.busy ? storeAsking() : action.label}
      </Button>
      {action.note && (
        <p role="status" className="text-center text-xs text-ink-secondary">
          {action.note}
        </p>
      )}
      {"store" in access && (
        <>
          <button
            type="button"
            onClick={() => void restore()}
            disabled={restoring}
            className="min-h-11 px-3 text-sm font-semibold text-accent active:opacity-60 disabled:opacity-50"
          >
            {restoring ? storeAsking() : t`Restore purchase`}
          </button>
          {restored && (
            <p role="status" className="text-center text-xs text-ink-secondary">
              {restored}
            </p>
          )}
        </>
      )}
      {"appStoreUrl" in access && (
        <p className="text-center text-xs text-ink-secondary">
          {access.appStoreUrl ? t`Pro is bought in the iPhone app.` : t`Pro is bought in the iPhone app, which is not in the App Store yet.`}
        </p>
      )}
      {action.dialog}
    </div>
  );
}

function Owned() {
  // Thanks only where Pro is owned (a purchase): Pro is also open where
  // nothing sells it, and there nobody has paid (ADR-164, ADR-167).
  const bought = useProOwned();
  return (
    <p className="flex items-center justify-center gap-2 py-2 text-sm font-semibold text-ink">
      <Check size={18} aria-hidden="true" className="text-accent" />
      {bought ? t`You have Headpin Pro. Thanks for the support.` : t`Everything in Pro is open here.`}
    </p>
  );
}

/** The sample game in all three places it is drawn, as the Live Activity
 *  page shows them: the Lock Screen, the Dynamic Island and the Apple Watch.
 *  Built in render so it is in the bowler's language and colors. */
function LiveActivitySample() {
  const state = sampleLiveActivityState();
  return (
    <div className="space-y-2">
      <LockScreenPreview state={state} />
      <IslandPreview state={state} />
      <WatchPreview state={state} />
    </div>
  );
}
