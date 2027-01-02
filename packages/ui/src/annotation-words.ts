/**
 * Trial ways for `gw-annotation-picture` to show what each comment says without
 * a press, behind its `words` attribute: `label` (a bubble by each number),
 * `beside` (a column level with the boxes) and `under` (a list). To choose
 * from; only one of them, if any, stays.
 *
 * @module
 */
import type { Comment } from "./annotation.js";
import { css, h } from "./element.js";
import type { GwAnnotationMark } from "./gw-annotation-mark.js";

interface Word {
  readonly button: HTMLButtonElement;
  readonly number: GwAnnotationMark;
  readonly icon: SVGSVGElement;
  readonly text: HTMLSpanElement;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A comment on the picture, with its box and its number's middle. */
export interface Drawn {
  readonly comment: Comment;
  readonly rect: Rect;
  readonly at: { x: number; y: number };
  readonly box: HTMLElement;
}

// MDI's thumb-up
const thumb =
  "M23,10C23,8.89 22.1,8 21,8H14.68L15.64,3.43C15.66,3.33 15.67,3.22 15.67,3.11C15.67,2.7 15.5,2.32 15.23,2.05L14.17,1L7.59,7.58C7.22,7.95 7,8.45 7,9V19A2,2 0 0,0 9,21H18C18.83,21 19.54,20.5 19.84,19.78L22.86,12.73C22.95,12.5 23,12.26 23,12V10M1,21H5V9H1V21Z";

export const wordsStyles = css`
  .words {
    --color: var(--gw-annotation-color, #3f62ae);
    font-family: var(--gw-font-sans);
    font-size: var(--gw-font-size-s, 0.875rem);
    line-height: 1.35;
    text-align: start;
  }

  .words[data-mode="label"],
  .words[data-mode="beside"] {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 2;
  }

  .word {
    box-sizing: border-box;
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    margin: 0;
    border: 0;
    border-radius: 0.5rem;
    background: var(--gw-color-surface-overlay, #fff);
    color: var(--gw-color-text-primary, #222);
    font: inherit;
    text-align: start;
    cursor: pointer;
    pointer-events: auto;
  }

  .word:focus-visible {
    outline: var(--gw-focus-width, 2px) solid var(--gw-color-focus, #000);
    outline-offset: 2px;
  }

  .word svg {
    width: 1.1em;
    height: 1.1em;
    flex: none;
    fill: var(--color);
    margin-block-start: 0.1em;
  }

  .text {
    display: -webkit-box;
    overflow: hidden;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: var(--lines, 2);
  }

  /* A: a small bubble by the number */
  [data-mode="label"] .word {
    position: absolute;
    gap: 0.35rem;
    width: max-content;
    padding: 0.125rem 0.5rem;
    border: 1px solid var(--color);
    box-shadow: 0 1px 4px rgb(8 14 34 / 0.25);
  }

  [data-mode="label"] .word[data-lit] {
    z-index: 5;
    border-width: 2px;
    padding: calc(0.125rem - 1px) calc(0.5rem - 1px);
  }

  /* B: a column level with the boxes */
  [data-mode="beside"] .word {
    position: absolute;
    width: 16rem;
    padding: 0.5rem 0.625rem;
    border: 1px solid var(--gw-color-border-quiet, rgb(127 127 127 / 0.35));
    box-shadow: var(--gw-shadow-s, 0 1px 2px rgb(16 20 28 / 0.06));
    --lines: 4;
  }

  /* C: a list under the picture */
  .words[data-mode="under"] {
    display: grid;
    gap: 2px;
    margin-block-start: var(--gw-space-2, 0.5rem);
  }

  [data-mode="under"] .word {
    min-height: var(--gw-target-min, 2.25rem);
    align-items: center;
    padding: 0.375rem 0.625rem;
    border: 1px solid transparent;
    background: transparent;
    --lines: 99;
  }

  .word[data-lit] {
    border-color: var(--color);
  }

  .word[hidden],
  .text[hidden] {
    display: none;
  }

  [data-mode="beside"] .word[data-lit],
  [data-mode="under"] .word[data-lit] {
    background: color-mix(
      in srgb,
      var(--color) 10%,
      var(--gw-color-surface-overlay, #fff)
    );
    border-color: var(--color);
  }

  .word gw-annotation-mark {
    --gw-annotation-mark-halo: transparent;
    --gw-annotation-mark-size: 1.35rem;
  }

  :host([words="beside"][data-side]) {
    padding-inline-end: 17rem;
  }

  @media (forced-colors: active) {
    .word {
      border: 1px solid CanvasText !important;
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

export class Words {
  readonly element = h("div", { class: "words" });
  readonly #host: HTMLElement;
  readonly #open: (id: string) => void;
  readonly #items = new Map<string, Word>();
  #drawn: readonly Drawn[] = [];
  #painted: Rect = { x: 0, y: 0, width: 0, height: 0 };
  #size = 24;
  #lit = "";

  constructor(host: HTMLElement, open: (id: string) => void) {
    this.#host = host;
    this.#open = open;

    // Boxes let presses through, so pointing at one is read from the host
    host.addEventListener("pointermove", (event) => {
      if (event.composedPath().includes(this.element)) return;

      const { left, top } = host.getBoundingClientRect();

      const point = {
        x: event.clientX - left,
        y: event.clientY - top,
        width: 1,
        height: 1,
      };

      const [hit] = this.#drawn
        .filter(({ rect }) => overlap(rect, point) > 0)
        .toSorted(
          (a, b) => a.rect.width * a.rect.height - b.rect.width * b.rect.height,
        );

      this.#light(hit?.comment.id ?? "");
    });
    host.addEventListener("pointerleave", () => {
      this.#light("");
    });
  }

  draw(drawn: readonly Drawn[], painted: Rect, size: number) {
    this.#drawn = drawn;
    this.#painted = painted;
    this.#size = size;

    const asked = this.#host.getAttribute("words");

    // The large viewer has no room beside or under its picture
    const mode =
      asked !== null && this.#host.slot === "layer" ? "label" : asked;

    const side =
      mode === "beside" && this.#host.getBoundingClientRect().width >= 640;

    this.#host.toggleAttribute("data-side", side);
    this.#host.style.minHeight = "";
    this.element.hidden = mode === null;

    if (mode === null) return;

    this.element.dataset["mode"] = mode === "beside" && !side ? "under" : mode;

    const kept = new Set(drawn.map(({ comment }) => comment.id));

    for (const [id, item] of this.#items) {
      if (kept.has(id)) continue;

      item.button.remove();
      this.#items.delete(id);
    }

    for (const { comment } of drawn) this.#fill(comment);

    // Only moved when out of order, as moving one drops its focus
    drawn
      .toSorted((a, b) => a.comment.number - b.comment.number)
      .forEach(({ comment }, index) => {
        const item = this.#items.get(comment.id)?.button;

        if (item && this.element.children[index] !== item) {
          this.element.insertBefore(item, this.element.children[index] ?? null);
        }
      });

    if (this.element.dataset["mode"] === "label") this.#labels();
    else if (side) this.#column();
    else this.#plain();

    this.#mark();
  }

  #fill(comment: Comment) {
    const word = this.#items.get(comment.id) ?? this.#word(comment.id);
    const words = comment.text || (comment.thumbsUp ? "Thumbs up" : "");

    word.number.number = comment.number;
    word.number.state = comment.state;
    word.icon.style.display = comment.thumbsUp ? "" : "none";
    word.text.textContent = words;
    word.text.hidden = false;
    word.button.setAttribute(
      "aria-label",
      `Comment ${comment.number}, ${words}`,
    );
  }

  #word(id: string): Word {
    const button = h("button", { type: "button", class: "word", part: "word" });
    const number = h("gw-annotation-mark");
    const text = h("span", { class: "text" });
    const space = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(space, "svg");
    const path = document.createElementNS(space, "path");

    number.decorative = true;
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    path.setAttribute("d", thumb);
    icon.append(path);
    button.append(number, icon, text);

    button.addEventListener("click", () => {
      this.#open(id);
    });

    for (const type of ["pointerenter", "focus"]) {
      button.addEventListener(type, () => {
        this.#light(id);
      });
    }

    for (const type of ["pointerleave", "blur"]) {
      button.addEventListener(type, () => {
        this.#light("");
      });
    }

    const word = { button, number, icon, text };

    this.#items.set(id, word);
    this.element.append(button);

    return word;
  }

  #plain() {
    for (const { button } of this.#items.values()) {
      button.removeAttribute("style");
      button.hidden = false;
    }
  }

  // Level with its box, pushed down off the one above, then up off the bottom
  #column() {
    const left = this.#painted.x + this.#painted.width + 16;

    const rows = this.#drawn
      .flatMap((each) => {
        const item = this.#items.get(each.comment.id)?.button;

        if (item === undefined) return [];

        item.removeAttribute("style");
        item.hidden = false;

        return {
          item,
          top: each.at.y - this.#size / 2,
          x: each.at.x,
          height: item.offsetHeight,
        };
      })
      .toSorted((a, b) => a.top - b.top || a.x - b.x);

    let next = 0;

    for (const row of rows) {
      row.top = Math.max(row.top, next, 0);
      next = row.top + row.height + 6;
    }

    let limit = this.#painted.y + this.#painted.height;

    for (const row of rows.toReversed()) {
      row.top = Math.max(0, Math.min(row.top, limit - row.height));
      limit = row.top - 6;
    }

    next = 0;

    for (const row of rows) {
      row.top = Math.max(row.top, next);
      next = row.top + row.height + 6;
      row.item.style.left = `${left}px`;
      row.item.style.top = `${row.top}px`;
    }

    this.#host.style.minHeight = `${Math.max(0, next - 6)}px`;
  }

  // Each bubble by its number, off every box and other bubble, or left out
  // until its number or box is pointed at
  #labels() {
    const painted = this.#painted;
    const half = this.#size / 2;
    const narrow = painted.width < 480;

    const taken: Rect[] = this.#drawn.map(({ at }) => ({
      x: at.x - half,
      y: at.y - half,
      width: this.#size,
      height: this.#size,
    }));

    const inside = (rect: Rect) =>
      rect.x >= painted.x &&
      rect.y >= painted.y &&
      rect.x + rect.width <= painted.x + painted.width &&
      rect.y + rect.height <= painted.y + painted.height;

    for (const { comment, rect, at } of this.#drawn) {
      const word = this.#items.get(comment.id);

      if (word === undefined) continue;

      const { button: item, number, text } = word;

      // A thumbs up alone is its icon
      text.hidden = comment.text === "";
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
      const put = (size: Size, joined: boolean, index: number) => {
        number.style.display = joined ? "none" : "";
        item.style.maxWidth = `${size[0]}rem`;
        item.style.setProperty("--lines", String(size[1]));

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

        return { spot: { x, y, width, height }, joined, size };
      };

      const free = ({ spot }: { spot: Rect }) =>
        inside(spot) &&
        taken.every((other) => overlap(spot, other) === 0) &&
        this.#drawn.every((each) => overlap(spot, inner(each.rect)) === 0);

      const find = () => {
        for (const joined of [true, false]) {
          for (const group of sizes) {
            for (let index = 0; index < (joined ? 5 : 3); index++) {
              for (const size of group) {
                const each = put(size, joined, index);

                if (free(each)) return each;
              }
            }
          }
        }

        return undefined;
      };

      const found = find();

      // One with no room shows only while it's pointed at
      const shown =
        found ??
        (this.#lit === comment.id ? put(sizes[0][0], true, 0) : undefined);

      if (shown === undefined) {
        item.hidden = true;
        continue;
      }

      const { spot, joined, size } = shown;

      number.style.display = joined ? "none" : "";
      item.style.maxWidth = `${size[0]}rem`;
      item.style.setProperty("--lines", String(size[1]));
      item.style.left = `${Math.max(painted.x, Math.min(spot.x, painted.x + painted.width - spot.width))}px`;
      item.style.top = `${Math.max(painted.y, spot.y)}px`;

      if (found) taken.push(found.spot);
    }
  }

  #light(id: string) {
    if (this.#lit === id || this.#host.getAttribute("words") === null) return;

    this.#lit = id;

    if (this.element.dataset["mode"] === "label") this.#labels();

    this.#mark();
  }

  #mark() {
    for (const { comment, box } of this.#drawn) {
      const lit = comment.id === this.#lit;

      box.toggleAttribute("data-lit", lit);
      this.#items.get(comment.id)?.button.toggleAttribute("data-lit", lit);
    }
  }
}
