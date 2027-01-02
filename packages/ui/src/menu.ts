/**
 * `Menu`, the menu `gw-menu-button` and `gw-context-menu` both open: a
 * popover of items and actions, moved through with the keys, over a scrim,
 * and a bottom sheet on a narrow or short screen. An element puts its
 * `scrim` and `popover` in its shadow root, adopts `menuStyles` and opens
 * it; the menu renders the items, keeps the keys and says when something's
 * chosen. An app's own element can open the same menu, and `LongPress` is
 * the press and hold both open it with on a touch screen.
 * Docs: https://groundwork.timmo.dev/components/context-menu
 *
 * @module
 */
import {
  opensAsSheet,
  sheetLayout,
  type SheetRule,
  watchSheetRule,
} from "./adaptive.js";
import { css, h } from "./element.js";
import type {} from "./gw-mark.js";
import { dropMarks, keptMark } from "./kept-mark.js";
import { listIndex } from "./keys.js";
import type { MarkData } from "./mark.js";
import { Scrim } from "./scrim.js";
import {
  closeHeld,
  SheetDrag,
  sheetDefaults,
  type SheetElementOptions,
} from "./sheet-drag.js";
import { createIcon } from "./styles.js";

export interface MenuItem {
  readonly value: string;
  readonly label: string;
  /** A second line, such as what the item does. */
  readonly description?: string;
  /** SVG path data for an icon before the label. */
  readonly icon?: string;
  /**
   * A `gw-mark` in the icon's place, such as a project's. Its name is the
   * label unless it gives one.
   */
  readonly mark?: MarkData;
  readonly disabled?: boolean;
  /**
   * Whether the item is the one picked, for a menu of choices such as a sort
   * order. Give it on every item in the group: the picked one shows a tick.
   */
  readonly checked?: boolean;
  /**
   * Makes the item a checkbox, such as a column to show: choosing it fires
   * `check` with the state it should change to and keeps the menu open, so
   * several can be changed in a row. `checked` is its current state.
   */
  readonly checkbox?: boolean;
  /**
   * Draws a line above the item, starting a new group. There's none where
   * nothing is above it to divide, or where its `group` draws one already.
   */
  readonly separator?: boolean;
  /**
   * Names the group the item is in. Items in a row with the same group are
   * listed together under it as a heading, after a line.
   */
  readonly group?: string;
  /**
   * Marks an item that removes or ends something, such as Delete, in the
   * danger color. Put it last, after a `separator`.
   */
  readonly danger?: boolean;
}

// MDI's dots-vertical, for the ⋮ that opens a row's menu
export const menuMoreIcon =
  "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z";

// mdi's check, for the picked item in a menu of choices
const tick = "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z";

// mdi's checkbox-marked and checkbox-blank-outline, for checkbox items
const boxChecked =
  "M10,17L5,12L6.41,10.58L10,14.17L17.59,6.58L19,8M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3Z";

const boxEmpty =
  "M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3M19,5V19H5V5H19Z";

/**
 * The menu's styles, with its properties named for the element that opens
 * it, such as `--gw-menu-button-menu-width` for `menuStyles("menu-button")`.
 * Beside its anchor it sits under `--gw-menu` with CSS anchor positioning;
 * with `data-placement="point"` the element sets its `left` and `top`.
 */
export const menuStyles = (element: string) => css`
  [part="menu"] {
    position-anchor: --gw-menu;
    position-try-fallbacks: flip-inline;
    /* The area is the room on that side, so 100% is all of it */
    position-area: block-end span-inline-end;
    inset: auto;
    box-sizing: border-box;
    /* Here, not on :popover-open, which stops matching while the closing
       menu is still on screen */
    flex-direction: column;
    min-width: var(--gw-${element}-menu-width, 15rem);
    max-width: calc(100vw - 2 * var(--gw-space-2));
    max-height: min(
      var(--gw-${element}-menu-height, 24rem),
      calc(100% - 2 * var(--gw-space-2))
    );
    padding: 0;
    margin: var(--gw-space-1) 0;
    overflow: hidden;
    color: var(--gw-color-text-primary);
    background: var(--gw-color-surface-overlay);
    border: max(var(--gw-border-width), 1px) solid var(--gw-color-border-normal);
    border-radius: var(--gw-radius-l);
    box-shadow: var(--gw-shadow-m);
    opacity: 0;
    translate: 0 -0.25rem;
    transition:
      opacity var(--gw-motion-fast) var(--gw-motion-easing),
      translate var(--gw-motion-normal) var(--gw-motion-easing),
      display var(--gw-motion-normal) allow-discrete,
      overlay var(--gw-motion-normal) allow-discrete;
  }

  [part="menu"]:popover-open {
    display: flex;
    opacity: 1;
    translate: 0 0;
  }

  @starting-style {
    [part="menu"]:popover-open {
      opacity: 0;
      translate: 0 -0.25rem;
    }
  }

  /* At a point, such as where a right-click landed: the element sets left
     and top, and the room it has caps the height */
  [part="menu"][data-placement="point"] {
    position-area: none;
    position-try-fallbacks: none;
    max-height: min(
      var(--gw-${element}-menu-height, 24rem),
      calc(100dvh - 2 * var(--gw-space-2))
    );
    margin: 0;
  }

  /* A bottom sheet on narrow or short screens, sliding up from the edge
     rather than hanging off what opened it */
  [part="menu"][data-placement="sheet"] {
    position-area: none;
    position-try-fallbacks: none;
    ${sheetLayout}
    padding-block-end: env(safe-area-inset-bottom);
    border-radius: var(--gw-radius-panel);
    border-end-start-radius: 0;
    border-end-end-radius: 0;
    box-shadow: var(--gw-shadow-l);
  }

  [part="menu"][data-placement="sheet"]:popover-open {
    translate: 0 0;
  }

  @starting-style {
    [part="menu"][data-placement="sheet"]:popover-open {
      translate: 0 100%;
    }
  }

  [part="menu"][data-placement="sheet"]::backdrop {
    background: var(--gw-${element}-backdrop, rgb(0 0 0 / 40%));
  }

  /* What the menu is for. Beside the button or at the pointer, what opened
     it says so; a sheet has left it, so it takes a title */
  .heading {
    flex: none;
    padding: var(--gw-space-3) var(--gw-space-4) var(--gw-space-2);
    margin: 0;
    font-size: var(--gw-font-size-m);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-strong);
    text-wrap: balance;
    border-block-end: max(var(--gw-border-width), 1px) solid
      var(--gw-color-border-quiet);
  }

  [part="menu"]:not([data-placement="sheet"]) .heading {
    display: none;
  }

  /* The items scroll; the actions stay put below them, so "Add" is always in
     reach rather than at the end of a long list */
  .items,
  .actions {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-0-5);
    padding: var(--gw-space-1);
  }

  .items {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }

  .actions {
    border-block-start: max(var(--gw-border-width), 1px) solid
      var(--gw-color-border-normal);
  }

  .empty {
    padding: var(--gw-space-3);
    margin: 0;
    font-size: var(--gw-font-size-s);
    color: var(--gw-color-text-secondary);
  }

  .item {
    display: flex;
    gap: var(--gw-space-3);
    align-items: center;
    box-sizing: border-box;
    min-height: var(--gw-${element}-item-height, 2.5rem);
    padding: var(--gw-space-2) var(--gw-space-3);
    font: inherit;
    font-size: var(--gw-font-size-s);
    color: var(--gw-color-text-primary);
    text-align: start;
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: var(--gw-radius-m);
    transition: background-color var(--gw-motion-fast) var(--gw-motion-easing);
    --gw-icon-size: 1.125rem;
  }

  .item:hover,
  .item:focus-visible {
    background: var(--gw-color-fill-neutral-hovered);
    outline: none;
  }

  .item:active {
    background: var(--gw-color-fill-neutral-pressed);
    transition-duration: var(--gw-motion-instant);
  }

  .item:focus-visible {
    box-shadow: inset 0 0 0 var(--gw-focus-width) var(--gw-color-focus);
  }

  /* Forced colors drop box shadows, so the focused item takes an outline
     instead */
  @media (forced-colors: active) {
    .item:focus-visible {
      outline: var(--gw-focus-width) solid Highlight;
      outline-offset: calc(var(--gw-focus-width) * -1);
    }
  }

  .item:disabled {
    color: var(--gw-color-text-disabled);
    cursor: not-allowed;
    background: transparent;
  }

  .action {
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-accent);
  }

  .item.danger:not(:disabled) {
    color: var(--gw-color-danger);
  }

  /* Beside items with a mark, in its group or in a menu without groups, an icon
     takes a mark's width and an item with neither keeps it empty, so labels
     line up */
  .lead-space {
    display: none;
    flex: none;
    width: var(--gw-mark-size, 1.25rem);
  }

  :is(.group, .items, .actions):has(> .item > gw-mark) > .item > .lead-space,
  [part="menu"]:not(:has(.group)):has(.item > gw-mark) .lead-space {
    display: block;
  }

  :is(.group, .items, .actions):has(> .item > gw-mark)
    > .item
    > [part="item-icon"],
  [part="menu"]:not(:has(.group)):has(.item > gw-mark) [part="item-icon"] {
    margin-inline: calc(
      (var(--gw-mark-size, 1.25rem) - var(--gw-icon-size)) / 2
    );
  }

  /* Holds the tick's place on every choice, so the labels line up */
  .tick {
    flex: none;
    width: var(--gw-icon-size);
    height: var(--gw-icon-size);
    color: var(--gw-color-accent);
  }

  .item[aria-checked="false"] .tick {
    visibility: hidden;
  }

  .item[role="menuitemcheckbox"] .box {
    flex: none;
    color: var(--gw-color-text-secondary);
  }

  .item[role="menuitemcheckbox"][aria-checked="true"] .box {
    color: var(--gw-color-accent);
  }

  .group {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-0-5);
  }

  .group:not(:first-child) {
    padding-block-start: var(--gw-space-1);
    margin-block-start: var(--gw-space-0-5);
    border-block-start: max(var(--gw-border-width), 1px) solid
      var(--gw-color-border-normal);
  }

  .group-heading {
    padding: var(--gw-space-1) var(--gw-space-3) 0;
    margin: 0;
    font-size: var(--gw-font-size-xs);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-secondary);
  }

  .separator {
    flex: none;
    height: 0;
    margin: var(--gw-space-0-5) calc(-1 * var(--gw-space-1));
    border: 0;
    border-block-start: max(var(--gw-border-width), 1px) solid
      var(--gw-color-border-normal);
  }

  .text {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-0-5);
  }

  .description {
    font-size: var(--gw-font-size-xs);
    color: var(--gw-color-text-secondary);
  }
`;

/** How far a finger can move, in pixels, before a long press becomes a drag or a scroll. */
const pressSlop = 10;

/** Presses a menu has opened for, so one around it doesn't open for them too. */
const openedPresses = new WeakSet<Event>();

/**
 * The press and hold on a touch screen that opens a menu. It waits on a
 * `pointerdown`, gives up when the finger moves more than 10px or something
 * under it scrolls, and once it has opened drops the click the lift sends.
 * Of menus nested around one another, only the first opens for a press.
 * Give it the `pointerdown` through `start`, `pointermove` through `move`,
 * and `pointerup` and `pointercancel` through `end`.
 */
export class LongPress {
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

  /** The pointer whose press opened the menu, until it lifts; `-1` when any lift ends it. */
  #openedBy: number | undefined;

  /** Whether a press that opened the menu is still down. */
  get held() {
    return this.#openedBy !== undefined;
  }

  /**
   * Calls `open` once the press of `event` has been held `delay`
   * milliseconds. `open` says whether it opened the menu. Call it while the
   * event is being dispatched, so it knows what was pressed.
   */
  start(event: PointerEvent, delay: number, open: () => boolean) {
    this.cancel();

    const timer = window.setTimeout(() => {
      this.cancel();

      if (openedPresses.has(event) || !open()) return;

      openedPresses.add(event);
      this.#openedBy = event.pointerId;
    }, delay);

    const scrolling = new AbortController();

    // A scroll of anything holding what's pressed cancels it. `scroll` stays
    // inside its shadow root, so each node on the way up is listened to
    for (const node of event.composedPath()) {
      node.addEventListener("scroll", () => this.cancel(), {
        signal: scrolling.signal,
      });
    }

    this.#press = { event, timer, scrolling };
  }

  /** Gives up waiting, and returns the `pointerdown` it was waiting on. */
  cancel(): PointerEvent | undefined {
    const press = this.#press;

    if (press === undefined) return undefined;

    window.clearTimeout(press.timer);
    press.scrolling.abort();
    this.#press = undefined;

    return press.event;
  }

  /**
   * Marks `press`, from `cancel`, as the one that opened the menu, such as
   * when the browser asked for a context menu as the finger held, before the
   * wait was up.
   */
  opened(press: PointerEvent) {
    this.#openedBy = -1;
    openedPresses.add(press);
  }

  move(event: PointerEvent) {
    const press = this.#press?.event;

    if (press === undefined || event.pointerId !== press.pointerId) return;

    if (
      Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) >
      pressSlop
    ) {
      this.cancel();
    }
  }

  // The lift that ends a long press also clicks what's under it; that click
  // belongs to the press, so it's dropped. Not every browser sends one, and a
  // click after another press is that press's own
  end(event: PointerEvent) {
    if (this.#press?.event.pointerId === event.pointerId) this.cancel();

    if (
      this.#openedBy === undefined ||
      (this.#openedBy !== event.pointerId && this.#openedBy !== -1)
    ) {
      return;
    }

    this.#openedBy = undefined;

    if (event.type !== "pointerup") return;

    const swallow = (click: MouseEvent) => {
      click.preventDefault();
      click.stopPropagation();
    };

    const dropping = new AbortController();
    const { signal } = dropping;

    window.addEventListener("click", swallow, {
      capture: true,
      once: true,
      signal,
    });
    window.addEventListener("pointerdown", () => dropping.abort(), {
      capture: true,
      once: true,
      signal,
    });
    window.setTimeout(() => dropping.abort(), 400);
  }
}

/** What the element that owns a `Menu` does as it's used. */
export interface MenuHooks {
  /** Where it switches to a bottom sheet, read each time it opens. */
  readonly sheet: () => SheetRule;
  /** Places it once it shows, unless it's a sheet. */
  readonly place?: (popover: HTMLElement) => void;
  /**
   * An item or action was chosen; the menu has closed and the focus is back
   * where it opened from, so what this opens gives it back there, and one that
   * moves it keeps it.
   */
  readonly select: (value: string) => void;
  /** A checkbox item was toggled, with the state it should change to; the menu stays open. */
  readonly check: (value: string, checked: boolean) => void;
  /**
   * It closed itself, on Esc, Tab, a click outside or a choice, so the owner
   * puts the focus back where it opened from.
   */
  readonly dismissed: () => void;
  /** It opened or closed, for any reason. */
  readonly toggled?: (open: boolean) => void;
  /** How its bottom sheet swipes and sizes, and which ways of closing it are off. */
  readonly options?: SheetElementOptions;
  /** The element it belongs to, which an open sheet tells its height. */
  readonly host?: HTMLElement;
}

/**
 * The menu behind `gw-menu-button` and `gw-context-menu`, on the Popover
 * API so it shows in the top layer, over a clear `Scrim` that takes a click
 * outside. Put `scrim.element` and `popover` in a shadow root that adopts
 * `menuStyles`, set `items` and `actions`, and call `show()`, or give a
 * button `popovertarget` for the popover's `id` and call `scrim.show()` on
 * its click. Arrow keys, Home, End and Page Up or Down move between the
 * items, Esc and Tab close it, and it focuses the first item as it opens.
 * As a bottom sheet a finger swipes and sizes it, through `SheetDrag`; the
 * bar is left to touch and the mouse, since a menu holds only its items.
 */
export class Menu {
  readonly #hooks: MenuHooks;

  readonly #options: SheetElementOptions;

  readonly #sheet: SheetDrag;

  // Stops watching the screen for a switch between sheet and popup
  #unwatch: (() => void) | undefined;

  // Items and actions apart, as each is set on its own
  readonly #marks = {
    item: new Map<string, HTMLElement>(),
    action: new Map<string, HTMLElement>(),
  };

  // The popover's name says the same, so this is only for the eye
  readonly #heading = h("p", {
    class: "heading",
    part: "heading",
    role: "none",
    hidden: true,
  });

  readonly #items = h("div", { class: "items", part: "items", role: "none" });

  readonly #actions = h("div", {
    class: "actions",
    part: "actions",
    role: "none",
  });

  /** The menu's surface, a manual popover with the `menu` part. */
  readonly popover: HTMLDivElement;

  /** The clear layer under it, which closes it on a click outside. */
  readonly scrim: Scrim;

  /**
   * Where it opens when it isn't a sheet: `beside` its anchor, `--gw-menu`,
   * or at a `point` the owner's `place` hook sets.
   */
  placement: "beside" | "point" = "beside";

  constructor(hooks: MenuHooks, id = "menu") {
    this.#hooks = hooks;
    this.popover = h(
      "div",
      // Focusable by a press alone, so one on a disabled item leaves the focus
      // in the menu and its keys working
      { id, part: "menu", popover: "manual", role: "menu", tabindex: -1 },
      this.#heading,
      this.#items,
      this.#actions,
    );
    this.#actions.hidden = true;
    this.#options = hooks.options ?? sheetDefaults();
    this.#sheet = new SheetDrag(
      hooks.host ?? this.popover,
      {
        surface: this.popover,
        body: this.#items,
        header: this.#heading,
        footer: this.#actions,
        quiet: true,
      },
      this.#options,
      () => this.#dismiss(),
    );
    this.scrim = new Scrim((way) => {
      if (!closeHeld(this.#options, way)) this.#dismiss();
    });
    this.popover.addEventListener("beforetoggle", this.#onBeforeToggle);
    this.popover.addEventListener("toggle", this.#onToggle);
    this.popover.addEventListener("keydown", this.#onKeydown);
  }

  get open() {
    return this.popover.matches(":popover-open");
  }

  /** The enabled items then actions, in the order arrow keys move through them. */
  get #buttons() {
    return [...this.popover.querySelectorAll("button")].filter(
      (button) => !button.disabled,
    );
  }

  /** Covers the page with the scrim, then shows the menu over it. */
  show() {
    if (this.open) return;

    this.scrim.show();
    this.popover.showPopover();
    this.#size();
  }

  /** Closes the menu, leaving the focus where it is. */
  close() {
    if (this.open) {
      this.#sheet.stop();
      this.popover.hidePopover();
    }
    // Leaving the page hides the menu with no `toggle`, so its scrim would go
    // on taking the next Esc or back gesture
    else if (!this.popover.isConnected) {
      this.#watch(false);
      this.#sheet.stop();
      this.scrim.hide();
    }
  }

  /** Fits an open menu to sheet options changed since it opened. */
  layout() {
    if (!this.open) return;

    this.#watch(true);

    const sheet = opensAsSheet(this.#hooks.sheet());

    // A popup that stays one keeps the place it was given
    if (sheet !== (this.popover.dataset.placement === "sheet")) this.#place();
    else this.#size();
  }

  // Follows the screen turning or resizing only while open
  #watch(open: boolean) {
    this.#unwatch?.();
    this.#unwatch = open
      ? watchSheetRule(this.#hooks.sheet(), this.#place)
      : undefined;
  }

  // Swipeable and sizable while it's a sheet
  #size() {
    if (this.open && this.popover.dataset.placement === "sheet") {
      this.#sheet.attach();
    }
  }

  #dismiss() {
    this.close();
    this.#hooks.dismissed();
  }

  // A sheet or a popup, as the screen is now, which can change while it's open
  readonly #place = () => {
    const sheet = opensAsSheet(this.#hooks.sheet());

    this.popover.dataset.placement = sheet ? "sheet" : this.placement;

    // A sheet sits at the edge, so where `place` last put the menu goes
    if (sheet) {
      this.popover.style.left = "";
      this.popover.style.top = "";
      this.popover.style.maxHeight = "";
      this.#size();
    } else {
      this.#sheet.detach();

      if (this.open) this.#hooks.place?.(this.popover);
    }
  };

  // Decided before it shows, so a sheet slides up from the edge rather than
  // starting by what opened it
  readonly #onBeforeToggle = (event: ToggleEvent) => {
    if (event.newState !== "open") return;

    const sheet = opensAsSheet(this.#hooks.sheet());

    this.popover.dataset.placement = sheet ? "sheet" : this.placement;

    if (sheet) {
      this.popover.style.left = "";
      this.popover.style.top = "";
      this.popover.style.maxHeight = "";
    } else {
      this.#sheet.detach();
    }

    // The list keeps its scroll from the last time, and only takes a new one
    // once it's rendered: after this, but before the first frame, as is the
    // size of a sheet a button's `popovertarget` opened
    requestAnimationFrame(() => {
      this.#items.scrollTop = 0;
      this.#size();
    });
  };

  readonly #onToggle = (event: ToggleEvent) => {
    // A `toggle` from content inside the menu isn't the menu's own
    if (event.target !== this.popover) return;

    const open = event.newState === "open";

    // Removed before this came, the menu has already hidden
    if (open && !this.open) return;

    this.#watch(open);

    if (!open) {
      this.#sheet.stop();
      this.scrim.hide();
      this.#hooks.toggled?.(false);

      return;
    }

    if (this.popover.dataset.placement !== "sheet") {
      this.#hooks.place?.(this.popover);
    }

    this.#buttons[0]?.focus({ preventScroll: true });
    this.#hooks.toggled?.(true);
  };

  readonly #onKeydown = (event: KeyboardEvent) => {
    // The sheet's bar takes its own keys
    if (event.defaultPrevented) return;

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();

      if (!this.#options.noBackClose) this.#dismiss();

      return;
    }

    // Tab leaves a menu: it closes, the focus goes back where it opened from
    // and Tab moves on from there
    if (event.key === "Tab") {
      this.#dismiss();

      return;
    }

    const buttons = this.#buttons;
    const root = this.popover.getRootNode();

    const focused =
      root instanceof ShadowRoot || root instanceof Document
        ? root.activeElement
        : null;

    const index = buttons.findIndex((button) => button === focused);
    const next = listIndex(event.key, index, buttons.length);

    if (next === undefined) return;

    event.preventDefault();
    buttons[next]?.focus();
  };

  /** How far the items list scrolls past its height, for placing the menu whole. */
  get overflow() {
    return this.#items.scrollHeight - this.#items.clientHeight;
  }

  /** Titles the menu while it's a bottom sheet, or leaves it out when empty. */
  setHeading(text: string) {
    this.#heading.textContent = text;
    this.#heading.hidden = text === "";
  }

  /**
   * Sets the items, or says `empty` with none. A checkbox's change re-renders
   * the list with the menu open, so the focus goes back to the item that had it.
   */
  setItems(
    items: readonly MenuItem[],
    empty: string,
    after: readonly MenuItem[] = [],
  ) {
    const root = this.popover.getRootNode();

    const focused =
      root instanceof ShadowRoot || root instanceof Document
        ? root.activeElement
        : null;

    const value =
      focused instanceof HTMLButtonElement && this.#items.contains(focused)
        ? focused.value
        : undefined;

    const none =
      after.length === 0
        ? [h("p", { class: "empty", part: "empty", role: "none" }, empty)]
        : [];

    this.#dropMarks("item", [...items, ...after]);
    this.#items.replaceChildren(
      ...(items.length === 0 ? none : this.#renderItems(items)),
      // Set apart from the items by a separator, when there are any
      ...after.flatMap((item, index) =>
        this.#renderItem(
          { ...item, separator: index === 0 && items.length > 0 },
          "item",
          false,
        ),
      ),
    );

    // An item that went leaves the focus on the first, so the keys still work
    if (value !== undefined) {
      (
        this.#buttons.find((button) => button.value === value) ??
        this.#buttons[0]
      )?.focus();
    }
  }

  setActions(actions: readonly MenuItem[]) {
    this.#dropMarks("action", actions);
    this.#actions.replaceChildren(
      ...actions.flatMap((item, index) =>
        this.#renderItem(item, "action", index === 0),
      ),
    );
    this.#actions.hidden = actions.length === 0;
  }

  /** `first` in its list or group, where a `separator` draws nothing. */
  #dropMarks(kind: "item" | "action", items: readonly MenuItem[]) {
    dropMarks(
      this.#marks[kind],
      items.map(({ value }) => value),
    );
  }

  #renderItem(item: MenuItem, kind: "item" | "action", first: boolean) {
    const checkbox = item.checkbox === true;
    const choice = !checkbox && item.checked !== undefined;

    const button = h(
      "button",
      {
        class: [
          "item",
          kind === "action" && "action",
          item.danger === true && "danger",
        ]
          .filter(Boolean)
          .join(" "),
        part: "item",
        role: checkbox
          ? "menuitemcheckbox"
          : choice
            ? "menuitemradio"
            : "menuitem",
        "aria-checked":
          checkbox || choice ? String(item.checked === true) : null,
        value: item.value,
        disabled: item.disabled === true,
      },
      checkbox ? this.#box(item.checked === true) : null,
      choice ? this.#tick() : null,
      item.mark !== undefined
        ? keptMark(this.#marks[kind], item.value, item.mark, item.label)
        : item.icon
          ? createIcon(item.icon, { part: "item-icon" })
          : h("span", { class: "lead-space", "aria-hidden": "true" }),
      h(
        "span",
        { class: "text" },
        h("span", { part: "item-label" }, item.label),
        item.description
          ? h(
              "span",
              { class: "description", part: "item-description" },
              item.description,
            )
          : null,
      ),
    );

    button.addEventListener("click", () => {
      if (checkbox) {
        this.#hooks.check(item.value, item.checked !== true);
      } else {
        this.#dismiss();
        this.#hooks.select(item.value);
      }
    });

    return item.separator === true && !first
      ? [
          h("hr", { class: "separator", part: "separator", role: "separator" }),
          button,
        ]
      : [button];
  }

  /** Items in runs that share a group, each run under its heading. */
  #renderItems(items: readonly MenuItem[]) {
    if (!items.some((item) => item.group !== undefined)) {
      return items.flatMap((item, index) =>
        this.#renderItem(item, "item", index === 0),
      );
    }

    const runs: { group: string | undefined; items: MenuItem[] }[] = [];

    for (const item of items) {
      const run = runs.at(-1);

      if (run !== undefined && run.group === item.group) {
        run.items.push(item);
      } else {
        runs.push({ group: item.group, items: [item] });
      }
    }

    return runs.map(({ group, items: grouped }, index) => {
      const id = `${this.popover.id}-group-${index}`;

      return h(
        "div",
        {
          class: "group",
          role: "group",
          "aria-labelledby": group === undefined ? null : id,
        },
        group === undefined
          ? null
          : h(
              "p",
              {
                class: "group-heading",
                part: "group-heading",
                id,
                role: "none",
              },
              group,
            ),
        ...grouped.flatMap((item, at) =>
          this.#renderItem(item, "item", at === 0),
        ),
      );
    });
  }

  #tick() {
    const icon = createIcon(tick, { part: "tick" });

    icon.classList.add("tick");

    return icon;
  }

  #box(checked: boolean) {
    const icon = createIcon(checked ? boxChecked : boxEmpty, {
      part: "checkbox",
    });

    icon.classList.add("box");

    return icon;
  }
}
