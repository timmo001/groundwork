/**
 * The video block takes its space before the player's script runs, so nothing
 * below it moves, and the player's own controls work over the video.
 *
 * @module
 */
import { expect, test, type Page } from "@playwright/test";
import { clip } from "../../packages/ui/tear/video-clip.js";

for (const path of ["/workflow/app-demos", "/platforms"]) {
  test(`A video block holds its space before its script runs on ${path}`, async ({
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
    await page.goto(path, { waitUntil: "commit" });

    const block = page.locator("figure.gw-demo-video").first();
    const player = block.locator("gw-video");

    await expect(block).toBeAttached();
    await page.waitForFunction(() =>
      [...document.querySelectorAll('link[rel="stylesheet"]')].every(
        (link) => link instanceof HTMLLinkElement && link.sheet !== null,
      ),
    );
    expect(await player.evaluate((node) => node.matches(":defined"))).toBe(
      false,
    );

    const before = await block.boundingBox();

    release();
    await expect(player.locator("[part=cover]")).toBeAttached();

    const after = await block.boundingBox();

    expect(after?.width).toBeCloseTo(before?.width ?? 0, 0);
    expect(after?.height).toBeCloseTo(before?.height ?? 0, 0);
  });
}

/**
 * A player of the test's own on the video page, with a clip every build of
 * Chromium can decode, one caption track and any extra attributes.
 */
const ownPlayer = async (page: Page, attributes: readonly string[] = []) => {
  await page.goto("/components/video");
  await page.evaluate(
    async ([data, extra]) => {
      await customElements.whenDefined("gw-video");

      const player = document.createElement("gw-video");
      const track = document.createElement("track");

      track.kind = "captions";
      track.label = "English";
      track.src = `data:text/vtt,${encodeURIComponent(
        "WEBVTT\n\n00:00.000 --> 00:10.000\nSpoken words\n",
      )}`;
      player.id = "own";
      player.style.maxInlineSize = "40rem";

      for (const attribute of extra) player.setAttribute(attribute, "");

      player.src = data;
      player.append(track);
      document.querySelector("main")?.prepend(player);
    },
    [clip, attributes] as const,
  );

  const player = page.locator("#own");
  const part = (name: string) => player.locator(`[part~=${name}]`);

  const video = player.locator("video");

  return { player, part, video };
};

test("gw-video draws its own controls, which play, mute, seek and caption", async ({
  page,
}) => {
  const { player, part, video } = await ownPlayer(page);

  await expect(part("controls")).toBeHidden();
  await part("cover").click();
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0);

  expect(await video.evaluate((v: HTMLVideoElement) => v.controls)).toBe(false);
  expect(
    await video.evaluate((v: HTMLVideoElement) =>
      v.getAttribute("controlslist"),
    ),
  ).toBeNull();
  await expect(part("controls")).toBeVisible();

  await part("play").click();
  await expect(part("play")).toHaveText("Play video");
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);

  // A press handed the focus back to the player, so the keys work at once
  await page.keyboard.press("k");
  await expect(part("play")).toHaveText("Pause video");
  await page.keyboard.press("Space");
  await expect(part("play")).toHaveText("Play video");

  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
  await part("volume").click();
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(false);
  await page.keyboard.press("m");
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);

  await part("scrub").focus();
  await page.keyboard.press("End");
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(5.5);
  await page.keyboard.press("Home");
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBe(0);
  await page.keyboard.press("ArrowRight");
  await expect(part("time")).toHaveText("0:05 / 0:06");

  const bar = await part("scrub").boundingBox();

  await page.mouse.click(
    (bar?.x ?? 0) + (bar?.width ?? 0) / 2,
    (bar?.y ?? 0) + (bar?.height ?? 0) / 2,
  );
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeCloseTo(3, 0);

  const lift = () =>
    part("stage").evaluate((stage) =>
      Number.parseFloat(
        stage.style.getPropertyValue("--gw-overlay-controls-height"),
      ),
    );

  await expect(part("captions")).toHaveText("");
  await part("captions-button").click();
  await expect(part("captions")).toHaveText("Spoken words");
  expect(
    await video.evaluate((v: HTMLVideoElement) => v.textTracks[0]?.mode),
  ).toBe("hidden");
  expect(await lift()).toBeGreaterThan(30);

  await part("play").click();
  await expect(part("play")).toHaveText("Replay video", { timeout: 10_000 });
  await part("play").click();
  await expect(part("play")).toHaveText("Pause video");

  await part("fullscreen").click();
  await expect
    .poll(() =>
      player.evaluate(
        (node) =>
          node.shadowRoot?.fullscreenElement ===
          node.shadowRoot?.querySelector("[part=stage]"),
      ),
    )
    .toBe(true);
  await page.keyboard.press("f");
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement))
    .toBeNull();
});

test("gw-video's controls leave while it plays, and come back", async ({
  page,
}) => {
  const { part, video } = await ownPlayer(page, ["loop"]);

  await part("cover").click();
  await expect(part("controls")).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(part("controls")).toBeHidden({ timeout: 6000 });
  await expect(part("captions")).toBeAttached();

  await video.hover();
  await expect(part("controls")).toBeVisible();

  // A click on the picture pauses, and paused they stay
  await video.click();
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused))
    .toBe(true);
  await page.mouse.move(0, 0);
  await expect(part("controls")).toBeVisible();
});

test("gw-video's loop starts with its controls away", async ({ page }) => {
  const { part, video } = await ownPlayer(page, ["autoplay", "loop"]);

  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0);
  await expect(part("controls")).toBeHidden();

  await video.hover();
  await part("play").click();
  await page.mouse.move(0, 0);
  await expect(part("play")).toHaveText("Play video");
  await expect(part("controls")).toBeVisible();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("a tap shows and hides gw-video's controls without pausing", async ({
    page,
  }) => {
    const { part, video } = await ownPlayer(page, ["loop"]);

    const tap = async () => {
      const box = await part("stage").boundingBox();

      await page.touchscreen.tap(
        (box?.x ?? 0) + (box?.width ?? 0) / 2,
        (box?.y ?? 0) + (box?.height ?? 0) / 3,
      );
    };

    await part("cover").tap();
    await expect(part("controls")).toBeVisible();
    await tap();
    await expect(part("controls")).toBeHidden();
    await tap();
    await expect(part("controls")).toBeVisible();
    expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
  });
});

test("gw-video offers no download with no-save, and no controls with no-controls", async ({
  page,
}) => {
  const { player, part, video } = await ownPlayer(page, ["no-save", "loop"]);

  await part("cover").click();
  await expect(part("controls")).toBeVisible();
  await expect(part("save")).toBeHidden();
  expect(await video.evaluate((v: HTMLVideoElement) => v.controls)).toBe(false);
  await expect(player.locator("[download]")).toHaveCount(0);
  expect(
    await video.evaluate((v: HTMLVideoElement) =>
      v.dispatchEvent(new MouseEvent("contextmenu", { cancelable: true })),
    ),
  ).toBe(false);

  await player.evaluate((node) => node.setAttribute("no-controls", ""));
  await expect(part("controls")).toBeHidden();
  await expect(part("controls-handle")).toBeHidden();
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
