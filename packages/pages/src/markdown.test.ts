/**
 * The Markdown reader findings pages are written in: the blocks it parses
 * and the chips, code, bold, emphasis and links it draws inline. Text a
 * person or an agent writes stays text, and a link with a script scheme
 * never keeps its address.
 *
 * @module
 */
import { expect, test } from "bun:test";

import {
  markdownRenderer,
  parseMarkdown,
  plainMarkdown,
  safeHref,
} from "./markdown.ts";

const tags = new Map([
  ["documented", "info"],
  ["maintainer practice", "warning"],
] as const);

const md = markdownRenderer(tags);

/** Markup with the formatting between tags collapsed, so a test reads what's drawn. */
const flat = (markup: string) =>
  markup.replace(/\s+/g, " ").replace(/\s+>/g, ">").replace(/>\s+</g, "><");

test("blocks keep their order and kind", () => {
  const blocks = parseMarkdown(
    [
      "# Title",
      "",
      "Two lines",
      "of prose.",
      "",
      "| A | B |",
      "| --- | --- |",
      "| a\\|b | c |",
      "",
      "```mermaid",
      "flowchart LR",
      "  A --> B",
      "```",
    ].join("\r\n"),
  );

  expect(blocks.map((block) => block.type)).toEqual([
    "h",
    "p",
    "table",
    "fence",
  ]);
  expect(blocks[1]).toEqual({ type: "p", text: "Two lines of prose." });
  expect(blocks[2]).toEqual({
    type: "table",
    header: ["A", "B"],
    rows: [["a|b", "c"]],
  });
  expect(blocks[3]).toEqual({
    type: "fence",
    lang: "mermaid",
    text: "flowchart LR\n  A --> B",
  });
});

test("a table keeps every row, with or without dashes under its header", () => {
  const rows = [["1", "2"]];

  for (const under of ["|---|:-:|", "| --- | |", ""]) {
    const [block] = parseMarkdown(
      ["| A | B |", under, "| 1 | 2 |"].filter(Boolean).join("\n"),
    );

    expect(block).toEqual({ type: "table", header: ["A", "B"], rows });
  }
});

test("a fence takes any language, words after it and longer marks", () => {
  for (const [open, lang, close] of [
    ["```c++", "c++", "```"],
    ['```ts title="a.ts"', "ts", "```"],
    ["````md", "md", "````"],
  ] as const) {
    expect(parseMarkdown(`${open}\n# not a heading\n${close}\nAfter`)).toEqual([
      { type: "fence", lang, text: "# not a heading" },
      { type: "p", text: "After" },
    ]);
  }

  // Code on one line isn't a fence, and is still read
  expect(parseMarkdown("```code``` in a line\nmore")).toEqual([
    { type: "p", text: "```code``` in a line more" },
  ]);
});

test("a list keeps its nesting, wrapped lines and trailing paragraphs", () => {
  const [block] = parseMarkdown(
    [
      "1. First",
      "   wrapped",
      "   - child",
      "     more child",
      "   after the child",
      "2. Second",
    ].join("\n"),
  );

  expect(block?.type).toBe("list");

  if (block?.type !== "list") return;

  expect(block.items.map((item) => item.text)).toEqual([
    "First wrapped",
    "Second",
  ]);
  expect(block.items[0]?.ordered).toBe(true);
  expect(block.items[0]?.children[0]?.text).toBe("child more child");
  expect(block.items[0]?.trailing).toEqual(["after the child"]);
});

test("a code span naming a tag is a chip in its tone, another is code", () => {
  const out = flat(
    md.inline("Read `documented` and `maintainer practice`, not `x < y`."),
  );

  expect(out).toContain(
    '<gw-chip size="small" tone="info"><gw-dot tone="info" slot="icon"></gw-dot>documented</gw-chip>',
  );
  expect(out).toContain('tone="warning"><gw-dot tone="warning"');
  expect(out).toContain("maintainer practice</gw-chip>");
  expect(out).toContain("<code>x &lt; y</code>");
});

test("a parenthesis of only tags becomes bare chips, any other stays", () => {
  const bare = md.inline("A claim (`documented`, `maintainer practice`).");

  expect(bare).not.toContain("(");
  expect(bare.match(/<gw-chip/g)).toHaveLength(2);
  expect(md.inline("A claim (`documented` and more).")).toContain("(");
});

test("an unknown tag renders neutral when asked for as a chip", () => {
  expect(md.chip("nothing")).toContain('tone="neutral"');
  expect(md.tone("nothing")).toBe("neutral");
  expect(md.tone("documented")).toBe("info");
});

test("bold, emphasis and links render, and text is escaped", () => {
  expect(md.inline("**a <b>** and *c* [d](https://x.test/?a=1&b=2)")).toBe(
    '<strong>a &lt;b&gt;</strong> and <em>c</em> <a href="https://x.test/?a=1&amp;b=2">d</a>',
  );
});

test("a link keeps its address only when it's safe to follow", () => {
  expect(md.inline("[x](javascript:alert(1))")).toBe("x");
  expect(md.inline("[x](data:text/html,hi)")).toBe("x");
  expect(md.inline("[x](#part)")).toContain('href="#part"');
  expect(md.inline("[x](./a.md)")).toContain('href="./a.md"');
  expect(safeHref(" JavaScript:alert(1)")).toBeUndefined();
  expect(md.inline("[x](\u0001javascript:alert(1))")).toBe("x");
  expect(safeHref("mailto:a@b.test")).toBe("mailto:a@b.test");
});

test("underscore emphasis renders, and snake_case and URLs keep their underscores", () => {
  expect(md.inline("_Gap_: and _two words_")).toBe(
    "<em>Gap</em>: and <em>two words</em>",
  );
  expect(md.inline("a snake_case_name and file_name.ts")).toBe(
    "a snake_case_name and file_name.ts",
  );
  expect(md.inline("[a_b_c](https://x.test/a_b_c_d)")).toBe(
    '<a href="https://x.test/a_b_c_d">a_b_c</a>',
  );
  expect(md.inline("`_not_` code")).toBe("<code>_not_</code> code");
  expect(md.inline("_snake_case_ and _a_b_c_ end")).toBe(
    "<em>snake_case</em> and <em>a_b_c</em> end",
  );
  expect(plainMarkdown("_snake_case_")).toBe("snake_case");
});

test("plain text drops the marks", () => {
  expect(plainMarkdown("**a** `b` [c](https://x.test)")).toBe("a b c");
  expect(plainMarkdown("_a_ *b* snake_case")).toBe("a b snake_case");
  expect(plainMarkdown("**a *b* `c`**")).toBe("a b c");
});

test("asterisks that mark nothing stay, in text and in code", () => {
  for (const text of ["2 * 3 * 4", "2 ** 3 ** 4", "*.ts and *.js files"]) {
    expect(md.inline(text)).toBe(text);
    expect(plainMarkdown(text)).toBe(text);
  }

  expect(plainMarkdown("`src/**/*.ts` and `*.js`")).toBe(
    "src/**/*.ts and *.js",
  );
});
