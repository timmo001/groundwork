/**
 * What `gw-annotation-picture` shows of each comment's words: a column beside
 * the picture, level with the boxes, a list under a narrow one, or, over a
 * viewer's picture, bubbles by the numbers. Docs:
 * https://groundwork.timmo.dev/components/annotations
 *
 * @module
 */
import type { Comment } from "./annotation.js";
import type { Rect } from "./annotation-box.js";
import { css, h, setAttribute } from "./element.js";
import type { GwAnnotationMark, MarkState } from "./gw-annotation-mark.js";

/** Where the words go. */
export type WordsMode = "beside" | "under" | "bubble";

/** A comment to say, as far as it's got. */
export interface Said {
  readonly comment: Comment;
  readonly state: MarkState;
}

/** A comment on the picture, with its box and its number's middle. */
export interface Drawn {
  readonly id: string;
  readonly rect: Rect;
  readonly at: { x: number; y: number };
}

export interface WordsLabels {
  readonly thumbsUp: string;
  readonly empty: string;
  readonly list: string;
  /** The marks' own label attributes, by the mark's names. */
  readonly marks: readonly (readonly [string, string | null])[];
}

interface Word {
  readonly row: HTMLLIElement;
  readonly button: HTMLButtonElement;
  readonly number: GwAnnotationMark;
  readonly icon: SVGSVGElement;
  readonly text: HTMLSpanElement;
  readonly state: HTMLSpanElement;
}

// MDI's thumb-up
const thumb =
  "M23,10C23,8.89 22.1,8 21,8H14.68L15.64,3.43C15.66,3.33 15.67,3.22 15.67,3.11C15.67,2.7 15.5,2.32 15.23,2.05L14.17,1L7.59,7.58C7.22,7.95 7,8.45 7,9V19A2,2 0 0,0 9,21H18C18.83,21 19.54,20.5 19.84,19.78L22.86,12.73C22.95,12.5 23,12.26 23,12V10M1,21H5V9H1V21Z";

// Between the entries of the column, and over an unplaced group
const gap = 6;

export const wordsStyles = css`
  .words {
    --color: var(--gw-annotation-color, #3f62ae);
    margin: 0;
    padding: 0;
    list-style: none;
    font-family: var(--gw-font-sans);
    font-size: var(--gw-font-size-s, 0.875rem);
    line-height: 1.35;
    text-align: start;
  }

  .words[data-mode="beside"],
  .words[data-mode="bubble"] {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 2;
  }

  [data-mode="beside"] li,
  [data-mode="bubble"] li {
    position: absolute;
    top: 0;
    left: 0;
  }

  [data-mode="beside"] li {
    width: var(--gw-annotation-picture-words-width, 16rem);
  }

  [data-mode="bubble"] li {
    width: max-content;
  }

  .words[data-mode="under"] {
    display: grid;
    gap: 0.125rem;
    margin-block-start: var(--gw-space-2, 0.5rem);
  }

  .words[hidden],
  .words li[hidden],
  .words .word [hidden] {
    display: none;
  }

  .word {
    position: relative;
    box-sizing: border-box;
    display: flex;
    align-items: flex-start;
    /* A number's state sign reaches 0.5rem past it */
    gap: 0.75rem;
    width: 100%;
    min-height: var(--gw-target-min, 2.25rem);
    margin: 0;
    padding: 0.5rem 0.625rem;
    border: 1px solid var(--gw-color-border-quiet, rgb(127 127 127 / 0.35));
    border-radius: 0.5rem;
    background: var(--gw-color-surface-overlay, #fff);
    box-shadow: var(--gw-shadow-s, 0 1px 2px rgb(16 20 28 / 0.06));
    /* A little past the theme's text, which on some themes falls short of
       4.5:1 here, most of all when lit */
    color: color-mix(
      in srgb,
      var(--gw-color-text-primary, #222) 85%,
      CanvasText
    );
    font: inherit;
    text-align: start;
    cursor: pointer;
    pointer-events: auto;
    scroll-margin-block: var(--gw-space-8) 6rem;
  }

  [data-mode="under"] .word {
    border-color: transparent;
    background: transparent;
    box-shadow: none;
  }

  [data-mode="bubble"] .word {
    gap: 0.35rem;
    min-height: 0;
    padding: 0.125rem 0.5rem;
    border-color: var(--color);
    box-shadow: 0 1px 4px rgb(8 14 34 / 0.25);
  }

  /* A finger's hit area reaches the theme's least, without growing a bubble */
  [data-mode="bubble"] .word::after {
    content: "";
    position: absolute;
    inset: min(0px, (100% - var(--gw-target-min, 0px)) / 2);
  }

  .word:focus-visible {
    outline: var(--gw-focus-width, 2px) solid var(--gw-color-focus, #000);
    outline-offset: 2px;
  }

  /* No box to be level with */
  .word[data-unplaced] {
    border-style: dashed;
    border-color: var(--gw-color-border-strong, rgb(127 127 127 / 0.8));
  }

  .word[data-lit] {
    border-color: var(--color);
    background: color-mix(
      in srgb,
      var(--color) 10%,
      var(--gw-color-surface-overlay, #fff)
    );
  }

  /* Its words are in the card meanwhile, and its place is kept */
  [data-mode="beside"] .word[data-editing]:not(:focus-visible) {
    opacity: 0;
    pointer-events: none;
  }

  .word gw-annotation-mark {
    --gw-annotation-mark-halo: transparent;
    --gw-annotation-mark-size: 1.5rem;
  }

  /* A bubble is tight, so only a number with a sign takes more room */
  [data-mode="bubble"] .word gw-annotation-mark[state]:not([state="draft"]) {
    margin-inline-end: 0.35rem;
  }

  .body {
    display: grid;
    flex: 1;
    min-width: 0;
    align-self: center;
    gap: 0.125rem;
  }

  .line {
    display: flex;
    gap: 0.35rem;
    min-width: 0;
  }

  .word svg {
    width: 1.1em;
    height: 1.1em;
    flex: none;
    fill: var(--color);
    margin-block-start: 0.1em;
  }

  .text {
    min-width: 0;
    overflow-wrap: anywhere;
    white-space: pre-line;
    /* Each comment reads in its own direction */
    unicode-bidi: plaintext;
  }

  [data-mode="beside"] .text,
  [data-mode="bubble"] .text {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--lines, 4);
  }

  /* The words' own color: a quieter one falls short on some themes */
  .word[data-empty] .text {
    font-style: italic;
  }

  .state {
    display: block;
    font-weight: var(--gw-font-weight-strong, 600);
  }

  .state::first-letter {
    text-transform: uppercase;
  }

  [data-mode="bubble"] .state {
    display: none;
  }

  @media (forced-colors: active) {
    .word {
      border-color: CanvasText !important;
    }

    .word[data-lit] {
      border-color: Highlight !important;
      border-width: 2px;
    }

    .word svg {
      fill: currentcolor;
    }
  }
`;

const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

// A box without its lines, which a bubble may touch
const inner = ({ x, y, width, height }: Rect): Rect => ({
  x: x + 3,
  y: y + 3,
  width: Math.max(0, width - 6),
  height: Math.max(0, height - 6),
});

export interface WordsPresses {
  /** Words were pressed. */
  readonly open: (id: string) => void;
  /** Words were focused. */
  readonly focus: (id: string) => void;
  /** Words are pointed at or focused, or with `""`, no longer. */
  readonly light: (id: string) => void;
}

/** The words, as a list the picture fills and places. */
export class Words {
  readonly element = h("ol", {
    class: "words",
    part: "words",
    role: "list",
    hidden: true,
  });

  readonly #presses: WordsPresses;
  readonly #words = new Map<string, Word>();
  #mode: WordsMode = "under";

  constructor(presses: WordsPresses) {
    this.#presses = presses;
  }

  /** The comment whose words `target` is. */
  idOf(target: EventTarget) {
    return [...this.#words].find(([, word]) => word.button === target)?.[0];
  }

  /** A comment's words, where they're the stop for it rather than its mark. */
  stop(id: string): HTMLButtonElement | undefined {
    return this.element.hidden || this.#mode === "bubble"
      ? undefined
      : this.#words.get(id)?.button;
  }

  /** A comment's words in the column, when it has some. */
  beside(id: string): HTMLButtonElement | undefined {
    const button = this.#mode === "beside" ? this.stop(id) : undefined;

    return button?.hasAttribute("data-empty") ? undefined : button;
  }

  get shown() {
    return !this.element.hidden;
  }

  /** What's said, in number order, and whether it shows. */
  fill(
    said: readonly Said[],
    mode: WordsMode,
    shown: boolean,
    labels: WordsLabels,
  ) {
    this.#mode = mode;
    this.element.dataset["mode"] = mode;
    this.element.hidden = !shown;

    // A viewer's bubbles are for the eye and the pointer: the marks say it all
    setAttribute(
      this.element,
      "aria-hidden",
      mode === "bubble" ? "true" : null,
    );
    this.element.setAttribute("aria-label", labels.list);

    const kept = new Set(said.map(({ comment }) => comment.id));

    for (const [id, word] of this.#words) {
      if (kept.has(id)) continue;

      word.row.remove();
      this.#words.delete(id);
    }

    for (const each of said) this.#fill(each, labels);

    if (mode !== "beside") {
      this.#order(
        said
          .toSorted((a, b) => a.comment.number - b.comment.number)
          .map(({ comment }) => comment.id),
      );
    }
  }

  // Only moved when out of order, as moving one drops its focus
  #order(ids: readonly string[]) {
    ids.forEach((id, index) => {
      const row = this.#words.get(id)?.row;

      if (row && this.element.children[index] !== row) {
        this.element.insertBefore(row, this.element.children[index] ?? null);
      }
    });
  }

  #fill({ comment, state }: Said, labels: WordsLabels) {
    const word = this.#words.get(comment.id) ?? this.#word(comment.id);

    const text =
      comment.text || (comment.thumbsUp ? labels.thumbsUp : labels.empty);

    word.number.number = comment.number;
    word.number.state = state;

    for (const [name, value] of labels.marks) {
      setAttribute(word.number, name, value);
    }

    const states: Readonly<Record<MarkState, string>> = {
      draft: word.number.draftLabel,
      sending: word.number.sendingLabel,
      sent: word.number.sentLabel,
      failed: word.number.failedLabel,
      unplaced: word.number.unplacedLabel,
    };

    const empty = comment.text === "" && !comment.thumbsUp;

    word.icon.style.display = comment.thumbsUp ? "" : "none";
    word.text.textContent = text;
    word.state.textContent = states[state] ?? "";
    word.state.hidden = state === "draft";
    word.button.toggleAttribute("data-empty", empty);
    word.button.toggleAttribute("data-unplaced", state === "unplaced");

    // In the order it's seen, so what's said holds what's shown
    word.button.setAttribute(
      "aria-label",
      [
        (word.number.label ?? "Comment {number}").replace(
          "{number}",
          String(comment.number),
        ),
        text,
        states[state],
        comment.thumbsUp && comment.text ? labels.thumbsUp : "",
      ]
        .filter((part) => part)
        .join(", "),
    );
    word.button.tabIndex = this.#mode === "bubble" ? -1 : 0;
  }

  #word(id: string): Word {
    const button = h("button", { type: "button", class: "word", part: "word" });
    const row = h("li", {}, button);
    const number = h("gw-annotation-mark");
    const text = h("span", { class: "text", part: "word-text" });
    const state = h("span", { class: "state", part: "word-state" });
    const space = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(space, "svg");
    const path = document.createElementNS(space, "path");

    number.decorative = true;
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    path.setAttribute("d", thumb);
    icon.append(path);
    // The spaces keep the number, words and state apart when they're read as
    // text, and show nothing
    button.append(
      number,
      " ",
      h(
        "span",
        { class: "body" },
        h("span", { class: "line" }, icon, text),
        " ",
        state,
      ),
    );

    button.addEventListener("click", () => {
      this.#presses.open(id);
    });
    // A bubble takes no focus, which stays with the marks
    button.addEventListener("mousedown", (event) => {
      if (this.#mode === "bubble") event.preventDefault();
    });
    button.addEventListener("focus", () => {
      this.#presses.focus(id);
      this.#presses.light(id);
    });
    button.addEventListener("pointerenter", () => {
      this.#presses.light(id);
    });

    for (const type of ["pointerleave", "blur"]) {
      button.addEventListener(type, () => {
        this.#presses.light("");
      });
    }

    const word = { row, button, number, icon, text, state };

    this.#words.set(id, word);
    this.element.append(row);

    return word;
  }

  /** Marks the words lit or open in the card. */
  mark(lit: string, editing: string) {
    for (const [id, { button }] of this.#words) {
      button.toggleAttribute("data-lit", id === lit);
      button.toggleAttribute("data-editing", id === editing);
    }
  }

  /**
   * The column from `left`: each level with its box's number, pushed down off
   * the one above, then up off the picture's `end`, and those with no box
   * after them. Returns where it ends.
   */
  column(drawn: readonly Drawn[], left: number, end: number) {
    const placed = drawn
      .flatMap((each) => {
        const word = this.#words.get(each.id);

        if (word === undefined) return [];

        word.row.removeAttribute("style");
        word.row.hidden = false;

        const badge = word.number.offsetTop + word.number.offsetHeight / 2;

        return {
          id: each.id,
          row: word.row,
          top: each.at.y - badge,
          x: each.at.x,
          height: word.row.offsetHeight,
        };
      })
      .toSorted((a, b) => a.top - b.top || a.x - b.x);

    let next = 0;

    for (const each of placed) {
      each.top = Math.max(each.top, next);
      next = each.top + each.height + gap;
    }

    let limit = end;

    for (const each of placed.toReversed()) {
      each.top = Math.max(0, Math.min(each.top, limit - each.height));
      limit = each.top - gap;
    }

    next = 0;

    for (const each of placed) {
      each.top = Math.max(each.top, next);
      next = each.top + each.height + gap;
    }

    const on = new Set(drawn.map(({ id }) => id));
    const off = [...this.#words].filter(([id]) => !on.has(id));

    const rows = [
      ...placed,
      ...off
        .toSorted(([, a], [, b]) => a.number.number - b.number.number)
        .map(([id, { row }]) => {
          row.removeAttribute("style");

          const each = { id, row, top: next, height: row.offsetHeight };

          next += each.height + gap;

          return each;
        }),
    ];

    for (const { row, top } of rows) {
      row.style.left = `${left}px`;
      row.style.top = `${top}px`;
    }

    this.#order(rows.map(({ id }) => id));

    return Math.max(0, next - gap);
  }

  /**
   * Each bubble by its number, off every box and other bubble. One with no
   * room, and with `only`, any but that one, is left out.
   */
  bubbles(
    drawn: readonly Drawn[],
    painted: Rect,
    size: number,
    {
      lit,
      only,
      editing,
    }: { lit: string; only: string | undefined; editing: string },
    comments: ReadonlyMap<string, Comment>,
  ) {
    const half = size / 2;
    const narrow = painted.width < 480;

    const taken: Rect[] = drawn.map(({ at }) => ({
      x: at.x - half,
      y: at.y - half,
      width: size,
      height: size,
    }));

    const inside = (rect: Rect) =>
      rect.x >= painted.x &&
      rect.y >= painted.y &&
      rect.x + rect.width <= painted.x + painted.width &&
      rect.y + rect.height <= painted.y + painted.height;

    for (const { id, rect, at } of drawn) {
      const word = this.#words.get(id);

      if (word === undefined) continue;

      const { row: item, button, number, text } = word;

      item.removeAttribute("style");

      if (id === editing || (only !== undefined && id !== only)) {
        item.hidden = true;
        continue;
      }

      // A thumbs up alone is its icon
      text.hidden = comments.get(id)?.text === "";
      item.hidden = false;

      // Two lines before one
      const sizes = narrow
        ? ([
            [
              [10, 2],
              [8, 2],
            ],
            [
              [10, 1],
              [6, 1],
            ],
          ] as const)
        : ([
            [
              [13, 2],
              [10, 2],
            ],
            [
              [13, 1],
              [9, 1],
            ],
          ] as const);

      type Size = (typeof sizes)[number][number];

      // Beside the number on the box's top line, left of it or above it; else
      // under or beside the box, saying its number again
      const put = (size_: Size, joined: boolean, index: number) => {
        number.hidden = joined;
        item.style.maxWidth = `${size_[0]}rem`;
        button.style.setProperty("--lines", String(size_[1]));

        const width = item.offsetWidth;
        const height = item.offsetHeight;
        const left = at.x - half - 2 - width;
        const over = at.y - half - 2 - height;

        const [x = rect.x, y = rect.y] =
          (joined
            ? [
                [at.x + half + 2, rect.y - height + 1],
                [left, at.y - half],
                [at.x - half, over],
                [at.x + half - width, over],
                [left, at.y + half - height],
              ]
            : [
                [rect.x, rect.y + rect.height + 3],
                [rect.x + rect.width - width, rect.y + rect.height + 3],
                [rect.x + rect.width + 4, rect.y],
              ])[index] ?? [];

        return { spot: { x, y, width, height }, joined, size: size_ };
      };

      const free = ({ spot }: { spot: Rect }) =>
        inside(spot) &&
        taken.every((other) => overlap(spot, other) === 0) &&
        drawn.every((each) => overlap(spot, inner(each.rect)) === 0);

      const find = () => {
        for (const joined of [true, false]) {
          for (const group of sizes) {
            for (let index = 0; index < (joined ? 5 : 3); index++) {
              for (const size_ of group) {
                const each = put(size_, joined, index);

                if (free(each)) return each;
              }
            }
          }
        }

        return undefined;
      };

      const found = find();

      // One with no room shows only while it's pointed at or selected
      const shown =
        found ??
        (id === lit || id === only ? put(sizes[0][0], true, 0) : undefined);

      if (shown === undefined) {
        item.hidden = true;
        continue;
      }

      const { spot, joined, size: fit } = shown;

      number.hidden = joined;
      item.style.maxWidth = `${fit[0]}rem`;
      button.style.setProperty("--lines", String(fit[1]));
      item.style.left = `${Math.max(painted.x, Math.min(spot.x, painted.x + painted.width - spot.width))}px`;
      item.style.top = `${Math.max(painted.y, spot.y)}px`;

      if (found) taken.push(found.spot);
    }
  }

  /** Back to the list's own layout, after a column or bubbles. */
  plain() {
    for (const { row, button, number, text } of this.#words.values()) {
      row.removeAttribute("style");
      button.removeAttribute("style");
      row.hidden = false;
      number.hidden = false;
      text.hidden = false;
    }
  }
}
