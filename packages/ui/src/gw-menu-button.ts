/**
 * `gw-menu-button`: a button that opens a menu of items and actions.
 * Docs: https://groundwork.timmo.dev/components/menu-button
 *
 * @module
 */
import {
  defaultLabelsBelow,
  defaultSheetBelow,
  defaultSheetBelowHeight,
} from "./adaptive.js";
import { Below } from "./below.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import { isMenuKey } from "./keys.js";
import { LongPress, Menu, menuStyles, type MenuItem } from "./menu.js";
import {
  type SheetOpenAt,
  type SheetResize,
  sheetDefaults,
  sheetProperties,
} from "./sheet-drag.js";
import { mirroredAttributes, overflowItem, workControl } from "./overflow.js";
import {
  base,
  controlSizes,
  createIcon,
  setIconPath,
  targetArea,
} from "./styles.js";

export type { MenuItem } from "./menu.js";

/**
 * A button that opens a menu on the Popover API, so it shows in the top
 * layer and closes on Esc, a click outside, or Tab, which moves on from it.
 * A clear scrim covers the page
 * while it's open, so that click only closes it, and nothing beneath reacts.
 * Set `items`; arrow keys, Home and End move between them, and choosing one
 * fires `select` with its `value` and closes the menu.
 *
 * A tap or click on the button opens it, and so do the ways into a context
 * menu: a right-click, a long press on a touch screen, and the ContextMenu
 * key or Shift+F10 while it's focused.
 *
 * Contextual actions, such as "Add a schedule", go in `actions`: they stay
 * below the items as the list scrolls, so they're found without scrolling to
 * the end, and with no items the menu says `empty` above them.
 *
 * For a menu of choices, such as sort and order, give each item `checked`:
 * the picked one shows a tick, and `separator` starts the next group.
 * Items with `checkbox` toggle instead, firing `check` and keeping the menu
 * open, and `group` lists items under a heading.
 *
 * Items render inside the component, so a page's own button styles can't
 * reach them; style them through the `menu`, `item` and other parts.
 *
 * On a narrow or short screen, under 600px wide or 500px tall, the menu is a
 * bottom sheet, titled with `heading`, else `label`.
 *
 * @element gw-menu-button
 * @summary A button that opens a menu of items and actions.
 *
 * @attr {string} label - The trigger's text.
 * @attr {string} heading - What the menu is for, such as "Sort by", when the trigger shows the current choice: it names the menu, starts the trigger's accessible name and is its tooltip.
 * @attr {string} icon - SVG path data for an icon before the trigger's text.
 * @attr {string} empty - What the menu says with no items. Defaults to `Nothing here yet`.
 * @attr {MenuItem[]} items - The items, as JSON.
 * @attr {MenuItem[]} actions - Actions pinned under the items, as JSON.
 * @attr {"xs"|"small"|"medium"|"large"|"xl"} size - The trigger's size, 24 to 56px tall. Defaults to `medium`.
 * @attr {"accent"|"filled"|"outlined"|"plain"} appearance - How the trigger is drawn: `filled` is a neutral fill with a border, and the others match a neutral `gw-button` of that appearance, so it sits in a row of them. Defaults to `filled`.
 * @attr {boolean} active - Marks the trigger as set, such as a grouping that's on, with an accent border and text.
 * @attr {boolean} full - Fills the width it's in: the text takes the room with the chevron at the end, or the icon stays centered with the text hidden, and the menu is at least as wide.
 * @attr {"show"|"hide"|"auto"} labels - Whether the trigger's text shows beside its icon: always, never (a square icon button without the chevron, such as ⋮ for more actions), or not below `labels-below`. Defaults to `show`.
 * @attr {string} labels-below - The viewport width, as a CSS length, below which `labels="auto"` hides the trigger's text. Defaults to `40rem`.
 * @attr {boolean} loading - Shows a spinning ring in the icon's place and disables the trigger, while a chosen action runs.
 * @attr {number} long-press - How long a press on a touch screen waits before it opens the menu, in milliseconds; `0` turns it off. Defaults to `500`.
 * @attr {number} sheet-below - Overrides the viewport width in pixels below which the menu is a bottom sheet; `0` turns the width rule off. Defaults to `600`.
 * @attr {number} sheet-below-height - Overrides the viewport height in pixels below which the menu is a bottom sheet, such as a phone on its side; `0` turns the height rule off. Defaults to `500`.
 * @attr {"half"|"largest"} open-at - The size a bottom sheet opens at: `half` the screen, or its `largest`, with the smaller ones still a drag away. Short content has one size, its own, either way. Defaults to `half`.
 * @attr {"snap"|"free"|"none"} resize - How a bottom sheet sizes: `snap` to its smallest, opening and largest sizes, `free` wherever it's let go, or `none` at its content's height, up to the largest. Defaults to `snap`.
 * @attr {boolean} no-swipe-close - A swipe resists and springs back rather than closing the bottom sheet.
 * @attr {boolean} no-outside-close - A press outside does nothing, beside its button too.
 * @attr {boolean} no-back-close - Escape and Back don't close it, beside its button too.
 * @attr {boolean} no-handle - Hides the bottom sheet's bar; the heading still drags.
 * @attr {boolean} no-handle-tap - A press on the bar does nothing.
 * @attr {"anywhere"|"handle"} drag-from - Where a finger drags the bottom sheet from: `anywhere`, or the bar and heading only. Defaults to `anywhere`.
 * @attr {string} handle-label - No effect on a menu, whose bar only shows that it drags and is hidden from screen readers.
 * @attr {number} swipe-speed - How fast, in pixels a second, a release counts as a quick swipe. Defaults to `500`.
 * @attr {number} close-distance - How far, in pixels, below its smallest size a slow drag closes it, never more than half that size. Defaults to `56`.
 *
 * @csspart trigger - The button that opens the menu.
 * @csspart trigger-icon - The trigger's icon.
 * @csspart trigger-label - The trigger's text.
 * @csspart chevron - The chevron after the trigger's text.
 * @csspart ring - The spinning ring while `loading`.
 * @csspart menu - The menu's surface.
 * @csspart heading - The title of the menu as a bottom sheet.
 * @csspart scrim - The clear layer over the page that takes a click outside.
 * @csspart items - The scrolling list of items.
 * @csspart actions - The actions pinned under the items.
 * @csspart handle - A bottom sheet's bar, for touch and the mouse.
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
 * @cssprop --gw-menu-button-scale - Scales the trigger, around 1 for medium.
 * @cssprop --gw-control-scale - Scales its height and icon with the theme's density. The theme sets it.
 * @cssprop --gw-target-min - The least hit area, reaching past the trigger's edges where it's smaller. The theme sets it, larger on a touch screen; `0px` turns it off.
 * @cssprop --gw-menu-button-menu-width - The menu's least width. Defaults to `15rem`.
 * @cssprop --gw-menu-button-menu-height - The tallest the menu grows before its items scroll. Defaults to `24rem`.
 * @cssprop --gw-menu-button-backdrop - The backdrop behind the menu as a bottom sheet. Defaults to `rgb(0 0 0 / 40%)`.
 * @cssprop --gw-adaptive-sheet-width - The widest the menu grows as a bottom sheet, centered. Defaults to `40rem`.
 * @cssprop --gw-adaptive-sheet-height - The largest the menu grows as a bottom sheet, its items scrolling past that. Defaults to `90dvh`.
 * @cssprop --gw-adaptive-sheet-open-height - The height of its half size, which a longer menu opens at unless `open-at` is `largest`. Defaults to `50dvh`.
 * @cssprop --gw-adaptive-sheet-min-height - A bottom sheet's smallest size; `0` for none. Defaults to `25dvh`.
 * @cssprop --gw-adaptive-sheet-top-gap - The page always left showing above it, below the status bar. Defaults to `48px`.
 * @cssprop --gw-adaptive-sheet-handle-width - The bar's width. Defaults to `40px`.
 * @cssprop --gw-adaptive-sheet-handle-height - The bar's height. Defaults to `4px`.
 * @cssprop --gw-adaptive-sheet-handle-color - The bar's color. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-sheet-body-height - Set by an open bottom sheet on the element: the height its items have to fill. Read it, don't set it.
 * @cssprop --gw-menu-button-item-height - Each item's least height. Defaults to `2.5rem`.
 * @cssprop --gw-menu-button-scrollbar-size - Its scrollbars' thickness. Defaults to `--gw-scrollbar-inner-size`, `0.25rem`.
 * @cssprop --gw-menu-button-scrollbar-radius - Its scrollbar thumbs' corners. Defaults to `--gw-scrollbar-inner-radius`, the thickness, fully round.
 * @cssprop --gw-menu-button-scrollbar-thumb - Its scrollbar thumbs' fill. Defaults to `--gw-scrollbar-inner-thumb`.
 * @cssprop --gw-menu-button-scrollbar-thumb-hovered - A thumb's fill under the pointer. Defaults to `--gw-scrollbar-inner-thumb-hovered`.
 * @cssprop --gw-menu-button-scrollbar-track - Its scrollbars' track. Defaults to `--gw-scrollbar-inner-track`, clear.
 *
 * @fires {CustomEvent<{ value: string }>} select - When an item or action is chosen, with its `value` in `detail`.
 * @fires {CustomEvent<{ value: string, checked: boolean }>} check - When a checkbox item is toggled, with its `value` and the state it should change to in `detail`.
 */
export class GwMenuButton extends GwElement {
  static override properties = {
    label: {},
    heading: {},
    icon: {},
    empty: {},
    items: { type: "json" },
    actions: { type: "json" },
    overflow: { attribute: false },
    size: { reflect: true },
    appearance: { reflect: true },
    active: { type: "boolean", reflect: true },
    full: { type: "boolean", reflect: true },
    labels: { reflect: true },
    labelsBelow: { attribute: "labels-below" },
    loading: { type: "boolean", reflect: true },
    longPress: { type: "number", attribute: "long-press" },
    sheetBelow: { type: "number", attribute: "sheet-below" },
    sheetBelowHeight: { type: "number", attribute: "sheet-below-height" },
    ...sheetProperties,
  } as const;

  static override styles = [
    base,
    controlSizes("menu-button"),
    targetArea(".trigger"),
    menuStyles("menu-button"),
    css`
      :host {
        position: relative;
        display: inline-block;
        anchor-scope: --gw-menu;
      }

      .trigger {
        --gw-size: var(--gw-menu-button-scale, 1);
        --gw-scale: calc(var(--gw-size) * var(--gw-control-scale, 1));
        --gw-icon-size: calc(1.25rem * var(--gw-scale));

        display: inline-flex;
        gap: calc(var(--gw-space-2) * var(--gw-size));
        align-items: center;
        box-sizing: border-box;
        height: calc(2.5rem * var(--gw-scale));
        padding: 0 calc(var(--gw-space-4) * var(--gw-size));
        font: inherit;
        font-size: calc(var(--gw-font-size-s) * var(--gw-size));
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        cursor: pointer;
        background: var(--gw-color-fill-neutral-resting);
        border: var(--gw-border-width) solid var(--gw-border-color);
        border-radius: var(--gw-radius-control);
        transition:
          background-color var(--gw-motion-fast) var(--gw-motion-easing),
          scale var(--gw-motion-fast) var(--gw-motion-easing);
        anchor-name: --gw-menu;
      }

      .trigger:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      /* The same slight press as a button's, shown within
         --gw-motion-instant so it's seen before the menu opens */
      .trigger:active {
        scale: 0.97;
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      /* While a chosen action runs, a ring takes the icon's place: they share
         one cell and crossfade after --gw-motion-delay, so a quick action
         never flashes it and nothing moves. Without an icon, the ring sits
         over the hidden text. */
      .lead {
        display: grid;
        flex: none;
        place-items: center;
      }

      .trigger:not(.has-icon) > .lead {
        display: contents;
      }

      .lead > * {
        grid-area: 1 / 1;
      }

      .lead > *,
      .label {
        transition: opacity var(--gw-motion-normal) cubic-bezier(0.4, 0, 0.2, 1);
      }

      .ring {
        width: calc(var(--gw-icon-size) * 0.8);
        height: calc(var(--gw-icon-size) * 0.8);
        border: calc(2px * var(--gw-scale)) solid
          alpha(from currentColor / calc(alpha * 0.25));
        border-top-color: currentColor;
        border-radius: 50%;
        opacity: 0;
        /* Turns only while it shows, so an idle trigger runs no animation,
           and pausing rather than removing it lets it fade out where it
           stopped */
        animation: spin 0.9s linear infinite paused;
      }

      .trigger:not(.has-icon) .ring {
        position: absolute;
        inset: 0;
        margin: auto;
      }

      .trigger {
        position: relative;
      }

      /* A long press opens the menu, so on a touch screen it doesn't start a
         selection or show the browser's callout as well */
      @media (any-pointer: coarse) {
        .trigger {
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          user-select: none;
        }
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      :host([loading]) .trigger {
        cursor: progress;
      }

      :host([loading]) .ring {
        opacity: 1;
        transition-delay: var(--gw-motion-delay, 500ms);
        animation-play-state: running;
      }

      :host([loading]) .lead > .icon,
      :host([loading]) .trigger:not(.has-icon) > .label {
        opacity: 0;
        transition-delay: var(--gw-motion-delay, 500ms);
      }

      /* The other appearances draw the trigger as gw-button draws a neutral
         one, a pill, so it sits in a row of buttons without a seam */
      :host([appearance="accent"]) .trigger,
      :host([appearance="outlined"]) .trigger,
      :host([appearance="plain"]) .trigger {
        background: transparent;
        border: max(var(--gw-border-width), 1px) solid transparent;
        border-radius: var(--gw-radius-pill);
        transition:
          background-color var(--gw-motion-fast) var(--gw-motion-easing),
          border-color var(--gw-motion-fast) var(--gw-motion-easing),
          color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      :host([appearance="outlined"]) .trigger {
        border-color: var(--gw-color-text-secondary);
      }

      :host([appearance="outlined"]) .trigger:hover,
      :host([appearance="plain"]) .trigger:hover {
        background: alpha(
          from var(--gw-color-text-secondary) / calc(alpha * 0.16)
        );
      }

      /* A solid fill, with text that flips between black and white by the
         fill's lightness, as gw-button's accent does */
      :host([appearance="accent"]) .trigger {
        color: oklch(
          from var(--gw-color-accent) clamp(0, (0.66 - l) * 1000, 1) 0 0
        );
        background: var(--gw-color-accent);
      }

      :host([appearance="accent"]) .trigger:hover {
        background: oklch(
          from var(--gw-color-accent) calc(l + (0.6 - l) * 0.2) c h
        );
      }

      :host([active]:not([appearance="accent"])) .trigger {
        color: var(--gw-color-accent);
        border-color: var(--gw-color-accent);
      }

      /* Icon only, square like an icon-only gw-button, such as a ⋮ for more
         actions, with the text kept for assistive technology */
      :host([labels="hide"]) .trigger.has-icon {
        justify-content: center;
        min-width: calc(2.5rem * var(--gw-scale));
        padding: 0;
      }

      :host([labels="hide"]) .has-icon .chevron {
        display: none;
      }

      .compact.has-icon .label {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* auto keeps the chevron below labels-below, so it still reads as a
         menu */
      :host([labels="auto"]) .trigger.compact.has-icon {
        padding: 0 calc(var(--gw-space-2) * var(--gw-size));
      }

      .chevron {
        width: 0.4rem;
        height: 0.4rem;
        margin-inline-start: var(--gw-space-1);
        border-inline-end: 1.5px solid currentColor;
        border-block-end: 1.5px solid currentColor;
        rotate: 45deg;
        translate: 0 -0.125rem;
        transition:
          rotate var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .trigger[aria-expanded="true"] .chevron {
        rotate: 225deg;
        translate: 0 0.125rem;
      }

      :host([full]) {
        display: block;
        width: 100%;
      }

      /* Centered for a trigger with its text hidden; a shown label takes the
         room, with the chevron at the end */
      :host([full]) .trigger {
        justify-content: center;
        width: 100%;
      }

      :host([full]) .label {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-align: start;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      :host([full]) [part="menu"]:not([data-placement="sheet"]) {
        min-width: max(
          anchor-size(width),
          var(--gw-menu-button-menu-width, 15rem)
        );
      }
    `,
  ];

  declare label: string;
  /** What the menu is for, such as "Sort by", when the trigger shows the current choice. */
  declare heading: string;
  /** SVG path data for an icon before the trigger's label. */
  declare icon: string;
  /** What the menu says when it has no items, such as "No backups yet". */
  declare empty: string;
  declare items: readonly MenuItem[];
  declare actions: readonly MenuItem[];
  /**
   * Controls listed after the items, such as ones folded out of a bar, each
   * mirroring its own label, icon and state. Choosing one works the control
   * and fires no `select` or `check`.
   */
  declare overflow: readonly Element[];

  /** Each overflow control's item value, kept so the focus stays with it. */
  readonly #values = new WeakMap<Element, string>();

  #lastValue = 0;

  /** The overflow controls by their items' values. */
  #mirrored = new Map<string, Element>();

  readonly #mirror = new MutationObserver(() => this.#fillItems());
  declare size: "xs" | "small" | "medium" | "large" | "xl";
  /** How the trigger is drawn: a neutral fill, or as a neutral `gw-button` of that appearance. */
  declare appearance: "accent" | "filled" | "outlined" | "plain";
  /** Marks the trigger as set, such as a grouping that's on. */
  declare active: boolean;
  /** Fills the width it's in, with the chevron at the end. */
  declare full: boolean;
  /** Whether the trigger's text shows beside its icon: always, never, or not below `labelsBelow`. */
  declare labels: "show" | "hide" | "auto";
  /** The viewport width, as a CSS length, below which `labels="auto"` hides the trigger's text. */
  declare labelsBelow: string;
  /** Shows a spinning ring in the icon's place and disables the trigger. */
  declare loading: boolean;
  /** How long a press waits before it opens the menu, in milliseconds; `0` turns it off. */
  declare longPress: number;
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

  readonly #trigger = h("button", {
    class: "trigger",
    part: "trigger",
    popovertarget: "menu",
    "aria-haspopup": "menu",
    "aria-expanded": "false",
  });

  readonly #triggerText: HTMLSpanElement = h("span", {
    class: "label",
    part: "trigger-label",
    id: "label",
  });

  // Read before the label, for a trigger that shows the current choice
  readonly #heading: HTMLSpanElement = h("span", {
    id: "heading",
    hidden: true,
  });

  readonly #triggerIcon = createIcon("", { part: "trigger-icon" });

  /** A touch or pen press that may become a long one. */
  readonly #press = new LongPress();

  /** When a key last opened it, so the browser's own event after the key is let go. */
  #keyedAt = Number.NEGATIVE_INFINITY;

  readonly #menu = new Menu({
    options: this,
    host: this,
    sheet: () => ({
      below: this.sheetBelow,
      belowHeight: this.sheetBelowHeight,
    }),
    place: (popover) => {
      // Below the button while the menu fits there or there's more room
      // than above it; the area's height then caps the menu, which scrolls
      const rect = this.#trigger.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom;
      const height = popover.offsetHeight + this.#menu.overflow;
      const fitsBelow = below >= height + 16 || below >= rect.top;

      popover.style.positionArea = fitsBelow
        ? ""
        : "block-start span-inline-end";
    },
    select: (value) => {
      const control = this.#mirrored.get(value);

      // Closed with the focus on the button first, so what the control opens
      // takes it from there and gives it back there
      if (control !== undefined) {
        this.#menu.close();
        this.#trigger.focus({ preventScroll: true });
        workControl(control);

        return true;
      }

      this.dispatchEvent(
        new CustomEvent("select", {
          detail: { value },
          bubbles: true,
          composed: true,
        }),
      );

      return undefined;
    },
    // A checkbox keeps the menu open, so several can be changed in a row
    check: (value, checked) => {
      const control = this.#mirrored.get(value);

      if (control !== undefined) {
        workControl(control);

        return;
      }

      this.dispatchEvent(
        new CustomEvent("check", {
          detail: { value, checked },
          bubbles: true,
          composed: true,
        }),
      );
    },
    dismissed: () => {
      this.#trigger.focus();
    },
    toggled: (open) => {
      this.#trigger.setAttribute("aria-expanded", String(open));
    },
  });

  constructor() {
    super();
    this.label = "";
    this.heading = "";
    this.icon = "";
    this.empty = "Nothing here yet";
    this.items = [];
    this.actions = [];
    this.overflow = [];
    this.size = "medium";
    this.appearance = "filled";
    this.active = false;
    this.full = false;
    this.labels = "show";
    this.labelsBelow = defaultLabelsBelow;
    this.loading = false;
    this.longPress = 500;
    this.sheetBelow = defaultSheetBelow;
    this.sheetBelowHeight = defaultSheetBelowHeight;
    Object.assign(this, sheetDefaults());
  }

  readonly #narrow = new Below(() => this.requestUpdate("labels"));

  override connectedCallback() {
    super.connectedCallback();
    this.requestUpdate("labels", "overflow");
  }

  override disconnectedCallback() {
    this.#narrow.stop();
    this.#mirror.disconnect();
    this.#press.cancel();
    this.#menu.close();
    super.disconnectedCallback();
  }

  /** Focuses its button, such as when a popover opened from one of its items closes. */
  override focus(options?: FocusOptions) {
    this.#trigger.focus(options);
  }

  /** Closes the menu, leaving the focus where it is. */
  close() {
    this.#menu.close();
  }

  #watchOverflow() {
    this.#mirror.disconnect();

    for (const control of this.#overflow()) {
      this.#mirror.observe(control, {
        attributes: true,
        attributeFilter: mirroredAttributes,
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
  }

  #overflow() {
    return Array.isArray(this.overflow) ? this.overflow : [];
  }

  /** The items, then what mirrors the overflow controls that aren't hidden. */
  #fillItems() {
    this.#mirrored = new Map();

    const after = this.#overflow().flatMap((control) => {
      if (control.hasAttribute("hidden")) return [];

      const value =
        this.#values.get(control) ?? `gw-overflow-${++this.#lastValue}`;

      this.#values.set(control, value);
      this.#mirrored.set(value, control);

      return [overflowItem(control, value)];
    });

    this.#menu.setItems(
      Array.isArray(this.items) ? this.items : [],
      this.empty,
      after,
    );
  }

  /** Opens the menu as a click does, unless it's disabled or open already. */
  #openMenu() {
    if (this.loading || this.#menu.open) return false;

    // A property set on a control since shows no mutation
    if (this.#mirrored.size > 0) this.#fillItems();

    // A sheet has no side, so the last open's side goes before it decides
    this.#menu.popover.style.positionArea = "";
    this.#menu.show();

    return true;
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
        this.#trigger.focus({ preventScroll: true });
      }

      return;
    }

    if (event.defaultPrevented || this.loading) return;

    if (!path.includes(this.#trigger)) return;

    event.preventDefault();

    // A long press the browser turned into a context menu first
    const pressed = this.#press.cancel();

    if (this.#openMenu() && pressed !== undefined) this.#press.opened(pressed);
  };

  readonly #onKeydown = (event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      !isMenuKey(event) ||
      !event.composedPath().includes(this.#trigger) ||
      !this.#openMenu()
    ) {
      return;
    }

    event.preventDefault();
    this.#keyedAt = performance.now();
  };

  readonly #onPointerDown = (event: PointerEvent) => {
    if (
      !event.isPrimary ||
      event.pointerType === "mouse" ||
      event.defaultPrevented ||
      this.longPress <= 0 ||
      this.loading ||
      this.#menu.open ||
      !event.composedPath().includes(this.#trigger)
    ) {
      return;
    }

    this.#press.start(event, this.longPress, () => this.#openMenu());
  };

  readonly #onPointerMove = (event: PointerEvent) => {
    this.#press.move(event);
  };

  readonly #onPointerEnd = (event: PointerEvent) => {
    this.#press.end(event);
  };

  protected override create(root: ShadowRoot) {
    this.addEventListener("contextmenu", this.#onContextMenu);
    this.addEventListener("keydown", this.#onKeydown);
    this.addEventListener("pointerdown", this.#onPointerDown);
    this.addEventListener("pointermove", this.#onPointerMove);
    this.addEventListener("pointerup", this.#onPointerEnd);
    this.addEventListener("pointercancel", this.#onPointerEnd);
    this.#trigger.append(
      h(
        "span",
        { class: "lead" },
        this.#triggerIcon,
        h("span", { class: "ring", part: "ring", "aria-hidden": "true" }),
      ),
      this.#triggerText,
      h("span", { class: "chevron", part: "chevron", "aria-hidden": "true" }),
    );
    // Before `popovertarget` opens the menu, so the menu shows over it
    this.#trigger.addEventListener("click", () => {
      if (this.#menu.open) return;

      if (this.#mirrored.size > 0) this.#fillItems();

      // A sheet has no side, so the last open's side goes before it decides
      this.#menu.popover.style.positionArea = "";
      this.#menu.scrim.show();
    });
    root.append(
      this.#heading,
      this.#trigger,
      this.#menu.scrim.element,
      this.#menu.popover,
    );
  }

  protected override update(changed: ReadonlySet<string>) {
    this.#triggerText.textContent = this.label;
    setIconPath(this.#triggerIcon, this.icon);
    this.#triggerIcon.toggleAttribute("hidden", !this.icon);
    this.#trigger.classList.toggle("has-icon", this.icon !== "");
    this.#narrow.follow(this.labels === "auto" ? this.labelsBelow : "");
    this.#trigger.classList.toggle(
      "compact",
      this.labels === "hide" ||
        (this.labels === "auto" && this.#narrow.matches),
    );
    this.#heading.textContent = this.heading;
    setAttribute(
      this.#trigger,
      "aria-labelledby",
      this.heading ? "heading label" : null,
    );
    // A tooltip saying what the menu is for, or the text when it's hidden
    setAttribute(
      this.#trigger,
      "title",
      this.heading ||
        (this.icon !== "" && this.labels !== "show"
          ? this.label || null
          : null),
    );
    this.#menu.popover.setAttribute("aria-label", this.heading || this.label);
    this.#menu.setHeading(this.heading || this.label);
    this.#trigger.disabled = this.loading;
    setAttribute(this.#trigger, "aria-busy", this.loading ? "true" : null);

    if (changed.has("overflow")) this.#watchOverflow();

    if (
      changed.has("items") ||
      changed.has("empty") ||
      changed.has("overflow")
    ) {
      this.#fillItems();
    }

    if (changed.has("actions")) {
      this.#menu.setActions(Array.isArray(this.actions) ? this.actions : []);
    }

    this.#menu.layout();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-menu-button": GwMenuButton;
  }
}
