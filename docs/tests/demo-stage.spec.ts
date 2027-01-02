/**
 * The home page's stage when its demo fails: no empty box is left, and Reset
 * tries again. Stages that don't ask for it keep their frames.
 *
 * @module
 */
import { expect, test } from "@playwright/test";

test("A demo that fails takes its frames with it until Reset", async ({
  page,
}) => {
  let broken = true;

  await page.route("**/embeds/home/main.js", (route) =>
    broken ? route.abort() : route.continue(),
  );
  await page.goto("/");

  const frames = page.locator(".gw-stage-frames");
  const status = page.locator(".gw-stage-status");

  await expect(frames).toBeHidden();
  await expect(status).toBeHidden();

  broken = false;
  await page.getByRole("button", { name: "Reset" }).click();

  await expect(frames).toBeVisible();
  await expect(status).toBeVisible();
  await expect(
    page.frameLocator(".gw-stage iframe").locator("gw-checkbox").first(),
  ).toBeVisible();
});

test("A stage that doesn't ask keeps its frames", async ({ page }) => {
  await page.route("**/embeds/stage/**/*.js", (route) => route.abort());
  await page.goto("/workflow/landing-pages");

  const stage = page.locator("[data-gw-stage]").first();

  await stage.scrollIntoViewIfNeeded();
  await expect(stage.locator("iframe").first()).toHaveAttribute(
    "data-loaded",
    "",
  );
  await page.waitForTimeout(4000);

  await expect(stage.locator(".gw-stage-frames")).toBeVisible();
  await expect(stage.locator(".gw-stage-status")).toBeVisible();
});
