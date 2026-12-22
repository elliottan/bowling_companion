import { APP_STORE_URL, appStoreId } from "../lib/appStore";
import { SITE_ORIGIN } from "../lib/platform";

/**
 * Where the website's pages live, absolute, because a crawler and a chat
 * app's scraper do not resolve a relative URL in a canonical link, an
 * `og:image` or a sitemap.
 */
export const SITE = SITE_ORIGIN;

export const guidesPath = "/guides";
export const patternsPath = "/patterns";

export const guidePath = (id: string): string => `${guidesPath}/${encodeURIComponent(id)}`;
export const patternPath = (id: string): string => `${patternsPath}/${encodeURIComponent(id)}`;

export const absolute = (path: string): string => `${SITE}${path === "/" ? "/" : path}`;

/**
 * App Store Connect's provider token, the `pt` of a campaign link. Without it
 * the App Store drops the `ct` and App Analytics counts the download as plain
 * web referral. It is the team's, not a secret: App Store Connect, App
 * Analytics, Acquisition, Campaigns, "Generate a campaign link" shows it.
 * Copied from App Store Connect on 22 Dec 2026.
 */
export const APP_STORE_PROVIDER_TOKEN: string | null = "129688584";

/**
 * The App Store page, tagged with where on the site the tap came from, so
 * App Analytics can tell a guide's downloads from a pattern page's. `ct` is
 * at most 40 characters (Apple's limit). Null while the app is not listed.
 */
export function appStoreCampaignUrl(campaign: string): string | null {
  const id = appStoreId(APP_STORE_URL);
  if (!id) return null;
  const url = new URL(`https://apps.apple.com/app/apple-store/id${id}`);
  if (APP_STORE_PROVIDER_TOKEN) url.searchParams.set("pt", APP_STORE_PROVIDER_TOKEN);
  url.searchParams.set("ct", campaign.slice(0, 40));
  url.searchParams.set("mt", "8");
  return url.toString();
}
