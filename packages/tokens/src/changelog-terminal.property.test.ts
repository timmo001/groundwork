/**
 * Property tests for `formatReleaseNotes`: its terminal text never runs past
 * its width, counting the columns a character takes, so wide ones such as
 * CJK and emoji take two.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { formatReleaseNotes, type ReleaseNotes } from "./changelog.ts";

const word = gen.constantFrom("card", "menu", "東京", "新機能", "\u{1F600}");

const words = gen
  .array(word, { minLength: 1, maxLength: 12 })
  .map((parts) => parts.join(" "));

const label = gen.constantFrom("Fixed", "New", "新機能");

propTest(
  "terminal text fits its width",
  property(
    words,
    gen.array(gen.tuple(label, words), { minLength: 1, maxLength: 3 }),
    gen.int({ min: 30, max: 60 }),
    (summary, highlights, width) => {
      const release: ReleaseNotes = {
        version: "1.0.0",
        date: undefined,
        url: undefined,
        prerelease: false,
        summary,
        highlights: highlights.map(([name, text]) => ({
          label: name,
          kind: undefined,
          tone: "neutral",
          text,
        })),
        breaking: [],
        notes: "",
      };

      for (const line of formatReleaseNotes([release], { width }).split("\n")) {
        expect(Bun.stringWidth(line), JSON.stringify(line)).toBeLessThanOrEqual(
          width,
        );
      }
    },
  ),
);
