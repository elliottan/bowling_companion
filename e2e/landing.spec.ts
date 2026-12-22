import { expect, test } from "@playwright/test";

/**
 * The landing page is the one page every ad and every shared link opens, and
 * it carries no bundle, so nothing else in the suite renders it.
 */
// The landing page's campaign link, so App Analytics counts its downloads (siteUrls.ts).
const STORE = "https://apps.apple.com/app/apple-store/id6827599111?pt=129688584&ct=web_home&mt=8";

test("Apple's badge and every button go to the App Store", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("The best way to keep score.");

  // The badge, Apple's own, stands where the hero's and the closing's buttons were.
  const badges = page.getByRole("link", { name: "Download on the App Store" });
  await expect(badges).toHaveCount(2);
  await expect(badges.first()).toBeVisible();
  for (const href of await badges.evaluateAll((els) => els.map((el) => el.getAttribute("href")))) expect(href).toBe(STORE);
  await expect(page.locator("#hero-cta")).toBeHidden();
  for (const href of await page.locator("a[data-store]").evaluateAll((els) => els.map((el) => el.getAttribute("href")))) expect(href).toBe(STORE);
  await expect(page.getByRole("link", { name: "Get the app" }).first()).toBeVisible();
});

test.describe("inside Instagram's browser", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0.0.0"
  });

  /** The App Store opens from that browser, so the notice about leaving it,
   *  which was for adding the web app to the home screen, is gone. */
  test("offers the App Store, with no notice about leaving the browser", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#inapp")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Download on the App Store" }).first()).toBeVisible();
  });
});

test.describe("on an Android phone", () => {
  test.use({
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"
  });

  /** The App Store is the iPhone's: until the app is on Google Play, Android keeps the web app. */
  test("keeps the buttons to the web app, with no App Store badge", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Download on the App Store" }).first()).toBeHidden();
    const hero = page.locator("#hero-cta");
    await expect(hero).toBeVisible();
    await expect(hero).toHaveText("Open Headpin");
    await expect(hero).toHaveAttribute("href", "/app");
  });
});

test("the sticky bar appears once the hero's badge scrolls away", async ({ page }) => {
  // The bar is a phone-width affordance; a wide window shows none.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const bar = page.locator("#sticky");
  await expect(bar).not.toHaveClass(/show/);
  await page.evaluate(() => window.scrollTo(0, 2000));
  await expect(bar).toHaveClass(/show/);
  await expect(bar.getByRole("link", { name: "Get the app" })).toHaveAttribute("href", STORE);
});

/** The web app is still at /app (ADR-190), where Android's buttons and shared links open it. */
test("the free app at /app is the app", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByText(/score your first session/i)).toBeVisible();
  await expect(page).toHaveURL(/\/app#\/home$/);
});
