/**
 * Tests for `parseDuration`, which reads the motion tokens: a production
 * build writes them in seconds, so a reader that assumed milliseconds ran
 * every fade in under a frame.
 *
 * @module
 */
import { expect, test } from "bun:test";

// The module builds its view transition sheet and its element base as it
// loads; the parser under test reads plain strings, so empty stand-ins do
Object.assign(globalThis, {
  CSSStyleSheet: class {
    replaceSync() {}
  },
  HTMLElement: class {},
});

const { parseDuration } = await import("./motion.js");

test("reads seconds and milliseconds", () => {
  expect(parseDuration(".15s", 0)).toBe(150);
  expect(parseDuration("0.35s", 0)).toBe(350);
  expect(parseDuration("150ms", 0)).toBe(150);
  expect(parseDuration(" 1ms", 0)).toBe(1);
});

test("reads a zero time as zero", () => {
  expect(parseDuration("0ms", 250)).toBe(0);
  expect(parseDuration("0s", 250)).toBe(0);
});

test("falls back on anything that isn't a time", () => {
  expect(parseDuration("", 250)).toBe(250);
  expect(parseDuration("fast", 250)).toBe(250);
  expect(parseDuration("150", 250)).toBe(250);
  expect(parseDuration("150px", 250)).toBe(250);
  expect(parseDuration("-150ms", 250)).toBe(250);
});
