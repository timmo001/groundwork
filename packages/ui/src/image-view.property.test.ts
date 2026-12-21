/**
 * Property tests for how a picture sizes to a window: whole it never exceeds
 * its own size or the window and keeps its shape, and the zoom to actual size
 * makes it exactly its own size. Stepping never leaves the pictures there are.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { actualLevel, fitImage, stepIndex } from "./image-view.js";

const side = gen.int(1, 8000);

propTest(
  "a picture shows within its own size and the window, in its own shape",
  property(side, side, side, side, (nw, nh, sw, sh) => {
    const fitted = fitImage(
      { width: nw, height: nh },
      { width: sw, height: sh },
    );

    expect(fitted.width, "width").toBeLessThanOrEqual(Math.min(nw, sw) + 1e-6);
    expect(fitted.height, "height").toBeLessThanOrEqual(
      Math.min(nh, sh) + 1e-6,
    );
    expect(fitted.width / fitted.height, "shape").toBeCloseTo(nw / nh, 5);

    // The largest that fits: against the window, or at its own size
    const touches =
      Math.abs(fitted.width - sw) < 1e-6 ||
      Math.abs(fitted.height - sh) < 1e-6 ||
      (fitted.width === nw && fitted.height === nh);

    expect(touches, "largest").toBe(true);
  }),
);

propTest(
  "actual size is one picture pixel per CSS pixel",
  property(side, side, side, side, (nw, nh, sw, sh) => {
    const fitted = fitImage(
      { width: nw, height: nh },
      { width: sw, height: sh },
    );

    const level = actualLevel({ width: nw, height: nh }, fitted);

    expect(level, "never below whole").toBeGreaterThanOrEqual(1);
    expect(fitted.width * level, "width").toBeCloseTo(nw, 4);
    expect(fitted.height * level, "height").toBeCloseTo(nh, 4);
  }),
);

propTest(
  "stepping stays among the pictures",
  property(
    gen.int(1, 12),
    gen.array(gen.constantFrom(-1 as const, 1 as const), { maxLength: 30 }),
    (count, steps) => {
      let index = 0;

      for (const by of steps) index = stepIndex(index, by, count) ?? index;

      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(count);
    },
  ),
);
