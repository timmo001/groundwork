/**
 * Property tests for `listIndex`, the moves `gw-menu-button`,
 * `gw-context-menu` and `gw-option-list` share: every move lands on an item,
 * the arrows wrap at the ends, the page keys stop there, and an empty list
 * or another key moves nowhere.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { listIndex } from "./keys.js";

const moves = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"];

const key = gen.constantFrom(...moves);

/** A list's length and an index in it, or -1 with nothing focused yet. */
const list = gen
  .tuple(gen.int({ min: 1, max: 10 }), gen.int({ min: 0, max: 11 }))
  .map(([length, at]) => ({ length, index: Math.min(at, length) - 1 }));

const page = gen.int({ min: 1, max: 12 });

propTest(
  "listIndex always lands on an item",
  property(key, list, page, (move, { length, index }, size) => {
    const next = listIndex(move, index, length, size);

    expect(next, "defined").toBeDefined();
    expect(next ?? -1, "at least 0").toBeGreaterThanOrEqual(0);
    expect(next ?? length, "below length").toBeLessThan(length);
  }),
);

propTest(
  "listIndex arrows step one and wrap at the ends",
  property(list, ({ length, index }) => {
    const last = length - 1;

    expect(listIndex("ArrowDown", index, length), "down").toBe(
      index >= last ? 0 : index + 1,
    );
    expect(listIndex("ArrowUp", index, length), "up").toBe(
      index <= 0 ? last : index - 1,
    );
  }),
);

propTest(
  "listIndex page keys jump and stop at the ends",
  property(list, page, ({ length, index }, size) => {
    const last = length - 1;
    const from = Math.max(0, index);

    expect(listIndex("PageDown", from, length, size), "page down").toBe(
      Math.min(last, from + size),
    );
    expect(listIndex("PageUp", from, length, size), "page up").toBe(
      Math.max(0, from - size),
    );
  }),
);

propTest(
  "listIndex leaves an empty list and other keys alone",
  property(
    gen.constantFrom(...moves, "Enter", "a", "Tab", "ArrowLeft"),
    list,
    (move, { length, index }) => {
      expect(listIndex(move, index, 0), "empty").toBeUndefined();

      if (!moves.includes(move)) {
        expect(listIndex(move, index, length), "other key").toBeUndefined();
      }
    },
  ),
);
