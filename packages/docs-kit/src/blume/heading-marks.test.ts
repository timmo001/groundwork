/**
 * Tests for taking heading marks out of built Markdown. A mark left in shows
 * only to agents, and one taken out of a code block changes what a page says.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";

import { withoutHeadingMarks } from "./heading-marks.ts";

describe("withoutHeadingMarks", () => {
  test("takes the marks off headings", () => {
    expect(
      withoutHeadingMarks(
        "## Install [#install]\r\n### A `b` [toc] {#a--b}\n## C [!toc] ##\n> ## D \\{#d\\}",
      ),
    ).toBe("## Install\r\n### A `b`\n## C ##\n> ## D");
  });

  test("leaves code and other lines as written", () => {
    const markdown = [
      "````md",
      "```",
      "## Example [#example]",
      "````",
      "~~~",
      "## Example [#example]",
      "~~~",
      "See [#install] and [a](#b).",
      "    ## Indented [#code]",
    ].join("\n");

    expect(withoutHeadingMarks(markdown)).toBe(markdown);
  });

  test("ignores inline triple-backtick spans and 4-space indented fences", () => {
    const markdown = [
      "```inline```",
      "## After inline [#after-inline]",
      "```a`b",
      "## After bad info [#after-bad-info]",
      "    ```",
      "## After 4-space [#after-4-space]",
      "\t```",
      "## After tab [#after-tab]",
    ].join("\n");

    expect(withoutHeadingMarks(markdown)).toBe(
      [
        "```inline```",
        "## After inline",
        "```a`b",
        "## After bad info",
        "    ```",
        "## After 4-space",
        "\t```",
        "## After tab",
      ].join("\n"),
    );
  });

  test("respects CommonMark fence indentation and closing fences", () => {
    const markdown = [
      "   ```md",
      "## Inside [#inside]",
      "    ```",
      "## Still inside [#still-inside]",
      "``` extra",
      "## Also inside [#also-inside]",
      "~~~",
      "## Wrong char [#wrong-char]",
      "   ```   ",
      "## Outside [#outside]",
    ].join("\n");

    expect(withoutHeadingMarks(markdown)).toBe(
      [
        "   ```md",
        "## Inside [#inside]",
        "    ```",
        "## Still inside [#still-inside]",
        "``` extra",
        "## Also inside [#also-inside]",
        "~~~",
        "## Wrong char [#wrong-char]",
        "   ```   ",
        "## Outside",
      ].join("\n"),
    );
  });
});
