/**
 * Property tests for timing sweep math: axis ticks, monotonic sweep progress
 * and playhead opacity bounds hold for every valid configuration.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";

import {
  axisTicks,
  isAxisValid,
  playheadOpacity,
  sweepValue,
} from "./video-sweep.ts";

propTest(
  "every whole multiple step * k produces k + 1 sorted ticks from 0 to max",
  property(
    gen.int({ min: 1, max: 500 }),
    gen.int({ min: 1, max: 12 }),
    (step, count) => {
      const max = step * count;

      expect(isAxisValid(max, step)).toBe(true);

      const ticks = axisTicks(max, step);

      expect(ticks).toHaveLength(count + 1);
      expect(ticks[0]).toBe(0);
      expect(ticks.at(-1)).toBe(max);

      for (let i = 1; i < ticks.length; i += 1) {
        const current = ticks[i];
        const previous = ticks[i - 1];

        expect(current).toBeDefined();
        expect(previous).toBeDefined();

        if (current !== undefined && previous !== undefined) {
          expect(current).toBeGreaterThan(previous);
        }
      }
    },
  ),
);

propTest(
  "sweepValue is monotonically non-decreasing and stays within [0, max]",
  property(
    gen.int({ min: 1, max: 120 }),
    gen.int({ min: 1, max: 30 }),
    gen.int({ min: 0, max: 100 }),
    gen.int({ min: 0, max: 100 }),
    (max, speed, aTenths, bTenths) => {
      const t1 = Math.min(aTenths, bTenths) / 10;
      const t2 = Math.max(aTenths, bTenths) / 10;
      const v1 = sweepValue(t1, 0, max, "s", speed);
      const v2 = sweepValue(t2, 0, max, "s", speed);

      expect(v1).toBeGreaterThanOrEqual(0);
      expect(v2).toBeLessThanOrEqual(max);
      expect(v2).toBeGreaterThanOrEqual(v1);
    },
  ),
);

propTest(
  "playheadOpacity is 1 during sweep and 0 once fade-out completes",
  property(
    gen.int({ min: 1, max: 60 }),
    gen.int({ min: 1, max: 20 }),
    (sweepTenths, fadeTenths) => {
      const sweepSecs = sweepTenths / 10;
      const fadeSecs = fadeTenths / 10;

      expect(playheadOpacity(sweepSecs * 0.5, 0, sweepSecs, fadeSecs)).toBe(1);
      expect(
        playheadOpacity(sweepSecs + fadeSecs + 0.01, 0, sweepSecs, fadeSecs),
      ).toBe(0);
    },
  ),
);
