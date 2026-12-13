/**
 * Property tests for reading other apps' themes: a `colors.toml` reads the
 * same however its strings are quoted or commented, and two themes with
 * different names and colors are never taken for one.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { Result } from "effect";
import { omarchyTheme } from "./omarchy.ts";
import type { Palette } from "./schema.ts";
import { colorsTomlPalette, sameTheme } from "./translate.ts";

const colors = {
  mode: "dark",
  accent: "#7aa2f7",
  selection: "#292e42",
  muted: "#414868",
  background: "#1a1b26",
  dark_background: "#13141c",
  lighter_background: "#24283b",
  foreground: "#a9b1d6",
  light_foreground: "#b4bee6",
  bright_foreground: "#c0caf5",
  red: "#f7768e",
  yellow: "#e0af68",
  green: "#9ece6a",
  blue: "#7aa2f7",
  magenta: "#ad8ee6",
  color0: "#15161e",
  color4: "#7aa2f7",
};

/** TOML's two string quotes, and a comment after the value or none. */
const style = gen.tuple(
  gen.constantFrom('"', "'"),
  gen.constantFrom("", " # from the theme", "  #note"),
);

const toml = ([quote, comment]: readonly [string, string]) =>
  Object.entries(colors)
    .map(([key, value]) => `${key} = ${quote}${value}${quote}${comment}`)
    .join("\n");

propTest(
  "colors.toml reads the same however it's quoted or commented",
  property(style, (written) => {
    const text = toml(written);

    expect(colorsTomlPalette(text).background, "flat").toBe(colors.background);
    expect(colorsTomlPalette(text).ansi[4], "flat ansi").toBe(colors.color4);

    const theme = omarchyTheme(text);

    expect(Result.isSuccess(theme), "omarchy decodes").toBe(true);

    if (Result.isSuccess(theme)) {
      expect(theme.success.palette.background, "omarchy").toBe(
        colors.background,
      );
    }
  }),
);

const palette = (shade: string): Palette => ({
  lower: shade,
  background: shade,
  raised: shade,
  border: shade,
  text: shade,
  muted: shade,
  accent: shade,
  info: shade,
  success: shade,
  important: shade,
  warning: shade,
  danger: shade,
});

const name = gen.constantFrom("Nord", "Tokyo Night", "東京", "夜", "Роза");

propTest(
  "themes with different names and colors are different themes",
  property(name, name, (first, second) => {
    if (first === second) return;

    expect(
      sameTheme(
        { name: first, palette: palette("#000000") },
        { name: second, palette: palette("#ffffff") },
      ),
      `${first} and ${second}`,
    ).toBe(false);
  }),
);
