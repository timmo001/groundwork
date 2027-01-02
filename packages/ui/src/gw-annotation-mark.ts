/**
 * `gw-annotation-mark`: a comment's number in a round badge, on what it's
 * about. Docs: https://groundwork.timmo.dev/components/annotations
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import { base } from "./styles.js";

/** What a mark shows: how far its comment has got, or that it has no place. */
export type MarkState = "draft" | "sending" | "sent" | "failed" | "unplaced";

// A corner sign for each state that isn't a draft, so none rests on color
const signs: Readonly<Record<MarkState, string>> = {
  draft: "",
  sending: "…",
  sent: "✓",
  failed: "!",
  unplaced: "?",
};

const styles = css`
  :host {
    display: inline-flex;
    flex: none;
    /* Clear of a bar stuck to the bottom when it's scrolled to */
    scroll-margin-block: var(--gw-space-8) 6rem;
  }

  .mark {
    --size: var(--gw-annotation-mark-size, 1.5rem);
    /* Its own blue, since a theme's accent can be black or white */
    --color: var(
      --gw-annotation-mark-background,
      var(--gw-annotation-color, #3f62ae)
    );
    --ring: var(--gw-annotation-mark-ring, #fff);
    --halo: var(--gw-annotation-mark-halo, rgb(8 14 34 / 0.55));
    position: relative;
    display: inline-grid;
    place-items: center;
    box-sizing: border-box;
    min-width: var(--size);
    height: var(--size);
    margin: 0;
    padding: 0 0.25em;
    /* A light ring in a soft dark one, so the color or one of them clears 3:1
       on any picture */
    border: 2px solid var(--ring);
    border-radius: var(--gw-annotation-mark-radius, 999px);
    box-shadow:
      0 0 0 1px var(--halo),
      0 1px 4px 1px color-mix(in srgb, var(--halo) 45%, transparent);
    background: var(--color);
    color: var(--gw-annotation-mark-color, #fff);
    font-family: var(--gw-font-sans);
    font-size: var(--gw-font-size-s);
    font-weight: var(--gw-font-weight-strong);
    line-height: 1;
  }

  button.mark {
    cursor: pointer;
  }

  /* The hit area reaches the theme's least, without growing the look */
  button.mark::after {
    content: "";
    position: absolute;
    inset: min(0px, (100% - var(--gw-target-min, 0px)) / 2);
  }

  button.mark:focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: calc(var(--gw-focus-offset) + 2px);
  }

  /* The open one, on a picture */
  :host([data-active]) .mark {
    box-shadow:
      0 0 0 3px color-mix(in srgb, var(--color) 45%, transparent),
      0 0 0 4px var(--halo),
      0 1px 6px 4px color-mix(in srgb, var(--halo) 45%, transparent);
  }

  /* Hollow: the color and white change places */
  :host([state="sent"]) .mark,
  :host([state="unplaced"]) .mark {
    border-color: var(--color);
    background: var(--ring);
    color: var(--color);
    box-shadow:
      0 0 0 1px var(--ring),
      0 0 0 2px var(--halo),
      0 1px 4px 2px color-mix(in srgb, var(--halo) 45%, transparent);
  }

  :host([state="unplaced"]) .mark {
    border-style: dashed;
  }

  .sign {
    position: absolute;
    inset-block-start: -0.5rem;
    inset-inline-end: -0.5rem;
    display: grid;
    place-items: center;
    width: 1rem;
    height: 1rem;
    border: 1px solid var(--color);
    border-radius: 50%;
    background: var(--ring);
    color: var(--color);
    font-size: 0.75rem;
    pointer-events: none;
  }

  @media (forced-colors: active) {
    .mark,
    :host([state]) .mark {
      forced-color-adjust: none;
      background: Highlight;
      color: HighlightText;
      border-color: HighlightText;
      box-shadow: 0 0 0 2px CanvasText;
    }

    :host([state="sent"]) .mark,
    :host([state="unplaced"]) .mark {
      background: Canvas;
      color: CanvasText;
      border-color: CanvasText;
    }

    .sign {
      forced-color-adjust: none;
      border-color: CanvasText;
      background: Canvas;
      color: CanvasText;
    }
  }
`;

/**
 * The number of a comment, as a button on what it's about. A draft is a filled
 * badge, and the other states add a sign in its corner and say themselves in
 * its name: `…` while sending, `✓` once sent, `!` when it couldn't send and
 * `?`, with a dashed edge, when it couldn't be placed.
 *
 * @element gw-annotation-mark
 * @summary A comment's number in a round badge.
 *
 * @attr {number} number - The comment's number.
 * @attr {"draft"|"sending"|"sent"|"failed"|"unplaced"} state - How far the comment has got. Defaults to `draft`.
 * @attr {string} summary - What was said or marked, added to the name.
 * @attr {boolean} decorative - A badge to look at rather than a button, for one inside a row or a heading that already says which comment it is.
 * @attr {string} label - The name, with `{number}` for the number. Defaults to `Comment {number}`.
 * @attr {string} draft-label - Added to the name of a draft. Defaults to `not sent`.
 * @attr {string} sending-label - Added while it's sending. Defaults to `sending`.
 * @attr {string} sent-label - Added once sent. Defaults to `sent`.
 * @attr {string} failed-label - Added when it couldn't send. Defaults to `couldn't send`.
 * @attr {string} unplaced-label - Added when it couldn't be placed. Defaults to `couldn't place`.
 *
 * @csspart badge - The round badge, a button unless `decorative`.
 * @csspart sign - The state's sign in its corner.
 *
 * @cssprop --gw-annotation-mark-size - The badge's size. Defaults to `1.5rem`.
 * @cssprop --gw-annotation-mark-radius - Its corners. Defaults to round.
 * @cssprop --gw-annotation-color - The color of marks, and of a picture's boxes. Defaults to `#3f62ae` in every theme.
 * @cssprop --gw-annotation-mark-background - A draft's fill, and a sent mark's number and edge. Defaults to `--gw-annotation-color`.
 * @cssprop --gw-annotation-mark-color - A draft's number. Defaults to `#fff`.
 * @cssprop --gw-annotation-mark-ring - The light edge around it. Defaults to `#fff`.
 * @cssprop --gw-annotation-mark-halo - The soft dark edge around that. Defaults to `rgb(8 14 34 / 0.55)`.
 */
export class GwAnnotationMark extends GwElement {
  static override properties = {
    number: { type: "number", reflect: true },
    state: { reflect: true },
    summary: {},
    decorative: { type: "boolean", reflect: true },
    label: {},
    draftLabel: { attribute: "draft-label" },
    sendingLabel: { attribute: "sending-label" },
    sentLabel: { attribute: "sent-label" },
    failedLabel: { attribute: "failed-label" },
    unplacedLabel: { attribute: "unplaced-label" },
  } as const;

  static override styles = [base, styles];

  static override shadowRootOptions: ShadowRootInit = {
    mode: "open",
    delegatesFocus: true,
  };

  declare number: number;
  declare state: MarkState;
  declare summary: string;
  /** A badge to look at rather than a button. */
  declare decorative: boolean;
  declare label: string;
  declare draftLabel: string;
  declare sendingLabel: string;
  declare sentLabel: string;
  declare failedLabel: string;
  declare unplacedLabel: string;

  readonly #button = h("button", {
    type: "button",
    class: "mark",
    part: "badge",
  });

  readonly #badge = h("span", {
    class: "mark",
    part: "badge",
    "aria-hidden": "true",
  });

  readonly #number = document.createTextNode("");

  readonly #sign = h("span", {
    class: "sign",
    part: "sign",
    "aria-hidden": "true",
  });

  constructor() {
    super();
    this.number = 1;
    this.state = "draft";
    this.summary = "";
    this.decorative = false;
    this.label = "Comment {number}";
    this.draftLabel = "not sent";
    this.sendingLabel = "sending";
    this.sentLabel = "sent";
    this.failedLabel = "couldn't send";
    this.unplacedLabel = "couldn't place";
  }

  protected override update() {
    const badge = this.decorative ? this.#badge : this.#button;

    if (!badge.isConnected) {
      this.renderRoot.replaceChildren(badge);
    }

    this.#number.data = String(this.number);
    this.#sign.textContent = signs[this.state] ?? "";
    this.#sign.hidden = this.#sign.textContent === "";

    if (this.#number.parentNode !== badge) {
      badge.append(this.#number, this.#sign);
    }

    const states: Readonly<Record<MarkState, string>> = {
      draft: this.draftLabel,
      sending: this.sendingLabel,
      sent: this.sentLabel,
      failed: this.failedLabel,
      unplaced: this.unplacedLabel,
    };

    setAttribute(
      this.#button,
      "aria-label",
      [
        this.label.replace("{number}", String(this.number)),
        states[this.state],
        this.summary,
      ]
        .filter((part) => part)
        .join(", "),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-annotation-mark": GwAnnotationMark;
  }
}
