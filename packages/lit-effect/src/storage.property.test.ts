/**
 * Property tests for `getStorage`, the store behind `@storage`: whatever text
 * sits in localStorage, hand-edited, stale or from another app, reading it
 * never throws and gives a value its Schema accepts or nothing, so the
 * property falls back to its default. A value written is read back the same
 * after a reload.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property, type Gen } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { Schema } from "effect";
import type { Json } from "./storage.ts";

const area = new Map<string, string>();

// The browser's window, as far as the store reaches: its storage and events
Object.assign(globalThis, {
  window: {
    localStorage: {
      getItem: (key: string) => area.get(key) ?? null,
      setItem: (key: string, value: string) => void area.set(key, value),
      removeItem: (key: string) => void area.delete(key),
    },
    addEventListener: () => undefined,
  },
});

const { getStorage } = await import("./storage.ts");

const View = Schema.Struct({
  view: Schema.Literals(["list", "board"]),
  size: Schema.Number,
  filter: Schema.optionalKey(Schema.String),
});

/** The store caches each key once it's read, so each case gets its own. */
let next = 0;

const freshKey = () => {
  next += 1;

  return `case:${next}`;
};

const leaf: Gen<Json> = gen.oneOf(
  gen.constant(null),
  gen.bool(),
  gen.int({ min: -2, max: 2 }),
  gen.constantFrom("list", "board", "grid", ""),
  gen.string({ maxLength: 3 }),
);

const json: Gen<Json> = gen.recursive(
  leaf,
  (self) =>
    gen.oneOf(
      gen.array(self, { maxLength: 3 }),
      gen.dictionary(gen.constantFrom("view", "size", "filter", "x"), self, {
        maxLength: 4,
      }),
    ),
  { maxDepth: 3 },
);

/** Text that might be kept: any string, any JSON, or a near miss of a view. */
const kept = gen.oneOf(
  gen.string({ maxLength: 12 }),
  json.map((value) => JSON.stringify(value)),
  gen
    .record({
      view: gen.constantFrom("list", "board", "grid", 1, null),
      size: gen.oneOf(gen.int({ min: -1, max: 3 }), gen.constant("2")),
    })
    .map((value) => JSON.stringify(value)),
  gen.constantFrom(
    "",
    "undefined",
    "{",
    '{"view":"list"}',
    '{"view":"list","size":1}',
    '{"__proto__":{"view":"list","size":1}}',
    '{"view":"board","size":1,"filter":null}',
    "[]",
    "null",
  ),
);

propTest(
  "any kept text reads as a valid value or nothing",
  property(kept, (text, cx) => {
    const key = freshKey();
    const store = getStorage("localStorage");

    area.set(key, text);

    let read: unknown;

    expect(() => {
      read = store.get(key, View);
    }, "read").not.toThrow();

    cx.collect(read === undefined ? "default" : "decoded");

    if (read !== undefined) expect(Schema.is(View)(read), text).toBe(true);
  }),
);

const shown = gen.constantFrom("list" as const, "board" as const);
const size = gen.int({ min: -3, max: 3 });

const view = gen.oneOf(
  gen.record({ view: shown, size }),
  gen.record({ view: shown, size, filter: gen.string({ maxLength: 4 }) }),
);

propTest(
  "a value written reads back the same after a reload",
  property(view, (value) => {
    const written = freshKey();
    const reloaded = freshKey();
    const store = getStorage("localStorage");

    store.set(written, View, value);

    // A reload starts with an empty cache, so read the kept text under a key
    // this page hasn't seen yet
    area.set(reloaded, area.get(written) ?? "");

    expect(store.get(reloaded, View), "reloaded").toEqual(value);
  }),
);
