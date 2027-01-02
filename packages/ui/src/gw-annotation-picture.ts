/**
 * `gw-annotation-picture`: boxes on a picture that take comments, over an
 * `<img>` it wraps or over a `gw-image-viewer`'s picture. Docs:
 * https://groundwork.timmo.dev/components/annotations
 *
 * @module
 */
import {
  boxAround,
  boxBetween,
  paintedIn,
  pointOnPicture,
  samePicture,
} from "./annotation-box.js";
import type { Rect } from "./annotation-box.js";
import { pictureName, pictureOf } from "./annotation-picture.js";
import { Words, wordsStyles } from "./annotation-words.js";
import type { Drawn, Said, WordsMode } from "./annotation-words.js";
import type { Box, Comment, Picture } from "./annotation.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-annotation-mark.js";
import type { GwAnnotationMark } from "./gw-annotation-mark.js";
import type {} from "./gw-button.js";
import type { PicturePress } from "./gw-image-viewer.js";
import { base } from "./styles.js";

/** A box asked for a comment, in `annotation-start`. */
export interface StartDetail {
  readonly box: Box;
  /** What was typed to start it. */
  readonly text: string;
}

/** A comment's box moved or resized, in `annotation-box`. */
export interface BoxDetail {
  readonly id: string;
  readonly box: Box;
}

type Corner = "nw" | "ne" | "sw" | "se";

const corners: readonly Corner[] = ["nw", "ne", "sw", "se"];

// How far a pointer moves before it's a drag rather than a press
const slack = 4;

// A keyboard's move or resize, as a share of the picture
const step = 0.02;

// The least a box is on screen, so its handles can be told apart
const least = 24;

// A default box is at least this across on screen
const roomy = 96;

// How wide it is, in rem, before words go beside the picture
const columnFrom = 38;

// Where the words over a viewer's picture are too many for a phone, as the
// card takes a sheet
const notPhone = "(min-width: 600px) and (min-height: 500px)";

// The attributes passed on to each mark, by the mark's own names
/** The viewer's own zoom keys, which don't start a comment over its picture. */
const viewerZoomKeys = "zZ+=-_0";

const composed = <Detail>(name: string, detail: Detail) =>
  new CustomEvent<Detail>(name, { detail, bubbles: true, composed: true });

const markLabels = [
  ["comment-label", "label"],
  ["draft-label", "draft-label"],
  ["sending-label", "sending-label"],
  ["sent-label", "sent-label"],
  ["failed-label", "failed-label"],
  ["unplaced-label", "unplaced-label"],
] as const;

const styles = css`
  :host {
    display: block;
    position: relative;
    -webkit-tap-highlight-color: transparent;
  }

  /* Over a viewer's picture, which keeps every press the boxes don't take */
  :host([slot="layer"]) {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 1;
  }

  /* Room for the column of words, which a page's reset mustn't take away */
  :host([data-side]) {
    box-sizing: border-box;
    padding-inline-end: calc(
      var(--gw-annotation-picture-words-width, 16rem) + 1rem
    ) !important;
  }

  ::slotted(img) {
    display: block;
    max-width: 100%;
    border-radius: var(--gw-annotation-picture-radius, 0.5rem);
  }

  /* A handle's hit area at the picture's edge never scrolls the page. The
     margin is a plain length, as Chrome drops a calc(), which spacing tokens
     are */
  .layer {
    position: absolute;
    inset: 0;
    overflow: clip;
    overflow-clip-margin: 1rem;
    pointer-events: none;
    direction: ltr;
  }

  .target,
  .box,
  .handle,
  .mark,
  .here {
    position: absolute;
  }

  .target {
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: transparent;
    font-size: 0;
    pointer-events: none;
  }

  .target:focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: calc(-1 * var(--gw-focus-width));
  }

  .box,
  .handle {
    --color: var(
      --gw-annotation-picture-line,
      var(--gw-annotation-color, #3f62ae)
    );
    --edge: var(--gw-annotation-picture-edge, #fff);
    /* A dark blue rim, which reads as part of the line */
    --halo: var(--gw-annotation-picture-halo, rgb(12 26 72 / 0.65));
  }

  /* The color with a thin light edge and a thin dark one: one of the three is
     seen on any picture. Presses go through to the picture, so its menu and long
     press stay the picture's */
  .box {
    box-sizing: border-box;
    border: 2px solid var(--color);
    border-radius: var(--gw-annotation-picture-radius, 0.5rem);
    /* Light inside the line and dark outside it, so on a light picture only the
       color and a shadow show */
    box-shadow:
      inset 0 0 0 1px var(--edge),
      0 0 0 1px var(--halo);
    scroll-margin-block: var(--gw-space-8) 6rem;
  }

  /* The open one stands out by its weight, leaving the picture's colors alone */
  .box[data-open],
  .box[data-lit] {
    z-index: 1;
    border-width: 3px;
  }

  .layer:has(.box[data-open]:not([hidden])) .box:not([data-open]) {
    border-width: 1.5px;
  }

  .handle {
    --size: var(--gw-annotation-picture-handle-size, 0.875rem);
    z-index: 2;
    box-sizing: border-box;
    width: var(--size);
    height: var(--size);
    margin: calc(var(--size) / -2);
    border: 2px solid var(--color);
    border-radius: 50%;
    background: var(--edge);
    box-shadow: 0 0 0 1px var(--halo);
    pointer-events: auto;
    touch-action: none;
  }

  /* The hit area reaches the theme's least, without growing the look */
  .handle::after {
    content: "";
    position: absolute;
    inset: min(-4px, (100% - var(--gw-target-min, 0px)) / 2);
    translate: var(--shift-x, 0) var(--shift-y, 0);
  }

  .handle[data-corner="nw"],
  .handle[data-corner="se"] {
    cursor: nwse-resize;
  }

  .handle[data-corner="ne"],
  .handle[data-corner="sw"] {
    cursor: nesw-resize;
  }

  .mark {
    z-index: 3;
    margin: calc(var(--gw-annotation-mark-size, 1.5rem) / -2);
    pointer-events: auto;
    scroll-margin-block: var(--gw-space-8) 6rem;
  }

  .mark[data-active] {
    z-index: 4;
  }

  .mark:hover,
  .mark:focus-within {
    z-index: 5;
  }

  .mark[data-movable] {
    touch-action: none;
  }

  /* Where its words are the stop, the mark is only for a pointer, and keeps
     its hit area */
  .mark[decorative]::part(badge) {
    cursor: pointer;
  }

  .mark[decorative]::part(badge)::after {
    content: "";
    position: absolute;
    inset: min(0px, (100% - var(--gw-target-min, 0px)) / 2);
  }

  .here {
    z-index: 6;
    pointer-events: auto;
    --gw-button-scale: var(--gw-annotation-picture-button-scale, 1);
    white-space: nowrap;
  }

  .status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    /* Shadows are dropped here, so an outline takes the light edge's place */
    .box {
      border-color: CanvasText;
      outline: 1px solid Canvas;
    }

    .handle {
      forced-color-adjust: none;
      border-color: CanvasText;
      background: Highlight;
    }
  }
`;

const editable = (comment: Comment) =>
  comment.state === "draft" || comment.state === "failed";

// Where a badge can go, in badge widths from its box's corner, towards the
// box's middle and down: beside the corner first, then each ring further out,
// nearest first
function* spotsAround(rings: number) {
  yield* [
    [0, 0],
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
    [2, 0],
    [0, 2],
    [3, 0],
  ] as const;

  for (let ring = 1; ring <= rings; ring++) {
    const steps = Array.from({ length: ring * 2 + 1 }, (_, i) => i - ring);

    yield* steps
      .flatMap((across) => steps.map((down) => [across, down] as const))
      .filter(
        ([across, down]) => Math.max(Math.abs(across), Math.abs(down)) === ring,
      )
      .toSorted((a, b) => Math.hypot(...a) - Math.hypot(...b));
  }
}

const sourceOf = (image: HTMLImageElement) =>
  `${image.currentSrc} ${image.src}`;

const clamp = (value: number, from: number, to: number) =>
  Math.min(to, Math.max(from, value));

/**
 * A picture that takes comments. A mouse drags a box, or clicks one into
 * place and presses Comment here; a finger taps, while a swipe still scrolls.
 * From the keyboard, Enter places a box, the arrows move it, Shift with them
 * sizes it, typing or Enter writes the comment and Esc drops it. A box keeps
 * its handles after its mark is pressed, and moves and resizes until it's
 * sent.
 *
 * What each comment says shows with it: in a column beside the picture, level
 * with the boxes, from 38rem wide, and in a numbered list under a narrower
 * one. Each comment's words are then its one stop for the keyboard and a
 * screen reader. Room for the column is made once a comment is written, never
 * while a box is drawn or a card is open, and taken back with the last one.
 * Over a viewer's picture they're bubbles by the numbers, and on a phone only
 * the selected one's.
 *
 * Put the `<img>` inside it. In a `gw-image-viewer`, put it empty in the
 * `layer` slot, and it follows the picture through zoom and pan. It draws the
 * comments it's given and says what someone asked for; `pictureAnnotations`,
 * from `annotation-picture-session.js`, joins it to a store, card and bar.
 *
 * @element gw-annotation-picture
 * @summary A picture that takes comments on boxes.
 *
 * @attr {boolean} disabled - No boxes or marks, and the picture behaves as if it weren't here.
 * @attr {string} name - The picture's name. Defaults to its file name, or its name in a viewer.
 * @attr {string} target-label - The keyboard and screen reader's button for a new box, with `{name}`. Defaults to `Mark a spot on {name}`.
 * @attr {string} here-label - The button under a new box. Defaults to `Comment here`.
 * @attr {string} where-label - What a comment is on, with `{name}`. Defaults to `Box on {name}`.
 * @attr {string} position-label - Where a box is, with `{left}`, `{top}`, `{width}` and `{height}` in percent.
 * @attr {string} placed-label - Announced for a new box, with `{position}`.
 * @attr {string} moved-label - Announced after a move, with `{position}`.
 * @attr {string} dropped-label - Announced when a new box is dropped. Defaults to `Box removed`.
 * @attr {string} comment-label - Each mark's `label`.
 * @attr {string} draft-label - Each mark's `draft-label`.
 * @attr {string} sending-label - Each mark's `sending-label`.
 * @attr {string} sent-label - Each mark's `sent-label`.
 * @attr {string} failed-label - Each mark's `failed-label`.
 * @attr {string} unplaced-label - Each mark's `unplaced-label`.
 * @attr {string} thumbs-up-label - The words of a thumbs up with none. Defaults to `Thumbs up`.
 * @attr {string} empty-label - The words of a comment with nothing in it. Defaults to `No words yet`.
 * @attr {string} list-label - The name of the list of words, with `{name}`. Defaults to `Comments on {name}`.
 *
 * @slot - The `<img>`. Empty in a viewer.
 *
 * @csspart layer - What's drawn over the picture.
 * @csspart target - The keyboard's button for a new box, around the picture.
 * @csspart box - A marked box.
 * @csspart handle - A corner handle.
 * @csspart mark - A comment's `gw-annotation-mark`.
 * @csspart here - The Comment here `gw-button`.
 * @csspart words - The list of what comments say.
 * @csspart word - One comment's words, as a button.
 * @csspart word-text - What it says.
 * @csspart word-state - Sending, sent, couldn't send or couldn't place.
 *
 * @cssprop --gw-annotation-color - The color of boxes and marks. Defaults to `#3f62ae` in every theme.
 * @cssprop --gw-annotation-picture-line - A box's line and a handle's ring. Defaults to `--gw-annotation-color`.
 * @cssprop --gw-annotation-picture-edge - The light edge beside a box's line, and a handle's fill. Defaults to `#fff`.
 * @cssprop --gw-annotation-picture-halo - The dark edge around them. Defaults to `rgb(12 26 72 / 0.65)`.
 * @cssprop --gw-annotation-picture-radius - The corners of the `<img>` and of a box. Defaults to `0.5rem`.
 * @cssprop --gw-annotation-picture-handle-size - A handle's size. Defaults to `0.875rem`.
 * @cssprop --gw-annotation-picture-button-scale - Scales Comment here. Defaults to `1`.
 * @cssprop --gw-annotation-picture-words-width - The column of words' width. Defaults to `16rem`.
 *
 * @fires {CustomEvent<{ box: import("./annotation.js").Box, text: string }>} annotation-start - A new comment was asked for on `box`.
 * @fires {CustomEvent<{ text: string }>} annotation-typed - More was typed before the comment's field took the cursor.
 * @fires {CustomEvent<{ id: string }>} annotation-open - A mark was pressed.
 * @fires {CustomEvent<{ id: string, box: import("./annotation.js").Box }>} annotation-box - A comment's box was moved or resized.
 * @fires {Event} annotation-load - The picture showing was read, so `picture` says which it is.
 * @fires {CustomEvent<{ index: number }>} gw-image-show - A comment on another of a viewer's pictures was asked for.
 */
export class GwAnnotationPicture extends GwElement {
  static override properties = {
    comments: { attribute: false },
    disabled: { type: "boolean", reflect: true },
    name: {},
    targetLabel: { attribute: "target-label" },
    hereLabel: { attribute: "here-label" },
    whereLabel: { attribute: "where-label" },
    positionLabel: { attribute: "position-label" },
    placedLabel: { attribute: "placed-label" },
    movedLabel: { attribute: "moved-label" },
    droppedLabel: { attribute: "dropped-label" },
    commentLabel: { attribute: "comment-label" },
    draftLabel: { attribute: "draft-label" },
    sendingLabel: { attribute: "sending-label" },
    sentLabel: { attribute: "sent-label" },
    failedLabel: { attribute: "failed-label" },
    unplacedLabel: { attribute: "unplaced-label" },
    thumbsUpLabel: { attribute: "thumbs-up-label" },
    emptyLabel: { attribute: "empty-label" },
    listLabel: { attribute: "list-label" },
    unplaced: { attribute: false },
    editing: { attribute: false },
  } as const;

  static override styles = [base, styles, wordsStyles];

  /** The comments to draw, those on other pictures left out by their hash. */
  declare comments: readonly Comment[];
  /** Those with no picture to go on, listed here after the others. */
  declare unplaced: ReadonlySet<string>;
  /** The comment whose card is open, or `""`. */
  declare editing: string;
  declare unplacedLabel: string | null;
  declare thumbsUpLabel: string;
  declare emptyLabel: string;
  declare listLabel: string;
  declare disabled: boolean;
  declare name: string;
  declare targetLabel: string;
  declare hereLabel: string;
  declare whereLabel: string;
  declare positionLabel: string;
  declare placedLabel: string;
  declare movedLabel: string;
  declare droppedLabel: string;
  declare commentLabel: string | null;
  declare draftLabel: string | null;
  declare sendingLabel: string | null;
  declare sentLabel: string | null;
  declare failedLabel: string | null;

  readonly #slot = h("slot", {});

  readonly #target = h("button", {
    type: "button",
    class: "target",
    part: "target",
  });

  readonly #words = new Words({
    open: (id) => {
      this.#activate(id);
      this.dispatchEvent(composed("annotation-open", { id }));
    },
    focus: (id) => {
      this.#activate(id);
    },
    light: (id) => {
      this.#light(id);
    },
  });

  /** The comment pointed at or in focus. */
  #lit = "";

  /** Whether there's a column, and whether it was wide enough for one. */
  #side = false;
  #wide = false;

  /** Held while these are true, so the picture doesn't move under someone. */
  #pressing = false;
  #starting = false;

  /** Whether the column made it taller than its picture. */
  #grown = false;

  /** Where marks and handles can go: off the words. */
  #bounds = { left: 0, right: 0, bottom: 0 };

  /** A layout waiting for the next frame, after a resize. */
  #resizing = 0;
  // The address the picture was read from
  #source = "";

  readonly #here = h("gw-button", { class: "here", part: "here" });

  readonly #status = h("p", { class: "status", role: "status" });

  readonly #handles = corners.map((corner) =>
    h("span", {
      class: "handle",
      part: "handle",
      "data-corner": corner,
      // Where a viewer's swipe leaves a finger's drag alone
      "data-movable": true,
      "aria-hidden": "true",
    }),
  );

  readonly #layer = h(
    "div",
    { class: "layer", part: "layer" },
    this.#target,
    ...this.#handles,
    this.#here,
    this.#status,
  );

  readonly #boxes = new Map<string, HTMLElement>();
  readonly #marks = new Map<string, GwAnnotationMark>();

  /** A box placed but not yet asked for a comment. */
  #pending: Box | undefined;
  readonly #pendingBox = h("div", {
    class: "box",
    part: "box",
    "data-open": true,
    "aria-hidden": "true",
  });

  /** The comment whose box has the handles. */
  #active = "";

  /** Given by a viewer, rather than found in the slot. */
  #given: HTMLImageElement | undefined;
  #image: HTMLImageElement | undefined;
  #picture: Picture | undefined;
  #others: readonly { src: string; name?: string }[] = [];
  #watching: AbortController | undefined;
  #observers: (MutationObserver | ResizeObserver)[] = [];
  /** What last pressed the picture: a click doesn't say in every browser. */
  #pointer = "";

  /** A long press's menu opened, so letting go isn't a tap. */
  #menu = false;

  /** Keys pressed after starting a comment, before its field has them. */
  #typed: string | undefined;

  /** Whether a box is held now, and whether it went anywhere. */
  #moving = false;
  #dragged = false;

  constructor() {
    super();
    this.comments = [];
    this.disabled = false;
    this.name = "";
    this.targetLabel = "Mark a spot on {name}";
    this.hereLabel = "Comment here";
    this.whereLabel = "Box on {name}";
    this.positionLabel =
      "{left}% from the left, {top}% from the top, {width}% wide, {height}% tall";
    this.placedLabel =
      "Box placed, {position}. Arrows move it, Shift with arrows sizes it. Type or press Enter to comment, Escape to drop it.";
    this.movedLabel = "Moved: {position}";
    this.droppedLabel = "Box removed";
    this.commentLabel = null;
    this.draftLabel = null;
    this.sendingLabel = null;
    this.sentLabel = null;
    this.failedLabel = null;
    this.unplacedLabel = null;
    this.thumbsUpLabel = "Thumbs up";
    this.emptyLabel = "No words yet";
    this.listLabel = "Comments on {name}";
    this.unplaced = new Set();
    this.editing = "";
  }

  /** The picture it's over. A viewer sets this; otherwise it's the `<img>` inside. */
  get image() {
    return this.#image;
  }

  set image(image: HTMLImageElement | undefined) {
    this.#given = image;
    this.#watch(image);
  }

  /** Every picture a viewer steps through, which it sets. */
  get pictures() {
    return this.#others;
  }

  set pictures(pictures: readonly { src: string; name?: string }[]) {
    this.#others = pictures;
  }

  /** Which picture shows, once its bytes are read. */
  get picture() {
    return this.#picture;
  }

  /** What a comment on this picture is on, in a few words. */
  get where() {
    return this.whereLabel.replace("{name}", this.#picture?.name ?? "");
  }

  /** Whether a comment was made on another picture the viewer has. */
  elsewhere(comment: Comment) {
    return this.#indexOf(comment) >= 0 && !this.#placed(comment);
  }

  /** Asks the viewer for the picture a comment is on, and waits for it. */
  async reveal(comment: Comment) {
    const index = this.#indexOf(comment);

    if (index < 0 || this.#placed(comment)) return;

    const loaded = new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer);
        this.removeEventListener("annotation-load", done);
        resolve();
      };

      // A picture that fails to load never says
      const timer = setTimeout(done, 5000);

      this.addEventListener("annotation-load", done);
    });

    this.dispatchEvent(composed("gw-image-show", { index }));
    await loaded;
    await this.updateComplete;
  }

  /** The drawn box of a comment shown here. */
  boxOf(id: string): HTMLElement | undefined {
    const box = this.#boxes.get(id);

    return box === undefined || box.hidden ? undefined : box;
  }

  /** The mark of a comment shown here. */
  markOf(id: string): HTMLElement | undefined {
    const mark = this.#marks.get(id);

    return mark === undefined || mark.hidden ? undefined : mark;
  }

  /**
   * A comment's words in the column beside the picture, which its card opens
   * over, or `undefined` with no column or no words yet.
   */
  wordsOf(id: string): HTMLElement | undefined {
    return this.#words.beside(id);
  }

  /**
   * What takes the focus for a comment here: its words, or where those don't
   * show, its mark.
   */
  stopOf(id: string): HTMLElement | undefined {
    return this.#words.stop(id) ?? this.markOf(id);
  }

  /** Focuses the button for a new box. */
  override focus(options?: FocusOptions) {
    this.#target.focus(options);
  }

  protected override create(root: ShadowRoot | HTMLElement) {
    root.append(this.#slot, this.#layer, this.#words.element);

    this.#slot.addEventListener("slotchange", () => {
      if (this.#given === undefined) this.#watch(this.#slotted());
    });

    this.#target.addEventListener("click", () => {
      if (this.#pending === undefined) this.#place({ x: 0.5, y: 0.5 });
      else this.#start();
    });

    this.#here.addEventListener("click", () => {
      this.#start();
    });

    this.addEventListener("keydown", this.#onKeydown);
    this.addEventListener("focusout", () => {
      const text = this.#typed;

      this.#typed = undefined;

      if (text) this.dispatchEvent(composed("annotation-typed", { text }));
    });
    this.addEventListener("gw-image-press", this.#onPress);

    for (const handle of this.#handles) {
      const corner = corners.find((each) => each === handle.dataset["corner"]);

      this.#draggable(handle, () => corner);
    }
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#watch(this.#given ?? this.#slotted());
  }

  override disconnectedCallback() {
    this.#unwatch();
  }

  protected override update(changed: ReadonlySet<string>) {
    if (changed.has("comments") || changed.has("editing")) {
      this.#starting = false;
    }

    if (changed.has("name") && this.#image !== undefined) {
      void this.#read(this.#image);
    }

    if (changed.has("disabled")) {
      if (this.disabled) this.#pending = undefined;

      if (this.#image !== undefined) {
        this.#image.style.cursor = this.disabled ? "" : "crosshair";
      }
    }

    this.#layout();
  }

  #slotted() {
    const image = this.#slot
      .assignedElements({ flatten: true })
      .map((element) =>
        element instanceof HTMLImageElement
          ? element
          : element.querySelector("img"),
      )
      .find((element) => element !== null);

    return image ?? undefined;
  }

  #unwatch() {
    this.#watching?.abort();

    for (const observer of this.#observers) observer.disconnect();

    this.#observers = [];
    cancelAnimationFrame(this.#resizing);
    this.#resizing = 0;
    // A press or drag cut off here never ends
    this.#pressing = false;
    this.#starting = false;
    this.#moving = false;

    if (this.#image !== undefined) this.#image.style.cursor = "";

    this.#image = undefined;
  }

  #watch(image: HTMLImageElement | undefined) {
    if (!this.isConnected || image === this.#image) return;

    this.#unwatch();
    this.#image = image;
    this.#picture = undefined;
    this.#pending = undefined;
    this.#active = "";

    if (image === undefined) {
      this.requestUpdate();

      return;
    }

    const watching = new AbortController();
    const { signal } = watching;

    this.#watching = watching;

    image.addEventListener("load", () => void this.#read(image), { signal });
    image.addEventListener("pointerdown", this.#onPointerDown, { signal });
    image.addEventListener("pointermove", this.#onHover, { signal });
    image.addEventListener("click", this.#onClick, { signal });
    image.addEventListener(
      "contextmenu",
      () => {
        this.#menu = true;
      },
      { signal },
    );
    // A finger that starts on the box with the handles moves it: no swipe,
    // and no scroll
    image.addEventListener(
      "touchstart",
      (event) => {
        const [touch] = event.touches;

        if (
          event.touches.length === 1 &&
          touch !== undefined &&
          this.#movableAt(touch.clientX, touch.clientY) !== undefined
        ) {
          event.stopPropagation();
        }
      },
      { signal, passive: true },
    );
    image.addEventListener(
      "touchmove",
      (event) => {
        if (this.#moving && event.touches.length === 1) event.preventDefault();
      },
      { signal, passive: false },
    );

    const layout = () => {
      this.#layout();
    };

    // Making room for the words resizes what's watched, which a frame later is
    // no loop
    const later = () => {
      cancelAnimationFrame(this.#resizing);
      this.#resizing = requestAnimationFrame(layout);
    };

    // A zoom or pan only changes the picture's style
    const styled = new MutationObserver(layout);
    const sized = new ResizeObserver(later);

    styled.observe(image, { attributeFilter: ["style", "class"] });
    sized.observe(image);
    sized.observe(this);
    this.#observers = [styled, sized];
    window.addEventListener("resize", layout, { signal });
    // A font that arrives changes how tall the words are
    void document.fonts.ready.then(() => {
      if (!signal.aborted) layout();
    });

    const released = () => {
      if (!this.#pressing) return;

      // After the click, which marks a spot where the picture is now
      requestAnimationFrame(() => {
        this.#pressing = false;
        this.#layout();
      });
    };

    window.addEventListener("pointerup", released, { signal });
    window.addEventListener("pointercancel", released, { signal });

    image.addEventListener(
      "pointerleave",
      () => {
        this.#light("");
      },
      { signal },
    );

    if (image.complete) void this.#read(image);
  }

  async #read(image: HTMLImageElement) {
    if (image.naturalWidth === 0) return;

    const name = this.name || (this.#given === image ? image.alt : "");
    const source = sourceOf(image);
    const picture = await pictureOf(image, name || undefined);

    if (image !== this.#image) return;

    image.style.cursor = this.disabled ? "" : "crosshair";
    this.#picture = picture;
    this.#source = source;
    this.requestUpdate();
    await this.updateComplete;
    this.dispatchEvent(
      new Event("annotation-load", { bubbles: true, composed: true }),
    );
  }

  #placed(comment: Comment) {
    return (
      this.#picture !== undefined &&
      samePicture(comment.target.picture, this.#picture)
    );
  }

  // Whether its box can be changed: only on the picture showing now, not one
  // the `<img>` has moved on from while the next is still being read
  #changeable(comment: Comment | undefined): comment is Comment {
    const image = this.#image;

    return (
      comment !== undefined &&
      editable(comment) &&
      this.#placed(comment) &&
      image !== undefined &&
      sourceOf(image) === this.#source
    );
  }

  #comment(id: string | undefined) {
    return this.comments.find((each) => each.id === id);
  }

  #indexOf(comment: Comment) {
    return this.#others.findIndex(
      ({ src, name }) =>
        (name || pictureName(src)) === comment.target.picture.name,
    );
  }

  // Where the picture is painted, in this element's own pixels
  #painted(): Rect | undefined {
    const image = this.#image;

    if (image === undefined || this.disabled) return undefined;

    const host = this.getBoundingClientRect();
    const painted = paintedIn(image);

    if (painted.width === 0 || painted.height === 0) return undefined;

    // A surface that's scaled as it opens still lays out in its own pixels
    const scale = this.offsetWidth === 0 ? 1 : host.width / this.offsetWidth;

    return {
      x: (painted.x - host.x) / scale,
      y: (painted.y - host.y) / scale,
      width: painted.width / scale,
      height: painted.height / scale,
    };
  }

  // What's said, and the room it takes, before anything is placed on the picture
  #say() {
    const viewer = this.slot === "layer";

    const said: Said[] = this.comments.flatMap((comment) => {
      if (this.#placed(comment)) return { comment, state: comment.state };

      // A viewer's bubbles are by boxes, which one without a picture hasn't
      return !viewer && this.unplaced.has(comment.id)
        ? { comment, state: "unplaced" as const }
        : [];
    });

    const has = said.length > 0;
    const wide = !viewer && this.offsetWidth >= this.#columnFrom();

    const busy =
      this.editing !== "" ||
      this.#pending !== undefined ||
      this.#moving ||
      this.#pressing ||
      this.#starting;

    // Made or taken back only between one thing and the next, though a resize
    // doesn't wait
    const side = wide && (busy && this.#wide ? this.#side : has);

    this.#wide = wide;
    this.#side = side;
    this.toggleAttribute("data-side", side);

    const mode: WordsMode = viewer ? "bubble" : wide ? "beside" : "under";

    this.#words.fill(said, mode, wide ? side && has : has, {
      thumbsUp: this.thumbsUpLabel,
      empty: this.emptyLabel,
      list: this.listLabel.replace("{name}", this.#picture?.name ?? ""),
      marks: markLabels.map(
        ([own, theirs]) => [theirs, this.getAttribute(own)] as const,
      ),
    });

    return { mode, side };
  }

  #columnFrom() {
    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );

    return columnFrom * (rem || 16);
  }

  // Until the picture is read, room for the comments that go by its name, so
  // it loads at the size it stays
  #wait() {
    const name = this.name || pictureName(this.#image?.src ?? "");

    if (
      this.slot !== "layer" &&
      this.offsetWidth >= this.#columnFrom() &&
      this.comments.some((comment) => comment.target.picture.name === name)
    ) {
      this.#wide = true;
      this.#side = true;
      this.toggleAttribute("data-side", true);
    }

    return { mode: "under" as const, side: this.#side };
  }

  #unsay() {
    this.#wide = false;
    this.#side = false;
    this.removeAttribute("data-side");
    this.#words.fill([], "under", false, {
      thumbsUp: "",
      empty: "",
      list: "",
      marks: [],
    });
    this.#grow(0);
  }

  // A column taller than its picture makes the room, so nothing is cut off
  #grow(height: number) {
    if (height > 0) this.style.minHeight = `${height}px`;
    else if (this.#grown) this.style.minHeight = "";

    this.#grown = height > 0;
  }

  // Words pointed at or in focus light their box, and the other way round
  #light(id: string) {
    const focused = this.shadowRoot?.activeElement;

    // Leaving with the pointer doesn't put out what's in focus
    const lit = id || (focused ? (this.#words.idOf(focused) ?? "") : "") || "";

    if (this.#lit === lit) return;

    this.#lit = lit;

    // A viewer's bubbles come and go with it
    if (this.slot === "layer") this.#layout();
    else this.#paint();
  }

  #paint() {
    for (const [id, box] of this.#boxes) {
      box.toggleAttribute("data-lit", id === this.#lit);
    }

    this.#words.mark(this.#lit, this.editing);
  }

  // Keeps the focus on a comment as its stop changes between mark and words,
  // or its words move
  async #refocus(focused: Element) {
    const marked = [...this.#marks].find(([, each]) => each === focused)?.[0];
    const id = marked ?? this.#words.idOf(focused);

    if (id === undefined) return;

    const words = this.#words.stop(id);
    const next = words ?? this.#marks.get(id);

    if (next === undefined || this.shadowRoot?.activeElement === next) {
      if (next === focused || next === undefined) return;
    }

    // A mark that's a button again has to draw it first
    if (words === undefined) await this.#marks.get(id)?.updateComplete;

    next.focus({ preventScroll: true });
  }

  #layout() {
    const kept = new Set(this.comments.map(({ id }) => id));
    const focused = this.shadowRoot?.activeElement;

    for (const [id, mark] of this.#marks) {
      if (kept.has(id)) continue;

      mark.remove();
      this.#marks.delete(id);
      this.#boxes.get(id)?.remove();
      this.#boxes.delete(id);
    }

    if (this.disabled || this.#image === undefined) {
      this.#layer.hidden = true;
      this.#unsay();

      return;
    }

    // Said first, whether or not the picture has a size: a column can be what
    // leaves it none. One still being read keeps its words and their room
    const said = this.#picture === undefined ? this.#wait() : this.#say();

    // Measured after, as the column's room changes the picture's size
    const painted = this.#painted();

    this.#layer.hidden = painted === undefined;

    if (painted === undefined) return;

    const rtl = getComputedStyle(this).direction === "rtl";

    const gutter = said.side
      ? Number.parseFloat(getComputedStyle(this).paddingInlineEnd) || 0
      : 0;

    const list = this.#words.element;

    this.#bounds = {
      left: rtl ? gutter : 0,
      right: this.clientWidth - (rtl ? 0 : gutter),
      bottom:
        said.mode === "under" && this.#words.shown
          ? list.offsetTop -
            (Number.parseFloat(getComputedStyle(list).marginTop) || 0)
          : this.clientHeight,
    };

    const bounds = this.#bounds;

    const place = (element: HTMLElement, rect: Rect) => {
      element.style.left = `${rect.x}px`;
      element.style.top = `${rect.y}px`;
      element.style.width = `${rect.width}px`;
      element.style.height = `${rect.height}px`;
    };

    const within = (box: Box): Rect => ({
      x: painted.x + box.x * painted.width,
      y: painted.y + box.y * painted.height,
      width: box.width * painted.width,
      height: box.height * painted.height,
    });

    place(this.#target, painted);
    this.#target.textContent = this.targetLabel.replace(
      "{name}",
      this.#picture?.name ?? "",
    );

    const taken: { x: number; y: number }[] = [];
    const drawn: Drawn[] = [];
    let handled: { box: Box; marked: boolean } | undefined;

    for (const comment of this.comments) {
      const shown = this.#placed(comment);
      const { box, mark } = this.#drawn(comment);
      const active = shown && comment.id === this.#active;
      const movable = active && editable(comment);
      const rect = within(comment.target.box);

      box.hidden = !shown;
      mark.hidden = !shown;

      if (!shown) continue;

      place(box, rect);
      box.toggleAttribute("data-open", active && this.#pending === undefined);
      mark.toggleAttribute("data-active", active);
      mark.toggleAttribute("data-movable", movable);
      // Where its words show they're its one stop, and the mark is a pointer's
      mark.decorative = this.#words.stop(comment.id) !== undefined;

      const at = this.#badge(mark, rect, rtl, taken);

      mark.style.left = `${at.x}px`;
      mark.style.top = `${at.y}px`;
      drawn.push({ id: comment.id, rect, at });

      if (movable) handled = { box: comment.target.box, marked: true };
    }

    let tall = 0;

    if (said.mode === "bubble") {
      this.#words.bubbles(
        drawn,
        painted,
        this.#marks.values().next().value?.offsetWidth || 24,
        {
          lit: this.#lit,
          // A phone has room for the selected one's only
          only: window.matchMedia(notPhone).matches
            ? undefined
            : this.#lit || this.#active,
          editing: this.editing,
        },
        new Map(this.comments.map((comment) => [comment.id, comment])),
      );
    } else {
      this.#words.plain();

      if (said.mode === "beside" && this.#words.shown) {
        // A gap of 1rem is what the room has over the column
        const width =
          this.#words.element.querySelector("li")?.offsetWidth ?? gutter;

        const bottom = this.#words.column(
          drawn,
          rtl ? painted.x - gutter : painted.x + painted.width + gutter - width,
          painted.y + painted.height,
        );

        if (bottom > painted.y + painted.height) tall = bottom;
      }
    }

    this.#grow(tall);
    this.#paint();

    const pending = this.#pending;

    if (pending !== undefined) handled = { box: pending, marked: false };

    if (pending === undefined) {
      this.#pendingBox.remove();
    } else if (!this.#pendingBox.isConnected) {
      this.#layer.prepend(this.#pendingBox);
    }

    for (const handle of this.#handles) {
      const corner = handle.dataset["corner"] ?? "";

      // A comment's mark is its own corner's handle
      handle.hidden =
        handled === undefined ||
        (handled.marked && corner === (rtl ? "ne" : "nw"));

      if (handled === undefined) continue;

      const rect = within(handled.box);

      const size = handle.offsetWidth || 14;

      const reach =
        Number.parseFloat(getComputedStyle(handle, "::after").width) || size;

      // Kept whole inside the picture, and its hit area moved in from the edge:
      // what hangs over is clipped, and not every browser lets it be pressed
      const kept = (value: number, from: number, to: number) => {
        const at = clamp(
          value,
          from + size / 2,
          Math.max(from + size / 2, to - size / 2),
        );

        const shift =
          Math.max(0, reach / 2 - (at - from)) -
          Math.max(0, reach / 2 - (to - at));

        return [at, shift] as const;
      };

      const [x, across] = kept(
        rect.x + (corner.endsWith("e") ? rect.width : 0),
        bounds.left,
        bounds.right,
      );

      const [y, down] = kept(
        rect.y + (corner.startsWith("s") ? rect.height : 0),
        0,
        bounds.bottom,
      );

      handle.style.left = `${x}px`;
      handle.style.top = `${y}px`;
      handle.style.setProperty("--shift-x", `${across}px`);
      handle.style.setProperty("--shift-y", `${down}px`);
    }

    this.#here.hidden = pending === undefined;

    if (pending !== undefined) {
      const rect = within(pending);

      place(this.#pendingBox, rect);
      this.#here.textContent = this.hereLabel;

      // Under the box, or over it where the picture ends, kept inside
      const width = this.#here.offsetWidth;
      const height = this.#here.offsetHeight;
      const gap = 28;
      const under = rect.y + rect.height + gap;

      this.#here.style.left = `${clamp(rect.x + (rect.width - width) / 2, bounds.left, Math.max(bounds.left, bounds.right - width))}px`;
      this.#here.style.top = `${under + height <= bounds.bottom ? under : Math.max(0, rect.y - gap - height)}px`;
    }

    // Last, as taking the focus lays out again
    if (focused) void this.#refocus(focused);
  }

  // A badge sits on its box's corner, or in the nearest free spot where
  // another is there
  #badge(
    mark: HTMLElement,
    rect: Rect,
    rtl: boolean,
    taken: { x: number; y: number }[],
  ) {
    const size = mark.offsetWidth || 24;
    const into = rtl ? -1 : 1;

    // On a box barely bigger than the badge it sits a little further out, off
    // what the box is around
    const lift = Math.min(rect.width, rect.height) < size * 2 ? size / 4 : 0;
    const x = (rtl ? rect.x + rect.width : rect.x) - into * lift;
    const y = rect.y - lift;

    // A finger's hit area is wider than the badge
    const hit = mark.shadowRoot?.querySelector('[part="badge"]');

    const reach = hit
      ? Number.parseFloat(getComputedStyle(hit, "::after").width) || size
      : size;

    // Its state's sign and focus ring stay in too, without relying on a
    // clip margin, which not every browser has
    const edge = size * 0.75 + 1;

    // A gap between badges, so no number is ever covered
    const step = size + 4;

    const inside = (value: number, from: number, to: number) =>
      clamp(value, from + edge, Math.max(from + edge, to - edge));

    const { left, right, bottom } = this.#bounds;
    const rings = Math.ceil(Math.max(right - left, bottom) / step);

    let at = { x, y };
    let clearest = -1;

    for (const [across, down] of spotsAround(rings)) {
      const spot = {
        x: inside(x + across * into * step, left, right),
        y: inside(y + down * step, 0, bottom),
      };

      const clear = Math.min(
        ...taken.map((other) => Math.hypot(other.x - spot.x, other.y - spot.y)),
      );

      // Where the picture has no free spot, the one with the most room is used
      if (clear > clearest) {
        at = spot;
        clearest = clear;
      }

      // It stays off the others, and its middle clear of their hit areas, so
      // its number shows and it can be pressed
      if (
        clear >= size + 2 &&
        taken.every(
          (other) =>
            Math.max(Math.abs(other.x - spot.x), Math.abs(other.y - spot.y)) >
            reach / 2,
        )
      ) {
        at = spot;
        break;
      }
    }

    taken.push(at);

    return at;
  }

  #drawn(comment: Comment) {
    let box = this.#boxes.get(comment.id);
    let mark = this.#marks.get(comment.id);

    if (box === undefined || mark === undefined) {
      const id = comment.id;
      const badge = h("gw-annotation-mark", { class: "mark", part: "mark" });

      box = h("div", { class: "box", part: "box", "aria-hidden": "true" });
      mark = badge;

      badge.addEventListener("focusin", () => {
        this.#activate(id);
        this.#light(id);
      });
      badge.addEventListener("focusout", () => {
        this.#light("");
      });
      badge.addEventListener("pointerenter", () => {
        this.#light(id);
      });
      badge.addEventListener("pointerleave", () => {
        this.#light("");
      });
      badge.addEventListener("click", () => {
        // The end of a drag isn't a press
        if (this.#dragged) {
          this.#dragged = false;

          return;
        }

        this.#activate(id);
        this.dispatchEvent(composed("annotation-open", { id }));
      });
      this.#draggable(
        badge,
        () => (getComputedStyle(this).direction === "rtl" ? "ne" : "nw"),
        id,
      );

      this.#boxes.set(id, box);
      this.#marks.set(id, badge);
      this.#layer.prepend(box);
      this.#layer.append(badge);
    }

    mark.number = comment.number;
    mark.state = comment.state;
    mark.summary = comment.text;

    for (const [own, theirs] of markLabels) {
      setAttribute(mark, theirs, this.getAttribute(own));
    }

    return { box, mark };
  }

  #activate(id: string) {
    if (this.#active === id && this.#pending === undefined) return;

    this.#active = id;
    this.#pending = undefined;
    this.#layout();
  }

  #position(box: Box) {
    const percent = (value: number) => String(Math.round(value * 100));

    return this.positionLabel
      .replace("{left}", percent(box.x))
      .replace("{top}", percent(box.y))
      .replace("{width}", percent(box.width))
      .replace("{height}", percent(box.height));
  }

  #announce(label: string, box?: Box) {
    this.#status.textContent =
      box === undefined
        ? label
        : label.replace("{position}", this.#position(box));
  }

  // A new box of the usual size around a point
  #place(point: { x: number; y: number }) {
    const painted = this.#painted();

    if (painted === undefined || this.#picture === undefined) return;

    this.#pending = boxAround(
      point,
      Math.min(1, Math.max(0.24, roomy / painted.width)),
      Math.min(1, Math.max(0.24, roomy / painted.height)),
    );
    this.#active = "";
    this.#layout();
    this.#announce(this.placedLabel, this.#pending);
    // So typing starts the comment
    this.#target.focus({ preventScroll: true });
  }

  #start(text = "") {
    const box = this.#pending;

    if (box === undefined) return;

    this.#pending = undefined;
    // The card is on its way, and the room waits for it
    this.#starting = true;
    this.#layout();
    this.#status.textContent = "";

    // The focus stays here until the card's field takes it, so what's typed
    // meanwhile isn't lost
    if (this.matches(":focus-within")) {
      this.#target.focus({ preventScroll: true });
      this.#typed = "";
    }

    this.dispatchEvent(composed("annotation-start", { box, text }));
  }

  #drop() {
    this.#pending = undefined;
    this.#layout();
    this.#announce(this.droppedLabel);
    this.#target.focus({ preventScroll: true });
  }

  // A box moved, or one of its corners, by a share of the picture
  #changed(
    box: Box,
    how: Corner | "move",
    across: number,
    down: number,
    painted: Rect,
  ): Box {
    if (how === "move") {
      return {
        ...box,
        x: clamp(box.x + across, 0, 1 - box.width),
        y: clamp(box.y + down, 0, 1 - box.height),
      };
    }

    const width = Math.min(1, least / painted.width);
    const height = Math.min(1, least / painted.height);
    let left = box.x;
    let top = box.y;
    let right = box.x + box.width;
    let bottom = box.y + box.height;

    if (how.endsWith("w")) {
      left = clamp(left + across, 0, Math.max(0, right - width));
    } else {
      right = clamp(right + across, Math.min(1, left + width), 1);
    }

    if (how.startsWith("n")) {
      top = clamp(top + down, 0, Math.max(0, bottom - height));
    } else {
      bottom = clamp(bottom + down, Math.min(1, top + height), 1);
    }

    return boxBetween({ x: left, y: top }, { x: right, y: bottom });
  }

  // The box with the handles, when it can be moved and a point is in it
  #movableAt(clientX: number, clientY: number) {
    const image = this.#image;

    if (image === undefined || this.#painted() === undefined) return undefined;

    const comment =
      this.#pending === undefined ? this.#comment(this.#active) : undefined;

    const box = this.#changeable(comment) ? comment.target.box : this.#pending;

    if (box === undefined) return undefined;

    const { x, y } = pointOnPicture(paintedIn(image), clientX, clientY);

    return x >= box.x &&
      x <= box.x + box.width &&
      y >= box.y &&
      y <= box.y + box.height
      ? { box, id: comment?.id }
      : undefined;
  }

  // Follows a pointer held on `element`, changing a comment's box, or the new
  // one, then says so
  #drag(
    element: Element,
    event: PointerEvent,
    how: Corner | "move",
    from: Box,
    id: string | undefined,
    pressed?: () => void,
  ) {
    const painted = this.#painted();

    if (painted === undefined) return;

    // A viewer's own drag and press stay out of it
    event.stopPropagation();
    event.preventDefault();
    element.setPointerCapture(event.pointerId);
    this.#moving = true;

    const dragging = new AbortController();
    const { signal } = dragging;
    let box = from;

    element.addEventListener(
      "pointermove",
      (move) => {
        if (!(move instanceof PointerEvent)) return;

        const across = move.clientX - event.clientX;
        const down = move.clientY - event.clientY;

        if (!this.#dragged && Math.hypot(across, down) < slack) return;

        this.#dragged = true;
        box = this.#changed(
          from,
          how,
          across / painted.width,
          down / painted.height,
          painted,
        );

        if (id === undefined) this.#pending = box;
        else if (this.#changeable(this.#comment(id))) this.#draw(id, box);

        this.#layout();
      },
      { signal },
    );

    const end = (done: Event) => {
      dragging.abort();
      this.#moving = false;

      if (!this.#dragged) {
        if (done.type === "pointerup") pressed?.();

        return;
      }

      // The picture may have changed under the drag
      if (id !== undefined && !this.#changeable(this.#comment(id))) return;

      this.#announce(this.movedLabel, box);

      if (id !== undefined)
        this.dispatchEvent(composed("annotation-box", { id, box }));
    };

    element.addEventListener("pointerup", end, { signal });
    element.addEventListener("pointercancel", end, { signal });

    // A second finger makes it a pinch, which leaves the box where it was
    this.ownerDocument.addEventListener(
      "pointerdown",
      (other) => {
        if (other.pointerType !== "touch" || other.isPrimary) return;

        dragging.abort();
        this.#moving = false;
        this.#dragged = true;

        if (id === undefined) this.#pending = from;
        else this.#draw(id, from);

        this.#layout();
      },
      { capture: true, signal },
    );
  }

  // A handle, or the mark that is its box's corner
  #draggable(
    element: HTMLElement,
    how: () => Corner | undefined,
    own?: string,
  ) {
    element.addEventListener("pointerdown", (event) => {
      this.#dragged = false;

      if (event.button !== 0 || !event.isPrimary) return;

      event.stopPropagation();

      const id =
        own ?? (this.#pending === undefined ? this.#active : undefined);

      const comment = this.comments.find((each) => each.id === id);
      const from = comment === undefined ? this.#pending : comment.target.box;
      const way = how();

      if (
        from === undefined ||
        way === undefined ||
        (comment !== undefined && !this.#changeable(comment)) ||
        (own !== undefined && !element.hasAttribute("data-movable"))
      ) {
        return;
      }

      this.#drag(element, event, way, from, comment?.id);
    });
  }

  // A mouse draws on the picture, or moves the box with the handles, as a
  // finger does. A finger's press comes as a click, so a swipe still scrolls,
  // and a long press and a right click stay the page's
  readonly #onPointerDown = (event: PointerEvent) => {
    const image = this.#image;
    const painted = this.#painted();

    this.#dragged = false;
    this.#menu = false;
    this.#pointer = event.pointerType;

    if (
      image === undefined ||
      painted === undefined ||
      this.#picture === undefined ||
      !event.isPrimary ||
      event.button !== 0 ||
      event.ctrlKey
    ) {
      return;
    }

    const mouse = event.pointerType === "mouse";
    const shown = paintedIn(image);

    // Off the painted picture, beside a `contain`ed one, marks nothing
    const outside =
      event.clientX < shown.x ||
      event.clientY < shown.y ||
      event.clientX > shown.x + shown.width ||
      event.clientY > shown.y + shown.height;

    if (outside) return;

    this.#pressing = true;

    const from = pointOnPicture(shown, event.clientX, event.clientY);
    const held = this.#movableAt(event.clientX, event.clientY);

    if (held !== undefined) {
      this.#drag(image, event, "move", held.box, held.id, () => {
        // A press in the box that goes nowhere marks a spot in it. On a
        // page, a finger's comes as a click
        if (mouse) this.#place(from);
        else if (this.#given !== undefined && !this.#menu) {
          this.#tap(event.clientX, event.clientY);
        }
      });

      return;
    }

    if (!mouse) return;

    // Nor does a viewer pan or zoom for it, and the picture isn't dragged off
    event.stopPropagation();
    event.preventDefault();
    image.setPointerCapture(event.pointerId);

    const drawing = new AbortController();
    const { signal } = drawing;
    let drawn: Box | undefined;

    image.addEventListener(
      "pointermove",
      (move) => {
        if (
          drawn === undefined &&
          Math.hypot(
            move.clientX - event.clientX,
            move.clientY - event.clientY,
          ) < slack
        ) {
          return;
        }

        drawn = boxBetween(
          from,
          pointOnPicture(paintedIn(image), move.clientX, move.clientY),
        );
        this.#active = "";
        this.#pending = drawn;
        this.#layout();
      },
      { signal },
    );

    image.addEventListener(
      "pointerup",
      () => {
        drawing.abort();

        // A click, or too thin to be meant as a box
        if (
          drawn === undefined ||
          drawn.width * painted.width < slack ||
          drawn.height * painted.height < slack
        ) {
          this.#place(from);
        } else {
          this.#start();
        }
      },
      { signal },
    );

    image.addEventListener(
      "pointercancel",
      () => {
        drawing.abort();
        this.#pending = undefined;
        this.#layout();
      },
      { signal },
    );
  };

  readonly #onHover = (event: PointerEvent) => {
    const image = this.#image;

    if (
      image === undefined ||
      this.disabled ||
      event.pointerType !== "mouse" ||
      event.buttons !== 0
    ) {
      return;
    }

    const cursor =
      this.#movableAt(event.clientX, event.clientY) === undefined
        ? "crosshair"
        : "move";

    if (image.style.cursor !== cursor) image.style.cursor = cursor;

    // Boxes let the pointer through, so the one it's in is read here
    const point = pointOnPicture(
      paintedIn(image),
      event.clientX,
      event.clientY,
    );

    const [hit] = this.comments
      .filter(
        (comment) =>
          this.#placed(comment) &&
          point.x >= comment.target.box.x &&
          point.x <= comment.target.box.x + comment.target.box.width &&
          point.y >= comment.target.box.y &&
          point.y <= comment.target.box.y + comment.target.box.height,
      )
      .toSorted(
        (a, b) =>
          a.target.box.width * a.target.box.height -
          b.target.box.width * b.target.box.height,
      );

    this.#light(hit?.id ?? "");
  };

  #draw(id: string, box: Box) {
    this.comments = this.comments.map((comment) =>
      comment.id === id
        ? { ...comment, target: { ...comment.target, box } }
        : comment,
    );
  }

  readonly #onClick = (event: MouseEvent) => {
    // A viewer says its own presses, and the mouse is taken above
    if (
      this.#given !== undefined ||
      this.disabled ||
      this.#pointer === "mouse" ||
      this.#menu
    ) {
      return;
    }

    this.#tap(event.clientX, event.clientY);
  };

  readonly #onPress = (event: Event) => {
    if (!(event instanceof CustomEvent) || this.#painted() === undefined) {
      return;
    }

    const press: PicturePress = event.detail;

    // Instead of changing the zoom
    event.preventDefault();

    if (press.pointerType !== "mouse" && !this.#menu) {
      this.#tap(press.clientX, press.clientY);
    }
  };

  #tap(x: number, y: number) {
    const image = this.#image;

    if (image === undefined) return;

    this.#place(pointOnPicture(paintedIn(image), x, y));
  }

  readonly #onKeydown = (event: KeyboardEvent) => {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing ||
      this.disabled
    ) {
      return;
    }

    if (
      this.#typed !== undefined &&
      (event.key.length === 1 || event.key === "Enter")
    ) {
      if (event.key !== "Enter") this.#typed += event.key;

      event.preventDefault();
      event.stopPropagation();

      return;
    }

    const mark = event
      .composedPath()
      .find(
        (target) =>
          target instanceof Element &&
          target.localName === "gw-annotation-mark",
      );

    // A comment's stop is its mark, or its words
    const id =
      [...this.#marks].find(([, each]) => each === mark)?.[0] ??
      event
        .composedPath()
        .map((target) => this.#words.idOf(target))
        .find((each) => each !== undefined);

    const comment = this.comments.find((each) => each.id === id);
    const pending = comment === undefined ? this.#pending : undefined;

    const way = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[event.key];

    if (way !== undefined) {
      const painted = this.#painted();
      const [across = 0, down = 0] = way;

      const from = this.#changeable(comment) ? comment.target.box : pending;

      if (from === undefined || painted === undefined) return;

      const box = this.#changed(
        from,
        event.shiftKey ? "se" : "move",
        across,
        down,
        painted,
      );

      if (comment === undefined) {
        this.#pending = box;
        this.#layout();
      } else {
        // Here at once, then kept by whoever listens
        this.#draw(comment.id, box);
        this.dispatchEvent(composed("annotation-box", { id: comment.id, box }));
      }

      this.#announce(this.movedLabel, box);
    } else if (pending !== undefined && event.key === "Escape") {
      this.#drop();
      event.stopPropagation();
    } else if (
      pending !== undefined &&
      event.key.length === 1 &&
      event.key !== " " &&
      !(this.slot === "layer" && viewerZoomKeys.includes(event.key))
    ) {
      this.#start(event.key);
      event.stopPropagation();
    } else {
      return;
    }

    event.preventDefault();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-annotation-picture": GwAnnotationPicture;
  }
}
