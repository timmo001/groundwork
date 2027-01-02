/**
 * `gw-choice-group`: one or several answers from choices with descriptions and
 * pictures, as native radios or checkboxes.
 * Docs: https://groundwork.timmo.dev/components/choice-group
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-chip.js";
import type { GwImage } from "./gw-image-viewer.js";
import { base, controlSizes, createIcon, targetArea } from "./styles.js";

// MDI's arrow-expand, image-outline and chevron-down
const expandIcon =
  "M10,21V19H6.41L10.91,14.5L9.5,13.09L5,17.59V14H3V21H10M14.5,10.91L19,6.41V10H21V3H14V5H17.59L13.09,9.5L14.5,10.91Z";

const pictureIcon =
  "M19,19H5V5H19M19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M13.96,12.29L11.21,15.83L9.25,13.47L6.5,17H17.5L13.96,12.29Z";

const chevronIcon =
  "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z";

/**
 * The component width, in pixels, below which pictures fold inside their
 * choices: narrower than a 320px phone's page leaves it, even inside a card.
 */
const defaultPictureInsideBelow = 220;

export interface ChoicePicture {
  /** Where the picture comes from. */
  readonly src: string;
  /** Its alternative text, which stands in for it if it fails. */
  readonly alt: string;
}

/**
 * A choice's words: a string, or parts of one where some, such as a path or a
 * command, are in the code font. Parts are joined as they are, spaces
 * included, and always set as text, never read as HTML or Markdown.
 */
export type ChoiceText =
  string | readonly (string | { readonly code: string })[];

export interface ChoiceItem {
  readonly value: string;
  readonly label: ChoiceText;
  /** A line or two under the label. */
  readonly description?: ChoiceText;
  readonly picture?: ChoicePicture;
  /** Marks it with the `recommended-label` chip. It doesn't pick it. */
  readonly recommended?: boolean;
  /** Shows the choice but stops it being picked. Say why in `reason`. */
  readonly disabled?: boolean;
  /** Why it's disabled, shown under it while it is. */
  readonly reason?: ChoiceText;
  /**
   * Draws a line above the choice, starting a new group. There's none on the
   * first choice, or where its `group` draws one already.
   */
  readonly separator?: boolean;
  /**
   * Names the group the choice is in. Choices in a row with the same group are
   * listed together under it as a heading, after a line.
   */
  readonly group?: string;
}

/** A choice's words as parts, a string being one. */
const textParts = (text: ChoiceText) => [text].flat();

/** The words alone, for a name. */
const plainText = (text: ChoiceText) =>
  textParts(text)
    .map((part) => (part instanceof Object ? part.code : part))
    .join("");

/** Whether there's anything to draw, as parts can all be empty. */
const hasWords = (text: ChoiceText | undefined): text is ChoiceText =>
  text !== undefined && plainText(text) !== "";

/** The words as they're drawn, a path's direction kept from those around it. */
const drawnText = (text: ChoiceText) =>
  textParts(text).map((part) =>
    part instanceof Object
      ? h("code", { part: "code", dir: "auto" }, part.code)
      : part,
  );

/** What one choice has drawn. */
interface Drawn {
  readonly item: ChoiceItem;
  /** Its place among the choices, which its ids end with. */
  readonly index: number;
  readonly card: HTMLDivElement;
  readonly input: HTMLInputElement;
  readonly reason: HTMLSpanElement | null;
  readonly detail: HTMLDivElement;
  readonly slot: HTMLSlotElement;
  readonly fold: HTMLDetailsElement | null;
  readonly toggle: HTMLElement | null;
  /** The words in its recommended chip. */
  readonly chip: HTMLSpanElement | null;
  picture: HTMLElement | null;
  failed: boolean;
}

/** Where the focus is among the choices. */
interface Focused {
  readonly value: string;
  readonly index: number;
  readonly part: "input" | "picture" | "toggle";
}

// What a press on a choice leaves to itself, rather than picking
const ownsPress =
  "label, summary, button, a[href], input, select, textarea, video, audio, [tabindex]";

/**
 * Picks one answer, or several with `multiple`, from choices that each have a
 * label and can have a description and a picture. Native radios or checkboxes
 * do the picking, so arrow keys and Space work as the browser has them, and a
 * form submits what's picked under `name`, once for each with `multiple`. A
 * form's reset puts back what it first showed with, and a disabled fieldset
 * around it disables it and leaves it out. A disabled choice is never sent.
 *
 * Pressing anywhere on a choice picks it, except on its picture. The picture
 * is a button that fires `gw-image-open`, for the app to show in a
 * `gw-image-viewer`. Pictured choices sit side by side while each has
 * `--gw-choice-group-picture-min`, and stack otherwise. Where the component is
 * narrower than `picture-inside-below`, such as in a narrow side pane, every
 * picture moves inside its choice, under the description, behind a button that
 * shows and hides it. What's picked, shown and focused holds across the two.
 * Choices without pictures are always a stacked list.
 *
 * A label, description or reason can have parts in the code font, and choices
 * can have lines and headings between them, all still one set of radios or
 * checkboxes.
 *
 * @element gw-choice-group
 * @summary One or several answers from choices with descriptions and pictures.
 *
 * @attr {ChoiceItem[]} options - The choices, as JSON.
 * @attr {string} label - The group's name, shown above it.
 * @attr {boolean} label-hidden - Hides the label but keeps it for assistive technology.
 * @attr {string} name - The form field name.
 * @attr {string} value - The picked choice's value.
 * @attr {boolean} multiple - Picks several, as checkboxes, kept in `values`.
 * @attr {string[]} values - The picked choices' values with `multiple`, as JSON.
 * @attr {string} hint - One line of help under the choices.
 * @attr {string} error - An error under the choices, which marks them invalid and is announced.
 * @attr {boolean} disabled - Disables every choice.
 * @attr {"xs"|"small"|"medium"|"large"|"xl"} size - The size. Defaults to `medium`.
 * @attr {number} picture-inside-below - The component width in pixels below which pictures fold inside their choices; `0` keeps them large. Defaults to `220`.
 * @attr {string} recommended-label - The chip on a recommended choice, for an app in another language. Defaults to `Recommended`.
 * @attr {string} open-picture-label - What a picture's button is named, before the choice's label. Defaults to `Open picture`.
 * @attr {string} show-picture-label - What the button that shows a folded picture is named, before the choice's label. Defaults to `Show picture`.
 *
 * @slot detail-{value} - More of the app's own under the description of the choice with that value.
 *
 * @csspart group - The fieldset.
 * @csspart label - The group's name.
 * @csspart choice - Each choice.
 * @csspart control - Its radio or checkbox.
 * @csspart option-label - Its label's text.
 * @csspart recommended - The chip on a recommended choice.
 * @csspart description - Its description.
 * @csspart reason - Why it's disabled.
 * @csspart code - A part of a label, description or reason in the code font.
 * @csspart separator - The line before a group, or before a choice with `separator`.
 * @csspart group-heading - A group's heading.
 * @csspart picture - Its picture.
 * @csspart picture-toggle - The button that shows a folded picture.
 * @csspart hint - The hint.
 * @csspart error - The error.
 *
 * @cssprop --gw-choice-group-picture-min - The least width of a pictured choice before they stack. Defaults to `12rem`.
 * @cssprop --gw-choice-group-picture-ratio - The shape of a picture's room, which shows all of the picture. Defaults to `16 / 9`.
 * @cssprop --gw-choice-group-scale - Scales the choices, around 1 for medium.
 * @cssprop --gw-target-min - The least hit area of the button that shows a folded picture. The theme sets it, larger on a touch screen; `0px` turns it off.
 *
 * @fires {Event} change - When what's picked changes.
 * @fires {CustomEvent<{ value: string }>} pick - When a choice is pressed or picked with the keyboard, the picked one included, after any `change`, with its `value` in `detail`.
 * @fires {CustomEvent<{ images: readonly GwImage[], index: number }>} gw-image-open - When a picture is pressed. `images` is every choice's picture in order, without any that failed, and `index` the pressed one's place in it, ready for `gw-image-viewer`'s `show()`.
 */
export class GwChoiceGroup extends GwElement {
  static formAssociated = true;

  static override properties = {
    options: { type: "json" },
    label: {},
    labelHidden: { type: "boolean", attribute: "label-hidden" },
    name: {},
    value: { reflect: true },
    multiple: { type: "boolean", reflect: true },
    values: { type: "json" },
    hint: {},
    error: { reflect: true },
    disabled: { type: "boolean", reflect: true },
    size: { reflect: true },
    pictureInsideBelow: { type: "number", attribute: "picture-inside-below" },
    recommendedLabel: { attribute: "recommended-label" },
    openPictureLabel: { attribute: "open-picture-label" },
    showPictureLabel: { attribute: "show-picture-label" },
  } as const;

  static override styles = [
    base,
    controlSizes("choice-group"),
    targetArea("summary"),
    css`
      :host {
        display: block;
        min-width: 0;
        inline-size: 100%;
        interpolate-size: allow-keywords;
      }

      fieldset {
        --_gw-pad: calc(var(--gw-space-3) * var(--gw-choice-group-scale, 1));
        --_gw-control: calc(1.125rem * var(--gw-choice-group-scale, 1));

        min-inline-size: 0;
        padding: 0;
        margin: 0;
        border: 0;
      }

      legend {
        padding: 0;
        margin-block-end: var(--gw-space-2);
        font-size: var(--gw-font-size-s);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      /* Only its width is watched, so what the pictures do to the height
         can't set the observer off again */
      .measure {
        block-size: 0;
      }

      /* With groups, each is a run of choices inside the list */
      .choices,
      .run {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-2);
      }

      /* Large pictures sit side by side, never in more columns than there
         are pictured choices in a run, and a choice without one takes a
         whole row */
      .choices[data-pictured]:not([data-inside]),
      .choices:not([data-inside]) > .run[data-pictured] {
        display: grid;
        grid-template-columns: repeat(
          auto-fill,
          minmax(
            min(
              100%,
              max(
                var(--gw-choice-group-picture-min, 12rem),
                (100% - (var(--_gw-columns) - 1) * var(--gw-space-2)) /
                  var(--_gw-columns) - 0.5px
              )
            ),
            1fr
          )
        );

        > .choice:not([data-pictured]),
        > .separator,
        > .group-heading {
          grid-column: 1 / -1;
        }
      }

      /* More room than between two choices, so it reads as a break */
      .separator {
        block-size: 0;
        margin: var(--gw-space-1) 0;
        border: 0;
        border-block-start: max(var(--gw-border-width), 1px) solid
          var(--gw-color-border-normal);
      }

      .group-heading {
        margin: 0;
        overflow-wrap: anywhere;
        font-size: calc(
          var(--gw-font-size-xs) * var(--gw-choice-group-scale, 1)
        );
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
      }

      /* Level with the words around it, and breaks anywhere, so a long path
         never widens a choice */
      code {
        font-family: var(--gw-font-mono);
        font-size: 0.9em;
        line-height: 1;
        overflow-wrap: anywhere;
        white-space: pre-wrap;
      }

      .choice {
        display: flex;
        flex-direction: column;
        min-inline-size: 0;
        min-block-size: 3rem;
        overflow: clip;
        cursor: pointer;
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
        transition:
          border-color var(--gw-motion-fast) var(--gw-motion-easing),
          background-color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      .choice:hover {
        border-color: var(--gw-color-border-loud);
      }

      .choice:has(> label:active):not(:has(input:disabled)) {
        border-color: var(--gw-color-border-loud);
        transition-duration: var(--gw-motion-instant);
      }

      .choice:has(input:checked) {
        background:
          linear-gradient(
            var(--gw-color-fill-accent-quiet),
            var(--gw-color-fill-accent-quiet)
          ),
          var(--gw-color-surface-raised);
      }

      /* On the tint, the gray and in some themes the text itself drop under
         4.5:1, so a picked choice's words take the full colors, a little
         darker where light */
      .choice:has(input:checked:enabled) .name {
        color: light-dark(
          color-mix(in oklab, var(--gw-color-text-strong), black 25%),
          var(--gw-color-text-strong)
        );
      }

      .choice:has(input:checked:enabled) :is(.description, .detail) {
        color: light-dark(
          color-mix(in oklab, var(--gw-color-text-primary), black 25%),
          var(--gw-color-text-primary)
        );
      }

      /* The chip's own tint would stack on the choice's */
      gw-chip::part(chip) {
        color: light-dark(
          color-mix(in oklab, var(--gw-color-text-strong), black 25%),
          var(--gw-color-text-strong)
        );
      }

      .choice:has(input:checked:enabled) gw-chip::part(chip) {
        background: transparent;
      }

      fieldset[aria-invalid] .choice {
        border-color: var(--gw-color-border-danger);
      }

      /* The words drop under the control where the chip has no room
         beside it */
      label {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-1) var(--_gw-pad);
        align-items: flex-start;
        padding: var(--_gw-pad);
        font-size: calc(
          var(--gw-font-size-s) * var(--gw-choice-group-scale, 1)
        );
        line-height: 1.45;
        cursor: pointer;
        transition: background-color var(--gw-motion-fast)
          var(--gw-motion-easing);
      }

      label:active:not(:has(input:disabled)) {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      input {
        flex: none;
        inline-size: var(--_gw-control);
        block-size: var(--_gw-control);
        margin: 0;
        margin-block-start: calc((1lh - var(--_gw-control)) / 2);
        font: inherit;
        cursor: pointer;
        accent-color: var(--gw-color-fill-accent-resting);
      }

      .text {
        display: flex;
        flex: 1 1 0;
        flex-direction: column;
        gap: var(--gw-space-1);
        max-inline-size: 100%;
        overflow-wrap: anywhere;
      }

      /* The chip ends the label's row, and drops under a label left with
         less than 6rem beside it */
      .row {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-1) var(--gw-space-2);
        align-items: flex-start;
      }

      .name {
        flex: 1 1 6rem;
        min-inline-size: 0;
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      /* It stays whole, a single word using some of the padding after it,
         before one too long for any line breaks */
      gw-chip {
        flex: none;
        max-inline-size: 100%;
        margin-block: calc((1lh - 1.6rem * var(--gw-control-scale, 1)) / 2);
        overflow-wrap: break-word;
      }

      gw-chip[data-one-word] {
        max-inline-size: calc(100% + var(--_gw-pad) * 0.875);
      }

      /* The pill grows with a label that wraps. Stacked, its words stretch
         to the pill's width, so one too long for it breaks. On a narrow
         screen its sides don't grow with the text */
      gw-chip::part(chip) {
        flex-direction: column;
        justify-content: center;
        align-items: stretch;
        min-inline-size: 0;
        block-size: auto;
        min-block-size: calc(
          2rem * var(--gw-chip-scale, 1) * var(--gw-control-scale, 1)
        );
        padding-block: 0.125rem;
        padding-inline: min(var(--gw-space-3) * var(--gw-chip-scale, 1), 3vw);
      }

      .chip-text {
        min-inline-size: 0;
      }

      .description,
      .reason {
        font-size: calc(
          var(--gw-font-size-xs) * var(--gw-choice-group-scale, 1)
        );
        color: var(--gw-color-text-secondary);
      }

      .choice:has(input:disabled) {
        cursor: not-allowed;
        background: transparent;
        border-color: var(--gw-color-border-normal);
        border-style: dashed;
      }

      .choice:has(input:disabled) :is(label, input) {
        cursor: not-allowed;
      }

      .choice:has(input:disabled) .name {
        color: var(--gw-color-text-disabled);
      }

      .picture {
        position: relative;
        display: block;
        flex: none;
        inline-size: 100%;
        aspect-ratio: var(--gw-choice-group-picture-ratio, 16 / 9);
        padding: 0;
        margin: 0;
        font: inherit;
        color: inherit;
        background: none;
        border: 0;
      }

      button.picture {
        cursor: zoom-in;
        /* No press look of its own, so the browser's tap highlight stays */
        -webkit-tap-highlight-color: inherit;
      }

      /* Over the image, which would otherwise cover an inset outline */
      .picture:focus-visible {
        outline: none;
      }

      .picture:focus-visible::after {
        position: absolute;
        inset: 0;
        content: "";
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(var(--gw-focus-width) * -1);
      }

      .choice > .picture::after {
        border-start-start-radius: var(--gw-radius-panel);
        border-start-end-radius: var(--gw-radius-panel);
      }

      .fold > .picture::after {
        border-end-start-radius: var(--gw-radius-panel);
        border-end-end-radius: var(--gw-radius-panel);
      }

      img {
        position: absolute;
        inset: 0;
        inline-size: 100%;
        block-size: 100%;
        object-fit: contain;
      }

      /* A failed picture is its alternative text, and picks like the rest */
      .picture.failed {
        display: grid;
        place-items: center;
        padding: var(--_gw-pad);
        overflow: auto;
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
        text-align: center;
      }

      /* Dark behind light whatever the theme, as it sits on the picture */
      .cue {
        position: absolute;
        inset-block-end: 0.375rem;
        inset-inline-end: 0.375rem;
        display: grid;
        place-items: center;
        inline-size: 1.5rem;
        block-size: 1.5rem;
        color: #fff;
        background: oklch(15% 0 0 / 72%);
        border: 1px solid oklch(100% 0 0 / 45%);
        border-radius: 50%;
      }

      .cue > .icon {
        inline-size: 0.875rem;
        block-size: 0.875rem;
      }

      .fold[hidden] {
        display: none;
      }

      .fold::details-content {
        block-size: 0;
        overflow: clip;
        transition:
          block-size var(--gw-motion-normal) var(--gw-motion-easing),
          content-visibility var(--gw-motion-normal) allow-discrete;
      }

      .fold[open]::details-content {
        block-size: auto;
      }

      label,
      summary {
        --_gw-toggle: calc(
          2rem * var(--gw-choice-group-scale, 1) * var(--gw-control-scale, 1)
        );
        /* How far the button's press area reaches above and below it */
        --_gw-reach: max(
          0px,
          (var(--gw-target-min, 0px) - var(--_gw-toggle)) / 2
        );
      }

      summary {
        position: relative;
        display: flex;
        gap: var(--gw-space-1);
        align-items: center;
        justify-content: center;
        inline-size: max-content;
        block-size: var(--_gw-toggle);
        padding-inline: var(--gw-space-2);
        /* Its press area stays off the label above and the picture below */
        margin-block: var(--_gw-reach) max(var(--_gw-pad), var(--_gw-reach));
        margin-inline-start: calc(var(--_gw-pad) * 2 + var(--_gw-control));
        list-style: none;
        cursor: pointer;
        user-select: none;
        border: var(--gw-border-width) solid var(--gw-color-border-loud);
        border-radius: var(--gw-radius-pill);
      }

      /* Room for the press area of a control in the app's detail too */
      .fold:has(+ .detail:not([hidden])) summary {
        margin-block-end: max(var(--_gw-pad), var(--_gw-reach) * 2);
      }

      summary::-webkit-details-marker {
        display: none;
      }

      summary:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      summary:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      summary > .icon {
        inline-size: 1.125rem;
        block-size: 1.125rem;
      }

      summary > .icon:last-child {
        transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .fold[open] summary > .icon:last-child {
        rotate: 180deg;
      }

      .choice:has(.fold:not([hidden])) label {
        padding-block-end: max(0px, var(--gw-space-2) - var(--_gw-reach));
      }

      .detail {
        padding: 0 var(--_gw-pad) var(--_gw-pad);
        padding-inline-start: calc(var(--_gw-pad) * 2 + var(--_gw-control));
        font-size: calc(
          var(--gw-font-size-xs) * var(--gw-choice-group-scale, 1)
        );
        overflow-wrap: anywhere;
      }

      .detail[hidden] {
        display: none;
      }

      p {
        margin: 0;
        margin-block-start: var(--gw-space-2);
        font-size: var(--gw-font-size-xs);
      }

      p[hidden],
      legend[hidden] {
        display: none;
      }

      .hint {
        color: var(--gw-color-text-secondary);
      }

      .error {
        color: var(--gw-color-danger);
      }

      .hidden-label {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* Forced colors drop the tint, so the picked ones take a heavier
         border, which the others leave room for so nothing moves */
      @media (forced-colors: active) {
        .choice {
          padding: 2px;
        }

        .choice:has(input:checked) {
          padding: 0;
          background: Canvas;
          border: calc(var(--gw-border-width) + 2px) solid Highlight;
        }

        .choice:has(input:disabled),
        .choice:has(input:disabled) .name {
          color: GrayText;
          border-color: GrayText;
        }

        .cue {
          border-color: CanvasText;
        }
      }
    `,
  ];

  declare options: readonly ChoiceItem[];
  declare label: string;
  /** Keeps the label as the accessible name without showing it. */
  declare labelHidden: boolean;
  declare name: string;
  declare value: string;
  declare multiple: boolean;
  declare values: readonly string[];
  declare hint: string;
  declare error: string;
  declare disabled: boolean;
  declare size: "xs" | "small" | "medium" | "large" | "xl";
  /** The component width in pixels below which pictures fold inside. */
  declare pictureInsideBelow: number;
  declare recommendedLabel: string;
  declare openPictureLabel: string;
  declare showPictureLabel: string;

  constructor() {
    super();
    this.options = [];
    this.label = "";
    this.labelHidden = false;
    this.name = this.#ownName;
    this.value = "";
    this.multiple = false;
    this.values = [];
    this.hint = "";
    this.error = "";
    this.disabled = false;
    this.size = "medium";
    this.pictureInsideBelow = defaultPictureInsideBelow;
    this.recommendedLabel = "Recommended";
    this.openPictureLabel = "Open picture";
    this.showPictureLabel = "Show picture";
  }

  readonly #internals = this.attachInternals();

  /** The name that keeps its radios together until the app gives one. */
  readonly #ownName = `gw-choice-group-${Math.random().toString(36).slice(2)}`;

  /** What it first showed with, which a form's reset puts back. */
  #initial: { value: string; values: readonly string[] } | null = null;

  /** Whether a disabled fieldset or form around it disables it. */
  #formDisabled = false;

  #drawn: Drawn[] = [];

  /** The values of the choices whose folded picture is shown. */
  readonly #shown = new Set<string>();

  /** The width it has, or 0 before it's laid out. */
  #width = 0;

  /** Whether pictures are inside their choices. */
  #inside = false;

  readonly #measure = h("div", { class: "measure" });

  readonly #legend = h("legend", { part: "label" });

  readonly #choices = h("div", { class: "choices" });

  readonly #fieldset = h(
    "fieldset",
    { part: "group" },
    this.#legend,
    this.#choices,
  );

  readonly #hint = h("p", { class: "hint", part: "hint", id: "hint" });

  readonly #error = h("p", {
    class: "error",
    part: "error",
    id: "error",
    role: "alert",
  });

  readonly #resize = new ResizeObserver(([entry]) => {
    // Hidden, such as in a closed dialog, it keeps what it had
    if (entry === undefined || entry.contentRect.width === 0) return;

    this.#width = entry.contentRect.width;
    // A frame later, as folding changes the page's height, which other
    // observers can't take while this one is running
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => this.#fit());
  });

  #frame = 0;

  formResetCallback() {
    if (this.#initial === null) return;

    this.value = this.#initial.value;
    this.values = this.#initial.values;
    // Set again even where unchanged, as the browser reset the controls' state
    this.requestUpdate("value");
  }

  formDisabledCallback(disabled: boolean) {
    this.#formDisabled = disabled;
    this.requestUpdate("disabled");
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#resize.observe(this.#measure);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#resize.disconnect();
    cancelAnimationFrame(this.#frame);
  }

  /** Focuses the picked choice's control, or the first that can be picked. */
  override focus(options?: FocusOptions) {
    const usable = this.#drawn.filter(({ input }) => !input.disabled);

    (usable.find(({ input }) => input.checked) ?? usable[0])?.input.focus(
      options,
    );
  }

  get #picked(): ReadonlySet<string> {
    if (!this.multiple) return new Set(this.value ? [this.value] : []);

    return new Set(Array.isArray(this.values) ? this.values : []);
  }

  #choose(input: HTMLInputElement, value: string) {
    const picked = new Set(this.#picked);

    if (input.checked === picked.has(value)) return;

    if (this.multiple) {
      if (input.checked) picked.add(value);
      else picked.delete(value);

      // In the choices' order, then any the app set that aren't among them
      const known = this.#drawn.map(({ item }) => item.value);

      this.values = [
        ...known.filter((one) => picked.has(one)),
        ...[...picked].filter((one) => !known.includes(one)),
      ];
    } else {
      if (!input.checked) return;

      this.value = value;
    }

    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  // A click comes before the control's own change, so it chooses first, and
  // `pick` sees what's now picked
  #pick(input: HTMLInputElement, value: string) {
    this.#choose(input, value);
    this.dispatchEvent(
      new CustomEvent("pick", {
        detail: { value },
        bubbles: true,
        composed: true,
      }),
    );
  }

  // Space and Enter don't click a radio that's already checked in every
  // browser, so they pick it here, as gw-segmented does
  #pickByKey(input: HTMLInputElement, value: string) {
    const modified = (event: KeyboardEvent) =>
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

    let spaced = false;

    input.addEventListener("keydown", (event) => {
      if (event.repeat || modified(event)) return;

      if (event.key === " ") spaced = true;
      else if (event.key === "Enter" && input.checked) this.#pick(input, value);
    });

    input.addEventListener("keyup", (event) => {
      if (event.key !== " " || !spaced) return;

      spaced = false;

      if (!input.checked || modified(event)) return;

      // Firefox would click it after this, and pick it twice
      event.preventDefault();
      this.#pick(input, value);
    });
  }

  #openPicture(value: string) {
    const pictured = this.#drawn.flatMap(({ item, failed }) =>
      item.picture === undefined || failed
        ? []
        : [
            {
              value: item.value,
              src: item.picture.src,
              name: plainText(item.label),
            },
          ],
    );

    const images: readonly GwImage[] = pictured.map(({ src, name }) => ({
      src,
      name,
    }));

    this.dispatchEvent(
      new CustomEvent("gw-image-open", {
        detail: {
          images,
          index: pictured.findIndex((one) => one.value === value),
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #picture(drawn: Drawn, picture: ChoicePicture) {
    const image = h("img", {
      id: `image-${drawn.index}`,
      src: picture.src,
      alt: picture.alt,
      loading: "lazy",
    });

    const button = h(
      "button",
      {
        type: "button",
        class: "picture",
        part: "picture",
        "aria-describedby": image.id,
      },
      image,
      h(
        "span",
        { class: "cue", "aria-hidden": "true" },
        createIcon(expandIcon),
      ),
    );

    button.addEventListener("click", () => {
      this.#openPicture(drawn.item.value);
    });

    image.addEventListener("error", () => {
      const alt = h(
        "span",
        { class: "picture failed", part: "picture" },
        picture.alt,
      );

      const focused = this.shadowRoot?.activeElement === button;

      drawn.failed = true;
      button.replaceWith(alt);
      drawn.picture = alt;

      if (focused) drawn.input.focus({ preventScroll: true });
    });

    return button;
  }

  #draw(item: ChoiceItem, index: number): Drawn {
    const input = h("input", {
      type: this.multiple ? "checkbox" : "radio",
      part: "control",
      value: item.value,
      "aria-labelledby": `name-${index}`,
    });

    const reason = hasWords(item.reason)
      ? h(
          "span",
          {
            class: "reason",
            part: "reason",
            id: `reason-${index}`,
            hidden: item.disabled !== true,
          },
          ...drawnText(item.reason),
        )
      : null;

    const chip = item.recommended ? h("span", { class: "chip-text" }) : null;

    const label = h(
      "label",
      {},
      input,
      h(
        "span",
        { class: "text" },
        h(
          "span",
          { class: "row" },
          h(
            "span",
            { class: "name", part: "option-label", id: `name-${index}` },
            ...drawnText(item.label),
          ),
          chip
            ? h(
                "gw-chip",
                {
                  part: "recommended",
                  tone: "accent",
                  size: "small",
                  id: `recommended-${index}`,
                },
                chip,
              )
            : null,
        ),
        hasWords(item.description)
          ? h(
              "span",
              {
                class: "description",
                part: "description",
                id: `description-${index}`,
              },
              ...drawnText(item.description),
            )
          : null,
        reason,
      ),
    );

    const slot = h("slot", { name: `detail-${item.value}` });

    const detail = h(
      "div",
      { class: "detail", id: `detail-${index}`, hidden: true },
      slot,
    );

    const toggle = item.picture
      ? h(
          "summary",
          { part: "picture-toggle" },
          createIcon(pictureIcon),
          createIcon(chevronIcon),
        )
      : null;

    const fold =
      toggle === null
        ? null
        : h(
            "details",
            { class: "fold", hidden: true, open: this.#shown.has(item.value) },
            toggle,
          );

    const card = h(
      "div",
      {
        class: "choice",
        part: "choice",
        "data-pictured": item.picture !== undefined,
      },
      label,
      fold,
      detail,
    );

    const drawn: Drawn = {
      item,
      index,
      card,
      input,
      reason,
      detail,
      slot,
      fold,
      toggle,
      chip,
      picture: null,
      failed: false,
    };

    if (item.picture !== undefined) {
      drawn.picture = this.#picture(drawn, item.picture);
    }

    this.#word(drawn);
    this.#describe(drawn);

    input.addEventListener("change", () => this.#choose(input, item.value));
    input.addEventListener("click", () => this.#pick(input, item.value));

    if (!this.multiple) this.#pickByKey(input, item.value);

    fold?.addEventListener("toggle", () => {
      if (fold.open) this.#shown.add(item.value);
      else this.#shown.delete(item.value);
    });

    slot.addEventListener("slotchange", () => {
      detail.hidden = slot.assignedNodes().length === 0;
      this.#describe(drawn);
    });

    // A press on the card outside its label picks it too, unless it's on
    // something with a job of its own
    card.addEventListener("click", (event) => {
      for (const node of event.composedPath()) {
        if (node === card) break;

        if (
          node instanceof Element &&
          (node.matches(ownsPress) || node.matches("button.picture *"))
        ) {
          return;
        }
      }

      input.click();
    });

    this.#placePicture(drawn);

    return drawn;
  }

  /** Puts the words the app can change on a choice's chip and buttons. */
  #word({ item, chip, toggle, picture, failed }: Drawn) {
    const name = plainText(item.label);

    if (chip !== null) {
      chip.textContent = this.recommendedLabel;
      chip.parentElement?.toggleAttribute(
        "data-one-word",
        !/\s/.test(this.recommendedLabel.trim()),
      );
    }

    if (toggle !== null) {
      setAttribute(toggle, "aria-label", `${this.showPictureLabel}: ${name}`);
    }

    if (picture !== null && !failed) {
      setAttribute(picture, "aria-label", `${this.openPictureLabel}: ${name}`);
    }
  }

  #describe({ item, index, input, reason, detail }: Drawn) {
    const ids = [
      item.recommended ? `recommended-${index}` : "",
      hasWords(item.description) ? `description-${index}` : "",
      reason === null || reason.hidden ? "" : reason.id,
      detail.hidden ? "" : detail.id,
    ].filter(Boolean);

    setAttribute(input, "aria-describedby", ids.join(" ") || null);
  }

  /**
   * Where a picture goes: above the words, or inside the fold under them
   * where there's no room for that.
   */
  #placePicture({ card, fold, picture }: Drawn) {
    if (fold === null || picture === null) return;

    fold.hidden = !this.#inside;

    if (this.#inside) fold.append(picture);
    else card.prepend(picture);
  }

  /** Moves every picture across when the width crosses the line. */
  #fit() {
    const inside =
      this.#width > 0 && this.#width < (this.pictureInsideBelow ?? 0);

    if (inside === this.#inside) return;

    const focused = this.shadowRoot?.activeElement;

    this.#inside = inside;
    this.#choices.toggleAttribute("data-inside", inside);

    for (const drawn of this.#drawn) {
      const { input, picture, fold, toggle } = drawn;
      const onPicture = focused !== null && focused === picture;
      const onToggle = focused !== null && focused === toggle;

      this.#placePicture(drawn);

      if (!onPicture && !onToggle) continue;

      // Its own control where that still shows, else the one in its place
      const next = inside
        ? onPicture && fold?.open !== true
          ? toggle
          : picture
        : drawn.failed
          ? input
          : picture;

      next?.focus({ preventScroll: true });
    }
  }

  #focused(): Focused | null {
    const active = this.shadowRoot?.activeElement;

    if (!active) return null;

    for (const [index, drawn] of this.#drawn.entries()) {
      const part =
        active === drawn.input
          ? "input"
          : active === drawn.picture
            ? "picture"
            : active === drawn.toggle
              ? "toggle"
              : null;

      if (part !== null) return { value: drawn.item.value, index, part };
    }

    return null;
  }

  /**
   * Puts the focus a redraw dropped back on the same part of the same choice,
   * else on the control of the nearest one that can be picked.
   */
  #refocus({ value, index, part }: Focused) {
    const at = this.#drawn.findIndex(({ item }) => item.value === value);
    const own = part === "input" ? null : this.#drawn[at]?.[part];
    const from = at < 0 ? index : at;

    const nearest = this.#drawn
      .map(({ input }, place) => ({ input, away: Math.abs(place - from) }))
      .filter(({ input }) => !input.disabled)
      .sort((a, b) => a.away - b.away)[0];

    (own ?? nearest?.input)?.focus({ preventScroll: true });
  }

  /**
   * Puts the choices in the list, with a line above each that has `separator`.
   * With any in a group, choices in a row with the same one make a run, with
   * the group's heading and a line before each run but the first.
   */
  #layOut() {
    // An empty name is no group
    const groupOf = ({ item }: Drawn) => item.group || undefined;
    const grouped = this.#drawn.some((drawn) => groupOf(drawn) !== undefined);
    const runs: { group: string | undefined; drawn: Drawn[] }[] = [];

    for (const drawn of this.#drawn) {
      const run = runs.at(-1);

      if (run !== undefined && run.group === groupOf(drawn)) {
        run.drawn.push(drawn);
      } else {
        runs.push({ group: groupOf(drawn), drawn: [drawn] });
      }
    }

    const line = () => h("hr", { class: "separator", part: "separator" });

    const cards = (run: readonly Drawn[]) =>
      run.flatMap(({ item, card }, at) =>
        item.separator && at > 0 ? [line(), card] : [card],
      );

    const pictured = (run: readonly Drawn[]) =>
      run.filter(({ item }) => item.picture).length;

    this.#choices.replaceChildren(
      ...runs.flatMap(({ group, drawn }, index) => {
        if (!grouped) return cards(drawn);

        const id = `group-${index}`;

        const run = h(
          "div",
          {
            class: "run",
            role: group === undefined ? null : "group",
            "aria-labelledby": group === undefined ? null : id,
            "data-pictured": pictured(drawn) > 0,
          },
          group === undefined
            ? null
            : h(
                "p",
                {
                  class: "group-heading",
                  part: "group-heading",
                  id,
                  role: "none",
                },
                group,
              ),
          ...cards(drawn),
        );

        return index === 0 ? [run] : [line(), run];
      }),
    );

    this.#choices.toggleAttribute(
      "data-pictured",
      !grouped && pictured(this.#drawn) > 0,
    );
    // The most in any run, so pictures are one size across them, and at least
    // two, so a lone picture isn't stretched across a wide page
    this.#choices.style.setProperty(
      "--_gw-columns",
      String(Math.max(2, ...runs.map(({ drawn }) => pictured(drawn)))),
    );
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#measure, this.#fieldset, this.#hint, this.#error);
  }

  protected override update(changed: ReadonlySet<string>) {
    this.#initial ??= { value: this.value, values: this.values };

    const redraw = changed.has("options") || changed.has("multiple");
    const focused = redraw ? this.#focused() : null;

    if (redraw) {
      const options = Array.isArray(this.options) ? this.options : [];

      this.#drawn = options.map((item, index) => this.#draw(item, index));
      this.#layOut();
    }

    if (
      ["recommendedLabel", "openPictureLabel", "showPictureLabel"].some(
        (property) => changed.has(property),
      )
    ) {
      for (const drawn of this.#drawn) this.#word(drawn);
    }

    // Read as it first draws, so a narrow one never paints its pictures large
    this.#width ||= this.#measure.offsetWidth;
    this.#fit();

    const picked = this.#picked;
    const disabled = this.disabled || this.#formDisabled;

    for (const { item, input } of this.#drawn) {
      input.name = this.name;
      input.checked = picked.has(item.value);
      input.disabled = item.disabled === true || disabled;
      setAttribute(input, "aria-invalid", this.error ? "true" : null);
    }

    // One Tab stop for a single answer. Browsers group radios by themselves
    // until something else sits between them, as the pictures do, and WebKit
    // then stops on each one while none is picked
    const usable = this.#drawn.filter(({ input }) => !input.disabled);
    const stop = usable.find(({ input }) => input.checked) ?? usable[0];

    for (const { input } of this.#drawn) {
      input.tabIndex = this.multiple || input === stop?.input ? 0 : -1;
    }

    if (focused !== null) this.#refocus(focused);

    this.#legend.textContent = this.label;
    this.#legend.hidden = !this.label;
    this.#legend.className = this.labelHidden ? "hidden-label" : "";
    this.#hint.textContent = this.hint;
    this.#hint.hidden = !this.hint;
    this.#error.textContent = this.error;
    this.#error.hidden = !this.error;
    setAttribute(this.#fieldset, "aria-invalid", this.error ? "true" : null);
    setAttribute(
      this.#fieldset,
      "aria-describedby",
      [this.hint ? "hint" : "", this.error ? "error" : ""].join(" ").trim() ||
        null,
    );

    // A form reads the attribute, so a name set as a property goes there too
    const name = this.name === this.#ownName ? "" : this.name;

    if (changed.has("name")) setAttribute(this, "name", name || null);

    // What's picked and can be, which a form leaves out while it's disabled
    const sent = this.#drawn
      .filter(({ item }) => picked.has(item.value) && item.disabled !== true)
      .map(({ item }) => item.value);

    if (this.multiple) {
      const data = new FormData();

      for (const value of sent) data.append(name, value);

      this.#internals.setFormValue(name && sent.length > 0 ? data : null);
    } else {
      this.#internals.setFormValue(sent[0] ?? null);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-choice-group": GwChoiceGroup;
  }
}
