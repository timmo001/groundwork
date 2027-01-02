/**
 * `gw-mark`: a small square beside a name, with its logo, icon or letters.
 * Docs: https://groundwork.timmo.dev/components/mark
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import {
  markHue,
  markHueNames,
  markHues,
  markIconLightness,
  markLetters,
  markLightness,
  type MarkHue,
} from "./mark.js";
import { base, createIcon, setIconPath } from "./styles.js";

export * from "./mark.js";

// Logos that have loaded on this page, which show at once the next time
const loadedLogos = new Set<string>();

// One watch on the page's theme and the system's scheme, however many marks
// follow them
const schemeWatchers = new Set<() => void>();
let stopWatching: (() => void) | undefined;

const watchScheme = (run: () => void) => {
  if (stopWatching === undefined) {
    const changed = () => {
      for (const watcher of schemeWatchers) watcher();
    };

    const observer = new MutationObserver(changed);
    const query = matchMedia("(prefers-color-scheme: dark)");

    observer.observe(document.documentElement, {
      attributeFilter: ["data-gw-theme", "data-gw-mode"],
      subtree: true,
    });
    query.addEventListener("change", changed);
    stopWatching = () => {
      observer.disconnect();
      query.removeEventListener("change", changed);
    };
  }

  schemeWatchers.add(run);

  return () => {
    schemeWatchers.delete(run);

    if (schemeWatchers.size > 0) return;

    stopWatching?.();
    stopWatching = undefined;
  };
};

// A mark color as the theme's roles draw it
const mix = (hue: MarkHue) => {
  const [first, second] = markHues[hue].roles.map(
    (role) => `var(--gw-color-${role})`,
  );

  return second === undefined
    ? String(first)
    : `color-mix(in oklch, ${String(first)}, ${second})`;
};

// A color attribute's value: a mark color's name, a CSS color of the app's,
// or undefined when it's neither
const paint = (value: string) => {
  const hue = markHueNames.find((name) => name === value);

  if (hue !== undefined) {
    return { own: undefined, from: mix(hue), chroma: markHues[hue].chroma };
  }

  return value && CSS.supports("color", value)
    ? { own: value, from: value, chroma: 0.12 }
    : undefined;
};

type Paint = NonNullable<ReturnType<typeof paint>>;

// Opaque, as a see-through tile would leave its letters on nothing
const drawn = ({ from, chroma }: Paint, lightness: number) =>
  `oklch(from ${from} ${lightness} min(c, ${chroma}) h / 1)`;

// A color as given, but opaque
const solid = (color: string) => `color(from ${color} srgb r g b / 1)`;

/**
 * A small square beside a name: its logo, else its icon, else two letters
 * from the name. An icon is its plain shape in its color, filling the square,
 * and letters sit on a tile of theirs. A logo shows once it loads, so the
 * square holds the icon or letters until then, and keeps them if it fails.
 * Screen readers skip it, as the name stands beside it, unless it's given a
 * `label`.
 *
 * @element gw-mark
 * @summary A small square beside a name, with its logo, icon or letters.
 *
 * @attr {string} name - What the letters and the color come from.
 * @attr {string} logo - An image's URL, for light themes, and dark ones without `logo-dark`.
 * @attr {string} logo-dark - An image's URL for dark themes.
 * @attr {string} icon - SVG path data on a 24 by 24 box, in place of the letters.
 * @attr {"blue"|"teal"|"green"|"purple"|"slate"|string} color - A mark color or any CSS color. An icon draws a CSS color as given and the letters' tile at its own lightness, both opaque. From the name by default.
 * @attr {string} color-dark - The color for dark themes. `color` by default.
 * @attr {string} label - Names the mark for screen readers, which skip it without one.
 * @attr {"small"|"medium"|"large"} size - 16px for a dense row, 20px for a list item and 28px for a heading. Defaults to `medium`.
 *
 * @csspart mark - The square.
 * @csspart letters - The letters.
 * @csspart icon - The icon.
 * @csspart logo - The logo's image.
 *
 * @cssprop --gw-mark-size - The square's width and height, over `size`.
 * @cssprop --gw-mark-radius - The letters' tile's corners. The theme's control radius, up to a quarter of the square.
 * @cssprop --gw-mark-fill - The letters' tile, over `color`. Keep the letters readable on it.
 * @cssprop --gw-mark-color - The letters' color. White by default.
 */
export class GwMark extends GwElement {
  static override properties = {
    name: {},
    logo: {},
    logoDark: { attribute: "logo-dark" },
    icon: {},
    color: {},
    colorDark: { attribute: "color-dark" },
    label: {},
    size: { reflect: true },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        --_size: 1.25rem;

        display: inline-block;
        flex: none;
        width: var(--gw-mark-size, var(--_size));
        height: var(--gw-mark-size, var(--_size));
        vertical-align: middle;
        container-type: size;
      }

      :host([size="small"]) {
        --_size: 1rem;
      }

      :host([size="large"]) {
        --_size: 1.75rem;
      }

      .mark {
        position: relative;
        display: grid;
        place-items: center;
        width: 100%;
        height: 100%;
      }

      .mark[data-kind="icon"] {
        /* A component on a solid fill sets this to its label's color */
        color: var(--_gw-mark-icon, var(--_color));
      }

      /* Only the letters have a tile. A quarter of the square at most, so a
         theme's pill controls don't turn it into a circle */
      .mark[data-kind="letters"]:not([data-logo="loaded"]) {
        overflow: hidden;
        color: var(--gw-mark-color, oklch(1 0 0));
        background: var(--gw-mark-fill, var(--_color));
        border-radius: var(
          --gw-mark-radius,
          min(var(--gw-radius-control, 8px), 25%)
        );
        /* Seen only in forced colors, which drop the fill */
        outline: 1px solid transparent;
        outline-offset: -1px;
      }

      /* One cell for both, the letters first, so every kind of mark sits on
         their baseline and an icon never moves what's beside it */
      .mark > :is(.letters, .icon) {
        grid-area: 1 / 1;
      }

      /* Drawn from an attribute, so a link or button's text is only its name,
         and left to right in a right-to-left page, as a name's letters run */
      .letters {
        direction: ltr;
        font-size: 56cqmin;
        font-weight: var(--gw-font-weight-strong, 600);
        line-height: 1;
        letter-spacing: -0.03em;
        white-space: nowrap;
      }

      .letters::before {
        content: attr(data-letters);
        /* No alt text, so screen readers pass over them. The line above is for
           browsers without it */
        content: attr(data-letters) / "";
      }

      /* A zero-width space keeps the baseline with no letters to draw */
      .letters[data-letters=""]::before {
        content: "\\200B";
        content: "\\200B" / "";
      }

      .icon {
        width: 100%;
        height: 100%;
        fill: currentColor;
      }

      img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
        visibility: hidden;
      }

      .mark[data-logo="loaded"] img {
        visibility: visible;
      }

      .mark[data-logo="loaded"] :is(.letters, .icon) {
        visibility: hidden;
      }

      @media (forced-colors: active) {
        /* The tile keeps its edge, in a row that keeps its own colors too */
        .mark[data-kind="letters"]:not([data-logo="loaded"]) {
          forced-color-adjust: auto;
          outline-color: CanvasText;
        }

        /* An icon takes the row's text color: the system's, a selected row's
           included. The host too, which the base styles color */
        :host,
        .mark[data-kind="icon"] {
          color: inherit;
        }
      }
    `,
  ];

  declare name: string;
  declare logo: string;
  declare logoDark: string;
  declare icon: string;
  declare color: string;
  declare colorDark: string;
  declare label: string;
  declare size: "small" | "medium" | "large";

  readonly #mark = h("span", { class: "mark", part: "mark" });

  readonly #letters = h("span", { class: "letters", part: "letters" });

  readonly #icon = createIcon("", { part: "icon" });

  // A new one for each source, so an old image's late events are told apart
  #logo: HTMLImageElement | undefined;

  #source = "";

  #unwatch: (() => void) | undefined;

  constructor() {
    super();
    this.name = "";
    this.logo = "";
    this.logoDark = "";
    this.icon = "";
    this.color = "";
    this.colorDark = "";
    this.label = "";
    this.size = "medium";
  }

  override connectedCallback() {
    super.connectedCallback();
    // The theme may differ where it's moved to
    this.requestUpdate("logoDark");
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#unwatch?.();
    this.#unwatch = undefined;
  }

  protected override create(root: ShadowRoot) {
    this.#mark.append(this.#letters, this.#icon);
    root.append(this.#mark);
  }

  protected override update() {
    const name = this.name || "";

    setAttribute(this.#mark, "role", this.label ? "img" : null);
    setAttribute(this.#mark, "aria-label", this.label || null);
    setAttribute(this.#mark, "aria-hidden", this.label ? null : "true");

    this.#mark.dataset.kind = this.icon ? "icon" : "letters";
    this.#letters.dataset["letters"] = this.icon ? "" : markLetters(name);
    setIconPath(this.#icon, this.icon || "");
    this.#icon.style.display = this.icon ? "" : "none";
    this.#mark.style.setProperty("--_color", this.#colors(markHue(name)));

    this.#showLogo();
  }

  // Both modes' colors, which the theme's scheme picks between
  #colors(named: MarkHue) {
    const fallback = {
      own: undefined,
      from: mix(named),
      chroma: markHues[named].chroma,
    };

    const light = paint(this.color || "") ?? fallback;
    const dark = paint(this.colorDark || "") ?? light;

    // An app's own color is drawn as given on an icon, which has no tile
    const [first, second] = this.icon
      ? [
          light.own ? solid(light.own) : drawn(light, markIconLightness.light),
          dark.own ? solid(dark.own) : drawn(dark, markIconLightness.dark),
        ]
      : [drawn(light, markLightness), drawn(dark, markLightness)];

    return `light-dark(${first}, ${second})`;
  }

  #showLogo() {
    if (this.logoDark && this.isConnected) {
      this.#unwatch ??= watchScheme(() => {
        this.#showLogo();
      });
    } else {
      this.#unwatch?.();
      this.#unwatch = undefined;
    }

    const source =
      (this.logoDark && this.#isDark() ? this.logoDark : this.logo) || "";

    if (source === this.#source) return;

    this.#source = source;
    this.#logo?.removeAttribute("src");
    this.#logo?.remove();
    this.#logo = undefined;

    // Without a logo there's no image at all, as a mark mostly has none
    if (source === "") {
      delete this.#mark.dataset.logo;

      return;
    }

    const loaded = loadedLogos.has(source);
    const logo = h("img", { part: "logo", alt: "", draggable: "false" });

    logo.addEventListener("load", () => {
      if (logo !== this.#logo) return;

      loadedLogos.add(source);
      this.#mark.dataset.logo = "loaded";
    });
    logo.addEventListener("error", () => {
      if (logo !== this.#logo) return;

      loadedLogos.delete(source);
      this.#mark.dataset.logo = "failed";
    });

    this.#mark.dataset.logo = loaded ? "loaded" : "loading";
    logo.decoding = loaded ? "sync" : "async";
    logo.src = source;
    this.#logo = logo;
    this.#mark.append(logo);
  }

  // The theme's mode rather than the system's, from the scheme it sets. Forced
  // colors draw the system's own palette, whatever the theme
  #isDark() {
    const scheme = getComputedStyle(this).colorScheme;
    const forced = matchMedia("(forced-colors: active)").matches;

    if (!forced && !scheme.includes("dark")) return false;

    return (
      (!forced && !scheme.includes("light")) ||
      matchMedia("(prefers-color-scheme: dark)").matches
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-mark": GwMark;
  }
}
