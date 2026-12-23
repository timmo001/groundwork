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
  "both video templates pass checkVideoPage and write key frames plus contact sheet",
  async () => {
    for (const [name, size] of [
      ["video-technical", { width: 1920, height: 1080 }],
      ["video-release", { width: 1080, height: 1350 }],
    ] as const) {
      const html = await Bun.file(
        new URL(`../templates/${name}/page.html`, import.meta.url),
      ).text();

      const outDir = await makeTempDir(`gw-${name}-`);
      const result = await checkVideoPage({ html, outDir, size });

      expect(result.errors).toEqual([]);
      expect(result.frames.length).toBeGreaterThanOrEqual(2);
      expect(await Bun.file(result.contactSheetPath).exists()).toBe(true);

      for (const frame of result.frames) {
        expect(await Bun.file(frame.path).exists()).toBe(true);
      }
    }
  },
  { timeout: 120_000 },
);

test(
  "check ignores text inside a faded-out parent and flags text an overflow container clips",
  async () => {
    const page = (body: string) => `<!doctype html>
      <html lang="en" data-gw-theme="glazing" data-gw-mode="dark">
        <body>
          <gw-video-stage width="1280" height="720" duration="4" keyframes='[{"time":1,"label":"f"}]'>
            ${body}
          </gw-video-stage>
        </body>
      </html>`;

    const faded = await checkVideoPage({
      html: page(`
        <p>Visible text</p>
        <div style="opacity: 0">
          <div><p style="position: absolute; left: 3000px">Far off, but faded out with its scene</p></div>
        </div>
        <div style="visibility: hidden"><p style="position: absolute; left: 3000px">Hidden too</p></div>`),
      outDir: await makeTempDir("gw-video-faded-"),
      size: { width: 1280, height: 720 },
    });

    expect(faded.errors.filter((err) => err.kind !== "blank")).toEqual([]);

    const clipped = await checkVideoPage({
      html: page(`
        <div style="width: 200px; overflow: hidden">
          <div><p style="white-space: nowrap; width: max-content">A cell whose text runs past its overflow hidden container</p></div>
        </div>`),
      outDir: await makeTempDir("gw-video-cell-"),
      size: { width: 1280, height: 720 },
    });

    expect(
      clipped.errors.some(
        (err) => err.kind === "clipped" && err.message.includes("cut off"),
      ),
    ).toBe(true);
  },
  { timeout: 60_000 },
);

test("package bin points at a plain path npm keeps, with a shebang", async () => {
  const pkg: { bin: Record<string, string> } = await Bun.file(
    new URL("../package.json", import.meta.url),
  ).json();

  const target = pkg.bin["groundwork-pages"];

  expect(target).toBe("src/cli.ts");

  const source = await Bun.file(
    new URL(`../${target}`, import.meta.url),
  ).text();

  expect(source.startsWith("#!/usr/bin/env bun")).toBe(true);
});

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

test(
  "a highlight sits on its target at the frame drawn, wherever that moved to",
  async () => {
    const session = await openVideoPage({
      html: `<!doctype html>
        <html lang="en" data-gw-theme="glazing" data-gw-mode="dark">
          <head>
            <style>
              @keyframes slide { to { transform: translateX(400px); } }
              .target { width: 100px; height: 50px; }
              #animated { animation: slide 4s linear both; }
              #scripted { position: relative; }
            </style>
          </head>
          <body>
            <gw-video-stage width="1280" height="720" duration="4">
              <div class="target" id="animated"></div>
              <div class="target" id="scripted"></div>
              <gw-video-highlight target="#animated" padding="0" end="4"></gw-video-highlight>
              <gw-video-highlight target="#scripted" padding="0" end="4"></gw-video-highlight>
            </gw-video-stage>
            <script>
              window.onVideoFrame = (t) => {
                document.getElementById("scripted").style.left = t * 100 + "px";
              };
            </script>
          </body>
        </html>`,
      size: { width: 1280, height: 720 },
    });

    try {
      for (const time of [1, 3, 2]) {
        const gaps = await session.page.evaluate(async (t) => {
          await window.renderAt?.(t);

          return [...document.querySelectorAll("gw-video-highlight")].map(
            (highlight) => {
              const box = highlight.shadowRoot?.querySelector(".box");
              const target = document.querySelector(highlight.target);

              return Math.round(
                (box?.getBoundingClientRect().left ?? Number.NaN) -
                  (target?.getBoundingClientRect().left ?? Number.NaN),
              );
            },
          );
        }, time);

        expect(gaps).toEqual([0, 0]);
      }
    } finally {
      await session.close();
    }
  },
  { timeout: 30_000 },
);

test(
  "a loop stage fails when its end state differs from its first frame",
  async () => {
    const page = (endColor: string) => `<!doctype html>
      <html lang="en" data-gw-theme="glazing" data-gw-mode="dark">
        <body>
          <gw-video-stage width="640" height="360" duration="2" loop keyframes='[{"time":1,"label":"mid"}]'>
            <div id="block" style="width: 600px; height: 300px"></div>
          </gw-video-stage>
          <script>
            window.onVideoFrame = (t) => {
              document.getElementById("block").style.background =
                t < 1 || t === 0 ? "#2a6" : t >= 2 ? "${endColor}" : "#c42";
            };
          </script>
        </body>
      </html>`;

    const open = await checkVideoPage({
      html: page("#fa0"),
      outDir: await makeTempDir("gw-video-loop-open-"),
      size: { width: 640, height: 360 },
    });

    expect(open.loop).toBe(true);
    expect(open.errors.some((err) => err.kind === "loop")).toBe(true);

    const closed = await checkVideoPage({
      html: page("#2a6"),
      outDir: await makeTempDir("gw-video-loop-closed-"),
      size: { width: 640, height: 360 },
    });

    expect(closed.errors.filter((err) => err.kind === "loop")).toEqual([]);
  },
  { timeout: 30_000 },
);
