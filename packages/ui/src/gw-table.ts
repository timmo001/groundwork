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
import { defaultSheetBelow } from "./adaptive.js";
import { dragScroll } from "./drag-scroll.js";
import { GwElement, componentsLayer, css, h, setAttribute } from "./element.js";
import type {} from "./gw-button.js";
import type {} from "./gw-chip.js";
import type {} from "./gw-context-menu.js";
import type {
  FilterBarSet,
  FilterBarValues,
  GwFilterBar,
} from "./gw-filter-bar.js";
import type {} from "./gw-input.js";
import type {} from "./gw-mark.js";
import type { ResizeMenuItem } from "./gw-resize-handle.js";
import type {} from "./gw-skeleton.js";
import { dropMarks, keptMark } from "./kept-mark.js";
import { isText, keep, keptAt, listsOf, sizesOf, textsOf } from "./kept.js";
import { deepFocus, arrowOwners, typingTargets } from "./keys.js";
import type { MarkData } from "./mark.js";
import { menuMoreIcon, type MenuItem } from "./menu.js";
import { measureLayout } from "./motion.js";
import { on } from "./on.js";
import { pressedBelow } from "./pressed.js";
import {
  labelScrollButtons,
  type ScrollButtons,
  scrollButtons,
} from "./scroll-buttons.js";
import { scrollbarValues } from "./scrollbars.js";
import { base, createIcon, targetArea } from "./styles.js";
import { barSets, readFilter, splitRows, takesOne } from "./table-filters.js";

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
  /**
   * What the cell shows, such as a link or a badge. Defaults to `value` as
   * text. It's asked again whenever the rows are set, with what it returned
   * last time for the row: return that same node, updated or not, and it's
   * left where it is, so a switch keeps its focus and an open popover stays
   * open. A different node replaces it. Set `row-key`, or what it's given is
   * whatever was at the row's position.
   */
  readonly cell?: (row: T, shown?: Node | string) => Node | string;
  /** Whether a header press sorts by it. Defaults to `true`. */
  readonly sortable?: boolean;
  /** Whether search matches it. Defaults to `true`. */
  readonly searchable?: boolean;
  /** Aligns the cell to the end, with tabular figures, for numbers. */
  readonly numeric?: boolean;
  /** Lets the cell wrap and take the spare width, for long text. */
  readonly wide?: boolean;
  /**
   * Gives way first: when the table is wider than its frame, the column
   * narrows, as far as its heading, before a `wide` one wraps or the table
   * scrolls, and cuts its text off with an ellipsis. The whole text is still
   * read out, and is a tooltip where it's cut. A width someone set wins.
   *
   * A number is a weight, as `flex-shrink` is, with `true` as 1: a column
   * with 3 gives up three times the share of one with 1. Zero, a negative or
   * anything else leaves it as it is.
   */
  readonly shrink?: boolean | number;
  /**
   * Another column's id, which this one folds under when the table is
   * narrower than `fold-below`: its cell shows as a line under that one's,
   * named by its heading for a screen reader, and its own heading goes, so
   * it can't be sorted by there. The target can't fold itself.
   */
  readonly foldInto?: string;
  /** Keeps the column at the inline start as the table scrolls sideways. */
  readonly pinned?: boolean;
  /** A group's name from its value, when `group` names this column. Defaults to the value. */
  readonly groupLabel?: (value: TableValue) => string;
  /**
   * A `gw-mark` before a group's name on its heading, from its value, when
   * `group` names this column, such as a project's. Its name is the group's
   * unless it gives one.
   */
  readonly groupMark?: (value: TableValue) => MarkData | undefined;
  /**
   * Something beside a group's name on its heading, such as a chip, when
   * `group` names this column. It gets the group's rows left after the search,
   * folded or not, and is asked again as they change, with what it returned
   * last time: return that same node and it's left where it is. It's part of
   * the heading's button, so keep it to text and things that aren't pressed.
   */
  readonly groupExtra?: (
    rows: readonly T[],
    shown?: Node | string,
  ) => Node | string | undefined;
  /** Whether a `resizable` table lets someone resize it. Defaults to `true`. */
  readonly resizable?: boolean;
  /** Its value names each row, on the row's ⋮ and menu. Defaults to the first column drawn. */
  readonly rowName?: boolean;
}

/**
 * The rows' own actions: the same items for every row, or a function giving
 * each row its own. A row given none has no menu.
 */
/** A set of quick filters over a table's rows, drawn in its filter bar. */
export interface TableFilter<T = TableRow> {
  readonly id: string;
  /** The set's name, for a screen reader, and the select's label. */
  readonly label: string;
  /**
   * How it's drawn: buttons, any number on (the default), or a segmented
   * control or a select, one at a time.
   */
  readonly as?: "buttons" | "segmented" | "select";
  /**
   * The words for no choice, in a select or first in a segmented control,
   * such as `Every coordinator`. Defaults to `All`.
   */
  readonly allLabel?: string;
  /**
   * Its choices, in order. By default each value the rows match, sorted.
   * One with an empty value is the choice of nothing, placed where it is.
   */
  readonly choices?: readonly {
    readonly value: string;
    readonly label: string;
    /** A `gw-mark` before the label, as a `gw-filter-bar` choice's. */
    readonly mark?: MarkData;
  }[];
  /**
   * The choices a row matches. By default the value of the column with this
   * id, or the row's property of that name.
   */
  readonly match?: (row: T) => string | readonly string[];
}

export type TableRowMenu<T = TableRow> =
  readonly MenuItem[] | ((row: T) => readonly MenuItem[]);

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

// The resize menu's own entries, Fit to content (MDI's table-column-width)
// and Reset all widths
const fitIcon =
  "M5,8H19A2,2 0 0,1 21,10V20A2,2 0 0,1 19,22H5A2,2 0 0,1 3,20V10A2,2 0 0,1 5,8M5,12V15H11V12H5M13,12V15H19V12H13M5,17V20H11V17H5M13,17V20H19V17H13M11,2H21V6H19V4H13V6H11V2Z";

const resetAllIcon =
  "M18 14.5C19.11 14.5 20.11 14.95 20.83 15.67L22 14.5V18.5H18L19.77 16.73C19.32 16.28 18.69 16 18 16C16.62 16 15.5 17.12 15.5 18.5C15.5 19.88 16.62 21 18 21C18.82 21 19.55 20.61 20 20H21.71C21.12 21.47 19.68 22.5 18 22.5C15.79 22.5 14 20.71 14 18.5C14 16.29 15.79 14.5 18 14.5M4 3H18C19.11 3 20 3.9 20 5V12.17C19.5 12.06 19 12 18.5 12C17.23 12 16.04 12.37 15.04 13H12V17H12.18C12.06 17.5 12 18 12 18.5L12 19H4C2.9 19 2 18.11 2 17V5C2 3.9 2.9 3 4 3M4 7V11H10V7H4M12 7V11H18V7H12M4 13V17H10V13H4Z";

const searchIcon =
  "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z";

/** From this many rows, `search="auto"` adds a search field by default. */
const searchFrom = 8;

/** The widest a column can be set, in CSS pixels. */
const widestColumn = 1200;

/** The resize handles' own parts, named as the table's. */
const handleParts =
  "line: resize-line, menu: resize-menu, item-increase: resize-wider, item-decrease: resize-narrower, item-fit: resize-fit, item-reset: resize-reset, item-reset-all: resize-reset-all, divider: resize-divider";

/** The filter bar's parts, named as the table's. */
const filterBarParts =
  "search, bar: filter-bar, find: filter-find, select: filter-select, filters-button: filters-button, filters: filters-popover, filters-surface: filters-surface, sets: filter-sets, set: filter-set, row: filter-row, choice: filter-choice, choice-on: filter-choice-on, choice-button: filter-choice-button, choice-count: filter-choice-count, segmented: filter-segmented, segmented-track: filter-segmented-track, segmented-option: filter-segmented-option, count-row: filter-count-row, count: filter-count, clear: filter-clear";

/** A table's view state as kept: only the parts someone has changed. */
type Kept = {
  readonly filterValues?: FilterBarValues;
  readonly sort?: string;
  readonly descending?: boolean;
  readonly query?: string;
  readonly toggledGroups?: readonly string[];
  readonly columnWidths?: TableColumnWidths;
};

/**
 * The text's own width, unrounded: `scrollWidth` rounds to a whole pixel,
 * and a heading a fraction wider than its box still gets cut off. A
 * pressable row's button, which covers its cell, isn't counted.
 */
const textWidth = (element: Element) => {
  const range = document.createRange();

  range.selectNodeContents(element);

  if (element.firstElementChild?.classList.contains("press")) {
    range.setStartAfter(element.firstElementChild);
  }

  // Nor are the columns folded under it
  const folded = element.querySelector(":scope > .folded-line");

  if (folded !== null) range.setEndBefore(folded);

  return range.getBoundingClientRect().width;
};

/**
 * What in a row is pressed for itself rather than to press the row: anything
 * that acts or takes the focus, and Groundwork's controls.
 */
const rowControls = [
  "a[href]",
  "area[href]",
  "button",
  "input",
  "select",
  "textarea",
  "label",
  "summary",
  "details",
  "dialog",
  "audio[controls]",
  "video[controls]",
  "iframe",
  "embed",
  "object",
  "[contenteditable]:not([contenteditable=false])",
  "[tabindex]",
  "[popover]",
  "[data-menu-trigger]",
  ...[
    "button",
    "checkbox",
    "combobox",
    "dialog",
    "link",
    "menu",
    "menuitem",
    "option",
    "radio",
    "slider",
    "switch",
    "tab",
    "textbox",
  ].map((role) => `[role=${role}]`),
  "gw-button",
  "gw-action-button",
  "gw-checkbox",
  "gw-switch",
  "gw-input",
  "gw-select",
  "gw-date-picker",
  "gw-segmented",
  "gw-range",
  "gw-option-list",
  "gw-menu-button",
  "gw-command-button",
  "gw-copy",
  "gw-popover",
  "gw-dialog",
  "gw-sheet",
].join(",");

/**
 * The texts that what's in a cell's line cuts off with an ellipsis of its own,
 * such as a name beside a chip in a flex row. None with a `title` around it,
 * and none from the lines folded under it, which are read on their own.
 */
const cutWithin = (line: Element) =>
  [...line.querySelectorAll("*")].flatMap((element) => {
    if (
      element.closest(".folded-line") !== line.closest(".folded-line") ||
      element.scrollWidth <= element.clientWidth ||
      getComputedStyle(element).textOverflow !== "ellipsis"
    ) {
      return [];
    }

    for (
      let node: Element | null = element;
      node !== null && node !== line;
      node = node.parentElement
    ) {
      if (node.hasAttribute("title")) return [];
    }

    return [element.textContent.trim()];
  });

/** A column's weight as it gives way: `true` is 1, and none is 0. */
const shrinkWeight = ({ shrink }: TableColumn) => {
  if (shrink === true) return 1;

  // `Number.isFinite` is false for anything that isn't a number
  return Number.isFinite(shrink) ? Math.max(0, Number(shrink)) : 0;
};

/** A column that gives way: what it can, and its weight. */
interface Giving {
  readonly id: string;
  readonly give: number;
  readonly weight: number;
}

/**
 * How much each column loses of `cut` pixels, by what it can give times its
 * weight. One that would pass what it has gives just that, and the others
 * share the rest.
 */
const sharedCuts = (
  columns: readonly Giving[],
  cut: number,
): ReadonlyMap<string, number> => {
  const total = columns.reduce(
    (sum, { give, weight }) => sum + give * weight,
    0,
  );

  const share = ({ give, weight }: Giving) => (cut * give * weight) / total;

  // Past what rounding would add, so all `true` shares out as it always has
  const full = columns.filter((column) => share(column) - column.give > 0.001);

  if (full.length === 0) {
    return new Map(columns.map((column) => [column.id, share(column)]));
  }

  return new Map([
    ...full.map(({ id, give }) => [id, give] as const),
    ...sharedCuts(
      columns.filter((column) => !full.includes(column)),
      cut - full.reduce((sum, { give }) => sum + give, 0),
    ),
  ]);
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
      /** The value as the column gives it, which names and marks the group. */
      readonly raw: TableValue;
      readonly label: string;
      readonly count: number;
      readonly expanded: boolean;
      readonly rows: readonly TableRow[];
    }
  | { readonly kind: "row"; readonly key: string; readonly row: TableRow };

/** A group's heading as drawn, kept and updated in place. */
type DrawnGroup = {
  readonly kind: "group";
  readonly tr: HTMLTableRowElement;
  readonly toggle: HTMLButtonElement;
  readonly label: HTMLSpanElement;
  readonly count: HTMLElement;
  /** What holds `groupExtra`'s content, when it gives any. */
  extra: HTMLSpanElement | null;
  /** What `groupExtra` last gave, which it's given back. */
  extraShown: Node | string | undefined;
  /** The group's value, which its toggle folds. */
  value: string;
  /** Which of the data it was last brought up to date with. */
  revision: number;
};

/** A row as drawn, kept and updated in place. */
type DrawnRow = {
  readonly kind: "row";
  readonly tr: HTMLTableRowElement;
  /** What holds each drawn column's content, in order. */
  readonly holders: readonly HTMLElement[];
  /** Each drawn column's own cell, out of the row while the column is folded. */
  readonly tds: readonly HTMLTableCellElement[];
  /** Each folded column's heading, read out before its content. */
  readonly labels: (HTMLSpanElement | undefined)[];
  /** Which folding it was last arranged for. */
  layout: number;
  /** What each column's `cell` or value last gave, which `cell` is given back. */
  readonly cells: (Node | string | undefined)[];
  /** The ⋮'s cell, when the table has that column. */
  readonly menuCell: HTMLTableCellElement | null;
  more: HTMLButtonElement | null;
  /** A pressable row's button. */
  press: HTMLButtonElement | null;
  revision: number;
};

type Drawn = DrawnGroup | DrawnRow;

/**
 * Where the focus is inside `holder`, as a child's position at each level
 * down, with `-1` for into a shadow root, to find the same place in new
 * content.
 */
const focusPlace = (holder: Element) => {
  const focused = deepFocus();
  const steps: number[] = [];
  let at: Element | undefined = focused;

  while (at !== undefined && at !== holder) {
    const parent: ParentNode | null = at.parentNode;

    if (parent instanceof ShadowRoot) {
      steps.unshift(-1, [...parent.children].indexOf(at));
      at = parent.host;
    } else if (parent instanceof Element) {
      steps.unshift([...parent.children].indexOf(at));
      at = parent;
    } else {
      return undefined;
    }
  }

  return focused !== undefined && at === holder
    ? { focused, steps }
    : undefined;
};

/** The same kind of element at the same place inside `holder`, if there is one. */
const atPlace = (
  holder: Element,
  { focused, steps }: NonNullable<ReturnType<typeof focusPlace>>,
) => {
  let at: Element | undefined = holder;
  let shadow = false;

  for (const step of steps) {
    if (step === -1) {
      shadow = true;

      continue;
    }

    at = (shadow ? at?.shadowRoot : at)?.children[step];
    shadow = false;
  }

  return at instanceof HTMLElement && at.localName === focused.localName
    ? at
    : undefined;
};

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
 * counting its rows. Pressing a heading folds its rows away. That column's
 * `groupExtra` adds something of the app's after the name, such as how many
 * are failing. That column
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
 * `resizable` puts a `gw-resize-handle` on each column's end edge in the
 * heading row. Its line grows into view as the pointer comes over the
 * headings, and always shows on a touch screen. Dragging it sets the
 * column's width, live, with a line down through the rows showing the edge
 * and the width; Esc puts it back. Pressing it without a drag opens a menu
 * with Wider, Narrower, Fit to content, then, below a divider, Reset width
 * and Reset all widths, the way to resize without dragging, and a double
 * click fits the column to its content. The keyboard reaches each
 * handle after its heading: the left and right arrow keys resize, further
 * with Shift, Home takes it to its heading's width, and Enter or Space open
 * the menu. No column goes narrower than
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
 * A column with `shrink` gives way first: when the table is wider than
 * its frame, it narrows, as far as its heading, before a `wide` column wraps
 * or anything scrolls sideways, and cuts its text off with an ellipsis. The
 * whole text is still read out, and hovering a cut cell shows it. A width
 * someone set wins. `true` shares that out evenly, and a number weighs a
 * column's share.
 *
 * A column with `foldInto` naming another folds under it when the table,
 * not the window, is narrower than `fold-below`, by default the width where
 * popups become sheets: its cell shows as a second line there and its own
 * heading goes. Search, grouping and a sort already set still use it, and a
 * screen reader hears its heading's name before it. The cells move rather
 * than being drawn again, so a switch keeps the focus as a phone turns.
 * Columns fold before any `shrink` column narrows.
 *
 * `menu` gives rows actions of their own: right-click a row, long-press it,
 * or focus it and press the ContextMenu key or Shift+F10, and they open in a
 * `gw-context-menu` there. Since those are hidden, each such row also ends in
 * a ⋮ button that opens the same menu, shown on hover, on focus within and
 * while its menu is open, and always on a touch screen; `menu-trigger`
 * changes that. Choosing an item fires `menu-select` with the row's key, from
 * `row-key`, and the item's value, and a checkbox item fires `menu-check`.
 * Rows without a menu keep the browser's own.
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
 * @attr {boolean} fill - With `contained`, takes the height its parent gives, rather than `70vh`: the headings stay and the rows scroll, and with few rows the frame is as tall as they are. `--gw-table-max-height` still caps it.
 * @attr {string} storage-key - Keeps the sort, search, filters, folded groups and widths someone set in `localStorage` under this key.
 * @attr {"auto"|"always"|"never"} search - Whether it has a search field; `auto` adds one from `search-from` rows. Defaults to `auto`.
 * @attr {number} search-from - How many rows `search="auto"` adds a search field from. Defaults to `8`.
 * @attr {string} search-label - The search field's name and placeholder. Defaults to `Search`.
 * @attr {TableFilter[]} filters - Quick filters over the rows, drawn in a `gw-filter-bar` above the headings, which takes the search and the `toolbar` slot too. As JSON, without `match`, or a property.
 * @attr {Record<string, string[]>} filter-values - The picked choices, by set id, as JSON or a property. A row shows when it matches one in every set with a choice picked. Ones that are no longer choices are ignored.
 * @attr {string} count-label - With `filters`, the count while nothing is filtered, with `{count}` for the rows. Defaults to `{count} total`.
 * @attr {string} filtered-count-label - With `filters`, the count while filtered, with `{shown}` and `{total}`. Defaults to `{shown} of {total}`.
 * @attr {string} clear-label - With `filters`, the buttons that clear the search and every choice. Defaults to `Clear filters`.
 * @attr {string} filters-label - The filter bar's accessible name, and its narrow layout's button for two or more selects. Defaults to `Filters`.
 * @attr {string} filters-close-label - The close button of the filter bar's popover. Defaults to `Close`.
 * @attr {number} filters-narrow-below - The filter bar's width, in CSS pixels, below which it takes its narrow layout; `0` turns it off. Defaults to `34rem`.
 * @attr {string} row-key - The row property that identifies each row.
 * @attr {string} empty-label - What it says with no rows. Defaults to `Nothing to show`.
 * @attr {string} no-match-label - What it says when the search matches nothing. Defaults to `No rows match the search`.
 * @attr {string} no-filter-match-label - What it says when nothing matches with a filter choice picked. Defaults to `No rows match these filters`.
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
 * @attr {MenuItem[]} menu - Each row's actions: a list for every row, as JSON, or, set as a property, a function of the row giving its own.
 * @attr {"auto"|"always"|"none"} menu-trigger - When a row with a menu shows its ⋮ button: `auto` on hover, on focus within and while its menu is open, and always on a touch screen; `always` on every such row; `none` never, only where the same actions show elsewhere on the page. Defaults to `auto`.
 * @attr {string} menu-label - The ⋮ button's tooltip, the start of its name and its column's heading, for an app in another language. Defaults to `More actions`.
 * @attr {boolean} pressable-rows - A press on a row fires `row-press`, unless it's on a control in it. Each row has one button for keyboards and screen readers, named by the row's name. Needs `row-key`.
 * @attr {string} current-row - The key of the picked row, which the page sets; the table never does by itself. Needs `row-key`.
 * @attr {number} fold-below - The table's width, in CSS pixels, below which columns with `foldInto` fold. Defaults to `600`; `0` never folds.
 *
 * @slot toolbar - Controls beside the search field, such as a Filters button. With `filters`, in the filter bar.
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
 * @csspart folded - A column folded under another, the line in that one's cell. `--gw-table-folded-size` and `--gw-table-folded-color` set its text. A cell's own nodes follow the fold with `--gw-table-if-folded` and `--gw-table-if-unfolded`.
 * @csspart group - Each group's heading row.
 * @csspart group-toggle - The button that folds a group.
 * @csspart group-chevron - The chevron that turns as a group folds.
 * @csspart group-label - A group's name.
 * @csspart mark - The `gw-mark` before a group's name, from the grouped column's `groupMark`.
 * @csspart group-extra - What the grouped column's `groupExtra` gave, after the name. `--gw-table-group-extra-scale` sizes a chip in it.
 * @csspart group-count - The chip counting a group's rows, a `gw-chip`.
 * @csspart none - What it says with no rows, or none matching the search.
 * @csspart none-clear - With `filters`, the button under it that clears them, a `gw-button`.
 * @csspart filter-bar - With `filters`, the filter bar. Its search field is the `search` part.
 * @csspart filter-find - The bar's row with the search field, selects and toolbar controls.
 * @csspart filter-select - Each select.
 * @csspart filters-button - The narrow layout's Filters button.
 * @csspart filters-popover - The popover with the selects.
 * @csspart filters-surface - The popover's surface.
 * @csspart filter-sets - The sets of buttons and segmented controls.
 * @csspart filter-set - Each set.
 * @csspart filter-row - The row holding a set's choices.
 * @csspart filter-choice - Each choice button.
 * @csspart filter-choice-on - A choice button that's on.
 * @csspart filter-choice-button - A choice's own button.
 * @csspart filter-choice-count - A choice button's count.
 * @csspart filter-segmented - Each segmented control.
 * @csspart filter-segmented-track - A segmented control's track.
 * @csspart filter-segmented-option - A segmented control's option.
 * @csspart filter-count-row - The count with Clear filters.
 * @csspart filter-count - The count.
 * @csspart filter-clear - The bar's Clear filters button.
 * @csspart skeleton-row - Each row standing in for the rows still to load, with `more`.
 * @csspart skeleton - Each cell's skeleton in those rows, a `gw-skeleton-text`.
 * @csspart scrollbar-thumb - A `contained` table's scrollbar thumb, drawn over the rows so the header and group headings run its full width.
 * @csspart resize-handle - Each column's resize handle, with `resizable`, a `gw-resize-handle`.
 * @csspart resize-line - Its line.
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
 * @csspart menu-header - The heading of the ⋮ column, which is also a `header`.
 * @csspart menu-cell - Each cell in that column, which is also a `cell`.
 * @csspart more - The ⋮ button on a row with a menu.
 * @csspart more-icon - Its icon.
 * @csspart press - A pressable row's button, covering its first cell.
 * @csspart context-menu - The `gw-context-menu` around the table, which opens a row's menu.
 * @csspart menu - That menu's surface; `menu-heading`, `menu-item`, `menu-item-icon`, `menu-item-label`, `menu-item-description`, `menu-separator`, `menu-group-heading`, `menu-tick`, `menu-checkbox` and `menu-scrim` are its pieces.
 *
 * @cssprop --gw-table-current-background - The picked row's fill. Defaults to `--gw-color-fill-accent-quiet`.
 * @cssprop --gw-table-current-bar - The bar at the picked row's start. Defaults to `--gw-color-accent`.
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
 * @cssprop --gw-table-if-folded - Set by the table for a cell's own nodes to read: `contents` while columns are folded, else `none`. Use as `display: var(--gw-table-if-folded, none)`.
 * @cssprop --gw-table-if-unfolded - Set by the table: `none` while columns are folded, else `contents`. Use as `display: var(--gw-table-if-unfolded, contents)`.
 * @cssprop --gw-table-resize-handle-size - How wide each resize handle's hit area is. Defaults to `1.5rem`, the least target WCAG 2.2 allows.
 * @cssprop --gw-table-resize-line - A resize handle's line. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-table-resize-line-active - The line under the pointer, focused or dragged, and the guide through the rows. Defaults to `--gw-color-accent`.
 * @cssprop --gw-table-edge-fade - How far in from an edge `scroll-edges` fades. Defaults to `2rem`.
 * @cssprop --gw-table-pinned-divider - The line after the pinned columns while scrolled. Defaults to `--gw-color-border-normal`.
 * @cssprop --gw-table-scroll-button-scale - The scroll buttons' size, as `--gw-button-scale`. Defaults to `0.8`, 32px, to sit inside the heading row.
 *
 * @fires {Event} change - When the sort, search, filters, folded groups or column widths change. Read `sort`, `descending`, `query`, `filterValues`, `toggledGroups` and `columnWidths`.
 * @fires {Event} more - When the skeleton rows that `more` adds come near view, once until the `rows` change. Load the next page then.
 * @fires {CustomEvent<{ value: string }>} row-press - When a row is pressed, with `pressable-rows`, with the row's key as `value`.
 * @fires {CustomEvent<{ value: string, item: string }>} menu-select - When an item in a row's menu is chosen, with the row's key as `value` and the item's value as `item`.
 * @fires {CustomEvent<{ value: string, item: string, checked: boolean }>} menu-check - When a checkbox item in a row's menu is toggled, with the row's key, the item's value and the state it should change to. The menu stays open; set `rows` or `menu` again with the new `checked` to show it.
 */
export class GwTable extends GwElement {
  static override properties = {
    label: {},
    sort: { reflect: true },
    descending: { type: "boolean", reflect: true },
    query: {},
    filters: { type: "json" },
    filterValues: { type: "json", attribute: "filter-values" },
    countLabel: { attribute: "count-label" },
    filteredCountLabel: { attribute: "filtered-count-label" },
    clearLabel: { attribute: "clear-label" },
    filtersLabel: { attribute: "filters-label" },
    filtersCloseLabel: { attribute: "filters-close-label" },
    filtersNarrowBelow: { type: "number", attribute: "filters-narrow-below" },
    noFilterMatchLabel: { attribute: "no-filter-match-label" },
    group: { reflect: true },
    groupsCollapsed: { type: "boolean", attribute: "groups-collapsed" },
    toggledGroups: { type: "json", attribute: "toggled-groups" },
    contained: { type: "boolean", reflect: true },
    fill: { type: "boolean", reflect: true },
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
    menu: { type: "json" },
    menuTrigger: { attribute: "menu-trigger", reflect: true },
    menuLabel: { attribute: "menu-label" },
    pressableRows: { type: "boolean", attribute: "pressable-rows" },
    currentRow: { attribute: "current-row" },
    foldBelow: { type: "number", attribute: "fold-below" },
  } as const;

  static override styles = [
    base,
    targetArea(".more"),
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

      /* As tall as its rows, no taller than what its parent gives: the frame
         shrinks to it and the rows scroll. What else the frame holds keeps
         its height. In a parent with no height of its own, the screen's
         stops it growing with every row */
      :host([contained][fill]) {
        min-height: 0;
        max-height: 100%;
      }

      :host([contained][fill]) .toolbar,
      :host([contained][fill]) .frame > :not(.scroller) {
        flex: none;
      }

      :host([contained][fill]) .frame {
        min-height: 0;
      }

      :host([contained][fill]) .scroller {
        min-height: var(--gw-table-min-height, 0);
        max-height: var(--gw-table-max-height, 100dvh);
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

      /* The picked row's fill is see-through, so a pinned cell needs the
         surface under it too */
      .pinning tbody tr[data-current]:has(> td.pinned) {
        --_gw-table-current: var(
          --gw-table-current-background,
          var(--gw-color-fill-accent-quiet)
        );
        background:
          linear-gradient(var(--_gw-table-current), var(--_gw-table-current)),
          var(--gw-color-surface-raised);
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
        /* For a cell's own nodes to show or hide as columns fold */
        --gw-table-if-folded: none;
        --gw-table-if-unfolded: contents;
      }

      table[data-folded] {
        --gw-table-if-folded: contents;
        --gw-table-if-unfolded: none;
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

      /* For a moment, to read what each column takes with nothing wrapped */
      table.measuring {
        width: min-content;
      }

      table.measuring td.wide {
        width: auto;
        white-space: nowrap;
      }

      table.measuring .folded-line {
        white-space: nowrap;
      }

      /* A column folded under another: a quieter line of its own, cut off
         where the column is narrower, with room for a control's focus ring */
      .folded-line {
        --_gw-table-ring: calc(var(--gw-focus-width) + var(--gw-focus-offset));
        display: block;
        padding: var(--_gw-table-ring);
        margin: calc(-1 * var(--_gw-table-ring));
        overflow: hidden;
        font-size: var(--gw-table-folded-size, var(--gw-font-size-xs));
        color: var(--gw-table-folded-color, var(--gw-color-text-secondary));
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .folded-line.wide {
        white-space: normal;
      }

      .folded-line.figures {
        font-variant-numeric: tabular-nums;
      }

      tbody tr:not(.spacer, .skeleton):hover,
      tbody tr:not(.spacer, .skeleton)[data-menu-open] {
        background: var(--gw-color-fill-neutral-hovered);
      }

      /* A pressable row is at least a finger tall, with a button covering its
         first cell, behind what's in it, so text there still selects */
      tbody tr[data-press] {
        cursor: pointer;
      }

      tbody tr[data-press] > td {
        height: var(--gw-target-min, auto);
      }

      /* On each cell without a link, not the row, so a link in a cell keeps
         the browser's tap highlight while the row's own press fill stands
         aside for it */
      tbody tr[data-press] > td:not(:has(a)) {
        -webkit-tap-highlight-color: var(--gw-tap-highlight-color, transparent);
      }

      /* Not while a control inside it is the one pressed */
      tbody
        tr[data-press]:active:not(
          :has(
            :is(
              a,
              input,
              select,
              textarea,
              label,
              summary,
              button:not(.press),
              [tabindex],
              gw-button,
              gw-action-button,
              gw-copy,
              gw-menu-button,
              gw-select,
              gw-segmented
            ):active
          )
        ) {
        background: var(--gw-color-fill-neutral-pressed);
      }

      /* Over the hover fill too, so it stays as picked under the pointer */
      tbody tr[data-current]:not(.spacer, .skeleton) {
        background: var(
          --gw-table-current-background,
          var(--gw-color-fill-accent-quiet)
        );
      }

      /* A bar at its start, so it isn't told apart by color alone */
      tbody tr[data-current] > td:first-child {
        box-shadow: inset var(--_gw-table-bar) 0
          var(--gw-table-current-bar, var(--gw-color-accent));
      }

      tbody {
        --_gw-table-bar: 0.1875rem;
      }

      tbody:dir(rtl) {
        --_gw-table-bar: -0.1875rem;
      }

      td:has(> .press) {
        position: relative;
        z-index: 0;
      }

      .press {
        position: absolute;
        inset: 0;
        z-index: -1;
        width: 100%;
        padding: 0;
        cursor: pointer;
        background: none;
        border: 0;
        outline: none;
      }

      /* Clear of a contained table's pinned headings as the keys reach it */
      :host([contained]) .press {
        scroll-margin-top: calc(
          2 *
            var(
              --gw-table-header-height,
              max(2.5rem, var(--gw-target-min, 0px))
            )
        );
      }

      tbody tr:has(> td > .press:focus-visible:not([data-pointed])) {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      /* A row with a menu takes the focus, its ring inside the frame */
      tbody tr[data-menu]:focus-visible {
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      /* A pinned cell lies over its row's ring, so it draws its share */
      .pinning
        tr:is(
          [data-menu]:focus-visible,
          :has(> td > .press:focus-visible:not([data-pointed]))
        )
        > td.pinned {
        box-shadow:
          inset 0 var(--gw-focus-width) var(--gw-color-focus),
          inset 0 calc(-1 * var(--gw-focus-width)) var(--gw-color-focus);
      }

      .pinning
        tr:is(
          [data-menu]:focus-visible,
          :has(> td > .press:focus-visible:not([data-pointed]))
        )
        > td.pinned:first-child {
        box-shadow:
          inset var(--gw-focus-width) 0 var(--gw-color-focus),
          inset 0 var(--gw-focus-width) var(--gw-color-focus),
          inset 0 calc(-1 * var(--gw-focus-width)) var(--gw-color-focus);
      }

      :host(:dir(rtl))
        .pinning
        tr:is(
          [data-menu]:focus-visible,
          :has(> td > .press:focus-visible:not([data-pointed]))
        )
        > td.pinned:first-child {
        box-shadow:
          inset calc(-1 * var(--gw-focus-width)) 0 var(--gw-color-focus),
          inset 0 var(--gw-focus-width) var(--gw-color-focus),
          inset 0 calc(-1 * var(--gw-focus-width)) var(--gw-color-focus);
      }

      /* The ⋮ column is only as wide as its button, which is shorter than a
         line of text's row, clear of a contained table's scrollbar thumb */
      .menu-cell {
        width: 1px;
        padding-block: 0;
        padding-inline: var(--gw-space-1) var(--gw-space-2);
      }

      .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      /* The ⋮ for a row's menu holds its place on every such row, so nothing
         moves as it shows: on hover, on focus within and while its menu is
         open, and always on a touch screen, which can't hover */
      .more {
        position: relative;
        display: grid;
        place-items: center;
        width: 1.75rem;
        height: 1.75rem;
        padding: 0;
        margin-inline: auto;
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
      tbody tr:is(:hover, :focus-within, [data-menu-open]) .more {
        opacity: 1;
      }

      @media (any-pointer: coarse) {
        .more {
          opacity: 1;
        }

        /* Only a row with a menu gives its long press up to it: the headings,
           groups and other rows still select text */
        gw-context-menu,
        gw-context-menu > table {
          -webkit-touch-callout: inherit;
          -webkit-user-select: auto;
          user-select: auto;
        }

        tr[data-menu] {
          -webkit-touch-callout: none;
          -webkit-user-select: none;
          user-select: none;
        }
      }

      @media (forced-colors: active) {
        tbody tr[data-menu-open] {
          outline: var(--gw-border-width) solid CanvasText;
          outline-offset: calc(-1 * var(--gw-border-width));
        }

        /* Forced colors drop fills and shadows, so the picked row takes an
           outline */
        tbody tr[data-current] {
          outline: calc(2 * var(--gw-border-width)) solid Highlight;
          outline-offset: calc(-2 * var(--gw-border-width));
        }

        /* A gradient is kept in forced colors, so it's dropped by name */
        .pinning tbody tr[data-current]:has(> td.pinned) {
          background-image: none;
        }

        .pinning tr[data-current] > td.pinned {
          outline: calc(2 * var(--gw-border-width)) solid Highlight;
          outline-offset: calc(-2 * var(--gw-border-width));
        }

        /* Forced colors drop the shadows, so a pinned cell takes an outline */
        .pinning
          tr:is(
            [data-menu]:focus-visible,
            :has(> td > .press:focus-visible:not([data-pointed]))
          )
          > td.pinned {
          outline: var(--gw-focus-width) solid var(--gw-color-focus);
          outline-offset: calc(-1 * var(--gw-focus-width));
        }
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
        /* No press look of its own, so the browser's tap highlight stays */
        -webkit-tap-highlight-color: inherit;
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

      .group-toggle > gw-chip {
        --gw-chip-scale: var(--gw-table-count-scale, 0.8);
        margin-inline-start: auto;
      }

      .group-extra {
        --gw-chip-scale: var(--gw-table-group-extra-scale, 0.8);
        font-size: var(--gw-font-size-s);
        font-weight: normal;
        color: var(--gw-color-text-secondary);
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

      .none > gw-button {
        --gw-button-scale: var(--gw-filter-bar-button-scale, 0.8);
        display: block;
        width: fit-content;
        margin: var(--gw-space-4) auto 0;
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
         WCAG 2.2 allows, over the heading's own sort hit area, its line at
         the column's edge */
      .resize-handle {
        position: absolute;
        inset-block: 0;
        inset-inline-end: 0;
        z-index: 1;
        --gw-resize-handle-size: var(--gw-table-resize-handle-size, 1.5rem);
        --gw-resize-handle-line: var(
          --gw-table-resize-line,
          var(--gw-color-border-loud)
        );
        --gw-resize-handle-line-active: var(
          --gw-table-resize-line-active,
          var(--gw-color-accent)
        );
      }

      /* Every line grows into view as the pointer comes over the headings
         or the keyboard reaches them */
      thead tr:is(:hover, :focus-within) .resize-handle {
        --gw-resize-handle-line-opacity: 1;
        --gw-resize-handle-line-scale: 1;
      }

      .frame:has(.resize-handle[dragging]),
      .frame:has(.resize-handle[dragging]) * {
        cursor: col-resize;
      }

      /* A line down through the rows at the edge being moved, with the
         width on it */
      .guide {
        position: absolute;
        inset-block: var(--_gw-table-above, 0px) 0;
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

      @media (forced-colors: active) {
        .guide,
        .guide span {
          forced-color-adjust: none;
          color: HighlightText;
          background: Highlight;
        }
      }

      /* With scroll-edges, the frame draws the table's surface and border,
         so the scroller can fade its content at an edge without fading them */
      :host([scroll-edges]) .frame,
      .frame.barred {
        background: var(--gw-color-surface-raised);
        border-radius: var(--gw-radius-panel);
      }

      :host([scroll-edges]) .frame::after,
      .frame.barred::after {
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        content: "";
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      :host([scroll-edges]) .scroller,
      .frame.barred .scroller {
        border-color: transparent;
      }

      /* With filters, the bar is above the rows inside the frame's border */
      .frame.barred .scroller {
        border-block-start-width: 0;
        border-start-start-radius: 0;
        border-start-end-radius: 0;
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
          var(--_gw-table-above, 0px) +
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
  declare fill: boolean;
  declare storageKey: string;
  declare search: "auto" | "always" | "never";
  declare searchFrom: number;
  declare searchLabel: string;
  declare rowKey: string;
  declare emptyLabel: string;
  declare noMatchLabel: string;
  declare filters: readonly TableFilter[];
  declare filterValues: FilterBarValues;
  declare countLabel: string;
  declare filteredCountLabel: string;
  declare clearLabel: string;
  declare filtersLabel: string;
  declare filtersCloseLabel: string;
  declare filtersNarrowBelow: number | undefined;
  declare noFilterMatchLabel: string;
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
  /** Each row's actions, a list for every row or a function of the row. */
  declare menu: TableRowMenu;
  /** When a row with a menu shows its ⋮ button. */
  declare menuTrigger: "auto" | "always" | "none";
  /** The ⋮ button's tooltip. */
  declare menuLabel: string;
  declare pressableRows: boolean;
  declare currentRow: string;
  /** The table's width, in pixels, below which `foldInto` columns fold. */
  declare foldBelow: number;

  /** The key of the row last focused or pressed, where Tab comes back to. */
  #lastRow: string | undefined;

  /** Where the pointer went down on the rows, to tell a press from a drag. */
  #down: { readonly x: number; readonly y: number } | undefined;

  /** The search field, a `gw-input`, so it looks and sizes as every field does. */
  readonly #search = h("gw-input", {
    type: "search",
    class: "search",
    part: "search",
    "label-hidden": true,
    icon: searchIcon,
  });

  /** The page's controls, in the toolbar or, with filters, the filter bar. */
  readonly #toolbarSlot = h("slot", { name: "toolbar" });

  readonly #toolbar: HTMLDivElement = h(
    "div",
    { class: "toolbar", part: "toolbar" },
    this.#search,
    this.#toolbarSlot,
  );

  /** The quick filters' bar, made once there are filters. */
  #filterBar: GwFilterBar | undefined;

  /** The sets as the bar draws them, and what's picked of what's there. */
  #barSets: readonly FilterBarSet[] = [];
  #barValues: FilterBarValues = {};

  /** What it says with filters and nothing matching, and the button under it. */
  readonly #noneText = h("span");

  readonly #noneClear = h("gw-button", {
    part: "none-clear",
    variant: "neutral",
    appearance: "outlined",
  });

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

  // Around the table, so a row's right-click, long press and ⋮ open its menu;
  // only rows with one are targets
  readonly #contextMenu = h(
    "gw-context-menu",
    {
      part: "context-menu",
      targets: "tr[data-menu]",
      exportparts:
        "menu, heading: menu-heading, scrim: menu-scrim, item: menu-item, item-icon: menu-item-icon, item-label: menu-item-label, item-description: menu-item-description, separator: menu-separator, group-heading: menu-group-heading, tick: menu-tick, checkbox: menu-checkbox",
    },
    this.#table,
  );

  /** The key of the row whose menu is open. */
  #menuFor: string | undefined;

  /** Whether any row has a menu. */
  #hasMenus = false;

  /** Whether the ⋮ column is drawn. */
  #moreColumn = false;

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

  /** The width a column is being resized to, until it settles. */
  #live: { readonly id: string; readonly width: number } | undefined;

  /** Whether the width being resized to comes from a drag. */
  #dragged = false;

  /** The widths `shrink` columns have given way to, by column id. */
  #shrunk: TableColumnWidths = {};

  /** The frame's and table's widths as last fitted. */
  #fitted = "";

  #fitBooked = 0;

  /** Whether the data or columns changed since the widths were fitted. */
  #unfitted = false;

  /** Whether columns are folded under others, the table being narrow. */
  #folded = false;

  /** Goes up as the columns fold or come back, so kept rows are arranged. */
  #layout = 0;

  #refold = 0;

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

  /** Watches what's scrolled out of view sideways, for `scroll-edges`. */
  #edges: ScrollButtons | undefined;

  readonly #scrollStart = this.#scrollButton("start");

  readonly #scrollEnd = this.#scrollButton("end");

  readonly #none = h("div", { class: "none", part: "none" });

  readonly #scroller: HTMLDivElement = h(
    "div",
    { class: "scroller" },
    this.#contextMenu,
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
    // What the scroll buttons and the resize guide start below
    if (this.#filterBar) {
      this.#frame.style.setProperty(
        "--_gw-table-above",
        `${this.#filterBar.offsetHeight}px`,
      );
    }

    this.#placePins();
    // On the frame, so the scroll buttons over the heading row read it too
    this.#frame.style.setProperty(
      "--_gw-table-head",
      `${this.#head.getBoundingClientRect().height}px`,
    );
    this.#placeThumb();

    if (this.resizable) this.#labelHandles();

    if (this.#shrinks() && this.#fitKey() !== this.#fitted) this.#bookFit();

    // A frame later, as folding changes the sizes being watched
    if (this.#refold === 0 && this.#wantsFold() !== this.#folded) {
      this.#refold = requestAnimationFrame(() => {
        this.#refold = 0;
        this.requestUpdate("folded");
      });
    }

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
  /** The rows as drawn, by kind and key, only as many as are drawn. */
  #drawnRows = new Map<string, Drawn>();

  // Kept apart from the rows, which are drawn again as they scroll into view
  readonly #groupMarks = new Map<string, HTMLElement>();

  /** Goes up as the data changes, so each drawn row is brought up to date once. */
  #revision = 0;

  /** Where each row is in what's shown, by key. */
  #indexOf: ReadonlyMap<string, number> = new Map();

  readonly #beforeCell = h("td");

  readonly #before = h(
    "tr",
    { class: "spacer", "aria-hidden": "true" },
    this.#beforeCell,
  );

  /**
   * Stand in for the rows left out between those drawn, such as between a
   * pinned group heading and the rows in view below it.
   */
  readonly #gaps: HTMLTableRowElement[] = [];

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
    this.filters = [];
    this.filterValues = {};
    this.countLabel = "{count} total";
    this.filteredCountLabel = "{shown} of {total}";
    this.clearLabel = "Clear filters";
    this.filtersLabel = "Filters";
    this.filtersCloseLabel = "Close";
    this.filtersNarrowBelow = undefined;
    this.noFilterMatchLabel = "No rows match these filters";
    this.group = "";
    this.groupsCollapsed = false;
    this.toggledGroups = [];
    this.contained = false;
    this.fill = false;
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
    this.menu = [];
    this.menuTrigger = "auto";
    this.menuLabel = "More actions";
    this.foldBelow = defaultSheetBelow;
    this.pressableRows = false;
    this.currentRow = "";
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#mount();
    this.#sizes.observe(this.#head);
    this.#sizes.observe(this.#scroller);
    this.#sizes.observe(this.#table);

    if (this.#filterBar) this.#sizes.observe(this.#filterBar);

    for (const head of this.#pinnedHeads) this.#sizes.observe(head);

    this.#watchEnd();
    this.#watchEdges();
  }

  override disconnectedCallback() {
    cancelAnimationFrame(this.#reflow);
    this.#reflow = 0;
    cancelAnimationFrame(this.#fitBooked);
    this.#fitBooked = 0;
    cancelAnimationFrame(this.#refold);
    this.#refold = 0;
    cancelAnimationFrame(this.#measuring);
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
   * The rows to draw: those in view, the row with the focus and any with a
   * popover open, so they keep them, the pressable row Tab reaches, and in a
   * contained table the heading of the group the first in view falls under,
   * so it can stay pinned.
   */
  #pinned(range: Range) {
    const indexes = defaultRangeExtractor(range);
    const extra: number[] = [];
    const heading = this.#headingOf[range.startIndex] ?? -1;

    if (this.contained && heading !== -1) extra.push(heading);

    const open =
      this.shadowRoot?.querySelectorAll("tbody :is(:popover-open, [open])") ??
      [];

    for (const key of [
      this.#keyAt(this.shadowRoot?.activeElement),
      ...Array.from(open, (element) => this.#keyAt(element)),
      this.#pressing() ? this.#stopKey() : undefined,
    ]) {
      const index = key === undefined ? undefined : this.#indexOf.get(key);

      if (index !== undefined) extra.push(index);
    }

    return extra.every((index) => indexes.includes(index))
      ? indexes
      : [...new Set([...indexes, ...extra])].sort((a, b) => a - b);
  }

  /** The key of the row an element of the body is in. */
  #keyAt(element: Element | null | undefined) {
    return element
      ?.closest('tr[data-key^="row:"]')
      ?.getAttribute("data-key")
      ?.slice("row:".length);
  }

  /** Whether rows are pressed, which needs their keys. */
  #pressing() {
    return this.pressableRows && this.rowKey !== "";
  }

  /**
   * The pressable row Tab reaches: the one last focused, else the picked
   * one, else the first shown.
   */
  #stopKey() {
    return (
      [this.#lastRow, this.currentRow].find(
        (key) => key !== undefined && this.#indexOf.has(key),
      ) ?? this.#shown.find((shown) => shown.kind === "row")?.key
    );
  }

  /** Marks the picked row, and which pressable row Tab reaches. */
  #markRows() {
    const stop = this.#pressing() ? this.#stopKey() : undefined;

    for (const entry of this.#drawnRows.values()) {
      if (entry.kind !== "row") continue;

      const key = entry.tr.dataset["key"]?.slice("row:".length);

      const current =
        this.rowKey !== "" && this.currentRow !== "" && key === this.currentRow;

      setAttribute(entry.tr, "data-current", current);
      setAttribute(
        entry.tr,
        "aria-current",
        current && entry.press === null ? "true" : null,
      );

      if (entry.press === null) continue;

      setAttribute(entry.press, "aria-current", current ? "true" : null);
      entry.press.tabIndex = key === stop ? 0 : -1;

      // Its ⋮ goes with it, so the rows stay one stop
      if (entry.more !== null) entry.more.tabIndex = entry.press.tabIndex;
    }
  }

  /** A row's own button, when it can be pressed. */
  #pressOf(row: Element | null | undefined) {
    const press = row?.querySelector(":scope > td > .press");

    return press instanceof HTMLButtonElement ? press : null;
  }

  /** The drawn row an event happened in. */
  #rowIn(path: readonly EventTarget[]) {
    return path
      .filter((node) => node instanceof HTMLTableRowElement)
      .find((row) => row.parentNode === this.#body);
  }

  /**
   * Fires `row-press` for a press on a pressable row, but not one on a
   * control in it, nor a drag, such as one that selects text. A double click,
   * which selects a word, fires it once.
   */
  #onPress(event: MouseEvent) {
    const down = this.#down;

    this.#down = undefined;

    if (!this.#pressing() || event.defaultPrevented || event.detail > 1) return;

    const path = event.composedPath();
    const row = this.#rowIn(path);
    const key = row?.dataset["key"];

    if (row === undefined || !key?.startsWith("row:")) return;

    const press = this.#pressOf(row);

    if (
      press === null ||
      pressedBelow<EventTarget>(
        path,
        row,
        (node) =>
          node !== press &&
          node instanceof Element &&
          node.matches(rowControls),
      )
    ) {
      return;
    }

    if (
      down !== undefined &&
      event.detail > 0 &&
      Math.hypot(event.clientX - down.x, event.clientY - down.y) > 4
    ) {
      return;
    }

    // So the keys carry on from it, and a page's overlay gives the focus back,
    // with no ring for a pointer's press
    press.toggleAttribute("data-pointed", event.detail > 0);
    press.focus({ preventScroll: true });

    this.dispatchEvent(
      new CustomEvent("row-press", {
        detail: { value: key.slice("row:".length) },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Moves between pressable rows with Up, Down, Home and End. */
  #onRowKey(event: KeyboardEvent) {
    if (
      !this.#pressing() ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      !["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)
    ) {
      return;
    }

    const path = event.composedPath();
    const row = this.#rowIn(path);
    const key = row?.dataset["key"];

    // Left to a field, a control that uses the arrows, or a popup
    if (
      row === undefined ||
      !key?.startsWith("row:") ||
      pressedBelow<EventTarget>(
        path,
        row,
        (node) =>
          node instanceof Element &&
          node.matches(
            `${typingTargets}, ${arrowOwners}, gw-popover, dialog, [popover]`,
          ),
      )
    ) {
      return;
    }

    const from = this.#indexOf.get(key.slice("row:".length));

    if (from === undefined) return;

    event.preventDefault();

    const rows = [...this.#indexOf.values()];
    const at = rows.indexOf(from);

    const to = {
      ArrowUp: rows[at - 1],
      ArrowDown: rows[at + 1],
      Home: rows[0],
      End: rows.at(-1),
    }[event.key];

    const target = to === undefined ? undefined : this.#shown[to];

    if (target?.kind !== "row") return;

    // Drawn first, when it's out of view
    this.#lastRow = target.key;
    this.#renderBody();

    const left = this.#scroller.scrollLeft;
    const drawn = this.#drawnRows.get(`row:${target.key}`);

    if (drawn?.kind !== "row") return;

    // The browser scrolls to it, but not sideways back to the first column.
    // Firefox leaves a row that's only partly in view where it is.
    drawn.press?.focus();
    drawn.press?.scrollIntoView({ block: "nearest" });
    this.#scroller.scrollLeft = left;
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
    const drawn = this.#shownColumns();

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
            this.#moreColumn ? h("td", { class: "menu-cell" }) : null,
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

    this.filterValues = listsOf(kept.filterValues) ?? this.filterValues;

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

  /** A row's own actions, none for a row without a menu. */
  #menuOf(row: TableRow): readonly MenuItem[] {
    const items = this.menu instanceof Function ? this.menu(row) : this.menu;

    return Array.isArray(items) ? items : [];
  }

  /** The row a key names, whether or not it's shown. */
  #rowOf(key: string) {
    return this.rows.find((row, index) => this.#keyOf(row, index) === key);
  }

  /** A row's name, from the column that names it. */
  #nameOf(row: TableRow, key: string) {
    const column =
      this.columns.find((each) => each.rowName) ?? this.#drawn()[0];

    const value = column === undefined ? undefined : this.#valueOf(column, row);

    return String(value ?? "") || key;
  }

  /** The drawn row with a menu a key names, if it's in view. */
  #rowElement(key: string) {
    return [...this.#body.querySelectorAll(":scope > tr[data-menu]")]
      .filter((row) => row instanceof HTMLElement)
      .find((row) => row.getAttribute("data-menu") === key);
  }

  /** Passes the context menu's events on as the table's own, for the row it's for. */
  #listenToMenu() {
    const menu = this.#contextMenu;

    // Only the menu's own events: what's in a cell, such as a
    // `gw-menu-button`, fires some of these names too, for the page to hear
    on(menu, "open", (event) => {
      if (event.target !== menu) return;

      event.stopPropagation();

      const { target } = event.detail;
      const key = target.getAttribute("data-menu");
      const row = key === null ? undefined : this.#rowOf(key);
      const items = row === undefined ? [] : this.#menuOf(row);

      if (key === null || row === undefined || items.length === 0) {
        event.preventDefault();

        return;
      }

      this.#menuFor = key;
      menu.items = items;
      menu.label = this.#nameOf(row, key);

      // The menu gives the focus back to what had it as it opened: what was
      // focused in the row, or the row itself, a pressable row's button
      const active = this.shadowRoot?.activeElement;

      if (target instanceof HTMLElement && !target.contains(active ?? null)) {
        const press = this.#pressOf(target);

        press?.setAttribute("data-pointed", "");
        (press ?? target).focus({ preventScroll: true });
      }
    });

    on(menu, "select", (event) => {
      if (event.target !== menu) return;

      event.stopPropagation();

      if (this.#menuFor === undefined) return;

      this.dispatchEvent(
        new CustomEvent("menu-select", {
          detail: { value: this.#menuFor, item: event.detail.value },
          bubbles: true,
          composed: true,
        }),
      );
    });

    on(menu, "check", (event) => {
      if (event.target !== menu) return;

      event.stopPropagation();

      if (this.#menuFor === undefined) return;

      this.dispatchEvent(
        new CustomEvent("menu-check", {
          detail: {
            value: this.#menuFor,
            item: event.detail.value,
            checked: event.detail.checked,
          },
          bubbles: true,
          composed: true,
        }),
      );
    });

    on(menu, "close", (event) => {
      if (event.target !== menu) return;

      event.stopPropagation();

      const key = this.#menuFor;

      this.#menuFor = undefined;

      // Rows drawn again while it was open replaced the one it gives the focus
      // back to: the new one takes it, unless it has gone somewhere else
      if (
        key !== undefined &&
        !event.detail.target.isConnected &&
        (document.activeElement === null ||
          document.activeElement === document.body ||
          this.shadowRoot?.activeElement === menu)
      ) {
        const row = this.#rowElement(key);

        (this.#pressOf(row) ?? row)?.focus({ preventScroll: true });
      }

      // A row drawn while the menu was open still says it is
      for (const row of this.#body.querySelectorAll(
        ":scope > tr[data-menu-open]",
      )) {
        row.removeAttribute("data-menu-open");
      }
    });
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

    const sets = this.filters.map((filter) => {
      const column = this.columns.find((each) => each.id === filter.id);

      return readFilter(
        filter,
        this.rows,
        (row) =>
          column === undefined ? row[filter.id] : this.#valueOf(column, row),
        this.filterValues[filter.id] ?? [],
      );
    });

    const { passing, nearly } = splitRows(this.rows.length, sets);

    // Over the rows at these places, each still keyed by its place among all
    const tableOf = (places: readonly number[]) =>
      constructTable({
        features,
        columns,
        data:
          places.length === this.rows.length
            ? [...this.rows]
            : places.flatMap((place) => {
                const row = this.rows[place];

                return row === undefined ? [] : [row];
              }),
        getRowId: (row, index) => this.#keyOf(row, places[index] ?? index),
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

    const table = tableOf(passing);
    const found = table.getFilteredRowModel().rows;

    this.#matched = found.length;

    if (sets.length > 0) {
      // The rows one set leaves out count towards it, if the search has them
      const near =
        this.query === "" || nearly.length === 0
          ? nearly
          : tableOf(nearly.map(({ row }) => row))
              .getFilteredRowModel()
              .rows.flatMap((row) => nearly[row.index] ?? []);

      // Counts of the rows loaded so far would be wrong while there are more
      this.#barSets = barSets(
        sets,
        this.more
          ? undefined
          : {
              passing: found.flatMap((row) => passing[row.index] ?? []),
              nearly: near,
            },
      );
      this.#barValues = Object.fromEntries(
        sets.flatMap(({ filter, on }) =>
          on.size > 0 ? [[filter.id, [...on]]] : [],
        ),
      );
    }

    if (grouping !== undefined && this.#groupMarks.size > 0) {
      // From every row, so a search doesn't drop a group's mark
      dropMarks(
        this.#groupMarks,
        this.rows.map((row) => String(this.#valueOf(grouping, row) ?? "")),
      );
    }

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
        raw: value,
        label: grouping?.groupLabel?.(value) ?? name,
        count: row.subRows.length,
        expanded,
        rows: row.subRows.map((sub) => sub.original),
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

    this.#indexOf = new Map(
      this.#shown.flatMap((shown, index) =>
        shown.kind === "row" ? [[shown.key, index] as const] : [],
      ),
    );
  }

  /** Draws the filter bar, or takes it away with the last filter. */
  #renderFilterBar() {
    if (this.filters.length === 0) {
      if (this.#filterBar === undefined) return;

      this.#sizes.unobserve(this.#filterBar);
      this.#filterBar.remove();
      this.#filterBar = undefined;
      this.#frame.classList.remove("barred");
      this.#frame.style.removeProperty("--_gw-table-above");
      this.#toolbar.append(this.#toolbarSlot);
      this.#toolbar.hidden = false;

      return;
    }

    const bar = this.#filterBar ?? this.#createFilterBar();

    bar.sets = this.#barSets;
    bar.values = this.#barValues;
    bar.query = this.query;
    bar.search = this.#search.hidden ? "none" : "always";
    bar.searchLabel = this.searchLabel;
    bar.shown = this.more ? undefined : this.#matched;
    bar.total = this.more ? undefined : this.rows.length;
    bar.countLabel = this.countLabel;
    bar.filteredCountLabel = this.filteredCountLabel;
    bar.clearLabel = this.clearLabel;
    bar.filtersLabel = this.filtersLabel;
    bar.closeLabel = this.filtersCloseLabel;
    bar.narrowBelow = this.filtersNarrowBelow;
  }

  #createFilterBar() {
    const bar = h(
      "gw-filter-bar",
      { exportparts: filterBarParts },
      this.#toolbarSlot,
    );

    // The bar's own, not one from a control in the toolbar slot
    bar.addEventListener("change", (event) => {
      if (event.target !== bar) return;

      event.stopPropagation();
      this.#onFilters(bar);
    });
    this.#filterBar = bar;
    this.#toolbar.hidden = true;
    this.#frame.classList.add("barred");
    this.#frame.prepend(bar);
    this.#sizes.observe(bar);

    return bar;
  }

  /** Takes on what the bar changed: the search, or a set's choices. */
  #onFilters(bar: GwFilterBar) {
    const { query, values } = bar;
    let part: Kept = {};

    if (query !== this.query) {
      this.query = query;
      part = { query };
    }

    if (values !== this.#barValues) {
      // With nothing on and no search it was cleared, so nothing is kept
      const cleared = query === "" && Object.keys(values).length === 0;

      this.filterValues = cleared
        ? {}
        : Object.fromEntries(
            this.filters.flatMap((filter) => {
              const kept = this.filterValues[filter.id] ?? [];
              const on = values[filter.id];

              // A set not touched keeps what it had, and one that was keeps
              // what's picked but not a choice for now
              const next =
                on === this.#barValues[filter.id]
                  ? kept
                  : takesOne(filter)
                    ? (on ?? [])
                    : [
                        ...kept.filter(
                          (value) =>
                            !this.#barSets
                              .find((set) => set.id === filter.id)
                              ?.choices.some(
                                (choice) => choice.value === value,
                              ),
                        ),
                        ...(on ?? []),
                      ];

              return next.length > 0 ? [[filter.id, next]] : [];
            }),
          );
      part = { ...part, filterValues: this.filterValues };
    }

    this.#change(part);
  }

  /**
   * Moves the focus on from a control whose row the filters took out: to the
   * same control in the row now in its place, or else to the bar.
   */
  #focusOn(gone: Element, from: Element, rows: readonly HTMLTableRowElement[]) {
    const at = Number(from.getAttribute("data-index"));

    const drawn = rows.filter((row) => row.dataset["key"]?.startsWith("row:"));

    const row =
      drawn.find((each) => Number(each.dataset["index"]) >= at) ?? drawn.at(-1);

    const cell = gone.closest("td");

    const own = ["press", "more"].find((name) => gone.classList.contains(name));

    const target =
      (cell &&
        row?.cells[cell.cellIndex]?.querySelector(
          own === undefined ? gone.localName : `button.${own}`,
        )) ??
      this.#pressOf(row) ??
      (row?.hasAttribute("tabindex") ? row : null);

    if (target instanceof HTMLElement) target.focus({ preventScroll: true });
    else if (!this.#none.hidden && this.#noneClear.isConnected) {
      this.#noneClear.focus({ preventScroll: true });
    } else this.#filterBar?.focus({ preventScroll: true });
  }

  /** Says why no row shows, with a button to clear what left them out. */
  #renderNone() {
    const text =
      this.rows.length === 0
        ? this.emptyLabel
        : Object.keys(this.#barValues).length > 0 && this.#filterBar
          ? this.noFilterMatchLabel
          : this.noMatchLabel;

    if (!this.#filterBar || this.rows.length === 0) {
      this.#none.textContent = text;

      return;
    }

    // Only put there once, so the button keeps the focus
    if (this.#noneClear.parentNode !== this.#none) {
      this.#none.replaceChildren(this.#noneText, this.#noneClear);
    }

    this.#noneText.textContent = text;
    this.#noneClear.textContent = this.clearLabel;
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
    const drawn = this.#shownColumns();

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
        this.#moreColumn
          ? h(
              "th",
              { class: "menu-cell", part: "header menu-header" },
              h("span", { class: "visually-hidden" }, this.menuLabel),
            )
          : null,
      ),
    );
  }

  /** A column's resize handle, which sets its width as it's dragged, pressed or keyed. */
  #resizeHandle(column: TableColumn) {
    const handle = h("gw-resize-handle", {
      class: "resize-handle",
      part: "resize-handle",
      exportparts: handleParts,
      line: "end",
      "double-click": "fit",
    });

    handle.label = this.resizeLabel.replaceAll("{column}", column.header);
    handle.heading = column.header;
    handle.max = widestColumn;
    handle.items = this.#menuItems();

    // The table says when its widths change; the handle's own events stay in it
    for (const type of ["input", "change", "cancel", "menu-select"]) {
      handle.addEventListener(type, (event) => event.stopPropagation());
    }

    handle.addEventListener("input", () => {
      const value = handle.value;

      if (value === undefined) return;

      this.#dragged ||= handle.hasAttribute("dragging");
      this.#live = { id: column.id, width: this.#clamp(column, value) };
      this.#applyWidths();
      this.#showGuide(column);
    });
    handle.addEventListener("change", () => {
      const dragged = this.#dragged;

      this.#live = undefined;
      this.#dragged = false;

      if (handle.value !== undefined) this.#setWidth(column, handle.value);

      // A drag's guide goes with the pointer; a key's stays while the
      // handle has the focus
      if (dragged) this.#guide.hidden = true;
      else void this.updateComplete.then(() => this.#showGuide(column));
    });
    handle.addEventListener("cancel", () => {
      this.#live = undefined;
      this.#dragged = false;
      this.#guide.hidden = true;
      this.#applyWidths();
    });
    handle.addEventListener("reset", (event) => {
      event.preventDefault();
      this.#setWidth(column, undefined);
    });
    on(handle, "menu-select", (event) => {
      if (event.detail.value === "fit")
        this.#setWidth(column, this.#fitWidth(column));
      else if (event.detail.value === "reset-all") this.#resetWidths();
    });
    handle.addEventListener("keydown", (event) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        this.#guide.hidden
      ) {
        return;
      }

      // Hiding the guide is all this Esc does, so a sheet around stays open
      event.preventDefault();
      event.stopPropagation();
      this.#guide.hidden = true;
    });
    handle.addEventListener("focusout", () => {
      if (!handle.hasAttribute("dragging")) this.#guide.hidden = true;
    });

    return handle;
  }

  /** The resize menu's entries: the handle's own, and Fit and Reset all. */
  #menuItems(): readonly ResizeMenuItem[] {
    return [
      { value: "increase", label: this.widerLabel },
      { value: "decrease", label: this.narrowerLabel },
      { value: "fit", label: this.fitLabel, icon: fitIcon },
      { value: "reset", label: this.resetWidthLabel, separator: true },
      { value: "reset-all", label: this.resetAllLabel, icon: resetAllIcon },
    ];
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
    this.#sizeColumns();
    this.#placePins();
    this.#labelHandles();
  }

  #sizeColumns() {
    const widths = { ...this.#shrunk };

    if (this.resizable) Object.assign(widths, this.#widths());

    const rules: string[] = [];

    for (const [index, column] of this.#shownColumns().entries()) {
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

      // A wide column that gives way is cut off rather than wrapped
      if (this.#givesWay(column)) {
        rules.push(`${cells} { white-space: nowrap; }`);
      }

      if (column.foldInto !== undefined && !column.pinned) {
        rules.push(
          `${cells} > .cell-content { overflow: hidden; text-overflow: ellipsis; }`,
        );
      }
    }

    this.#sized.replaceSync(
      `@layer ${componentsLayer} {\n${rules.join("\n")}\n}`,
    );
  }

  #shrinks() {
    return this.columns.some((column) => shrinkWeight(column) > 0);
  }

  /** The column this one folds under, when the table is narrow enough. */
  #foldTarget(
    column: TableColumn,
    drawn: readonly TableColumn[] = this.#drawn(),
  ) {
    return column.foldInto === undefined
      ? undefined
      : drawn.find(
          (each) =>
            each !== column &&
            each.id === column.foldInto &&
            each.foldInto === undefined,
        );
  }

  #wantsFold() {
    const drawn = this.#drawn();

    // Before the width, which would force a layout for every table
    if (
      !drawn.some((column) => this.#foldTarget(column, drawn) !== undefined)
    ) {
      return false;
    }

    const width = this.offsetWidth;

    // Unmeasured, such as while hidden, so it stays as it was
    return width === 0 ? this.#folded : width < this.foldBelow;
  }

  /** The columns with a heading and a cell of their own. */
  #shownColumns() {
    const drawn = this.#drawn();

    return this.#folded
      ? drawn.filter((column) => this.#foldTarget(column, drawn) === undefined)
      : drawn;
  }

  /**
   * A column's weight as it gives way: its own, else the most of those folded
   * under it.
   */
  #weightOf(column: TableColumn) {
    const own = shrinkWeight(column);

    if (own > 0 || !this.#folded) return own;

    return Math.max(
      0,
      ...this.#drawn()
        .filter((each) => this.#foldTarget(each) === column)
        .map(shrinkWeight),
    );
  }

  /** Whether a column, or one folded under it, gives way. */
  #givesWay(column: TableColumn) {
    return this.#weightOf(column) > 0;
  }

  /**
   * Moves a drawn row's folded columns under their targets, or back into
   * their own cells. Their content moves with them rather than being drawn
   * again, so a switch keeps its state and the focus.
   */
  #arrange(entry: DrawnRow, drawn: readonly TableColumn[]) {
    const focused = deepFocus();

    const targets = drawn.map((column) => {
      const target = this.#folded ? this.#foldTarget(column, drawn) : undefined;

      return target === undefined ? -1 : drawn.indexOf(target);
    });

    const { tr } = entry;

    // The cells coming back first, each before the next one already there
    let next: Element | null = entry.menuCell;

    for (let at = drawn.length - 1; at >= 0; at--) {
      const td = entry.tds[at];

      if (td === undefined || targets[at] !== -1) continue;

      if (td.parentNode !== tr) tr.insertBefore(td, next);

      next = td;
    }

    for (const [at, column] of drawn.entries()) {
      const holder = entry.holders[at];
      const td = entry.tds[at];
      const into = entry.holders[targets[at] ?? -1];

      if (column.foldInto === undefined || !holder || !td) continue;

      const folded = into !== undefined;
      let label = entry.labels[at];

      if (folded && label === undefined) {
        label = h("span", { class: "visually-hidden" }, `${column.header}: `);
        entry.labels[at] = label;
        holder.prepend(label);
      } else if (!folded) {
        label?.remove();
        entry.labels[at] = undefined;
      }

      holder.classList.toggle("folded-line", folded);
      holder.classList.toggle("wide", folded && column.wide === true);
      holder.classList.toggle("figures", folded && column.numeric === true);
      setAttribute(
        holder,
        "part",
        [column.pinned ? "pinned-content" : "", folded ? "folded" : ""]
          .filter(Boolean)
          .join(" ") || null,
      );

      // `moveBefore` keeps the focus and any open popover, where the browser
      // has it
      const parent: HTMLElement & {
        moveBefore?: (node: Node, child: Node | null) => void;
      } = into ?? td;

      if (into === undefined && holder.parentNode === td) continue;

      if (parent.moveBefore && parent.isConnected && holder.isConnected) {
        parent.moveBefore(holder, null);
      } else {
        parent.append(holder);
      }
    }

    // A pressable row's button stays in the first cell
    const first = drawn.findIndex((_, at) => targets[at] === -1);
    const cell = entry.tds[first];

    if (entry.press !== null && cell && entry.press.parentNode !== cell) {
      cell.prepend(entry.press);
    }

    for (const [at, td] of entry.tds.entries()) {
      if (targets[at] !== -1) td.remove();
    }

    // Where the browser couldn't move it without the focus dropping
    if (
      focused instanceof HTMLElement &&
      focused.isConnected &&
      (deepFocus() ?? document.body) === document.body
    ) {
      focused.focus({ preventScroll: true });
    }
  }

  #fitKey() {
    return `${this.#scroller.clientWidth} ${this.#table.offsetWidth}`;
  }

  #bookFit() {
    this.#fitBooked ||= requestAnimationFrame(() => {
      this.#fitBooked = 0;
      this.#fit();
    });
  }

  /**
   * Narrows the `shrink` columns by as much as the table is wider than its
   * frame, no further than their headings. Measured with nothing wrapped or
   * narrowed, so they give way before a `wide` column wraps.
   */
  #fit() {
    const set = this.resizable ? this.#widths() : {};

    const shrinking = this.#shownColumns().filter(
      (column) => this.#givesWay(column) && set[column.id] === undefined,
    );

    // Before the frame is measured, so a table without them is left alone
    if (shrinking.length === 0 && Object.keys(this.#shrunk).length === 0) {
      return;
    }

    const scroller = this.#scroller;
    const view = scroller.clientWidth;

    if (view === 0) return;

    const { scrollLeft, scrollTop } = scroller;

    // Held, so neither the frame nor the page clamps its scroll meanwhile
    scroller.style.height = `${scroller.offsetHeight}px`;
    this.#shrunk = {};
    this.#sizeColumns();
    this.#table.classList.add("measuring");

    const over = this.#table.offsetWidth - view;

    const sizes = shrinking.map((column) => {
      const natural = this.#headCells.get(column.id)?.offsetWidth ?? 0;

      return {
        id: column.id,
        natural,
        give: Math.max(0, natural - this.#minWidth(column)),
        weight: this.#weightOf(column),
      };
    });

    const total = sizes.reduce((sum, { give }) => sum + give, 0);
    // A pixel more, as the widths measured are rounded
    const cut = over > 0 ? Math.min(over + 1, total) : 0;
    const giving = sizes.filter(({ give }) => cut > 0 && give > 0);
    const cuts = sharedCuts(giving, cut);

    this.#shrunk = Object.fromEntries(
      giving.map(({ id, natural }) => [
        id,
        Math.floor(natural - (cuts.get(id) ?? 0)),
      ]),
    );
    this.#table.classList.remove("measuring");
    this.#sizeColumns();
    scroller.style.height = "";
    scroller.scrollLeft = scrollLeft;
    scroller.scrollTop = scrollTop;
    this.#placePins();
    this.#labelHandles();
    this.#fitted = this.#fitKey();
  }

  /** Puts a `shrink` cell's whole text in a tooltip where it's cut off. */
  #titleCut(target: EventTarget | null) {
    if (!(target instanceof Element)) return;

    const cell = target.closest('tr[part="row"] > td[part~="cell"]');

    if (!(cell instanceof HTMLTableCellElement)) return;

    const column = this.#shownColumns()[cell.cellIndex];

    if (column === undefined || !this.#givesWay(column)) return;

    // Its own box, not that of a column folded under it
    const holder =
      cell.querySelector(
        ":scope > .pinned-content, :scope > .cell-content:not(.folded-line)",
      ) ?? cell;

    const lines = holder.querySelectorAll(":scope > .folded-line");

    // Each line on its own, as each is cut off on its own
    for (const line of [holder, ...lines]) {
      const own = [...line.childNodes]
        .flatMap((node) =>
          node instanceof Element && node.classList.contains("folded-line")
            ? []
            : [node.textContent],
        )
        .join("");

      const text =
        line.scrollWidth > line.clientWidth ? own : cutWithin(line).join(" ");

      setAttribute(line, "title", text.trim() || null);
    }
  }

  /** Each handle's value: its column's width now, and the least it can be. */
  #labelHandles() {
    for (const column of this.#shownColumns()) {
      const handle = this.#headCells
        .get(column.id)
        ?.querySelector("gw-resize-handle");

      if (handle === null || handle === undefined) continue;

      handle.value = Math.round(this.#widthOf(column));
      handle.min = this.#minWidth(column);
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
    const index = this.#shownColumns().indexOf(column);
    let widest = 0;

    for (const row of this.#body.querySelectorAll("tr[part=row]")) {
      const cell = row.children[index];

      if (!(cell instanceof HTMLElement)) continue;

      const style = getComputedStyle(cell);

      const holder =
        cell.querySelector(":scope > .cell-content") ??
        cell.querySelector(":scope > .pinned-content:has(> .folded-line)") ??
        cell;

      widest = Math.max(
        widest,
        Math.max(
          textWidth(holder),
          ...[...holder.querySelectorAll(":scope > .folded-line")].map(
            textWidth,
          ),
        ) +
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

  /** How many cells a row spans: the columns drawn and the ⋮'s. */
  #span() {
    return this.#shownColumns().length + (this.#moreColumn ? 1 : 0);
  }

  /** A group's heading: a button that folds it, its name and a chip counting its rows. */
  #createGroup(group: Extract<Shown, { readonly kind: "group" }>): DrawnGroup {
    const label = h("span", { part: "group-label" });
    const count = h("gw-chip", { part: "group-count" });

    const toggle = h(
      "button",
      { type: "button", class: "group-toggle", part: "group-toggle" },
      createIcon(chevronIcon, { part: "group-chevron" }),
      label,
      count,
    );

    const entry: DrawnGroup = {
      kind: "group",
      tr: h(
        "tr",
        { class: "group", part: "group" },
        h("td", { colspan: this.#span() }, toggle),
      ),
      toggle,
      label,
      count,
      extra: null,
      extraShown: undefined,
      value: group.value,
      revision: -1,
    };

    toggle.addEventListener("click", () => this.#toggleGroup(entry.value));

    return entry;
  }

  #updateGroup(
    entry: DrawnGroup,
    group: Extract<Shown, { readonly kind: "group" }>,
  ) {
    entry.value = group.value;
    setAttribute(entry.toggle, "aria-expanded", String(group.expanded));

    if (entry.label.textContent !== group.label) {
      entry.label.textContent = group.label;
    }

    this.#updateMark(entry, group);

    if (entry.count.textContent !== String(group.count)) {
      entry.count.textContent = String(group.count);
    }

    this.#updateExtra(entry, group.rows);
  }

  /** The grouped column's `groupMark`, before the group's name. */
  #updateMark(
    entry: DrawnGroup,
    group: Extract<Shown, { readonly kind: "group" }>,
  ) {
    const mark = this.columns
      .find((column) => column.id === this.group)
      ?.groupMark?.(group.raw);

    if (mark === undefined) {
      entry.toggle.querySelector(":scope > gw-mark")?.remove();

      return;
    }

    const element = keptMark(this.#groupMarks, group.value, mark, group.label);

    if (entry.label.previousSibling !== element) entry.label.before(element);
  }

  /** The grouped column's `groupExtra`, after the group's name. */
  #updateExtra(entry: DrawnGroup, rows: readonly TableRow[]) {
    const was = entry.extraShown;

    const extra = this.columns
      .find((column) => column.id === this.group)
      ?.groupExtra?.(rows, was);

    // The same node is left where it is, and the same text as it reads
    if (
      extra === was &&
      !(extra instanceof Node && extra.parentNode !== entry.extra)
    ) {
      return;
    }

    entry.extraShown = extra;

    if (extra === undefined) {
      entry.extra?.remove();
      entry.extra = null;

      return;
    }

    if (entry.extra === null) {
      entry.extra = h("span", { class: "group-extra", part: "group-extra" });
      entry.count.before(entry.extra);
    }

    entry.extra.replaceChildren(extra);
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

    // Only what's drawn this time is kept, so a long list never piles them up
    const kept = new Map<string, Drawn>();

    const placed = items.flatMap((item) => {
      const shown = this.#shown[item.index];

      if (shown === undefined) return [];

      const name = `${shown.kind}:${shown.key}`;
      let id = name;

      // Rows whose keys collide are each drawn, rather than sharing one
      for (let copy = 2; kept.has(id); copy++) id = `${name}#${copy}`;

      const was = this.#drawnRows.get(id);

      const entry =
        was ??
        (shown.kind === "group"
          ? this.#createGroup(shown)
          : this.#createRow(drawn));

      kept.set(id, entry);

      // A row with new content starts at the height its key last had, until
      // it's measured: what's in its cells can draw later, and until then the
      // frame would shrink and its scroll clamp
      let settling = was === undefined;

      // Before `cell` is asked, so it's where it stays
      if (entry.kind === "row" && entry.layout !== this.#layout) {
        entry.layout = this.#layout;
        this.#arrange(entry, drawn);
      }

      if (entry.kind === "group") {
        const cell = entry.tr.cells[0];

        if (cell !== undefined) cell.colSpan = this.#span();
      }

      if (entry.revision !== this.#revision) {
        entry.revision = this.#revision;
        setAttribute(entry.tr, "data-index", item.index);

        if (shown.kind === "group" && entry.kind === "group") {
          this.#updateGroup(entry, shown);
        } else if (shown.kind === "row" && entry.kind === "row") {
          settling = this.#updateRow(entry, shown, drawn) || settling;
        }
      }

      if (settling) entry.tr.style.height = `${item.size}px`;

      entry.tr.dataset["key"] = name;

      return [{ tr: entry.tr, item }];
    });

    this.#drawnRows = kept;

    const rows = placed.map(({ tr }) => tr);
    const margin = virtualizer.options.scrollMargin;

    if (!this.contained) this.#bodyMargin = margin;

    const span = this.#span();

    this.#beforeCell.colSpan = span;
    this.#beforeCell.style.height = `${Math.max(0, before - margin)}px`;
    this.#afterCell.colSpan = span;
    this.#afterCell.style.height = `${Math.max(0, virtualizer.getTotalSize() - (after - margin))}px`;

    let gaps = 0;

    const next = [
      this.#before,
      ...placed.flatMap(({ tr, item }, at) => {
        const end = placed[at - 1]?.item.end ?? item.start;
        const gap = item.start - end;

        return gap > 0 ? [this.#gapRow(gaps++, gap), tr] : [tr];
      }),
      this.#after,
      ...this.#skeletons,
    ];

    const wanted = new Set<Element>(next);

    // A focused row, its button or its ⋮ keeps the focus as it's drawn again
    const active = this.shadowRoot?.activeElement;
    const activeRow = active?.closest('tr[data-key^="row:"]');

    const control =
      active === activeRow
        ? ":scope"
        : ["press", "more"].find((part) => active?.part.contains(part));

    // Only the rows coming into view or leaving it are added or taken off:
    // moving the rest too makes the browser style and lay them all out again,
    // which drops frames as it scrolls
    const leaving = [...this.#body.children].filter(
      (child) => !wanted.has(child),
    );

    for (const child of leaving) child.remove();

    this.#place(next);

    if (activeRow && control !== undefined && active && !active.isConnected) {
      const row = rows.find(
        (each) => each.dataset["key"] === activeRow.getAttribute("data-key"),
      );

      const target =
        control === ":scope" ? row : row?.querySelector(`button.${control}`);

      if (target instanceof HTMLElement) target.focus({ preventScroll: true });
    }

    if (
      this.#filterBar &&
      activeRow &&
      active &&
      !active.isConnected &&
      !this.#indexOf.has(
        activeRow.getAttribute("data-key")?.slice("row:".length) ?? "",
      )
    ) {
      this.#focusOn(active, activeRow, rows);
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

      // Before the rows are measured, as the widths set their heights. Not as
      // they scroll: a fit costs two layouts, and a row that widens the table
      // is seen by the size watch
      if (this.#unfitted) {
        this.#unfitted = false;
        this.#fit();
      }

      for (const row of connected) virtualizer.measureElement(row);

      this.#placeThumb();
    });

    this.#markRows();

    virtualizer._willUpdate();
  }

  /** A row's cells and ⋮'s cell, empty until it's brought up to date. */
  #createRow(drawn: readonly TableColumn[]): DrawnRow {
    const tr = h("tr", { part: "row" });

    const tds = drawn.map((column) =>
      h("td", { class: cellClass(column), part: "cell" }),
    );

    const holders = tds.map((cell, at) => {
      const column = drawn[at];

      // A column that folds keeps its content in a box that moves
      const holder = column?.pinned
        ? h("div", { class: "pinned-content", part: "pinned-content" })
        : column?.foldInto === undefined
          ? cell
          : h("div", { class: "cell-content" });

      if (holder !== cell) cell.append(holder);

      tr.append(cell);

      return holder;
    });

    const menuCell = this.#moreColumn
      ? h("td", { class: "menu-cell", part: "cell menu-cell" })
      : null;

    if (menuCell !== null) tr.append(menuCell);

    return {
      kind: "row",
      tr,
      holders,
      tds,
      labels: [],
      layout: 0,
      cells: [],
      menuCell,
      more: null,
      press: null,
      revision: -1,
    };
  }

  /**
   * Brings a drawn row up to date in place: its menu, its ⋮ and each cell,
   * its column's `cell` or its value as text. Says whether a cell's content
   * was replaced.
   */
  #updateRow(
    entry: DrawnRow,
    shown: Extract<Shown, { readonly kind: "row" }>,
    drawn: readonly TableColumn[],
  ) {
    const { row, key } = shown;
    const { tr } = entry;
    const menu = this.#hasMenus && this.#menuOf(row).length > 0;
    const pressing = this.#pressing();
    // A pressable row's button takes its menu keys, rather than a second stop
    const rowStop = menu && !pressing;
    let replaced = false;

    setAttribute(tr, "data-menu", menu ? key : null);
    setAttribute(tr, "data-menu-open", menu && key === this.#menuFor);
    setAttribute(tr, "tabindex", rowStop ? 0 : null);
    setAttribute(
      tr,
      "aria-keyshortcuts",
      rowStop ? "Shift+F10 ContextMenu" : null,
    );
    setAttribute(tr, "data-press", pressing);

    if (pressing) {
      if (entry.press === null) {
        entry.press = h("button", {
          type: "button",
          class: "press",
          part: "press",
        });
        tr.cells[0]?.prepend(entry.press);
      }

      setAttribute(entry.press, "aria-label", this.#nameOf(row, key));
      setAttribute(
        entry.press,
        "aria-keyshortcuts",
        menu ? "Shift+F10 ContextMenu" : null,
      );
    }

    for (const [at, holder] of entry.holders.entries()) {
      const column = drawn[at];

      if (column === undefined) continue;

      const was = entry.cells[at];
      const active = this.shadowRoot?.activeElement;

      // Read before `cell` runs, which may move what has the focus
      const focus =
        active && holder.contains(active) ? focusPlace(holder) : undefined;

      const cell =
        column.cell === undefined
          ? String(this.#valueOf(column, row) ?? "")
          : column.cell(row, was);

      // The same node is left where it is, and the same text as it reads
      if (
        cell !== was ||
        ((cell instanceof Element || cell instanceof CharacterData) &&
          cell.parentNode !== holder)
      ) {
        // All but a pressable row's button, which shares the first cell, and
        // the columns folded under this one and its own hidden heading
        const own: (Node | null | undefined)[] = [
          entry.press,
          entry.labels[at],
          ...entry.holders,
        ];

        for (const child of Array.from(holder.childNodes)) {
          if (!own.includes(child)) child.remove();
        }

        holder.insertBefore(
          cell instanceof Node ? cell : document.createTextNode(cell),
          Array.from(holder.children).find((child) =>
            entry.holders.some((each) => each === child),
          ) ?? null,
        );
        entry.cells[at] = cell;
        replaced = true;
      }

      // Taken out with the old content, rather than moved somewhere by the app
      if (focus && (deepFocus() ?? document.body) === document.body) {
        (atPlace(holder, focus) ?? entry.press ?? entry.more ?? tr).focus({
          preventScroll: true,
        });
      }
    }

    this.#updateMore(entry, menu ? shown : undefined);

    return replaced;
  }

  /** Gives a row with a menu its ⋮, named for it, or takes it away. */
  #updateMore(
    entry: DrawnRow,
    shown: Extract<Shown, { readonly kind: "row" }> | undefined,
  ) {
    if (shown === undefined || entry.menuCell === null) {
      entry.more?.remove();
      entry.more = null;

      return;
    }

    // The context menu around the table opens the menu from its press
    if (entry.more === null) {
      entry.more = h(
        "button",
        {
          type: "button",
          class: "more",
          part: "more",
          "data-menu-trigger": true,
          "aria-haspopup": "menu",
        },
        createIcon(menuMoreIcon, { part: "more-icon" }),
      );
      entry.menuCell.append(entry.more);
    }

    setAttribute(
      entry.more,
      "aria-label",
      `${this.menuLabel}: ${this.#nameOf(shown.row, shown.key)}`,
    );
    setAttribute(entry.more, "title", this.menuLabel);
  }

  /** The spacer standing in for rows left out between two drawn ones. */
  #gapRow(at: number, height: number) {
    const row = (this.#gaps[at] ??= h(
      "tr",
      { class: "spacer", "aria-hidden": "true" },
      h("td"),
    ));

    const cell = row.cells[0];

    if (cell !== undefined) {
      cell.colSpan = this.#span();
      cell.style.height = `${height}px`;
    }

    return row;
  }

  /**
   * Puts the body's rows in order around the one with the focus or an open
   * popover, which never moves: a row taken out of the table drops its focus
   * and closes its popovers. A second such row may still have to move, which
   * `moveBefore` does without loss in the browsers that have it.
   */
  #place(next: readonly HTMLTableRowElement[]) {
    const active = this.shadowRoot?.activeElement;

    const still =
      next.find((row) => active && row.contains(active)) ??
      next.find((row) => row.querySelector(":popover-open, [open]")) ??
      this.#before;

    const body: HTMLTableSectionElement & {
      moveBefore?: (node: Node, child: Node | null) => void;
    } = this.#body;

    const put = (row: Element, before: Element | null) => {
      if (body.moveBefore && row.parentNode === body) {
        body.moveBefore(row, before);
      } else {
        body.insertBefore(row, before);
      }
    };

    if (still.parentNode !== body) body.append(still);

    const at = next.indexOf(still);
    let last: Element = still;

    for (const row of next.slice(0, at).reverse()) {
      if (last.previousElementSibling !== row) put(row, last);

      last = row;
    }

    last = still;

    for (const row of next.slice(at + 1)) {
      if (last.nextElementSibling !== row) put(row, last.nextElementSibling);

      last = row;
    }
  }

  protected override create(root: ShadowRoot) {
    this.#listenToMenu();
    this.#search.addEventListener("input", () => {
      this.query = this.#search.value;
      this.#change({ query: this.query });
    });
    this.#noneClear.addEventListener("click", () => {
      // The button goes with what it cleared, so the bar takes the focus
      this.#filterBar?.clear();
      this.#filterBar?.focus({ preventScroll: true });
    });
    this.#scroller.addEventListener("scroll", () => this.#placeThumb(), {
      passive: true,
    });
    this.#thumb.addEventListener("pointerdown", (event) =>
      this.#dragThumb(event),
    );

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
    root.append(this.#toolbar, this.#frame);

    // Only a mouse drags to a click, and a tap's click may be moved onto the
    // button by the browser
    this.#body.addEventListener("pointerdown", (event) => {
      this.#down =
        event.pointerType === "mouse"
          ? { x: event.clientX, y: event.clientY }
          : undefined;
    });
    this.#body.addEventListener("click", (event) => this.#onPress(event));
    this.#body.addEventListener("pointerover", ({ target }) =>
      this.#titleCut(target),
    );
    this.#body.addEventListener("keydown", (event) => this.#onRowKey(event));

    // The ring comes back with a key, or as the focus moves off
    for (const type of ["keydown", "focusout"]) {
      this.#body.addEventListener(type, ({ target }) => {
        if (
          target instanceof Element &&
          (type === "keydown" || this.shadowRoot?.activeElement !== target)
        ) {
          target.removeAttribute("data-pointed");
        }
      });
    }

    // Where Tab comes back to: the row whose button took the focus, or the one
    // it left the rows from. Tabbing through the rows' own controls leaves it
    for (const type of ["focusin", "focusout"] as const) {
      this.#body.addEventListener(type, (event) => {
        const { target, relatedTarget } = event;
        const key = this.#rowIn(event.composedPath())?.dataset["key"];

        if (
          !this.#pressing() ||
          !key?.startsWith("row:") ||
          (type === "focusin"
            ? !(target instanceof Element && target.matches(".press"))
            : relatedTarget instanceof Node &&
              this.#body.contains(relatedTarget))
        ) {
          return;
        }

        this.#lastRow = key.slice("row:".length);
        this.#markRows();
      });
    }
  }

  protected override update(changed: ReadonlySet<string>) {
    // Rows sorted, searched, folded or arriving slide to their new places;
    // a change of columns or grouping redraws the table, and scrolling only
    // brings rows into view
    const moved = [
      "rows",
      "sort",
      "descending",
      "query",
      "filters",
      "filterValues",
      "toggledGroups",
    ].some((name) => changed.has(name));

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
      "filters",
      "filterValues",
      "group",
      "groupsCollapsed",
      "toggledGroups",
      "rowKey",
      "menu",
      "menuTrigger",
      "menuLabel",
    ];

    // The picked row is where Tab goes once the page moves it
    if (changed.has("currentRow")) this.#lastRow = undefined;

    // A new starting state starts every group from it again, unless the
    // groups toggled from it came with it
    if (changed.has("groupsCollapsed") && !changed.has("toggledGroups")) {
      this.toggledGroups = [];
    }

    // What was kept wins over how the page starts it
    if (changed.has("storageKey") && this.storageKey !== "") this.#restore();

    if (changed.has("contained") && this.isConnected) this.#mount();

    const folding =
      ["columns", "rows", "group", "foldBelow", "folded"].some((name) =>
        changed.has(name),
      ) && this.#wantsFold() !== this.#folded;

    if (folding) {
      this.#folded = !this.#folded;
      this.#table.toggleAttribute("data-folded", this.#folded);
      this.#layout++;
    }

    if (changed.has("columns")) this.#warnColumns();

    // With filters, `more` also says whether the choices are counted
    const process =
      data.some((name) => changed.has(name)) ||
      (changed.has("more") && this.filters.length > 0);

    if (process) {
      this.#process();
      this.#revision++;
    }

    if (changed.has("rows") || changed.has("menu")) {
      this.#hasMenus = this.rows.some((row) => this.#menuOf(row).length > 0);
      // With no menus the browser's own menu stays, and so does text selection
      // on a touch screen
      setAttribute(this.#contextMenu, "disabled", !this.#hasMenus);
    }

    const moreColumn = this.#hasMenus && this.menuTrigger !== "none";
    const moreChanged = moreColumn !== this.#moreColumn;

    this.#moreColumn = moreColumn;

    // A change of which cells there are draws every row again
    if (
      moreChanged ||
      ["columns", "group", "rowKey", "pressableRows"].some((name) =>
        changed.has(name),
      )
    ) {
      this.#drawnRows.clear();
    }

    if (
      folding ||
      moreChanged ||
      changed.has("menuLabel") ||
      changed.has("columns") ||
      changed.has("sort") ||
      changed.has("descending") ||
      changed.has("group") ||
      changed.has("resizable") ||
      [
        "resizeLabel",
        "widerLabel",
        "narrowerLabel",
        "fitLabel",
        "resetWidthLabel",
        "resetAllLabel",
      ].some((name) => changed.has(name))
    ) {
      this.#renderHead();
      this.#applyWidths();
    } else if (changed.has("columnWidths")) {
      this.#applyWidths();
    }

    if (
      folding ||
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

    this.#renderFilterBar();

    // Skeleton rows stand in for what's still to load, rather than saying
    // there's nothing
    this.#none.hidden = this.#matched > 0 || this.more;
    this.#renderNone();

    // New skeleton rows with each page, rather than the old ones pushed down
    // past the rows that took their place, which reads as a layout shift
    const skeletons =
      folding ||
      moreChanged ||
      ["more", "moreRows", "columns", "group", "rows"].some((name) =>
        changed.has(name),
      );

    if (skeletons) this.#renderSkeletons();

    // New rows, or none left to load, answer what was asked
    if (changed.has("rows") || changed.has("more")) {
      this.#asked = false;
      setAttribute(this.#table, "aria-busy", null);
    }

    this.#renderBody();

    if (
      folding ||
      data.some((name) => changed.has(name)) ||
      changed.has("columnWidths") ||
      changed.has("resizable")
    ) {
      this.#unfitted = true;
    }

    slide?.();

    // The open menu follows its row's new items, such as a checkbox's state
    if (
      this.#menuFor !== undefined &&
      ["rows", "menu", "rowKey"].some((name) => changed.has(name))
    ) {
      const row = this.#rowOf(this.#menuFor);
      const items = row === undefined ? [] : this.#menuOf(row);

      if (items.length === 0) this.#contextMenu.close();
      else this.#contextMenu.items = items;
    }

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
