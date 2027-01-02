/**
 * `gw-context-menu`: a menu of actions for what's under the pointer, opened
 * by right-click, the menu key or a long press.
 * Docs: https://groundwork.timmo.dev/components/context-menu
 *
 * @module
 */
import { defaultSheetBelow, defaultSheetBelowHeight } from "./adaptive.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import { deepFocus, isMenuKey, typingTargets } from "./keys.js";
import { LongPress, Menu, menuStyles, type MenuItem } from "./menu.js";
import {
  type SheetOpenAt,
  type SheetResize,
  sheetDefaults,
  sheetProperties,
} from "./sheet-drag.js";
import { base } from "./styles.js";

/** The space kept between the menu and the window's edges, in pixels. */
const edge = 8;

/** A point on the screen, in the viewport's pixels, such as where a right-click landed. */
export interface ContextMenuPoint {
  readonly x: number;
  readonly y: number;
}

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

const isElement = (node: EventTarget) => node instanceof Element;

/**
 * A menu of actions for the rows or region it wraps, opened by right-click,
 * the ContextMenu key or Shift+F10 on the focused row, or a long press on a
 * touch screen. It's `gw-menu-button`'s menu, with the same items, actions,
 * separators, groups, keys and bottom sheet on a narrow or short screen,
 * opened at the pointer, or at the row for the keyboard, and kept on screen.
 *
 * Wrap the region in it. With `targets`, a CSS selector such as `li`, only
 * those elements open it, and `open` fires first with the one it's for, so
 * the app sets `items` for that row, or calls `preventDefault()` to leave
 * the browser's own menu. Choosing an item fires `select` with its `value`
 * and the `target`. Nothing outside a target, in a text field or on
 * selected text changes: the browser's own menu shows there.
 *
 * Right-click and long press can't be seen, so give every row a visible way
 * to the same actions: a ⋮ button with `data-menu-trigger` inside a target
 * opens the same menu under it. While the menu is open, its target has
 * `data-menu-open`, to keep the row's ⋮ and highlight showing. Around one
 * button, it holds the variants of its action, with no arrow beside it.
 *
 * A long press waits `long-press` milliseconds, and a scroll or a finger
 * moving more than 10px cancels it. A press something in the region has
 * taken with `preventDefault()`, such as a drag handle, is left to it. On a
 * touch screen the region doesn't start a text selection or show the
 * browser's callout, so the press only opens the menu.
 *
 * @element gw-context-menu
 * @summary A menu of actions for what's under the pointer, opened by right-click, the menu key or a long press.
 *
 * @attr {MenuItem[]} items - The items, as JSON. Set them in `open` for the row it's for.
 * @attr {MenuItem[]} actions - Actions pinned under the items, as JSON.
 * @attr {string} label - The menu's accessible name, such as `Actions for Groundwork`, and its title as a bottom sheet.
 * @attr {string} empty - What the menu says with no items but some actions. Defaults to `Nothing here yet`.
 * @attr {string} targets - A CSS selector for the elements in it that open the menu, such as `li`. Empty, the default, makes the whole region one target.
 * @attr {number} long-press - How long a press on a touch screen waits before it opens the menu, in milliseconds; `0` turns it off. Defaults to `500`.
 * @attr {boolean} disabled - Stops it opening, leaving the browser's own menu.
 * @attr {number} sheet-below - Overrides the viewport width in pixels below which the menu is a bottom sheet; `0` turns the width rule off. Defaults to `600`.
 * @attr {number} sheet-below-height - Overrides the viewport height in pixels below which the menu is a bottom sheet; `0` turns the height rule off. Defaults to `500`.
 * @attr {"half"|"largest"} open-at - The size a bottom sheet opens at: `half` the screen, or its `largest`, with the smaller ones still a drag away. Short content has one size, its own, either way. Defaults to `half`.
 * @attr {"snap"|"free"|"none"} resize - How a bottom sheet sizes: `snap` to its smallest, opening and largest sizes, `free` wherever it's let go, or `none` at its content's height, up to the largest. Defaults to `snap`.
 * @attr {boolean} no-swipe-close - A swipe resists and springs back rather than closing the bottom sheet.
 * @attr {boolean} no-outside-close - A press outside does nothing, at a point too.
 * @attr {boolean} no-back-close - Escape and Back don't close it, at a point too.
 * @attr {boolean} no-handle - Hides the bottom sheet's bar; the heading still drags.
 * @attr {boolean} no-handle-tap - A press on the bar does nothing.
 * @attr {"anywhere"|"handle"} drag-from - Where a finger drags the bottom sheet from: `anywhere`, or the bar and heading only. Defaults to `anywhere`.
 * @attr {string} handle-label - No effect on a menu, whose bar only shows that it drags and is hidden from screen readers.
 * @attr {number} swipe-speed - How fast, in pixels a second, a release counts as a quick swipe. Defaults to `500`.
 * @attr {number} close-distance - How far, in pixels, below its smallest size a slow drag closes it, never more than half that size. Defaults to `56`.
 *
 * @slot - The region: the rows or content the menu acts on.
 *
 * @csspart menu - The menu's surface.
 * @csspart heading - The title of the menu as a bottom sheet.
 * @csspart scrim - The clear layer over the page that takes a click outside.
 * @csspart items - The scrolling list of items.
 * @csspart actions - The actions pinned under the items.
 * @csspart handle - A bottom sheet's bar, for touch and the mouse.
 * @csspart empty - What the menu says with no items.
 * @csspart item - Each item and action.
 * @csspart item-icon - An item's icon.
 * @csspart mark - An item's `gw-mark`.
 * @csspart item-label - An item's label.
 * @csspart item-description - An item's line under its label.
 * @csspart tick - The tick that marks the picked choice.
 * @csspart checkbox - A checkbox item's box.
 * @csspart group-heading - A group's heading.
 * @csspart separator - The line before an item with `separator`.
 *
 * @cssprop --gw-context-menu-menu-width - The menu's least width. Defaults to `15rem`.
 * @cssprop --gw-context-menu-menu-height - The tallest the menu grows before its items scroll. Defaults to `24rem`.
 * @cssprop --gw-context-menu-backdrop - The backdrop behind the menu as a bottom sheet. Defaults to `rgb(0 0 0 / 40%)`.
 * @cssprop --gw-context-menu-item-height - Each item's least height. Defaults to `2.5rem`.
 * @cssprop --gw-adaptive-sheet-width - The widest the menu grows as a bottom sheet, centered. Defaults to `40rem`.
 * @cssprop --gw-adaptive-sheet-height - The largest the menu grows as a bottom sheet. Defaults to `90dvh`.
 * @cssprop --gw-adaptive-sheet-open-height - The height of its half size, which a longer menu opens at unless `open-at` is `largest`. Defaults to `50dvh`.
 * @cssprop --gw-adaptive-sheet-min-height - A bottom sheet's smallest size; `0` for none. Defaults to `25dvh`.
 * @cssprop --gw-adaptive-sheet-top-gap - The page always left showing above it, below the status bar. Defaults to `48px`.
 * @cssprop --gw-adaptive-sheet-handle-width - The bar's width. Defaults to `40px`.
 * @cssprop --gw-adaptive-sheet-handle-height - The bar's height. Defaults to `4px`.
 * @cssprop --gw-adaptive-sheet-handle-color - The bar's color. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-sheet-body-height - Set by an open bottom sheet on the element: the height its items have to fill. Read it, don't set it.
 * @cssprop --gw-context-menu-scrollbar-size - Its scrollbars' thickness. Defaults to `--gw-scrollbar-inner-size`, `0.25rem`.
 * @cssprop --gw-context-menu-scrollbar-radius - Its scrollbar thumbs' corners. Defaults to `--gw-scrollbar-inner-radius`, the thickness, fully round.
 * @cssprop --gw-context-menu-scrollbar-thumb - Its scrollbar thumbs' fill. Defaults to `--gw-scrollbar-inner-thumb`.
 * @cssprop --gw-context-menu-scrollbar-thumb-hovered - A thumb's fill under the pointer. Defaults to `--gw-scrollbar-inner-thumb-hovered`.
 * @cssprop --gw-context-menu-scrollbar-track - Its scrollbars' track. Defaults to `--gw-scrollbar-inner-track`, clear.
 *
 * @fires {CustomEvent<{ target: Element }>} open - Before the menu opens, with the target it's for, so the app can set `items` for it. Cancel it to leave the browser's own menu.
 * @fires {CustomEvent<{ value: string, target: Element }>} select - When an item or action is chosen, with its `value` and the target.
 * @fires {CustomEvent<{ value: string, checked: boolean, target: Element }>} check - When a checkbox item is toggled, with its `value`, the state it should change to and the target. The menu stays open.
 * @fires {CustomEvent<{ target: Element }>} close - When the menu closes, with the target it was for.
 */
export class GwContextMenu extends GwElement {
  static override properties = {
    items: { type: "json" },
    actions: { type: "json" },
    label: {},
    empty: {},
    targets: {},
    longPress: { type: "number", attribute: "long-press" },
    disabled: { type: "boolean", reflect: true },
    sheetBelow: { type: "number", attribute: "sheet-below" },
    sheetBelowHeight: { type: "number", attribute: "sheet-below-height" },
    ...sheetProperties,
  } as const;

  static override styles = [
    base,
    menuStyles("context-menu"),
    css`
      :host {
        display: contents;
      }

      /* A long press opens the menu, so on a touch screen it doesn't start a
         selection or show the browser's callout as well */
      @media (any-pointer: coarse) {
        :host(:not([disabled])),
        :host(:not([disabled])) ::slotted(*) {
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          user-select: none;
        }
      }
    `,
  ];

  declare items: readonly MenuItem[];
  declare actions: readonly MenuItem[];
  /** The menu's accessible name. */
  declare label: string;
  /** What the menu says with no items but some actions. */
  declare empty: string;
  /** A CSS selector for the elements in it that open the menu; empty makes the whole region one. */
  declare targets: string;
  /** How long a press waits before it opens the menu, in milliseconds; `0` turns it off. */
  declare longPress: number;
  /** Stops it opening, leaving the browser's own menu. */
  declare disabled: boolean;
  /** The viewport width in pixels below which the menu is a bottom sheet. */
  declare sheetBelow: number;
  /** The viewport height in pixels below which the menu is a bottom sheet. */
  declare sheetBelowHeight: number;
  /** How a bottom sheet sizes. */
  declare resize: SheetResize;
  /** The size a bottom sheet opens at. */
  declare openAt: SheetOpenAt;
  /** A swipe springs back rather than closing it. */
  declare noSwipeClose: boolean;
  /** A press outside does nothing. */
  declare noOutsideClose: boolean;
  /** Escape and Back don't close it. */
  declare noBackClose: boolean;
  /** Hides the bottom sheet's bar. */
  declare noHandle: boolean;
  /** A press on the bar does nothing. */
  declare noHandleTap: boolean;
  /** Where a finger drags the bottom sheet from. */
  declare dragFrom: "anywhere" | "handle";
  /** The bar's name, for an app in another language. */
  declare handleLabel: string;
  /** How fast, in pixels a second, a release counts as a quick swipe. */
  declare swipeSpeed: number;
  /** How far below its smallest size a slow drag closes it, in pixels. */
  declare closeDistance: number;

  /** What the open menu is for. */
  #target: Element | undefined;

  /** The target let go of, while its `close` is going out. */
  #closing: Element | undefined;

  /** Where it opens: a point, or an element it sits under. */
  #at: ContextMenuPoint | Element | undefined;

  /** Where the focus was before it opened, to go back to. */
  #returnFocus: HTMLElement | SVGElement | undefined;

  /** Where what it's anchored to was as it opened. */
  #from: DOMRect | undefined;

  /** A touch or pen press that may become a long one. */
  readonly #press = new LongPress();

  /** A finger or pen something under it has taken, such as a drag handle's, until it lifts. */
  #taken: number | undefined;

  /** When a key last opened it, so the browser's own event after the key is let go. */
  #keyedAt = Number.NEGATIVE_INFINITY;

  readonly #menu = new Menu(
    {
      options: this,
      host: this,
      sheet: () => ({
        below: this.sheetBelow,
        belowHeight: this.sheetBelowHeight,
      }),
      place: (popover) => {
        this.#place(popover);
      },
      select: (value) => {
        this.dispatchEvent(
          new CustomEvent("select", {
            detail: { value, target: this.#target },
            bubbles: true,
            composed: true,
          }),
        );
      },
      check: (value, checked) => {
        this.dispatchEvent(
          new CustomEvent("check", {
            detail: { value, checked, target: this.#target },
            bubbles: true,
            composed: true,
          }),
        );
      },
      dismissed: () => {
        this.#returnFocus?.focus({ preventScroll: true });
      },
      toggled: (open) => {
        if (open) {
          window.addEventListener("scroll", this.#onScroll, true);

          return;
        }

        this.#closed();
      },
    },
    "context-menu",
  );

  constructor() {
    super();
    this.items = [];
    this.actions = [];
    this.label = "";
    this.empty = "Nothing here yet";
    this.targets = "";
    this.longPress = 500;
    this.disabled = false;
    this.sheetBelow = defaultSheetBelow;
    Object.assign(this, sheetDefaults());
    this.sheetBelowHeight = defaultSheetBelowHeight;
  }

  /** What the open menu is for, or `undefined` while it's closed. */
  get target() {
    return this.#target ?? this.#closing;
  }

  /** Whether the menu is open. */
  get open() {
    return this.#menu.open;
  }

  /**
   * Opens the menu for `target`, the region itself by default, under an
   * element or at a point, under the target by default. `open` fires first,
   * as it does for a right-click. Returns whether it opens.
   */
  async show(
    target: Element = this,
    at: Element | ContextMenuPoint = target,
  ): Promise<boolean> {
    if (this.disabled || this.#menu.open || !this.#ask(target)) return false;

    await this.#showFor(target, at);

    return true;
  }

  /** Closes the menu, leaving the focus where it is. */
  close() {
    this.#menu.close();
  }

  /** Lets go of the target and fires `close`, once per opening. */
  #closed() {
    window.removeEventListener("scroll", this.#onScroll, true);

    const target = this.#target;

    if (target === undefined) return;

    target.removeAttribute("data-menu-open");
    // Let go first, so a listener can show it again, and `target` still reads
    // as this one until they're done
    this.#target = undefined;
    this.#closing = target;
    this.dispatchEvent(
      new CustomEvent("close", {
        detail: { target },
        bubbles: true,
        composed: true,
      }),
    );
    this.#closing = undefined;
  }

  /** Fires `open` and says whether there's a menu to show for `target`. */
  #ask(target: Element) {
    // A menu shown again before its `toggle` came, as from a `select`
    // listener, has its `close` still to send, ahead of the new `open`
    if (!this.#menu.open) {
      this.#closed();

      // A `close` listener showed it, so that one stands
      if (this.#target !== undefined) return false;
    }

    const event = new CustomEvent("open", {
      detail: { target },
      bubbles: true,
      composed: true,
      cancelable: true,
    });

    this.dispatchEvent(event);

    const items = Array.isArray(this.items) ? this.items : [];
    const actions = Array.isArray(this.actions) ? this.actions : [];

    return !event.defaultPrevented && items.length + actions.length > 0;
  }

  async #showFor(target: Element, at: Element | ContextMenuPoint) {
    this.#returnFocus = deepFocus();
    this.#target = target;
    this.#at = at;
    target.setAttribute("data-menu-open", "");
    // The items the app set in `open` render first
    await this.updateComplete;

    if (this.#target !== target) return;

    this.#from = this.#anchor()?.getBoundingClientRect();
    this.#menu.placement = "point";
    this.#menu.show();
  }

  /** The target an event happened in, or `undefined` outside every target. */
  #targetOf(path: readonly EventTarget[]) {
    if (this.targets === "") return path.includes(this) ? this : undefined;

    for (const node of path) {
      if (node === this) return undefined;

      if (isElement(node) && node.matches(this.targets)) return node;
    }

    return undefined;
  }

  /**
   * Whether an event is in something with a menu or keys of its own: a text
   * field, or a popup open inside the region, such as a menu button's.
   */
  #inOwn(path: readonly EventTarget[]) {
    return path
      .slice(0, path.indexOf(this))
      .filter(isElement)
      .some(
        (element) =>
          element.matches(typingTargets) ||
          (element !== this.#menu.popover &&
            element.hasAttribute("popover") &&
            element.matches(":popover-open")),
      );
  }

  /**
   * Whether the browser's own menu belongs here: in a text field or an open
   * popup, or over selected text.
   */
  #keepsNative(event: MouseEvent, path: readonly EventTarget[]) {
    if (this.#inOwn(path)) return true;

    const selection = document.getSelection();

    if (
      selection === null ||
      selection.isCollapsed ||
      selection.rangeCount === 0
    ) {
      return false;
    }

    return [...selection.getRangeAt(0).getClientRects()].some(
      (rect) =>
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom,
    );
  }

  readonly #onContextMenu = (event: MouseEvent) => {
    const path = event.composedPath();

    // Over the scrim or the menu while it's open: a right-click outside
    // closes it, as a click does, and the press that opened it is let go
    if (
      path.includes(this.#menu.popover) ||
      path.includes(this.#menu.scrim.element)
    ) {
      event.preventDefault();

      if (
        path.includes(this.#menu.scrim.element) &&
        !this.#press.held &&
        performance.now() - this.#keyedAt > 1000
      ) {
        this.#menu.close();
        this.#returnFocus?.focus({ preventScroll: true });
      }

      return;
    }

    if (this.disabled || event.defaultPrevented) return;

    // The browser's own event after the key that already opened it
    if (performance.now() - this.#keyedAt < 1000 && this.#menu.open) {
      event.preventDefault();

      return;
    }

    const target = this.#targetOf(path);

    if (target === undefined || this.#keepsNative(event, path)) return;

    // A browser asks for a menu as a finger holds, on a drag handle too
    if (this.#taken !== undefined) {
      event.preventDefault();

      return;
    }

    // A long press the browser turned into a context menu first
    const pressed = this.#press.cancel();

    if (this.#menu.open || !this.#ask(target)) {
      if (this.#menu.open) event.preventDefault();

      return;
    }

    event.preventDefault();

    if (pressed !== undefined) this.#press.opened(pressed);

    const focused = path.find(isElement);

    // The whole region has no box of its own, so what's under the pointer
    // stands in for it
    const rect = (
      target === this ? (focused ?? target) : target
    ).getBoundingClientRect();

    // From the keyboard or a screen reader, with no point on the target:
    // under the focused element instead
    const pointed =
      (event.clientX !== 0 || event.clientY !== 0) &&
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;

    void this.#showFor(
      target,
      pointed || focused === undefined
        ? { x: event.clientX, y: event.clientY }
        : focused,
    );
  };

  readonly #onKeydown = (event: KeyboardEvent) => {
    if (
      this.disabled ||
      event.defaultPrevented ||
      this.#menu.open ||
      !isMenuKey(event)
    ) {
      return;
    }

    const path = event.composedPath();

    if (this.#inOwn(path)) return;

    const target = this.#targetOf(path);

    if (target === undefined || !this.#ask(target)) return;

    event.preventDefault();
    this.#keyedAt = performance.now();
    void this.#showFor(target, path.find(isElement) ?? target);
  };

  readonly #onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary) return;

    this.#taken =
      event.pointerType !== "mouse" && event.defaultPrevented
        ? event.pointerId
        : undefined;

    if (
      event.pointerType === "mouse" ||
      this.#taken !== undefined ||
      this.disabled ||
      this.longPress <= 0 ||
      this.#menu.open
    ) {
      return;
    }

    const path = event.composedPath();
    const target = this.#targetOf(path);

    if (target === undefined || this.#keepsNative(event, path)) return;

    this.#press.start(event, this.longPress, () => {
      if (!this.#ask(target)) return false;

      void this.#showFor(target, { x: event.clientX, y: event.clientY });

      return true;
    });
  };

  readonly #onPointerMove = (event: PointerEvent) => {
    this.#press.move(event);
  };

  readonly #onPointerEnd = (event: PointerEvent) => {
    if (this.#taken === event.pointerId) this.#taken = undefined;

    this.#press.end(event);
  };

  /** The element it sits under, or the one a point is on. */
  #anchor() {
    return this.#at instanceof Element ? this.#at : this.#target;
  }

  readonly #onScroll = (event: Event) => {
    if (
      !this.#menu.open ||
      this.#menu.popover.dataset.placement === "sheet" ||
      event.composedPath().includes(this.#menu.popover)
    ) {
      return;
    }

    // Placed at a point, it would be left behind as the page moves. A few
    // pixels, such as a table elsewhere settling its scroll, leave it, unless
    // what scrolled is inside what it's for
    const anchor = this.#anchor();

    if (
      anchor?.isConnected &&
      this.#from !== undefined &&
      this.#target !== undefined &&
      !event.composedPath().includes(this.#target)
    ) {
      const { x, y } = anchor.getBoundingClientRect();

      if (Math.hypot(x - this.#from.x, y - this.#from.y) <= 8) return;
    }

    this.#menu.close();
  };

  // A ⋮ button in a row opens the same menu under it, and only that
  readonly #onClick = (event: MouseEvent) => {
    if (this.disabled) return;

    const path = event.composedPath();

    const trigger = path
      .filter(isElement)
      .find((element) => element.hasAttribute("data-menu-trigger"));

    if (trigger === undefined) return;

    // This hears the press on the way down, before a menu inside it, such as
    // a list's own row menus, that the button belongs to
    const owner = path.find(
      (node) =>
        node instanceof GwContextMenu &&
        !node.disabled &&
        node.#targetOf(path) !== undefined,
    );

    const target = this.#targetOf(path);

    if (owner !== this || target === undefined) return;

    event.preventDefault();
    event.stopPropagation();

    if (this.#menu.open || !this.#ask(target)) return;

    void this.#showFor(target, trigger);
  };

  /**
   * Opens down and toward the end from the point or under the element, and
   * flips to the other side of it where there's no room, kept on screen.
   */
  #place(popover: HTMLElement) {
    const at = this.#at;

    if (at === undefined) return;

    const box: Box =
      at instanceof Element
        ? at.getBoundingClientRect()
        : { left: at.x, top: at.y, right: at.x, bottom: at.y };

    // The last opening's place would leave less room to measure the width in
    popover.style.left = "";
    popover.style.top = "";
    popover.style.maxHeight = "";

    const width = popover.offsetWidth;
    // Capped by `--gw-context-menu-menu-height` already: the items past it scroll
    const height = popover.offsetHeight;
    const below = window.innerHeight - box.bottom - edge;
    const above = box.top - edge;
    const downward = height <= below || below >= above;
    const room = downward ? below : above;

    if (height > room) popover.style.maxHeight = `${Math.max(0, room)}px`;

    const shown = Math.min(height, Math.max(0, room));
    const rtl = getComputedStyle(this.#menu.popover).direction === "rtl";
    let left = rtl ? box.right - width : box.left;

    if (!rtl && left + width > window.innerWidth - edge)
      left = box.right - width;
    else if (rtl && left < edge) left = box.left;

    left = Math.max(edge, Math.min(left, window.innerWidth - width - edge));
    popover.style.left = `${left}px`;
    popover.style.top = `${downward ? box.bottom : box.top - shown}px`;
  }

  protected override create(root: ShadowRoot) {
    this.addEventListener("contextmenu", this.#onContextMenu);
    this.addEventListener("keydown", this.#onKeydown);
    this.addEventListener("pointerdown", this.#onPointerDown);
    this.addEventListener("pointermove", this.#onPointerMove);
    this.addEventListener("pointerup", this.#onPointerEnd);
    this.addEventListener("pointercancel", this.#onPointerEnd);
    this.addEventListener("click", this.#onClick, { capture: true });
    root.append(h("slot"), this.#menu.scrim.element, this.#menu.popover);
  }

  override disconnectedCallback() {
    this.#press.cancel();
    this.#menu.close();
    // Removed while open, it closes with no `toggle`
    this.#closed();
    super.disconnectedCallback();
  }

  protected override update(changed: ReadonlySet<string>) {
    setAttribute(this.#menu.popover, "aria-label", this.label || null);
    this.#menu.setHeading(this.label);

    if (changed.has("items") || changed.has("empty")) {
      this.#menu.setItems(
        Array.isArray(this.items) ? this.items : [],
        this.empty,
      );
    }

    if (changed.has("actions")) {
      this.#menu.setActions(Array.isArray(this.actions) ? this.actions : []);
    }

    if (changed.has("disabled") && this.disabled) this.close();
    // Also fits an open menu to options changed since
    else this.#menu.layout();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-context-menu": GwContextMenu;
  }
}
