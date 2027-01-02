/**
 * `gw-nav-list`: a list of links down the side of a page, in groups under
 * headings, each with an icon, a status dot, a count and a menu, folding open
 * to their children.
 * Docs: https://groundwork.timmo.dev/components/nav-list
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-chip.js";
import type {} from "./gw-context-menu.js";
import type {} from "./gw-divider.js";
import type {} from "./gw-dot.js";
import type {} from "./gw-mark.js";
import { listIndex } from "./keys.js";
import { markAttributes, type MarkData } from "./mark.js";
import { menuMoreIcon, type MenuItem } from "./menu.js";
import { getStorage } from "./storage.js";
import { base, createIcon, targetArea, type Tone } from "./styles.js";
import { createTreeSvg } from "./tree-lines.js";

// MDI's chevron-right
const chevronIcon =
  "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";

/** A row's state, drawn as a dot before it. */
export interface NavItemStatus {
  /** The dot's color. */
  readonly tone: Tone;
  /** What the dot means, such as "Running". It joins the row's accessible name and is the dot's tooltip. */
  readonly label: string;
  /** Pulses the dot, for something live. Reduced motion stops it. */
  readonly pulse?: boolean;
}

/** One entry in a nav list: a link, a button, or a heading over a group. */
export interface NavItem {
  readonly label: string;
  /** Where it goes. Without one it's a button that fires `pick`, or a heading with `heading`. */
  readonly href?: string;
  /** What names it in `current`, `pick` and what's kept open. Defaults to `href`, then `label`. */
  readonly value?: string;
  /** SVG path data for an icon before the label. */
  readonly icon?: string;
  /** A `gw-mark` in the icon's place, such as a project's. Its name is the label unless it gives one. */
  readonly mark?: MarkData;
  /** A dot before the row, such as whether a session is running. Never color alone: its `label` names it for assistive technology. */
  readonly status?: NavItemStatus;
  /** A smaller line under the label, such as a session's last message. It wraps. */
  readonly detail?: string;
  /** Short text after the label, such as a time. It keeps its size; the label gives way first. */
  readonly meta?: string;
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
  /**
   * Draws a line above the item. It works on top-level rows and headings, and
   * on the rows straight under a heading; nested rows ignore it, so tree lines
   * are never cut. The first item in its list draws none.
   */
  readonly separator?: boolean;
  /**
   * Actions for the row, which open in a `gw-context-menu` on a right-click, a
   * long press, the ContextMenu key or Shift+F10, and from a ⋮ button on the
   * row. Choosing one fires `menu-select`.
   */
  readonly menu?: readonly MenuItem[];
}

/** What names an item: its `value`, else its `href`, else its `label`. */
export const navItemKey = (item: NavItem) =>
  item.value ?? item.href ?? item.label;

const holds = (item: NavItem, current: string): boolean =>
  (item.children ?? []).some(
    (child) => navItemKey(child) === current || holds(child, current),
  );

/** Whether any item, at any depth, passes `test`. */
const anyItem = (
  items: readonly NavItem[],
  test: (item: NavItem) => boolean,
): boolean =>
  items.some((item) => test(item) || anyItem(item.children ?? [], test));

const hasMenu = (item: NavItem) => (item.menu?.length ?? 0) > 0;

type TreeSlotKind = "guide" | "empty" | "branch" | "end";

/** One level of a nested row's tree lines: a guide down, or a branch or end with its arm. */
const treeSlot = (kind: TreeSlotKind) => {
  const slot = h("span", { class: `tree-slot ${kind}` });

  if (kind === "empty") return slot;

  const stem = createTreeSvg(2, 48, [1, 0, 1, 48]);

  stem.classList.add("tree-stem");
  slot.append(stem);

  if (kind === "guide") return slot;

  const arm = createTreeSvg(24, 2, [0, 1, 24, 1]);

  arm.classList.add("tree-arm");
  slot.append(arm);

  return slot;
};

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
 * A row's `status` draws a small `gw-dot` before it, such as whether a
 * session is running, in a column that every row of the list keeps once one
 * has a status, so the names line up. Its `label` joins the row's accessible
 * name and is the dot's tooltip, so the state is never color alone. `detail`
 * adds a smaller, muted line under the label that wraps, and `meta` short
 * text after it, such as a time, which keeps its size while the label gives
 * way. A row with `detail` or `wrap` can grow taller than
 * `--gw-nav-list-row-height`, which is then its least height.
 *
 * An item with `separator` has a `gw-divider` above it, such as to set rows
 * pinned to the top apart from the rest of one list, which the keys still move
 * through as one. It works on top-level rows and headings, and on the rows
 * straight under a heading; nested rows ignore it, so tree lines are never
 * cut. The first item in its list draws none.
 *
 * With `wrap`, a label wraps to two lines before it's cut with an ellipsis,
 * and the chip and count move under it when there isn't room beside it. A
 * clamped label can't be told from a whole one reliably as the list resizes,
 * so every label in a wrapping list is also its link's `title`.
 *
 * With `tree`, every nested row draws connector lines in its indent, as
 * `gw-option-list` does: a vertical guide for each ancestor that has a row
 * after it, and a branch, or an end for the last sibling, at its own level.
 * They run down the middle of the parent's chevron and stretch to the row's
 * real height, so a wrapping row keeps them unbroken, and they sit inside
 * the indent, so nothing moves. Headings add no depth, so the rows under
 * one are top level and draw none.
 *
 * A row with `menu` has actions of its own: right-click it, long-press it, or
 * press the ContextMenu key or Shift+F10 on its link, and they open in a
 * `gw-context-menu` there. Since those are hidden, the row also has a ⋮
 * button that opens the same menu, shown on hover, on focus within, on the
 * current row and while its menu is open, and always on a touch screen;
 * `menu-trigger` changes that. Pressing the ⋮ never follows the link or fires
 * `pick`, and the focus goes back to the row's link when the menu closes.
 * Choosing an item fires `menu-select` with the row's `value` and the item's,
 * and a checkbox item fires `menu-check`. Rows without `menu` keep the
 * browser's own menu.
 *
 * @element gw-nav-list
 * @summary A list of links down the side of a page, in groups that fold open.
 *
 * @attr {NavItem[]} items - The items, as JSON.
 * @attr {string} current - The `href` or `value` of the page you're on.
 * @attr {string} label - The list's accessible name. Defaults to `Navigation`.
 * @attr {string} storage-key - Keeps the rows someone folded or opened in `localStorage` under this key.
 * @attr {boolean} wrap - Wraps a label to two lines before it's cut, and moves the chip and count under it when there's no room beside it. Without it a label stays on one line.
 * @attr {boolean} tree - Draws tree lines in the indent of nested rows: a guide for each ancestor with a row after it, then a branch or end. Rows at the top level, and under a heading, draw none.
 * @attr {"auto"|"always"|"none"} menu-trigger - When a row with `menu` shows its ⋮ button: `auto` on hover, on focus within, on the current row and while its menu is open, and always on a touch screen; `always` on every such row; `none` never, only where the same actions show elsewhere on the page. Defaults to `auto`.
 * @attr {string} menu-label - The ⋮ button's tooltip, and the start of its name, for an app in another language. Defaults to `More actions`.
 *
 * @csspart nav - The `<nav>` around the list.
 * @csspart list - Each list, the top one and each row's children.
 * @csspart heading - A heading over a group.
 * @csspart separator - The line above an item with `separator`, a `gw-divider`.
 * @csspart row - Each row, holding its chevron and link.
 * @csspart current - The current row, with `row`.
 * @csspart toggle - A row's chevron button that folds its children.
 * @csspart tree - The tree lines in a nested row's indent, with `tree`. Hidden from assistive technology.
 * @csspart link - A row's link or button.
 * @csspart status - A row's status dot, a `gw-dot`.
 * @csspart icon - A row's icon.
 * @csspart mark - A row's `gw-mark`.
 * @csspart body - A row's label and detail, with its trailing pieces when the list wraps, in a row with a `detail` or a list with `wrap`.
 * @csspart text - A row's tag and label together, in a row with a `tag`.
 * @csspart tag - A row's tag before its label, a `gw-chip`.
 * @csspart label - A row's label.
 * @csspart detail - A row's smaller line under its label.
 * @csspart meta - A row's short text after its label.
 * @csspart chip - A row's chip, a `gw-chip`.
 * @csspart count - A row's count, a `gw-chip` when it has a `countTone`.
 * @csspart more - The ⋮ button on a row with `menu`.
 * @csspart more-icon - The dots in it.
 * @csspart context-menu - The `gw-context-menu` around the list, which opens a row's `menu`.
 * @csspart menu - That menu's surface; `menu-heading`, `menu-item`, `menu-item-icon`, `menu-item-label`, `menu-item-description`, `menu-separator`, `menu-group-heading`, `menu-tick`, `menu-checkbox` and `menu-scrim` are its pieces.
 *
 * @cssprop --gw-nav-list-row-height - A row's least height. Defaults to `2.25rem`.
 * @cssprop --gw-nav-list-indent - How far each level of children steps in. Defaults to `1.25rem`.
 * @cssprop --gw-nav-list-current-background - The current row's fill. Defaults to `--gw-color-fill-accent-quiet`.
 * @cssprop --gw-nav-list-current-color - The current row's text. Defaults to `--gw-color-text-strong`.
 * @cssprop --gw-nav-list-chip-scale - Scales the chips, around 1 for medium. Defaults to `0.6`, xs.
 * @cssprop --gw-nav-list-label-min - The least width a label keeps beside a tag, or beside the chip and count in a list with `wrap`, before they move under it. Defaults to `6em`.
 * @cssprop --gw-nav-list-status-width - The width of the column a status dot sits in. Defaults to `1rem`.
 * @cssprop --gw-nav-list-lines - How many lines a label wraps to in a list with `wrap`. Defaults to `2`.
 * @cssprop --gw-nav-list-tree-color - Stroke color of the tree lines. Defaults to `--gw-option-list-tree-color`, then `--gw-color-border-quiet`, or the secondary text color at 70% on the current row.
 * @cssprop --gw-nav-list-tree-stroke - Stroke width of the tree lines. Defaults to `--gw-option-list-tree-stroke`, then `1.5px`.
 * @cssprop --gw-nav-list-tree-dash - Stroke dash pattern of the tree lines, such as `2 3`. Defaults to `--gw-option-list-tree-dash`, then `none`.
 * @cssprop --gw-target-min - A row's least hit area on a touch screen. The theme sets it; `0px` turns it off.
 *
 * @fires {CustomEvent<{ value: string, href: string | undefined }>} pick - When a row is pressed, with its `value` and `href`. A link still follows its `href` unless the listener prevents it.
 * @fires {CustomEvent<{ value: string, open: boolean }>} toggle - When a row folds or opens, with its `value` and whether it's open.
 * @fires {CustomEvent<{ value: string, item: string }>} menu-select - When an item in a row's `menu` is chosen, with the row's `value` and the item's value as `item`.
 * @fires {CustomEvent<{ value: string, item: string, checked: boolean }>} menu-check - When a checkbox item in a row's `menu` is toggled, with the row's `value`, the item's and the state it should change to. The menu stays open; set `items` again with the new `checked` to show it.
 */
export class GwNavList extends GwElement {
  static override properties = {
    items: { type: "json" },
    current: { reflect: true },
    label: {},
    storageKey: { attribute: "storage-key" },
    wrap: { type: "boolean", reflect: true },
    tree: { type: "boolean", reflect: true },
    menuTrigger: { attribute: "menu-trigger", reflect: true },
    menuLabel: { attribute: "menu-label" },
  } as const;

  static override styles = [
    base,
    targetArea(".link, .toggle, .more"),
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

      /* With the list's 2px gap above it, the same space on each side */
      gw-divider {
        margin-block: calc(var(--gw-space-1) - 2px) var(--gw-space-1);
      }

      gw-divider + .heading {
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
        transition: background-color var(--gw-motion-fast)
          var(--gw-motion-easing);
        --gw-icon-size: 1rem;
      }

      .toggle:hover {
        color: var(--gw-color-text-primary);
      }

      .toggle:active {
        color: var(--gw-color-text-primary);
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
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
        -webkit-tap-highlight-color: var(--gw-tap-highlight-color, transparent);
        background: none;
        border: 0;
        border-radius: var(--gw-radius-control);
        transition: background-color var(--gw-motion-fast)
          var(--gw-motion-easing);
        --gw-icon-size: 1.15rem;
      }

      .link:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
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

      /* Among rows with a mark, an icon takes a mark's width and a row with
         neither keeps it empty, so labels line up */
      ul[data-marks] > li > .row > .link .icon {
        margin-inline: calc(
          (var(--gw-mark-size, 1.25rem) - var(--gw-icon-size)) / 2
        );
      }

      .lead-space {
        flex: none;
        width: var(--gw-mark-size, 1.25rem);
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

      /* The status column holds its place on every row once one has a status,
         so the names line up */
      .status {
        display: grid;
        flex: none;
        place-items: center;
        width: var(--gw-nav-list-status-width, 1rem);
      }

      /* The status's words, for assistive technology */
      .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        white-space: nowrap;
        clip-path: inset(50%);
      }

      .meta {
        flex: none;
        font-size: var(--gw-font-size-s);
        font-variant-numeric: tabular-nums;
        font-weight: var(--gw-font-weight-regular);
        color: var(--gw-color-text-secondary);
        white-space: nowrap;
      }

      /* Used with a detail line or a wrapping list: the label and what goes
         with it stack, the row grows to fit and its least height still holds */
      .stack {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
        padding-block: var(--gw-space-1);
      }

      .stack > .label,
      .stack > .text {
        flex: none;
      }

      .stack .text {
        padding-block: 0;
      }

      .detail {
        font-size: var(--gw-font-size-s);
        font-weight: var(--gw-font-weight-regular);
        color: var(--gw-color-text-secondary);
        overflow-wrap: anywhere;
      }

      /* The quiet accent fill is too close to the secondary text for it to
         read, so the current row's own small text steps up to the primary */
      .row.current .meta,
      .row.current .detail {
        color: var(--gw-color-text-primary);
      }

      /* The label and the chip and count share a line while the label keeps
         its least width, and they move under it when they can't */
      .line {
        display: flex;
        flex-wrap: wrap;
        gap: 2px var(--gw-space-2);
        align-items: center;
        min-width: 0;
      }

      .line > .label,
      .line > .text {
        flex: 1 1 0;
        min-width: min(var(--gw-nav-list-label-min, 6em), 100%);
      }

      .tail {
        display: flex;
        flex: none;
        gap: var(--gw-space-2);
        align-items: center;
        margin-inline-start: auto;
      }

      :host([wrap]) .label {
        display: -webkit-box;
        overflow-wrap: anywhere;
        white-space: normal;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: var(--gw-nav-list-lines, 2);
        line-clamp: var(--gw-nav-list-lines, 2);
      }

      /* The ⋮ for a row's menu holds its place on every such row, so nothing
         moves as it shows: on hover, on focus within, on the current row and
         while its menu is open, and always on a touch screen, which can't
         hover */
      .more {
        position: relative;
        display: grid;
        flex: none;
        place-items: center;
        width: 1.75rem;
        height: 1.75rem;
        padding: 0;
        margin-inline-end: var(--gw-space-1);
        color: var(--gw-color-text-secondary);
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-control);
        opacity: 0;
        transition:
          opacity var(--gw-motion-fast) var(--gw-motion-easing),
          background-color var(--gw-motion-fast) var(--gw-motion-easing);
        --gw-icon-size: 1.125rem;
      }

      .more:hover {
        color: var(--gw-color-text-primary);
        background: alpha(
          from var(--gw-color-text-primary) / calc(alpha * 0.12)
        );
      }

      .more:active {
        color: var(--gw-color-text-primary);
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      .more:focus-visible {
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      :host([menu-trigger="always"]) .more,
      .row:is(:hover, :focus-within, .current, [data-menu-open]) .more {
        opacity: 1;
      }

      @media (any-pointer: coarse) {
        .more {
          opacity: 1;
        }
      }

      .row[data-menu-open] {
        background: alpha(
          from var(--gw-color-text-primary) / calc(alpha * 0.12)
        );
      }

      /* Tree lines: in the row's indent, so nothing moves. A level is one
         indent wide and its line runs down the middle of the parent's
         chevron, which is half the chevron's width in. The lines are as tall
         as the row, and a row with nothing under it reaches across the gap to
         the next so a guide is unbroken. */
      :host([tree]) .row {
        position: relative;
      }

      .tree {
        position: absolute;
        inset-block: 0;
        inset-inline-start: 0;
        display: flex;
        width: calc(var(--depth, 0) * var(--gw-nav-list-indent, 1.25rem));
        pointer-events: none;
      }

      .tree-slot {
        position: relative;
        flex: none;
        width: var(--gw-nav-list-indent, 1.25rem);
      }

      .tree-stem,
      .tree-arm {
        position: absolute;
        overflow: visible;
      }

      .tree-stem {
        inset-block-start: 0;
        inset-inline-start: calc(0.75rem - 1px);
        width: 2px;
        height: 100%;
      }

      .tree[data-bridge] :is(.guide, .branch) .tree-stem {
        height: calc(100% + 2px);
      }

      .tree-slot.end .tree-stem {
        height: 50%;
      }

      /* From the line to just inside where the row's chevron or spacer
         starts, level with its centered content */
      .tree-arm {
        inset-block-start: calc(50% - 1px);
        inset-inline-start: 0.75rem;
        width: max(0px, calc(var(--gw-nav-list-indent, 1.25rem) - 0.5rem));
        height: 2px;
      }

      :host(:dir(rtl)) .tree-arm {
        transform: scaleX(-1);
      }

      .tree line {
        stroke: var(
          --gw-nav-list-tree-color,
          var(--gw-option-list-tree-color, var(--gw-color-border-quiet))
        );
        stroke-width: var(
          --gw-nav-list-tree-stroke,
          var(--gw-option-list-tree-stroke, 1.5px)
        );
        stroke-dasharray: var(
          --gw-nav-list-tree-dash,
          var(--gw-option-list-tree-dash, none)
        );
        stroke-linecap: square;
      }

      /* The quiet border is too close to the current row's fill to read, and
         the loud one not far enough from it, so its lines take the secondary
         text color, unless an app set its own color */
      .row.current .tree line {
        stroke: var(
          --gw-nav-list-tree-color,
          var(
            --gw-option-list-tree-color,
            alpha(from var(--gw-color-text-secondary) / calc(alpha * 0.7))
          )
        );
      }

      @media (forced-colors: active) {
        .row.current {
          outline: var(--gw-border-width) solid Highlight;
          forced-color-adjust: none;
          background: Highlight;
        }

        .row.current .link,
        .row.current .link .icon,
        .row.current .count,
        .row.current .meta,
        .row.current .detail,
        .row.current .more {
          color: HighlightText;
        }

        .row:hover,
        .row[data-menu-open] {
          outline: var(--gw-border-width) solid CanvasText;
        }

        .tree line {
          stroke: GrayText;
        }

        .row.current .tree line {
          stroke: HighlightText;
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
  /** Wraps a label to two lines before it's cut. */
  declare wrap: boolean;
  /** Draws tree lines in the indent of nested rows. */
  declare tree: boolean;
  /** When a row with `menu` shows its ⋮ button. */
  declare menuTrigger: "auto" | "always" | "none";
  /** The ⋮ button's tooltip. */
  declare menuLabel: string;

  readonly #nav = h("nav", { part: "nav" });

  // Around the list, so a row's right-click, long press and ⋮ open its menu;
  // only rows with one are targets
  readonly #contextMenu = h(
    "gw-context-menu",
    {
      part: "context-menu",
      targets: "[data-menu]",
      exportparts:
        "menu, heading: menu-heading, scrim: menu-scrim, item: menu-item, item-icon: menu-item-icon, item-label: menu-item-label, item-description: menu-item-description, separator: menu-separator, group-heading: menu-group-heading, tick: menu-tick, checkbox: menu-checkbox",
    },
    this.#nav,
  );

  /** The key of the row whose menu is open. */
  #menuFor: string | undefined;

  /** Whether the list was drawn again while that menu was open. */
  #drawnWhileOpen = false;

  /** Whether any row has a status, so every row keeps its column. */
  #hasStatus = false;

  /** Rows someone folded or opened, by key, over how each starts. */
  #chosen = new Map<string, boolean>();

  constructor() {
    super();
    this.items = [];
    this.current = "";
    this.label = "Navigation";
    this.storageKey = "";
    this.wrap = false;
    this.tree = false;
    this.menuTrigger = "auto";
    this.menuLabel = "More actions";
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

  #row(
    item: NavItem,
    depth: number,
    indented: boolean,
    id: string,
    guides: readonly boolean[],
    end: boolean,
    marks: boolean,
  ) {
    const key = navItemKey(item);
    const children = item.children ?? [];
    const current = this.current !== "" && key === this.current;
    const open = children.length > 0 && this.#isOpen(item);

    const label = h("span", { class: "label", part: "label" }, item.label);

    const heading =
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
          );

    const detail =
      item.detail === undefined
        ? null
        : h("span", { class: "detail", part: "detail" }, item.detail);

    const trailing = [
      item.meta === undefined
        ? null
        : h("span", { class: "meta", part: "meta" }, item.meta),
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

    const tail = trailing.some((piece) => piece !== null)
      ? h("span", { class: "tail" }, ...trailing)
      : null;

    // The label, with the detail under it, and in a wrapping list the chip
    // and count beside it or under it
    const body = this.wrap
      ? h(
          "span",
          { class: "stack", part: "body" },
          h("span", { class: "line" }, heading, tail),
          detail,
        )
      : detail === null
        ? heading
        : h("span", { class: "stack", part: "body" }, heading, detail);

    const status = item.status;

    // The dot says nothing to assistive technology; its label is in the link
    const statusColumn = this.#hasStatus
      ? h(
          "span",
          { class: "status", "aria-hidden": "true", title: status?.label },
          status === undefined
            ? null
            : h("gw-dot", {
                part: "status",
                tone: status.tone,
                pulse: status.pulse === true,
              }),
        )
      : null;

    const content = [
      statusColumn,
      item.mark !== undefined
        ? h("gw-mark", {
            ...markAttributes(item.mark, item.label),
            part: "mark",
          })
        : item.icon !== undefined
          ? createIcon(item.icon, { part: "icon" })
          : marks
            ? h("span", { class: "lead-space", "aria-hidden": "true" })
            : null,
      body,
      status === undefined
        ? null
        : h("span", { class: "visually-hidden" }, status.label),
      ...(this.wrap ? [] : trailing),
    ];

    const menu = hasMenu(item);

    const link =
      item.href === undefined
        ? h(
            "button",
            {
              type: "button",
              class: "link",
              part: "link",
              "data-key": key,
              "aria-keyshortcuts": menu ? "Shift+F10 ContextMenu" : null,
              title: this.wrap ? item.label : null,
            },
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
              "aria-keyshortcuts": menu ? "Shift+F10 ContextMenu" : null,
              title: this.wrap ? item.label : null,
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

    // Next to the link rather than in it, since a link can't hold a button.
    // The context menu around the list opens the menu from its press
    const more =
      !menu || this.menuTrigger === "none"
        ? null
        : h(
            "button",
            {
              type: "button",
              class: "more",
              part: "more",
              "data-key": key,
              "data-menu-trigger": true,
              "aria-haspopup": "menu",
              "aria-label": `${this.menuLabel}: ${item.label}`,
              title: this.menuLabel,
            },
            createIcon(menuMoreIcon, { part: "more-icon" }),
          );

    // The lines in a nested row's indent: a guide for each ancestor that has
    // a row after it, then this row's own branch or end. A row with its
    // children showing has none to reach across to
    const tree =
      this.tree && depth > 0
        ? h(
            "span",
            {
              class: "tree",
              part: "tree",
              "aria-hidden": "true",
              "data-bridge": !open,
            },
            ...guides.map((continues) =>
              treeSlot(continues ? "guide" : "empty"),
            ),
            treeSlot(end ? "end" : "branch"),
          )
        : null;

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
        "data-menu": menu ? key : null,
        "data-menu-open": menu && key === this.#menuFor,
      },
      tree,
      toggle,
      link,
      more,
    );

    return h(
      "li",
      {},
      row,
      children.length === 0
        ? null
        : this.#list(
            children,
            depth + 1,
            id,
            !open,
            depth === 0 ? [] : [...guides, !end],
          ),
    );
  }

  #list(
    items: readonly NavItem[],
    depth: number,
    id: string,
    hidden = false,
    guides: readonly boolean[] = [],
  ): HTMLUListElement {
    const indented = items.some((item) => (item.children ?? []).length > 0);

    // Only rows beside each other line up, so others keep no space
    const marks = items.some(
      (item) => item.heading !== true && item.mark !== undefined,
    );

    return h(
      "ul",
      { part: "list", id, hidden, "data-marks": marks },
      ...items.map((item, index) => {
        const childId = `${id}-${index}`;

        const separator =
          item.separator === true && depth === 0 && index > 0
            ? h("gw-divider", { part: "separator" })
            : null;

        if (item.heading !== true) {
          // Only rows count as siblings, not headings
          const end = !items
            .slice(index + 1)
            .some((next) => next.heading !== true);

          const li = this.#row(
            item,
            depth,
            indented,
            childId,
            guides,
            end,
            marks,
          );

          if (separator) li.prepend(separator);

          return li;
        }

        const headingId = `${childId}-heading`;

        const group = this.#list(
          item.children ?? [],
          depth,
          childId,
          false,
          guides,
        );

        group.setAttribute("aria-labelledby", headingId);

        return h(
          "li",
          {},
          separator,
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
    if (this.#menuFor !== undefined) this.#drawnWhileOpen = true;

    const active = this.shadowRoot?.activeElement;
    const key = focusKey ?? active?.getAttribute("data-key") ?? undefined;

    const kind =
      focusClass ??
      (active?.classList.contains("toggle")
        ? "toggle"
        : active?.classList.contains("more")
          ? "more"
          : "link");

    this.#hasStatus = anyItem(this.items, (item) => item.status !== undefined);

    // With no menus the browser's own menu stays, and so does text selection
    // on a touch screen
    setAttribute(this.#contextMenu, "disabled", !anyItem(this.items, hasMenu));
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
      // Beside a row's link, not on it: left for the ⋮ to leave alone
      if (active?.classList.contains("more")) return;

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

  /** Passes the context menu's events on as the list's own, for the row it's for. */
  #listenToMenu() {
    const menu = this.#contextMenu;

    menu.addEventListener("open", (event) => {
      event.stopPropagation();

      const key =
        event instanceof CustomEvent && event.detail.target instanceof Element
          ? event.detail.target.getAttribute("data-menu")
          : null;

      const item = key === null ? undefined : this.#find(key);

      if (key === null || item === undefined || !hasMenu(item)) {
        event.preventDefault();

        return;
      }

      this.#menuFor = key;
      this.#drawnWhileOpen = false;
      menu.items = item.menu ?? [];
      menu.label = item.label;
      // The menu gives the focus back to what had it as it opened: the row's
      // link, whether it was pressed, its ⋮ or nothing
      this.#controlFor(key, "link")?.focus({ preventScroll: true });
    });

    menu.addEventListener("select", (event) => {
      event.stopPropagation();

      if (!(event instanceof CustomEvent) || this.#menuFor === undefined) {
        return;
      }

      this.dispatchEvent(
        new CustomEvent("menu-select", {
          detail: { value: this.#menuFor, item: String(event.detail.value) },
          bubbles: true,
          composed: true,
        }),
      );
    });

    menu.addEventListener("check", (event) => {
      event.stopPropagation();

      if (!(event instanceof CustomEvent) || this.#menuFor === undefined) {
        return;
      }

      this.dispatchEvent(
        new CustomEvent("menu-check", {
          detail: {
            value: this.#menuFor,
            item: String(event.detail.value),
            checked: event.detail.checked === true,
          },
          bubbles: true,
          composed: true,
        }),
      );
    });

    menu.addEventListener("close", (event) => {
      event.stopPropagation();

      const key = this.#menuFor;
      const redrawn = this.#drawnWhileOpen;

      this.#menuFor = undefined;
      this.#drawnWhileOpen = false;

      // The menu gave the focus back to the link it was opened on, and a list
      // drawn again since replaced that link: the new one takes the focus,
      // unless it has gone somewhere else. The focus can still be in the
      // menu just closed, until the page next draws
      if (
        key !== undefined &&
        redrawn &&
        (document.activeElement === null ||
          document.activeElement === document.body ||
          this.shadowRoot?.activeElement === this.#contextMenu)
      ) {
        this.#controlFor(key, "link")?.focus({ preventScroll: true });
      }

      // A row drawn while the menu was open still says it is
      for (const row of this.#nav.querySelectorAll("[data-menu-open]")) {
        row.removeAttribute("data-menu-open");
      }
    });
  }

  protected override create(root: ShadowRoot) {
    this.#nav.addEventListener("keydown", this.#onKeydown);
    this.#listenToMenu();
    root.append(this.#contextMenu);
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
      changed.has("storageKey") ||
      changed.has("wrap") ||
      changed.has("tree") ||
      changed.has("menuTrigger") ||
      changed.has("menuLabel")
    ) {
      this.#render();
    }

    // The open menu follows its row's new items, such as a checkbox's state
    if (changed.has("items") && this.#menuFor !== undefined) {
      const item = this.#find(this.#menuFor);

      if (item === undefined || !hasMenu(item)) {
        this.#contextMenu.close();
      } else {
        this.#contextMenu.items = item.menu ?? [];
      }
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-nav-list": GwNavList;
  }
}
