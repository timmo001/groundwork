/**
 * `gw-resize-handle`: a bar someone drags, presses for a menu, or moves
 * with the keys to resize what's beside it, such as a side panel or a
 * table's column. A WAI-ARIA window splitter.
 * Docs: https://groundwork.timmo.dev/components/resize-handle
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-button.js";
import type {} from "./gw-divider.js";
import type { GwPopover } from "./gw-popover.js";
import { motionDuration, reducedMotion } from "./motion.js";
import { base } from "./styles.js";

/** One entry in a `gw-resize-handle`'s menu. */
export interface ResizeMenuItem {
  /**
   * What it does. `increase`, `decrease` and `reset` are the handle's own
   * and act by themselves; any other value fires `menu-select` with it.
   */
  readonly value: string;
  /** Its text. Defaults to the matching `*-label` for the handle's own. */
  readonly label?: string;
  /** SVG path data for its icon. Defaults to the handle's own icon for them. */
  readonly icon?: string;
  /** Draws a line above it, starting a new group. */
  readonly separator?: boolean;
  /** Keeps the menu open after it's pressed, to press again. Defaults to `true` for `increase` and `decrease`. */
  readonly keepOpen?: boolean;
}

// MDI's arrow-expand-horizontal, arrow-collapse-horizontal,
// arrow-expand-vertical, arrow-collapse-vertical and restore
const widerIcon =
  "M9,11H15V8L19,12L15,16V13H9V16L5,12L9,8V11M2,20V4H4V20H2M20,20V4H22V20H20Z";

const narrowerIcon =
  "M13,20V4H15.03V20H13M10,20V4H12.03V20H10M5,8L9.03,12L5,16V13H2V11H5V8M20,16L16,12L20,8V11H23V13H20V16Z";

const tallerIcon =
  "M13,9V15H16L12,19L8,15H11V9H8L12,5L16,9H13M4,2H20V4H4V2M4,20H20V22H4V20Z";

const shorterIcon =
  "M4,12H20V14H4V12M4,9H20V11H4V9M16,4L12,8L8,4H11V1H13V4H16M8,19L12,15L16,19H13V22H11V19H8Z";

const resetIcon =
  "M13,3A9,9 0 0,0 4,12H1L4.89,15.89L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3Z";

/** The menu without `items`: wider, narrower, then reset. */
const defaultItems: readonly ResizeMenuItem[] = [
  { value: "increase" },
  { value: "decrease" },
  { value: "reset", separator: true },
];

/** How far a press may wander before it's a drag, with a mouse and a finger. */
const mouseSlop = 4;

const touchSlop = 8;

/** How long a mouse press waits for a second click before opening the menu. */
const doubleClickDelay = 250;

/** A drag from its press to its release. */
interface Drag {
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  readonly from: number;
  readonly slop: number;
  /** Which way along the axis raises the value: 1 or -1. */
  readonly sign: number;
  /** Whether the menu was open at the press, which the press then closes. */
  readonly closesMenu: boolean;
  moved: boolean;
  cancelled: boolean;
  /** The pointer's latest place, drawn on the next frame. */
  at: { readonly x: number; readonly y: number };
}

/**
 * A bar that resizes what's beside it, such as a side panel, a split
 * view's two halves or a table's column, following WAI-ARIA's window
 * splitter. Drag it with a mouse, pen or finger, and Esc puts it back. Press
 * it without dragging, or press Enter or Space on it, for a menu of Wider,
 * Narrower and Reset size, the way to resize without a drag. The menu opens
 * beside the bar where it was pressed along it, so a tall bar's menu stays
 * by the pointer; from the keys or a screen reader, it opens from the
 * middle of the bar's part in view. While the
 * menu's open, J and L (I and K on a flat bar) step it live, further with
 * Shift, and 0 resets it. A double click resets it. Focused, the arrow keys
 * step it, further with Shift, and Home and End take it to `min` and `max`.
 *
 * The handle keeps `value`, between `min` and `max`, and fires `input` as it
 * changes and `change` once it settles; the page sizes its panel from
 * `value` and keeps it. `default-value` is where Reset goes: `reset` fires
 * first, and a page that works the default out itself, such as from the
 * layout, calls `preventDefault()` and sets the size it wants. Steps from
 * the keys and the menu glide on `--gw-motion-fast`, and jump under reduced
 * motion; a drag follows the pointer, one update a frame.
 *
 * `orientation` is the bar's own: `vertical`, upright, moves sideways and
 * sizes a width; `horizontal`, flat, moves up and down and sizes a height.
 * `grow` says which way raises the value: toward the end (right in a
 * left-to-right page, or down), for a handle on a panel's end edge, or the
 * start, for one on its start edge. `items` replaces the menu's entries,
 * mixing the handle's own with the page's, which fire `menu-select`.
 *
 * @element gw-resize-handle
 * @summary A bar that resizes what's beside it, by drag, menu or keys.
 *
 * @attr {number} value - The size it sets, in the page's own unit, such as pixels.
 * @attr {number} min - The least `value` goes. Defaults to `0`.
 * @attr {number} max - The most `value` goes. Defaults to no limit.
 * @attr {number} default-value - Where Reset puts it.
 * @attr {number} step - How far an arrow key moves it; Shift moves four times as far, and Wider and Narrower twice. Defaults to `16`.
 * @attr {"vertical"|"horizontal"} orientation - The bar's own: `vertical` sizes a width, `horizontal` a height. Defaults to `vertical`.
 * @attr {"end"|"start"} grow - Which way raises the value: toward the inline end or the bottom, or the start or the top. Defaults to `end`.
 * @attr {"center"|"start"|"end"} line - Where its line sits across the hit area, such as `end` on a table column's edge. Defaults to `center`.
 * @attr {string} label - Its accessible name. Defaults to `Resize`.
 * @attr {string} heading - The menu's heading. Defaults to `label`.
 * @attr {string} double-click - The menu entry a double click runs, by value, or `none`. Defaults to `reset`.
 * @attr {ResizeMenuItem[]} items - The menu's entries in order, as JSON or a property. Defaults to Wider, Narrower and, after a line, Reset size.
 * @attr {boolean} disabled - Stops it resizing and takes it out of the tab order.
 * @attr {boolean} dragging - Set while it's dragged, such as to keep a resize cursor or stop transitions. Read-only.
 * @attr {string} increase-label - The menu's Wider entry. Defaults to `Wider`, or `Taller` on a flat bar.
 * @attr {string} decrease-label - The menu's Narrower entry. Defaults to `Narrower`, or `Shorter` on a flat bar.
 * @attr {string} reset-label - The menu's Reset size entry. Defaults to `Reset size`.
 *
 * @csspart handle - The focusable separator, the whole hit area.
 * @csspart line - The line drawn on it.
 * @csspart menu - The menu a press opens, a `gw-popover`, placed from the point pressed along the bar.
 * @csspart item - Each menu entry, a `gw-button`, also named `item-` and its value, such as `item-reset`.
 * @csspart divider - The line before an entry with `separator`, a `gw-divider`.
 *
 * @cssprop --gw-resize-handle-size - The hit area's thickness. Defaults to `1.5rem`, the least target WCAG 2.2 allows.
 * @cssprop --gw-resize-handle-line - The line's color. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-resize-handle-line-active - The line under the pointer, focused, dragged or with its menu open. Defaults to `--gw-color-accent`.
 * @cssprop --gw-resize-handle-line-opacity - The line's opacity at rest, such as `1` to show it while its panel is hovered. Defaults to `0`, or `1` on a touch screen.
 * @cssprop --gw-resize-handle-line-scale - The line's length at rest, as a share of its full length. Defaults to `0.3`, or `1` on a touch screen.
 * @cssprop --gw-resize-handle-inset - How far the line stops short of the bar's ends at rest. Defaults to `--gw-space-3`.
 *
 * @fires {Event} input - As `value` changes during a drag or a glide, and when Esc puts a drag back.
 * @fires {CustomEvent<{ reset: boolean }>} change - Once `value` settles at a new size. Keep it then; `detail.reset` is true when Reset set it, to forget a kept size rather than keep the default.
 * @fires {Event} cancel - When Esc ends a drag, after `input` puts `value` back.
 * @fires {Event} reset - Before Reset sets `default-value`, cancelable: call `preventDefault()` to set the size yourself.
 * @fires {CustomEvent<{ value: string }>} menu-select - When a menu entry of the page's own is pressed, or a double click runs one.
 */
export class GwResizeHandle extends GwElement {
  static override shadowRootOptions: ShadowRootInit = {
    mode: "open",
    delegatesFocus: true,
  };

  static override properties = {
    value: { type: "number" },
    min: { type: "number" },
    max: { type: "number" },
    defaultValue: { type: "number", attribute: "default-value" },
    step: { type: "number" },
    orientation: { reflect: true },
    grow: { reflect: true },
    line: { reflect: true },
    label: {},
    heading: {},
    doubleClick: { attribute: "double-click" },
    items: { type: "json" },
    disabled: { type: "boolean", reflect: true },
    increaseLabel: { attribute: "increase-label" },
    decreaseLabel: { attribute: "decrease-label" },
    resetLabel: { attribute: "reset-label" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        position: relative;
        display: block;
        flex: none;
        inline-size: var(--gw-resize-handle-size, 1.5rem);
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
      }

      :host([orientation="horizontal"]) {
        inline-size: auto;
        block-size: var(--gw-resize-handle-size, 1.5rem);
      }

      :host([disabled]) {
        pointer-events: none;
      }

      .handle {
        position: absolute;
        inset: 0;
        cursor: col-resize;
        touch-action: none;
        outline: none;
      }

      :host([orientation="horizontal"]) .handle {
        cursor: row-resize;
      }

      :host([disabled]) .handle {
        cursor: default;
      }

      /* The point the menu opens from: where the bar was pressed, or the
         middle of its part in view, across its whole thickness */
      .point {
        position: absolute;
        inset: var(--at, 50%) 0 auto;
        pointer-events: none;
        anchor-name: --gw-resize-handle-point;
      }

      :host([orientation="horizontal"]) .point {
        inset: 0 auto 0 var(--at, 50%);
      }

      gw-popover::part(surface) {
        position-anchor: --gw-resize-handle-point;
      }

      .handle:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      /* The line grows into view under the pointer or the keyboard */
      .line {
        position: absolute;
        inset-block: var(--gw-resize-handle-inset, var(--gw-space-3));
        inset-inline-start: calc(50% - 1px);
        width: 2px;
        pointer-events: none;
        background: var(--gw-resize-handle-line, var(--gw-color-border-loud));
        border-radius: var(--gw-radius-pill, 999px);
        opacity: var(--gw-resize-handle-line-opacity, 0);
        scale: 1 var(--gw-resize-handle-line-scale, 0.3);
        transition:
          opacity var(--gw-motion-fast) var(--gw-motion-easing),
          scale var(--gw-motion-fast) var(--gw-motion-easing),
          inset var(--gw-motion-fast) var(--gw-motion-easing),
          width var(--gw-motion-fast) var(--gw-motion-easing),
          height var(--gw-motion-fast) var(--gw-motion-easing),
          background-color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      :host([line="start"]) .line {
        inset-inline-start: 0;
      }

      :host([line="end"]) .line {
        inset-inline: auto 0;
      }

      :host([orientation="horizontal"]) .line {
        inset-block: calc(50% - 1px) auto;
        inset-inline: var(--gw-resize-handle-inset, var(--gw-space-3));
        width: auto;
        height: 2px;
        scale: var(--gw-resize-handle-line-scale, 0.3) 1;
      }

      :host([orientation="horizontal"][line="start"]) .line {
        inset-block: 0 auto;
      }

      :host([orientation="horizontal"][line="end"]) .line {
        inset-block: auto 0;
      }

      :host(:not([disabled])) .handle:is(:hover, :focus-visible, .open) .line,
      :host([dragging]) .line {
        inset-block: var(--gw-space-1);
        width: 3px;
        background: var(--gw-resize-handle-line-active, var(--gw-color-accent));
        opacity: 1;
        scale: 1 1;
      }

      :host([orientation="horizontal"]:not([disabled]))
        .handle:is(:hover, :focus-visible, .open)
        .line,
      :host([orientation="horizontal"][dragging]) .line {
        inset-block: calc(50% - 1.5px) auto;
        inset-inline: var(--gw-space-1);
        width: auto;
        height: 3px;
      }

      :host([orientation="horizontal"][line="start"]:not([disabled]))
        .handle:is(:hover, :focus-visible, .open)
        .line,
      :host([orientation="horizontal"][line="start"][dragging]) .line {
        inset-block: 0 auto;
      }

      :host([orientation="horizontal"][line="end"]:not([disabled]))
        .handle:is(:hover, :focus-visible, .open)
        .line,
      :host([orientation="horizontal"][line="end"][dragging]) .line {
        inset-block: auto 0;
      }

      /* A touch screen has no hover to reveal the line */
      @media (hover: none) {
        .line {
          opacity: var(--gw-resize-handle-line-opacity, 1);
          scale: 1 var(--gw-resize-handle-line-scale, 1);
        }

        :host([orientation="horizontal"]) .line {
          scale: var(--gw-resize-handle-line-scale, 1) 1;
        }
      }

      .actions {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
      }

      .actions gw-button {
        justify-content: start;
      }

      /* The quiet border all but disappears on the menu's raised surface in
         dark mode */
      .actions gw-divider {
        --gw-divider-color: var(--gw-color-border-normal);
      }

      @media (forced-colors: active) {
        .line {
          background: GrayText;
        }

        :host(:not([disabled])) .handle:is(:hover, :focus-visible, .open) .line,
        :host([dragging]) .line {
          forced-color-adjust: none;
          background: Highlight;
        }
      }
    `,
  ];

  declare value: number | undefined;
  declare min: number;
  declare max: number | undefined;
  declare defaultValue: number | undefined;
  declare step: number;
  declare orientation: "vertical" | "horizontal";
  declare grow: "end" | "start";
  declare line: "center" | "start" | "end";
  declare label: string;
  declare heading: string | undefined;
  declare doubleClick: string;
  declare items: readonly ResizeMenuItem[] | undefined;
  declare disabled: boolean;
  declare increaseLabel: string | undefined;
  declare decreaseLabel: string | undefined;
  declare resetLabel: string;

  /** Where along the bar the menu opens from, such as the point pressed. */
  readonly #point = h("span", { class: "point", "aria-hidden": "true" });

  readonly #handle = h(
    "div",
    { class: "handle", part: "handle", role: "separator" },
    h("span", { class: "line", part: "line", "aria-hidden": "true" }),
    this.#point,
  );

  /** The menu, made on its first opening, so a table of handles pays nothing until then. */
  #menu: GwPopover | undefined;

  #drag: Drag | undefined;

  /** The frame booked to draw the pointer's latest place. */
  #frame = 0;

  /** A press that didn't drag, and where, until its click opens the menu there. */
  #pressed:
    | { readonly mouse: boolean; readonly x: number; readonly y: number }
    | undefined;

  /** The menu a mouse press opens, held for a moment for a double click. */
  #pendingMenu: ReturnType<typeof setTimeout> | undefined;

  /** The glide under way, where it ends, and whether Reset started it. */
  #glide:
    { frame: number; readonly to: number; readonly reset: boolean } | undefined;

  constructor() {
    super();
    this.value = undefined;
    this.min = 0;
    this.max = undefined;
    this.defaultValue = undefined;
    this.step = 16;
    this.orientation = "vertical";
    this.grow = "end";
    this.line = "center";
    this.label = "Resize";
    this.heading = undefined;
    this.doubleClick = "reset";
    this.items = undefined;
    this.disabled = false;
    this.increaseLabel = undefined;
    this.decreaseLabel = undefined;
    this.resetLabel = "Reset size";
  }

  /** Whether its menu is open. */
  get menuOpen() {
    return this.#menu?.open ?? false;
  }

  /** Keeps a value between `min` and `max`. */
  clamp(value: number) {
    return Math.min(this.max ?? Infinity, Math.max(this.min, value));
  }

  /**
   * Resizes by `amount`, as an arrow key does, gliding there and firing
   * `change` once it lands.
   */
  stepBy(amount: number) {
    this.glideTo((this.#glide?.to ?? this.value ?? this.min) + amount);
  }

  /** Glides `value` to a new size, firing `input` on the way and `change` once it lands. */
  glideTo(target: number) {
    this.#glideTo(target, false);
  }

  #glideTo(target: number, reset: boolean) {
    const to = this.clamp(target);
    const from = this.value ?? to;

    this.#stopGlide();

    const duration = reducedMotion()
      ? 0
      : motionDuration(this, "--gw-motion-fast", 150);

    if (duration <= 16 || Math.abs(to - from) < 0.5) {
      this.#set(to);
      this.#fireChange(reset);

      return;
    }

    const start = performance.now();

    const frame = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);

      // Ease out, landing gently
      this.#set(from + (to - from) * (1 - (1 - progress) ** 3));

      if (progress < 1) {
        if (this.#glide !== undefined)
          this.#glide.frame = requestAnimationFrame(frame);

        return;
      }

      this.#glide = undefined;
      this.#fireChange(reset);
    };

    this.#glide = { frame: requestAnimationFrame(frame), to, reset };
  }

  /** Runs Reset: fires `reset`, then glides to `default-value` unless the page took it. */
  reset() {
    if (!this.dispatchEvent(new Event("reset", { cancelable: true }))) return;

    if (this.defaultValue !== undefined) this.#glideTo(this.defaultValue, true);
  }

  /**
   * Opens its menu beside the bar, from `at` along it, a point in the
   * window such as where it was pressed, or from the middle of the bar's
   * part in view without one.
   */
  showMenu(at?: { readonly x: number; readonly y: number }) {
    if (this.disabled) return;

    const menu = this.#ensureMenu();

    this.#renderMenu(menu);
    this.#placePoint(at);
    this.#handle.classList.add("open");
    menu.show(this.#handle);
  }

  /** Closes its menu. */
  closeMenu() {
    this.#menu?.close();
  }

  /**
   * Moves the point the menu opens from to `at` along the bar, or to the
   * middle of its part in view, so a tall bar's menu opens where it was
   * pressed rather than past its far end.
   */
  #placePoint(at: { readonly x: number; readonly y: number } | undefined) {
    const rect = this.#handle.getBoundingClientRect();
    const flat = this.orientation === "horizontal";
    const start = flat ? rect.left : rect.top;
    const length = flat ? rect.width : rect.height;
    const view = flat ? window.innerWidth : window.innerHeight;

    const from =
      at === undefined
        ? (Math.max(start, 0) + Math.min(start + length, view)) / 2
        : flat
          ? at.x
          : at.y;

    this.#point.style.setProperty(
      "--at",
      `${Math.min(length, Math.max(0, from - start))}px`,
    );
  }

  #stopGlide() {
    if (this.#glide !== undefined) cancelAnimationFrame(this.#glide.frame);

    this.#glide = undefined;
  }

  /** Fires `change`, saying whether Reset set the size. */
  #fireChange(reset: boolean) {
    this.dispatchEvent(
      new CustomEvent("change", {
        detail: { reset },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Sets `value` and fires `input` when it changes. */
  #set(value: number) {
    if (value === this.value) return;

    this.value = value;
    this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  }

  /** Which way a positive move along the axis takes the value: 1 or -1. */
  #sign() {
    const toEnd = this.grow === "start" ? -1 : 1;

    return this.orientation === "horizontal" ||
      getComputedStyle(this).direction !== "rtl"
      ? toEnd
      : -toEnd;
  }

  readonly #onPress = (event: PointerEvent) => {
    if (
      this.disabled ||
      this.#drag !== undefined ||
      (event.pointerType === "mouse" && event.button !== 0)
    ) {
      return;
    }

    // No text selection, no scroll under a finger, and no drag of what's
    // under it
    event.preventDefault();
    event.stopPropagation();
    this.#pressed = undefined;
    this.#clearPendingMenu();

    // A glide caught by the press ends where it is, and says so, so the page
    // keeps the size it shows even when no drag follows
    if (this.#glide !== undefined) {
      this.#stopGlide();
      this.#fireChange(false);
    }

    this.#handle.setPointerCapture(event.pointerId);
    window.addEventListener("keydown", this.#onEscape, { capture: true });

    this.#drag = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      at: { x: event.clientX, y: event.clientY },
      from: this.value ?? this.min,
      slop: event.pointerType === "mouse" ? mouseSlop : touchSlop,
      sign: this.#sign(),
      closesMenu: this.menuOpen,
      moved: false,
      cancelled: false,
    };
  };

  /** The value the pointer's place gives, along the bar's axis. */
  #dragged(drag: Drag) {
    const moved =
      this.orientation === "horizontal"
        ? drag.at.y - drag.y
        : drag.at.x - drag.x;

    return this.clamp(drag.from + moved * drag.sign);
  }

  readonly #onMove = (event: PointerEvent) => {
    const drag = this.#drag;

    if (
      drag === undefined ||
      drag.cancelled ||
      event.pointerId !== drag.pointer
    )
      return;

    drag.at = { x: event.clientX, y: event.clientY };

    if (!drag.moved) {
      const moved =
        this.orientation === "horizontal"
          ? event.clientY - drag.y
          : event.clientX - drag.x;

      if (Math.abs(moved) < drag.slop) return;

      drag.moved = true;
      setAttribute(this, "dragging", true);
      window.getSelection()?.removeAllRanges();
    }

    // One write a frame, however often the pointer reports
    if (this.#frame === 0) {
      this.#frame = requestAnimationFrame(() => {
        this.#frame = 0;

        const current = this.#drag;

        if (current !== undefined && !current.cancelled)
          this.#set(this.#dragged(current));
      });
    }
  };

  #endDrag() {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    window.removeEventListener("keydown", this.#onEscape, { capture: true });
    this.#drag = undefined;
    setAttribute(this, "dragging", false);
  }

  readonly #onRelease = (event: PointerEvent) => {
    const drag = this.#drag;

    if (drag === undefined || event.pointerId !== drag.pointer) return;

    this.#endDrag();

    if (drag.cancelled) return;

    if (drag.moved) {
      drag.at = { x: event.clientX, y: event.clientY };
      this.#set(this.#dragged(drag));
      this.#fireChange(false);

      return;
    }

    // The menu opens on the click this release fires: opened now, a tap's
    // click would land on the menu's scrim and close it at once
    if (!drag.closesMenu) {
      this.#pressed = {
        mouse: event.pointerType === "mouse",
        x: drag.x,
        y: drag.y,
      };
    }
  };

  /** A lost pointer, such as a canceled touch, puts a drag back. */
  readonly #onLost = (event: PointerEvent) => {
    const drag = this.#drag;

    if (drag === undefined || event.pointerId !== drag.pointer) return;

    this.#endDrag();

    if (drag.moved && !drag.cancelled) this.#putBack(drag);
  };

  #putBack(drag: Drag) {
    this.#set(drag.from);
    this.dispatchEvent(new Event("cancel", { bubbles: true, composed: true }));
  }

  /** Esc while dragging puts it back as it was. */
  readonly #onEscape = (event: KeyboardEvent) => {
    const drag = this.#drag;

    if (event.key !== "Escape" || drag === undefined || drag.cancelled) return;

    event.preventDefault();
    event.stopPropagation();
    drag.cancelled = true;
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    setAttribute(this, "dragging", false);

    if (drag.moved) this.#putBack(drag);
  };

  readonly #onClick = (event: MouseEvent) => {
    if (this.disabled) return;

    const pressed = this.#pressed;

    this.#pressed = undefined;

    // A click with no press before it, such as a screen reader's, opens the
    // menu; one after a drag came from the pointer
    if (pressed === undefined) {
      if (event.detail === 0) this.showMenu();

      return;
    }

    this.#clearPendingMenu();

    // A mouse's second click might be a double click, which runs its own
    if (pressed.mouse && this.doubleClick !== "none") {
      this.#pendingMenu = setTimeout(() => {
        this.#pendingMenu = undefined;
        this.showMenu(pressed);
      }, doubleClickDelay);
    } else {
      this.showMenu(pressed);
    }
  };

  readonly #onDoubleClick = () => {
    if (this.disabled || this.doubleClick === "none") return;

    this.#clearPendingMenu();
    window.getSelection()?.removeAllRanges();
    this.#run(this.doubleClick);
  };

  #clearPendingMenu() {
    clearTimeout(this.#pendingMenu);
    this.#pendingMenu = undefined;
  }

  /** Steps one way along the bar: -1 toward the left or top, 1 the other. */
  #stepAlong(direction: -1 | 1, big: boolean) {
    this.stepBy(direction * this.#sign() * this.step * (big ? 4 : 1));
  }

  readonly #onKey = (event: KeyboardEvent) => {
    // Keys in the menu are its own
    if (
      this.disabled ||
      (this.#menu !== undefined && event.composedPath().includes(this.#menu))
    ) {
      return;
    }

    const flat = this.orientation === "horizontal";
    const back = flat ? "ArrowUp" : "ArrowLeft";
    const forward = flat ? "ArrowDown" : "ArrowRight";

    // The bar moves the way the arrow points, whichever way that sizes it
    if (event.key === back || event.key === forward) {
      event.preventDefault();
      this.#stepAlong(event.key === back ? -1 : 1, event.shiftKey);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();

      const to = event.key === "Home" ? this.min : this.max;

      if (to !== undefined) this.glideTo(to);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.showMenu();
    }
  };

  /**
   * While the menu's open, J and L (I and K on a flat bar) step live,
   * further with Shift, and 0 resets, leaving Tab and the arrow keys to
   * move through the menu.
   */
  readonly #onMenuKey = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const key = event.key.toLowerCase();
    const flat = this.orientation === "horizontal";
    const back = flat ? "i" : "j";
    const forward = flat ? "k" : "l";

    if (key === back || key === forward) {
      event.preventDefault();
      event.stopPropagation();
      this.#stepAlong(key === back ? -1 : 1, event.shiftKey);
    } else if (event.key === "0") {
      event.preventDefault();
      event.stopPropagation();
      this.closeMenu();
      this.reset();
    }
  };

  #ensureMenu() {
    if (this.#menu !== undefined) return this.#menu;

    const menu = h("gw-popover", { part: "menu", fit: true });

    menu.addEventListener("keydown", this.#onMenuKey, { capture: true });
    menu.addEventListener("close", (event) => {
      // The menu's own, not the handle's, so an overlay around it stays open
      event.stopPropagation();
      this.#handle.classList.remove("open");
    });
    this.renderRoot.append(menu);
    this.#menu = menu;

    return menu;
  }

  /** The menu's entries, with the handle's own text and icons filled in. */
  #entries() {
    const flat = this.orientation === "horizontal";

    const own = new Map([
      [
        "increase",
        {
          label: this.increaseLabel ?? (flat ? "Taller" : "Wider"),
          icon: flat ? tallerIcon : widerIcon,
        },
      ],
      [
        "decrease",
        {
          label: this.decreaseLabel ?? (flat ? "Shorter" : "Narrower"),
          icon: flat ? shorterIcon : narrowerIcon,
        },
      ],
      ["reset", { label: this.resetLabel, icon: resetIcon }],
    ]);

    return (this.items?.length ? this.items : defaultItems).map((item) => ({
      ...item,
      label: item.label ?? own.get(item.value)?.label ?? item.value,
      icon: item.icon ?? own.get(item.value)?.icon,
      keepOpen:
        item.keepOpen ??
        (item.value === "increase" || item.value === "decrease"),
    }));
  }

  #renderMenu(menu: GwPopover) {
    setAttribute(menu, "heading", this.heading ?? this.label);

    const actions = h("div", { class: "actions" });

    for (const item of this.#entries()) {
      if (item.separator) actions.append(h("gw-divider", { part: "divider" }));

      const button = h(
        "gw-button",
        {
          part: `item item-${item.value}`,
          icon: item.icon,
          appearance: "plain",
          variant: "neutral",
        },
        item.label,
      );

      button.addEventListener("click", () => {
        if (!item.keepOpen) {
          this.closeMenu();
          // Before `menu-select`, so what it opens gives the focus back here
          this.#handle.focus({ preventScroll: true });
        }

        this.#run(item.value);
      });
      actions.append(button);
    }

    menu.replaceChildren(actions);
  }

  /** Runs a menu entry: the handle's own act, the page's fire `menu-select`. */
  #run(value: string) {
    if (value === "increase" || value === "decrease") {
      this.stepBy(this.step * 2 * (value === "increase" ? 1 : -1));
    } else if (value === "reset") {
      this.reset();
    } else {
      this.dispatchEvent(
        new CustomEvent("menu-select", {
          detail: { value },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  override disconnectedCallback() {
    this.#clearPendingMenu();
    this.#stopGlide();

    if (this.#drag !== undefined) this.#endDrag();

    super.disconnectedCallback();
  }

  protected override create(root: ShadowRoot) {
    this.#handle.addEventListener("pointerdown", this.#onPress);
    this.#handle.addEventListener("pointermove", this.#onMove);
    this.#handle.addEventListener("pointerup", this.#onRelease);
    this.#handle.addEventListener("pointercancel", this.#onLost);
    this.#handle.addEventListener("lostpointercapture", this.#onLost);
    this.#handle.addEventListener("click", this.#onClick);
    this.#handle.addEventListener("dblclick", this.#onDoubleClick);
    // On the host, so the keys reach it however it's focused
    this.addEventListener("keydown", this.#onKey);
    root.append(this.#handle);
  }

  protected override update(changed: ReadonlySet<string>) {
    const handle = this.#handle;

    setAttribute(handle, "aria-orientation", this.orientation);
    setAttribute(handle, "aria-label", this.label);
    setAttribute(handle, "tabindex", this.disabled ? null : 0);
    setAttribute(handle, "aria-disabled", this.disabled ? "true" : null);
    setAttribute(
      handle,
      "aria-valuenow",
      this.value === undefined ? null : Math.round(this.value),
    );
    setAttribute(handle, "aria-valuemin", Math.round(this.min));
    setAttribute(
      handle,
      "aria-valuemax",
      this.max === undefined ? null : Math.round(this.max),
    );

    if (changed.has("disabled") && this.disabled) {
      this.#clearPendingMenu();
      this.#pressed = undefined;
      this.closeMenu();

      const drag = this.#drag;

      if (drag !== undefined) {
        this.#endDrag();

        if (drag.moved && !drag.cancelled) this.#putBack(drag);
      }
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-resize-handle": GwResizeHandle;
  }
}
