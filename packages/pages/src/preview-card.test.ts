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

import { findingsPage } from "./findings.ts";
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

const built = (title = source) =>
  findingsPage(title, {
    assets: { css: "", script: "" },
    date: "2026-12-21",
  });

test("the card reads the title, description, kind, date and theme from a built page", () => {
  expect(readPageCard(built())).toEqual({
    title: "Findings: A & B <c>",
    description: 'What was "read".',
    kind: "findings",
    date: "2026-12-21",
    theme: "glazing",
  });
});

test("the card's text is escaped and the theme and mode are set", () => {
  const markup = cardMarkup(
    {
      title: '<script>alert(1)</script> & "x"',
      description: "<img src=x>",
      kind: "findings",
    },
    { css: "", theme: "slate", mode: "light" },
  );

  expect(markup).not.toContain("<script>");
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
