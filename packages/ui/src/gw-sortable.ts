/**
 * `gw-sortable`: a list someone puts in order, by dragging each item's
 * handle, pressing it for a menu of moves, or moving it with the arrow keys.
 * Docs: https://groundwork.timmo.dev/components/sortable-list
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import type { GwButton } from "./gw-button.js";
import type { GwPopover } from "./gw-popover.js";
import { base, createIcon, setIconPath } from "./styles.js";

export interface SortableItem {
  readonly value: string;
  readonly label: string;
  /** A second line under the label. */
  readonly description?: string;
  /** SVG path data for an icon before the label. */
  readonly icon?: string;
}

// MDI's drag-vertical
const handleIcon =
  "M9,3H11V5H9V3M13,3H15V5H13V3M9,7H11V9H9V7M13,7H15V9H13V7M9,11H11V13H9V11M13,11H15V13H13V11M9,15H11V17H9V15M13,15H15V17H13V15M9,19H11V21H9V19M13,19H15V21H13V19Z";

// MDI's arrow-up, arrow-down, arrow-collapse-up and arrow-collapse-down
const upIcon =
  "M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z";

const downIcon =
  "M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z";

const topIcon =
  "M4.08,11.92L12,4L19.92,11.92L18.5,13.33L13,7.83V22H11V7.83L5.5,13.33L4.08,11.92M12,4H22V2H2V4H12Z";

const bottomIcon =
  "M19.92,12.08L12,20L4.08,12.08L5.5,10.67L11,16.17V2H13V16.17L18.5,10.66L19.92,12.08M12,20H2V22H22V20H12Z";

/** How far the pointer moves on a handle before a press becomes a drag. */
const dragSlop = 4;

/** The moves the menu offers, each its button's part. */
const moves = [
  "move-up",
  "move-down",
  "move-to-top",
  "move-to-bottom",
] as const;

type Move = (typeof moves)[number];

/** Fills `{name}` placeholders in a label from `values`. */
const fill = (template: string, values: Readonly<Record<string, string>>) =>
  template.replaceAll(/\{(\w+)\}/g, (match, name: string) =>
    Object.hasOwn(values, name) ? (values[name] ?? match) : match,
  );

/** An item's row and the pieces of it that change. */
interface Row {
  readonly row: HTMLLIElement;
  readonly handle: GwButton;
  readonly icon: SVGSVGElement;
  readonly label: HTMLSpanElement;
  readonly description: HTMLSpanElement;
  readonly slot: HTMLSlotElement;
}

/** The row being dragged and where the pointer took hold of it. */
interface Drag {
  readonly value: string;
  readonly pointer: number;
  /** How far down the row the pointer took hold. */
  readonly grip: number;
  /** Where the pointer took hold, to tell a press from a drag. */
  readonly x: number;
  readonly y: number;
  /** Whether it went past `dragSlop`; a press that didn't opens the menu. */
  moved: boolean;
}

/**
 * A list someone puts in order. Each item has a handle: drag it with a
 * mouse, pen or finger, or focus it and move the item with the arrow keys,
 * Home and End. A press on a handle without a drag, or Enter or Space on it,
 * opens a menu with Move up, Move down, Move to top and Move to bottom, so
 * one tap or click moves an item too. The other items make way as it passes,
 * and each move by key or from the menu is announced. It fires `change` once
 * an item lands somewhere new, with `items` in the new order.
 *
 * Items take a label, and optionally a description and an icon. Content of
 * the page's own, such as a chip or a button, goes at the end of an item in
 * the slot named `end-` and its value.
 *
 * @element gw-sortable
 * @summary A list put in order by dragging, a menu of moves, or the arrow keys.
 *
 * @attr {string} label - The list's accessible name.
 * @attr {SortableItem[]} items - The items, in order, as JSON.
 * @attr {boolean} disabled - Stops the items moving.
 * @attr {string} handle-icon - SVG path data for the handles' icon. Defaults to a grip.
 * @attr {string} handle-label - Each handle's name, with `{label}` for its item's. Defaults to `Move {label}`.
 * @attr {string} moved-label - What's announced after a move by key or from the menu, with `{label}`, `{position}` and `{count}`. Defaults to `{label}, {position} of {count}`.
 * @attr {string} move-up-label - The menu's Move up button. Defaults to `Move up`.
 * @attr {string} move-down-label - The menu's Move down button. Defaults to `Move down`.
 * @attr {string} move-to-top-label - The menu's Move to top button. Defaults to `Move to top`.
 * @attr {string} move-to-bottom-label - The menu's Move to bottom button. Defaults to `Move to bottom`.
 * @attr {string} empty-label - What it says with no items. Defaults to `Nothing to sort`.
 *
 * @slot end-{value} - Content of the page's own at the end of the item with that value.
 *
 * @csspart list - The list.
 * @csspart item - Each item's row, also named `dragging` while it's dragged.
 * @csspart handle - Each item's handle, a `gw-button`.
 * @csspart item-icon - An item's icon.
 * @csspart label - An item's label.
 * @csspart description - An item's second line.
 * @csspart none - What it says with no items.
 * @csspart move-menu - The menu a press on a handle opens, a `gw-popover` headed with the item's label.
 * @csspart move-up - Its Move up button, a `gw-button`.
 * @csspart move-down - Its Move down button, a `gw-button`.
 * @csspart move-to-top - Its Move to top button, a `gw-button`.
 * @csspart move-to-bottom - Its Move to bottom button, a `gw-button`.
 *
 * @cssprop --gw-sortable-gap - The space between items. Defaults to `--gw-space-2`.
 * @cssprop --gw-sortable-item-background - An item's background. Defaults to `--gw-color-surface-raised`.
 * @cssprop --gw-sortable-item-radius - An item's corners. Defaults to `--gw-radius-control`.
 * @cssprop --gw-sortable-handle-scale - Scales the handles, around 1 for medium. Defaults to `0.8`, small.
 * @cssprop --gw-sortable-dragging-shadow - The shadow under the item being dragged. Defaults to `--gw-shadow-m`.
 *
 * @fires {Event} change - When an item moves somewhere new. Read `items`.
 */
export class GwSortable extends GwElement {
  static override properties = {
    label: {},
    items: { type: "json" },
    disabled: { type: "boolean", reflect: true },
    handleIcon: { attribute: "handle-icon" },
    handleLabel: { attribute: "handle-label" },
    movedLabel: { attribute: "moved-label" },
    moveUpLabel: { attribute: "move-up-label" },
    moveDownLabel: { attribute: "move-down-label" },
    moveToTopLabel: { attribute: "move-to-top-label" },
    moveToBottomLabel: { attribute: "move-to-bottom-label" },
    emptyLabel: { attribute: "empty-label" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
      }

      ol {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: var(--gw-sortable-gap, var(--gw-space-2));
        padding: 0;
        margin: 0;
        list-style: none;
      }

      li {
        position: relative;
        display: flex;
        gap: var(--gw-space-3);
        align-items: center;
        padding: var(--gw-space-1) var(--gw-space-3) var(--gw-space-1)
          var(--gw-space-1);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-strong);
        background: var(
          --gw-sortable-item-background,
          var(--gw-color-surface-raised)
        );
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-sortable-item-radius, var(--gw-radius-control));
      }

      /* Making way for the item being dragged, from where it was */
      li.settling {
        transition: translate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      li.dragging {
        z-index: 1;
        box-shadow: var(--gw-sortable-dragging-shadow, var(--gw-shadow-m));
      }

      .handle {
        --gw-button-scale: var(--gw-sortable-handle-scale, 0.8);

        cursor: grab;
        touch-action: none;
      }

      li.dragging .handle {
        cursor: grabbing;
      }

      :host([disabled]) .handle {
        cursor: not-allowed;
      }

      li > .icon {
        color: var(--gw-color-text-primary);
      }

      .text {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
      }

      .text span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .description {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      .none {
        padding: var(--gw-space-6) var(--gw-space-4);
        color: var(--gw-color-text-secondary);
        text-align: center;
      }

      .status {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .moves {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
      }

      .moves gw-button {
        justify-content: start;
      }

      /* Forced colors drop the shadow, so the dragged item takes an outline
         in the system's selection color instead */
      @media (forced-colors: active) {
        li.dragging {
          outline: var(--gw-focus-width) solid Highlight;
        }
      }
    `,
  ];

  declare label: string;
  declare items: readonly SortableItem[];
  declare disabled: boolean;
  declare handleIcon: string;
  declare handleLabel: string;
  declare movedLabel: string;
  declare moveUpLabel: string;
  declare moveDownLabel: string;
  declare moveToTopLabel: string;
  declare moveToBottomLabel: string;
  declare emptyLabel: string;

  constructor() {
    super();
    this.label = "";
    this.items = [];
    this.disabled = false;
    this.handleIcon = handleIcon;
    this.handleLabel = "Move {label}";
    this.movedLabel = "{label}, {position} of {count}";
    this.moveUpLabel = "Move up";
    this.moveDownLabel = "Move down";
    this.moveToTopLabel = "Move to top";
    this.moveToBottomLabel = "Move to bottom";
    this.emptyLabel = "Nothing to sort";
  }

  readonly #list = h("ol", { part: "list" });

  readonly #none = h("div", { class: "none", part: "none", hidden: true });

  readonly #status = h("div", { class: "status", role: "status" });

  /** Each item's row, by value, kept across updates so focus stays put. */
  readonly #rows = new Map<string, Row>();

  #drag: Drag | undefined;

  /** A handle pressed and let go without a drag, until its click opens the menu. */
  #pressed: string | undefined;

  readonly #moves = {
    "move-up": this.#moveButton("move-up", upIcon),
    "move-down": this.#moveButton("move-down", downIcon),
    "move-to-top": this.#moveButton("move-to-top", topIcon),
    "move-to-bottom": this.#moveButton("move-to-bottom", bottomIcon),
  } satisfies Record<Move, GwButton>;

  readonly #menu: GwPopover = h(
    "gw-popover",
    { part: "move-menu", fit: true },
    h("div", { class: "moves" }, ...Object.values(this.#moves)),
  );

  /** The item the menu is open for. */
  #menuValue: string | undefined;

  /** The items with a value, the first of each, as the list shows them. */
  #shown(): readonly SortableItem[] {
    const items = Array.isArray(this.items) ? this.items : [];
    const seen = new Set<string>();

    return items.filter((item) => {
      if (seen.has(item.value)) return false;

      seen.add(item.value);

      return true;
    });
  }

  #rowFor(item: SortableItem) {
    const existing = this.#rows.get(item.value);

    if (existing !== undefined) return existing;

    const handle = h("gw-button", {
      class: "handle",
      part: "handle",
      variant: "neutral",
      appearance: "plain",
      labels: "hide",
    });

    const parts = {
      handle,
      icon: createIcon("", { part: "item-icon" }),
      label: h("span", { part: "label" }),
      description: h("span", { class: "description", part: "description" }),
      slot: h("slot"),
    };

    const row = h(
      "li",
      { part: "item" },
      handle,
      parts.icon,
      h("span", { class: "text" }, parts.label, parts.description),
      parts.slot,
    );

    handle.addEventListener("keydown", (event) => this.#key(event, item.value));
    handle.addEventListener("pointerdown", (event) =>
      this.#grab(event, item.value),
    );

    const made: Row = { row, ...parts };

    this.#rows.set(item.value, made);

    return made;
  }

  /** The values in the order the rows stand in now. */
  #order() {
    const byRow = new Map<Element, string>(
      [...this.#rows].map(([value, { row }]) => [row, value]),
    );

    return [...this.#list.children].flatMap((row) => {
      const value = byRow.get(row);

      return value === undefined ? [] : [value];
    });
  }

  /** Puts the items in the rows' order, firing `change` if it moved. */
  #commit() {
    const order = this.#order();
    const shown = this.#shown();

    if (order.every((value, index) => shown[index]?.value === value)) return;

    const byValue = new Map(shown.map((item) => [item.value, item]));

    this.items = order.flatMap((value) => {
      const item = byValue.get(value);

      return item === undefined ? [] : [item];
    });
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  /**
   * Moves a row to `index`, sliding the rows it passes from where they
   * were, so they make way rather than jump.
   */
  #place(row: HTMLLIElement, index: number) {
    const rows = [...this.#list.children].flatMap((each) =>
      each instanceof HTMLElement && each !== row ? [each] : [],
    );

    const before = new Map(rows.map((each) => [each, each.offsetTop]));

    this.#list.insertBefore(row, rows[index] ?? null);

    for (const [each, top] of before) {
      const shift = top - each.offsetTop;

      if (shift === 0) continue;

      each.classList.remove("settling");
      each.style.translate = `0 ${shift}px`;
      // Read back, so the browser takes the shift before it slides away
      each.getBoundingClientRect();
      each.classList.add("settling");
      each.style.translate = "";
    }
  }

  #key(event: KeyboardEvent, value: string) {
    if (this.disabled) return;

    const found = this.#rows.get(value);
    const order = this.#order();
    const index = order.indexOf(value);
    const last = order.length - 1;

    const to = {
      ArrowUp: index - 1,
      ArrowDown: index + 1,
      Home: 0,
      End: last,
    }[event.key];

    if (found === undefined || to === undefined) return;

    event.preventDefault();

    if (this.#move(value, to)) {
      // Moving the row takes the focus off its handle
      found.handle.focus();
    }
  }

  /**
   * Moves an item to `index`, tells the page and announces where it went.
   * Returns whether it moved.
   */
  #move(value: string, to: number) {
    const found = this.#rows.get(value);
    const order = this.#order();
    const index = order.indexOf(value);

    if (
      found === undefined ||
      index < 0 ||
      to < 0 ||
      to >= order.length ||
      to === index
    ) {
      return false;
    }

    this.#place(found.row, to);
    this.#commit();

    const item = this.#shown().find((each) => each.value === value);

    this.#status.textContent = fill(this.movedLabel, {
      label: item?.label ?? value,
      position: String(to + 1),
      count: String(order.length),
    });

    return true;
  }

  #moveButton(part: Move, icon: string) {
    const button = h("gw-button", {
      part,
      icon,
      appearance: "plain",
      variant: "neutral",
    });

    button.addEventListener("click", () => this.#menuMove(part));

    return button;
  }

  /** Where a move from the menu takes the item at `index` of `count`. */
  static #target(move: Move, index: number, count: number) {
    return {
      "move-up": index - 1,
      "move-down": index + 1,
      "move-to-top": 0,
      "move-to-bottom": count - 1,
    }[move];
  }

  /** Disables the moves that would leave the menu's item where it is. */
  #labelMoves() {
    const value = this.#menuValue;
    const order = this.#order();
    const index = value === undefined ? -1 : order.indexOf(value);

    for (const move of moves) {
      const to = GwSortable.#target(move, index, order.length);

      this.#moves[move].disabled =
        this.disabled ||
        index < 0 ||
        to < 0 ||
        to >= order.length ||
        to === index;
    }
  }

  /** Opens the menu of moves beside an item's handle. */
  #openMenu(value: string) {
    const found = this.#rows.get(value);
    const item = this.#shown().find((each) => each.value === value);

    if (this.disabled || found === undefined || item === undefined) return;

    this.#menuValue = value;
    setAttribute(this.#menu, "heading", item.label);
    this.#labelMoves();
    this.#menu.show(found.handle);
  }

  /**
   * Move up and Move down keep the menu open to press again, as the arrow
   * keys would; Move to top and Move to bottom close it, and the focus goes
   * back to the item's handle.
   */
  #menuMove(move: Move) {
    const value = this.#menuValue;

    if (value === undefined) return;

    const order = this.#order();
    const to = GwSortable.#target(move, order.indexOf(value), order.length);

    this.#move(value, to);

    if (move === "move-to-top" || move === "move-to-bottom") {
      this.#menu.close();

      return;
    }

    this.#labelMoves();

    // At the end of the list, the focus goes to the move still open to it
    if (this.#moves[move].disabled) {
      this.#moves[move === "move-up" ? "move-down" : "move-up"].focus();
    }
  }

  /**
   * A press on a handle that didn't drag opens the menu on its click, as do
   * Enter, Space and assistive technology, whose clicks come without a press.
   */
  readonly #onClick = (event: MouseEvent) => {
    const pressed = this.#pressed;

    this.#pressed = undefined;

    if (pressed !== undefined) {
      this.#openMenu(pressed);

      return;
    }

    if (event.detail !== 0) return;

    const path = event.composedPath();

    const value = [...this.#rows].find(([, { handle }]) =>
      path.includes(handle),
    )?.[0];

    if (value !== undefined) this.#openMenu(value);
  };

  #grab(event: PointerEvent, value: string) {
    const found = this.#rows.get(value);

    if (
      this.disabled ||
      found === undefined ||
      this.#drag !== undefined ||
      !event.isPrimary ||
      event.button !== 0
    ) {
      return;
    }

    event.preventDefault();

    const { row } = found;

    this.#pressed = undefined;
    this.#drag = {
      value,
      pointer: event.pointerId,
      grip: event.clientY - row.getBoundingClientRect().top,
      x: event.clientX,
      y: event.clientY,
      moved: false,
    };

    // The host takes the pointer, since moving the row out of the way
    // would drop a capture held by its handle
    this.setPointerCapture(event.pointerId);
    // It follows the pointer straight away, rather than sliding after it
    row.classList.remove("settling");
    row.classList.add("dragging");
    row.part.add("dragging");

    const move = (moved: PointerEvent) => {
      if (moved.pointerId === this.#drag?.pointer) this.#follow(moved);
    };

    const release = (released: PointerEvent) => {
      if (released.pointerId !== this.#drag?.pointer) return;

      this.removeEventListener("pointermove", move);
      this.removeEventListener("pointerup", release);
      this.removeEventListener("pointercancel", release);
      this.#drop(released.type === "pointerup");
    };

    this.addEventListener("pointermove", move);
    this.addEventListener("pointerup", release);
    this.addEventListener("pointercancel", release);
  }

  /** Keeps the dragged row under the pointer, moving it past the rows it crosses. */
  #follow(event: PointerEvent) {
    const drag = this.#drag;

    const row =
      drag === undefined ? undefined : this.#rows.get(drag.value)?.row;

    if (drag === undefined || row === undefined) return;

    if (
      Math.hypot(event.clientX - drag.x, event.clientY - drag.y) >= dragSlop
    ) {
      drag.moved = true;
    }

    const top =
      event.clientY - this.#list.getBoundingClientRect().top - drag.grip;

    const middle = top + row.offsetHeight / 2;

    const others = [...this.#list.children].filter(
      (each): each is HTMLElement =>
        each !== row && each instanceof HTMLElement,
    );

    // Where its middle falls among the others' middles
    const index = others.filter(
      (each) => each.offsetTop + each.offsetHeight / 2 < middle,
    ).length;

    if ((others[index] ?? null) !== row.nextElementSibling) {
      this.#place(row, index);
    }

    row.style.translate = `0 ${top - row.offsetTop}px`;
  }

  /** Lets go of the dragged row; `released` for a pointer let go rather than cancelled. */
  #drop(released: boolean) {
    const drag = this.#drag;

    const row =
      drag === undefined ? undefined : this.#rows.get(drag.value)?.row;

    this.#drag = undefined;

    if (row === undefined || drag === undefined) return;

    // A press that never became a drag opens the menu, on the click it fires:
    // opened now, a tap's click would land on the menu's scrim and close it
    if (released && !drag.moved) this.#pressed = drag.value;

    row.classList.remove("dragging");
    row.part.remove("dragging");
    // Slides into its place from where it was let go
    row.classList.add("settling");
    row.style.translate = "";
    this.#commit();
  }

  protected override create(root: ShadowRoot) {
    this.addEventListener("click", this.#onClick);
    this.#menu.addEventListener("close", (event) => {
      // The menu's own, not the list's, so an overlay around it stays open
      event.stopPropagation();
      this.#menuValue = undefined;
    });
    root.append(this.#list, this.#none, this.#status, this.#menu);
  }

  protected override update(changed: ReadonlySet<string>) {
    const shown = this.#shown();

    setAttribute(this.#list, "aria-label", this.label || null);
    this.#none.hidden = shown.length > 0;
    this.#none.textContent = this.emptyLabel;

    if (changed.has("items")) {
      const values = new Set(shown.map((item) => item.value));

      for (const [value, { row }] of this.#rows) {
        if (!values.has(value)) {
          row.remove();
          this.#rows.delete(value);
        }
      }

      // Only rows out of place move, so a focused handle keeps its focus
      let at = this.#list.firstElementChild;

      for (const item of shown) {
        const { row } = this.#rowFor(item);

        if (at === row) at = row.nextElementSibling;
        else this.#list.insertBefore(row, at);
      }
    }

    for (const item of shown) {
      const found = this.#rowFor(item);

      setIconPath(found.icon, item.icon ?? "");
      setAttribute(found.icon, "hidden", !item.icon);
      found.label.textContent = item.label;
      found.description.textContent = item.description ?? "";
      found.description.hidden = !item.description;
      found.slot.name = `end-${item.value}`;
      found.handle.icon = this.handleIcon;
      found.handle.disabled = this.disabled;
      found.handle.textContent = fill(this.handleLabel, { label: item.label });
    }

    this.#moves["move-up"].textContent = this.moveUpLabel;
    this.#moves["move-down"].textContent = this.moveDownLabel;
    this.#moves["move-to-top"].textContent = this.moveToTopLabel;
    this.#moves["move-to-bottom"].textContent = this.moveToBottomLabel;

    // The menu's item gone, or the list disabled, closes it
    const value = this.#menuValue;

    if (value !== undefined) {
      if (this.disabled || !shown.some((item) => item.value === value)) {
        this.#menu.close();
      } else {
        this.#labelMoves();
      }
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-sortable": GwSortable;
  }
}
