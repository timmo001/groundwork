/**
 * `gw-popover`: a small surface anchored to the button that opened it.
 * Docs: https://groundwork.timmo.dev/components/popover
 *
 * @module
 */
import {
  defaultSheetBelow,
  defaultSheetBelowHeight,
  opensAsSheet,
  sheetLayout,
} from "./adaptive.js";
import { Dismissal, dismissalStyles, sendBeforeClose } from "./dismiss.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import { escapeTaken } from "./escape.js";
import { tabbables, trapTab } from "./focus-trap.js";
import { hideEmptyFooter } from "./footer-slot.js";
import type {} from "./gw-button.js";
import { type StepDirection, slideStep } from "./motion.js";
import { besideLayout, besidePositionTry } from "./placement.js";
import { type CloseWay, Scrim } from "./scrim.js";
import {
  SheetDrag,
  type SheetOpenAt,
  type SheetResize,
  sheetDefaults,
  sheetProperties,
} from "./sheet-drag.js";
import { base, flushOptionList } from "./styles.js";
import { standIn } from "./overflow.js";

const gap = 8;

// MDI's close and arrow-left
const closeIcon =
  "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";

const backIcon =
  "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z";

/**
 * A confirmation, rename or small form that opens next to the button that
 * asked for it, rather than as a dialog in the middle of the screen. On a
 * narrow or short screen, under 600px wide or 500px tall, it's a bottom
 * sheet. Opened without a button, such as after a save, it sits in the
 * middle like a dialog.
 *
 * It's on the Popover API, in the top layer, and closes on Esc or a click
 * outside. A clear scrim covers the page while it's open, so that click only
 * closes it, and nothing beneath reacts; Tab and Shift+Tab stay inside it,
 * wrapping at the ends, so it's a modal dialog to the keyboard too. Open it
 * with `show(anchor)`, or `toggle(anchor)` from a key that also closes it,
 * asking first when it's dirty. It
 * focuses the close button, or the first element in its content with
 * `autofocus`, such as a field it's opened to fill in. Put buttons in the
 * `actions` slot: a click on one with a `value` closes it with that value,
 * and fires `close`.
 * `confirm` makes it an `alertdialog`, for a question that needs an answer.
 *
 * For a second step in the same popover, change its content inside `step()`
 * and set `back`, which shows a Back button that fires `back`. Escape and a
 * click outside still close it all, while Android's back gesture steps back.
 *
 * As a bottom sheet it opens at its content's height, or half the screen when
 * that's longer, and a finger drags it from anywhere between its smallest,
 * opening and largest sizes, or swipes it closed, asking first as the close
 * button does once there are changes. A bar at its top drags it with a mouse
 * too, and steps through the sizes on a press or the arrow keys.
 *
 * @element gw-popover
 * @summary A small surface anchored to the button that opened it.
 *
 * @attr {string} heading - The heading beside the close button.
 * @attr {boolean} confirm - Makes it an `alertdialog`, for a question that needs an answer.
 * @attr {boolean} fit - Sizes it to its content beside a button or in the middle: at least `--gw-popover-width`, and no wider than the window, so a wide control inside never scrolls sideways.
 * @attr {boolean} live - For controls that apply at once over something being watched, such as a picture's brightness: changing them isn't an edit, so closing never asks to discard, and the backdrop dims the page by 15% rather than 40%.
 * @attr {number} sheet-below - Overrides the viewport width in pixels below which it's a bottom sheet; `0` turns the width rule off. Defaults to `600`.
 * @attr {number} sheet-below-height - Overrides the viewport height in pixels below which it's a bottom sheet, such as a phone on its side; `0` turns the height rule off. Defaults to `500`.
 * @attr {string} close-label - The close button's name, for an app in another language. Defaults to `Close`.
 * @attr {boolean} back - Shows a Back button before the heading, for a step beyond the first.
 * @attr {string} back-label - The Back button's name, for an app in another language. Defaults to `Back`.
 * @attr {string} discard-question - The question asked before closing with edits, for an app in another language. Defaults to `Discard your changes?`.
 * @attr {string} keep-label - The button that goes back to editing. Defaults to `Keep editing`.
 * @attr {string} discard-label - The button that throws the edits away. Defaults to `Discard`.
 * @attr {"half"|"largest"} open-at - The size a bottom sheet opens at: `half` the screen, or its `largest`, with the smaller ones still a drag away. Short content has one size, its own, either way. Defaults to `half`.
 * @attr {"snap"|"free"|"none"} resize - How a bottom sheet sizes: `snap` to its smallest, opening and largest sizes, `free` wherever it's let go, or `none` at its content's height, up to the largest. Defaults to `snap`.
 * @attr {boolean} no-swipe-close - A swipe resists and springs back rather than closing the bottom sheet.
 * @attr {boolean} no-outside-close - A press outside does nothing, beside its button too.
 * @attr {boolean} no-back-close - Escape and Back don't close it, beside its button too. Back still steps back where there's `back`.
 * @attr {boolean} no-handle - Hides the bottom sheet's bar; the heading still drags.
 * @attr {boolean} no-handle-tap - A press on the bar does nothing.
 * @attr {"anywhere"|"handle"} drag-from - Where a finger drags the bottom sheet from: `anywhere`, or the bar and heading only. Defaults to `anywhere`.
 * @attr {string} handle-label - The bar's name, for an app in another language. Defaults to `Size`.
 * @attr {number} swipe-speed - How fast, in pixels a second, a release counts as a quick swipe. Defaults to `500`.
 * @attr {number} close-distance - How far, in pixels, below its smallest size a slow drag closes it, never more than half that size. Defaults to `56`.
 *
 * @slot - The content.
 * @slot actions - Buttons; one with a `value` closes it with that value.
 *
 * @csspart surface - The popover's surface.
 * @csspart scrim - The clear layer over the page that takes a click outside.
 * @csspart header - The row with the heading and close button.
 * @csspart back - The Back button, a `gw-button`.
 * @csspart heading - The heading.
 * @csspart close - The close button, a `gw-button`.
 * @csspart body - The content, which scrolls. A `gw-option-list` placed
 * straight in it lines up with the heading by itself; one inside your own
 * element keeps the padding around it.
 * @csspart footer - The actions row, kept below the content and left out while no action shows.
 * @csspart handle - A bottom sheet's bar.
 * @csspart discard - The view asking whether to discard edits, in place of the content.
 * @csspart discard-question - Its question.
 * @csspart discard-actions - The row with Keep editing and Discard.
 * @csspart discard-keep - The Keep editing button, a `gw-button`.
 * @csspart discard-confirm - The Discard button, a `gw-button`.
 *
 * @cssprop --gw-popover-close-scale - Scales the close and Back buttons, around 1 for medium. Defaults to `0.8`, small.
 * @cssprop --gw-discard-scale - Scales the Keep editing and Discard buttons, around 1 for medium. Defaults to `0.8`, small.
 * @cssprop --gw-popover-width - Its width beside a button, or its least width with `fit`. Defaults to `20rem`.
 * @cssprop --gw-popover-gap - The space between the button and it, kept from the window's edges too. Defaults to `8px`.
 * @cssprop --gw-popover-max-height - The tallest it grows beside a button, whichever side it opens on, never past the room there. Unset, only the room caps it. A plain `max-height` or `min-height` on its `surface` part gives way when it opens over, or is too tall for both sides. Not for the sheet or the middle of the screen.
 * @cssprop --gw-popover-position-area - Where it opens beside the button, as a `position-area`, flipping to the side with more room. Defaults to `block-end span-inline-end`, under it from its start edge.
 * @cssprop --gw-popover-padding - The space inside it. Defaults to `--gw-space-4`.
 * @cssprop --gw-popover-background - The surface. Defaults to `--gw-color-surface-overlay`.
 * @cssprop --gw-popover-border-color - The border. Defaults to `--gw-color-border-normal`.
 * @cssprop --gw-popover-radius - The corners. Defaults to `--gw-radius-panel`.
 * @cssprop --gw-popover-shadow - The shadow. Defaults to `--gw-shadow-l`.
 * @cssprop --gw-popover-backdrop - The backdrop behind a centered popover or sheet. Defaults to `rgb(0 0 0 / 40%)`, or `15%` with `live`.
 * @cssprop --gw-adaptive-sheet-width - The widest it grows as a bottom sheet, centered. Defaults to `40rem`.
 * @cssprop --gw-adaptive-sheet-height - Its largest height as a bottom sheet, its content scrolling past that. Defaults to `90dvh`.
 * @cssprop --gw-adaptive-sheet-open-height - The height of its half size, which longer content opens at unless `open-at` is `largest`. Defaults to `50dvh`.
 * @cssprop --gw-adaptive-sheet-min-height - Its smallest size, never cutting the header, footer and a row; `0` for none. Defaults to `25dvh`.
 * @cssprop --gw-adaptive-sheet-top-gap - The page always left showing above it, below the status bar. Defaults to `48px`.
 * @cssprop --gw-adaptive-sheet-handle-width - The bar's width. Defaults to `40px`.
 * @cssprop --gw-adaptive-sheet-handle-height - The bar's height. Defaults to `4px`.
 * @cssprop --gw-adaptive-sheet-handle-color - The bar's color. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-sheet-body-height - Set by an open bottom sheet on itself: the height its content has to fill. Read it, don't set it.
 * @cssprop --gw-popover-scrollbar-size - Its scrollbars' thickness. Defaults to `--gw-scrollbar-inner-size`, `0.25rem`.
 * @cssprop --gw-popover-scrollbar-radius - Its scrollbar thumbs' corners. Defaults to `--gw-scrollbar-inner-radius`, the thickness, fully round.
 * @cssprop --gw-popover-scrollbar-thumb - Its scrollbar thumbs' fill. Defaults to `--gw-scrollbar-inner-thumb`.
 * @cssprop --gw-popover-scrollbar-thumb-hovered - A thumb's fill under the pointer. Defaults to `--gw-scrollbar-inner-thumb-hovered`.
 * @cssprop --gw-popover-scrollbar-track - Its scrollbars' track. Defaults to `--gw-scrollbar-inner-track`, clear.
 *
 * @fires {CustomEvent<{ reason: CloseWay | "action", returnValue: string }>} before-close - Before a person closes it, with `reason`: `button` (the close button or `toggle()`), `outside`, `back` (Esc or Back), `swipe` or `action` (a button with a `value`, which `returnValue` then holds; `""` for the rest). Cancel it with `preventDefault()` to keep it open, or set `dirty` to have it ask or not. Not sent by `close()` or Discard, and doesn't bubble.
 * @fires {Event} close - When it closes; `returnValue` holds the button's value.
 * @fires {Event} back - When Back is pressed, to show the step before.
 */
export class GwPopover extends GwElement {
  static override properties = {
    heading: {},
    confirm: { type: "boolean" },
    fit: { type: "boolean", reflect: true },
    live: { type: "boolean", reflect: true },
    sheetBelow: { type: "number", attribute: "sheet-below" },
    sheetBelowHeight: { type: "number", attribute: "sheet-below-height" },
    closeLabel: { attribute: "close-label" },
    back: { type: "boolean", reflect: true },
    backLabel: { attribute: "back-label" },
    discardQuestion: { attribute: "discard-question" },
    keepLabel: { attribute: "keep-label" },
    discardLabel: { attribute: "discard-label" },
    ...sheetProperties,
  } as const;

  static override styles = [
    base,
    flushOptionList("var(--gw-popover-padding, var(--gw-space-4))"),
    dismissalStyles,
    css`
      ${besidePositionTry}

      /* Shown even from inside a control folded out of sight */
      [part="surface"],
      .gw-scrim {
        visibility: visible;
      }

      [part="surface"] {
        position: fixed;
        inset: unset;
        box-sizing: border-box;
        flex-direction: column;
        width: min(var(--gw-popover-width, 20rem), calc(100vw - 2 * ${gap}px));
        /* Never past the window; placed popovers get the room on their side
           of the button. The content scrolls between the header and the
           actions, and the surface itself only when those two don't fit */
        max-height: calc(100dvh - 2 * ${gap}px);
        overflow: hidden auto;
        overscroll-behavior: contain;
        padding: 0;
        margin: 0;
        color: var(--gw-color-text-primary);
        background: var(
          --gw-popover-background,
          var(--gw-color-surface-overlay)
        );
        border: max(var(--gw-border-width), 1px) solid
          var(--gw-popover-border-color, var(--gw-color-border-normal));
        border-radius: var(--gw-popover-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-popover-shadow, var(--gw-shadow-l));
        opacity: 0;
        scale: 0.96;
        transition:
          opacity var(--gw-motion-fast) var(--gw-motion-easing),
          scale var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      /* As wide as its content needs, from its usual width up to the
         window's, so a wide control never scrolls sideways in it */
      :host([fit]) [part="surface"]:not([data-placement="sheet"]) {
        width: max-content;
        min-width: min(
          var(--gw-popover-width, 20rem),
          calc(100vw - 2 * ${gap}px)
        );
        max-width: calc(100vw - 2 * ${gap}px);
      }

      [part="surface"]:popover-open {
        display: flex;
        opacity: 1;
        scale: 1;
      }

      @starting-style {
        [part="surface"]:popover-open {
          opacity: 0;
          scale: 0.96;
        }
      }

      /* Beside the button, from whichever edge has more room, growing from
         its top edge */
      [data-placement="below"] {
        ${besideLayout("popover", gap)}
        position-try-order: most-inline-size;
        transform-origin: top;
      }

      [data-placement="center"] {
        inset: 0;
        margin: auto;
        height: fit-content;
      }

      [data-placement="center"]::backdrop {
        background: var(--gw-popover-backdrop, rgb(0 0 0 / 40%));
      }

      /* A bottom sheet on narrow or short screens, sliding up from the
         edge */
      [data-placement="sheet"] {
        ${sheetLayout}
        padding-block-end: env(safe-area-inset-bottom);
      }

      [data-placement="sheet"]:popover-open {
        translate: 0 0;
      }

      /* It sizes the sheet, so the content gives up all of its room */
      [data-sheet-drag] .body {
        min-height: 0;
      }

      @starting-style {
        [data-placement="sheet"]:popover-open {
          translate: 0 100%;
        }
      }

      [data-placement="sheet"]::backdrop {
        background: var(--gw-popover-backdrop, rgb(0 0 0 / 40%));
      }

      /* Over live content, the change being made shows through */
      :host([live]) [data-placement="center"]::backdrop,
      :host([live]) [data-placement="sheet"]::backdrop {
        background: var(--gw-popover-backdrop, rgb(0 0 0 / 15%));
      }

      header {
        display: flex;
        flex: none;
        gap: var(--gw-space-2);
        align-items: flex-start;
        padding: var(--gw-popover-padding, var(--gw-space-4));
        padding-block-end: 0;
      }

      h2 {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      /* Sit closer to the corners than the text does, and add no height to
         the heading's line */
      .close,
      .back {
        --gw-button-scale: var(--gw-popover-close-scale, 0.8);

        flex: none;
        /* Never past the padding, where the surface would clip them */
        --outset: calc(
          -1 *
            min(var(--gw-space-2), var(--gw-popover-padding, var(--gw-space-4)))
        );
        margin-block: var(--outset);
      }

      .close {
        margin-inline: auto var(--outset);
      }

      .back {
        margin-inline-start: var(--outset);
      }

      :host(:dir(rtl)) .back::part(icon) {
        scale: -1 1;
      }

      .body {
        flex: 1 1 auto;
        min-height: 0;
        /* Where there's barely room for the header and actions, such as
           under a button near the foot of the window, it keeps some of
           itself in view and the surface scrolls */
        min-height: calc-size(max-content, min(size, 8rem));
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: var(--gw-popover-padding, var(--gw-space-4));
        padding-block-start: var(--gw-space-2);
        font-size: var(--gw-font-size-s);
      }

      /* One step above the actions, not the body's padding and theirs, with
         room for the focus ring of a control at the end of the content */
      .body:has(+ footer:not([hidden])) {
        padding-block-end: min(
          var(--gw-space-1),
          var(--gw-popover-padding, var(--gw-space-4))
        );
      }

      /* Inside its edges, where the surface doesn't clip it */
      .body:focus-visible {
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      ::slotted(p) {
        margin: 0;
      }

      footer {
        display: flex;
        flex: none;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        justify-content: flex-end;
        padding: var(--gw-popover-padding, var(--gw-space-4));
        padding-block-start: var(--gw-space-1);
      }

      [part="surface"] > .discard {
        padding: var(--gw-popover-padding, var(--gw-space-4));
      }
    `,
  ];

  declare heading: string;
  declare confirm: boolean;
  /** Sizes it to its content, from `--gw-popover-width` up to the window's width. */
  declare fit: boolean;
  /** Its controls apply at once, so changing them isn't an edit, and the backdrop is lighter. */
  declare live: boolean;
  /** The viewport width in pixels below which it's a bottom sheet. */
  declare sheetBelow: number;
  /** The viewport height in pixels below which it's a bottom sheet. */
  declare sheetBelowHeight: number;
  /** The close button's name, for an app in another language. */
  declare closeLabel: string;
  /** Shows a Back button before the heading, for a step beyond the first. */
  declare back: boolean;
  /** The Back button's name, for an app in another language. */
  declare backLabel: string;
  declare discardQuestion: string;
  declare keepLabel: string;
  declare discardLabel: string;
  /** How a bottom sheet sizes. */
  declare resize: SheetResize;
  /** The size a bottom sheet opens at. */
  declare openAt: SheetOpenAt;
  /** A swipe springs back rather than closing it. */
  declare noSwipeClose: boolean;
  /** A press outside does nothing. */
  declare noOutsideClose: boolean;
  /** Escape and Back don't close it. */
  declare noBackClose: boolean;
  /** Hides the bottom sheet's bar. */
  declare noHandle: boolean;
  /** A press on the bar does nothing. */
  declare noHandleTap: boolean;
  /** Where a finger drags the bottom sheet from. */
  declare dragFrom: "anywhere" | "handle";
  /** The bar's name, for an app in another language. */
  declare handleLabel: string;
  /** How fast, in pixels a second, a release counts as a quick swipe. */
  declare swipeSpeed: number;
  /** How far below its smallest size a slow drag closes it, in pixels. */
  declare closeDistance: number;

  /** The value of the action that closed it, or "" for Esc or a click outside. */
  returnValue = "";

  readonly #heading = h("h2", { id: "heading", part: "heading" });

  readonly #closeButton = h(
    "gw-button",
    {
      class: "close",
      part: "close",
      variant: "neutral",
      appearance: "plain",
      labels: "hide",
      icon: closeIcon,
    },
    "Close",
  );

  readonly #backButton = h(
    "gw-button",
    {
      class: "back",
      part: "back",
      variant: "neutral",
      appearance: "plain",
      labels: "hide",
      icon: backIcon,
      hidden: true,
    },
    "Back",
  );

  readonly #body: HTMLDivElement = h(
    "div",
    { class: "body", id: "body", part: "body" },
    h("slot"),
  );

  readonly #actionsSlot = h("slot", { name: "actions" });

  readonly #footer: HTMLElement = h(
    "footer",
    { part: "footer", hidden: true },
    this.#actionsSlot,
  );

  readonly #header = h(
    "header",
    { part: "header" },
    this.#backButton,
    this.#heading,
  );

  readonly #popover = h(
    "div",
    {
      popover: "manual",
      "aria-modal": "true",
      tabindex: "-1",
      "data-placement": "center",
      part: "surface",
    },
    this.#header,
    this.#body,
    this.#footer,
  );

  readonly #sheet: SheetDrag = new SheetDrag(
    this,
    {
      surface: this.#popover,
      body: this.#body,
      header: this.#header,
      footer: this.#footer,
    },
    this,
    () => this.#request("swipe"),
  );

  readonly #dismissal = new Dismissal(
    this,
    this.#popover,
    () => this.close(),
    () => this.#position(),
  );

  // A click outside closes it at once, unless there are changes: then it
  // does nothing, as it may be a stray one. The back gesture is deliberate, so
  // it asks first, as Esc does, unless there's a step to go back
  readonly #scrim = new Scrim(
    () => {
      if (!this.noOutsideClose) this.#dismissOutside();
    },
    () => {
      if (this.#dismissal.asking) this.#dismissal.keep();
      else if (this.back) this.#goBack();
      else if (!this.noBackClose) this.#request("back");
    },
  );

  #anchor: Element | undefined;

  // A menu's button standing in for a folded control can go while this is
  // open, taking the place beside it along
  readonly #standInGone = new ResizeObserver(([entry]) => {
    if (
      entry !== undefined &&
      !entry.target.checkVisibility() &&
      this.#popover.dataset.placement === "below"
    ) {
      this.#popover.dataset.placement = "center";
    }
  });

  constructor() {
    super();
    Object.assign(this, sheetDefaults());
    this.heading = "";
    this.confirm = false;
    this.fit = false;
    this.live = false;
    this.sheetBelow = defaultSheetBelow;
    this.sheetBelowHeight = defaultSheetBelowHeight;
    this.closeLabel = "Close";
    this.back = false;
    this.backLabel = "Back";
    this.discardQuestion = "Discard your changes?";
    this.keepLabel = "Keep editing";
    this.discardLabel = "Discard";
  }

  /** Whether its content has changed since it opened, so closing it asks first. */
  get dirty() {
    return this.#dismissal.dirty;
  }

  set dirty(dirty: boolean) {
    this.#dismissal.mark(dirty);
  }

  /** Whether it's open. */
  get open() {
    return this.#popover.matches(":popover-open");
  }

  /** Opens next to `anchor`, or in the middle without one. */
  show(anchor?: Element) {
    this.#anchor = anchor;

    // A folded control can't be seen, so the menu's button stands in for it
    const at = anchor && standIn(anchor);

    this.returnValue = "";
    this.#dismissal.reset();
    this.#popover.dataset.placement = this.#placementFor(at);
    this.#scrim.show();
    this.#popover.showPopover(at instanceof HTMLElement ? { source: at } : {});

    // Sized before it's painted, so it slides up to the size it rests at
    if (this.#popover.dataset.placement === "sheet") this.#sheet.attach();
    else this.#sheet.detach();

    this.#standInGone.disconnect();

    if (at !== undefined && at !== anchor) this.#standInGone.observe(at);
  }

  close(value = "") {
    this.returnValue = value;

    if (!this.#popover.matches(":popover-open")) return;

    this.#sheet.stop();
    this.#popover.hidePopover();
  }

  /**
   * Opens it next to `anchor`, or closes it if it's open, asking first when
   * there are changes, as a key such as `?` for a help popover would. A
   * press on its button while it's open lands on the scrim, which closes it,
   * so the button needs no toggle of its own.
   */
  toggle(anchor?: Element) {
    if (this.open) this.#request("button");
    else this.show(anchor);
  }

  /**
   * Runs `change`, which swaps the popover to another step, such as its
   * content, `heading` and `back`, then slides the new step in from the way
   * `direction` goes and moves focus into it: to its `autofocus` element,
   * else Back, else the close button. Resolves once it's in place.
   */
  async step(
    change: () => void | Promise<void>,
    direction: StepDirection = "forward",
  ) {
    await change();
    await this.updateComplete;

    if (!this.open || this.#dismissal.asking) return;

    this.#popover.scrollTop = 0;
    this.#body.scrollTop = 0;
    this.#reachBody();

    for (const element of [this.#heading, this.#body]) {
      slideStep(element, direction);
    }

    (
      this.#autofocus() ?? (this.back ? this.#backButton : this.#closeButton)
    ).focus();
  }

  // The content's element marked `autofocus`, in the step that's showing
  #autofocus() {
    return [...this.querySelectorAll("[autofocus]")].find(
      (element): element is HTMLElement =>
        element instanceof HTMLElement && element.checkVisibility(),
    );
  }

  // A person closing it, or an Esc while it asks, which goes back to editing.
  // False when `before-close` refused
  #request(reason: CloseWay) {
    if (!this.#dismissal.asking) {
      if (!sendBeforeClose(this, { reason, returnValue: "" })) return false;

      // The listener may have closed it itself
      if (!this.open) return true;
    }

    this.#dismissal.request();

    return true;
  }

  // A press outside: with changes, nothing happens
  #dismissOutside() {
    if (this.#dismissal.asking) return;

    if (!sendBeforeClose(this, { reason: "outside", returnValue: "" })) return;

    if (this.open && !this.#dismissal.dirty) this.close();
  }

  #goBack() {
    this.dispatchEvent(new Event("back", { bubbles: true, composed: true }));
  }

  // Esc closes it at once, unless there are changes: then it asks first, and
  // one for something inside it is left alone. Tab stays inside, as the scrim
  // keeps the pointer in
  readonly #onKeydown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") {
      trapTab(event, this.#popover);

      return;
    }

    if (escapeTaken(event, this.#popover)) return;

    event.preventDefault();
    event.stopPropagation();

    // While it asks, Esc still goes back to editing
    if (this.#dismissal.asking || !this.noBackClose) this.#request("back");
  };

  #placementFor(anchor: Element | undefined) {
    if (
      opensAsSheet({
        below: this.sheetBelow,
        belowHeight: this.sheetBelowHeight,
      })
    ) {
      return "sheet";
    }

    return anchor instanceof HTMLElement ? "below" : "center";
  }

  /**
   * Switches between a sheet and a popover beside the button or in the
   * middle as the window resizes. CSS anchor positioning keeps it beside
   * the button, under it or above it when there's more room there.
   */
  readonly #position = () => {
    const at = this.#anchor && standIn(this.#anchor);

    this.#popover.dataset.placement = this.#placementFor(
      at !== this.#anchor && at?.checkVisibility() === false ? undefined : at,
    );

    // A sheet swipes and sizes, and neither of the others has a bar
    if (this.#popover.dataset.placement !== "sheet") this.#sheet.detach();
    else if (this.open) this.#sheet.attach();

    this.#reachBody();
  };

  // The content scrolls on its own, so when it's long and has nothing in it
  // to focus, it takes focus itself for the keys to scroll it
  #reachBody() {
    const body = this.#body;

    if (this.shadowRoot?.activeElement === body) return;

    body.removeAttribute("tabindex");

    if (body.scrollHeight > body.clientHeight && tabbables(body).length === 0) {
      body.tabIndex = 0;
    }
  }

  readonly #onToggle = (event: ToggleEvent) => {
    // A `toggle` from content inside, such as a gw-expansion, isn't its own
    if (event.target !== this.#popover) return;

    // Removed before this came, it has already hidden and would listen for good
    if (event.newState === "open" && !this.open) return;

    if (event.newState === "open") {
      this.#position();
      window.addEventListener("resize", this.#position);

      // An element marked `autofocus` in the content takes focus, such as
      // the field it's open to fill in; otherwise the close button does, so
      // Enter never confirms by accident
      (this.#autofocus() ?? this.#closeButton).focus();

      return;
    }

    window.removeEventListener("resize", this.#position);
    this.#standInGone.disconnect();
    this.#scrim.hide();
    this.#sheet.stop();

    const back = this.#anchor && standIn(this.#anchor);

    if (back instanceof HTMLElement) back.focus();

    this.dispatchEvent(new Event("close", { bubbles: true, composed: true }));
  };

  readonly #onAction = (event: Event) => {
    const target = event.target;

    if (!(target instanceof HTMLElement) || !target.hasAttribute("value")) {
      return;
    }

    const returnValue = target.getAttribute("value") ?? "";

    // Not if the listener closed it itself, with a value of its own
    if (sendBeforeClose(this, { reason: "action", returnValue }) && this.open) {
      this.close(returnValue);
    }
  };

  override disconnectedCallback() {
    window.removeEventListener("resize", this.#position);
    // Removed while open, it closes with no `toggle`
    this.#scrim.hide();
    this.#sheet.stop();
    super.disconnectedCallback();
  }

  protected override create(root: ShadowRoot) {
    this.#popover.addEventListener("toggle", this.#onToggle);
    this.#popover.addEventListener("keydown", this.#onKeydown);
    this.#closeButton.addEventListener("click", () => {
      this.#request("button");
    });
    this.#header.append(this.#closeButton);
    this.#backButton.addEventListener("click", () => this.#goBack());
    this.#footer.addEventListener("click", this.#onAction);
    hideEmptyFooter(this, this.#footer, this.#actionsSlot);
    root.append(this.#scrim.element, this.#popover);
  }

  protected override update() {
    const popover = this.#popover;

    setAttribute(popover, "role", this.confirm ? "alertdialog" : "dialog");
    setAttribute(popover, "aria-labelledby", this.heading ? "heading" : "body");
    setAttribute(popover, "aria-describedby", this.heading ? "body" : null);
    this.#heading.textContent = this.heading;
    this.#heading.hidden = !this.heading;
    this.#dismissal.live = this.live;
    this.#closeButton.textContent = this.closeLabel;
    this.#backButton.textContent = this.backLabel;

    // Hiding it would drop the focus it holds to the page
    if (!this.back && this.shadowRoot?.activeElement === this.#backButton) {
      this.#closeButton.focus();
    }

    this.#backButton.hidden = !this.back;
    this.#dismissal.text(
      this.discardQuestion,
      this.keepLabel,
      this.discardLabel,
    );

    // Also fits a sheet to options changed while it's open
    if (this.open) this.#position();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-popover": GwPopover;
  }
}
