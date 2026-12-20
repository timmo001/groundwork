/**
 * `gw-nav-list`: a list of links down the side of a page, in groups under
 * headings, each with an icon and a count, folding open to their children.
 * Docs: https://groundwork.timmo.dev/components/nav-list
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-chip.js";
import { listIndex } from "./keys.js";
import { getStorage } from "./storage.js";
import { base, createIcon, targetArea, type Tone } from "./styles.js";

// MDI's chevron-right
const chevronIcon =
  "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";

/** One entry in a nav list: a link, a button, or a heading over a group. */
export interface NavItem {
  readonly label: string;
  /** Where it goes. Without one it's a button that fires `pick`, or a heading with `heading`. */
  readonly href?: string;
  /** What names it in `current`, `pick` and what's kept open. Defaults to `href`, then `label`. */
  readonly value?: string;
  /** SVG path data for an icon before the label. */
  readonly icon?: string;
  /** A count at the end of the row, such as how many pages a group holds. */
  readonly count?: string | number;
  /** The count's tone. Set, the count draws as a chip of that tone; unset, as plain text. */
  readonly countTone?: Tone;
  /** A short tag before the label, such as the project a row belongs to. */
  readonly tag?: string;
  /** The tag's tone. Defaults to `neutral`. */
  readonly tagTone?: Tone;
  /** A chip's text after the label, such as "2 to file". */
  readonly chip?: string;
  /** The chip's tone. Defaults to `neutral`. */
  readonly chipTone?: Tone;
  /** A heading over the items in `children`, which never fold away. */
  readonly heading?: boolean;
  /** The items under it, shown when it's open. */
  readonly children?: readonly NavItem[];
  /** Starts it open. One holding the current item starts open anyway. */
  readonly open?: boolean;
}

/** What names an item: its `value`, else its `href`, else its `label`. */
export const navItemKey = (item: NavItem) =>
  item.value ?? item.href ?? item.label;

const holds = (item: NavItem, current: string): boolean =>
  (item.children ?? []).some(
    (child) => navItemKey(child) === current || holds(child, current),
  );

/**
 * A list of links down the side of a page, such as a knowledge base's
 * groups and pages: headings over groups, and rows with an icon, a label, an
 * optional chip and a count at the end, plain or, with `countTone`, a chip
 * of that tone. A row's `tag` is a chip before its
 * label, such as the project it belongs to; when the row is too narrow for
 * both, the label moves onto its own line under the tag rather than
 * shrinking away. A row with `children` has a chevron
 * that folds them open, and Left and Right fold and open it from the
 * keyboard. `current`, an item's `href` or `value`, marks the page you're on
 * with `aria-current="page"` and opens it and every row above it, so the
 * page's own children, such as its headings, show under it.
 *
 * Rows with an `href` are real links, so they open in a new tab, crawl and
 * route like any other; rows without one are buttons. Both fire `pick`. The
 * arrow keys, Home and End move between the rows that show. With
 * `storage-key` it keeps which rows someone folded or opened in this
 * browser, so the list comes back as they left it.
 *
 * Set `items` as a property, or as JSON in the attribute.
 *
 * @element gw-nav-list
 * @summary A list of links down the side of a page, in groups that fold open.
 *
 * @attr {NavItem[]} items - The items, as JSON.
 * @attr {string} current - The `href` or `value` of the page you're on.
 * @attr {string} label - The list's accessible name. Defaults to `Navigation`.
 * @attr {string} storage-key - Keeps the rows someone folded or opened in `localStorage` under this key.
 *
 * @csspart nav - The `<nav>` around the list.
 * @csspart list - Each list, the top one and each row's children.
 * @csspart heading - A heading over a group.
 * @csspart row - Each row, holding its chevron and link.
 * @csspart current - The current row, with `row`.
 * @csspart toggle - A row's chevron button that folds its children.
 * @csspart link - A row's link or button.
 * @csspart icon - A row's icon.
 * @csspart text - A row's tag and label together, in a row with a `tag`.
 * @csspart tag - A row's tag before its label, a `gw-chip`.
 * @csspart label - A row's label.
 * @csspart chip - A row's chip, a `gw-chip`.
 * @csspart count - A row's count, a `gw-chip` when it has a `countTone`.
 *
 * @cssprop --gw-nav-list-row-height - A row's height. Defaults to `2.25rem`.
 * @cssprop --gw-nav-list-indent - How far each level of children steps in. Defaults to `1.25rem`.
 * @cssprop --gw-nav-list-current-background - The current row's fill. Defaults to `--gw-color-fill-accent-quiet`.
 * @cssprop --gw-nav-list-current-color - The current row's text. Defaults to `--gw-color-text-strong`.
 * @cssprop --gw-nav-list-chip-scale - Scales the chips, around 1 for medium. Defaults to `0.6`, xs.
 * @cssprop --gw-nav-list-label-min - The least width a label keeps beside a tag before it moves under it. Defaults to `6em`.
 * @cssprop --gw-target-min - A row's least hit area on a touch screen. The theme sets it; `0px` turns it off.
 *
 * @fires {CustomEvent<{ value: string, href: string | undefined }>} pick - When a row is pressed, with its `value` and `href`. A link still follows its `href` unless the listener prevents it.
 * @fires {CustomEvent<{ value: string, open: boolean }>} toggle - When a row folds or opens, with its `value` and whether it's open.
 */
export class GwNavList extends GwElement {
  static override properties = {
    items: { type: "json" },
    current: { reflect: true },
    label: {},
    storageKey: { attribute: "storage-key" },
  } as const;

  static override styles = [
    base,
    targetArea(".link, .toggle"),
    css`
      :host {
        display: block;
        font-size: var(--gw-font-size-m);
      }

      ul {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 0;
        margin: 0;
        list-style: none;
      }

      ul[hidden] {
        display: none;
      }

      .heading {
        margin: var(--gw-space-4) 0 var(--gw-space-1);
        padding-inline: var(--gw-space-2);
        font-size: var(--gw-font-size-xs);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }

      li:first-child > .heading {
        margin-block-start: 0;
      }

      .row {
        display: flex;
        align-items: center;
        min-height: var(--gw-nav-list-row-height, 2.25rem);
        padding-inline-start: calc(
          var(--depth, 0) * var(--gw-nav-list-indent, 1.25rem)
        );
        border-radius: var(--gw-radius-control);
      }

      .row:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      .row.current {
        background: var(
          --gw-nav-list-current-background,
          var(--gw-color-fill-accent-quiet)
        );
      }

      .toggle,
      .spacer {
        flex: none;
        width: 1.5rem;
        align-self: stretch;
      }

      .toggle {
        position: relative;
        display: grid;
        place-items: center;
        padding: 0;
        color: var(--gw-color-text-secondary);
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-control);
        --gw-icon-size: 1rem;
      }

      .toggle:hover {
        color: var(--gw-color-text-primary);
      }

      .toggle:focus-visible,
      .link:focus-visible {
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .toggle .icon {
        transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .toggle[aria-expanded="true"] .icon {
        rotate: 90deg;
      }

      :host(:dir(rtl)) .toggle[aria-expanded="false"] .icon {
        rotate: 180deg;
      }

      .link {
        position: relative;
        display: flex;
        flex: 1;
        gap: var(--gw-space-2);
        align-items: center;
        min-width: 0;
        min-height: var(--gw-nav-list-row-height, 2.25rem);
        padding: 0 var(--gw-space-2);
        font: inherit;
        color: var(--gw-color-text-primary);
        text-align: start;
        text-decoration: none;
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-control);
        --gw-icon-size: 1.15rem;
      }

      .row.indented .link {
        padding-inline-start: 0;
      }

      .row.current .link {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-nav-list-current-color, var(--gw-color-text-strong));
      }

      .link .icon {
        color: var(--gw-color-text-secondary);
      }

      .row.current .link .icon {
        color: var(--gw-color-accent);
      }

      .label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* A tag and its label share a line while the label keeps its least
         width, and the label moves under the tag when it can't */
      .text {
        display: flex;
        flex: 1;
        flex-wrap: wrap;
        gap: 2px var(--gw-space-2);
        align-items: center;
        min-width: 0;
        padding-block: var(--gw-space-1);
      }

      .text .label {
        flex-basis: 0;
        min-width: min(var(--gw-nav-list-label-min, 6em), 100%);
      }

      gw-chip {
        flex: none;
        --gw-chip-scale: var(--gw-nav-list-chip-scale, 0.6);
      }

      .count {
        flex: none;
        font-size: var(--gw-font-size-s);
        font-variant-numeric: tabular-nums;
        color: var(--gw-color-text-secondary);
      }

      @media (forced-colors: active) {
        .row.current {
          outline: var(--gw-border-width) solid Highlight;
          forced-color-adjust: none;
          background: Highlight;
        }

        .row.current .link,
        .row.current .link .icon,
        .row.current .count {
          color: HighlightText;
        }

        .row:hover {
          outline: var(--gw-border-width) solid CanvasText;
        }
      }
    `,
  ];

  declare items: readonly NavItem[];
  /** The `href` or `value` of the page you're on. */
  declare current: string;
  /** The list's accessible name. */
  declare label: string;
  /** Keeps the rows someone folded or opened under this key. */
  declare storageKey: string;

  readonly #nav = h("nav", { part: "nav" });

  /** Rows someone folded or opened, by key, over how each starts. */
  #chosen = new Map<string, boolean>();

  constructor() {
    super();
    this.items = [];
    this.current = "";
    this.label = "Navigation";
    this.storageKey = "";
  }

  /** Whether a row with children shows them. */
  #isOpen(item: NavItem) {
    const key = navItemKey(item);

    // The current row opens too, so its own children, such as the page's
    // headings, show under it as an outline
    return (
      this.#chosen.get(key) ??
      (item.open === true ||
        (this.current !== "" &&
          (key === this.current || holds(item, this.current))))
    );
  }

  /** Folds or opens a row, keeping the choice under `storage-key`. */
  #setOpen(item: NavItem, open: boolean) {
    const key = navItemKey(item);

    this.#chosen.set(key, open);

    if (this.storageKey !== "")
      getStorage().set(this.storageKey, Object.fromEntries(this.#chosen));

    this.#render(key, "toggle");
    this.dispatchEvent(
      new CustomEvent("toggle", {
        detail: { value: key, open },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #row(item: NavItem, depth: number, indented: boolean, id: string) {
    const key = navItemKey(item);
    const children = item.children ?? [];
    const current = this.current !== "" && key === this.current;
    const open = children.length > 0 && this.#isOpen(item);

    const label = h("span", { class: "label", part: "label" }, item.label);

    const content = [
      item.icon === undefined ? null : createIcon(item.icon, { part: "icon" }),
      item.tag === undefined
        ? label
        : h(
            "span",
            { class: "text", part: "text" },
            h(
              "gw-chip",
              { part: "tag", tone: item.tagTone ?? "neutral" },
              item.tag,
            ),
            label,
          ),
      item.chip === undefined
        ? null
        : h(
            "gw-chip",
            { part: "chip", tone: item.chipTone ?? "neutral" },
            item.chip,
          ),
      item.count === undefined
        ? null
        : item.countTone === undefined
          ? h("span", { class: "count", part: "count" }, String(item.count))
          : h(
              "gw-chip",
              { part: "count", tone: item.countTone },
              String(item.count),
            ),
    ];

    const link =
      item.href === undefined
        ? h(
            "button",
            { type: "button", class: "link", part: "link", "data-key": key },
            ...content,
          )
        : h(
            "a",
            {
              class: "link",
              part: "link",
              href: item.href,
              "data-key": key,
              "aria-current": current ? "page" : null,
            },
            ...content,
          );

    link.addEventListener("click", (event) => {
      const followed = this.dispatchEvent(
        new CustomEvent("pick", {
          detail: { value: key, href: item.href },
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );

      if (!followed) event.preventDefault();
    });

    const toggle =
      children.length === 0
        ? indented
          ? h("span", { class: "spacer" })
          : null
        : h(
            "button",
            {
              type: "button",
              class: "toggle",
              part: "toggle",
              "data-key": key,
              "aria-expanded": String(open),
              "aria-controls": id,
              "aria-label": item.label,
            },
            createIcon(chevronIcon),
          );

    toggle?.addEventListener("click", () => this.#setOpen(item, !open));

    const row = h(
      "div",
      {
        class: [
          "row",
          current ? "current" : "",
          toggle === null ? "" : "indented",
        ].join(" "),
        part: current ? "row current" : "row",
        style: `--depth: ${depth}`,
      },
      toggle,
      link,
    );

    return h(
      "li",
      {},
      row,
      children.length === 0 ? null : this.#list(children, depth + 1, id, !open),
    );
  }

  #list(
    items: readonly NavItem[],
    depth: number,
    id: string,
    hidden = false,
  ): HTMLUListElement {
    const indented = items.some((item) => (item.children ?? []).length > 0);

    return h(
      "ul",
      { part: "list", id, hidden },
      ...items.map((item, index) => {
        const childId = `${id}-${index}`;

        if (item.heading !== true)
          return this.#row(item, depth, indented, childId);

        const headingId = `${childId}-heading`;

        const group = this.#list(item.children ?? [], depth, childId);

        group.setAttribute("aria-labelledby", headingId);

        return h(
          "li",
          {},
          h(
            "p",
            { class: "heading", part: "heading", id: headingId },
            item.label,
          ),
          group,
        );
      }),
    );
  }

  /** Draws the list again, keeping the focus on the same row's control. */
  #render(focusKey?: string, focusClass?: string) {
    const active = this.shadowRoot?.activeElement;
    const key = focusKey ?? active?.getAttribute("data-key") ?? undefined;

    const kind =
      focusClass ?? (active?.classList.contains("toggle") ? "toggle" : "link");

    this.#nav.replaceChildren(this.#list(this.items, 0, "nav"));

    if (key === undefined || (focusKey === undefined && active == null)) return;

    this.#controlFor(key, kind)?.focus();
  }

  /** The rows' links, or their chevrons, as `kind` says. */
  #controls(kind: string) {
    return [...this.#nav.querySelectorAll(`.${kind}`)].filter(
      (control) => control instanceof HTMLElement,
    );
  }

  #controlFor(key: string, kind: string) {
    return this.#controls(kind).find(
      (control) => control.dataset["key"] === key,
    );
  }

  /** The item a key names, anywhere in the tree. */
  #find(key: string, items = this.items): NavItem | undefined {
    for (const item of items) {
      if (navItemKey(item) === key) return item;

      const found = this.#find(key, item.children ?? []);

      if (found !== undefined) return found;
    }

    return undefined;
  }

  readonly #onKeydown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const links = this.#controls("link").filter(
      (link) => link.closest("ul[hidden]") === null,
    );

    const active = this.shadowRoot?.activeElement;
    const key = active?.getAttribute("data-key") ?? "";
    const index = links.findIndex((link) => link.dataset["key"] === key);

    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      const item = this.#find(key);

      if (item === undefined || (item.children ?? []).length === 0) return;

      const rtl = getComputedStyle(this).direction === "rtl";
      const opening = (event.key === "ArrowRight") !== rtl;

      if (opening !== this.#isOpen(item)) {
        event.preventDefault();
        this.#setOpen(item, opening);
        this.#controlFor(key, "link")?.focus();
      }

      return;
    }

    const next = listIndex(event.key, Math.max(index, 0), links.length);

    if (next === undefined) return;

    event.preventDefault();
    links[next]?.focus();
  };

  protected override create(root: ShadowRoot) {
    this.#nav.addEventListener("keydown", this.#onKeydown);
    root.append(this.#nav);
  }

  protected override update(changed: ReadonlySet<string>) {
    // What was kept wins over how the list starts
    if (changed.has("storageKey") && this.storageKey !== "") {
      const kept = getStorage().get(this.storageKey);

      // Only rows kept as open or folded; anything else kept is ignored
      this.#chosen = new Map(
        kept instanceof Object && !Array.isArray(kept)
          ? Object.entries(kept).flatMap(([key, open]) =>
              open === true || open === false ? [[key, open] as const] : [],
            )
          : [],
      );
    }

    setAttribute(this.#nav, "aria-label", this.label);

    if (
      changed.has("items") ||
      changed.has("current") ||
      changed.has("storageKey")
    ) {
      this.#render();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-nav-list": GwNavList;
  }
}
