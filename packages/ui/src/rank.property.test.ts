/**
 * Property tests for `scoreText`: the positions it returns are where the
 * label is highlighted, so each has to point at the character it matched.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { scoreText } from "./rank.js";

const text = gen.stringOf(gen.constantFrom("a", "b", "A", "B", " ", "-", "İ"), {
  maxLength: 8,
});

const term = gen.stringOf(gen.constantFrom("a", "b"), {
  minLength: 1,
  maxLength: 3,
});

propTest(
  "scoreText positions point at the matched characters",
  property(text, term, (label, search) => {
    const match = scoreText(label, search);

    if (match === undefined) return;

    expect(match.score, "score").toBeGreaterThan(0);
    expect(match.score, "score").toBeLessThanOrEqual(1);
    expect(match.positions.length, "count").toBe(search.length);

    for (const [index, position] of match.positions.entries()) {
      expect(label.charAt(position).toLowerCase(), `position ${index}`).toBe(
        search.charAt(index),
      );
    }
  }),
);
