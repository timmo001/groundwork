/**
 * The video block on the App demos page: it takes its space before the player's
 * script runs, so nothing below it moves.
 *
 * @module
 */
import { expect, test } from "@playwright/test";

test("A video block holds its space before its script runs", async ({
  page,
}) => {
  let release = () => {};

  const held = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route("**/*.js", async (route) => {
    await held;
    await route.continue();
  });

  // Stylesheets load, and the module scripts wait
  await page.goto("/workflow/app-demos", { waitUntil: "commit" });

  const block = page.locator("figure.gw-demo-video");
  const player = block.locator("gw-video");

  await expect(block).toBeAttached();
  await page.waitForFunction(() =>
    [...document.querySelectorAll('link[rel="stylesheet"]')].every(
      (link) => link instanceof HTMLLinkElement && link.sheet !== null,
    ),
  );
  expect(await player.evaluate((node) => node.matches(":defined"))).toBe(false);

  const before = await block.boundingBox();

  release();
  await expect(player.locator("[part=cover]")).toBeAttached();

  const after = await block.boundingBox();

  expect(after?.width).toBeCloseTo(before?.width ?? 0, 0);
  expect(after?.height).toBeCloseTo(before?.height ?? 0, 0);
});

test("A DemoVideo and its noscript fallback start muted", async ({ page }) => {
  await page.goto("/platforms");

  const block = page.locator("figure.gw-demo-video").first();
  const player = block.locator("gw-video");

  await expect(player).toHaveAttribute("muted");
  expect(
    await player.evaluate(
      (node) =>
        "video" in node &&
        node.video instanceof HTMLVideoElement &&
        node.video.muted,
    ),
  ).toBe(true);

  const fallback = await block.locator("noscript").innerHTML();

  expect(fallback).toMatch(/<video\b[^>]*\bmuted\b/u);
});
