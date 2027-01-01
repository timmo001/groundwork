/**
 * White letters on every `gw-mark` tile and on any color an app gives it, an
 * icon of a mark color on the page, a card and a hovered or selected row, in
 * every built-in theme and mode, and no name landing on a warning or danger
 * hue. Here rather than beside the element, as the themes are.
 *
 * @module
 */
import { expect, test } from "bun:test";
import { Schema } from "effect";
import {
  markHueNames,
  markHues,
  markIconLightness,
  markLightness,
} from "../../ui/src/mark.ts";
import base from "../themes/base.json" with { type: "json" };
import bridge from "../themes/bridge.json" with { type: "json" };
import glazing from "../themes/glazing.json" with { type: "json" };
import slate from "../themes/slate.json" with { type: "json" };
import snag from "../themes/snag.json" with { type: "json" };
import survey from "../themes/survey.json" with { type: "json" };
import { optionalThemeDocuments } from "./choices.ts";
import { contrast, fromHex, inGamut, toHex, type Oklch } from "./color.ts";
import { SolvedTheme, Theme } from "./schema.ts";
import { modes, resolve } from "./solve.ts";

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

const white = { l: 1, c: 0, h: 0 };

// color-mix in oklch, halfway, the shorter way around the hue circle
const mix = (a: Oklch, b: Oklch): Oklch => {
  const turn = ((b.h - a.h + 540) % 360) - 180;

  return {
    l: (a.l + b.l) / 2,
    c: (a.c + b.c) / 2,
    h: (a.h + turn / 2 + 360) % 360,
  };
};

// A browser may clip a color outside sRGB or lower its chroma, so both count
const clippedContrast = ({ l, c, h }: Oklch) => {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;

  const [red = 0, green = 0, blue = 0] = [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ].map((channel) => Math.min(1, Math.max(0, channel)));

  return 1.05 / (0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.05);
};

const onMark = (color: Oklch) =>
  Math.min(clippedContrast(color), contrast(white, inGamut(color)));

const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

// A translucent fill as it paints over a surface, mixed in sRGB
const over = (top: Oklch, under: Oklch) => {
  const alpha = top.alpha ?? 1;

  const channels = (color: Oklch) =>
    [1, 3, 5].map((at) =>
      Number.parseInt(toHex({ ...color, alpha: 1 }).slice(at, at + 2), 16),
    );

  const below = channels(under);

  return fromHex(
    `#${channels(top)
      .map((channel, at) =>
        Math.round(channel * alpha + (below[at] ?? 0) * (1 - alpha))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`,
  );
};

// The page and a card, and each under a hovered, selected or current row
const backgrounds = (roles: Partial<Record<string, Oklch>>) =>
  ["surface-low", "surface-default", "surface-raised"].flatMap((name) => {
    const surface = roles[name] ?? white;

    // The option list's active row is its text color, faded
    const fills = {
      "fill-neutral-hovered": roles["fill-neutral-hovered"],
      "fill-neutral-selected": roles["fill-neutral-selected"],
      "fill-accent-quiet": roles["fill-accent-quiet"],
      active: { ...(roles["text-primary"] ?? white), alpha: 0.12 },
    };

    return [
      [name, surface] as const,
      ...Object.entries(fills).map(
        ([fill, color]) =>
          [`${name} ${fill}`, over(color ?? surface, surface)] as const,
      ),
    ];
  });

test("letters and icons read on every mark color", () => {
  const failures: string[] = [];

  for (const theme of themes) {
    for (const mode of modes) {
      const roles = theme.modes[mode];

      if (roles === undefined) continue;

      for (const hue of markHueNames) {
        const [first = white, second = first] = markHues[hue].roles.map(
          (role) => roles[role],
        );

        const from = mix(first, second);

        const fill = {
          l: markLightness,
          c: Math.min(from.c, markHues[hue].chroma),
          h: from.h,
        };

        const at = `${theme.id} ${mode} ${hue}`;

        if (onMark(fill) < 4.5) failures.push(`${at}: ${onMark(fill)}`);

        // A grayish fill has no hue to mistake
        for (const status of ["warning", "danger"] as const) {
          const meant = roles[status];

          if (meant && fill.c > 0.05 && apart(fill.h, meant.h) < 25) {
            failures.push(`${at} looks like ${status}`);
          }
        }

        // An icon stands on the page, a card or a row, with no tile under it
        const icon = {
          ...fill,
          l: markIconLightness[mode === "light" ? "light" : "dark"],
        };

        for (const [where, behind] of backgrounds(roles)) {
          const ratio = Math.min(
            contrast(icon, behind),
            contrast(inGamut(icon), behind),
          );

          if (ratio < 3) failures.push(`${at} icon on ${where}: ${ratio}`);
        }
      }
    }
  }

  // An app's own color takes the same lightness, with its chroma capped
  for (let h = 0; h < 360; h += 1) {
    for (const c of [0, 0.04, 0.08, 0.12]) {
      const ratio = onMark({ l: markLightness, c, h });

      if (ratio < 4.5) failures.push(`any color ${c} ${h}: ${ratio}`);
    }
  }

  expect(failures).toEqual([]);
});
