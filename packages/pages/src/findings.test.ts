/**
 * The findings page `groundwork-pages findings` builds from Markdown: tags
 * as chips in their tones, the summary as the top alert linked from and to
 * every section, the gaps as headed blocks, each source group as a fold with
 * its tag, and a Tag column as chips.
 *
 * @module
 */
import { expect, test } from "bun:test";

import { checkPage } from "./check.ts";
import { findingsPage, type FindingsOptions } from "./findings.ts";

const assets = { css: "", script: "" };

const source = [
  "# Findings: A question",
  "",
  "What was read, on a day.",
  "",
  "- `template`: stated in the template.",
  "",
  "## Summary",
  "",
  "- One answer (`documented`).",
  "",
  "## What it asks for",
  "",
  "| Part | Tag |",
  "| --- | --- |",
  "| Breaking change | `template`, `opinion` |",
  "",
  "```mermaid",
  "flowchart LR",
  "  A --> B",
  "```",
  "",
  "## Gaps",
  "",
  "1. **How often it fails**",
  "   - *Gap*: not measured.",
  "2. **What reviewers want**",
  "   - *Gap*: not read.",
  "",
  "## Sources",
  "",
  "### Repository files (`template`)",
  "",
  "- [The template](https://example.test/t): every part.",
  "",
  "### Notes",
  "",
  "- [A note](https://example.test/n): untagged.",
].join("\n");

/** The page's markup with its formatting between tags collapsed, so a test reads what's drawn. */
const build = (markdown = source, extra: Partial<FindingsOptions> = {}) =>
  findingsPage(markdown, { assets, date: "2026-12-21", ...extra })
    .replace(/\s+/g, " ")
    .replace(/\s+>/g, ">")
    .replace(/>\s+</g, "><");

test("the summary is the top alert, linked from every section", () => {
  const markup = build();

  expect(markup).toMatch(/<gw-alert[^>]*id="summary"/);
  expect(markup).toContain('heading="Summary"');

  for (const id of ["what-it-asks-for", "gaps", "sources"]) {
    expect(markup).toContain(`href="#${id}"`);
    expect(markup).toContain(`id="${id}"`);
  }

  expect(markup.match(/href="#summary"/g)).toHaveLength(3);
  expect(markup.indexOf("<gw-alert")).toBeLessThan(markup.indexOf("<section"));
});

test("a tag in code is a chip, and a tag-only parenthesis is bare chips", () => {
  const markup = build();

  expect(markup).toContain(
    '<li><gw-chip size="small" tone="accent">template</gw-chip>: stated in the template.</li>',
  );
  expect(markup).toContain(
    '<li>One answer <gw-chip size="small" tone="info"><gw-dot tone="info" slot="icon"></gw-dot>documented</gw-chip>.</li>',
  );
});

test("each source group is a fold with its tag as a chip beside the heading", () => {
  const folds = build().match(/<gw-expansion.*?<\/gw-expansion>/g) ?? [];

  expect(folds).toHaveLength(2);
  expect(folds[0]).toContain('heading="Repository files"');
  expect(folds[0]).toContain(
    '<span slot="actions"><gw-chip size="small" tone="accent">template</gw-chip></span>',
  );
  expect(folds[0]).toContain('href="https://example.test/t"');
  expect(folds[1]).toContain('heading="Notes"');
  expect(folds[1]).not.toContain("<gw-chip");
});

test("each numbered gap is a headed block with its own list", () => {
  const markup = build();
  const headings = markup.match(/<h3 class="gw-report-heading">.*?<\/h3>/g);

  expect(headings?.map((h) => h.replace(/<[^>]+>/g, "").trim())).toEqual([
    "1. How often it fails",
    "2. What reviewers want",
  ]);
  expect(markup).not.toContain("<ol");
});

test("a Tag column draws chips from every tag in the cell", () => {
  const rows = /<gw-table[^>]*\srows="([^"]*)"/.exec(build())?.[1] ?? "";

  expect(rows.replaceAll("&quot;", '"')).toContain(
    '"chips":[{"text":"template","tone":"accent"},{"text":"opinion","tone":"neutral"}]',
  );
});

test("a mermaid fence is a diagram, and the page carries Mermaid for it", () => {
  const markup = build(source, {
    assets: { ...assets, mermaid: "globalThis.mermaid = {}" },
  });

  expect(markup).toMatch(/<gw-diagram[^>]*>flowchart LR/);
  expect(markup).toContain("globalThis.mermaid");
  expect(build()).not.toContain("globalThis.mermaid");
});

test("a Stats section is a strip of tiles under the summary, not a section", () => {
  const markup = build(
    source.replace(
      "## What it asks for",
      "## Stats\n\n- Sources read: 3\n\n## What it asks for",
    ),
  );

  expect(markup).toContain('class="gw-report-stats"');
  expect(markup).toContain("<strong>3</strong>");
  expect(markup).not.toContain('id="stats"');
  expect(markup.indexOf('class="gw-report-stats"')).toBeGreaterThan(
    markup.indexOf("<gw-alert"),
  );
});

const rowsOf = (markup: string) =>
  (/<gw-table[^>]*\srows="([^"]*)"/.exec(markup)?.[1] ?? "").replaceAll(
    "&quot;",
    '"',
  );

const columnsOf = (markup: string) =>
  (/<gw-table[^>]*\scolumns="([^"]*)"/.exec(markup)?.[1] ?? "").replaceAll(
    "&quot;",
    '"',
  );

test("underscore emphasis in a gap is emphasis, not literal underscores", () => {
  const markup = build(
    source.replace(
      "*Gap*: not measured.",
      "_Gap_: not measured, see snake_case.",
    ),
  );

  expect(markup).toContain("<em>Gap</em>: not measured, see snake_case.");
  expect(markup).not.toContain("_Gap_");
});

test("only the table's longest text column takes the spare width", () => {
  const markup = build(
    source.replace(
      "| Part | Tag |\n| --- | --- |\n| Breaking change | `template`, `opinion` |",
      "| Part | What it asks for | Tag |\n| --- | --- | --- |\n| Title | A sentence that runs on for a good while | `template` |",
    ),
  );

  expect(JSON.parse(columnsOf(markup))).toEqual([
    { id: "c0", header: "Part" },
    { id: "c1", header: "What it asks for", wide: true },
    { id: "c2", header: "Tag" },
  ]);
});

test("a cell that is only a link keeps it, and a link among text is dropped with a warning", () => {
  const warnings: string[] = [];

  const markup = build(
    source.replace(
      "| Part | Tag |\n| --- | --- |\n| Breaking change | `template`, `opinion` |",
      "| Part | Tag |\n| --- | --- |\n| [Linked](https://example.test/a) | `template` |\n| Text with [a link](https://example.test/b) | `template` |",
    ),
    { warn: (message) => warnings.push(message) },
  );

  expect(rowsOf(markup)).toContain(
    '"c0":{"text":"Linked","href":"https://example.test/a"}',
  );
  expect(rowsOf(markup)).toContain('"c0":"Text with a link"');
  expect(warnings).toHaveLength(1);
  expect(warnings[0]).toContain("Text with a link");
});

test("a link-only cell with an unsafe address isn't a mixed cell, so it doesn't warn", () => {
  const warnings: string[] = [];

  build(
    source.replace(
      "| Part | Tag |\n| --- | --- |\n| Breaking change | `template`, `opinion` |",
      "| Part | Tag |\n| --- | --- |\n| [Odd](javascript:alert(1)) | `template` |",
    ),
    { warn: (message) => warnings.push(message) },
  );

  expect(warnings).toEqual([]);
});

test("tags in a Tag cell split on a comma with or without a space", () => {
  const markup = build(
    source.replace(
      "`template`, `opinion`",
      "`template`,`opinion`,  `measured`",
    ),
  );

  expect(rowsOf(markup)).toContain(
    '"chips":[{"text":"template","tone":"accent"},{"text":"opinion","tone":"neutral"},{"text":"measured","tone":"info"}]',
  );
});

test("the first intro paragraph is the header's description and isn't repeated in the body", () => {
  const markup = build();

  expect(
    markup.match(/<gw-page-header[^>]*description="What was read/g),
  ).toHaveLength(1);
  expect(markup).toContain(
    '<meta name="description" content="What was read, on a day." />',
  );
  expect(markup).not.toMatch(/<p[^>]*>What was read, on a day\./);
  expect(markup).toContain("stated in the template");
});

test("a long description is cut at a word, with an ellipsis, and the body keeps it whole", () => {
  const long = Array.from({ length: 80 }, (_, i) => `word${i}`).join(" ");
  const markup = build(source.replace("What was read, on a day.", long));

  const description = /<meta name="description" content="([^"]*)"/.exec(
    markup,
  )?.[1];

  expect(markup).toContain(`>${long}</p>`);

  expect(description?.endsWith("…")).toBe(true);
  expect(description?.length).toBeLessThanOrEqual(301);
  expect(long.startsWith(description?.slice(0, -1) ?? "?")).toBe(true);
  expect(description?.slice(0, -1).split(" ").at(-1)).toMatch(/^word\d+$/);
});

test("an empty Stats section draws nothing", () => {
  const markup = build(
    source.replace("## What it asks for", "## Stats\n\n## What it asks for"),
  );

  expect(markup).not.toContain('class="gw-report-stats"');
  expect(markup).not.toContain('id="stats"');
});

test("sections with the same title get their own anchors", () => {
  const markup = build(`${source}\n\n## Sources\n\n- Again.\n`);

  expect(markup).toContain('id="sources"');
  expect(markup).toContain('id="sources-2"');
});

test("the page passes the Inbox check", () => {
  expect(checkPage(build()).errors).toEqual([]);
});

test("a findings file needs a title and a summary that opens with a list", () => {
  expect(() => build(source.replace("# Findings: A question", ""))).toThrow(
    "Title",
  );
  expect(() =>
    build(source.replace("- One answer (`documented`).", "Prose.")),
  ).toThrow("Summary");
  expect(() => build("# T\n")).toThrow("Summary");
});
