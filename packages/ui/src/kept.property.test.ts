/**
 * Property tests for reading kept view state back: whatever text sits in
 * storage under a key, JSON or not, `keptAt` gives a record or nothing, and
 * `textsOf` and `sizesOf` keep only text and sizes above 0, never throwing.
 * Bun has no DOM, so a bare `window` with a `localStorage` stands in before
 * it's imported.
 *
 * @module
 */
/// <reference types="bun" />
import { expect } from "bun:test";
import { gen, property, type Gen } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import type { Json } from "./element.js";

const stored = new Map<string, string>();

if (!("window" in globalThis))
  Reflect.set(globalThis, "window", new EventTarget());

Reflect.set(window, "localStorage", {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => stored.set(key, value),
  removeItem: (key: string) => stored.delete(key),
});

const { keep, keptAt, sizesOf, textsOf } = await import("./kept.js");

const leaf: Gen<Json> = gen.oneOf(
  gen.constant(null),
  gen.bool(),
  gen.int({ min: -2, max: 3 }),
  gen.float64(),
  gen.string({ maxLength: 3 }),
);

const json = gen.recursive<Json>(leaf, (self) =>
  gen.oneOf(
    gen.array(self, { maxLength: 4 }),
    gen.dictionary(gen.constantFrom("a", "b", "width"), self, { maxLength: 3 }),
  ),
);

/** What's in storage: JSON, mostly, or text that isn't. */
const text = gen.oneOf(
  json.map((value) => JSON.stringify(value)),
  gen.string({ maxLength: 6 }),
);

let keys = 0;

const isRecord = (
  value: Json | undefined,
): value is { readonly [key: string]: Json } =>
  value instanceof Object && !Array.isArray(value);

/** Whether a value is text: only text serializes in quotes. */
const isText = (value: Json) => JSON.stringify(value).startsWith('"');

/** Whether a value is a size: a finite number above 0, its own `Number`. */
const isSize = (value: Json) =>
  value === Number(value) && Number.isFinite(value) && Number(value) > 0;

propTest(
  "anything kept reads back as a record or nothing",
  property(text, (raw) => {
    // A key of its own, since the store caches each key once it's read
    keys += 1;

    const key = `kept-${keys}`;

    stored.set(key, raw);

    const kept = keptAt(key);

    expect(kept === undefined || isRecord(kept), "a record").toBe(true);

    // Keeping beside it holds what was there and adds the part
    keep(key, { open: true });
    expect(keptAt(key), "kept beside").toEqual({ ...kept, open: true });
  }),
);

propTest(
  "textsOf keeps only text",
  property(json, (value) => {
    const texts = textsOf(value);

    if (!Array.isArray(value)) {
      expect(texts, "not a list").toBeUndefined();

      return;
    }

    expect(texts, "only text").toEqual(value.filter(isText));
  }),
);

propTest(
  "sizesOf keeps only finite sizes above 0",
  property(json, (value) => {
    const sizes = sizesOf(value);

    if (!isRecord(value)) {
      expect(sizes, "not a record").toBeUndefined();

      return;
    }

    expect(JSON.stringify(sizes), "only sizes").toBe(
      JSON.stringify(
        Object.fromEntries(
          Object.entries(value).filter(([, size]) => isSize(size)),
        ),
      ),
    );
  }),
);
