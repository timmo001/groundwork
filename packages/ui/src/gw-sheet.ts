/**
 * `gw-sheet`: a panel that slides in from an edge of the screen.
 * Docs: https://groundwork.timmo.dev/components/sheet
 *
 * @module
 */
import {
  defaultSheetBelow,
  defaultSheetBelowHeight,
  opensAsSheet,
  sheetQuery,
} from "./adaptive.js";
import { Dismissal, dismissalStyles, sendBeforeClose } from "./dismiss.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import { escapeTaken } from "./escape.js";
import { deepActive, trapTab } from "./focus-trap.js";
import { hideEmptyFooter } from "./footer-slot.js";
import type {} from "./gw-button.js";
import { type StepDirection, slideStep } from "./motion.js";
import { returnTo } from "./overflow.js";
import { type CloseWay, Scrim } from "./scrim.js";
import {
  closeHeld,
  SheetDrag,
  type SheetOpenAt,
  type SheetResize,
  sheetDefaults,
  sheetProperties,
} from "./sheet-drag.js";
import { base, flushOptionList } from "./styles.js";

// MDI's chevrons, pointing the way the sheet leaves when it closes
const chevrons = {
  start: "M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z",
  end: "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",
  bottom: "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",
} as const;

type Side = keyof typeof chevrons;

// MDI's arrow-left
const backIcon =
  "M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z";

/**
 * A panel of filters, settings or details that slides in from an edge of the
 * screen over the page, rather than taking a place in its layout. With
 * `side="auto"` it comes up from the bottom where popups open as bottom
 * sheets, under 600px wide or 500px tall (`opensAsSheet`), so a phone on its
 * side gets one too, and from the start edge, full height, everywhere else.
 * `wide-side="end"` brings it from the end edge there instead.
 *
 * It's on the Popover API, in the top layer, and closes on Esc, a click
 * outside or its close button, whose chevron points the way it leaves. A
 * clear scrim covers the page while it's open, so a click outside only
 * closes it, and nothing beneath reacts; Tab and Shift+Tab stay inside it,
 * wrapping at the ends. Open it with `show()`, or
 * `toggle()` from the button that opens it. Its content scrolls under a
 * header with the heading and an `actions` slot, such as a Clear button, and
 * over an optional `footer` slot that stays at the bottom, such as a message
 * field or a Save button.
 *
 * As a bottom sheet it opens at its content's height, or half the screen when
 * that's longer, or its largest with `open-at="largest"`, and a finger drags it
 * from anywhere between its smallest, half and largest sizes, or swipes it
 * closed. A bar at its top drags it
 * with a mouse too, and steps through the sizes on a press or the arrow keys.
 * A drag leaves alone sideways moves, sliders, selected text, anything whose
 * `touch-action` takes vertical drags, and anything inside `data-swipe-lock`.
 *
 * For a second step in the same sheet, change its content inside `step()` and
 * set `back`, which shows a Back button that fires `back`, at the start, with
 * the close button moved to the end. Escape and a click outside still close
 * it all, while Android's back gesture steps back.
 *
 * @element gw-sheet
 * @summary A panel that slides in from an edge of the screen.
 *
 * @attr {string} heading - The heading beside the close button.
 * @attr {"auto"|"start"|"end"|"bottom"} side - The edge it slides in from. `auto` is the bottom where popups open as bottom sheets, and `wide-side` elsewhere. Defaults to `auto`.
 * @attr {"start"|"end"} wide-side - The edge `side="auto"` slides in from where it isn't a bottom sheet. Defaults to `start`.
 * @attr {number} sheet-below - Overrides the viewport width in pixels below which `side="auto"` slides up from the bottom; `0` turns the width rule off. Defaults to `600`.
 * @attr {number} sheet-below-height - Overrides the viewport height in pixels below which `side="auto"` slides up from the bottom, such as a phone on its side; `0` turns the height rule off. Defaults to `500`.
 * @attr {string} close-label - The close button's name, for an app in another language. Defaults to `Close`.
 * @attr {boolean} back - Shows a Back button at the start of the header, for a step beyond the first, and moves the close button to the end.
 * @attr {string} back-label - The Back button's name, for an app in another language. Defaults to `Back`.
 * @attr {boolean} live - For controls that apply at once over something being watched, such as a camera's picture settings: the backdrop dims the page by 15% rather than 40%, so the change shows through, and `ask-before-close` never asks about their edits.
 * @attr {"half"|"largest"} open-at - The size a bottom sheet opens at: `half` the screen, or its `largest`, with the smaller ones still a drag away. Short content has one size, its own, either way. Defaults to `half`.
 * @attr {"snap"|"free"|"none"} resize - How a bottom sheet sizes: `snap` to its smallest, opening and largest sizes, `free` wherever it's let go, or `none` at its content's height, up to the largest. Defaults to `snap`.
 * @attr {boolean} no-swipe-close - A swipe resists and springs back rather than closing the bottom sheet.
 * @attr {boolean} no-outside-close - A press outside does nothing, at any size.
 * @attr {boolean} no-back-close - Escape and Back don't close it, at any size. Back still steps back where there's `back`.
 * @attr {boolean} no-handle - Hides the bottom sheet's bar; the heading still drags.
 * @attr {boolean} no-handle-tap - A press on the bar does nothing.
 * @attr {"anywhere"|"handle"} drag-from - Where a finger drags the bottom sheet from: `anywhere`, or the bar and heading only. Defaults to `anywhere`.
 * @attr {string} handle-label - The bar's name, for an app in another language. Defaults to `Size`.
 * @attr {number} swipe-speed - How fast, in pixels a second, a release counts as a quick swipe. Defaults to `500`.
 * @attr {number} close-distance - How far, in pixels, below its smallest size a slow drag closes it, never more than half that size. Defaults to `56`.
 * @attr {boolean} ask-before-close - After an `input` or `change` in its content, a person closing it, or `toggle()`, asks whether to discard. `close()` still closes at once.
 * @attr {string} discard-question - The question, for an app in another language. Defaults to `Discard your changes?`.
 * @attr {string} keep-label - The button that goes back to editing. Defaults to `Keep editing`.
 * @attr {string} discard-label - The button that closes without saving. Defaults to `Discard`.
 *
 * @slot - The content, which scrolls.
 * @slot actions - Buttons in the header, after the heading.
 * @slot footer - Kept below the content, which scrolls above it.
 *
 * @csspart surface - The sheet's surface.
 * @csspart scrim - The clear layer over the page that takes a click outside.
 * @csspart header - The row with the close button, heading and actions.
 * @csspart back - The Back button, a `gw-button`.
 * @csspart close - The close button, a `gw-button`.
 * @csspart heading - The heading.
 * @csspart body - The content.
 * @csspart footer - The row below the content, left out while nothing in the `footer` slot shows.
 * @csspart handle - A bottom sheet's bar.
 * @csspart discard - The view that asks before discarding.
 * @csspart discard-question - Its question.
 * @csspart discard-actions - Its buttons' row.
 * @csspart discard-keep - The button that goes back to editing.
 * @csspart discard-confirm - The button that discards.
 *
 * @cssprop --gw-sheet-width - Its width from the start or end edge. Defaults to `20rem`.
 * @cssprop --gw-sheet-height - Its greatest height from the bottom. Defaults to `--gw-adaptive-sheet-height`.
 * @cssprop --gw-adaptive-sheet-width - The widest it grows as a bottom sheet, centered. Defaults to `40rem`.
 * @cssprop --gw-adaptive-sheet-height - Its largest height as a bottom sheet. Defaults to `90dvh`.
 * @cssprop --gw-adaptive-sheet-open-height - The height of its half size, which longer content opens at unless `open-at` is `largest`. Defaults to `50dvh`.
 * @cssprop --gw-adaptive-sheet-min-height - Its smallest size, never cutting the header, footer and a row; `0` for none. Defaults to `25dvh`.
 * @cssprop --gw-adaptive-sheet-top-gap - The page always left showing above it, below the status bar. Defaults to `48px`.
 * @cssprop --gw-adaptive-sheet-handle-width - The bar's width. Defaults to `40px`.
 * @cssprop --gw-adaptive-sheet-handle-height - The bar's height. Defaults to `4px`.
 * @cssprop --gw-adaptive-sheet-handle-color - The bar's color. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-sheet-body-height - Set by an open bottom sheet on itself: the height its content has to fill, for content sized to the sheet. Read it, don't set it.
 * @cssprop --gw-discard-scale - Scales the discard view's buttons. Defaults to `0.8`, small.
 * @cssprop --gw-sheet-close-scale - Scales the close and Back buttons, around 1 for medium. Defaults to `0.8`, small.
 * @cssprop --gw-sheet-background - The surface. Defaults to `--gw-color-surface-overlay`.
 * @cssprop --gw-sheet-border-color - The border on its open edge. Defaults to `--gw-color-border-normal`.
 * @cssprop --gw-sheet-radius - The corners of a bottom sheet. Defaults to `--gw-radius-panel`.
 * @cssprop --gw-sheet-shadow - The shadow. Defaults to `--gw-shadow-l`.
 * @cssprop --gw-sheet-backdrop - The backdrop over the page. Defaults to `rgb(0 0 0 / 40%)`, or `15%` with `live`.
 *
 * @fires {CustomEvent<{ reason: CloseWay }>} before-close - Before a person closes it, with `reason`: `button` (the close button or `toggle()`), `outside`, `back` (Esc or Back) or `swipe`. Cancel it with `preventDefault()` to keep it open, or set `dirty` to have `ask-before-close` ask or not. Not sent by `close()` or Discard, and doesn't bubble.
 * @fires {Event} close - When it closes.
 * @fires {Event} back - When Back is pressed, to show the step before.
 */
export class GwSheet extends GwElement {
  static override properties = {
    heading: {},
    side: { reflect: true },
    wideSide: { attribute: "wide-side" },
    sheetBelow: { type: "number", attribute: "sheet-below" },
    sheetBelowHeight: { type: "number", attribute: "sheet-below-height" },
    closeLabel: { attribute: "close-label" },
    back: { type: "boolean", reflect: true },
    backLabel: { attribute: "back-label" },
    live: { type: "boolean", reflect: true },
    ...sheetProperties,
    askBeforeClose: { type: "boolean", attribute: "ask-before-close" },
    discardQuestion: { attribute: "discard-question" },
    keepLabel: { attribute: "keep-label" },
    discardLabel: { attribute: "discard-label" },
  } as const;

  static override styles = [
    base,
    flushOptionList("var(--gw-space-4)"),
    dismissalStyles,
    css`
      [part="surface"] {
        position: fixed;
        box-sizing: border-box;
        flex-direction: column;
        padding: 0;
        margin: 0;
        overflow: hidden;
        color: var(--gw-color-text-primary);
        background: var(--gw-sheet-background, var(--gw-color-surface-overlay));
        border: 0 solid
          var(--gw-sheet-border-color, var(--gw-color-border-normal));
        box-shadow: var(--gw-sheet-shadow, var(--gw-shadow-l));
        transition:
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      [part="surface"]:popover-open {
        display: flex;
        translate: 0 0;
      }

      /* The page dims as the sheet slides in, and back as it leaves */
      [part="surface"]::backdrop {
        background: rgb(0 0 0 / 0%);
        transition:
          background-color var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      [part="surface"]:popover-open::backdrop {
        background: var(--gw-sheet-backdrop, rgb(0 0 0 / 40%));
      }

      /* Over live content, the change being made shows through */
      :host([live]) [part="surface"]:popover-open::backdrop {
        background: var(--gw-sheet-backdrop, rgb(0 0 0 / 15%));
      }

      @starting-style {
        [part="surface"]:popover-open::backdrop {
          background: rgb(0 0 0 / 0%);
        }
      }

      /* Full height from the start or end edge */
      [data-side="start"],
      [data-side="end"] {
        inset: 0 auto;
        width: min(var(--gw-sheet-width, 20rem), 100vw);
        height: 100%;
        max-height: none;
        box-sizing: border-box;
        padding-block: env(safe-area-inset-top, 0px)
          env(safe-area-inset-bottom, 0px);
      }

      [data-side="start"] {
        inset-inline-start: 0;
        padding-inline-start: env(safe-area-inset-left, 0px);
        border-inline-end-width: max(var(--gw-border-width), 1px);
        translate: -100% 0;
      }

      [data-side="end"] {
        inset-inline-end: 0;
        padding-inline-end: env(safe-area-inset-right, 0px);
        border-inline-start-width: max(var(--gw-border-width), 1px);
        translate: 100% 0;
      }

      :host(:dir(rtl)) [data-side="start"] {
        translate: 100% 0;
      }

      :host(:dir(rtl)) [data-side="end"] {
        translate: -100% 0;
      }

      /* Up from the bottom, with room for the phone's home bar, and never
         under the status bar however tall it's set */
      [data-side="bottom"] {
        --_gw-sheet-largest: var(
          --gw-sheet-height,
          var(--gw-adaptive-sheet-height, 90dvh)
        );
        /* Keeps to the screen's width on a page wider than it */
        inset: auto max(0px, 100% - 100vw) 0 0;
        width: min(100%, var(--gw-adaptive-sheet-width, 40rem));
        max-width: none;
        max-height: min(
          var(--_gw-sheet-largest),
          100dvh - env(safe-area-inset-top, 0px) - var(
              --gw-adaptive-sheet-top-gap,
              48px
            )
        );
        margin-inline: auto;
        box-sizing: border-box;
        padding-block-end: env(safe-area-inset-bottom, 0px);
        padding-inline: env(safe-area-inset-left, 0px)
          env(safe-area-inset-right, 0px);
        border-block-start-width: max(var(--gw-border-width), 1px);
        border-start-start-radius: var(
          --gw-sheet-radius,
          var(--gw-radius-panel)
        );
        border-start-end-radius: var(--gw-sheet-radius, var(--gw-radius-panel));
        translate: 0 100%;
      }

      @starting-style {
        [data-side="start"]:popover-open {
          translate: -100% 0;
        }

        [data-side="end"]:popover-open {
          translate: 100% 0;
        }

        [data-side="bottom"]:popover-open {
          translate: 0 100%;
        }
      }

      header {
        display: flex;
        flex: none;
        gap: var(--gw-space-2);
        align-items: center;
        padding: var(--gw-space-2) var(--gw-space-3);
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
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

      .close,
      .back {
        --gw-button-scale: var(--gw-sheet-close-scale, 0.8);
      }

      :host(:dir(rtl)) .back::part(icon) {
        scale: -1 1;
      }

      .body {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: var(--gw-space-3);
        min-height: 0;
        padding: var(--gw-space-4);
        /* It scrolls down only, so content reaching into its padding never
           makes it scroll sideways */
        overflow: hidden auto;
        overscroll-behavior: contain;
      }

      footer {
        flex: none;
        padding: var(--gw-space-3) var(--gw-space-4);
        border-block-start: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      .discard {
        padding: var(--gw-space-4);
      }

      .discard footer {
        border: 0;
      }
    `,
  ];

  declare heading: string;
  declare side: "auto" | Side;
  /** The edge `side="auto"` slides in from where it isn't a bottom sheet. */
  declare wideSide: "start" | "end";
  /** Overrides the viewport width in pixels below which `side="auto"` slides up from the bottom. */
  declare sheetBelow: number;
  /** Overrides the viewport height in pixels below which `side="auto"` slides up from the bottom. */
  declare sheetBelowHeight: number;
  /** The close button's name, for an app in another language. */
  declare closeLabel: string;
  /** Shows a Back button at the start of the header, for a step beyond the first. */
  declare back: boolean;
  /** The Back button's name, for an app in another language. */
  declare backLabel: string;
  /** Its controls apply at once over something being watched, so the backdrop is lighter. */
  declare live: boolean;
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
  /** A person closing it after edits is asked whether to discard them. */
  declare askBeforeClose: boolean;
  /** The question, for an app in another language. */
  declare discardQuestion: string;
  /** The button that goes back to editing. */
  declare keepLabel: string;
  /** The button that closes without saving. */
  declare discardLabel: string;

  readonly #header = h("header", { part: "header" });

  readonly #heading = h("h2", { id: "heading", part: "heading" });

  readonly #closeButton = h(
    "gw-button",
    {
      class: "close",
      part: "close",
      variant: "neutral",
      appearance: "plain",
      labels: "hide",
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

  readonly #actionsSlot = h("slot", { name: "actions" });

  readonly #body: HTMLDivElement = h(
    "div",
    { class: "body", part: "body" },
    h("slot"),
  );

  readonly #footerSlot = h("slot", { name: "footer" });

  readonly #footer: HTMLElement = h(
    "footer",
    { part: "footer", hidden: true },
    this.#footerSlot,
  );

  readonly #surface: HTMLDivElement = h(
    "div",
    {
      popover: "manual",
      role: "dialog",
      "aria-modal": "true",
      tabindex: "-1",
      part: "surface",
    },
    this.#header,
    this.#body,
    this.#footer,
  );

  readonly #sheet: SheetDrag = new SheetDrag(
    this,
    {
      surface: this.#surface,
      body: this.#body,
      header: this.#header,
      footer: this.#footer,
      largest: "var(--_gw-sheet-largest)",
    },
    this,
    (way) => this.#dismiss(way),
  );

  readonly #dismissal = new Dismissal(
    this,
    this.#surface,
    () => this.close(),
    () => this.#sheet.layout(),
  );

  readonly #scrim = new Scrim(
    (way) => this.#dismiss(way),
    (way) => {
      if (this.back && !this.#dismissal.asking) this.#goBack();
      else this.#dismiss(way);
    },
  );

  // Follows the rule while it's open, so turning a phone moves it
  #narrow = window.matchMedia(sheetQuery());

  // Where focus was before it opened, to go back to when it closes
  #returnFocus: HTMLElement | undefined;

  constructor() {
    super();
    this.heading = "";
    this.side = "auto";
    this.wideSide = "start";
    this.sheetBelow = defaultSheetBelow;
    this.sheetBelowHeight = defaultSheetBelowHeight;
    this.closeLabel = "Close";
    this.back = false;
    this.backLabel = "Back";
    this.live = false;
    Object.assign(this, sheetDefaults());
    this.askBeforeClose = false;
    this.discardQuestion = "Discard your changes?";
    this.keepLabel = "Keep editing";
    this.discardLabel = "Discard";
  }

  /** Whether it has edits that `ask-before-close` would ask about. */
  get dirty() {
    return this.#dismissal.dirty;
  }

  set dirty(dirty: boolean) {
    this.#dismissal.mark(dirty);
  }

  /** Whether it's open. */
  get open() {
    return this.#surface.matches(":popover-open");
  }

  show() {
    if (this.open) return;

    // Shown again before a close's `toggle` came, the focus is still in here,
    // and where it goes back to stands
    if (!this.#surface.matches(":focus-within")) {
      const active = deepActive();

      this.#returnFocus = active instanceof HTMLElement ? active : undefined;
    }

    // Without `ask-before-close` it's never dirty, so actions stay as they were
    if (this.askBeforeClose) this.#dismissal.reset();
    else delete this.#surface.dataset.view;

    this.#setDismissal();
    this.#place();
    this.#scrim.show();
    this.#surface.showPopover();
    // Here, not on the `toggle` that comes a task later, so Esc straight after
    // is the sheet's
    this.#closeButton.focus();

    if (this.#surface.dataset.side === "bottom") this.#sheet.attach();
  }

  /** Closes it at once, without asking. */
  close() {
    if (!this.open) return;

    this.#sheet.stop();
    this.#surface.hidePopover();
  }

  // A person closing it, which the options and `before-close` can hold back.
  // False when the page refused
  #dismiss(way: CloseWay) {
    const { asking } = this.#dismissal;

    // While it asks, Back still goes back to editing
    if (closeHeld(this, way) && !(way === "back" && asking)) return true;

    if (!asking) {
      if (!sendBeforeClose(this, { reason: way })) return false;

      // The listener may have closed it itself
      if (!this.open) return true;
    }

    if (this.askBeforeClose || asking) this.#dismissal.request();
    else this.close();

    return true;
  }

  #setDismissal() {
    this.#dismissal.live = this.live || !this.askBeforeClose;
    this.#dismissal.text(
      this.discardQuestion,
      this.keepLabel,
      this.discardLabel,
    );
  }

  /**
   * Opens it, or closes it if it's open, as the button that opens it would,
   * sending `before-close` and, with `ask-before-close`, asking first when
   * there are changes.
   */
  toggle() {
    if (this.open) this.#dismiss("button");
    else this.show();
  }

  /**
   * Runs `change`, which swaps the sheet to another step, such as its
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

    if (!this.open) return;

    this.#body.scrollTop = 0;

    for (const element of [this.#heading, this.#body]) {
      slideStep(element, direction);
    }

    const autofocus = [...this.querySelectorAll("[autofocus]")].find(
      (element): element is HTMLElement =>
        element instanceof HTMLElement && element.checkVisibility(),
    );

    (autofocus ?? (this.back ? this.#backButton : this.#closeButton)).focus();
  }

  #goBack() {
    this.dispatchEvent(new Event("back", { bubbles: true, composed: true }));
  }

  /** The edge it comes from now, with `auto` settled by the screen's size. */
  #edge(): Side {
    if (this.side !== "auto") return this.side;

    const sheet = opensAsSheet({
      below: this.sheetBelow,
      belowHeight: this.sheetBelowHeight,
    });

    if (sheet) return "bottom";

    return this.wideSide === "end" ? "end" : "start";
  }

  readonly #place = () => {
    const edge = this.#edge();

    this.#surface.dataset.side = edge;
    this.#closeButton.icon = chevrons[edge];

    if (edge !== "bottom") this.#sheet.detach();
    else if (this.open) this.#sheet.attach();
  };

  readonly #onToggle = (event: ToggleEvent) => {
    // A `toggle` from content inside, such as a gw-expansion, isn't its own
    if (event.target !== this.#surface) return;

    // Removed before this came, it has already hidden and would listen for good
    if (event.newState === "open" && !this.open) return;

    if (event.newState === "open") {
      this.#narrow.addEventListener("change", this.#place);

      return;
    }

    this.#narrow.removeEventListener("change", this.#place);
    this.#scrim.hide();
    const back = this.#returnFocus && returnTo(this.#returnFocus);

    if (back instanceof HTMLElement) back.focus();

    this.#returnFocus = undefined;
    this.dispatchEvent(new Event("close", { bubbles: true, composed: true }));
  };

  override disconnectedCallback() {
    this.#narrow.removeEventListener("change", this.#place);
    // Removed while open, it closes with no `toggle`
    this.#scrim.hide();
    this.#sheet.stop();
    super.disconnectedCallback();
  }

  protected override create(root: ShadowRoot) {
    this.#surface.addEventListener("toggle", this.#onToggle);
    this.#surface.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") {
        trapTab(event, this.#surface);

        return;
      }

      // Something inside has it, such as a dialog, which the browser closes
      if (escapeTaken(event, this.#surface)) return;

      event.preventDefault();
      event.stopPropagation();
      this.#dismiss("back");
    });
    this.#closeButton.addEventListener("click", () => this.#dismiss("button"));
    this.#backButton.addEventListener("click", () => this.#goBack());
    this.#header.append(
      this.#backButton,
      this.#closeButton,
      this.#heading,
      this.#actionsSlot,
    );
    hideEmptyFooter(this, this.#footer, this.#footerSlot);
    root.append(this.#scrim.element, this.#surface);
  }

  protected override update(changed: ReadonlySet<string>) {
    if (changed.has("sheetBelow") || changed.has("sheetBelowHeight")) {
      const { open } = this;

      if (open) this.#narrow.removeEventListener("change", this.#place);

      this.#narrow = window.matchMedia(
        sheetQuery({
          below: this.sheetBelow,
          belowHeight: this.sheetBelowHeight,
        }),
      );

      if (open) this.#narrow.addEventListener("change", this.#place);
    }

    this.#heading.textContent = this.heading;
    setAttribute(
      this.#surface,
      "aria-labelledby",
      this.heading ? "heading" : null,
    );
    this.#heading.hidden = !this.heading;
    this.#closeButton.textContent = this.closeLabel;
    this.#backButton.textContent = this.backLabel;

    // Hiding it would drop the focus it holds to the page
    if (!this.back && this.shadowRoot?.activeElement === this.#backButton) {
      this.#closeButton.focus();
    }

    this.#backButton.hidden = !this.back;
    this.#setDismissal();

    // Back takes the start, so the close button's place is the end. The others
    // move around it, so it never loses focus
    if (changed.has("back")) {
      if (this.back) {
        this.#closeButton.before(this.#heading, this.#actionsSlot);
      } else {
        this.#closeButton.after(this.#heading, this.#actionsSlot);
      }
    }

    this.#place();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-sheet": GwSheet;
  }
}
