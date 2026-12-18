import { expect, test } from "@playwright/test";
import { clearDatabase, recordShot, startSession } from "./helpers";

/**
 * A real clip traced onto a shot, the whole way (ADR-285): the tracer opened
 * from the shot, the video read and traced by the browser, the trace kept
 * on the shot, and still there once the shot is recorded and opened again.
 * Chromium only: it is the browser whose decoder the tracer is proven on in
 * CI, and one real trace is enough for the flow.
 */
test("a shot traced from a video keeps its trace", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "the trace itself is proven in Chromium");
  test.setTimeout(150_000);
  await page.goto("/app");
  await clearDatabase(page);
  await startSession(page, "Trace Lanes");

  await page.getByRole("button", { name: "Trace from video" }).click();
  await page.locator('input[type="file"]:not([capture])').setInputFiles("scripts/shot-tracker/fixtures/clips/shot-01.mp4");
  const use = page.getByRole("button", { name: "Use for this shot" });
  await expect(use).toBeVisible({ timeout: 120_000 });
  await use.click();

  await expect(page.getByTestId("shot-trace")).toHaveText(/^Traced: \d+(\.\d)? mph/);
  await expect(page.getByRole("button", { name: "Trace again" })).toBeVisible();
  await expect(page.getByLabel("Target").nth(1)).not.toHaveValue("");

  await recordShot(page, [7]);
  // The traced shot, opened again from the scorecard.
  await page.getByRole("button", { name: /Frame 1, shot 1/ }).click();
  await expect(page.getByTestId("shot-trace")).toHaveText(/^Traced: /);
});
