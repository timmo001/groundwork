/**
 * Property tests for the Markdown reader: whatever text goes in, the markup
 * that comes out holds no element the Inbox would block and no link with a
 * script scheme, since findings are written by agents from what they read.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";

import { checkPage } from "./check.ts";
import { markdownRenderer, parseMarkdown } from "./markdown.ts";

const md = markdownRenderer(new Map([["documented", "info"]] as const));

/** Markdown marks, markup that would load a file, and links of every scheme. */
const text = gen.stringOf(
  gen.constantFrom(
    "a",
    " ",
    "`",
    "*",
    "**",
    "[",
    "]",
    "(",
    ")",
    "|",
    "<",
    "&",
    '"',
    "`documented`",
    " (`documented`)",
    "[x](javascript:alert(1))",
    "[x](JAVASCRIPT:alert(1))",
    "[x](data:text/html,y)",
    "[x](https://example.test/a)",
    '<script src="https://cdn.example/a.js"></script>',
    '"><iframe src="//cdn.example/f">',
    "<link rel=stylesheet href=//cdn.example/s.css>",
  ),
  { maxLength: 6 },
);

propTest(
  "inline text stays text: nothing blocked, no script link",
  property(text, (input) => {
    const out = md.inline(input);

    expect(checkPage(`<!doctype html><body>${out}</body>`).errors).toEqual([]);
    expect(out.toLowerCase()).not.toContain('href="javascript:');
    expect(out.toLowerCase()).not.toContain('href="data:');
    expect(out).not.toContain("<script");
    expect(out).not.toContain("<iframe");
  }),
);

propTest(
  "any document parses, and its lists draw without anything blocked",
  property(
    gen.array(
      gen.tuple(
        gen.constantFrom("", "- ", "1. ", "  - ", "   2. ", "| ", "```", "# "),
        text,
      ),
      { maxLength: 5 },
    ),
    (lines) => {
      const blocks = parseMarkdown(
        lines.map(([marker, rest]) => marker + rest).join("\n"),
      );

      for (const block of blocks) {
        if (block.type !== "list") continue;

        expect(
          checkPage(`<!doctype html><body>${md.list(block.items)}</body>`)
            .errors,
        ).toEqual([]);
      }
    },
  ),
);
