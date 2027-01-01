/**
 * What `gw-mark` decides without a page: a name's two letters and its color,
 * and the data a list item gives it. Apart from the element, so tests can run
 * them over every theme.
 *
 * @module
 */

/** A mark as a list item's data, with the same fields as `gw-mark`. */
export interface MarkData {
  /** The letters' and color's source. A list item's label when left out. */
  readonly name?: string;
  /** An image's URL, for light, and for dark too without `logoDark`. */
  readonly logo?: string;
  /** An image's URL for dark themes. */
  readonly logoDark?: string;
  /** SVG path data for an icon, in place of the letters. */
  readonly icon?: string;
  /**
   * A mark color, such as `teal`, or any CSS color. An icon draws a CSS color
   * exactly as given. From the name by default.
   */
  readonly color?: string;
  /** The color for dark themes. `color` by default. */
  readonly colorDark?: string;
  /** Names the mark for screen readers, which skip it without one. */
  readonly label?: string;
}

/** The colors a name can take, by name. */
export const markHueNames = [
  "blue",
  "teal",
  "green",
  "purple",
  "slate",
] as const;

export type MarkHue = (typeof markHueNames)[number];

/**
 * The theme's roles each color mixes, and the most chroma it keeps. Warning
 * and danger colors mean something, and a theme's accent can be either, so
 * none of the three is used.
 */
export const markHues = {
  blue: { roles: ["info"], chroma: 0.12 },
  teal: { roles: ["info", "success"], chroma: 0.12 },
  green: { roles: ["success"], chroma: 0.12 },
  purple: { roles: ["important"], chroma: 0.12 },
  slate: { roles: ["text-secondary"], chroma: 0.04 },
} as const satisfies Record<
  MarkHue,
  { readonly roles: readonly string[]; readonly chroma: number }
>;

/**
 * The letters' tile has this OKLCH lightness, whatever color it starts from,
 * so white on it keeps 4.5:1.
 */
export const markLightness = 0.52;

/**
 * An icon with no CSS color of its own takes the name's, or a mark color, at
 * these lightnesses in light and dark, which keep 3:1 on the page, a card and
 * a hovered or selected row.
 */
export const markIconLightness = { light: 0.5, dark: 0.78 } as const;

// Scripts that fill a square each, so only one fits a small mark
const fullWidth =
  /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

// Scripts that join their letters, which two initials mustn't
const joining = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}]/u;

// Made once, as every mark uses them
const segmenter = new Intl.Segmenter();
const encoder = new TextEncoder();

const graphemes = (word: string) =>
  Array.from(segmenter.segment(word), ({ segment }) => segment);

const capital = (grapheme: string) =>
  graphemes(grapheme.toUpperCase())[0] ?? "";

/**
 * A name's letters: the first of each of its first two words, or else its one
 * word's first two. Only what follows the last `/` counts, so an owner's
 * projects don't all start alike. Names in Chinese, Japanese and Korean
 * scripts take one.
 */
export const markLetters = (name: string) => {
  const own = name.split("/").findLast((part) => /[\p{L}\p{N}]/u.test(part));

  const [first = "", second] = (own ?? "")
    .replaceAll(/['’]/gu, "")
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);

  const [initial = "", next = ""] = graphemes(first);

  if (fullWidth.test(initial)) return initial;

  if (second === undefined) return capital(initial) + next;

  const other = capital(graphemes(second)[0] ?? "");
  const apart = joining.test(initial + other) ? "\u200C" : "";

  return capital(initial) + apart + other;
};

/** A name's color, the same for the same name whatever its case. */
export const markHue = (name: string): MarkHue => {
  let hash = 0x811c9dc5;

  for (const byte of encoder.encode(name.normalize().trim().toLowerCase())) {
    hash = Math.imul(hash ^ byte, 0x01000193);
  }

  return markHueNames[(hash >>> 0) % markHueNames.length] ?? "slate";
};

/** The attributes that give a `gw-mark` an item's data. */
export const markAttributes = (mark: MarkData, label: string) => ({
  name: mark.name ?? label,
  logo: mark.logo,
  "logo-dark": mark.logoDark,
  icon: mark.icon,
  color: mark.color,
  "color-dark": mark.colorDark,
  label: mark.label,
});
