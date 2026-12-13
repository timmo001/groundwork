/**
 * Property tests for `transitionName`: different ids give different names,
 * since two elements sharing one stop the whole view transition, and every
 * name is one CSS takes as a name rather than a keyword.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";

// The module builds its view transition sheet and its element base as it
// loads; the names under test are plain strings, so empty stand-ins do
Object.assign(globalThis, {
  CSSStyleSheet: class {
    replaceSync() {}
  },
  HTMLElement: class {},
});

const { transitionName } = await import("./motion.js");

const part = gen.stringOf(
  // Few characters, so ids that only differ in what a name can't hold meet
  gen.constantFrom("a", "1", " ", ".", "_", "-", "é"),
  { minLength: 1, maxLength: 2 },
);

const parts = gen.array(part, { minLength: 1, maxLength: 2 });

propTest(
  "different ids give different names",
  property(parts, parts, (first, second) => {
    // Parts are joined with hyphens, so only the joined ids have to differ
    if (first.join("-") === second.join("-")) return;

    expect(
      transitionName(...first),
      `${JSON.stringify(first)} and ${JSON.stringify(second)}`,
    ).not.toBe(transitionName(...second));
  }),
);

propTest(
  "every name is a name, not a keyword",
  property(
    gen.constantFrom(
      "none",
      "auto",
      "match-element",
      "a b",
      "1",
      "-a",
      " a",
      "",
    ),
    (id) => {
      const name = transitionName(id);

      expect(name, "ident").toMatch(/^[a-zA-Z_][\w-]*$/);
      expect(["none", "auto", "match-element"], "keyword").not.toContain(name);
    },
  ),
);
