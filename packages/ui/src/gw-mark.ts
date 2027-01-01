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
  markLetters,
  markLightness,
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

const hueRules = markHueNames
  .map((hue) => {
    const { roles, chroma } = markHues[hue];
    const colors = roles.map((role) => `var(--gw-color-${role})`);

    return `.mark[data-hue="${hue}"] {
      --_hue: ${colors.length === 1 ? colors[0] : `color-mix(in oklch, ${colors.join(", ")})`};
      --_chroma: ${chroma};
    }`;
  })
  .join("\n");

/**
 * A small rounded square beside a name: its logo, else its icon, else two
 * letters from the name, on a color from the name. A logo shows once it
 * loads, so the box holds the icon or letters until then, and keeps them if
 * it fails. Screen readers skip it, as the name stands beside it, unless
 * it's given a `label`.
 *
 * @element gw-mark
 * @summary A small square beside a name, with its logo, icon or letters.
 *
 * @attr {string} name - What the letters and the color come from.
 * @attr {string} logo - An image's URL, for light themes, and dark ones without `logo-dark`.
 * @attr {string} logo-dark - An image's URL for dark themes.
 * @attr {string} icon - SVG path data, in place of the letters.
 * @attr {"blue"|"teal"|"green"|"purple"|"slate"|string} color - A mark color or any CSS color, drawn at the mark's own lightness so the letters stay readable, and behind a logo too. From the name by default.
 * @attr {string} label - Names the mark for screen readers, which skip it without one.
 * @attr {"small"|"medium"|"large"} size - 16px for a dense row, 20px for a list item and 28px for a heading. Defaults to `medium`.
 *
 * @csspart mark - The box.
 * @csspart letters - The letters.
 * @csspart icon - The icon.
 * @csspart logo - The logo's image.
 *
 * @cssprop --gw-mark-size - The box's width and height, over `size`.
 * @cssprop --gw-mark-radius - Its corners. The theme's control radius, up to a quarter of the box.
 * @cssprop --gw-mark-fill - Its fill, over `color`. Keep the letters readable on it.
 * @cssprop --gw-mark-color - The letters' and icon's color. White by default.
 */
export class GwMark extends GwElement {
  static override properties = {
    name: {},
    logo: {},
    logoDark: { attribute: "logo-dark" },
    icon: {},
    color: {},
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

      /* A quarter of the box at most, so a theme's pill controls don't turn
         the square into a circle */
      .mark {
        position: relative;
        display: grid;
        place-items: center;
        width: 100%;
        height: 100%;
        overflow: hidden;
        color: var(--gw-mark-color, oklch(1 0 0));
        background: var(
          --gw-mark-fill,
          oklch(
            from var(--_hue) ${String(markLightness)}
              min(c, var(--_chroma, 0.12)) h
          )
        );
        border-radius: var(
          --gw-mark-radius,
          min(var(--gw-radius-control, 8px), 25%)
        );
        /* Seen only in forced colors, which drop the fill */
        outline: 1px solid transparent;
        outline-offset: -1px;
      }

      .letters {
        font-size: 56cqmin;
        font-weight: var(--gw-font-weight-strong, 600);
        line-height: 1;
        letter-spacing: -0.03em;
        white-space: nowrap;
      }

      .icon {
        width: 70%;
        height: 70%;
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

      .mark[data-logo="loaded"]:not([data-given]) {
        background: var(--gw-mark-fill, transparent);
      }

      /* Forced colors drop the fill, so the box keeps its edge, in a row that
         keeps its own colors too */
      @media (forced-colors: active) {
        .mark {
          forced-color-adjust: auto;
          outline-color: CanvasText;
        }
      }

      ${hueRules}
    `,
  ];

  declare name: string;
  declare logo: string;
  declare logoDark: string;
  declare icon: string;
  declare color: string;
  declare label: string;
  declare size: "small" | "medium" | "large";

  readonly #mark = h("span", { class: "mark", part: "mark" });

  // Left to right in a right-to-left page, as a name's own letters run
  readonly #letters = h("span", {
    class: "letters",
    part: "letters",
    dir: "auto",
  });

  readonly #icon = createIcon("", { part: "icon" });

  readonly #logo = h("img", { part: "logo", alt: "", draggable: "false" });

  #source = "";

  #unwatch: (() => void) | undefined;

  constructor() {
    super();
    this.name = "";
    this.logo = "";
    this.logoDark = "";
    this.icon = "";
    this.color = "";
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
    this.#logo.addEventListener("load", () => {
      loadedLogos.add(this.#source);
      this.#mark.dataset.logo = "loaded";
    });
    this.#logo.addEventListener("error", () => {
      loadedLogos.delete(this.#source);
      this.#mark.dataset.logo = "failed";
    });
    this.#mark.append(this.#letters, this.#icon);
    root.append(this.#mark);
  }

  protected override update() {
    const name = this.name || "";

    setAttribute(this.#mark, "role", this.label ? "img" : null);
    setAttribute(this.#mark, "aria-label", this.label || null);
    setAttribute(this.#mark, "aria-hidden", this.label ? null : "true");

    this.#letters.textContent = this.icon ? "" : markLetters(name);
    setIconPath(this.#icon, this.icon || "");
    this.#icon.style.display = this.icon ? "" : "none";

    const named = markHueNames.some((hue) => hue === this.color);
    const own = !named && this.color && CSS.supports("color", this.color);

    setAttribute(
      this.#mark,
      "data-hue",
      own ? null : named ? this.color : markHue(name),
    );
    this.#mark.style.setProperty("--_hue", own ? this.color : "");
    this.#mark.toggleAttribute("data-given", named || Boolean(own));

    this.#showLogo();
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

    // Without a logo there's no image at all, as a mark mostly has none
    if (source === "") {
      this.#logo.remove();
      delete this.#mark.dataset.logo;

      return;
    }

    const loaded = loadedLogos.has(source);

    this.#mark.dataset.logo = loaded ? "loaded" : "loading";
    this.#logo.decoding = loaded ? "sync" : "async";
    this.#logo.src = source;
    this.#mark.append(this.#logo);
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
