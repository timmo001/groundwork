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
} from "./adaptive.js";
import { Dismissal, dismissalStyles } from "./dismiss.js";
import { GwElement, css, h } from "./element.js";
import { escapeTaken } from "./escape.js";
import type {} from "./gw-button.js";
import { dismissOnPress, watchCloseRequests } from "./scrim.js";
import { deepActive } from "./focus-trap.js";
import { returnTo } from "./overflow.js";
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
 * @cssprop --gw-adaptive-sheet-height - The tallest it grows as a bottom sheet, its body scrolling past that. Defaults to `85dvh`.
 * @cssprop --gw-dialog-scrollbar-size - Its scrollbars' thickness. Defaults to `--gw-scrollbar-inner-size`, `0.25rem`.
 * @cssprop --gw-dialog-scrollbar-radius - Its scrollbar thumbs' corners. Defaults to `--gw-scrollbar-inner-radius`, the thickness, fully round.
 * @cssprop --gw-dialog-scrollbar-thumb - Its scrollbar thumbs' fill. Defaults to `--gw-scrollbar-inner-thumb`.
 * @cssprop --gw-dialog-scrollbar-thumb-hovered - A thumb's fill under the pointer. Defaults to `--gw-scrollbar-inner-thumb-hovered`.
 * @cssprop --gw-dialog-scrollbar-track - Its scrollbars' track. Defaults to `--gw-scrollbar-inner-track`, clear.
 *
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
  } as const;

  static override styles = [
    base,
    flushOptionList("var(--gw-space-4)"),
    dismissalStyles,
    css`
      dialog {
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
        /* The heading and actions stay put while a long body scrolls */
        display: flex;
        flex-direction: column;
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

  /** The value of the action that closed the dialog, or "" for Esc. */
  returnValue = "";

  constructor() {
    super();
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
    h("header", { part: "header" }, this.#heading, this.#closeButton),
    h("div", { class: "body", part: "body" }, h("slot")),
    this.#footer,
  );

  readonly #dismissal = new Dismissal(this, this.#dialog, () => this.close());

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
    this.open = false;
  }

  readonly #onAction = (event: Event) => {
    const target = event.target;

    if (target instanceof HTMLElement && target.hasAttribute("value")) {
      this.close(target.getAttribute("value") ?? "");
    }
  };

  readonly #onClose = (event: Event) => {
    // A `close` from content inside, such as a gw-popover, isn't its own
    if (event.target !== this.#dialog) return;

    this.open = false;

    // The browser gives the focus back itself, unless what had it has gone
    const back = this.#opener && returnTo(this.#opener);

    if (back !== this.#opener && back instanceof HTMLElement) back.focus();

    this.dispatchEvent(new Event("close", { bubbles: true, composed: true }));
  };

  // After two Escs in a row with nothing else pressed, the browser closes it
  // whatever `cancel` says, so with changes, or asking about them, Esc is
  // taken at the key instead. Something open inside still gets it first
  readonly #onKeydown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;

    if (!this.#dismissal.dirty && !this.#dismissal.asking) return;

    if (escapeTaken(event, this.#dialog)) return;

    event.preventDefault();
    event.stopPropagation();
    this.#dismissal.request();
  };

  // Esc and the close button close it at once while nothing has changed,
  // and ask first once something has
  readonly #onCancel = (event: Event) => {
    // Nor is a `cancel` from inside, such as a file picker's
    if (event.target !== this.#dialog) return;

    event.preventDefault();
    this.#dismissal.request();
  };

  protected override create(root: ShadowRoot) {
    this.#dialog.addEventListener("close", this.#onClose);
    this.#dialog.addEventListener("cancel", this.#onCancel);
    this.#dialog.addEventListener("keydown", this.#onKeydown);
    // A press on the backdrop closes it too, but only while nothing has
    // changed, so a stray tap never throws work away
    dismissOnPress(this.#dialog, () => {
      if (!this.#dismissal.dirty) this.close();
    });
    this.#closeButton.addEventListener("click", () => {
      this.#dismissal.request();
    });
    this.#footer.addEventListener("click", this.#onAction);
    root.append(this.#dialog);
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
      dialog.dataset.placement = opensAsSheet({
        below: this.sheetBelow,
        belowHeight: this.sheetBelowHeight,
      })
        ? "sheet"
        : "center";
      this.#opener = deepActive() ?? undefined;
      dialog.showModal();
      // The shell's back gesture asks as Esc does
      watchCloseRequests(dialog, () => dialog.requestClose());
      // Toasts rise back above it
      document.dispatchEvent(new Event("gw-dialog-open"));
    }

    if (!this.open && dialog.open) dialog.close(this.returnValue);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-dialog": GwDialog;
  }
}
