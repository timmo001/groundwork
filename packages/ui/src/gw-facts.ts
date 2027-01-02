/**
 * `gw-facts`: label and value pairs, as a description list.
 * Docs: https://groundwork.timmo.dev/components/reports-and-plans#facts
 *
 * @module
 */
import { GwElement, css, h } from "./element.js";
import type {} from "./gw-mark.js";
import type {} from "./gw-skeleton.js";
import { dropMarks, keptMark, setMark } from "./kept-mark.js";
import type { MarkData } from "./mark.js";
import { animateHeight, fadeIn } from "./motion.js";
import { base } from "./styles.js";

export interface Fact {
  readonly label: string;
  readonly value: string;
  /** A `gw-mark` beside the value, such as a project's. Its name is the value unless it gives one. */
  readonly mark?: MarkData;
}

/** Widths for skeleton values, so the rows don't read as a solid block. */
const skeletonWidths = ["60%", "40%", "75%", "50%", "65%"];

/**
 * Label and value pairs, as a description list. While `loading`, `rows`
 * skeleton pairs stand in for them, keeping any labels already known. The
 * list glides to its new height and the values fade in once they've loaded.
 *
 * @element gw-facts
 * @summary Label and value pairs, as a description list.
 *
 * @attr {Fact[]} items - The pairs, as JSON: a `label`, a `value` and an optional `mark`.
 * @attr {boolean} loading - Shows skeleton pairs, keeping any labels already known.
 * @attr {number} rows - How many skeleton pairs while loading. Defaults to 4.
 *
 * @slot - `<dt>` and `<dd>` pairs, in place of `items`, for values with markup such as chips or code.
 *
 * @csspart list - The description list.
 * @csspart label - Each label.
 * @csspart value - Each value.
 * @csspart mark - A value's `gw-mark`.
 *
 * @cssprop --gw-facts-label-width - The labels' least width, so the values line up. Defaults to `7rem`.
 * @cssprop --gw-facts-label-max-width - The labels' greatest width, past which they wrap. Defaults to `50%`.
 */
export class GwFacts extends GwElement {
  static override properties = {
    items: { type: "json" },
    loading: { type: "boolean", reflect: true },
    rows: { type: "number" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
      }

      /* The labels grow to fit, up to the cap, so a long label wraps rather
         than squeezing its value down to a letter per line */
      dl {
        display: grid;
        grid-template-columns:
          fit-content(var(--gw-facts-label-max-width, 50%))
          1fr;
        gap: var(--gw-space-1) var(--gw-space-3);
        margin: 0;
        font-size: var(--gw-font-size-s);
      }

      dt,
      ::slotted(dt) {
        min-width: var(--gw-facts-label-width, 7rem);
        color: var(--gw-color-text-secondary);
        overflow-wrap: anywhere;
      }

      dd,
      ::slotted(dd) {
        min-width: 0;
        margin: 0;
        font-variant-numeric: var(--gw-font-figures);
        color: var(--gw-color-text-strong);
        overflow-wrap: anywhere;
      }

      /* A mark stands beside its value, centered on the first line */
      .marked {
        display: flex;
        gap: var(--gw-space-2);
        align-items: flex-start;
      }

      .marked > gw-mark {
        flex: none;
        margin-block: calc((1lh - var(--gw-mark-size, 1.25rem)) / 2);
      }

      .marked > span {
        min-width: 0;
      }
    `,
  ];

  declare items: readonly Fact[];
  declare loading: boolean;
  declare rows: number;

  readonly #list = h("dl", { part: "list" });

  readonly #marks = new Map<string, HTMLElement>();

  #rendered = false;

  constructor() {
    super();
    this.items = [];
    this.loading = false;
    this.rows = 4;
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#list);
  }

  protected override update(changed: ReadonlySet<string>) {
    const items = Array.isArray(this.items) ? this.items : [];
    const before = this.#rendered ? this.offsetHeight : 0;
    const loaded = this.#rendered && changed.has("loading") && !this.loading;

    if (this.loading) {
      const count = Math.max(this.rows, items.length);

      this.#list.setAttribute("aria-busy", "true");
      this.#list.replaceChildren(
        ...Array.from({ length: count }, (_, index) => [
          h(
            "dt",
            { part: "label" },
            items[index]?.label ??
              h("gw-skeleton-text", { style: "--gw-skeleton-width: 5rem" }),
          ),
          h(
            "dd",
            { part: "value" },
            h("gw-skeleton-text", {
              style: `--gw-skeleton-width: ${skeletonWidths[index % skeletonWidths.length]}`,
            }),
          ),
        ]).flat(),
      );
    } else {
      const seen = new Set<string>();

      const markFor = (item: Fact, mark: MarkData) => {
        const key = `${item.label}\0${item.value}`;

        if (!seen.has(key)) {
          seen.add(key);

          return keptMark(this.#marks, key, mark, item.value);
        }

        const element = h("gw-mark", { part: "mark" });

        setMark(element, mark, item.value);

        return element;
      };

      const beside = (item: Fact) =>
        item.mark === undefined
          ? [item.value]
          : [markFor(item, item.mark), h("span", {}, item.value)];

      this.#list.removeAttribute("aria-busy");
      dropMarks(
        this.#marks,
        items.map((item) => `${item.label}\0${item.value}`),
      );
      this.#list.replaceChildren(
        // The slot is display: contents, so slotted pairs join the grid
        h("slot"),
        ...items.flatMap((item) => {
          const marked = item.mark === undefined ? null : "marked";

          return [
            h("dt", { part: "label" }, item.label),
            loaded
              ? h(
                  "dd",
                  { part: "value" },
                  h("span", { class: marked }, ...beside(item)),
                )
              : h("dd", { part: "value", class: marked }, ...beside(item)),
          ];
        }),
      );
    }

    if (before > 0) animateHeight(this, before);

    if (loaded) {
      for (const value of this.#list.querySelectorAll("dd > span")) {
        if (value instanceof HTMLElement) fadeIn(value);
      }
    }

    this.#rendered = true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-facts": GwFacts;
  }
}
