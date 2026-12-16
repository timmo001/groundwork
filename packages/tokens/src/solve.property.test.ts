/**
 * Property tests for the solver: a core theme from any dark background and
 * any colorful accent meets every contrast target in every mode, since a new
 * theme is just those two inputs.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { Schema } from "effect";
import base from "../themes/base.json";
import { toHex } from "./color.ts";
import { SolvedTheme } from "./schema.ts";
import { check, resolve } from "./solve.ts";

const baseTheme = Schema.decodeUnknownSync(SolvedTheme)(base);

const hue = gen.int({ min: 0, max: 11 }).map((step) => step * 30);

/** A dark background, as core themes have: near black with a slight tint. */
const background = gen
  .tuple(gen.int({ min: 12, max: 28 }), gen.int({ min: 0, max: 4 }), hue)
  .map(([l, c, h]) => toHex({ l: l / 100, c: c / 100, h }));

/** An accent with real color, from dim to bright. */
const accent = gen
  .tuple(gen.int({ min: 45, max: 85 }), gen.int({ min: 5, max: 20 }), hue)
  .map(([l, c, h]) => toHex({ l: l / 100, c: c / 100, h }));

propTest(
  "a theme from any background and accent meets its targets",
  { timeout: 60_000 },
  property(background, accent, (backgroundHex, accentHex) => {
    const theme = resolve(
      { ...baseTheme, background: backgroundHex, accent: accentHex },
      baseTheme.style,
    );

    const failing = check(theme)
      .filter(({ passes }) => !passes)
      .map(
        ({ mode, role, ratio, target }) =>
          `${mode} ${role} ${ratio.toFixed(2)}/${target}`,
      );

    expect(failing, `${backgroundHex} ${accentHex}`).toEqual([]);
  }),
);
