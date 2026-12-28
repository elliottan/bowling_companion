import { expect, test } from "@playwright/test";
import { dismissHandednessModal } from "./helpers";

// The phone's capsule blurs what is behind it, which makes it the frame for a
// `fixed` child: the dialog opened inside the capsule, with the tab bar over
// its buttons. Only a real layout shows that.
for (const { name, width, height, opener } of [
  { name: "a phone", width: 390, height: 844, opener: "Get" },
  { name: "a wide screen", width: 1024, height: 768, opener: "Get the app" }
]) {
  test(`the steps for moving games open over the whole of ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    // Without `?pro`: the offer is only on the free web app.
    await page.goto("/app");
    await dismissHandednessModal(page);
    await page.getByRole("button", { name: opener, exact: true }).click();

    const dialog = page.getByRole("dialog", { name: "Bowled with Headpin on the web?" });
    await expect.poll(() => dialog.boundingBox()).toEqual({ x: 0, y: 0, width, height });
    // A real click, so it fails if anything is painted over the button.
    await dialog.getByRole("button", { name: "Not now" }).click();
    await expect(dialog).toBeHidden();
  });
}
