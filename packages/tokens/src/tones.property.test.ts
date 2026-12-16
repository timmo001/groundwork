/**
 * Property tests for app tones: a tone from any color meets the status
 * contrast target on every text surface of every built-in theme, in every
 * mode, as `appToneRoles` promises, since an app's tones are its own and
 * can start anywhere. A tone on the far side of some surfaces is moved
 * against the one it reads worst on once moved, so it meets all of them.
 *
 * @module
 */
import { expect, test } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { Schema } from "effect";
import base from "../themes/base.json" with { type: "json" };
import bridge from "../themes/bridge.json" with { type: "json" };
import glazing from "../themes/glazing.json" with { type: "json" };
import slate from "../themes/slate.json" with { type: "json" };
import snag from "../themes/snag.json" with { type: "json" };
import survey from "../themes/survey.json" with { type: "json" };
import { optionalThemeDocuments } from "./choices.ts";
import { contrast, toHex } from "./color.ts";
import { SolvedTheme, Theme } from "./schema.ts";
import { modes, resolve, targets } from "./solve.ts";
import { appToneRoles } from "./tones.ts";

const baseStyle = Schema.decodeUnknownSync(SolvedTheme)(base).style;

const themes = [
  base,
  glazing,
  survey,
  slate,
  bridge,
  snag,
  ...optionalThemeDocuments,
].map((document) =>
  resolve(Schema.decodeUnknownSync(Theme)(document), baseStyle),
);

const textSurfaces = [
  "surface-lower",
  "surface-low",
  "surface-default",
  "surface-raised",
  "surface-overlay",
] as const;

/** Every surface where the tone misses the target, as `theme mode surface ratio`. */
const misses = (hex: string) =>
  themes.flatMap((theme) =>
    modes.flatMap((mode) => {
      const roles = theme.modes[mode];

      if (roles === undefined) return [];
      const dark = mode !== "light";
      const text = appToneRoles({ tone: hex }, roles, dark).tone;

      if (text === undefined) return [`${theme.id} ${mode} missing`];

      const surfaces = textSurfaces.flatMap((surface) => {
        const color = roles[surface];

        return color === undefined ? [] : [[surface, color] as const];
      });

      return surfaces.flatMap(([surface, color]) => {
        const ratio = contrast(text, color);

        return ratio >= targets.status - 0.005
          ? []
          : [`${theme.id} ${mode} ${surface} ${ratio.toFixed(2)}`];
      });
    }),
  );

/** Any starting color, from black to white, gray to vivid. */
const tone = gen
  .tuple(
    gen.int({ min: 0, max: 20 }),
    gen.int({ min: 0, max: 8 }),
    gen.int({ min: 0, max: 11 }),
  )
  .map(([l, c, h]) => toHex({ l: l / 20, c: c / 40, h: h * 30 }));

propTest(
  "a tone from any color meets the status target on every surface",
  { timeout: 60_000 },
  property(tone, (hex) => {
    expect(misses(hex), hex).toEqual([]);
  }),
);

test("a tone darker than a dark mode's surfaces meets the target on all of them", () => {
  expect(misses("#1e293b")).toEqual([]);
  expect(misses("#000000")).toEqual([]);
});
