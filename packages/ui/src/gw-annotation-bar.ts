/**
 * `gw-annotation-bar`: how many comments aren't sent, stepping between them,
 * the list of them all and one Send, at the bottom. Docs:
 * https://groundwork.timmo.dev/components/annotations
 *
 * @module
 */
import type { Comment, CommentState } from "./annotation.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import type { MarkState } from "./gw-annotation-mark.js";
import type {} from "./gw-button.js";
import { base } from "./styles.js";

// MDI's chevron-left and chevron-right
const previousIcon =
  "M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z";

const nextIcon = "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";

const styles = css`
  :host {
    display: block;
    position: sticky;
    inset-block-end: 0;
    z-index: var(--gw-annotation-bar-z, 1);
    margin-block-start: auto;
    font-family: var(--gw-font-sans);
    color: var(--gw-color-text-primary);
  }

  :host([empty]) {
    display: none;
  }

  .gw-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .bar {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-2);
    /* With the list open and large text, the list gives way first */
    max-height: 100dvh;
    overflow-y: auto;
    padding: var(--gw-space-3) min(var(--gw-space-4), 4%);
    padding-block-end: calc(var(--gw-space-3) + env(safe-area-inset-bottom));
    border-block-start: 1px solid var(--gw-color-border-normal);
    background: var(
      --gw-annotation-bar-background,
      var(--gw-color-surface-overlay)
    );
    box-shadow: var(--gw-shadow-l);
  }

  ol {
    display: flex;
    flex: 0 1 auto;
    flex-direction: column;
    gap: var(--gw-space-2);
    min-height: min(4rem, 20dvh);
    max-height: var(--gw-annotation-list-max-height, 40dvh);
    margin: 0;
    padding: var(--gw-focus-width);
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
    transition:
      translate var(--gw-motion-normal) var(--gw-ease-out),
      opacity var(--gw-motion-normal) var(--gw-ease-out);

    @starting-style {
      translate: 0 var(--gw-space-4);
      opacity: 0;
    }
  }

  .item {
    display: flex;
    flex: none;
    gap: var(--gw-space-3);
    align-items: flex-start;
    box-sizing: border-box;
    width: 100%;
    min-height: var(--gw-target-min, 2.5rem);
    padding: var(--gw-space-2) var(--gw-space-3);
    border: 1px solid var(--gw-color-border-normal);
    border-radius: var(--gw-radius-control);
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    /* No press look of its own, so the browser's tap highlight stays */
    -webkit-tap-highlight-color: inherit;
  }

  .item:focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: var(--gw-focus-offset);
  }

  .item[aria-current="true"] {
    border-color: var(--gw-color-focus);
  }

  .words {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-1);
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .where {
    color: var(--gw-color-text-secondary);
    font-size: var(--gw-font-size-s);
  }

  .text {
    white-space: pre-line;
  }

  .crop {
    max-width: 100%;
    max-height: 6rem;
    align-self: flex-start;
    border: 1px solid var(--gw-color-border-normal);
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: var(--gw-space-2);
    align-items: center;
    justify-content: flex-end;
  }

  .count {
    margin-inline-end: auto;
    font-weight: var(--gw-font-weight-strong);
  }

  /* Too narrow for one row: the count takes its own, never one button */
  @container (max-width: 23rem) {
    .count {
      flex-basis: 100%;
    }
  }

  .message {
    margin: 0;
    font-size: var(--gw-font-size-s);
  }

  gw-button {
    --gw-button-scale: var(--gw-annotation-bar-button-scale, 1);
    max-width: 100%;
  }

  /* Stepping is mirrored with the page */
  :host(:dir(rtl)) :is(.previous, .next)::part(icon) {
    scale: -1 1;
  }
`;

/**
 * The comments on what's shown: how many aren't sent, Previous and Next to
 * jump between them, Show and Hide for the list, and one Send for them all.
 * It sticks to the bottom of what scrolls, above a phone's safe area, so put
 * it last there: it takes its own room and never covers the end. With no
 * comments it's not shown.
 *
 * Set `comments`, answer `annotation-go` by showing that comment and
 * `annotation-send` by sending. It announces what was sent, and what couldn't
 * be, from the states the comments come back with.
 *
 * @element gw-annotation-bar
 * @summary How many comments aren't sent, their list and one Send.
 *
 * @attr {boolean} open - The list is shown.
 * @attr {boolean} sending - A send is under way, which Send shows.
 * @attr {boolean} unavailable - Comments can't be kept by the browser, which it says.
 * @attr {string} label - The bar's name. Defaults to `Comments`.
 * @attr {string} unsent-label - Defaults to `{count} not sent`.
 * @attr {string} sent-label - The count once all are sent, and what's announced. Defaults to `{count} sent`.
 * @attr {string} previous-label - Defaults to `Previous comment`.
 * @attr {string} next-label - Defaults to `Next comment`.
 * @attr {string} show-label - Defaults to `Show`.
 * @attr {string} hide-label - Defaults to `Hide`.
 * @attr {string} send-label - Defaults to `Send {count}`.
 * @attr {string} failed-label - Said when a send fails. Defaults to `Couldn't send. Your comments are kept: press Send to try again.`.
 * @attr {string} unavailable-label - Said with `unavailable`. Defaults to `This browser isn't keeping comments. They're lost if you leave the page.`.
 * @attr {string} unplaced-label - Said of one that couldn't be placed. Defaults to `Couldn't place`.
 * @attr {string} thumbs-label - Said of one with a thumbs up. Defaults to `Thumbs up`.
 * @attr {string} crop-label - A crop's alternative text. Defaults to `The part you marked`.
 * @attr {string} comment-draft-label - Added to a draft's row for a screen reader, as its mark's name says it. Defaults to `not sent`.
 * @attr {string} comment-sending-label - Added while it's sending. Defaults to `sending`.
 * @attr {string} comment-sent-label - Added once sent. Defaults to `sent`.
 * @attr {string} comment-failed-label - Added when it couldn't send. Defaults to `couldn't send`.
 *
 * @csspart bar - The bar.
 * @csspart list - The list.
 * @csspart item - A comment's button in the list.
 * @csspart mark - Its number, a `gw-annotation-mark`.
 * @csspart where - What it's on.
 * @csspart text - What was said.
 * @csspart crop - The crop of one that couldn't be placed.
 * @csspart message - The line saying a send failed or storage was refused.
 * @csspart controls - The row of count and buttons.
 * @csspart count - The count.
 * @csspart previous - A `gw-button`.
 * @csspart next - A `gw-button`.
 * @csspart toggle - Show and Hide, a `gw-button`.
 * @csspart send - A `gw-button`.
 *
 * @cssprop --gw-annotation-bar-background - Its surface. Defaults to `--gw-color-surface-overlay`.
 * @cssprop --gw-annotation-bar-button-scale - Scales its buttons, around 1 for medium. Defaults to `1`.
 * @cssprop --gw-annotation-bar-z - Its stacking order. Defaults to `1`.
 * @cssprop --gw-annotation-list-max-height - The tallest the list grows before it scrolls. Defaults to `40dvh`.
 *
 * @fires {CustomEvent<{ id: string }>} annotation-go - A comment was picked, in the list or by Previous or Next.
 * @fires {Event} annotation-send - Send was pressed.
 */
export class GwAnnotationBar extends GwElement {
  static override properties = {
    comments: { attribute: false },
    unplaced: { attribute: false },
    crops: { attribute: false },
    open: { type: "boolean", reflect: true },
    sending: { type: "boolean", reflect: true },
    unavailable: { type: "boolean", reflect: true },
    label: {},
    unsentLabel: { attribute: "unsent-label" },
    sentLabel: { attribute: "sent-label" },
    previousLabel: { attribute: "previous-label" },
    nextLabel: { attribute: "next-label" },
    showLabel: { attribute: "show-label" },
    hideLabel: { attribute: "hide-label" },
    sendLabel: { attribute: "send-label" },
    failedLabel: { attribute: "failed-label" },
    unavailableLabel: { attribute: "unavailable-label" },
    unplacedLabel: { attribute: "unplaced-label" },
    thumbsLabel: { attribute: "thumbs-label" },
    cropLabel: { attribute: "crop-label" },
    commentDraftLabel: { attribute: "comment-draft-label" },
    commentSendingLabel: { attribute: "comment-sending-label" },
    commentSentLabel: { attribute: "comment-sent-label" },
    commentFailedLabel: { attribute: "comment-failed-label" },
  } as const;

  static override styles = [base, styles];

  /** The comments, in order. */
  declare comments: readonly Comment[];
  /** The ids of those that couldn't be placed. */
  declare unplaced: ReadonlySet<string>;
  /** The crops of those that couldn't be placed, by id. */
  declare crops: ReadonlyMap<string, Blob>;
  declare open: boolean;
  declare sending: boolean;
  declare unavailable: boolean;
  declare label: string;
  declare unsentLabel: string;
  declare sentLabel: string;
  declare previousLabel: string;
  declare nextLabel: string;
  declare showLabel: string;
  declare hideLabel: string;
  declare sendLabel: string;
  declare failedLabel: string;
  declare unavailableLabel: string;
  declare unplacedLabel: string;
  declare thumbsLabel: string;
  declare cropLabel: string;
  declare commentDraftLabel: string;
  declare commentSendingLabel: string;
  declare commentSentLabel: string;
  declare commentFailedLabel: string;

  readonly #list = h("ol", { part: "list", id: "list" });

  readonly #message = h("p", { class: "message", part: "message" });

  readonly #count = h("span", { class: "count", part: "count" });

  readonly #previous = h("gw-button", {
    class: "previous",
    part: "previous",
    appearance: "plain",
    variant: "neutral",
    icon: previousIcon,
    labels: "hide",
  });

  readonly #next = h("gw-button", {
    class: "next",
    part: "next",
    appearance: "plain",
    variant: "neutral",
    icon: nextIcon,
    labels: "hide",
  });

  readonly #toggle = h("gw-button", {
    part: "toggle",
    appearance: "outlined",
    variant: "neutral",
  });

  readonly #send = h("gw-button", { part: "send" });

  readonly #status = h("div", {
    class: "gw-visually-hidden",
    role: "status",
  });

  #current = "";

  readonly #states = new Map<string, CommentState>();

  readonly #urls = new Map<Blob, string>();

  constructor() {
    super();
    this.comments = [];
    this.unplaced = new Set();
    this.crops = new Map();
    this.open = false;
    this.sending = false;
    this.unavailable = false;
    this.label = "Comments";
    this.unsentLabel = "{count} not sent";
    this.sentLabel = "{count} sent";
    this.previousLabel = "Previous comment";
    this.nextLabel = "Next comment";
    this.showLabel = "Show";
    this.hideLabel = "Hide";
    this.sendLabel = "Send {count}";
    this.failedLabel =
      "Couldn't send. Your comments are kept: press Send to try again.";
    this.unavailableLabel =
      "This browser isn't keeping comments. They're lost if you leave the page.";
    this.unplacedLabel = "Couldn't place";
    this.thumbsLabel = "Thumbs up";
    this.cropLabel = "The part you marked";
    this.commentDraftLabel = "not sent";
    this.commentSendingLabel = "sending";
    this.commentSentLabel = "sent";
    this.commentFailedLabel = "couldn't send";
  }

  protected override create(root: ShadowRoot | HTMLElement) {
    this.#previous.addEventListener("click", () => {
      this.#step(-1);
    });

    this.#next.addEventListener("click", () => {
      this.#step(1);
    });

    this.#toggle.addEventListener("click", () => {
      this.open = !this.open;
    });

    this.#send.addEventListener("click", () => {
      if (this.sending) return;

      this.dispatchEvent(
        new Event("annotation-send", { bubbles: true, composed: true }),
      );
    });

    root.append(
      h(
        "section",
        { class: "bar", part: "bar" },
        this.#list,
        this.#message,
        h(
          "div",
          { class: "controls", part: "controls" },
          this.#count,
          this.#previous,
          this.#next,
          this.#toggle,
          this.#send,
        ),
      ),
      this.#status,
    );
  }

  protected override update(changed: ReadonlySet<string>) {
    const comments = this.comments;
    const unsent = comments.filter(({ state }) => state !== "sent").length;
    const failed = comments.some(({ state }) => state === "failed");
    const sent = comments.length - unsent;

    const count = (label: string, number: number) =>
      label.replace("{count}", String(number));

    this.toggleAttribute("empty", comments.length === 0);
    setAttribute(
      this.renderRoot.querySelector("section") ?? this,
      "aria-label",
      this.label,
    );
    this.#count.textContent =
      unsent > 0
        ? count(this.unsentLabel, unsent)
        : count(this.sentLabel, sent);
    this.#previous.textContent = this.previousLabel;
    this.#next.textContent = this.nextLabel;
    this.#previous.disabled = comments.length === 0;
    this.#next.disabled = comments.length === 0;
    this.#toggle.textContent = this.open ? this.hideLabel : this.showLabel;
    this.#toggle.setAttribute("aria-expanded", String(this.open));
    this.#send.textContent = count(this.sendLabel, unsent);
    this.#send.hidden = unsent === 0;
    this.#send.loading = this.sending;

    const message = [
      failed && !this.sending ? this.failedLabel : "",
      this.unavailable ? this.unavailableLabel : "",
    ]
      .filter((line) => line !== "")
      .join(" ");

    this.#message.textContent = message;
    this.#message.hidden = message === "";

    if (changed.has("comments")) this.#announce();

    this.#list.hidden = !this.open;
    this.#draw();
  }

  override disconnectedCallback() {
    for (const url of this.#urls.values()) URL.revokeObjectURL(url);

    this.#urls.clear();
  }

  // Says how a send went, from what moved on since last time
  #announce() {
    let sent = 0;
    let failed = false;

    for (const { id, state } of this.comments) {
      const before = this.#states.get(id);

      if (before === "sending" && state === "sent") sent += 1;

      if (before === "sending" && state === "failed") failed = true;

      this.#states.set(id, state);
    }

    if (sent > 0) {
      this.#status.textContent = this.sentLabel.replace(
        "{count}",
        String(sent),
      );
    } else if (failed) {
      this.#status.textContent = this.failedLabel;
    }
  }

  #draw() {
    const kept = new Set<Blob>();
    const root = this.shadowRoot;
    const focused = root?.activeElement?.getAttribute("data-id");

    // The mark's own words for a state, in the mark's name
    const states: Readonly<Record<CommentState, string>> = {
      draft: this.commentDraftLabel,
      sending: this.commentSendingLabel,
      sent: this.commentSentLabel,
      failed: this.commentFailedLabel,
    };

    this.#list.replaceChildren(
      ...(this.open ? this.comments : []).map((comment) => {
        const unplaced = this.unplaced.has(comment.id);
        const crop = unplaced ? this.crops.get(comment.id) : undefined;
        const state: MarkState = unplaced ? "unplaced" : comment.state;
        let url = "";

        if (crop !== undefined) {
          url = this.#urls.get(crop) ?? URL.createObjectURL(crop);
          this.#urls.set(crop, url);
          kept.add(crop);
        }

        const mark = h("gw-annotation-mark", {
          part: "mark",
          number: comment.number,
          state,
          decorative: true,
        });

        const button = h(
          "button",
          {
            type: "button",
            class: "item",
            part: "item",
            "data-id": comment.id,
            "aria-current": comment.id === this.#current ? "true" : null,
          },
          mark,
          h(
            "span",
            { class: "words" },
            h(
              "span",
              { class: "where", part: "where" },
              // The mark says nothing, so the row says its number and state
              h("span", { class: "gw-visually-hidden" }, `${comment.number}. `),
              [
                comment.where,
                unplaced ? this.unplacedLabel : "",
                comment.thumbsUp ? this.thumbsLabel : "",
              ]
                .filter((part) => part !== "")
                .join(" · "),
              // One that couldn't be placed already says so to everyone
              !unplaced &&
                h(
                  "span",
                  { class: "gw-visually-hidden" },
                  `, ${states[comment.state]}`,
                ),
            ),
            h("span", { class: "text", part: "text" }, comment.text),
            url !== "" &&
              h("img", {
                class: "crop",
                part: "crop",
                src: url,
                alt: this.cropLabel,
              }),
          ),
        );

        button.addEventListener("click", () => {
          this.#go(comment.id);
        });

        return h("li", {}, button);
      }),
    );

    for (const [blob, url] of this.#urls) {
      if (kept.has(blob)) continue;

      URL.revokeObjectURL(url);
      this.#urls.delete(blob);
    }

    if (focused !== undefined && focused !== null) {
      const again = this.#list.querySelector(
        `[data-id="${CSS.escape(focused)}"]`,
      );

      if (again instanceof HTMLElement) again.focus();
    }
  }

  #step(by: -1 | 1) {
    const { comments } = this;
    const at = comments.findIndex(({ id }) => id === this.#current);

    const next =
      at === -1
        ? by === 1
          ? 0
          : comments.length - 1
        : (at + by + comments.length) % comments.length;

    const comment = comments[next];

    if (comment !== undefined) this.#go(comment.id);
  }

  #go(id: string) {
    this.#current = id;
    this.requestUpdate("current");
    this.dispatchEvent(
      new CustomEvent("annotation-go", {
        detail: { id },
        bubbles: true,
        composed: true,
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-annotation-bar": GwAnnotationBar;
  }
}
