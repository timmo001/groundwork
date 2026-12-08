/**
 * The themes as a Design Tokens resolver document, in the Design Tokens
 * Community Group's 2025.10 format, for design and translation tools that read
 * it, such as Style Dictionary, Terrazzo, Penpot or Figma plugins. One
 * self-contained file: the foundations every theme shares as a set, and a
 * `theme` modifier with a context for each theme in each of its modes. A
 * token's path joined with `-` is its `--gw-*` custom property, with the
 * density and font size multiplier already applied.
 * Spec: https://www.designtokens.org/tr/2025.10/
 *
 * @module
 */
import { inGamut, toHex, type Oklch } from "./color.ts";
import {
  borderLevel,
  densityScale,
  figuresFont,
  focusRing,
  fontFamilies,
  fontSizes,
  motion,
  radii,
  shadowInk,
  shadowLevels,
  spaceSteps,
} from "./generate.ts";
import { modes, type Mode, type ResolvedTheme, type Roles } from "./solve.ts";

/** The resolver format's version, and the schema an editor can check it with. */
const version = "2025.10";

const schema = "https://www.designtokens.org/schemas/2025.10/resolver.json";

/** The vendor key Groundwork's own metadata sits under in `$extensions`. */
const vendor = "dev.timmo.groundwork";

const round = (value: number, places = 4) => Number(value.toFixed(places));

const dimension = (value: number, unit: "px" | "rem") => ({
  $type: "dimension",
  $value: { value, unit },
});

const duration = (ms: number) => ({
  $type: "duration",
  $value: { value: ms, unit: "ms" },
});

/** A color in OKLCH, mapped into sRGB as the CSS is, with its hex fallback. */
const color = (value: Oklch) => {
  const { l, c, h } = inGamut(value);

  return {
    $type: "color",
    $value: {
      colorSpace: "oklch",
      components: [round(l), round(c), round(h, 2)],
      alpha: round(value.alpha ?? 1, 2),
      hex: toHex({ l, c, h }),
    },
  };
};

const mapValues = <A, B>(
  record: Readonly<Record<string, A>>,
  f: (value: A) => B,
): Record<string, B> =>
  Object.fromEntries(
    Object.entries(record).map(([key, value]) => [key, f(value)]),
  );

/** What every theme shares: the type scale, radii, motion and focus ring. */
const foundations = () => ({
  "font-size": mapValues(fontSizes, (rem) => dimension(rem, "rem")),
  radius: mapValues(radii, (px) => dimension(px, "px")),
  motion: {
    ...mapValues(motion.durations, duration),
    ...mapValues(motion.easings, (points) => ({
      $type: "cubicBezier",
      $value: [...points],
    })),
    delay: duration(motion.delay),
    fade: duration(motion.fade),
  },
  focus: mapValues(focusRing, (px) => dimension(px, "px")),
});

/** A theme's tokens in one mode: its colors, type, shape, spacing and shadows. */
const themeTokens = (theme: ResolvedTheme, mode: Mode, roles: Roles) => {
  const { style } = theme;
  const figures = figuresFont(style);
  const density = densityScale(style.density);
  const { rgb, strength } = shadowInk(style, mode);
  const ink = rgb.map((channel) => round(channel / 255));

  const inkHex = `#${rgb
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;

  return {
    color: mapValues(roles, color),
    font: {
      sans: { $type: "fontFamily", $value: fontFamilies(style.font, false) },
      figures: {
        $type: "fontFamily",
        $value: fontFamilies(figures.font, figures.mono),
      },
      mono: { $type: "fontFamily", $value: fontFamilies(style.mono, true) },
    },
    "font-weight": mapValues(style.weights, (weight) => ({
      $type: "fontWeight",
      $value: weight,
    })),
    density: { $type: "number", $value: density },
    space: Object.fromEntries(
      spaceSteps.map(([step, rem]) => [
        step,
        dimension(round(rem * density), "rem"),
      ]),
    ),
    radius: mapValues(style.radius, (px) => dimension(px, "px")),
    border: {
      width: dimension(
        borderLevel(style.border.strength) === 0 ? 0 : style.border.width,
        "px",
      ),
    },
    shadow: mapValues(shadowLevels, (level) => ({
      $type: "shadow",
      $value: {
        color: {
          colorSpace: "srgb",
          components: ink,
          alpha: round(level.alpha * strength),
          hex: inkHex,
        },
        offsetX: { value: 0, unit: "px" },
        offsetY: { value: level.y, unit: "px" },
        blur: { value: level.blur, unit: "px" },
        spread: { value: 0, unit: "px" },
      },
    })),
  };
};

/** The context name for a theme in one mode, such as `base-dark`. */
export const contextName = (theme: ResolvedTheme, mode: Mode) =>
  `${theme.id}-${mode}`;

/**
 * The themes as a resolver document. Its `theme` modifier's input picks a
 * theme and mode, such as `{ "theme": "glazing-darker" }`, defaulting to the
 * first theme's first mode; `$extensions` lists each theme's name, whether
 * it's optional and its context for each mode. A single theme in a single
 * mode is a set instead, since a modifier needs two contexts or more.
 */
export const designTokens = (
  themes: readonly ResolvedTheme[],
  note: string,
) => {
  const contexts = Object.fromEntries(
    themes.flatMap((theme) =>
      modes.flatMap((mode) => {
        const roles = theme.modes[mode];

        return roles === undefined
          ? []
          : [[contextName(theme, mode), [themeTokens(theme, mode, roles)]]];
      }),
    ),
  );

  const names = Object.keys(contexts);

  const extensions = {
    [vendor]: {
      themes: themes.map((theme) => ({
        id: theme.id,
        name: theme.name,
        optional: theme.optional,
        family: theme.family ?? null,
        contexts: Object.fromEntries(
          modes
            .filter((mode) => theme.modes[mode] !== undefined)
            .map((mode) => [mode, contextName(theme, mode)]),
        ),
      })),
    },
  };

  const description =
    "A theme in one of its modes, named <theme>-<mode>, such as base-dark";

  const foundationSet = {
    description:
      "The type scale, radii, motion and focus ring every theme shares",
    sources: [foundations()],
  };

  // A modifier for two contexts or more, a set for one, and only the
  // foundations without any themes
  const themeParts = () => {
    const [only] = Object.values(contexts);

    if (names.length >= 2) {
      return {
        sets: { foundations: foundationSet },
        modifiers: {
          theme: {
            description,
            contexts,
            default: names[0],
            $extensions: extensions,
          },
        },
        resolutionOrder: [
          { $ref: "#/sets/foundations" },
          { $ref: "#/modifiers/theme" },
        ],
      };
    }

    if (only === undefined) {
      return {
        sets: { foundations: foundationSet },
        resolutionOrder: [{ $ref: "#/sets/foundations" }],
      };
    }

    return {
      sets: {
        foundations: foundationSet,
        theme: { description, sources: only, $extensions: extensions },
      },
      resolutionOrder: [
        { $ref: "#/sets/foundations" },
        { $ref: "#/sets/theme" },
      ],
    };
  };

  const parts = themeParts();

  return `${JSON.stringify(
    {
      $schema: schema,
      name: "Groundwork themes",
      version,
      description: note,
      ...parts,
    },
    null,
    2,
  )}\n`;
};
