/**
 * Property tests for `parseReleaseNotes`: notes in Groundwork's format read
 * back as written, text it cuts stays whole characters, and a code block in
 * a section doesn't cut the section short.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import {
  maxHighlightLength,
  maxSummaryLength,
  parseReleaseNotes,
} from "./changelog.ts";

const release = { version: "1.0.0" };

const word = gen.constantFrom("card", "fix", "menu", "list", "back", "sheet");

const words = gen
  .array(word, { minLength: 1, maxLength: 6 })
  .map((parts) => parts.join(" "));

const kind = gen.constantFrom("New", "Changed", "Fixed", "Removed", "Security");

propTest(
  "notes in the format read back as written",
  property(
    words,
    gen.array(gen.tuple(kind, words), { minLength: 1, maxLength: 5 }),
    (summary, highlights) => {
      const notes = parseReleaseNotes(
        [
          summary,
          "",
          "### Highlights",
          "",
          ...highlights.map(([label, text]) => `- **${label}:** ${text}`),
        ].join("\n"),
        release,
      );

      expect(notes.summary, "summary").toBe(summary);

      expect(
        notes.highlights.map(({ label, text }) => [label, text]),
        "highlights",
      ).toEqual(highlights);
    },
  ),
);

/** Text long enough to be cut, with emoji that take two UTF-16 units. */
const long = (length: number) =>
  gen.stringOf(gen.constantFrom("a", "b", " ", "\u{1F600}"), {
    minLength: length - 20,
    maxLength: length + 20,
  });

propTest(
  "cut text keeps whole characters",
  property(
    long(maxSummaryLength),
    long(maxHighlightLength),
    (summary, text) => {
      const notes = parseReleaseNotes(
        `x${summary}\n\n### Highlights\n\n- **Fixed:** x${text}`,
        release,
      );

      expect(notes.summary.isWellFormed(), JSON.stringify(notes.summary)).toBe(
        true,
      );

      for (const { text: cut } of notes.highlights) {
        expect(cut.isWellFormed(), JSON.stringify(cut)).toBe(true);
      }
    },
  ),
);

propTest(
  "a code block in Breaking keeps every item",
  property(
    gen.array(words, { minLength: 2, maxLength: 4 }),
    gen.int({ min: 0, max: 2 }),
    (breaks, at) => {
      const lines = breaks.flatMap((text, index) => [
        `- ${text}`,
        ...(index === Math.min(at, breaks.length - 2)
          ? [
              "",
              "```sh",
              "# before",
              "- not an item",
              "tool --port 8080",
              "```",
              "",
            ]
          : []),
      ]);

      const notes = parseReleaseNotes(
        ["Summary.", "", "### Breaking", "", ...lines].join("\n"),
        release,
      );

      expect(notes.breaking, "breaking").toEqual(breaks);
    },
  ),
);
