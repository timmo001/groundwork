/**
 * `gw-table`: rows of data that sort and search, windowed so long lists stay
 * quick, on TanStack Table and TanStack Virtual.
 * Docs: https://groundwork.timmo.dev/components/table
 *
 * @module
 */
import {
  columnFilteringFeature,
  columnGroupingFeature,
  constructTable,
  createColumnHelper,
  createFilteredRowModel,
  createGroupedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
} from "@tanstack/table-core";
import { storeReactivityBindings } from "@tanstack/table-core/store-reactivity-bindings";
import {
  defaultRangeExtractor,
  elementScroll,
  observeElementOffset,
  observeElementRect,
  observeWindowOffset,
  observeWindowRect,
  type Range,
  Virtualizer,
  windowScroll,
} from "@tanstack/virtual-core";
import { dragScroll } from "./drag-scroll.js";
import { GwElement, componentsLayer, css, h, setAttribute } from "./element.js";
import type {} from "./gw-button.js";
import type {} from "./gw-chip.js";
import type {} from "./gw-divider.js";
import type {} from "./gw-input.js";
import type { GwPopover } from "./gw-popover.js";
import type {} from "./gw-skeleton.js";
import { isText, keep, keptAt, sizesOf, textsOf } from "./kept.js";
import { measureLayout } from "./motion.js";
import {
  labelScrollButtons,
  type ScrollButtons,
  scrollButtons,
} from "./scroll-buttons.js";
import { scrollbarValues } from "./scrollbars.js";
import { base, createIcon } from "./styles.js";

/** A value a cell holds, which sorting and search read. */
export type TableValue = string | number | boolean | null | undefined;

/** A row as plain data, such as JSON gives it, read by property. */
export type TableRow = Readonly<Record<string, TableValue>>;

/** One column of a `gw-table`. */
export interface TableColumn<T = TableRow> {
  /** The column's id, which `sort` names. */
  readonly id: string;
  /** The header's text. */
  readonly header: string;
  /**
   * The cell's value, which sorting and search read. Defaults to the row's
   * property named by `id`.
   */
  readonly value?: (row: T) => TableValue;
  /** What the cell shows, such as a link or a badge. Defaults to `value` as text. */
  readonly cell?: (row: T) => Node | string;
  /** Whether a header press sorts by it. Defaults to `true`. */
  readonly sortable?: boolean;
  /** Whether search matches it. Defaults to `true`. */
  readonly searchable?: boolean;
  /** Aligns the cell to the end, with tabular figures, for numbers. */
  readonly numeric?: boolean;
  /** Lets the cell wrap and take the spare width, for long text. */
  readonly wide?: boolean;
  /** Keeps the column at the inline start as the table scrolls sideways. */
  readonly pinned?: boolean;
  /** A group's name from its value, when `group` names this column. Defaults to the value. */
  readonly groupLabel?: (value: TableValue) => string;
  /** Whether a `resizable` table lets someone resize it. Defaults to `true`. */
  readonly resizable?: boolean;
}

const cellClass = (column: TableColumn) =>
  [
    column.numeric ? "numeric" : "",
    column.wide ? "wide" : "",
    column.pinned ? "pinned" : "",
  ]
    .filter(Boolean)
    .join(" ");

/** Column widths someone set, in CSS pixels, by column id. */
export type TableColumnWidths = Readonly<Record<string, number>>;

// MDI's chevron-right, arrow-up, arrow-down and magnify
const chevronIcon =
  "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";

const upIcon =
  "M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z";

const downIcon =
  "M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z";

// MDI's arrow-expand-horizontal, arrow-collapse-horizontal, table-column-width and restore
const widerIcon =
  "M9,11H15V8L19,12L15,16V13H9V16L5,12L9,8V11M2,20V4H4V20H2M20,20V4H22V20H20Z";

const narrowerIcon =
  "M13,20V4H15.03V20H13M10,20V4H12.03V20H10M5,8L9.03,12L5,16V13H2V11H5V8M20,16L16,12L20,8V11H23V13H20V16Z";

const fitIcon =
  "M5,8H19A2,2 0 0,1 21,10V20A2,2 0 0,1 19,22H5A2,2 0 0,1 3,20V10A2,2 0 0,1 5,8M5,12V15H11V12H5M13,12V15H19V12H13M5,17V20H11V17H5M13,17V20H19V17H13M11,2H21V6H19V4H13V6H11V2Z";

const resetIcon =
  "M13,3A9,9 0 0,0 4,12H1L4.89,15.89L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3Z";

const resetAllIcon =
  "M18 14.5C19.11 14.5 20.11 14.95 20.83 15.67L22 14.5V18.5H18L19.77 16.73C19.32 16.28 18.69 16 18 16C16.62 16 15.5 17.12 15.5 18.5C15.5 19.88 16.62 21 18 21C18.82 21 19.55 20.61 20 20H21.71C21.12 21.47 19.68 22.5 18 22.5C15.79 22.5 14 20.71 14 18.5C14 16.29 15.79 14.5 18 14.5M4 3H18C19.11 3 20 3.9 20 5V12.17C19.5 12.06 19 12 18.5 12C17.23 12 16.04 12.37 15.04 13H12V17H12.18C12.06 17.5 12 18 12 18.5L12 19H4C2.9 19 2 18.11 2 17V5C2 3.9 2.9 3 4 3M4 7V11H10V7H4M12 7V11H18V7H12M4 13V17H10V13H4Z";

const searchIcon =
  "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z";

/** From this many rows, `search="auto"` adds a search field by default. */
const searchFrom = 8;

/** How far an arrow key resizes a column, and with Shift. */
const widthStep = 16;

const bigWidthStep = 64;

/** How far the resize menu's Wider and Narrower move a column. */
const menuStep = 32;

/** The widest a column can be set, in CSS pixels. */
const widestColumn = 1200;

/** How far a press on a resize handle may wander before it's a drag. */
const resizeSlop = 4;

/** A table's view state as kept: only the parts someone has changed. */
type Kept = {
  readonly sort?: string;
  readonly descending?: boolean;
  readonly query?: string;
  readonly toggledGroups?: readonly string[];
  readonly columnWidths?: TableColumnWidths;
};

/** A drag of a column's resize handle, from its press to its release. */
interface Resize {
  readonly column: TableColumn;
  readonly handle: HTMLElement;
  readonly pointer: number;
  readonly x: number;
  readonly width: number;
  readonly rtl: boolean;
  moved: boolean;
}

/**
 * The text's own width, unrounded: `scrollWidth` rounds to a whole pixel,
 * and a heading a fraction wider than its box still gets cut off.
 */
const textWidth = (element: Element) => {
  const range = document.createRange();

  range.selectNodeContents(element);

  return range.getBoundingClientRect().width;
};

const features = tableFeatures({
  coreReactivityFeature: storeReactivityBindings(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    text: sortFn_text,
  },
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString },
  columnGroupingFeature,
  groupedRowModel: createGroupedRowModel(),
});

/** A row the body draws: a group's heading, or one of the rows. */
type Shown =
  | {
      readonly kind: "group";
      readonly key: string;
      readonly value: string;
      readonly label: string;
      readonly count: number;
      readonly expanded: boolean;
    }
  | { readonly kind: "row"; readonly key: string; readonly row: TableRow };

/**
 * Rows of data in a table that sorts by a header press and searches every
 * column, built on TanStack Table. Only the rows on screen are drawn, by
 * TanStack Virtual against the window's scroll, so a table of thousands
 * stays quick; rows can be any height. With `contained` it scrolls inside
 * its own frame instead, up to `--gw-table-max-height`, with its header kept
 * in view, and draws only the rows in that frame.
 *
 * Give it `columns` and `rows`, as JSON attributes for plain data or as
 * properties. Each column says how to read a row's value, which sorting and
 * search use, and, set as a property, can draw its cell as any node, such as
 * a link or a `gw-chip`. `row-key` names the row property
 * that identifies it, so a row keeps its place across updates. Rows slide
 * to their new places as they're sorted, searched, folded or new ones
 * arrive, and a new row fades in; give new data a `row-key` so each row is
 * followed rather than its position. The sort and
 * search are the table's own, set from their attributes to start with; it
 * fires `change` when they change. With `storage-key` it keeps them, and the
 * folded groups, in this browser itself: only what someone changed, so the
 * page's attributes still set the rest.
 *
 * `group` gathers the rows under a heading for each value of a column, such
 * as a state, with its name (from the column's `groupLabel`) and a chip
 * counting its rows. Pressing a heading folds its rows away. That column
 * doesn't show, since each heading names its value. `toggled-groups` lists
 * the groups, by value, pressed from how they start, and fires `change` too,
 * so the folded groups can be kept with the sort. In a `contained` table a
 * group's heading stays pinned under the column headings while its rows
 * scroll past.
 *
 * `more` says there are rows still to load after these, such as older pages
 * from a server. Skeleton rows stand in for them after the last row, and as
 * they come within `more-margin` pixels of view the table fires `more`, once,
 * and is `aria-busy` until its `rows` change: append the next page then, and
 * take `more` off once there's nothing left to load.
 *
 * `resizable` puts a handle on each column's end edge in the heading row.
 * Its line grows into view as the pointer comes over the headings, and
 * always shows on a touch screen. Dragging it sets the column's width, live,
 * with a line down through the rows showing the edge and the width; Esc puts
 * it back. Pressing it without a drag opens a menu with Wider, Narrower, Fit
 * to content, then, below a divider, Reset width and Reset all widths, the
 * way to resize without dragging, and a double click fits the column to its
 * content. The keyboard reaches each
 * handle after its heading: the left and right arrow keys resize, further
 * with Shift, and Enter or Space open the menu. No column goes narrower than
 * its whole heading. A column given a width keeps it, and the rest share
 * what's left; when they don't fit, the table scrolls sideways. The widths
 * are `column-widths`, fire `change`, and are kept with `storage-key`.
 *
 * Columns with `pinned: true` come first, in their original order. Their
 * headings and cells stay at the inline start as the rest scroll past. A
 * divider marks their end, where the start fade and scroll button appear
 * with `scroll-edges`. If the pinned columns leave too little room to scroll,
 * all columns scroll together until there's room again.
 *
 * `scroll-edges` makes a table that's wider than its frame easier to scroll
 * sideways: its edges fade where columns are out of view, and a mouse drag
 * on the heading row scrolls it, as a touch screen's swipe does. With a
 * mouse or trackpad, hover over the headings or rows to see a ‹ or › button
 * for each direction with more to scroll (`scrollButtons`). Tab to a button
 * to show it too. Each press scrolls about one view. The buttons replace
 * the sideways scrollbar; `no-scroll-buttons` keeps the scrollbar instead.
 *
 * @element gw-table
 * @summary Rows of data that sort and search, windowed for long lists.
 *
 * @attr {TableColumn[]} columns - The columns, as JSON or a property. Functions (`value`, `cell`) only work set as a property.
 * @attr {object[]} rows - The rows, as JSON or a property.
 * @attr {string} label - The table's accessible name.
 * @attr {string} sort - The column it sorts by, by id.
 * @attr {boolean} descending - Sorts from the highest or latest first.
 * @attr {string} query - The search text.
 * @attr {string} group - The column whose values it groups the rows by, by id.
 * @attr {boolean} groups-collapsed - Starts with every group folded away, for long lists.
 * @attr {string[]} toggled-groups - The groups, by value, toggled from how they start: folded away, or opened with `groups-collapsed`. As JSON or a property.
 * @attr {boolean} contained - Scrolls inside its own frame, up to `--gw-table-max-height`, rather than with the page.
 * @attr {string} storage-key - Keeps the sort, search and folded groups someone set in `localStorage` under this key.
 * @attr {"auto"|"always"|"never"} search - Whether it has a search field; `auto` adds one from `search-from` rows. Defaults to `auto`.
 * @attr {number} search-from - How many rows `search="auto"` adds a search field from. Defaults to `8`.
 * @attr {string} search-label - The search field's name and placeholder. Defaults to `Search`.
 * @attr {string} row-key - The row property that identifies each row.
 * @attr {string} empty-label - What it says with no rows. Defaults to `Nothing to show`.
 * @attr {string} no-match-label - What it says when the search matches nothing. Defaults to `No rows match the search`.
 * @attr {boolean} more - There are more rows to load after these: skeleton rows follow the last, and `more` fires as they come into view.
 * @attr {number} more-rows - How many skeleton rows stand in for the rows still to load. Defaults to `3`.
 * @attr {number} more-margin - How many pixels before the skeleton rows come into view it fires `more`. Defaults to `400`.
 * @attr {boolean} resizable - Lets someone resize the columns from a handle on each one's end edge in the heading row.
 * @attr {TableColumnWidths} column-widths - The widths someone set, in CSS pixels, by column id, as JSON or a property. Columns without one size to their content.
 * @attr {boolean} scroll-edges - Fades the edges where columns are out of view and lets a mouse drag the heading row to scroll. With a mouse or trackpad, scroll buttons replace the sideways scrollbar and appear on table hover or keyboard focus.
 * @attr {boolean} no-scroll-buttons - With `scroll-edges`, leaves out the scroll buttons and keeps the sideways scrollbar.
 * @attr {string} scroll-left-label - The name of the button that scrolls left, for an app in another language. Defaults to `Scroll left`.
 * @attr {string} scroll-right-label - The name of the button that scrolls right. Defaults to `Scroll right`.
 * @attr {string} resize-label - Each resize handle's name, with `{column}` for the column's heading. Defaults to `Resize {column}`.
 * @attr {string} wider-label - The resize menu's Wider button. Defaults to `Wider`.
 * @attr {string} narrower-label - The resize menu's Narrower button. Defaults to `Narrower`.
 * @attr {string} fit-label - The resize menu's Fit to content button. Defaults to `Fit to content`.
 * @attr {string} reset-width-label - The resize menu's Reset width button. Defaults to `Reset width`.
 * @attr {string} reset-all-label - The resize menu's Reset all widths button, which clears every column's width. Defaults to `Reset all widths`.
 *
 * @slot toolbar - Controls beside the search field, such as a Filters button.
 *
 * @csspart toolbar - The row with the search field and the `toolbar` slot.
 * @csspart search - The search field, a `gw-input`.
 * @csspart table - The table.
 * @csspart header - Each column's heading cell.
 * @csspart sort - Each sortable column's heading button. Its hit area is the whole heading cell.
 * @csspart sort-icon - The arrow on the column it sorts by.
 * @csspart row - Each row.
 * @csspart cell - Each cell.
 * @csspart pinned-content - The contents of a pinned data cell, clipped when the column has a set width.
 * @csspart group - Each group's heading row.
 * @csspart group-toggle - The button that folds a group.
 * @csspart group-chevron - The chevron that turns as a group folds.
 * @csspart group-label - A group's name.
 * @csspart group-count - The chip counting a group's rows, a `gw-chip`.
 * @csspart none - What it says with no rows, or none matching the search.
 * @csspart skeleton-row - Each row standing in for the rows still to load, with `more`.
 * @csspart skeleton - Each cell's skeleton in those rows, a `gw-skeleton-text`.
 * @csspart scrollbar-thumb - A `contained` table's scrollbar thumb, drawn over the rows so the header and group headings run its full width.
 * @csspart resize-handle - Each column's resize handle, with `resizable`. Its line is its `::after`.
 * @csspart resize-guide - The line down through the rows while a column is resized.
 * @csspart resize-width - The width on that line.
 * @csspart resize-menu - The menu a press on a handle opens, a `gw-popover`.
 * @csspart resize-wider - Its Wider button, a `gw-button`.
 * @csspart resize-narrower - Its Narrower button, a `gw-button`.
 * @csspart resize-fit - Its Fit to content button, a `gw-button`.
 * @csspart resize-reset - Its Reset width button, a `gw-button`.
 * @csspart resize-reset-all - Its Reset all widths button, a `gw-button`.
 * @csspart resize-divider - The line between the menu's resizing buttons and the reset buttons, a `gw-divider`.
 * @csspart scroll-button - Each scroll button, with `scroll-edges`, a `gw-button`.
 * @csspart scroll-start - The button that scrolls toward the start, left in a left-to-right page.
 * @csspart scroll-end - The button that scrolls toward the end.
 *
 * @cssprop --gw-table-max-height - How tall a `contained` table grows before it scrolls. Defaults to `70vh`.
 * @cssprop --gw-table-min-height - The least height its frame takes, with the space past the last row left blank under it, such as about four rows' height so a short table doesn't jump as rows come. Defaults to `auto`, no floor.
 * @cssprop --gw-table-count-scale - Scales the group count chips, around 1 for medium. Defaults to `0.8`, small.
 * @cssprop --gw-table-search-scale - Scales the search field, as `--gw-field-scale` does a `gw-input`. Defaults to `0.9`.
 * @cssprop --gw-table-search-width - The search field's starting width, before it grows into the toolbar. Defaults to `14rem`.
 * @cssprop --gw-table-search-max-width - The widest the search field grows. Defaults to `24rem`.
 * @cssprop --gw-table-header-height - The column headings' height. Defaults to `2.5rem`, or `--gw-target-min` where that's taller, such as on a touch screen, since a whole heading is its sort button's hit area.
 * @cssprop --gw-table-sort-icon-size - The sort arrow's size. Defaults to `0.875rem`.
 * @cssprop --gw-table-scrollbar-size - Its scrollbars' thickness. Defaults to `--gw-scrollbar-inner-size`, `0.25rem`.
 * @cssprop --gw-table-scrollbar-radius - Its scrollbar thumbs' corners. Defaults to `--gw-scrollbar-inner-radius`, the thickness, fully round.
 * @cssprop --gw-table-scrollbar-thumb - Its scrollbar thumbs' fill. Defaults to `--gw-scrollbar-inner-thumb`.
 * @cssprop --gw-table-scrollbar-thumb-hovered - A thumb's fill under the pointer. Defaults to `--gw-scrollbar-inner-thumb-hovered`.
 * @cssprop --gw-table-scrollbar-track - Its scrollbars' track. Defaults to `--gw-scrollbar-inner-track`, clear.
 * @cssprop --gw-table-resize-handle-size - How wide each resize handle's hit area is. Defaults to `1.5rem`, the least target WCAG 2.2 allows.
 * @cssprop --gw-table-resize-line - A resize handle's line. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-table-resize-line-active - The line under the pointer, focused or dragged, and the guide through the rows. Defaults to `--gw-color-accent`.
 * @cssprop --gw-table-edge-fade - How far in from an edge `scroll-edges` fades. Defaults to `2rem`.
 * @cssprop --gw-table-pinned-divider - The line after the pinned columns while scrolled. Defaults to `--gw-color-border-normal`.
 * @cssprop --gw-table-scroll-button-scale - The scroll buttons' size, as `--gw-button-scale`. Defaults to `0.8`, 32px, to sit inside the heading row.
 *
 * @fires {Event} change - When the sort, search, folded groups or column widths change. Read `sort`, `descending`, `query`, `toggledGroups` and `columnWidths`.
 * @fires {Event} more - When the skeleton rows that `more` adds come near view, once until the `rows` change. Load the next page then.
 */
export class GwTable extends GwElement {
  static override properties = {
    label: {},
    sort: { reflect: true },
    descending: { type: "boolean", reflect: true },
    query: {},
    group: { reflect: true },
    groupsCollapsed: { type: "boolean", attribute: "groups-collapsed" },
    toggledGroups: { type: "json", attribute: "toggled-groups" },
    contained: { type: "boolean", reflect: true },
    storageKey: { attribute: "storage-key" },
    search: {},
    searchFrom: { type: "number", attribute: "search-from" },
    searchLabel: { attribute: "search-label" },
    rowKey: { attribute: "row-key" },
    emptyLabel: { attribute: "empty-label" },
    noMatchLabel: { attribute: "no-match-label" },
    columns: { type: "json" },
    rows: { type: "json" },
    more: { type: "boolean", reflect: true },
    moreRows: { type: "number", attribute: "more-rows" },
    moreMargin: { type: "number", attribute: "more-margin" },
    resizable: { type: "boolean", reflect: true },
    columnWidths: { type: "json", attribute: "column-widths" },
    scrollEdges: { type: "boolean", reflect: true, attribute: "scroll-edges" },
    noScrollButtons: {
      type: "boolean",
      reflect: true,
      attribute: "no-scroll-buttons",
    },
    scrollLeftLabel: { attribute: "scroll-left-label" },
    scrollRightLabel: { attribute: "scroll-right-label" },
    resizeLabel: { attribute: "resize-label" },
    widerLabel: { attribute: "wider-label" },
    narrowerLabel: { attribute: "narrower-label" },
    fitLabel: { attribute: "fit-label" },
    resetWidthLabel: { attribute: "reset-width-label" },
    resetAllLabel: { attribute: "reset-all-label" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-3);
        min-width: 0;
      }

      .toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
      }

      .toolbar[hidden] {
        display: none;
      }

      /* The search is a gw-input, a little smaller than a form's fields to
         sit in a toolbar */
      .search {
        --gw-field-scale: var(--gw-table-search-scale, 0.9);
        flex: 1 1 var(--gw-table-search-width, 14rem);
        max-width: var(--gw-table-search-max-width, 24rem);
      }

      .search[hidden] {
        display: none;
      }

      .scroller {
        min-height: var(--gw-table-min-height, auto);
        overflow-x: auto;
        overscroll-behavior-x: contain;
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      :host([contained]) .scroller {
        max-height: var(--gw-table-max-height, 70vh);
        overflow-y: auto;
      }

      /* A contained table draws its own scrollbar thumb over the rows, so
         the header and group headings run its whole width rather than
         stopping at a gutter. Its track starts under them, and it takes the
         same --gw-table-scrollbar-* hooks as the native one. Browsers
         without WebKit scrollbar styling keep their native thin one */
      .frame {
        position: relative;
        display: flex;
        flex-direction: column;
        min-width: 0;
      }

      :host([contained]) .scroller::-webkit-scrollbar:vertical {
        width: 0;
      }

      .thumb {
        position: absolute;
        inset-inline-end: 2px;
        top: 0;
        z-index: 2;
        width: ${scrollbarValues.size};
        touch-action: none;
        background: ${scrollbarValues.thumb};
        border-radius: ${scrollbarValues.radius};
        transition: background-color var(--gw-motion-normal)
          var(--gw-motion-easing);
      }

      .thumb:hover,
      .thumb.dragging {
        background: ${scrollbarValues.thumbHovered};
      }

      .thumb[hidden] {
        display: none;
      }

      @supports not selector(::-webkit-scrollbar) {
        .thumb {
          display: none;
        }
      }

      @media (forced-colors: active) {
        .thumb {
          background: GrayText;
        }

        .thumb:hover,
        .thumb.dragging {
          background: CanvasText;
        }
      }

      /* The header stays in view as a contained table scrolls */
      :host([contained]) thead th {
        position: sticky;
        top: 0;
        z-index: 1;
      }

      :host([contained]) thead th,
      .pinning th.pinned {
        background:
          linear-gradient(
            var(--gw-color-surface-lower, transparent),
            var(--gw-color-surface-lower, transparent)
          ),
          var(--gw-color-surface-raised);
      }

      /* Whatever a cell raises with a z-index stays in its own row, under
         the header and the pinned group headings */
      tbody {
        isolation: isolate;
        /* Solid, so the rows read against one color, which contrast
           checkers can resolve */
        background: var(--gw-color-surface-raised);
      }

      tbody tr:not(.group) {
        isolation: isolate;
      }

      /* Keep each handle in its heading's stacking context, under the pinned
         headings. The body already isolates each row from the group headings. */
      .pinning th {
        isolation: isolate;
      }

      .pinning thead th.pinned,
      .pinning tbody td.pinned {
        position: sticky;
        inset-inline-start: var(--_gw-table-offset);
        z-index: 2;
      }

      .pinning tr:has(> td.pinned) {
        background: var(--gw-color-surface-raised);
      }

      .pinning td.pinned {
        background: inherit;
      }

      /* Fade only the cells that scroll past. A mask across the whole frame
         here would cut a stripe out of each group heading. */
      :host([scroll-edges]:state(more-start))
        .pinning
        .pinned:not(:has(+ .pinned))::after {
        position: absolute;
        inset-block: 0;
        inset-inline-start: 100%;
        width: var(--gw-table-edge-fade, 2rem);
        content: "";
        pointer-events: none;
        background: inherit;
        mask-image: linear-gradient(to right, #000, transparent);
      }

      :host([scroll-edges]:state(more-start):dir(rtl))
        .pinning
        .pinned:not(:has(+ .pinned))::after {
        mask-image: linear-gradient(to left, #000, transparent);
      }

      :host(:state(more-start)) .pinning .pinned:not(:has(+ .pinned))::before {
        position: absolute;
        inset-block: 0;
        inset-inline-end: 0;
        content: "";
        pointer-events: none;
        border-inline-end: var(--gw-border-width) solid
          var(--gw-table-pinned-divider, var(--gw-color-border-normal));
      }

      @media (forced-colors: active) {
        .pinning {
          --gw-table-pinned-divider: CanvasText;
        }
      }

      .pinning .scroller {
        --_gw-table-fade-start: 0px;
        scroll-padding-inline-start: var(--_gw-table-pinned);
      }

      /* A group spans the table. Keep its label and count in the viewport
         even when its cell is pinned vertically under the header. */
      .pinning .group-toggle {
        position: sticky;
        inset-inline-start: 0;
        max-width: var(--_gw-table-view);
        padding-inline-end: max(
          var(--gw-space-3),
          var(--_gw-table-fade-end, 0px)
        );
      }

      .pinning .group-toggle span {
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* A group's heading stays pinned under the header while its rows
         scroll past, and the next group's heading takes its place */
      :host([contained]) tr.group td {
        position: sticky;
        top: var(
          --_gw-table-head,
          var(--gw-table-header-height, max(2.5rem, var(--gw-target-min, 0px)))
        );
        z-index: 1;
      }

      /* Separate borders belong to their cells, so a pinned header or group
         heading takes its border with it; collapsed ones stay put and let
         the rows show through */
      table {
        width: 100%;
        border-spacing: 0;
        border-collapse: separate;
        font-size: var(--gw-font-size-s);
      }

      th,
      td {
        padding: var(--gw-space-2) var(--gw-space-3);
        text-align: start;
        vertical-align: middle;
        white-space: nowrap;
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      td.wide {
        width: 100%;
        white-space: normal;
      }

      tbody tr:not(.spacer, .skeleton):hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      tr.spacer td {
        padding: 0;
        border: 0;
      }

      th {
        position: relative;
        height: var(
          --gw-table-header-height,
          max(2.5rem, var(--gw-target-min, 0px))
        );
        font-size: var(--gw-font-size-xs);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
        background: var(--gw-color-surface-lower, transparent);
      }

      /* A narrow column's heading is still wide enough to press */
      th:has(> button) {
        min-width: var(--gw-target-min, 0px);
      }

      th button {
        display: inline-flex;
        gap: var(--gw-space-1);
        align-items: center;
        padding: 0;
        font: inherit;
        color: inherit;
        cursor: pointer;
        background: none;
        border: 0;
        --gw-icon-size: var(--gw-table-sort-icon-size, 0.875rem);
      }

      /* The whole heading cell is the sort button's hit area, which reaches
         --gw-target-min with the header's height without reaching into a
         neighbor or the first row */
      th button::after {
        position: absolute;
        inset: 0;
        content: "";
      }

      th button:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      th[aria-sort] button {
        color: var(--gw-color-text-primary);
      }

      .numeric {
        font-variant-numeric: tabular-nums;
        text-align: end;
      }

      th.numeric button {
        flex-direction: row-reverse;
      }

      /* A group's heading sits on the page's own surface, darker than the
         rows, so the groups read as sections */
      tr.group td {
        padding: 0;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        background: var(--gw-color-surface-default);
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-normal);
      }

      tbody tr.group:hover {
        background: none;
      }

      .group-toggle {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        width: 100%;
        padding: var(--gw-space-3);
        font: inherit;
        color: inherit;
        text-align: start;
        cursor: pointer;
        background: none;
        border: 0;
        --gw-icon-size: 1.35em;
      }

      .group-toggle:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      .group-toggle:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      .group-toggle:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .group-toggle .icon {
        color: var(--gw-color-accent);
        transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .group-toggle[aria-expanded="true"] .icon {
        rotate: 90deg;
      }

      .group-toggle gw-chip {
        --gw-chip-scale: var(--gw-table-count-scale, 0.8);
        margin-inline-start: auto;
      }

      tr.skeleton gw-skeleton-text {
        --gw-skeleton-width: 70%;
      }

      tr.skeleton td.wide gw-skeleton-text {
        --gw-skeleton-width: 50%;
      }

      tr.skeleton td.numeric gw-skeleton-text {
        --gw-skeleton-width: 2.5rem;
      }

      .none {
        padding: var(--gw-space-8) var(--gw-space-4);
        color: var(--gw-color-text-secondary);
        text-align: center;
      }

      .none[hidden] {
        display: none;
      }

      /* With resizable, a header's text sits in a span, measured for the
         narrowest its column goes */
      th .label {
        white-space: nowrap;
      }

      /* A heading ends before its handle starts, so even one aligned to the
         end, a number's, stays clear of it */
      th:has(> .resize-handle) {
        padding-inline-end: max(
          var(--gw-space-3, 0px),
          var(--gw-table-resize-handle-size, 1.5rem)
        );
      }

      /* A handle on each column's end edge, as wide as the least target
         WCAG 2.2 allows, over the heading's own sort hit area */
      .resize-handle {
        position: absolute;
        inset-block: 0;
        inset-inline-end: 0;
        z-index: 1;
        width: var(--gw-table-resize-handle-size, 1.5rem);
        cursor: col-resize;
        touch-action: none;
        user-select: none;
      }

      /* Its line at the column's edge, growing into view as the pointer
         comes over the headings or the keyboard reaches them */
      .resize-handle::after {
        position: absolute;
        inset-block: var(--gw-space-3);
        inset-inline-end: 0;
        width: 2px;
        content: "";
        background: var(--gw-table-resize-line, var(--gw-color-border-loud));
        border-radius: var(--gw-radius-pill, 999px);
        opacity: 0;
        scale: 1 0.3;
        transition:
          opacity var(--gw-motion-fast) var(--gw-motion-easing),
          scale var(--gw-motion-fast) var(--gw-motion-easing),
          inset-block var(--gw-motion-fast) var(--gw-motion-easing),
          width var(--gw-motion-fast) var(--gw-motion-easing),
          background-color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      thead tr:hover .resize-handle::after,
      thead tr:focus-within .resize-handle::after {
        opacity: 1;
        scale: 1 1;
      }

      .resize-handle:hover::after,
      .resize-handle:focus-visible::after,
      .resize-handle.resizing::after {
        inset-block: var(--gw-space-1);
        width: 3px;
        background: var(--gw-table-resize-line-active, var(--gw-color-accent));
        opacity: 1;
        scale: 1 1;
      }

      .resize-handle:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      /* A touch screen has no hover to reveal the lines */
      @media (hover: none) {
        .resize-handle::after {
          opacity: 1;
          scale: 1 1;
        }
      }

      .frame.resizing,
      .frame.resizing * {
        cursor: col-resize;
      }

      /* A line down through the rows at the edge being moved, with the
         width on it */
      .guide {
        position: absolute;
        inset-block: 0;
        z-index: 3;
        width: 2px;
        pointer-events: none;
        background: var(--gw-table-resize-line-active, var(--gw-color-accent));
        translate: -1px 0;
      }

      .guide[hidden] {
        display: none;
      }

      .guide span {
        position: absolute;
        top: calc(
          var(
              --gw-table-header-height,
              max(2.5rem, var(--gw-target-min, 0px))
            ) +
            var(--gw-space-2)
        );
        left: 50%;
        padding: 0 var(--gw-space-2);
        font-size: var(--gw-font-size-xs);
        font-variant-numeric: tabular-nums;
        color: var(--gw-color-on-accent);
        white-space: nowrap;
        background: var(--gw-table-resize-line-active, var(--gw-color-accent));
        border-radius: var(--gw-radius-pill, 999px);
        translate: -50% 0;
      }

      .resize-menu-actions {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
      }

      .resize-menu-group {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
      }

      .resize-menu-actions gw-button {
        justify-content: start;
      }

      /* The quiet border all but disappears on the menu's raised surface in
         dark mode */
      .resize-menu-actions gw-divider {
        --gw-divider-color: var(--gw-color-border-normal);
      }

      @media (forced-colors: active) {
        .resize-handle::after {
          background: GrayText;
        }

        .resize-handle:hover::after,
        .resize-handle:focus-visible::after,
        .resize-handle.resizing::after,
        .guide,
        .guide span {
          forced-color-adjust: none;
          color: HighlightText;
          background: Highlight;
        }
      }

      /* With scroll-edges, the frame draws the table's surface and border,
         so the scroller can fade its content at an edge without fading them */
      :host([scroll-edges]) .frame {
        background: var(--gw-color-surface-raised);
        border-radius: var(--gw-radius-panel);
      }

      :host([scroll-edges]) .frame::after {
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        content: "";
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      :host([scroll-edges]) .scroller {
        border-color: transparent;
      }

      :host([scroll-edges]:state(more-start)) {
        --_gw-table-fade-start: var(--gw-table-edge-fade, 2rem);
      }

      :host([scroll-edges]:state(more-end)) {
        --_gw-table-fade-end: var(--gw-table-edge-fade, 2rem);
      }

      :host([scroll-edges]:state(overflowing)) .scroller {
        --_gw-table-mask:
          transparent 0, #000 var(--_gw-table-fade-start, 0px),
          #000 calc(100% - var(--_gw-table-fade-end, 0px)), transparent 100%;
        mask-image: linear-gradient(to right, var(--_gw-table-mask));
      }

      :host([scroll-edges]:state(overflowing):dir(rtl)) .scroller {
        mask-image: linear-gradient(to left, var(--_gw-table-mask));
      }

      :host(:state(dragging)) thead,
      :host(:state(dragging)) thead * {
        cursor: grabbing;
      }

      /* A ‹ or › button over each end of the heading row */
      .scroll-button {
        --gw-button-scale: var(--gw-table-scroll-button-scale, 0.8);
        position: absolute;
        z-index: 3;
        inset-block-start: calc(
          var(
              --_gw-table-head,
              var(
                --gw-table-header-height,
                max(2.5rem, var(--gw-target-min, 0px))
              )
            ) /
            2
        );
        translate: 0 -50%;
        opacity: 1;
        transition:
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete;
      }

      /* Keep the buttons in the Tab order when the pointer leaves. */
      .frame:not(:hover) .scroll-button:not(.keyboard-focus) {
        opacity: 0;
      }

      .scroll-button[hidden] {
        display: none;
        opacity: 0;
      }

      @starting-style {
        .scroll-button {
          opacity: 0;
        }
      }

      .scroll-start {
        inset-inline-start: calc(
          var(--_gw-table-pinned, 0px) + var(--gw-space-1)
        );
      }

      .scroll-end {
        inset-inline-end: var(--gw-space-1);
      }

      :host(:not([scroll-edges])) .scroll-button,
      :host([no-scroll-buttons]) .scroll-button {
        display: none;
      }

      @media not ((hover: hover) and (pointer: fine)) {
        .scroll-button {
          display: none;
        }
      }

      /* Where the buttons show, they and the fade stand in for the sideways
         scrollbar. A contained table keeps Firefox's own scrollbar, which
         also scrolls it down */
      @media (hover: hover) and (pointer: fine) {
        :host([scroll-edges]:not([no-scroll-buttons]))
          .scroller::-webkit-scrollbar:horizontal {
          height: 0;
        }

        @supports not selector(::-webkit-scrollbar) {
          :host([scroll-edges]:not([no-scroll-buttons], [contained]))
            .scroller {
            scrollbar-width: none;
          }
        }
      }
    `,
  ];

  declare label: string;
  declare sort: string;
  declare descending: boolean;
  declare query: string;
  declare group: string;
  declare groupsCollapsed: boolean;
  declare toggledGroups: readonly string[];
  declare contained: boolean;
  declare storageKey: string;
  declare search: "auto" | "always" | "never";
  declare searchFrom: number;
  declare searchLabel: string;
  declare rowKey: string;
  declare emptyLabel: string;
  declare noMatchLabel: string;
  declare columns: readonly TableColumn[];
  declare rows: readonly TableRow[];
  declare more: boolean;
  declare moreRows: number;
  declare moreMargin: number;
  declare resizable: boolean;
  declare columnWidths: TableColumnWidths;
  declare scrollEdges: boolean;
  declare noScrollButtons: boolean;
  declare scrollLeftLabel: string | undefined;
  declare scrollRightLabel: string | undefined;
  declare resizeLabel: string;
  declare widerLabel: string;
  declare narrowerLabel: string;
  declare fitLabel: string;
  declare resetWidthLabel: string;

  declare resetAllLabel: string;

  /** The search field, a `gw-input`, so it looks and sizes as every field does. */
  readonly #search = h("gw-input", {
    type: "search",
    class: "search",
    part: "search",
    "label-hidden": true,
    icon: searchIcon,
  });

  readonly #toolbar: HTMLDivElement = h(
    "div",
    { class: "toolbar", part: "toolbar" },
    this.#search,
    h("slot", { name: "toolbar" }),
  );

  readonly #head = h("thead");

  readonly #body = h("tbody");

  /** One `col` for each column drawn, carrying the widths someone set. */
  readonly #cols = h("colgroup");

  readonly #table = h(
    "table",
    { part: "table" },
    this.#cols,
    this.#head,
    this.#body,
  );

  readonly #internals = this.attachInternals();

  /**
   * Rules for the columns given a width: their cells take the `col`'s width
   * rather than their content's, and cut off what doesn't fit. By position,
   * so the rows already drawn follow without being drawn again.
   */
  readonly #sized = new CSSStyleSheet();

  /** Each drawn column's heading cell, by column id. */
  #headCells = new Map<string, HTMLTableCellElement>();

  #pinnedHeads: HTMLTableCellElement[] = [];
  #pinnedWidth = 0;

  /** The width a column is being dragged to, until the drag ends. */
  #live: { readonly id: string; readonly width: number } | undefined;

  /** The drag of a resize handle under way. */
  #resize: Resize | undefined;

  /** The column the resize menu is open for. */
  #menuColumn: TableColumn | undefined;

  readonly #guideWidth = h("span", { part: "resize-width" });

  readonly #guide: HTMLDivElement = h(
    "div",
    {
      class: "guide",
      part: "resize-guide",
      hidden: true,
      "aria-hidden": "true",
    },
    this.#guideWidth,
  );

  readonly #wider = this.#menuButton("resize-wider", widerIcon);

  readonly #narrower = this.#menuButton("resize-narrower", narrowerIcon);

  readonly #fit = this.#menuButton("resize-fit", fitIcon);

  readonly #reset = this.#menuButton("resize-reset", resetIcon);

  readonly #resetAll = this.#menuButton("resize-reset-all", resetAllIcon);

  readonly #menu: GwPopover = h(
    "gw-popover",
    { part: "resize-menu", fit: true },
    h(
      "div",
      { class: "resize-menu-actions" },
      h(
        "div",
        { class: "resize-menu-group" },
        this.#wider,
        this.#narrower,
        this.#fit,
      ),
      h("gw-divider", { part: "resize-divider" }),
      h("div", { class: "resize-menu-group" }, this.#reset, this.#resetAll),
    ),
  );

  /** Watches what's scrolled out of view sideways, for `scroll-edges`. */
  #edges: ScrollButtons | undefined;

  readonly #scrollStart = this.#scrollButton("start");

  readonly #scrollEnd = this.#scrollButton("end");

  readonly #none = h("div", { class: "none", part: "none" });

  readonly #scroller: HTMLDivElement = h(
    "div",
    { class: "scroller" },
    this.#table,
    this.#none,
  );

  /**
   * The group headings and sorted, searched rows the body draws, rebuilt
   * only when what they depend on changes.
   */
  #shown: readonly Shown[] = [];

  /** For each shown row, the index of the group heading it falls under, or -1. */
  #headingOf: readonly number[] = [];

  /** How many rows there are after the search, without the headings. */
  #matched = 0;

  /**
   * How tall a row and a group's heading were when last measured, which the
   * rows not yet drawn are taken to be, so the scroll's length holds as they
   * come into view.
   */
  #typical = { row: 41, group: 41 };

  /** The rows standing in for those still to load, with `more`. */
  #skeletons: HTMLTableRowElement[] = [];

  /** Watches for the skeleton rows coming near view. */
  #nearEnd: IntersectionObserver | undefined;

  /** Whether `more` has fired for these rows. */
  #asked = false;

  /** A contained table's scrollbar thumb, drawn over the rows. */
  readonly #thumb: HTMLDivElement = h("div", {
    class: "thumb",
    part: "scrollbar-thumb",
    "aria-hidden": "true",
    hidden: true,
  });

  readonly #frame: HTMLDivElement = h(
    "div",
    { class: "frame" },
    this.#scrollStart,
    this.#scroller,
    this.#scrollEnd,
    this.#thumb,
    this.#guide,
  );

  /** How far a pixel of thumb drag scrolls the frame, as last placed. */
  #thumbRatio = 1;

  /** The windowed body's last scrollMargin, to redraw when a fold opens around it. */
  #bodyMargin: number | undefined;

  /** The frame booked to redraw after the table moves on the page. */
  #reflow = 0;

  /**
   * Keeps the header's height for what's pinned under it, and the thumb in
   * step with the frame's and the table's size.
   */
  readonly #sizes = new ResizeObserver(() => {
    this.#placePins();
    // On the frame, so the scroll buttons over the heading row read it too
    this.#frame.style.setProperty(
      "--_gw-table-head",
      `${this.#head.getBoundingClientRect().height}px`,
    );
    this.#placeThumb();

    if (this.resizable) this.#labelHandles();

    // A non-contained table inside a fold, or shifted by content above it,
    // needs a fresh scrollMargin even when the window didn't scroll
    if (
      !this.contained &&
      this.#shown.length > 0 &&
      this.#reflow === 0 &&
      (this.#bodyMargin === undefined ||
        Math.abs(this.#bodyOffset() - this.#bodyMargin) > 1)
    ) {
      this.#reflow = requestAnimationFrame(() => {
        this.#reflow = 0;
        this.requestUpdate("window");
      });
    }
  });

  /** Use the widths the browser gave the columns, including any spare space. */
  #placePins() {
    if (!this.#pinnedHeads.length && !this.#pinnedWidth) return;

    const view = this.#scroller.clientWidth;

    const widths = this.#pinnedHeads.map(
      (head) => head.getBoundingClientRect().width,
    );

    let start = 0;

    for (const [index, width] of widths.entries()) {
      this.#frame.style.setProperty(`--_gw-table-pin-${index}`, `${start}px`);
      start += width;
    }

    // Leave room to use both scroll buttons and reach the columns between them.
    this.#pinnedWidth = view - start >= 96 ? start : 0;
    this.#frame.classList.toggle("pinning", this.#pinnedWidth > 0);
    this.#frame.style.setProperty("--_gw-table-view", `${view}px`);
    this.#frame.style.setProperty(
      "--_gw-table-pinned",
      `${this.#pinnedWidth}px`,
    );
  }

  /**
   * Sizes the thumb to the share of the rows in view and moves it with the
   * scroll, along a track that starts under the header and, when grouped,
   * the pinned group heading.
   */
  #placeThumb() {
    const scroller = this.#scroller;
    const scrollable = scroller.scrollHeight - scroller.clientHeight;

    if (!this.contained || scrollable < 1) {
      this.#thumb.hidden = true;

      return;
    }

    const inset = 2;

    const start =
      this.#head.getBoundingClientRect().height +
      (this.#headingOf[0] === 0 ? this.#typical.group : 0);

    const track = scroller.clientHeight - start - inset * 2;

    const size = Math.max(
      24,
      (track * scroller.clientHeight) / scroller.scrollHeight,
    );

    this.#thumbRatio = scrollable / Math.max(1, track - size);
    this.#thumb.hidden = track <= size;
    this.#thumb.style.height = `${size}px`;
    this.#thumb.style.top = `${
      scroller.offsetTop +
      scroller.clientTop +
      start +
      inset +
      (scroller.scrollTop / scrollable) * (track - size)
    }px`;
  }

  /** Scrolls the frame as the thumb is dragged. */
  #dragThumb(event: PointerEvent) {
    event.preventDefault();

    const thumb = this.#thumb;
    const from = event.clientY;
    const top = this.#scroller.scrollTop;
    const ratio = this.#thumbRatio;

    const move = (moved: PointerEvent) => {
      this.#scroller.scrollTop = top + (moved.clientY - from) * ratio;
    };

    const end = () => {
      thumb.classList.remove("dragging");
      thumb.removeEventListener("pointermove", move);
      thumb.removeEventListener("pointerup", end);
      thumb.removeEventListener("pointercancel", end);
    };

    thumb.setPointerCapture(event.pointerId);
    thumb.classList.add("dragging");
    thumb.addEventListener("pointermove", move);
    thumb.addEventListener("pointerup", end);
    thumb.addEventListener("pointercancel", end);
  }

  /**
   * Each shown row's element, kept while it stands so scrolling moves rows
   * rather than building them again.
   */
  #drawnRows = new WeakMap<Shown, HTMLTableRowElement>();

  readonly #beforeCell = h("td");

  readonly #before = h(
    "tr",
    { class: "spacer", "aria-hidden": "true" },
    this.#beforeCell,
  );

  readonly #gapCell = h("td");

  /** Between a pinned group heading and the rows in view below it. */
  readonly #gap = h(
    "tr",
    { class: "spacer", "aria-hidden": "true" },
    this.#gapCell,
  );

  readonly #afterCell = h("td");

  readonly #after = h(
    "tr",
    { class: "spacer", "aria-hidden": "true" },
    this.#afterCell,
  );

  /** The frame booked to measure the rows just drawn. */
  #measuring = 0;

  /** Draws the rows on screen as the page scrolls. */
  readonly #windowed = new Virtualizer<Window, HTMLTableRowElement>({
    count: 0,
    getScrollElement: () => window,
    estimateSize: (index) => this.#estimate(index),
    overscan: 10,
    observeElementRect: observeWindowRect,
    observeElementOffset: observeWindowOffset,
    scrollToFn: windowScroll,
    initialOffset: () => window.scrollY,
    onChange: () => this.requestUpdate("window"),
  });

  /** Draws the rows in view as a `contained` table's own frame scrolls. */
  readonly #framed = new Virtualizer<HTMLDivElement, HTMLTableRowElement>({
    count: 0,
    getScrollElement: () => this.#scroller,
    estimateSize: (index) => this.#estimate(index),
    overscan: 10,
    observeElementRect,
    observeElementOffset,
    scrollToFn: elementScroll,
    initialOffset: () => this.#scroller.scrollTop,
    onChange: () => this.requestUpdate("window"),
  });

  #cleanup: () => void = () => {};

  /** Whether the frame's virtualizer is the one mounted, once connected. */
  #mounted: boolean | undefined;

  constructor() {
    super();
    this.label = "";
    this.sort = "";
    this.descending = false;
    this.query = "";
    this.group = "";
    this.groupsCollapsed = false;
    this.toggledGroups = [];
    this.contained = false;
    this.storageKey = "";
    this.search = "auto";
    this.searchFrom = searchFrom;
    this.searchLabel = "Search";
    this.rowKey = "";
    this.emptyLabel = "Nothing to show";
    this.noMatchLabel = "No rows match the search";
    this.columns = [];
    this.rows = [];
    this.more = false;
    this.moreRows = 3;
    this.moreMargin = 400;
    this.resizable = false;
    this.columnWidths = {};
    this.scrollEdges = false;
    this.noScrollButtons = false;
    this.scrollLeftLabel = undefined;
    this.scrollRightLabel = undefined;
    this.resizeLabel = "Resize {column}";
    this.widerLabel = "Wider";
    this.narrowerLabel = "Narrower";
    this.fitLabel = "Fit to content";
    this.resetWidthLabel = "Reset width";
    this.resetAllLabel = "Reset all widths";
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#mount();
    this.#sizes.observe(this.#head);
    this.#sizes.observe(this.#scroller);
    this.#sizes.observe(this.#table);

    for (const head of this.#pinnedHeads) this.#sizes.observe(head);

    this.#watchEnd();
    this.#watchEdges();
  }

  override disconnectedCallback() {
    cancelAnimationFrame(this.#reflow);
    this.#reflow = 0;
    this.#unmount();
    this.#sizes.disconnect();
    this.#nearEnd?.disconnect();
    this.#nearEnd = undefined;
    this.#stopEdges();
    super.disconnectedCallback();
  }

  #setState(name: string, on: boolean) {
    if (on) this.#internals.states.add(name);
    else this.#internals.states.delete(name);
  }

  /**
   * Watches what's out of view for the pinned divider and `scroll-edges`.
   */
  #watchEdges() {
    this.#stopEdges();

    if ((!this.scrollEdges && !this.#pinnedHeads.length) || !this.isConnected)
      return;

    this.#labelScrollButtons();
    this.#edges = scrollButtons(this.#scroller, {
      start: this.#scrollStart,
      end: this.#scrollEnd,
      items: () => [this.#table],
      step: (scroller) => (scroller.clientWidth - this.#pinnedWidth) * 0.85,
      onChange: (edges) => {
        // The page's direction can change while it's open, so the buttons
        // follow it whenever they might show
        this.#labelScrollButtons();
        this.#setState("overflowing", edges.overflowing);
        this.#setState("more-start", edges.moreStart);
        this.#setState("more-end", edges.moreEnd);
      },
    });
  }

  #scrollButton(side: "start" | "end") {
    const button = h("gw-button", {
      class: `scroll-button scroll-${side}`,
      part: `scroll-button scroll-${side}`,
      variant: "neutral",
      appearance: "filled",
      labels: "hide",
      hidden: true,
    });

    // Only the native button inside gw-button matches :focus-visible.
    button.addEventListener("focusin", (event) => {
      const focused = event.composedPath()[0];

      button.classList.toggle(
        "keyboard-focus",
        focused instanceof Element && focused.matches(":focus-visible"),
      );
    });
    button.addEventListener("focusout", () =>
      button.classList.remove("keyboard-focus"),
    );

    return button;
  }

  #labelScrollButtons() {
    labelScrollButtons(this, this.#scrollStart, this.#scrollEnd, {
      left: this.scrollLeftLabel,
      right: this.scrollRightLabel,
    });
  }

  #stopEdges() {
    this.#edges?.stop();
    this.#edges = undefined;
    this.#scrollStart.hidden = true;
    this.#scrollEnd.hidden = true;

    for (const name of ["overflowing", "more-start", "more-end"])
      this.#setState(name, false);
  }

  /** What a row not yet drawn is taken to measure, from those last drawn. */
  #estimate(index: number) {
    return this.#shown[index]?.kind === "group"
      ? this.#typical.group
      : this.#typical.row;
  }

  /**
   * The rows to draw: those in view, and in a contained table the heading of
   * the group the first of them falls under, so it can stay pinned.
   */
  #pinned(range: Range) {
    const indexes = defaultRangeExtractor(range);
    const heading = this.#headingOf[range.startIndex] ?? -1;

    if (!this.contained || heading === -1 || indexes.includes(heading)) {
      return indexes;
    }

    return [heading, ...indexes];
  }

  /**
   * Watches the skeleton rows, against the frame a contained table scrolls
   * in or the window, to fire `more` as they come near. Watching them again
   * reports where they are now, so a page too short to fill the view asks
   * for the next at once.
   */
  #watchEnd() {
    this.#nearEnd?.disconnect();
    this.#nearEnd = undefined;

    const [first] = this.#skeletons;

    if (!this.isConnected || !this.more || first === undefined) return;

    this.#nearEnd = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;

        if (!this.more || this.#asked) return;

        this.#asked = true;
        setAttribute(this.#table, "aria-busy", "true");
        this.dispatchEvent(
          new Event("more", { bubbles: true, composed: true }),
        );
      },
      {
        root: this.contained ? this.#scroller : null,
        rootMargin: `0px 0px ${Math.max(0, this.moreMargin)}px 0px`,
      },
    );

    this.#nearEnd.observe(first);
  }

  /** The skeleton rows for the rows still to load, a cell for each column. */
  #renderSkeletons() {
    const drawn = this.#drawn();

    this.#skeletons = this.more
      ? Array.from({ length: Math.max(1, this.moreRows || 1) }, () =>
          h(
            "tr",
            { class: "skeleton", part: "skeleton-row", "aria-hidden": "true" },
            ...drawn.map((column) =>
              h(
                "td",
                {
                  class: cellClass(column),
                },
                h("gw-skeleton-text", { part: "skeleton" }),
              ),
            ),
          ),
        )
      : [];
  }

  /** Mounts the virtualizer for how it scrolls, swapping out the other. */
  #mount() {
    if (this.#mounted === this.contained) return;

    this.#unmount();

    if (this.contained) {
      this.#cleanup = this.#framed._didMount();
      this.#framed._willUpdate();
    } else {
      this.#cleanup = this.#windowed._didMount();
      this.#windowed._willUpdate();
    }

    this.#mounted = this.contained;
  }

  #unmount() {
    this.#cleanup();
    this.#cleanup = () => {};

    this.#mounted = undefined;
  }

  /** Fires `change`, and keeps what changed under `storage-key`. */
  #change(part: Kept) {
    if (this.storageKey !== "") keep(this.storageKey, part);

    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  /**
   * Puts back what was kept under `storage-key`, checked against what each
   * part can be, since anyone can edit what's kept.
   */
  #restore() {
    const kept = keptAt(this.storageKey);

    if (kept === undefined) return;

    const { sort, descending, query, toggledGroups, columnWidths } = kept;

    if (isText(sort)) this.sort = sort;

    if (descending === true || descending === false) {
      this.descending = descending;
    }

    if (isText(query)) this.query = query;

    this.toggledGroups = textsOf(toggledGroups) ?? this.toggledGroups;
    this.columnWidths = sizesOf(columnWidths) ?? this.columnWidths;
  }

  /** A cell's value: its column's `value`, or the row's property by the column's id. */
  #valueOf(column: TableColumn, row: TableRow) {
    return column.value === undefined ? row[column.id] : column.value(row);
  }

  /** What identifies a row, so it keeps its place across updates. */
  #keyOf(row: TableRow, index: number) {
    return this.rowKey === "" ? String(index) : String(row[this.rowKey]);
  }

  /** Warns when a column is missing `id` or `header`, which otherwise draws blank cells. */
  #warnColumns() {
    for (const [index, column] of this.columns.entries()) {
      if (
        !(column instanceof Object) ||
        !isText(column.id) ||
        column.id === "" ||
        !isText(column.header)
      ) {
        const keys =
          column instanceof Object
            ? Object.keys(column).join(", ") || "none"
            : "not an object";

        const name =
          this.label === "" ? "<gw-table>" : `<gw-table label="${this.label}">`;

        console.warn(
          `${name}: column ${index} needs a non-empty string "id" and a string "header" (got keys: ${keys}).`,
        );

        return;
      }
    }
  }

  /** Sorts, searches and groups the rows through TanStack Table. */
  #process() {
    const grouping = this.columns.find((column) => column.id === this.group);
    const helper = createColumnHelper<typeof features, TableRow>();

    const columns = helper.columns(
      this.columns.map((column) =>
        helper.accessor((row) => this.#valueOf(column, row) ?? "", {
          id: column.id,
          header: column.header,
          enableSorting: column.sortable !== false,
          enableGlobalFilter: column.searchable !== false,
          sortFn: column.numeric ? "basic" : "alphanumeric",
        }),
      ),
    );

    const table = constructTable({
      features,
      columns,
      data: [...this.rows],
      getRowId: (row, index) => this.#keyOf(row, index),
      globalFilterFn: "includesString",
      getColumnCanGlobalFilter: (column) =>
        this.columns.find((entry) => entry.id === column.id)?.searchable !==
        false,
      enableSortingRemoval: false,
      groupedColumnMode: false,
      initialState: {
        sorting:
          this.sort === "" ? [] : [{ id: this.sort, desc: this.descending }],
        globalFilter: this.query,
        grouping: grouping === undefined ? [] : [grouping.id],
      },
    });

    this.#matched = table.getFilteredRowModel().rows.length;

    // Each group's heading, then its rows unless it's folded away
    this.#shown = table.getRowModel().rows.flatMap((row): Shown[] => {
      if (!row.getIsGrouped()) {
        return [{ kind: "row", key: row.id, row: row.original }];
      }

      // Through the column, as it was grouped, since a column's `value` can
      // work it out from more than the row's property by its id
      const value =
        grouping === undefined
          ? undefined
          : this.#valueOf(grouping, row.original);

      const name = String(value ?? "");

      const expanded =
        this.toggledGroups.includes(name) === this.groupsCollapsed;

      const heading: Shown = {
        kind: "group",
        key: row.id,
        value: name,
        label: grouping?.groupLabel?.(value) ?? name,
        count: row.subRows.length,
        expanded,
      };

      if (!expanded) return [heading];

      return [
        heading,
        ...row.subRows.map((sub): Shown => ({
          kind: "row",
          key: sub.id,
          row: sub.original,
        })),
      ];
    });

    let heading = -1;

    this.#headingOf = this.#shown.map((shown, index) => {
      if (shown.kind === "group") heading = index;

      return heading;
    });
  }

  #toggleGroup(value: string) {
    this.toggledGroups = this.toggledGroups.includes(value)
      ? this.toggledGroups.filter((each) => each !== value)
      : [...this.toggledGroups, value];

    this.#change({ toggledGroups: this.toggledGroups });
  }

  #sortBy(column: TableColumn) {
    if (this.sort === column.id) {
      this.descending = !this.descending;
    } else {
      this.sort = column.id;
      this.descending = Boolean(column.numeric);
    }

    this.#change({ sort: this.sort, descending: this.descending });
  }

  /** Leave out the grouping column and keep the same order within each set. */
  #drawn() {
    const drawn = this.columns.filter((column) => column.id !== this.group);

    if (!drawn.some((column) => column.pinned)) return drawn;

    return [
      ...drawn.filter((column) => column.pinned),
      ...drawn.filter((column) => !column.pinned),
    ];
  }

  #renderHead() {
    const drawn = this.#drawn();

    for (const head of this.#pinnedHeads) this.#sizes.unobserve(head);
    this.#pinnedHeads = [];
    this.#headCells = new Map();
    this.#cols.replaceChildren(...drawn.map(() => h("col")));
    this.#head.replaceChildren(
      h(
        "tr",
        {},
        ...drawn.map((column) => {
          const sorted = this.sort === column.id;

          const th = h("th", {
            class: cellClass(column),
            part: "header",
            "aria-sort": sorted
              ? this.descending
                ? "descending"
                : "ascending"
              : null,
          });

          const label = h("span", { class: "label" }, column.header);

          this.#headCells.set(column.id, th);

          if (column.pinned) {
            this.#pinnedHeads.push(th);
            this.#sizes.observe(th);
          }

          if (column.sortable === false) {
            th.append(label);
          } else {
            const button = h("button", { type: "button", part: "sort" }, label);

            if (sorted)
              button.append(
                createIcon(this.descending ? downIcon : upIcon, {
                  part: "sort-icon",
                }),
              );

            button.addEventListener("click", () => this.#sortBy(column));
            th.append(button);
          }

          if (this.resizable && column.resizable !== false)
            th.append(this.#resizeHandle(column));

          return th;
        }),
      ),
    );
  }

  /** A column's resize handle: a separator the pointer and keyboard move. */
  #resizeHandle(column: TableColumn) {
    const handle = h("div", {
      class: "resize-handle",
      part: "resize-handle",
      role: "separator",
      tabindex: 0,
      "aria-orientation": "vertical",
      "aria-label": this.resizeLabel.replaceAll("{column}", column.header),
      "aria-valuemax": widestColumn,
    });

    handle.addEventListener("pointerdown", (event) =>
      this.#pressHandle(event, column, handle),
    );
    handle.addEventListener("pointermove", (event) => this.#dragHandle(event));
    handle.addEventListener("pointerup", (event) => this.#releaseHandle(event));
    handle.addEventListener("pointercancel", () => this.#endResize());
    handle.addEventListener("click", () => this.#clickHandle());
    handle.addEventListener("dblclick", () => {
      clearTimeout(this.#pendingMenu);
      this.#setWidth(column, this.#fitWidth(column));
    });
    handle.addEventListener("keydown", (event) =>
      this.#handleKey(event, column, handle),
    );
    handle.addEventListener("blur", () => {
      if (this.#resize === undefined) this.#guide.hidden = true;
    });

    return handle;
  }

  /** The widths in effect: those set, and the one being dragged. */
  #widths(): TableColumnWidths {
    const live = this.#live;

    return live === undefined
      ? this.columnWidths
      : { ...this.columnWidths, [live.id]: live.width };
  }

  /**
   * Sets each drawn column's `col` to its width, and the rules that let the
   * cells of the columns given one take it rather than their content's.
   */
  #applyWidths() {
    const widths: TableColumnWidths = this.resizable ? this.#widths() : {};
    const rules: string[] = [];

    for (const [index, column] of this.#drawn().entries()) {
      const col = this.#cols.children[index];
      const set = widths[column.id];
      const nth = `:nth-child(${index + 1})`;

      if (column.pinned) {
        rules.push(
          `.pinned${nth} { --_gw-table-offset: var(--_gw-table-pin-${index}); }`,
        );
      }

      // A number's cells end where its heading does, clear of the handle
      if (this.resizable && column.numeric && column.resizable !== false) {
        rules.push(
          `tbody tr:not(.group, .spacer) > td${nth} { padding-inline-end: max(var(--gw-space-3, 0px), var(--gw-table-resize-handle-size, 1.5rem)); }`,
        );
      }

      // Never under its heading, even kept from before a wider font
      const width =
        set === undefined ? undefined : Math.max(set, this.#minWidth(column));

      if (col instanceof HTMLElement)
        col.style.width = width === undefined ? "" : `${width}px`;

      if (width === undefined) continue;

      const cells = `tbody tr:not(.group, .spacer) > td${nth}`;

      // The heading holds the column's width. Clip inside a pinned cell so
      // the fade can extend past its edge.
      rules.push(
        `thead th${nth} { max-width: 0; min-width: ${width}px; }`,
        `${cells} { width: auto; max-width: 0; }`,
        `${cells}${column.pinned ? " > .pinned-content" : ""} { overflow: hidden; text-overflow: ellipsis; }`,
      );
    }

    this.#sized.replaceSync(
      `@layer ${componentsLayer} {\n${rules.join("\n")}\n}`,
    );
    this.#placePins();
    this.#labelHandles();
  }

  /** Each handle's value: its column's width now, and the least it can be. */
  #labelHandles() {
    for (const column of this.#drawn()) {
      const handle = this.#headCells
        .get(column.id)
        ?.querySelector(".resize-handle");

      if (!(handle instanceof HTMLElement)) continue;

      setAttribute(handle, "aria-valuenow", Math.round(this.#widthOf(column)));
      setAttribute(handle, "aria-valuemin", this.#minWidth(column));
    }
  }

  /** A column's width as drawn. */
  #widthOf(column: TableColumn) {
    return this.#headCells.get(column.id)?.getBoundingClientRect().width ?? 0;
  }

  /** The room the sort arrow and its gap take, measured once it draws. */
  #arrow: number | undefined;

  #arrowRoom(th: HTMLTableCellElement) {
    const button = th.querySelector("button");

    if (button === null) return 0;

    if (this.#arrow === undefined) {
      const probe = createIcon(upIcon, {});

      button.append(probe);

      const size = probe.getBoundingClientRect().width;
      const gap = Number.parseFloat(getComputedStyle(button).columnGap) || 0;

      probe.remove();

      // Not before it's laid out, when everything measures 0
      if (size > 0) this.#arrow = size + gap;

      return size + gap;
    }

    return this.#arrow;
  }

  /**
   * The narrowest a column goes: its whole heading with room for the sort
   * arrow, the cell's padding, and its resize handle at the end, measured as
   * drawn, so a theme's font and size count.
   */
  #minWidth(column: TableColumn) {
    const th = this.#headCells.get(column.id);
    const label = th?.querySelector(".label");

    if (th === undefined || label === null || label === undefined) return 0;

    const style = getComputedStyle(th);
    const handle = th.querySelector(".resize-handle");

    const end = Math.max(
      Number.parseFloat(style.paddingInlineEnd) || 0,
      handle instanceof HTMLElement ? handle.getBoundingClientRect().width : 0,
    );

    return Math.ceil(
      (Number.parseFloat(style.paddingInlineStart) || 0) +
        textWidth(label) +
        this.#arrowRoom(th) +
        end,
    );
  }

  #clamp(column: TableColumn, width: number) {
    return Math.round(
      Math.min(widestColumn, Math.max(this.#minWidth(column), width)),
    );
  }

  /**
   * The widest the column's drawn cells or its heading need. Only the rows
   * drawn are measured, those in view and just past them.
   */
  #fitWidth(column: TableColumn) {
    const index = this.#drawn().indexOf(column);
    let widest = 0;

    for (const row of this.#body.querySelectorAll("tr[part=row]")) {
      const cell = row.children[index];

      if (!(cell instanceof HTMLElement)) continue;

      const style = getComputedStyle(cell);

      widest = Math.max(
        widest,
        textWidth(cell) +
          (Number.parseFloat(style.paddingInlineStart) || 0) +
          (Number.parseFloat(style.paddingInlineEnd) || 0),
      );
    }

    return Math.ceil(widest);
  }

  /**
   * Sets a column's width, kept to its heading and the widest allowed, or
   * clears it with `undefined`, and tells the page.
   */
  #setWidth(column: TableColumn, width: number | undefined) {
    const others = Object.fromEntries(
      Object.entries(this.columnWidths).filter(([id]) => id !== column.id),
    );

    this.columnWidths =
      width === undefined
        ? others
        : { ...others, [column.id]: this.#clamp(column, width) };

    this.#change({ columnWidths: this.columnWidths });
  }

  /** Clears every column's width, so all go back to sizing to their content, and tells the page. */
  #resetWidths() {
    this.columnWidths = {};
    this.#change({ columnWidths: this.columnWidths });
  }

  /** A press on a handle: a drag once it moves, else the menu. */
  #pressHandle(event: PointerEvent, column: TableColumn, handle: HTMLElement) {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    // No text selection, no scroll under a finger, and no drag of the row
    event.preventDefault();
    event.stopPropagation();
    this.#pressed = undefined;
    handle.setPointerCapture(event.pointerId);
    window.addEventListener("keydown", this.#escapeResize);

    this.#resize = {
      column,
      handle,
      pointer: event.pointerId,
      x: event.clientX,
      width: this.#widthOf(column),
      rtl: getComputedStyle(handle).direction === "rtl",
      moved: false,
    };
  }

  #dragHandle(event: PointerEvent) {
    const resize = this.#resize;

    if (resize === undefined || event.pointerId !== resize.pointer) return;

    // Right to left, the column's end edge is its left one
    const moved = (event.clientX - resize.x) * (resize.rtl ? -1 : 1);

    if (!resize.moved) {
      if (Math.abs(moved) < resizeSlop) return;

      resize.moved = true;
      resize.handle.classList.add("resizing");
      this.#frame.classList.add("resizing");
    }

    this.#live = {
      id: resize.column.id,
      width: this.#clamp(resize.column, resize.width + moved),
    };
    this.#applyWidths();
    this.#showGuide(resize.column);
  }

  #releaseHandle(event: PointerEvent) {
    const resize = this.#resize;

    if (resize === undefined || event.pointerId !== resize.pointer) return;

    const width = this.#live?.width;

    this.#endResize();

    if (resize.moved) {
      if (width !== undefined) this.#setWidth(resize.column, width);

      return;
    }

    // The menu opens on the click this release fires: opened now, a tap's
    // click would land on the menu's scrim and close it at once
    this.#pressed = { ...resize, mouse: event.pointerType === "mouse" };
  }

  /** A press on a handle that didn't drag, until its click opens the menu. */
  #pressed: (Resize & { readonly mouse: boolean }) | undefined;

  #clickHandle() {
    const pressed = this.#pressed;

    this.#pressed = undefined;

    if (pressed === undefined) return;

    const { column, handle } = pressed;

    // A mouse's second click might be a double click, which fits instead
    if (pressed.mouse) {
      clearTimeout(this.#pendingMenu);
      this.#pendingMenu = setTimeout(() => this.#openMenu(column, handle), 250);
    } else {
      this.#openMenu(column, handle);
    }
  }

  /** The menu a mouse press opens, held for a moment for a double click. */
  #pendingMenu: ReturnType<typeof setTimeout> | undefined;

  /** Ends a drag, putting the width back unless it's then set. */
  #endResize() {
    window.removeEventListener("keydown", this.#escapeResize);
    this.#resize?.handle.classList.remove("resizing");
    this.#frame.classList.remove("resizing");
    this.#resize = undefined;
    this.#live = undefined;
    this.#guide.hidden = true;
    this.#applyWidths();
  }

  /** Esc while dragging puts the column back as it was. */
  readonly #escapeResize = (event: KeyboardEvent) => {
    const resize = this.#resize;

    if (event.key !== "Escape" || resize === undefined) return;

    event.preventDefault();
    this.#endResize();

    if (resize.handle.hasPointerCapture(resize.pointer))
      resize.handle.releasePointerCapture(resize.pointer);
  };

  #handleKey(event: KeyboardEvent, column: TableColumn, handle: HTMLElement) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();

      const rtl = getComputedStyle(handle).direction === "rtl";
      const wider = (event.key === "ArrowRight") !== rtl;
      const step = event.shiftKey ? bigWidthStep : widthStep;

      this.#setWidth(column, this.#widthOf(column) + (wider ? step : -step));
      // Once the new width is drawn
      void this.updateComplete.then(() => this.#showGuide(column));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.#openMenu(column, handle);
    } else if (event.key === "Escape") {
      this.#guide.hidden = true;
    }
  }

  /** Shows the line through the rows at the column's end edge, with its width. */
  #showGuide(column: TableColumn) {
    const th = this.#headCells.get(column.id);

    if (th === undefined) return;

    const cell = th.getBoundingClientRect();
    const frame = this.#frame.getBoundingClientRect();

    const edge =
      getComputedStyle(th).direction === "rtl" ? cell.left : cell.right;

    this.#guide.style.left = `${Math.min(frame.width, Math.max(0, edge - frame.left))}px`;
    this.#guideWidth.textContent = String(Math.round(cell.width));
    this.#guide.hidden = false;
  }

  #menuButton(part: string, icon: string) {
    const button = h("gw-button", {
      part,
      icon,
      appearance: "plain",
      variant: "neutral",
    });

    button.addEventListener("click", () => this.#menuAction(part));

    return button;
  }

  /** Opens the resize menu beside a column's handle. */
  #openMenu(column: TableColumn, handle: HTMLElement) {
    this.#menuColumn = column;
    setAttribute(this.#menu, "heading", column.header);
    this.#wider.textContent = this.widerLabel;
    this.#narrower.textContent = this.narrowerLabel;
    this.#fit.textContent = this.fitLabel;
    this.#reset.textContent = this.resetWidthLabel;
    this.#resetAll.textContent = this.resetAllLabel;
    this.#menu.show(handle);
  }

  /** Wider and Narrower keep the menu open to press again; the rest close it. */
  #menuAction(part: string) {
    if (part === "resize-reset-all") {
      this.#resetWidths();
      this.#menu.close();

      return;
    }

    const column = this.#menuColumn;

    if (column === undefined) return;

    if (part === "resize-wider" || part === "resize-narrower") {
      const step = part === "resize-wider" ? menuStep : -menuStep;

      this.#setWidth(column, this.#widthOf(column) + step);

      return;
    }

    this.#setWidth(
      column,
      part === "resize-fit" ? this.#fitWidth(column) : undefined,
    );
    this.#menu.close();
  }

  /** A group's heading: a button that folds it, its name and a chip counting its rows. */
  #renderGroup(
    group: Extract<Shown, { readonly kind: "group" }>,
    index: number,
  ) {
    const count = h("gw-chip", { part: "group-count" }, String(group.count));

    const toggle = h(
      "button",
      {
        type: "button",
        class: "group-toggle",
        part: "group-toggle",
        "aria-expanded": String(group.expanded),
      },
      createIcon(chevronIcon, { part: "group-chevron" }),
      h("span", { part: "group-label" }, group.label),
      count,
    );

    toggle.addEventListener("click", () => this.#toggleGroup(group.value));

    return h(
      "tr",
      { class: "group", part: "group", "data-index": index },
      h("td", { colspan: this.#drawn().length }, toggle),
    );
  }

  /** Where the body starts, on the scale the virtualizer scrolls on. */
  #bodyOffset() {
    const top = this.#body.getBoundingClientRect().top;

    return this.contained
      ? top -
          this.#scroller.getBoundingClientRect().top +
          this.#scroller.scrollTop
      : top + window.scrollY;
  }

  #renderBody() {
    if (this.contained) this.#renderRows(this.#framed);
    else this.#renderRows(this.#windowed);
  }

  #renderRows<S extends Window | HTMLDivElement>(
    virtualizer: Virtualizer<S, HTMLTableRowElement>,
  ) {
    virtualizer.setOptions({
      ...virtualizer.options,
      count: this.#shown.length,
      getItemKey: (index) => this.#shown[index]?.key ?? index,
      // New each time, as the headings it reads change with the rows
      rangeExtractor: (range) => this.#pinned(range),
      scrollMargin: this.#bodyOffset(),
    });

    const items = virtualizer.getVirtualItems();
    const before = items[0]?.start ?? virtualizer.options.scrollMargin;
    const after = items.at(-1)?.end ?? before;
    const drawn = this.#drawn();

    // A pinned group heading can sit well above the rows in view, with the
    // rows between them left out
    const [first, second] = items;
    const gap = first && second ? Math.max(0, second.start - first.end) : 0;

    const rows = items.flatMap((item) => {
      const shown = this.#shown[item.index];

      if (shown === undefined) return [];

      const kept = this.#drawnRows.get(shown);

      if (kept !== undefined) return [kept];

      const row =
        shown.kind === "group"
          ? this.#renderGroup(shown, item.index)
          : this.#renderRow(shown.row, item.index, drawn);

      // A new row starts at the height its key last had, until it's measured:
      // what's in its cells can draw later, and until then the frame would
      // shrink and its scroll clamp, as new data rebuilds every row
      row.style.height = `${item.size}px`;
      row.dataset["key"] = `${shown.kind}:${shown.key}`;
      this.#drawnRows.set(shown, row);

      return [row];
    });

    const margin = virtualizer.options.scrollMargin;

    if (!this.contained) this.#bodyMargin = margin;

    this.#beforeCell.colSpan = drawn.length;
    this.#beforeCell.style.height = `${Math.max(0, before - margin)}px`;
    this.#gapCell.colSpan = drawn.length;
    this.#gapCell.style.height = `${gap}px`;
    this.#afterCell.colSpan = drawn.length;
    this.#afterCell.style.height = `${Math.max(0, virtualizer.getTotalSize() - (after - margin))}px`;

    const [head, ...rest] = rows;

    const next = [
      this.#before,
      ...(gap > 0 && head !== undefined ? [head, this.#gap, ...rest] : rows),
      this.#after,
      ...this.#skeletons,
    ];

    const wanted = new Set<Element>(next);

    // Only the rows coming into view or leaving it are added or taken off:
    // moving the rest too makes the browser style and lay them all out again,
    // which drops frames as it scrolls
    const leaving = [...this.#body.children].filter(
      (child) => !wanted.has(child),
    );

    for (const child of leaving) child.remove();

    let at = this.#body.firstElementChild;

    for (const row of next) {
      if (at === row) {
        at = row.nextElementSibling;
      } else {
        this.#body.insertBefore(row, at);
      }
    }

    // Measured a frame later, once what's in the rows has drawn: measured at
    // once, a new row is short, and the frame's scroll clamps to fit it
    cancelAnimationFrame(this.#measuring);
    this.#measuring = requestAnimationFrame(() => {
      for (const row of rows) row.style.removeProperty("height");

      const connected = rows.filter((row) => row.isConnected);

      // The rows not yet drawn are taken to be as tall as these, so the
      // scroll's length is near right before they come into view
      for (const kind of ["row", "group"] as const) {
        const heights = connected
          .filter(
            (row) => row.classList.contains("group") === (kind === "group"),
          )
          .map((row) => row.getBoundingClientRect().height)
          .filter((height) => height > 0);

        if (heights.length > 0) {
          this.#typical[kind] =
            heights.reduce((sum, height) => sum + height, 0) / heights.length;
        }
      }

      for (const row of connected) virtualizer.measureElement(row);

      this.#placeThumb();
    });

    virtualizer._willUpdate();
  }

  /** A row of cells, each its column's `cell` or its value as text. */
  #renderRow(row: TableRow, index: number, drawn: readonly TableColumn[]) {
    const tr = h("tr", { part: "row", "data-index": index });

    for (const column of drawn) {
      const cell =
        column.cell === undefined
          ? String(this.#valueOf(column, row) ?? "")
          : column.cell(row);

      tr.append(
        h(
          "td",
          {
            class: cellClass(column),
            part: "cell",
          },
          column.pinned
            ? h(
                "div",
                { class: "pinned-content", part: "pinned-content" },
                cell,
              )
            : cell,
        ),
      );
    }

    return tr;
  }

  protected override create(root: ShadowRoot) {
    this.#search.addEventListener("input", () => {
      this.query = this.#search.value;
      this.#change({ query: this.query });
    });
    this.#scroller.addEventListener("scroll", () => this.#placeThumb(), {
      passive: true,
    });
    this.#thumb.addEventListener("pointerdown", (event) =>
      this.#dragThumb(event),
    );
    this.#menu.addEventListener("close", () => {
      this.#menuColumn = undefined;
    });

    // With scroll-edges, a mouse drag on the heading row scrolls sideways,
    // but not one that starts on a resize handle, which resizes
    dragScroll(this.#head, this.#scroller, {
      canStart: (event) =>
        this.scrollEdges &&
        this.#internals.states.has("overflowing") &&
        !event
          .composedPath()
          .some(
            (target) =>
              target instanceof Element &&
              target.classList.contains("resize-handle"),
          ),
      onDragging: (dragging) => this.#setState("dragging", dragging),
    });

    root.adoptedStyleSheets = [...root.adoptedStyleSheets, this.#sized];
    root.append(this.#toolbar, this.#frame, this.#menu);
  }

  protected override update(changed: ReadonlySet<string>) {
    // Rows sorted, searched, folded or arriving slide to their new places;
    // a change of columns or grouping redraws the table, and scrolling only
    // brings rows into view
    const moved = ["rows", "sort", "descending", "query", "toggledGroups"].some(
      (name) => changed.has(name),
    );

    const slide = moved
      ? measureLayout(this.#body, {
          key: (row) => row.getAttribute("data-key"),
        })
      : undefined;

    const data = [
      "columns",
      "rows",
      "sort",
      "descending",
      "query",
      "group",
      "groupsCollapsed",
      "toggledGroups",
      "rowKey",
    ];

    // A new starting state starts every group from it again, unless the
    // groups toggled from it came with it
    if (changed.has("groupsCollapsed") && !changed.has("toggledGroups")) {
      this.toggledGroups = [];
    }

    // What was kept wins over how the page starts it
    if (changed.has("storageKey") && this.storageKey !== "") this.#restore();

    if (changed.has("contained") && this.isConnected) this.#mount();

    if (changed.has("columns")) this.#warnColumns();

    if (data.some((name) => changed.has(name))) this.#process();

    if (
      changed.has("columns") ||
      changed.has("sort") ||
      changed.has("descending") ||
      changed.has("group") ||
      changed.has("resizable") ||
      changed.has("resizeLabel")
    ) {
      this.#renderHead();
      this.#applyWidths();
    } else if (changed.has("columnWidths")) {
      this.#applyWidths();
    }

    if (
      changed.has("scrollEdges") ||
      changed.has("columns") ||
      changed.has("group")
    )
      this.#watchEdges();
    else if (changed.has("scrollLeftLabel") || changed.has("scrollRightLabel"))
      this.#labelScrollButtons();

    setAttribute(this.#table, "aria-label", this.label || null);

    if (this.#search.value !== this.query) this.#search.value = this.query;

    this.#search.label = this.searchLabel;
    this.#search.placeholder = this.searchLabel;
    this.#search.hidden =
      this.search === "never" ||
      (this.search !== "always" && this.rows.length < this.searchFrom);

    // Skeleton rows stand in for what's still to load, rather than saying
    // there's nothing
    this.#none.hidden = this.#matched > 0 || this.more;
    this.#none.textContent =
      this.rows.length === 0 ? this.emptyLabel : this.noMatchLabel;

    // New skeleton rows with each page, rather than the old ones pushed down
    // past the rows that took their place, which reads as a layout shift
    const skeletons = ["more", "moreRows", "columns", "group", "rows"].some(
      (name) => changed.has(name),
    );

    if (skeletons) this.#renderSkeletons();

    // New rows, or none left to load, answer what was asked
    if (changed.has("rows") || changed.has("more")) {
      this.#asked = false;
      setAttribute(this.#table, "aria-busy", null);
    }

    this.#renderBody();
    slide?.();

    if (
      skeletons ||
      changed.has("rows") ||
      changed.has("contained") ||
      changed.has("moreMargin")
    ) {
      this.#watchEnd();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-table": GwTable;
  }
}
