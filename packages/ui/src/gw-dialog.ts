/**
 * `gw-dialog`: a modal on the native `<dialog>`, for what blocks the whole app.
 * Docs: https://groundwork.timmo.dev/components/dialog
 *
 * @module
 */
import {
  defaultSheetBelow,
  defaultSheetBelowHeight,
  opensAsSheet,
  sheetLayout,
  watchSheetRule,
} from "./adaptive.js";
import { Dismissal, dismissalStyles, sendBeforeClose } from "./dismiss.js";
import { GwElement, css, h } from "./element.js";
import { escapeTaken } from "./escape.js";
import type {} from "./gw-button.js";
import { type CloseWay, dismissOnPress, watchCloseRequests } from "./scrim.js";
import { deepActive } from "./focus-trap.js";
import { returnTo } from "./overflow.js";
import {
  SheetDrag,
  type SheetOpenAt,
  type SheetResize,
  sheetDefaults,
  sheetProperties,
} from "./sheet-drag.js";
import { base, flushOptionList } from "./styles.js";

// MDI's close
const closeIcon =
  "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";

/**
 * A modal on the native `<dialog>`, so focus is trapped and returned, Esc
 * closes it and the page behind is inert. Open it with `show()`. Put buttons
 * in the `actions` slot; a click on one with a `value` closes the dialog with
 * that value, and fires `close`. On a narrow or short screen, under 600px
 * wide or 500px tall, it's a bottom sheet. A press on the backdrop closes
 * it while nothing has changed, even a tap that drifts on a touch screen.
 * With changes, Esc asks before discarding them, however often it's pressed.
 *
 * As a bottom sheet it opens at its content's height, or half the screen when
 * that's longer, and a finger drags it from anywhere between its smallest,
 * opening and largest sizes, or swipes it closed, asking first as the close
 * button does once there are changes. A bar at its top drags it with a mouse
 * too, and steps through the sizes on a press or the arrow keys.
 *
 * @element gw-dialog
 * @summary A modal for what blocks the whole app.
 *
 * @attr {string} heading - The heading beside the close button.
 * @attr {boolean} open - Whether it shows.
 * @attr {boolean} live - For settings that apply as they change, such as switches saved at once: changing them isn't an edit, so the backdrop, Esc and the close button always close it without asking to discard.
 * @attr {number} sheet-below - Overrides the viewport width in pixels below which it's a bottom sheet; `0` turns the width rule off. Defaults to `600`.
 * @attr {number} sheet-below-height - Overrides the viewport height in pixels below which it's a bottom sheet, such as a phone on its side; `0` turns the height rule off. Defaults to `500`.
 * @attr {string} close-label - The close button's name, for an app in another language. Defaults to `Close`.
 * @attr {string} discard-question - The question asked before closing with edits, for an app in another language. Defaults to `Discard your changes?`.
 * @attr {string} keep-label - The button that goes back to editing. Defaults to `Keep editing`.
 * @attr {string} discard-label - The button that throws the edits away. Defaults to `Discard`.
 * @attr {"half"|"largest"} open-at - The size a bottom sheet opens at: `half` the screen, or its `largest`, with the smaller ones still a drag away. Short content has one size, its own, either way. Defaults to `half`.
 * @attr {"snap"|"free"|"none"} resize - How a bottom sheet sizes: `snap` to its smallest, opening and largest sizes, `free` wherever it's let go, or `none` at its content's height, up to the largest. Defaults to `snap`.
 * @attr {boolean} no-swipe-close - A swipe resists and springs back rather than closing the bottom sheet.
 * @attr {boolean} no-outside-close - A press outside does nothing, at any size.
 * @attr {boolean} no-back-close - Escape and Back don't close it, at any size.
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
 * @csspart dialog - The dialog's surface.
 * @csspart header - The row with the heading and close button.
 * @csspart heading - The heading.
 * @csspart close - The close button, a `gw-button`.
 * @csspart body - The content.
 * @csspart footer - The actions row.
 * @csspart handle - A bottom sheet's bar.
 * @csspart discard - The view asking whether to discard edits, in place of the content.
 * @csspart discard-question - Its question.
 * @csspart discard-actions - The row with Keep editing and Discard.
 * @csspart discard-keep - The Keep editing button, a `gw-button`.
 * @csspart discard-confirm - The Discard button, a `gw-button`.
 *
 * @cssprop --gw-dialog-close-scale - Scales the close button, around 1 for medium. Defaults to `0.8`, small.
 * @cssprop --gw-discard-scale - Scales the Keep editing and Discard buttons, around 1 for medium. Defaults to `0.8`, small.
 * @cssprop --gw-dialog-width - The widest it grows. Defaults to `32rem`.
 * @cssprop --gw-dialog-background - The surface. Defaults to `--gw-color-surface-overlay`.
 * @cssprop --gw-dialog-border-color - The border. Defaults to `--gw-color-border-normal`.
 * @cssprop --gw-dialog-radius - The corners. Defaults to `--gw-radius-panel`.
 * @cssprop --gw-dialog-shadow - The shadow. Defaults to `--gw-shadow-l`.
 * @cssprop --gw-dialog-backdrop - The backdrop over the page. Defaults to `rgb(0 0 0 / 50%)`.
 * @cssprop --gw-adaptive-sheet-width - The widest it grows as a bottom sheet, centered. Defaults to `40rem`.
 * @cssprop --gw-adaptive-sheet-height - Its largest height as a bottom sheet, its body scrolling past that. Defaults to `90dvh`.
 * @cssprop --gw-adaptive-sheet-open-height - The height of its half size, which longer content opens at unless `open-at` is `largest`. Defaults to `50dvh`.
 * @cssprop --gw-adaptive-sheet-min-height - Its smallest size, never cutting the header, footer and a row; `0` for none. Defaults to `25dvh`.
 * @cssprop --gw-adaptive-sheet-top-gap - The page always left showing above it, below the status bar. Defaults to `48px`.
 * @cssprop --gw-adaptive-sheet-handle-width - The bar's width. Defaults to `40px`.
 * @cssprop --gw-adaptive-sheet-handle-height - The bar's height. Defaults to `4px`.
 * @cssprop --gw-adaptive-sheet-handle-color - The bar's color. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-sheet-body-height - Set by an open bottom sheet on itself: the height its content has to fill. Read it, don't set it.
 * @cssprop --gw-dialog-scrollbar-size - Its scrollbars' thickness. Defaults to `--gw-scrollbar-inner-size`, `0.25rem`.
 * @cssprop --gw-dialog-scrollbar-radius - Its scrollbar thumbs' corners. Defaults to `--gw-scrollbar-inner-radius`, the thickness, fully round.
 * @cssprop --gw-dialog-scrollbar-thumb - Its scrollbar thumbs' fill. Defaults to `--gw-scrollbar-inner-thumb`.
 * @cssprop --gw-dialog-scrollbar-thumb-hovered - A thumb's fill under the pointer. Defaults to `--gw-scrollbar-inner-thumb-hovered`.
 * @cssprop --gw-dialog-scrollbar-track - Its scrollbars' track. Defaults to `--gw-scrollbar-inner-track`, clear.
 *
 * @fires {CustomEvent<{ reason: CloseWay | "action", returnValue: string }>} before-close - Before a person closes it, with `reason`: `button` (the close button), `outside`, `back` (Esc or Back), `swipe` or `action` (a button with a `value`, which `returnValue` then holds; `""` for the rest). Cancel it with `preventDefault()` to keep it open, or set `dirty` to have it ask or not. Not sent by `close()`, `open = false` or Discard, and doesn't bubble. Chrome on Android still closes it on a second Back in a row with nothing pressed between, or on the first if code opened it with no press.
 * @fires {Event} close - When it closes; `returnValue` holds the button's value.
 */
export class GwDialog extends GwElement {
  static override properties = {
    heading: {},
    open: { type: "boolean", reflect: true },
    live: { type: "boolean", reflect: true },
    sheetBelow: { type: "number", attribute: "sheet-below" },
    sheetBelowHeight: { type: "number", attribute: "sheet-below-height" },
    closeLabel: { attribute: "close-label" },
    discardQuestion: { attribute: "discard-question" },
    keepLabel: { attribute: "keep-label" },
    discardLabel: { attribute: "discard-label" },
    ...sheetProperties,
  } as const;

  static override styles = [
    base,
    flushOptionList("var(--gw-space-4)"),
    dismissalStyles,
    css`
      dialog {
        /* A column, so the heading and actions stay put while a long body
           scrolls. Set here, not on [open], which goes while the closing
           dialog is still on screen */
        flex-direction: column;
        width: min(
          var(--gw-dialog-width, 32rem),
          calc(100vw - 2 * var(--gw-space-3))
        );
        max-height: calc(100dvh - 2 * var(--gw-space-3));
        padding: 0;
        overflow: hidden;
        color: var(--gw-color-text-primary);
        background: var(
          --gw-dialog-background,
          var(--gw-color-surface-overlay)
        );
        border: var(--gw-border-width) solid
          var(--gw-dialog-border-color, var(--gw-color-border-normal));
        border-radius: var(--gw-dialog-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-dialog-shadow, var(--gw-shadow-l));
        /* A finger on the backdrop never pans, so a drifting tap still
           closes it; the body scrolls on its own */
        touch-action: none;
      }

      dialog::backdrop {
        background: var(--gw-dialog-backdrop, rgb(0 0 0 / 50%));
      }

      /* Fades and lifts in and out, the backdrop with it */
      dialog,
      dialog::backdrop {
        transition:
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          scale var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      dialog,
      dialog::backdrop {
        opacity: 0;
      }

      dialog {
        scale: 0.96;
      }

      dialog[open],
      dialog[open]::backdrop {
        opacity: 1;
      }

      dialog[open] {
        display: flex;
        scale: 1;
      }

      @starting-style {
        dialog[open],
        dialog[open]::backdrop {
          opacity: 0;
        }

        dialog[open] {
          scale: 0.96;
        }
      }

      /* A bottom sheet on narrow or short screens, sliding up from the
         edge */
      dialog[data-placement="sheet"] {
        ${sheetLayout}
        padding-block-end: env(safe-area-inset-bottom);
      }

      dialog[data-placement="sheet"][open] {
        translate: 0 0;
      }

      @starting-style {
        dialog[data-placement="sheet"][open] {
          translate: 0 100%;
        }
      }

      header {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        padding: var(--gw-space-3) var(--gw-space-3) 0 var(--gw-space-4);
      }

      h2 {
        flex: 1;
        margin: 0;
        font-size: var(--gw-font-size-l);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      .close {
        --gw-button-scale: var(--gw-dialog-close-scale, 0.8);
      }

      .body {
        flex: 1 1 auto;
        min-height: 0;
        padding: var(--gw-space-3) var(--gw-space-4);
        overflow-y: auto;
        overscroll-behavior: contain;
        font-size: var(--gw-font-size-s);
      }

      footer {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-1);
        justify-content: flex-end;
        padding: 0 var(--gw-space-4) var(--gw-space-4);
      }

      dialog > .discard {
        padding: var(--gw-space-4);
      }
    `,
  ];

  declare heading: string;
  declare open: boolean;
  /** Its settings apply as they change, so closing never asks to discard. */
  declare live: boolean;
  /** The viewport width in pixels below which it's a bottom sheet. */
  declare sheetBelow: number;
  /** The viewport height in pixels below which it's a bottom sheet. */
  declare sheetBelowHeight: number;
  /** The close button's name, for an app in another language. */
  declare closeLabel: string;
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

  /** The value of the action that closed the dialog, or "" for Esc. */
  returnValue = "";

  constructor() {
    super();
    Object.assign(this, sheetDefaults());
    this.heading = "";
    this.open = false;
    this.live = false;
    this.sheetBelow = defaultSheetBelow;
    this.sheetBelowHeight = defaultSheetBelowHeight;
    this.closeLabel = "Close";
    this.discardQuestion = "Discard your changes?";
    this.keepLabel = "Keep editing";
    this.discardLabel = "Discard";
  }

  readonly #heading = h("h2", { id: "heading", part: "heading" });

  readonly #header = h("header", { part: "header" });

  readonly #body = h("div", { class: "body", part: "body" }, h("slot"));
  readonly #footer = h(
    "footer",
    { part: "footer" },
    h("slot", { name: "actions" }),
  );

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

  readonly #dialog = h(
    "dialog",
    { "aria-labelledby": "heading", part: "dialog" },
    this.#header,
    this.#body,
    this.#footer,
  );

  readonly #dismissal = new Dismissal(
    this,
    this.#dialog,
    () => this.close(),
    () => this.#sheet.layout(),
  );

  readonly #sheet: SheetDrag = new SheetDrag(
    this,
    {
      surface: this.#dialog,
      body: this.#body,
      header: this.#header,
      footer: this.#footer,
    },
    this,
    () => this.#request("swipe"),
  );

  // Stops watching the screen for a switch between sheet and modal
  #unwatch: (() => void) | undefined;

  /** Whether its content has changed since it opened, so closing it asks first. */
  get dirty() {
    return this.#dismissal.dirty;
  }

  set dirty(dirty: boolean) {
    this.#dismissal.mark(dirty);
  }

  /** What had focus as it opened. */
  #opener: Element | undefined;

  show() {
    this.#dismissal.reset();
    this.open = true;
  }

  close(value = "") {
    this.returnValue = value;
    // Before anything moves, so a swipe leaves from where the finger did
    this.#sheet.stop();
    this.open = false;
  }

  get #rule() {
    return { below: this.sheetBelow, belowHeight: this.sheetBelowHeight };
  }

  // A sheet or a modal, as the screen is now, which can change while it's open
  readonly #place = () => {
    const sheet = opensAsSheet(this.#rule);

    this.#dialog.dataset.placement = sheet ? "sheet" : "center";

    if (!sheet) this.#sheet.detach();
    else if (this.#dialog.open) this.#sheet.attach();
  };

  // A person closing it, or an Esc or Back while it asks, which goes back to
  // editing. False when `before-close` refused
  #request(reason: CloseWay) {
    if (!this.#dismissal.asking) {
      if (!sendBeforeClose(this, { reason, returnValue: "" })) return false;

      // The listener may have closed it itself
      if (!this.open) return true;
    }

    this.#dismissal.request();

    return true;
  }

  // A press on the backdrop: with changes, nothing happens
  #dismissOutside() {
    if (this.noOutsideClose || this.#dismissal.asking) return;

    if (!sendBeforeClose(this, { reason: "outside", returnValue: "" })) return;

    if (this.open && !this.#dismissal.dirty) this.close();
  }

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

  readonly #onClose = (event: Event) => {
    // A `close` from content inside, such as a gw-popover, isn't its own
    if (event.target !== this.#dialog) return;

    this.open = false;
    this.#sheet.stop();
    this.#unwatch?.();
    this.#unwatch = undefined;

    // The browser gives the focus back itself, unless what had it has gone
    const back = this.#opener && returnTo(this.#opener);

    if (back !== this.#opener && back instanceof HTMLElement) back.focus();

    this.dispatchEvent(new Event("close", { bubbles: true, composed: true }));
  };

  // After two Escs in a row with nothing else pressed, the browser closes it
  // whatever `cancel` says, so Esc is always taken at the key instead.
  // Something open inside still gets it first
  readonly #onKeydown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;

    if (escapeTaken(event, this.#dialog)) return;

    event.preventDefault();
    event.stopPropagation();

    if (this.#dismissal.asking || !this.noBackClose) this.#request("back");
  };

  // Back, the shell's included, comes as `cancel`: it closes it at once while
  // nothing has changed, and asks first once something has
  readonly #onCancel = (event: Event) => {
    // Nor is a `cancel` from inside, such as a file picker's
    if (event.target !== this.#dialog) return;

    event.preventDefault();

    if (this.#dismissal.asking || !this.noBackClose) this.#request("back");
  };

  protected override create(root: ShadowRoot) {
    this.#dialog.addEventListener("close", this.#onClose);
    this.#dialog.addEventListener("cancel", this.#onCancel);
    this.#dialog.addEventListener("keydown", this.#onKeydown);
    // A press on the backdrop closes it too, but only while nothing has
    // changed, so a stray tap never throws work away
    dismissOnPress(this.#dialog, () => this.#dismissOutside());
    this.#closeButton.addEventListener("click", () => {
      this.#request("button");
    });
    this.#header.append(this.#heading, this.#closeButton);
    this.#footer.addEventListener("click", this.#onAction);
    root.append(this.#dialog);
  }

  override disconnectedCallback() {
    this.#sheet.stop();
    // Removed while open, it gets no `close`
    this.#unwatch?.();
    this.#unwatch = undefined;
    super.disconnectedCallback();
  }

  protected override update() {
    const dialog = this.#dialog;

    this.#dismissal.live = this.live;
    this.#heading.textContent = this.heading;
    this.#closeButton.textContent = this.closeLabel;
    this.#dismissal.text(
      this.discardQuestion,
      this.keepLabel,
      this.discardLabel,
    );

    if (this.open && !dialog.open) {
      // However it opens, by `show()` or by `open`, it starts clean
      this.#dismissal.reset();
      this.#place();
      this.#opener = deepActive() ?? undefined;
      dialog.showModal();
      // The shell's back gesture asks as Esc does
      watchCloseRequests(dialog, () => dialog.requestClose());
      // Toasts rise back above it
      document.dispatchEvent(new Event("gw-dialog-open"));
    }

    // An update to one that has left the page would watch with nothing to stop it
    if (this.open && this.isConnected) {
      this.#unwatch?.();
      this.#unwatch = watchSheetRule(this.#rule, this.#place);
      // Also fits it to options changed while it's open
      this.#place();
    } else if (!this.open && dialog.open) {
      this.#sheet.stop();
      dialog.close(this.returnValue);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-dialog": GwDialog;
  }
}
