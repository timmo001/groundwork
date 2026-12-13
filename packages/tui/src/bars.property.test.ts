/**
 * Property tests for the header and help bars: neither writes a line wider
 * than the terminal, counting the columns a character takes, so wide ones
 * such as CJK and emoji take two.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { formatHeaderBar } from "./header-bar.ts";
import { formatHelpBar } from "./help-bar.ts";
import { DEFAULT_THEME } from "./theme.ts";

const word = gen.constantFrom(
  "host",
  "kestrel",
  "東京",
  "\u{1F600}ok",
  "日本語",
);

/** The terminal columns each line of a styled text takes. */
const lineWidths = (chunks: readonly { readonly text: string }[]) =>
  chunks
    .map((chunk) => chunk.text)
    .join("")
    .split("\n")
    .map((line) => Bun.stringWidth(line));

propTest(
  "the header bar fits its width",
  property(
    gen.array(word, { minLength: 0, maxLength: 4 }),
    gen.int({ min: 24, max: 50 }),
    (details, width) => {
      const bar = formatHeaderBar(
        DEFAULT_THEME,
        ["App"],
        { tone: "ok", label: "Connected", details },
        width,
      );

      for (const used of lineWidths(bar.chunks)) {
        expect(used, `${JSON.stringify(details)} in ${width}`).toBeLessThan(
          width,
        );
      }
    },
  ),
);

propTest(
  "the help bar wraps to its columns",
  property(
    gen.array(gen.tuple(word, word), { minLength: 1, maxLength: 6 }),
    gen.int({ min: 20, max: 40 }),
    (pairs, columns) => {
      const bar = formatHelpBar(
        DEFAULT_THEME,
        pairs.map(([key, action]) => ({ key, action })),
        undefined,
        columns,
      );

      for (const used of lineWidths(bar.chunks)) {
        expect(
          used,
          `${JSON.stringify(pairs)} in ${columns}`,
        ).toBeLessThanOrEqual(columns);
      }
    },
  ),
);
