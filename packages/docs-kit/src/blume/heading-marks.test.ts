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
});
