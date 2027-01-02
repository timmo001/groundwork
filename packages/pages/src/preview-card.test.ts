/**
 * The preview card: what's read from a built page, that the card's text is
 * escaped, that `groundwork-pages preview` writes a 1200x630 PNG in headless
 * Chromium, and that the commands that take link options refuse an address
 * that isn't absolute.
 *
 * @module
 */
import { afterAll, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { findingsPage, type FindingsOptions } from "./findings.ts";
import { previewImageSize } from "./link-preview.ts";
import { launchBrowser } from "./browser.ts";
import { readGenerated } from "./generated.ts";
import { cardMarkup, readPageCard, renderPreview } from "./preview-card.ts";

const dirs: string[] = [];

const tempDir = async () => {
  const dir = await mkdtemp(join(tmpdir(), "gw-preview-"));

  dirs.push(dir);

  return dir;
};

afterAll(async () => {
  await Promise.all(
    dirs.map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

const source =
  '# Findings: A & B <c>\n\nWhat was "read".\n\n## Summary\n\n- One.\n';

const built = (title = source, extra: Partial<FindingsOptions> = {}) =>
  findingsPage(title, {
    assets: { css: "", script: "" },
    date: "2026-12-21",
    ...extra,
  });

test("the card reads the title, description, site name, kind, date and theme from a built page", () => {
  expect(readPageCard(built())).toEqual({
    title: "Findings: A & B <c>",
    description: 'What was "read".',
    siteName: "Groundwork",
    kind: "findings",
    date: "2026-12-21",
    theme: "glazing",
  });
});

test("a drawing's title isn't the page's", () => {
  expect(
    readPageCard("<title>Page</title><svg><title>Chart</title></svg>").title,
  ).toBe("Page");
});

test("the card names the page's site, unless it's told another", () => {
  const card = readPageCard(built(source, { siteName: "Notes & more" }));

  const markup = (name?: string) =>
    cardMarkup(card, { css: "", siteName: name });

  expect(card.siteName).toBe("Notes & more");
  expect(markup()).toContain("</span>Notes &amp; more</div>");
  expect(markup("Elsewhere")).toContain("</span>Elsewhere</div>");
  expect(cardMarkup({ title: "T" }, { css: "" })).toContain(
    "</span>Groundwork</div>",
  );
});

test("a blank description is no description", () => {
  expect(
    cardMarkup({ title: "T", description: "  \n " }, { css: "" }),
  ).not.toContain("<p>");
  expect(
    readPageCard('<title>T</title><meta name="description" content="   " />')
      .description,
  ).toBeUndefined();
});

const words = (length: number) =>
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod "
    .repeat(Math.ceil(length / 10))
    .slice(0, length)
    .trim();

test(
  "titles and descriptions end on a whole line and every part stays inside the card",
  async () => {
    const css = await readGenerated("themes.css");
    const browser = await launchBrowser(undefined, "the preview card");

    try {
      const tab = await browser.newPage({
        viewport: previewImageSize,
        deviceScaleFactor: 1,
      });

      for (const length of [20, 60, 90, 200]) {
        await tab.setContent(
          cardMarkup(
            {
              title: words(length),
              description: words(400),
              kind: "findings",
              date: "2026-12-21",
            },
            { css },
          ),
          { waitUntil: "load" },
        );
        await tab.evaluate(() => document.fonts.ready);
        await tab.evaluate("window.fitCard()");

        const parts = await tab.evaluate(() =>
          [...document.querySelectorAll(".top, h1, p, .brand")].map((part) => {
            const box = part.getBoundingClientRect();
            const style = getComputedStyle(part);
            const line = parseFloat(style.lineHeight);

            return {
              name: part.tagName.toLowerCase() + part.className,
              top: box.top,
              bottom: box.bottom,
              height: box.height,
              clamp: Number(style.getPropertyValue("-webkit-line-clamp")),
              lines: Math.round(part.scrollHeight / line),
              line,
            };
          }),
        );

        expect(parts.map((part) => part.name)).toEqual([
          "divtop",
          "h1",
          "p",
          "divbrand",
        ]);

        let previous = 0;

        for (const part of parts) {
          expect(part.bottom).toBeLessThanOrEqual(630 - 56 + 0.5);
          expect(part.top).toBeGreaterThanOrEqual(previous - 0.5);
          previous = part.bottom;

          if (part.clamp > 0) {
            const shown = Math.min(part.clamp, part.lines);

            expect(Math.abs(part.height - shown * part.line)).toBeLessThan(1);
          }
        }

        const [, title, description] = parts;

        expect(title?.clamp).toBe(3);
        expect(description?.clamp).toBe((title?.lines ?? 0) > 2 ? 2 : 3);
        // A 400-character description always runs past its lines
        expect(description?.lines).toBeGreaterThan(description?.clamp ?? 0);
      }
    } finally {
      await browser.close();
    }
  },
  { timeout: 60_000 },
);

test("the card's text is escaped and the theme and mode are set", () => {
  const markup = cardMarkup(
    {
      title: '<script>alert(1)</script> & "x"',
      description: "<img src=x>",
      kind: "findings",
    },
    { css: "", theme: "slate", mode: "light" },
  );

  expect(markup).not.toContain("<script>alert");
  expect(markup).not.toContain("<img");
  expect(markup).toContain(
    "&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;x&quot;",
  );
  expect(markup).toContain('data-gw-theme="slate" data-gw-mode="light"');
});

test(
  "the preview is a 1200x630 PNG",
  async () => {
    const png = await renderPreview(built());
    const view = new DataView(png.buffer, png.byteOffset, png.byteLength);

    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(view.getUint32(16)).toBe(1200);
    expect(view.getUint32(20)).toBe(630);
  },
  { timeout: 60_000 },
);

test(
  "the commands refuse a link address that isn't absolute, and write nothing",
  async () => {
    const dir = await tempDir();
    const input = join(dir, "findings.md");
    const output = join(dir, "findings.html");

    await Bun.write(input, source);

    const run = Bun.spawnSync(
      [
        process.execPath,
        "run",
        new URL("./cli.ts", import.meta.url).pathname,
        "findings",
        input,
        "-o",
        output,
        "--image",
        "card.png",
      ],
      { stderr: "pipe", stdout: "pipe" },
    );

    expect(run.exitCode).toBe(1);
    expect(run.stderr.toString()).toContain(
      '--image must be an absolute http or https address, got "card.png"',
    );
    expect(await Bun.file(output).exists()).toBe(false);
  },
  { timeout: 60_000 },
);
