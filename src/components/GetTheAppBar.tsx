import { t } from "@lingui/core/macro";
import { Button } from "./ui/Button";
import { useProAction } from "./ui/useProAction";
import type { LockedProAccess } from "../lib/pro";

/**
 * The bar on the free web app that offers the iPhone app, on every tab, with no
 * close (ADR-280): the app's icon and name, and Get, which runs the same "Get
 * the app" action as a locked card (the steps for moving games, then the App
 * Store). On a phone it is a capsule above the tab bar; on a wide screen, a
 * button in the header.
 */
export function GetTheAppBar({ access, wide = false }: { access: LockedProAccess; wide?: boolean }) {
  const action = useProAction(access);
  if (wide) {
    return (
      <>
        <Button variant="primary" onClick={action.start} className="shrink-0">
          {t`Get the app`}
        </Button>
        {action.dialog}
      </>
    );
  }
  return (
    <aside
      aria-label={t`Headpin for iPhone`}
      className="flex h-12 items-center gap-2.5 rounded-full border border-edge/70 bg-surface/90 py-1 pl-1.5 pr-1 shadow-[0_6px_20px_rgb(0_0_0/0.14)] backdrop-blur-xl"
    >
      <img src="/icons/icon-192.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-[9px]" />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-semibold text-ink">{t`Headpin for iPhone`}</p>
        <p className="truncate text-xs text-ink-secondary">{t`Free on the App Store`}</p>
      </div>
      <Button variant="primary" onClick={action.start} className="h-10 shrink-0 px-5">
        {t({ message: "Get", comment: "Button that opens the app in the App Store." })}
      </Button>
      {action.dialog}
    </aside>
  );
}
