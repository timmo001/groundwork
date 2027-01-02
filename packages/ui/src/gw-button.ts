/**
 * `gw-button`: the button, in every variant, appearance and size.
 * Docs: https://groundwork.timmo.dev/components/button
 *
 * @module
 */
import { defaultLabelsBelow } from "./adaptive.js";
import { Below } from "./below.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import { followLink } from "./follow.js";
import {
  base,
  controlSizes,
  createIcon,
  setIconPath,
  targetArea,
  type Tone,
} from "./styles.js";

/**
 * A native button styled through `--gw-*` variables, so it follows the
 * theme and mode around it. With `href` it renders a link that looks the
 * same. Put an icon in the `icon` slot.
 *
 * For a link the page's HTML has to carry, such as one with `rel="me"`, a
 * `target` or `aria-current="page"`, put a plain `<a>` inside instead of
 * `href`. The button styles it, a click anywhere on the pill follows it,
 * with Ctrl, Cmd, Shift or the middle button opening it as they would, and
 * `aria-current` on it gets a current style.
 *
 * `variant` picks the color and `appearance` how it's applied, from most to
 * least important: `accent` (a solid fill), `filled` (a soft tint),
 * `outlined` (a stroke) or `plain` (text only). Every button is a pill.
 * Sizes run `xs` to `xl`, and `--gw-button-scale` sets any size in between.
 *
 * While `loading`, a spinning ring takes the icon's place, or the text's
 * when there's no icon, so the button keeps its size, and clicks are
 * ignored. The icon fades back once it's done.
 *
 * While `pending`, for a press that waits on a device or a server and can be
 * pressed again, such as a camera's zoom step, it gently pulses and still
 * takes presses. `waitFor(promise)` sets it until every press it counted
 * has answered. Under reduced motion it's a steady dim.
 *
 * With `wrap`, for choices whose words must be read whole, it fills its
 * container and the text wraps onto as many lines as it needs, aligned to
 * the start, with the rounded corners of a control rather than a pill. A
 * `description` goes on a line of its own under the text, as the button's
 * accessible description. It shows only with `wrap`. An icon-only button
 * stays square, with no description.
 *
 * @element gw-button
 * @summary A pill button, or a link that looks like one.
 *
 * @attr {"brand"|"neutral"|"info"|"success"|"warning"|"danger"} variant - The color. Defaults to `brand`.
 * @attr {"accent"|"filled"|"outlined"|"plain"} appearance - How the color is applied. Defaults to `accent`.
 * @attr {"xs"|"small"|"medium"|"large"|"xl"} size - The size, 24 to 56px tall. Defaults to `medium`.
 * @attr {"button"|"submit"|"reset"} type - What a click does: nothing more, or submit or reset the form the button is in. Defaults to `button`.
 * @attr {string} href - Renders a link to this address instead of a button.
 * @attr {string} label - The accessible name, when the text alone isn't enough.
 * @attr {boolean} disabled - Disables the button.
 * @attr {boolean} loading - Shows a spinning ring in the icon's place and ignores clicks.
 * @attr {boolean} pending - Pulses while a press waits on an answer, still taking more presses.
 * @attr {string} icon - SVG path data for an icon before the text.
 * @attr {string} swatch - A CSS color, drawn as a small round dot in the icon's place, such as a tag's own color.
 * @attr {"show"|"hide"|"auto"} labels - Whether the text shows beside an icon: always, never, or not below `labels-below`. Defaults to `show`.
 * @attr {string} labels-below - The viewport width, as a CSS length, below which `labels="auto"` hides the text. Defaults to `40rem`.
 * @attr {boolean} toggle - Makes it a toggle button, which assistive technology announces as pressed or not.
 * @attr {boolean} pressed - Whether a toggle button is on. It shows the same tint as a current link.
 * @attr {string} badge - A short count after the text, such as `3` or `99+`, or on the top corner of an icon-only button.
 * @attr {boolean} dot - A dot in the badge's place, for something new with no number.
 * @attr {"neutral"|"accent"|"info"|"success"|"warning"|"danger"|"important"} badge-tone - The badge or dot's color. Defaults to `accent`, which swaps with the text color on an `accent` button.
 * @attr {string} badge-label - What the badge or dot means, such as `3 suggestions`, read after the button's name. Without it the count is read, and a dot says nothing.
 * @attr {boolean} wrap - Fills its container and wraps the text onto as many lines as it needs.
 * @attr {string} description - A line under the text, only with `wrap`. A slotted link's name stays its text, and the description is read after it.
 *
 * @slot - The text, or an `<a>` holding it, in place of `href`.
 * @slot icon - An icon before the text, in place of `icon`.
 * @slot description - The line under the text with markup, in place of `description`. Only with `wrap`.
 *
 * @csspart button - The native button or link, or the pill around a slotted link.
 * @csspart icon - The icon `icon` sets.
 * @csspart swatch - The color dot `swatch` shows.
 * @csspart text - The text around the default slot.
 * @csspart description - The line under the text, with `wrap`.
 * @csspart badge - The count `badge` shows.
 * @csspart dot - The dot `dot` shows.
 * @csspart ring - The spinning ring while `loading`.
 *
 * @cssprop --gw-button-scale - Scales every dimension, around 1 for medium.
 * @cssprop --gw-control-scale - Scales its height and icon with the theme's density. The theme sets it.
 * @cssprop --gw-target-min - The least hit area, reaching past the button's edges where it's smaller. The theme sets it, larger on a touch screen; `0px` turns it off.
 * @cssprop --gw-button-tone - The color, set by `variant`.
 * @cssprop --gw-button-ink - The text color, when it differs from the tone.
 * @cssprop --gw-button-pending-opacity - How far the pulse fades while `pending`. Defaults to `0.55`.
 */
export class GwButton extends GwElement {
  static override properties = {
    variant: { reflect: true },
    appearance: { reflect: true },
    size: { reflect: true },
    type: {},
    href: {},
    label: {},
    disabled: { type: "boolean", reflect: true },
    loading: { type: "boolean", reflect: true },
    pending: { type: "boolean", reflect: true },
    icon: {},
    swatch: {},
    labels: { reflect: true },
    labelsBelow: { attribute: "labels-below" },
    toggle: { type: "boolean", reflect: true },
    pressed: { type: "boolean", reflect: true },
    badge: {},
    dot: { type: "boolean", reflect: true },
    badgeTone: { attribute: "badge-tone" },
    badgeLabel: { attribute: "badge-label" },
    wrap: { type: "boolean", reflect: true },
    description: {},
  } as const;

  /** Focusing the element focuses its native button, such as from a dialog opening. */
  static override shadowRootOptions: ShadowRootInit = {
    mode: "open",
    delegatesFocus: true,
  };

  static override styles = [
    base,
    controlSizes("button"),
    targetArea(".button"),
    css`
      :host {
        --gw-button-tone: var(--gw-color-accent);

        display: inline-block;
      }

      :host([variant="neutral"]) {
        --gw-button-tone: var(--gw-color-text-secondary);
        --gw-button-ink: var(--gw-color-text-strong);
      }

      :host([variant="info"]) {
        --gw-button-tone: var(--gw-color-info);
      }

      :host([variant="success"]) {
        --gw-button-tone: var(--gw-color-success);
      }

      :host([variant="warning"]) {
        --gw-button-tone: var(--gw-color-warning);
      }

      :host([variant="danger"]) {
        --gw-button-tone: var(--gw-color-danger);
      }

      .button {
        --gw-size: var(--gw-button-scale, 1);
        --gw-scale: calc(var(--gw-size) * var(--gw-control-scale, 1));
        --gw-icon-size: calc(1.125rem * var(--gw-scale));

        position: relative;
        display: inline-flex;
        gap: calc(var(--gw-space-2) * var(--gw-size));
        align-items: center;
        justify-content: center;
        min-height: calc(2.5rem * var(--gw-scale));
        padding: var(--_gw-button-padding-block, 0)
          calc(var(--gw-space-4) * var(--gw-size));
        font: inherit;
        font-size: calc(var(--gw-font-size-s) * var(--gw-size));
        font-weight: var(--gw-font-weight-strong);
        line-height: var(--_gw-button-line-height, 1);
        color: var(--gw-button-ink, var(--gw-button-tone));
        text-decoration: none;
        text-transform: var(--gw-label-transform);
        letter-spacing: var(--gw-label-tracking);
        /* Nowrap, unless what holds it says otherwise, as an app bar's menu
           does */
        white-space: var(--_gw-button-white-space, nowrap);
        cursor: pointer;
        /* base covers a native button, not the span around a page's own link */
        -webkit-tap-highlight-color: var(--gw-tap-highlight-color, transparent);
        background: transparent;
        border: max(var(--gw-border-width), 1px) solid transparent;
        border-radius: var(--gw-radius-pill);
        transition:
          background-color var(--gw-motion-fast) var(--gw-motion-easing),
          border-color var(--gw-motion-fast) var(--gw-motion-easing),
          color var(--gw-motion-fast) var(--gw-motion-easing),
          scale var(--gw-motion-fast) var(--gw-motion-easing);
      }

      /* A slight press, so a click feels physical, shown within
         --gw-motion-instant so it's seen before the action answers */
      .button:active {
        scale: 0.97;
        transition-duration: var(--gw-motion-instant);
      }

      .button:hover {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.16));
      }

      .button:active {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.24));
      }

      /* A solid fill, with text that flips between black and white by the
         fill's lightness so it reads on every theme's colors */
      :host([appearance="accent"]) .button {
        color: oklch(
          from var(--gw-button-tone) clamp(0, (0.66 - l) * 1000, 1) 0 0
        );
        background: var(--gw-button-tone);
      }

      :host([appearance="accent"]) .button:hover {
        background: oklch(
          from var(--gw-button-tone) calc(l + (0.6 - l) * 0.2) c h
        );
      }

      :host([appearance="accent"]) .button:active {
        background: oklch(
          from var(--gw-button-tone) calc(l + (0.6 - l) * 0.35) c h
        );
      }

      /* The tint lowers the tone's contrast, so the text leans toward the
         strongest text color to stay readable on it */
      :host([appearance="filled"]) .button {
        color: var(
          --gw-button-ink,
          color-mix(
            in oklch,
            var(--gw-button-tone) 70%,
            var(--gw-color-text-strong)
          )
        );
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.16));
      }

      :host([appearance="filled"]) .button:hover {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.24));
      }

      :host([appearance="filled"]) .button:active {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.32));
      }

      :host([appearance="outlined"]) .button {
        border-color: var(--gw-button-tone);
      }

      /* A slotted link carries the text; the pill draws its focus ring */
      ::slotted(a) {
        color: inherit;
        text-decoration: none;
        outline: none;
      }

      .button.focused {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      :host([appearance="plain"]) .button.current,
      :host([appearance="outlined"]) .button.current,
      :host([toggle][pressed]:is([appearance="plain"], [appearance="outlined"]))
        .button {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.16));
      }

      :host([toggle][pressed][appearance="filled"]) .button,
      :host([appearance="filled"]) .button.current {
        background: alpha(from var(--gw-button-tone) / calc(alpha * 0.32));
      }

      /* On the host, so it outranks every appearance's own border and fill */
      :host([disabled]) .button {
        color: var(--gw-color-text-disabled);
        pointer-events: none;
        cursor: not-allowed;
        background: var(--gw-color-fill-neutral-disabled);
        border-color: transparent;
      }

      :host([disabled][appearance="plain"]) .button {
        background: transparent;
      }

      :host([disabled]) {
        cursor: not-allowed;
      }

      /* Forced colors drop the fills that mark a pressed toggle or the
         current page, so those take the system's selection colors, and a
         disabled button its gray text */
      @media (forced-colors: active) {
        /* Matches as much as the plain, outlined and filled tints above */
        :host([toggle][pressed]) .button,
        :host([toggle][pressed][appearance]) .button,
        :host([appearance]) .button.current,
        .button.current {
          color: HighlightText;
          background: Highlight;
          forced-color-adjust: none;
        }

        :host([disabled]) .button {
          color: GrayText;
        }
      }

      ::slotted([slot="icon"]),
      .icon {
        flex: none;
        width: var(--gw-icon-size);
        height: var(--gw-icon-size);
        fill: currentColor;
      }

      /* The icon and the ring share one cell and crossfade */
      .lead {
        display: grid;
        place-items: center;
      }

      /* The icon slot is display: contents, so its slotted icon is a grid
         item of its own and needs the shared cell too */
      .lead > *,
      ::slotted([slot="icon"]) {
        grid-area: 1 / 1;
      }

      /* A color dot in the icon's place */
      .swatch {
        width: calc(var(--gw-icon-size) * 0.6);
        height: calc(var(--gw-icon-size) * 0.6);
        border: 1px solid
          alpha(from var(--gw-color-text-primary) / calc(alpha * 0.2));
        border-radius: 50%;
      }

      /* A count or a dot: after the text, or on an icon-only button's top
         corner */
      .badge,
      .dot {
        --gw-badge-fill: var(--gw-color-accent);

        flex: none;
        box-sizing: border-box;
        color: oklch(
          from var(--gw-badge-fill) clamp(0, (0.66 - l) * 1000, 1) 0 0
        );
        background: var(--gw-badge-fill);
        border: 1px solid transparent;
        border-radius: var(--gw-radius-pill);
      }

      :is(.badge, .dot)[data-tone="neutral"] {
        --gw-badge-fill: var(--gw-color-text-secondary);
      }

      :is(.badge, .dot)[data-tone="info"] {
        --gw-badge-fill: var(--gw-color-info);
      }

      :is(.badge, .dot)[data-tone="success"] {
        --gw-badge-fill: var(--gw-color-success);
      }

      :is(.badge, .dot)[data-tone="warning"] {
        --gw-badge-fill: var(--gw-color-warning);
      }

      :is(.badge, .dot)[data-tone="danger"] {
        --gw-badge-fill: var(--gw-color-danger);
      }

      :is(.badge, .dot)[data-tone="important"] {
        --gw-badge-fill: var(--gw-color-important);
      }

      /* An accent badge would vanish on a solid fill, so it swaps with the
         fill's text color */
      :host([appearance="accent"]) :is(.badge, .dot)[data-tone="accent"] {
        --gw-badge-fill: oklch(
          from var(--gw-button-tone) clamp(0, (0.66 - l) * 1000, 1) 0 0
        );

        color: var(--gw-button-tone);
      }

      :host([disabled]) :is(.badge, .dot)[data-tone] {
        --gw-badge-fill: var(--gw-color-text-disabled);

        color: var(--gw-color-surface-default);
      }

      .badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: calc(1.25rem * var(--gw-scale));
        height: calc(1.25rem * var(--gw-scale));
        padding: 0 calc(var(--gw-space-1) * var(--gw-size));
        font-size: calc(var(--gw-font-size-xs) * var(--gw-size));
        font-variant-numeric: tabular-nums;
        text-transform: none;
        letter-spacing: normal;
      }

      .dot {
        width: calc(0.5rem * var(--gw-scale));
        height: calc(0.5rem * var(--gw-scale));
      }

      .compact.has-icon > :is(.badge, .dot) {
        position: absolute;
      }

      .compact.has-icon > .badge {
        inset-block-start: 0;
        inset-inline-end: 0;
        min-width: calc(1rem * var(--gw-scale));
        height: calc(1rem * var(--gw-scale));
      }

      /* Wider than two digits, such as 99+, it grows out past the corner */
      .compact.has-icon > .badge[data-wide] {
        translate: 25%;
      }

      :host(:dir(rtl)) .compact.has-icon > .badge[data-wide] {
        translate: -25%;
      }

      .compact.has-icon > .dot {
        inset-block-start: calc(0.5rem * var(--gw-scale));
        inset-inline-end: calc(0.5rem * var(--gw-scale));
      }

      /* Read with the button's name, taking no room. Inline, so no space
         comes before its comma */
      .said {
        font-size: 0;
      }

      /* Forced colors drop backgrounds, so the badge takes a border and the
         dot the text color */
      @media (forced-colors: active) {
        .badge {
          border-color: CanvasText;
        }

        .dot {
          background: CanvasText;
        }

        :host([disabled]) .badge {
          color: GrayText;
          border-color: GrayText;
        }

        :host([disabled]) .dot {
          background: GrayText;
        }
      }

      .lead > *,
      .text,
      .description,
      .ring,
      .badge,
      .dot {
        transition: opacity var(--gw-motion-normal) cubic-bezier(0.4, 0, 0.2, 1);
      }

      /* Sized to the icon's drawn area, which is inset in its 24px box. It
         turns only while it shows, so an idle button runs no animation, and
         pausing rather than removing it lets it fade out where it stopped */
      .ring {
        width: calc(var(--gw-icon-size) * 0.8);
        height: calc(var(--gw-icon-size) * 0.8);
        border: calc(2px * var(--gw-scale)) solid
          alpha(from currentColor / calc(alpha * 0.25));
        border-top-color: currentColor;
        border-radius: 50%;
        opacity: 0;
        animation: spin 0.9s linear infinite paused;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      /* Without an icon, the ring sits over the hidden text */
      .ring.over {
        position: absolute;
        inset: 0;
        margin: auto;
      }

      :host([loading]) .button {
        cursor: progress;
      }

      /* The icon stays for --gw-motion-delay, so a quick action never
         flashes the ring, then they crossfade; ending is immediate */
      :host([loading]) .lead > .ring,
      :host([loading]) .button:not(.has-icon) > .ring.over {
        opacity: 1;
        transition-delay: var(--gw-motion-delay, 500ms);
        animation-play-state: running;
      }

      :host([loading]) .lead > :not(.ring),
      :host([loading])
        .button:not(.has-icon)
        > :is(.text, .description, .badge, .dot) {
        opacity: 0;
        transition-delay: var(--gw-motion-delay, 500ms);
      }

      .button:not(.has-icon) > .lead {
        display: none;
      }

      /* A press waiting on an answer breathes until it comes, and still
         takes presses */
      :host([pending]) .button {
        animation: gw-button-pending 900ms var(--gw-motion-easing) infinite
          alternate;
      }

      @keyframes gw-button-pending {
        to {
          opacity: var(--gw-button-pending-opacity, 0.55);
        }
      }

      /* The state layer stops the pulse under reduced motion, leaving it
         steadily dim */
      @media (prefers-reduced-motion: reduce) {
        :host([pending]) .button {
          opacity: 0.7;
        }
      }

      /* Icon only, to save space: square, with the text kept for assistive
         technology. auto does this below labels-below */
      .button.compact.has-icon {
        min-width: calc(2.5rem * var(--gw-scale));
        padding: 0;
      }

      .compact.has-icon .text {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .description {
        display: none;
      }

      /* wrap, unless the button is a square icon: a block that fills its
         container, laid out in a grid so the icon and badge sit beside the
         text's first line and the description under the text */
      :host(:state(wrapping)) {
        display: block;
        inline-size: 100%;
        min-inline-size: 0;
      }

      :host(:state(wrapping)) .button {
        --gw-button-line: calc(var(--gw-font-size-s) * var(--gw-size) * 1.35);

        display: grid;
        grid-template-columns: auto minmax(0, 1fr) fit-content(40%);
        align-content: center;
        justify-content: normal;
        gap: 0;
        width: 100%;
        padding-block: calc(var(--gw-space-2) * var(--gw-size));
        line-height: 1.35;
        text-align: start;
        text-transform: none;
        letter-spacing: normal;
        overflow-wrap: anywhere;
        white-space: normal;
        /* A pill's ends would cut into several lines of text */
        border-radius: min(var(--gw-radius-control), var(--gw-radius-panel));
      }

      /* The usual press would move a wide button's edges a long way */
      :host(:state(wrapping)) .button:active {
        scale: 0.99;
      }

      /* Several stacked neutral strokes are heavy */
      :host(
          :where(
              :state(wrapping):not([disabled])
            )[variant="neutral"][appearance="outlined"]
        )
        .button {
        border-color: var(--gw-color-border-quiet);
      }

      :host(:state(wrapping)) .lead {
        grid-area: 1 / 1;
        align-self: start;
        align-content: center;
        block-size: var(--gw-button-line);
        margin-inline-end: calc(var(--gw-space-2) * var(--gw-size));
      }

      :host(:state(wrapping)) .text {
        grid-area: 1 / 2;
        min-width: 0;
      }

      :host(:state(wrapping)) .description:not([hidden]) {
        display: block;
        grid-area: 2 / 2;
        min-width: 0;
        font-size: calc(var(--gw-font-size-xs) * var(--gw-size));
        font-weight: var(--gw-font-weight-regular);
        color: var(--gw-description-ink, currentColor);
      }

      /* Secondary text where there's no fill, and the text's own color on
         a fill or when disabled */
      :host(
          :state(wrapping):is(
              [appearance="outlined"],
              [appearance="plain"]
            ):not([disabled])
        )
        .button {
        --gw-description-ink: var(--gw-color-text-secondary);
      }

      /* A tint under it takes secondary text below 4.5:1 */
      :host(
          :state(wrapping):is(
              [appearance="outlined"],
              [appearance="plain"]
            ):not([disabled])
        )
        .button:is(:hover, :active, .current),
      :host(:state(wrapping)[appearance="filled"]:not([disabled]))
        .button:is(:active, .current),
      :host(
          :state(wrapping)[toggle][pressed]:not(
              [appearance="accent"],
              [disabled]
            )
        )
        .button {
        --gw-description-ink: var(--gw-color-text-strong);
      }

      @media (forced-colors: active) {
        :host(:state(wrapping)) .description:not([hidden]) {
          color: inherit;
        }
      }

      :host(:state(wrapping)) ::slotted(code) {
        font-family: var(--gw-font-mono);
      }

      :host(:state(wrapping)) :is(.badge, .dot) {
        grid-area: 1 / 3;
        align-self: start;
        justify-self: end;
        margin-inline-start: calc(var(--gw-space-2) * var(--gw-size));
      }

      /* Centered on the first line. A long count is cut off before it takes
         the text's room */
      :host(:state(wrapping)) .badge {
        justify-content: safe center;
        max-width: 100%;
        overflow: hidden;
        white-space: nowrap;
        margin-block-start: calc(
          (var(--gw-button-line) - 1.25rem * var(--gw-scale)) / 2
        );
      }

      :host(:state(wrapping)) .dot {
        margin-block-start: calc(
          (var(--gw-button-line) - 0.5rem * var(--gw-scale)) / 2
        );
      }
    `,
  ];

  declare variant:
    "brand" | "neutral" | "info" | "success" | "warning" | "danger";
  declare appearance: "accent" | "filled" | "outlined" | "plain";
  declare size: "xs" | "small" | "medium" | "large" | "xl";
  declare type: "button" | "submit" | "reset";
  declare href: string;
  declare label: string;
  declare disabled: boolean;
  /** Shows a spinning ring in place of the icon and ignores clicks. */
  declare loading: boolean;
  /** Pulses while a press waits on an answer, still taking more presses. */
  declare pending: boolean;
  /** SVG path data for an icon before the text. */
  declare icon: string;
  /** A CSS color, drawn as a small round dot in the icon's place. */
  declare swatch: string;
  /** Whether the text shows beside an icon: always, never, or not below `labelsBelow`. */
  declare labels: "show" | "hide" | "auto";
  /** The viewport width, as a CSS length, below which `labels="auto"` hides the text. */
  declare labelsBelow: string;
  /** Makes it a toggle button, announced as pressed or not. */
  declare toggle: boolean;
  /** Whether a toggle button is on. */
  declare pressed: boolean;
  /** A short count after the text, such as `3` or `99+`. */
  declare badge: string;
  /** A dot in the badge's place, for something new with no number. */
  declare dot: boolean;
  /** The badge or dot's color. */
  declare badgeTone: Tone;
  /** What the badge or dot means, read after the button's name. */
  declare badgeLabel: string;
  /** Fills its container and wraps the text onto as many lines as it needs. */
  declare wrap: boolean;
  /** A line under the text, only with `wrap`. The `description` slot wins over it. */
  declare description: string;

  // For `:state(wrapping)`: `wrap`, unless the button is a square icon
  readonly #internals = this.attachInternals();

  readonly #icon = createIcon("", { part: "icon" });

  readonly #iconSlot = h("slot", { name: "icon" });

  readonly #swatch = h("span", {
    class: "swatch",
    part: "swatch",
    "aria-hidden": "true",
  });

  // Typed, since inferring through h() and the tag map that holds this
  // element is circular for consumers that type-check the source
  readonly #lead: HTMLSpanElement = h(
    "span",
    { class: "lead" },
    this.#icon,
    this.#swatch,
    this.#iconSlot,
    h("span", { class: "ring", part: "ring" }),
  );

  // What the badge or dot says, after the text and inside its box, so it
  // joins the name as "Ideas, 3 suggestions"
  readonly #said = h("span", { class: "said" });

  readonly #text: HTMLSpanElement = h(
    "span",
    { class: "text", part: "text" },
    h("slot"),
    this.#said,
  );

  // Its own text is the `description` attribute, which slotted markup replaces
  readonly #describedSlot = h("slot", { name: "description" });

  readonly #description: HTMLSpanElement = h(
    "span",
    { class: "description", part: "description", id: "description" },
    this.#describedSlot,
  );

  readonly #badge = h("span", {
    class: "badge",
    part: "badge",
    "aria-hidden": "true",
  });

  readonly #dot = h("span", {
    class: "dot",
    part: "dot",
    "aria-hidden": "true",
  });

  readonly #over = h("span", { class: "ring over", part: "ring" });

  readonly #narrow = new Below(() => this.requestUpdate("labels"));

  // Presses still waiting on an answer, through waitFor()
  #waiting = 0;

  #control: HTMLButtonElement | HTMLAnchorElement | HTMLSpanElement = h(
    "button",
    {
      class: "button",
      part: "button",
    },
  );

  /** The host's text, without what a slotted description says. */
  #words(): string {
    return Array.from(this.childNodes, (node) =>
      node.nodeType === Node.COMMENT_NODE ||
      (node instanceof Element && node.slot === "description")
        ? ""
        : node.textContent,
    )
      .join("")
      .trim();
  }

  /** A plain `<a>` the page put inside, which the button wraps instead of `href`. */
  #link(): HTMLAnchorElement | null {
    return this.querySelector(":scope > a:not([slot])");
  }

  constructor() {
    super();
    this.icon = "";
    this.swatch = "";
    this.labels = "show";
    this.labelsBelow = defaultLabelsBelow;
    this.toggle = false;
    this.pressed = false;
    this.variant = "brand";
    this.appearance = "accent";
    this.size = "medium";
    this.type = "button";
    this.href = "";
    this.label = "";
    this.disabled = false;
    this.loading = false;
    this.pending = false;
    this.badge = "";
    this.dot = false;
    this.badgeTone = "accent";
    this.badgeLabel = "";
    this.wrap = false;
    this.description = "";

    // Registered first, so it runs before any listener an app adds
    this.addEventListener("click", (event) => {
      // The inner button ignores pointers when disabled, but a click on the
      // host itself still lands here
      if (this.loading || this.disabled) {
        event.preventDefault();
        event.stopImmediatePropagation();

        return;
      }

      // A click on the pill around a slotted link follows the link, keeping
      // the keys that open it in a new tab
      const link = this.#link();

      if (link !== null && !event.composedPath().includes(link)) {
        followLink(link, event);
      }

      // The native button is in the shadow root, so it has no form of its
      // own; submit and reset act on the form around the element instead
      const form = this.closest("form");

      if (
        form === null ||
        this.disabled ||
        event.defaultPrevented ||
        !(this.#control instanceof HTMLButtonElement)
      ) {
        return;
      }

      if (this.type === "submit") {
        form.requestSubmit();
      } else if (this.type === "reset") {
        form.reset();
      }
    });

    // The middle button on the pill opens the slotted link in a new tab, as
    // it would on the link itself
    this.addEventListener("auxclick", (event) => {
      const link = this.#link();

      if (
        event.button !== 1 ||
        this.loading ||
        this.disabled ||
        link === null ||
        event.composedPath().includes(link)
      ) {
        return;
      }

      followLink(link, event);
    });

    const focus = () => {
      this.#control.classList.toggle(
        "focused",
        this.#link()?.matches(":focus-visible") === true,
      );
    };

    this.addEventListener("focusin", focus);
    this.addEventListener("focusout", focus);

    this.#iconSlot.addEventListener("slotchange", () => {
      this.requestUpdate("icon");
    });

    this.#text.addEventListener("slotchange", () => {
      this.requestUpdate("href");
    });

    this.#describedSlot.addEventListener("slotchange", () => {
      this.requestUpdate("description");
    });

    new MutationObserver(() => {
      this.requestUpdate("href");
    }).observe(this, {
      subtree: true,
      attributes: true,
      attributeFilter: [
        "aria-current",
        "aria-disabled",
        "aria-expanded",
        "aria-haspopup",
        "aria-keyshortcuts",
        "title",
      ],
    });
  }

  /**
   * Marks a press as waiting on `answered`, such as a request to a device,
   * setting `pending` until it settles. Each call counts, so after several
   * quick presses it stays pending until the last has answered. Returns
   * `answered`, to chain on.
   */
  waitFor<T>(answered: Promise<T>): Promise<T> {
    this.#waiting += 1;
    this.pending = true;

    const settle = () => {
      this.#waiting -= 1;

      if (this.#waiting === 0) this.pending = false;
    };

    answered.then(settle, settle);

    return answered;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.requestUpdate("labels");
  }

  override disconnectedCallback() {
    this.#narrow.stop();
    super.disconnectedCallback();
  }

  protected override create(root: ShadowRoot) {
    this.#control.append(
      this.#lead,
      this.#text,
      this.#description,
      this.#badge,
      this.#dot,
      this.#over,
    );
    root.append(this.#control);
  }

  protected override update(changed: ReadonlySet<string>) {
    const link = this.#link();

    if (changed.has("href")) {
      const wanted = link ? "SPAN" : this.href ? "A" : "BUTTON";

      if (this.#control.tagName !== wanted) {
        const next = h(link ? "span" : this.href ? "a" : "button", {
          class: "button",
          part: "button",
        });

        next.append(...this.#control.childNodes);
        this.#control.replaceWith(next);
        this.#control = next;
      }
    }

    const control = this.#control;

    const hasIcon =
      this.icon !== "" ||
      this.swatch !== "" ||
      this.querySelector("[slot='icon']") !== null;

    this.#narrow.follow(this.labels === "auto" ? this.labelsBelow : "");

    const compact =
      this.labels === "hide" ||
      (this.labels === "auto" && this.#narrow.matches);

    control.classList.toggle("has-icon", hasIcon);
    control.classList.toggle("compact", compact);

    // A square icon button has no room for wrapped text
    const wrapping = this.wrap && !(compact && hasIcon);

    if (wrapping) this.#internals.states.add("wrapping");
    else this.#internals.states.delete("wrapping");

    // A framework clears it by setting `undefined`
    const description = this.description || "";

    const described =
      wrapping &&
      (description !== "" ||
        this.querySelector(":scope > [slot='description']") !== null);

    if (this.#describedSlot.textContent !== description) {
      this.#describedSlot.textContent = description;
    }

    this.#description.hidden = !described;

    control.classList.toggle(
      "current",
      link !== null &&
        (link.getAttribute("aria-current") ?? "false") !== "false",
    );
    setIconPath(this.#icon, this.icon);
    this.#icon.style.display = this.icon ? "" : "none";
    this.#swatch.style.background = this.swatch;
    this.#swatch.hidden = this.swatch === "" || this.icon !== "";
    // The app's own title wins over the text a hidden label leaves behind
    setAttribute(
      control,
      "title",
      this.getAttribute("title") ??
        (hasIcon && this.labels !== "show" ? this.#words() || null : null),
    );
    setAttribute(control, "aria-busy", this.loading ? "true" : null);

    // The native control takes the focus, so it's what announces these; a
    // slotted link carries its own
    if (!(control instanceof HTMLSpanElement)) {
      for (const name of [
        "aria-expanded",
        "aria-haspopup",
        "aria-keyshortcuts",
      ]) {
        setAttribute(control, name, this.getAttribute(name));
      }
    }

    // A framework clears a count by setting `undefined`
    const badge = this.badge || "";
    const counted = badge !== "";
    const said = counted || this.dot ? this.badgeLabel || badge : "";

    this.#badge.textContent = badge;
    this.#badge.hidden = !counted;
    this.#badge.toggleAttribute("data-wide", badge.length > 2);
    this.#badge.dataset.tone = this.badgeTone;
    this.#dot.hidden = counted || !this.dot;
    this.#dot.dataset.tone = this.badgeTone;
    this.#said.textContent = said ? `, ${said}` : "";

    if (control instanceof HTMLSpanElement) {
      // The slotted link is the control, so it carries the name
      setAttribute(control, "aria-label", null);
    } else {
      // A `label` stands in for the content, so it takes the count too
      setAttribute(
        control,
        "aria-label",
        this.label ? this.label + this.#said.textContent : null,
      );
    }

    // The description describes the control, hidden from its content so it
    // isn't run into the name. A slotted link names itself, and the
    // description is read after it instead
    const split = described && !(control instanceof HTMLSpanElement);

    setAttribute(this.#description, "aria-hidden", split ? "true" : null);
    setAttribute(
      control,
      "aria-describedby",
      split ? this.#description.id : null,
    );

    // The app's own `aria-disabled` leaves it focusable and clickable, so it
    // can say why. `disabled` wins over it
    const off = this.getAttribute("aria-disabled");

    if (control instanceof HTMLAnchorElement) {
      setAttribute(control, "href", this.disabled ? null : this.href);
      setAttribute(control, "aria-disabled", this.disabled ? "true" : off);
    } else if (control instanceof HTMLButtonElement) {
      control.type = this.type;
      control.disabled = this.disabled;
      setAttribute(control, "aria-disabled", this.disabled ? null : off);
      setAttribute(
        control,
        "aria-pressed",
        this.toggle ? String(this.pressed) : null,
      );
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-button": GwButton;
  }
}
