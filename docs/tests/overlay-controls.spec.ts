/**
 * `overlayControls` with its `touch` option, on the live player on the
 * Controls over a picture page, a phone with touch emulation in full screen: a
 * tap on a tile toggles the bar and the timeline while `stays` holds and marks
 * its `pointerup`, a finger held on the bar outlasts `hideAfter`, hidden only
 * the handle can be focused, and leaving full screen leaves nothing behind.
 *
 * Touch lives here rather than in a tear browser suite, since tear's
 * deterministic frames never dispatch touch input.
 *
 * @module
 */
import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

const player = "docs-overlay-player";
const bar = `${player} gw-control-bar`;
const along = `${player} .timeline`;

/** Opens the page and takes the demo full screen, where the option applies. */
const fullScreen = async (page: Page) => {
  await page.goto("/design/interfaces/controls-over-a-picture");
  await page.locator(`${player} .full`).tap();
  await expect(page.locator(along)).toHaveAttribute("data-hidden", "");
};

/** Taps near the top of the first tile, clear of the bar and timeline. */
const tapTile = (page: Page) =>
  page.locator(`${player} .tile`).first().tap({ position: { x: 40, y: 40 } });

test("A tap on a tile toggles the panel while it stays, and marks the pointerup", async ({ page }) => {
  await fullScreen(page);
  await page.evaluate(() => {
    document.querySelector("docs-overlay-player .tile")?.addEventListener("pointerup", (event) => {
      document.body.dataset.taken = String(event.defaultPrevented);
    });
  });

  await tapTile(page);
  await expect(page.locator(bar)).not.toHaveAttribute("data-hidden");
  await expect(page.locator(along)).not.toHaveAttribute("data-hidden");
  await expect(page.locator("body")).toHaveAttribute("data-taken", "true");

  // Paused, so the demo's `stays` holds
  await page.locator(`${player} .play`).tap();
  await tapTile(page);
  await expect(page.locator(bar)).toHaveAttribute("data-hidden", "");
  await expect(page.locator(along)).toHaveAttribute("data-hidden", "");
});

test("A finger held on the bar outlasts hideAfter", async ({ page, context }) => {
  await fullScreen(page);
  await tapTile(page);
  await expect(page.locator(bar)).not.toHaveAttribute("data-hidden");
  // Measured once it has slid up
  await page.waitForTimeout(500);

  const at = await page.locator(bar).boundingBox();
  const cdp = await context.newCDPSession(page);

  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: (at?.x ?? 0) + 4, y: (at?.y ?? 0) + (at?.height ?? 0) / 2 }],
  });
  // Past the default `hideAfter` of 3 seconds
  await page.waitForTimeout(4000);
  await expect(page.locator(bar)).not.toHaveAttribute("data-hidden");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.locator(bar)).toHaveAttribute("data-hidden", "", { timeout: 6000 });
});

test("Hidden by the timer, only the handle can be focused", async ({ page }) => {
  await fullScreen(page);
  await tapTile(page);
  await expect(page.locator(bar)).not.toHaveAttribute("data-hidden");
  await expect(page.locator(bar)).toHaveAttribute("data-hidden", "", { timeout: 6000 });

  const play = page.locator(`${player} .play`);
  const time = page.locator(`${along} input`);
  const handle = page.locator(`${player} .gw-overlay-handle`);

  for (const control of [play, time]) {
    await control.focus();
    await expect(control).not.toBeFocused();
  }

  await handle.focus();
  await expect(handle).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(bar)).not.toHaveAttribute("data-hidden");

  for (const control of [play, time]) {
    await control.focus();
    await expect(control).toBeFocused();
  }
});

test("Going off leaves nothing behind", async ({ page }) => {
  await fullScreen(page);
  await page.evaluate(() => document.exitFullscreen());

  await expect(page.locator(along)).not.toHaveAttribute("data-over");

  const left = await page
    .locator(along)
    .evaluate((element) =>
      element.getAttributeNames().filter((name) => name === "style" || /^data-(?!astro)/.test(name)),
    );

  const attributes = await page
    .locator(bar)
    .evaluate((element) => element.getAttributeNames().filter((name) => name.startsWith("data-") && !name.startsWith("data-astro")));

  expect(left).toEqual([]);
  expect(attributes).toEqual(["data-overlay-controls"]);
  await expect(page.locator(bar)).not.toHaveAttribute("style", /gw-overlay/);
});
