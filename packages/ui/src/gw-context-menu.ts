/**
 * `gw-context-menu`: a menu of actions for what's under the pointer, opened
 * by right-click, the menu key or a long press.
 * Docs: https://groundwork.timmo.dev/components/context-menu
 *
 * @module
 */
import { defaultSheetBelow, defaultSheetBelowHeight } from "./adaptive.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import { typingTargets } from "./keys.js";
import { Menu, menuStyles, type MenuItem } from "./menu.js";
import { base } from "./styles.js";

/** How far a finger can move, in pixels, before a long press becomes a drag or a scroll. */
const pressSlop = 10;

/** The space kept between the menu and the window's edges, in pixels. */
const edge = 8;

/** Presses a menu has opened for, so one around it doesn't open for them too. */
const openedPresses = new WeakSet<Event>();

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

/** The element with the focus, through shadow roots. */
const deepFocus = () => {
  let focused = document.activeElement;

  while (focused?.shadowRoot?.activeElement) {
    focused = focused.shadowRoot.activeElement;
  }

  return focused instanceof HTMLElement ? focused : undefined;
};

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
 * @attr {string} label - The menu's accessible name, such as `Actions for Groundwork`.
 * @attr {string} empty - What the menu says with no items but some actions. Defaults to `Nothing here yet`.
 * @attr {string} targets - A CSS selector for the elements in it that open the menu, such as `li`. Empty, the default, makes the whole region one target.
 * @attr {number} long-press - How long a press on a touch screen waits before it opens the menu, in milliseconds; `0` turns it off. Defaults to `500`.
 * @attr {boolean} disabled - Stops it opening, leaving the browser's own menu.
 * @attr {number} sheet-below - Overrides the viewport width in pixels below which the menu is a bottom sheet; `0` turns the width rule off. Defaults to `600`.
 * @attr {number} sheet-below-height - Overrides the viewport height in pixels below which the menu is a bottom sheet; `0` turns the height rule off. Defaults to `500`.
 *
 * @slot - The region: the rows or content the menu acts on.
 *
 * @csspart menu - The menu's surface.
 * @csspart scrim - The clear layer over the page that takes a click outside.
 * @csspart items - The scrolling list of items.
 * @csspart actions - The actions pinned under the items.
 * @csspart empty - What the menu says with no items.
 * @csspart item - Each item and action.
 * @csspart item-icon - An item's icon.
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
 * @cssprop --gw-adaptive-sheet-height - The tallest the menu grows as a bottom sheet. Defaults to `85dvh`.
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

  /** What the open menu is for. */
  #target: Element | undefined;

  /** Where it opens: a point, or an element it sits under. */
  #at: ContextMenuPoint | Element | undefined;

  /** Where the focus was before it opened, to go back to. */
  #returnFocus: HTMLElement | undefined;

  /** A press that may become a long one. */
  #press:
    | {
        /** Its `pointerdown`, which a menu inside or around this one hears too. */
        readonly event: PointerEvent;
        readonly timer: number;
        /** Stops listening for a scroll of what's pressed. */
        readonly scrolling: AbortController;
      }
    | undefined;

  /** The pointer whose long press opened the menu, until it lifts. */
  #pressedBy: number | undefined;

  /** A finger or pen something under it has taken, such as a drag handle's, until it lifts. */
  #taken: number | undefined;

  /** When a key last opened it, so the browser's own event after the key is let go. */
  #keyedAt = Number.NEGATIVE_INFINITY;

  readonly #menu = new Menu(
    {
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
    this.sheetBelowHeight = defaultSheetBelowHeight;
  }

  /** What the open menu is for, or `undefined` while it's closed. */
  get target() {
    return this.#target;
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

  /** Lets go of the target and fires `close`, once per menu that was open. */
  #closed() {
    window.removeEventListener("scroll", this.#onScroll, true);

    const target = this.#target;

    if (target === undefined) return;

    target.removeAttribute("data-menu-open");
    this.dispatchEvent(
      new CustomEvent("close", {
        detail: { target },
        bubbles: true,
        composed: true,
      }),
    );
    this.#target = undefined;
  }

  /** Fires `open` and says whether there's a menu to show for `target`. */
  #ask(target: Element) {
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
        this.#pressedBy === undefined &&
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
    const pressed = this.#press?.event;

    this.#cancelPress();

    if (this.#menu.open || !this.#ask(target)) {
      if (this.#menu.open) event.preventDefault();

      return;
    }

    event.preventDefault();

    if (pressed !== undefined) {
      this.#pressedBy = -1;
      openedPresses.add(pressed);
    }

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
      !(event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey))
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

    this.#cancelPress();

    const timer = window.setTimeout(() => {
      this.#cancelPress();

      if (openedPresses.has(event) || !this.#ask(target)) return;

      openedPresses.add(event);
      this.#pressedBy = event.pointerId;
      void this.#showFor(target, { x: event.clientX, y: event.clientY });
    }, this.longPress);

    const scrolling = new AbortController();

    // A scroll of anything holding what's pressed cancels it. `scroll` stays
    // inside its shadow root, so each node on the way up is listened to
    for (const node of path) {
      node.addEventListener("scroll", () => this.#cancelPress(), {
        signal: scrolling.signal,
      });
    }

    this.#press = { event, timer, scrolling };
  };

  readonly #onPointerMove = (event: PointerEvent) => {
    const press = this.#press?.event;

    if (press === undefined || event.pointerId !== press.pointerId) return;

    if (
      Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) >
      pressSlop
    ) {
      this.#cancelPress();
    }
  };

  // The lift that ends a long press also clicks what's under it; that click
  // belongs to the press, so it's dropped
  readonly #onPointerEnd = (event: PointerEvent) => {
    if (this.#press?.event.pointerId === event.pointerId) this.#cancelPress();

    if (this.#taken === event.pointerId) this.#taken = undefined;

    if (
      this.#pressedBy === undefined ||
      (this.#pressedBy !== event.pointerId && this.#pressedBy !== -1)
    ) {
      return;
    }

    this.#pressedBy = undefined;

    if (event.type !== "pointerup") return;

    const swallow = (click: MouseEvent) => {
      click.preventDefault();
      click.stopPropagation();
    };

    window.addEventListener("click", swallow, { capture: true, once: true });
    window.setTimeout(() => {
      window.removeEventListener("click", swallow, { capture: true });
    }, 400);
  };

  readonly #onScroll = (event: Event) => {
    if (
      !this.#menu.open ||
      this.#menu.popover.dataset.placement === "sheet" ||
      event.composedPath().includes(this.#menu.popover)
    ) {
      return;
    }

    // Placed at a point, it would be left behind as the page moves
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

  #cancelPress() {
    if (this.#press === undefined) return;

    window.clearTimeout(this.#press.timer);
    this.#press.scrolling.abort();
    this.#press = undefined;
  }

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

    popover.style.maxHeight = "";

    const width = popover.offsetWidth;
    const height = popover.offsetHeight + this.#menu.overflow;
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
    this.#cancelPress();
    this.#menu.close();
    // Removed while open, it closes with no `toggle`
    this.#closed();
    super.disconnectedCallback();
  }

  protected override update(changed: ReadonlySet<string>) {
    setAttribute(this.#menu.popover, "aria-label", this.label || null);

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
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-context-menu": GwContextMenu;
  }
}
