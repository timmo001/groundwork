/**
 * Unit tests for moving times onto a clip with parts taken out.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";

import { remapStepTime, remapTime } from "./clip-time.ts";

describe("remapTime and remapStepTime", () => {
  const segments = [
    { sourceStart: 1, sourceEnd: 3, cutStart: 0, cutEnd: 2, speed: 1 },
    { sourceStart: 6, sourceEnd: 9, cutStart: 2, cutEnd: 5, speed: 1 },
  ];

  test("maps source timestamps inside kept segments and drops cut-out pauses", () => {
    expect(remapTime(0.5, segments)).toBeUndefined();
    expect(remapTime(1.5, segments)).toBeCloseTo(0.5, 5);
    expect(remapTime(4.5, segments)).toBeUndefined();
    expect(remapTime(7.25, segments)).toBeCloseTo(3.25, 5);
  });

  test("snaps step boundaries in pauses to the start of the next kept segment", () => {
    expect(remapStepTime(0.2, segments)).toBe(0);
    expect(remapStepTime(4.5, segments)).toBe(2);
    expect(remapStepTime(12, segments)).toBe(5);
  });
});
