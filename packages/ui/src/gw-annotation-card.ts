/**
 * `gw-annotation-card`: where a comment is written, beside its mark, or a
 * bottom sheet on a phone. Docs:
 * https://groundwork.timmo.dev/components/annotations
 *
 * @module
 */
import type { Comment } from "./annotation.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-button.js";
import type {} from "./gw-input.js";
import type {} from "./gw-popover.js";
import { base } from "./styles.js";

// MDI's thumb-up and thumb-up-outline
const thumbsIcon =
  "M23,10C23,8.89 22.1,8 21,8H14.68L15.64,3.43C15.66,3.33 15.67,3.22 15.67,3.11C15.67,2.7 15.5,2.32 15.23,2.05L14.17,1L7.59,7.58C7.22,7.95 7,8.45 7,9V19A2,2 0 0,0 9,21H18C18.83,21 19.54,20.5 19.84,19.78L22.86,12.73C22.95,12.5 23,12.26 23,12V10M1,21H5V9H1V21Z";

const thumbsOutline =
  "M5,9V21H1V9H5M9,21A2,2 0 0,1 7,19V9C7,8.45 7.22,7.95 7.59,7.59L14.17,1L15.23,2.06C15.5,2.33 15.67,2.7 15.67,3.11L15.64,3.43L14.69,8H21C22.11,8 23,8.9 23,10V12C23,12.26 22.95,12.5 22.86,12.73L19.84,19.78C19.54,20.5 18.83,21 18,21H9M9,19H18.03L21,12V10H12.21L13.34,4.68L9,9.03V19Z";

// The gap kept between the mark and what covers the page
const margin = 12;

// About how tall it is beside the mark, in rem
const tall = 16;

const styles = css`
  :host {
    display: contents;
  }

  .note {
    margin: var(--gw-space-2) 0 0;
    color: var(--gw-color-text-secondary);
    font-size: var(--gw-font-size-s);
  }

  .crop {
    display: block;
    max-width: 100%;
    max-height: 10rem;
    margin-block: var(--gw-space-2);
    border: 1px solid var(--gw-color-border-normal);
    border-radius: var(--gw-radius-control);
  }

  .thumbs {
    margin-inline-end: auto;
  }
`;

const pressed = (event: KeyboardEvent) =>
  event.key === "Enter" &&
  (event.ctrlKey || event.metaKey) &&
  !event.isComposing;

// The scrolling box an element is in, through any shadow roots
const scrollerOf = (element: Element) => {
  let node: Node | null = element.parentNode;

  while (node !== null) {
    if (node instanceof ShadowRoot) {
      node = node.host;

      continue;
    }

    if (node instanceof Element && node !== document.body) {
      const { overflowY } = getComputedStyle(node);

      if (
        node !== document.documentElement &&
        (overflowY === "auto" || overflowY === "scroll") &&
        node.scrollHeight > node.clientHeight
      ) {
        return node;
      }
    }

    node = node.parentNode;
  }

  return document.scrollingElement ?? document.documentElement;
};

/** Detail of `annotation-reveal`. */
export interface RevealDetail {
  /** What should stay in view. */
  readonly anchor: Element;
  /** How much of the window's bottom the sheet and keyboard cover, in pixels. */
  readonly covered: number;
}

/**
 * Where one comment is written: its text, a thumbs up, Delete and Comment. On
 * a wide screen it opens beside the mark, on the side with room, and on a
 * narrow or short one it's a bottom sheet, with the page scrolled so the mark
 * stays in view above it and the on-screen keyboard.
 *
 * It's a `gw-popover`, so Esc and a press outside close it, and focus goes
 * back to what opened it. Set `comment`, then open it with `show(anchor)`.
 * It saves nothing itself: keep what `annotation-input` gives, which comes
 * with each change, so closing loses nothing. Ctrl+Enter, or Cmd+Enter on a
 * Mac, is Comment. A comment being sent or already sent can't be changed.
 *
 * @element gw-annotation-card
 * @summary Where a comment is written, beside its mark or in a bottom sheet.
 *
 * @attr {boolean} unplaced - The comment couldn't be placed, which it says, with the crop.
 * @attr {string} heading-label - The heading, with `{number}` and `{where}`. Defaults to `{number} · {where}`.
 * @attr {string} text-label - The field's name. Defaults to `Comment`.
 * @attr {string} placeholder - The field's placeholder.
 * @attr {string} save-label - The button that closes it, kept. Defaults to `Comment`.
 * @attr {string} delete-label - Defaults to `Delete`.
 * @attr {string} thumbs-label - The thumbs up toggle's name. Defaults to `Thumbs up`.
 * @attr {string} close-label - The close button's name. Defaults to `Close`.
 * @attr {string} sending-label - Said of one being sent. Defaults to `Sending…`.
 * @attr {string} sent-label - Said of a sent one. Defaults to `Sent`.
 * @attr {string} failed-label - Said of one that couldn't send. Defaults to `Couldn't send. It's kept here.`.
 * @attr {string} unplaced-label - Said with the crop of one that couldn't be placed. Defaults to `Couldn't place: the picture changed. What you marked:`.
 * @attr {string} crop-label - The crop's alternative text. Defaults to `The part you marked`.
 *
 * @slot extra - More for the comment, under the field.
 *
 * @csspart popover - The `gw-popover`.
 * @csspart surface - Its surface, and its other parts by the same names, such as `body` and `footer`.
 * @csspart field - The `gw-input`.
 * @csspart note - The line saying it's sending, sent, failed or unplaced.
 * @csspart crop - The crop of one that couldn't be placed.
 * @csspart thumbs - The thumbs up toggle, a `gw-button`.
 * @csspart delete - The Delete button, a `gw-button`.
 * @csspart save - The Comment button, a `gw-button`.
 *
 * @cssprop --gw-annotation-card-position-area - Where it opens beside the mark, as a `position-area`. Unset, it takes the side with room.
 * @cssprop --gw-annotation-card-width - Its width beside the mark. Defaults to `20rem`.
 * @cssprop --gw-annotation-card-button-scale - Scales its buttons, around 1 for medium. Defaults to `1`.
 *
 * @fires {CustomEvent<{ comment: import("./annotation.js").Comment }>} annotation-input - The text or the thumbs up changed.
 * @fires {CustomEvent<{ comment: import("./annotation.js").Comment }>} annotation-save - Comment or Ctrl+Enter, before it closes.
 * @fires {CustomEvent<{ comment: import("./annotation.js").Comment }>} annotation-delete - Delete, before it closes.
 * @fires {CustomEvent<{ comment: import("./annotation.js").Comment }>} annotation-close - It closed, however it did.
 * @fires {CustomEvent<{ anchor: Element, covered: number }>} annotation-reveal - The sheet covers `covered` pixels of the window's bottom. Cancel it to move your own surface so `anchor` stays in view, such as a zoomed picture; otherwise the page scrolls.
 */
export class GwAnnotationCard extends GwElement {
  static override properties = {
    comment: { attribute: false },
    crop: { attribute: false },
    unplaced: { type: "boolean", reflect: true },
    headingLabel: { attribute: "heading-label" },
    textLabel: { attribute: "text-label" },
    placeholder: {},
    saveLabel: { attribute: "save-label" },
    deleteLabel: { attribute: "delete-label" },
    thumbsLabel: { attribute: "thumbs-label" },
    closeLabel: { attribute: "close-label" },
    sendingLabel: { attribute: "sending-label" },
    sentLabel: { attribute: "sent-label" },
    failedLabel: { attribute: "failed-label" },
    unplacedLabel: { attribute: "unplaced-label" },
    cropLabel: { attribute: "crop-label" },
  } as const;

  static override styles = [
    base,
    styles,
    css`
      gw-popover {
        --gw-popover-width: var(--gw-annotation-card-width, 20rem);
        /* Light, so the mark and what's around it stay readable */
        --gw-popover-backdrop: rgb(0 0 0 / 15%);
        /* Room over the sheet for the mark, at any text size */
        --gw-adaptive-sheet-top-gap: calc(
          var(--gw-annotation-mark-size, 1.5rem) + 1.5rem
        );
      }

      gw-button {
        --gw-button-scale: var(--gw-annotation-card-button-scale, 1);
      }

      /* Clear of a badge centred on the edge it opens beside, where it
         isn't a sheet */
      @media (min-width: 600px) and (min-height: 500px) {
        gw-popover[data-beside] {
          --gw-popover-gap: calc(
            var(--gw-annotation-mark-size, 1.5rem) / 2 + var(--gw-space-2)
          );
        }

        gw-popover[data-beside]::part(surface) {
          margin-inline: var(--gw-popover-gap);
        }
      }

      /* Over a comment's words, top level with them, growing away from the
         picture, and back over it only as far as the window's edge makes it */
      gw-popover[data-over]::part(surface) {
        position-anchor: auto;
        position-area: none;
        position-try-fallbacks: none;
        inset: auto;
        margin: 0;
        top: max(
          8px,
          min(anchor(top), 100% - 8px - var(--over-height, 0px))
        );
        inset-inline-start: max(
          8px,
          min(
            anchor(self-start),
            100% - 8px - min(var(--gw-popover-width), 100vw - 16px)
          )
        );
        max-height: calc(100dvh - 16px);
      }
    `,
  ];

  /** The comment shown. Set it before `show`. */
  declare comment: Comment | undefined;
  /** The crop shown for one that couldn't be placed. */
  declare crop: Blob | undefined;
  declare unplaced: boolean;
  declare headingLabel: string;
  declare textLabel: string;
  declare placeholder: string;
  declare saveLabel: string;
  declare deleteLabel: string;
  declare thumbsLabel: string;
  declare closeLabel: string;
  declare sendingLabel: string;
  declare sentLabel: string;
  declare failedLabel: string;
  declare unplacedLabel: string;
  declare cropLabel: string;

  readonly #field = h("gw-input", {
    part: "field",
    multiline: true,
    grow: true,
    "label-hidden": true,
    rows: 2,
  });

  readonly #note = h("p", { class: "note", part: "note" });

  readonly #crop = h("img", { class: "crop", part: "crop" });

  readonly #thumbs = h("gw-button", {
    slot: "actions",
    class: "thumbs",
    part: "thumbs",
    appearance: "plain",
    variant: "neutral",
    toggle: true,
    labels: "hide",
  });

  readonly #delete = h("gw-button", {
    slot: "actions",
    part: "delete",
    appearance: "plain",
    variant: "neutral",
  });

  readonly #save = h("gw-button", { slot: "actions", part: "save" });

  readonly #popover = h(
    "gw-popover",
    {
      part: "popover",
      live: true,
      exportparts:
        "surface, scrim, header, heading, close, body, footer, handle",
    },
    this.#note,
    this.#crop,
    this.#field,
    h("slot", { name: "extra" }),
    this.#thumbs,
    this.#delete,
    this.#save,
  );

  #anchor: Element | undefined;
  #over: Element | undefined;

  #back: HTMLElement | undefined;

  #cropUrl = "";

  // The blob `#cropUrl` was made from, so it's made once
  #cropOf: Blob | undefined;

  #covering: AbortController | undefined;

  // The room added under the page so a mark near its end can be scrolled up
  #room: string | undefined;

  constructor() {
    super();
    this.comment = undefined;
    this.crop = undefined;
    this.unplaced = false;
    this.headingLabel = "{number} · {where}";
    this.textLabel = "Comment";
    this.placeholder = "";
    this.saveLabel = "Comment";
    this.deleteLabel = "Delete";
    this.thumbsLabel = "Thumbs up";
    this.closeLabel = "Close";
    this.sendingLabel = "Sending…";
    this.sentLabel = "Sent";
    this.failedLabel = "Couldn't send. It's kept here.";
    this.unplacedLabel =
      "Couldn't place: the picture changed. What you marked:";
    this.cropLabel = "The part you marked";
  }

  /** Whether it's open. */
  get open() {
    return this.#popover.open === true;
  }

  /**
   * Opens it for `comment`, beside `anchor`, its mark or what's marked, or
   * in the middle. With `over`, its words, it opens over them, top level with
   * them, unless it's a sheet or `--gw-annotation-card-position-area` is set.
   * Closing it focuses `back`, when that isn't the anchor.
   */
  async show(anchor?: Element, back?: HTMLElement, over?: Element) {
    this.#anchor = anchor;
    this.#back = back;
    this.#over = this.#area() === "" ? over : undefined;
    await this.updateComplete;
    await this.#field.updateComplete;

    if (anchor !== undefined) {
      this.#popover.style.setProperty(
        "--gw-popover-position-area",
        this.#side(anchor),
      );
    }

    this.#popover.show(this.#over ?? anchor);
    this.#lean();
    await this.#popover.updateComplete;
    this.#follow();
  }

  // Over its words, beside its mark, or, as a sheet, neither
  #lean() {
    const surface = this.#surface;
    const over =
      this.#over !== undefined && surface?.dataset["placement"] === "below";

    this.#popover.toggleAttribute("data-over", over);
    this.#popover.toggleAttribute(
      "data-beside",
      !over && this.#anchor !== undefined,
    );

    if (over) {
      this.#popover.style.setProperty(
        "--over-height",
        `${surface.offsetHeight}px`,
      );
    }
  }

  close() {
    this.#popover.close();
  }

  /** The image viewer it's in, if any. */
  #viewer: Element | undefined;

  // It goes with the viewer, and what was typed is kept. A `close` from
  // something else in there isn't the viewer's
  readonly #onViewerClose = (event: Event) => {
    if (event.target === this.#viewer && this.open) this.close();
  };

  protected override create(root: ShadowRoot | HTMLElement) {
    root.append(this.#popover);

    this.#field.addEventListener("input", () => {
      this.#change({ text: this.#field.value });
    });

    this.#field.addEventListener("keydown", (event) => {
      if (!pressed(event)) return;

      event.preventDefault();
      this.#finish();
    });

    this.#thumbs.addEventListener("click", () => {
      this.#change({ thumbsUp: this.comment?.thumbsUp !== true });
    });

    this.#save.addEventListener("click", () => {
      this.#finish();
    });

    this.#delete.addEventListener("click", () => {
      this.#emit("annotation-delete");
      this.close();
    });

    this.#popover.addEventListener("close", (event) => {
      // Its own `close` stays inside
      event.stopPropagation();
      this.#uncover();
      this.#back?.focus();
      this.#emit("annotation-close");
    });
  }

  protected override update() {
    const comment = this.comment;
    const state = comment?.state ?? "draft";
    const fixed = state === "sending" || state === "sent";

    this.#popover.heading = this.headingLabel
      .replace("{number}", String(comment?.number ?? ""))
      .replace("{where}", comment?.where ?? "");
    this.#popover.closeLabel = this.closeLabel;
    this.#field.label = this.textLabel;
    this.#field.placeholder = this.placeholder;
    this.#field.value = comment?.text ?? "";
    this.#field.disabled = fixed;
    this.#field.toggleAttribute("autofocus", !fixed);
    this.#thumbs.textContent = this.thumbsLabel;
    this.#thumbs.icon = comment?.thumbsUp === true ? thumbsIcon : thumbsOutline;
    this.#thumbs.pressed = comment?.thumbsUp === true;
    this.#thumbs.disabled = fixed;
    this.#delete.textContent = this.deleteLabel;
    this.#delete.disabled = state === "sending";
    this.#save.textContent = this.saveLabel;
    this.#save.hidden = fixed;

    const note = [
      state === "sending" ? this.sendingLabel : "",
      state === "sent" ? this.sentLabel : "",
      state === "failed" ? this.failedLabel : "",
      this.unplaced ? this.unplacedLabel : "",
    ]
      .filter((line) => line !== "")
      .join(" ");

    this.#note.textContent = note;
    this.#note.hidden = note === "";
    this.#showCrop();
  }

  #showCrop() {
    const crop = this.unplaced ? this.crop : undefined;

    if (crop !== this.#cropOf) {
      if (this.#cropUrl !== "") URL.revokeObjectURL(this.#cropUrl);

      this.#cropOf = crop;
      this.#cropUrl = crop === undefined ? "" : URL.createObjectURL(crop);
    }

    this.#crop.hidden = this.#cropUrl === "";
    this.#crop.alt = this.cropLabel;
    setAttribute(this.#crop, "src", this.#cropUrl || null);
  }

  #change(change: Partial<Pick<Comment, "text" | "thumbsUp">>) {
    if (this.comment === undefined) return;

    this.comment = { ...this.comment, ...change };
    this.#emit("annotation-input");
  }

  #finish() {
    this.#emit("annotation-save");
    this.close();
  }

  #emit(name: string) {
    const event = new CustomEvent(name, {
      detail: { comment: this.comment },
      bubbles: true,
      composed: true,
    });

    this.dispatchEvent(event);
  }

  #area() {
    return getComputedStyle(this)
      .getPropertyValue("--gw-annotation-card-position-area")
      .trim();
  }

  // The side with room for it: the end first, then the start, then under or
  // over, and over the middle of what's too big to leave any
  #side(anchor: Element) {
    const own = this.#area();

    if (own !== "") return own;

    const rect = anchor.getBoundingClientRect();

    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );

    const need = 20 * rem + 2 * margin;
    const right = document.documentElement.clientWidth - rect.right >= need;
    const left = rect.left >= need;
    const rtl = getComputedStyle(anchor).direction === "rtl";

    if (rtl && left) return "left span-bottom";

    if (right) return "right span-bottom";

    if (left) return "left span-bottom";

    const height = tall * rem;
    const under = document.documentElement.clientHeight - rect.bottom >= height;

    if (!under && rect.top < height) return "center";

    const side = under ? "bottom" : "top";

    // Spanning what it needs
    if (document.documentElement.clientWidth - rect.left >= need) {
      return `${side} span-right`;
    }

    return rect.right >= need ? `${side} span-left` : `${side} span-all`;
  }

  get #surface() {
    const surface =
      this.#popover.shadowRoot?.querySelector('[part~="surface"]');

    return surface instanceof HTMLElement ? surface : undefined;
  }

  // As a sheet, keeps the mark in view above it as the sheet grows and the
  // keyboard comes up
  #follow() {
    this.#covering?.abort();

    const surface = this.#surface;

    if (surface === undefined || !this.open) return;

    const covering = new AbortController();
    const { signal } = covering;

    const reveal = () => {
      requestAnimationFrame(() => {
        if (signal.aborted) return;

        this.#lean();
        this.#reveal(surface);
      });
    };

    this.#covering = covering;

    const sizes = new ResizeObserver(reveal);

    sizes.observe(surface);
    signal.addEventListener("abort", () => sizes.disconnect());
    window.visualViewport?.addEventListener("resize", reveal, { signal });
    window.addEventListener("resize", reveal, { signal });
  }

  #reveal(surface: HTMLElement) {
    const anchor = this.#anchor;

    if (anchor === undefined || surface.dataset["placement"] !== "sheet") {
      return;
    }

    // Its size, not where it is, which is still sliding up
    const covered =
      surface.offsetHeight + (Number.parseFloat(surface.style.bottom) || 0);

    const wanted = this.dispatchEvent(
      new CustomEvent<RevealDetail>("annotation-reveal", {
        detail: { anchor, covered },
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );

    if (!wanted) return;

    const rect = anchor.getBoundingClientRect();
    // Twice over at the top, for a badge centered on the edge of what's marked
    const top = (window.visualViewport?.offsetTop ?? 0) + 2 * margin;
    const bottom = document.documentElement.clientHeight - covered - margin;

    // The top wins where the room is less than the mark
    const by =
      rect.top < top
        ? rect.top - top
        : rect.bottom > bottom
          ? Math.min(rect.bottom - bottom, rect.top - top)
          : 0;

    if (by === 0) return;

    if (by > 0) {
      this.#room ??= document.body.style.paddingBottom;
      document.body.style.paddingBottom = `${covered}px`;
    }

    scrollerOf(anchor).scrollBy({
      top: by,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  #uncover() {
    this.#covering?.abort();

    if (this.#room !== undefined) {
      document.body.style.paddingBottom = this.#room;
      this.#room = undefined;
    }
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#viewer = this.closest("gw-image-viewer") ?? undefined;
    this.#viewer?.addEventListener("close", this.#onViewerClose);

    // Its URL went when it left the page
    if (this.crop !== undefined) this.requestUpdate("crop");
  }

  override disconnectedCallback() {
    this.#viewer?.removeEventListener("close", this.#onViewerClose);
    this.#viewer = undefined;
    this.#uncover();

    if (this.#cropUrl !== "") URL.revokeObjectURL(this.#cropUrl);

    this.#cropUrl = "";
    this.#cropOf = undefined;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-annotation-card": GwAnnotationCard;
  }
}
