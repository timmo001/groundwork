/**
 * The framed demo on the App demos page: the docs' theme reaches the frame
 * without reloading it, and Reset clears the demo's own storage and no other.
 *
 * @module
 */
import { expect, test } from "@playwright/test";

test("The frame follows the theme and Reset clears only its own keys", async ({
  page,
}) => {
  await page.goto("/workflow/app-demos");

  const frame = page.frameLocator("[data-gw-demo-frame-view]");
  const demo = frame.locator("html");

  await expect(frame.locator("gw-demo-app")).toBeVisible();

  // Gone if the frame loads again
  await demo.evaluate((root) => root.setAttribute("data-loaded-once", ""));

  await page
    .locator("[data-gw-mode-select]")
    .getByRole("radio", { name: "Darker" })
    .click();

  await expect(demo).toHaveAttribute("data-gw-mode", "darker");

  // What the theme select does to the page
  await page.evaluate(() => {
    document.documentElement.dataset.gwDocsTheme = "glazing";
  });

  await expect(demo).toHaveAttribute("data-gw-theme", "glazing");
  await expect(demo).toHaveAttribute("data-loaded-once", "");

  await page.evaluate(() => {
    for (const storage of [localStorage, sessionStorage]) {
      storage.setItem("groundwork-demo:mine", "1");
      storage.setItem("other:groundwork-demo:", "1");
    }
  });

  await page.getByRole("button", { name: "Reset" }).click();

  await expect(demo).not.toHaveAttribute("data-loaded-once", "");
  await expect(demo).toHaveAttribute("data-gw-theme", "glazing");
  await expect(demo).toHaveAttribute("data-gw-mode", "darker");
  expect(
    await page.evaluate(() =>
      [localStorage, sessionStorage].map((storage) => [
        storage.getItem("groundwork-demo:mine"),
        storage.getItem("other:groundwork-demo:"),
      ]),
    ),
  ).toEqual([
    [null, "1"],
    [null, "1"],
  ]);
});
