/**
 * Styles and helpers every component shares: the base sheet, tones and icons.
 *
 * @module
 */
import { css } from "./element.js";

const svgNamespace = "http://www.w3.org/2000/svg";

/**
 * The `xs` to `xl` presets on a `size` attribute, as `--gw-<name>-scale`
 * around 1 for medium, so an app can also set any size between or beyond
 * them. A control multiplies its height and icon by `--gw-control-scale`
 * too, which follows the theme's density, and its text only by its own
 * scale, since spacing and type already follow density on their own.
 */
export const controlSizes = (name: string) => css`
  :host([size="xs"]) {
    --gw-${name}-scale: 0.6;
  }

  :host([size="small"]) {
    --gw-${name}-scale: 0.8;
  }

  :host([size="large"]) {
    --gw-${name}-scale: 1.2;
  }

  :host([size="xl"]) {
    --gw-${name}-scale: 1.4;
  }
`;

/**
 * A hit area of at least `--gw-target-min` around each control `selector`
 * matches, reaching past its edges where it's smaller, so a finger finds it
 * without the control looking any bigger. The control needs a position, and
 * its `::after` is taken. Set `--gw-target-min: 0px` on an element to leave
 * its controls at their own size.
 */
export const targetArea = (selector: string) => css`
  ${selector}::after {
    position: absolute;
    inset: min(0px, calc((100% - var(--gw-target-min, 0px)) / 2));
    content: "";
  }
`;

/**
 * Formatted text inside whatever `selector` matches, such as rendered
 * markdown: line height and wrapping, the space between blocks, headings,
 * lists, code, quotes, tables, boxes (`gw-alert`) and folds (`gw-expansion`).
 * `gw-markdown` draws its text with it. The
 * font and color come from what's around it. No rule weighs more than one
 * class, so a class of yours overrides any of them. In an element's `css`
 * sheets, which share its layer, put `formattedText` before your own: the
 * rules for the first and last child weigh a class too. A numbered list makes
 * room for as many digits as it has items; for one that starts higher, set
 * `--gw-list-digits` on its `ol` to the digits of its last number.
 */
export const formattedText = (selector: string) => {
  const text = `:where(${selector})`;

  return css`
    ${text} {
      min-width: 0;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }

    ${text} p,
    ${text} ul,
    ${text} ol,
    ${text} pre,
    ${text} blockquote,
    ${text} table,
    ${text} gw-alert,
    ${text} gw-expansion {
      margin-block: 0 var(--gw-space-3);
    }

    ${text} h1,
    ${text} h2,
    ${text} h3,
    ${text} h4,
    ${text} h5,
    ${text} h6 {
      margin-block: var(--gw-space-4) var(--gw-space-2);
      font-size: var(--gw-font-size-m);
      font-weight: var(--gw-font-weight-strong);
      line-height: 1.3;
      color: var(--gw-color-text-strong);
    }

    ${text} h1 {
      font-size: var(--gw-font-size-l);
    }

    ${text} ul,
    ${text} ol {
      padding-inline-start: var(--gw-space-5);
    }

    /* A marker hangs in this room, so it grows a digit's width at a time */
    ${text} ol {
      --gw-list-digits: 1;
      padding-inline-start: calc(
        var(--gw-space-5) + (var(--gw-list-digits) - 1) * 1ch
      );
    }

    ${text} ol:where(:has(> li:nth-child(10))) {
      --gw-list-digits: 2;
    }

    ${text} ol:where(:has(> li:nth-child(100))) {
      --gw-list-digits: 3;
    }

    ${text} ol:where(:has(> li:nth-child(1000))) {
      --gw-list-digits: 4;
    }

    ${text} li + li {
      margin-block-start: var(--gw-space-1);
    }

    ${text}
    li:where(
        :has(
          > input[type="checkbox"],
          > p:first-child > input[type="checkbox"]
        )
      ) {
      list-style: none;
    }

    ${text} a {
      color: var(--gw-color-link);
    }

    ${text} code {
      padding: 0.1em 0.3em;
      font-family: var(--gw-font-mono);
      font-size: 0.9em;
      background: var(--gw-color-fill-neutral-resting);
      border-radius: var(--gw-radius-xs);
    }

    ${text} pre {
      box-sizing: border-box;
      max-height: var(--gw-markdown-code-max-height, 24rem);
      padding: var(--gw-space-3);
      overflow: auto;
      overscroll-behavior-x: contain;
      background: var(
        --gw-color-surface-lower,
        var(--gw-color-surface-default)
      );
      border: var(--gw-border-width) solid var(--gw-color-border-quiet);
      border-radius: var(--gw-radius-control);
    }

    ${text} pre code {
      padding: 0;
      background: none;
      overflow-wrap: normal;
    }

    ${text} blockquote {
      padding-inline-start: var(--gw-space-3);
      margin-inline: 0;
      color: var(--gw-color-text-secondary);
      border-inline-start: 0.25rem solid var(--gw-color-border-normal);
    }

    ${text} table {
      display: block;
      max-width: 100%;
      overflow-x: auto;
      border-collapse: collapse;
    }

    /* A column is never narrower than its longest word: the table scrolls */
    ${text} th,
    ${text} td {
      padding: var(--gw-space-1) var(--gw-space-2);
      overflow-wrap: normal;
      border: var(--gw-border-width) solid var(--gw-color-border-quiet);
    }

    /* Markdown sets a column's side with align, which any rule would beat */
    ${text} :is(th, td):where(:not([align])) {
      text-align: start;
    }

    ${text} th {
      font-weight: var(--gw-font-weight-strong);
    }

    ${text} hr {
      margin-block: var(--gw-space-4);
      border: 0;
      border-block-start: var(--gw-border-width) solid
        var(--gw-color-border-quiet);
    }

    ${text} img {
      max-width: 100%;
    }

    /* A box balances its lines, which would reach code and table cells */
    ${text} gw-alert :where(pre, table) {
      text-wrap-style: auto;
    }

    ${text} > :first-child,
    ${text} :where(gw-alert, gw-expansion) > :first-child {
      margin-block-start: 0;
    }

    /* Nothing below the last line: a margin at the end of the last block,
       such as a quote's last paragraph, would fall out below it */
    ${text} > :last-child,
    ${text} :where(blockquote, gw-alert, gw-expansion) > :last-child,
    ${text} :where(li:last-child) > :last-child {
      margin-block-end: 0;
    }
  `;
};

/** A `gw-option-list` row's inset from the list's edges, in pixels. */
export const listPadding = 6;

/** The row's own inline padding, inside that inset. */
export const rowPadding = "var(--gw-space-2)";

/**
 * Lines a `gw-option-list` slotted straight into an overlay's body up with the
 * heading and text: it reaches into the body's `padding` by the rows' inset,
 * so their highlights sit in the padding, never past it.
 */
export const flushOptionList = (padding: string) => css`
  slot:not([name])::slotted(gw-option-list) {
    margin-inline: calc(-1 * min(${listPadding}px + ${rowPadding}, ${padding}));
  }
`;

/**
 * The standard page widths on a `size` attribute, for `gw-page` and
 * `gw-app-bar`: each sets `--gw-content-width` for the element, so a page and
 * a bar with the same size line up.
 */
export const contentWidths = css`
  :host([size="narrow"]) {
    --gw-content-width: var(--gw-content-width-narrow);
  }

  :host([size="wide"]) {
    --gw-content-width: var(--gw-content-width-wide);
  }

  :host([size="full"]) {
    --gw-content-width: 100%;
  }
`;

/**
 * What every component shares: box sizing, the focus ring, icons and the
 * tones that set `--gw-tone` from a `tone` attribute.
 */
export const base = css`
  :host {
    font-family: var(--gw-font-sans);
    color: var(--gw-color-text-primary);
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  :focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: var(--gw-focus-offset);
  }

  /* A control shows its own press, not the browser's tap highlight. It's
     inherited, so it sits on the controls, never the host or around a slot,
     where an app's own links and buttons would lose theirs too. Links aren't
     here, as one in a line of text has no press look of its own */
  :where(button, summary, label, input, textarea, select) {
    -webkit-tap-highlight-color: var(--gw-tap-highlight-color, transparent);
  }

  /* What's open in the top layer sits over everything, so it takes presses
     even where it's placed under something that lets them through, such as
     an overlay bar while it's hidden, and shows the pointer even where the
     page hides it, such as over a picture */
  :popover-open,
  dialog:modal {
    pointer-events: auto;
    cursor: auto;
  }

  .icon {
    flex: none;
    width: var(--gw-icon-size, 1.25rem);
    height: var(--gw-icon-size, 1.25rem);
    fill: currentColor;
  }

  :host([tone="accent"]) {
    --gw-tone: var(--gw-color-accent);
    --gw-tone-fill: var(--gw-color-fill-accent-quiet);
    --gw-tone-border: var(--gw-color-border-accent);
  }

  :host([tone="info"]) {
    --gw-tone: var(--gw-color-info);
    --gw-tone-fill: var(--gw-color-fill-info-quiet);
    --gw-tone-border: var(--gw-color-border-info);
  }

  :host([tone="success"]) {
    --gw-tone: var(--gw-color-success);
    --gw-tone-fill: var(--gw-color-fill-success-quiet);
    --gw-tone-border: var(--gw-color-border-success);
  }

  :host([tone="warning"]) {
    --gw-tone: var(--gw-color-warning);
    --gw-tone-fill: var(--gw-color-fill-warning-quiet);
    --gw-tone-border: var(--gw-color-border-warning);
  }

  :host([tone="danger"]) {
    --gw-tone: var(--gw-color-danger);
    --gw-tone-fill: var(--gw-color-fill-danger-quiet);
    --gw-tone-border: var(--gw-color-border-danger);
  }

  :host([tone="important"]) {
    --gw-tone: var(--gw-color-important);
    --gw-tone-fill: var(--gw-color-fill-important-quiet);
    --gw-tone-border: var(--gw-color-border-important);
  }

  /* A loading placeholder's entrance: hidden for --gw-motion-delay, so a
     quick load never flashes one, then a fade. Use it with appear below. */
  @keyframes gw-appear {
    from {
      opacity: 0;
    }
  }
`;

/** The tones a component's `tone` attribute takes. */
export type Tone =
  | "neutral"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "danger"
  | "important";

/**
 * An icon from SVG path data, such as one of `@mdi/js`'s or Lucide's paths,
 * so each app picks its own set. Without a label it's hidden from assistive
 * technology. A `part` exposes it to `::part()`, so an app can restyle it.
 * Change its path later with `setIconPath`.
 */
export const createIcon = (
  path: string,
  { label, part }: { label?: string; part?: string } = {},
) => {
  const element = document.createElementNS(svgNamespace, "svg");

  element.classList.add("icon");
  element.setAttribute("viewBox", "0 0 24 24");
  element.setAttribute("role", label === undefined ? "presentation" : "img");
  element.setAttribute("aria-hidden", label === undefined ? "true" : "false");

  if (label !== undefined) element.setAttribute("aria-label", label);

  if (part !== undefined) element.setAttribute("part", part);

  element.append(document.createElementNS(svgNamespace, "path"));
  setIconPath(element, path);

  return element;
};

/** Changes an icon's path data. */
export const setIconPath = (icon: SVGSVGElement, path: string) => {
  icon.querySelector("path")?.setAttribute("d", path);
};
