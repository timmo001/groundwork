/**
 * Property tests for `solveLightness`: when a color can reach a contrast
 * target against another, the lightness it solves for reaches it.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import {
  contrast,
  solveLightness,
  withLightness,
  type Oklch,
} from "./color.ts";

const color = gen
  .tuple(
    gen.int({ min: 0, max: 20 }),
    gen.int({ min: 0, max: 8 }),
    gen.int({ min: 0, max: 11 }),
  )
  .map(([l, c, h]): Oklch => ({ l: l / 20, c: c / 20, h: h * 30 }));

const target = gen.constantFrom(1.5, 3, 4.5, 7);

const direction = gen.constantFrom("lighter" as const, "darker" as const);

propTest(
  "solveLightness reaches a target the extreme reaches",
  property(color, color, target, direction, (fill, against, goal, way) => {
    const extreme = withLightness(fill, way === "lighter" ? 1 : 0);

    if (contrast(extreme, against) < goal) return;

    expect(
      contrast(solveLightness(fill, against, goal, way), against),
      "contrast",
    ).toBeGreaterThanOrEqual(goal);
  }),
);
