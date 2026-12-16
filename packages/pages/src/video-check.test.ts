/**
 * Integration tests for `checkVideoPage` and deterministic `renderAt(t)` in
 * headless Chromium: proves the scaffold passes, and that floor font violations,
 * clipping, invalid axes, blank frames and HTML-escaping edge cases are caught.
 *
 * @module
 */
import { afterAll, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { openVideoPage } from "./video-browser.ts";
import { checkVideoPage } from "./video-check.ts";

const tempDirs: string[] = [];

const makeTempDir = async (prefix: string) => {
  const dir = await mkdtemp(join(tmpdir(), prefix));

  tempDirs.push(dir);

  return dir;
};

afterAll(async () => {
  await Promise.all(
    tempDirs.map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

test(
  "video scaffold passes checkVideoPage and writes key frames plus contact sheet",
  async () => {
    const html = await Bun.file(
      new URL("../templates/video/page.html", import.meta.url),
    ).text();

    const outDir = await makeTempDir("gw-video-scaffold-");

    const result = await checkVideoPage({
      html,
      outDir,
      size: { width: 1920, height: 1080 },
    });

    expect(result.errors).toEqual([]);
    expect(result.frames.length).toBeGreaterThanOrEqual(2);
    expect(await Bun.file(result.contactSheetPath).exists()).toBe(true);

    for (const frame of result.frames) {
      expect(await Bun.file(frame.path).exists()).toBe(true);
    }
  },
  { timeout: 30_000 },
);

test(
  "checkVideoPage fails on floor font size, clipping, bad axis and blank frame",
  async () => {
    const badHtml = `<!doctype html>
      <html lang="en" data-gw-theme="glazing" data-gw-mode="dark">
        <body>
          <gw-video-stage width="1280" height="720" duration="4" keyframes='[{"time":1,"label":"bad"}]'>
            <p style="font-size: 10px;">Too small text</p>
            <div style="width: 60px; overflow: hidden; white-space: nowrap;">
              This label is far too wide for its narrow column
            </div>
            <gw-timing-sweep
              heading="Bad axis"
              max="1100"
              step="200"
              unit="ms"
              speed="1"
              lanes='[{"label":"Lookup <key>","total":600}]'
            ></gw-timing-sweep>
          </gw-video-stage>
        </body>
      </html>`;

    const outDir = await makeTempDir("gw-video-bad-");

    const result = await checkVideoPage({
      html: badHtml,
      outDir,
      size: { width: 1280, height: 720 },
    });

    const kinds = new Set(result.errors.map((err) => err.kind));

    expect(kinds.has("font-size")).toBe(true);
    expect(kinds.has("clipped")).toBe(true);
    expect(kinds.has("axis")).toBe(true);

    const blankHtml = `<!doctype html>
      <html lang="en" data-gw-theme="glazing" data-gw-mode="dark">
        <body>
          <gw-video-stage width="640" height="360" duration="2" keyframes='[{"time":1,"label":"empty"}]'>
          </gw-video-stage>
        </body>
      </html>`;

    const blankDir = await makeTempDir("gw-video-blank-");

    const blankResult = await checkVideoPage({
      html: blankHtml,
      outDir: blankDir,
      size: { width: 640, height: 360 },
    });

    expect(blankResult.errors.some((err) => err.kind === "blank")).toBe(true);

    const monoOverflowHtml = `<!doctype html>
      <html lang="en" data-gw-theme="glazing" data-gw-mode="dark">
        <body>
          <gw-video-stage width="1280" height="720" duration="4" keyframes='[{"time":2,"label":"mono"}]'>
            <gw-timing-sweep
              heading="Narrow label budget"
              max="40"
              step="10"
              unit="s"
              speed="20"
              label-width="10rem"
              lanes='[{"label":"Serial","sublabel":"lint -> typecheck -> format:check -> gen:check","total":20}]'
            ></gw-timing-sweep>
          </gw-video-stage>
        </body>
      </html>`;

    const monoDir = await makeTempDir("gw-video-mono-");

    const monoResult = await checkVideoPage({
      html: monoOverflowHtml,
      outDir: monoDir,
      size: { width: 1280, height: 720 },
    });

    expect(monoResult.errors.some((err) => err.kind === "clipped")).toBe(true);
  },
  { timeout: 30_000 },
);

test(
  "renderAt seeks deterministically and renders placeholders like <key> as text",
  async () => {
    const html = `<!doctype html>
      <html lang="en" data-gw-theme="glazing" data-gw-mode="dark">
        <body>
          <gw-video-stage width="1280" height="720" duration="4">
            <gw-timing-sweep
              id="sweep"
              heading="Lookup <key>"
              max="40"
              step="10"
              unit="s"
              speed="20"
              start="0"
              lanes='[{"label":"Lookup <key>","total":20,"summary":"<done>"}]'
            ></gw-timing-sweep>
          </gw-video-stage>
        </body>
      </html>`;

    const session = await openVideoPage({
      html,
      size: { width: 1280, height: 720 },
    });

    try {
      const readState = async (t: number) =>
        session.page.evaluate(async (time) => {
          await window.renderAt?.(time);

          const sweep = document.getElementById("sweep");
          const sr = sweep?.shadowRoot;

          return {
            clock: sr?.querySelector(".clock")?.textContent ?? "",
            label: sr?.querySelector(".label-text")?.textContent ?? "",
            callout: sr?.querySelector(".value-summary")?.textContent ?? "",
            hasPlayhead: sr?.querySelector("[data-gw-playhead]") !== null,
          };
        }, t);

      const firstMid = await readState(0.5);
      const endHold = await readState(2.5);
      const secondMid = await readState(0.5);

      expect(firstMid).toEqual(secondMid);
      expect(firstMid.label).toBe("Lookup <key>");
      expect(firstMid.clock).toBe("10 s / 40 s");
      expect(firstMid.hasPlayhead).toBe(true);
      expect(endHold.callout).toBe("<done>");
      expect(endHold.hasPlayhead).toBe(false);
    } finally {
      await session.close();
    }
  },
  { timeout: 30_000 },
);
