import type { LockedProAccess, ProAccess } from "./pro";

/**
 * Whether the web offers the iPhone app on every screen (ADR-280): on the free
 * web app once the app is listed, and nowhere else. Not inside the app (its
 * access carries a store, not a link), not where Pro is open or owned, not
 * before the app is listed (there is nothing to get), and not on Android until
 * the app is on Google Play.
 */
export function getTheAppOffer(access: ProAccess, userAgent: string): LockedProAccess | null {
  if (!access.locked || !("appStoreUrl" in access) || !access.appStoreUrl) return null;
  if (/Android/i.test(userAgent)) return null;
  return access;
}
