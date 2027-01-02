/**
 * `gw-option-list`: the searchable, windowed list behind the select and the
 * command menu.
 * Docs: https://groundwork.timmo.dev/components/option-list
 *
 * @module
 */
import { noKeyboardQuery } from "./adaptive.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-chip.js";
import type {} from "./gw-context-menu.js";
import type { GwMark } from "./gw-mark.js";
import type {} from "./gw-spinner.js";
import { listIndex } from "./keys.js";
import { setMark } from "./kept-mark.js";
import type { MarkData } from "./mark.js";
import { menuMoreIcon, type MenuItem } from "./menu.js";
import { measureLayout, motionDuration, reducedMotion } from "./motion.js";
import {
  buildOptionTree,
  flattenOptions,
  hasOptionChildren,
  valuesBesideMarks,
} from "./option-tree.js";
import { type Marks, rankOptions } from "./rank.js";
import {
  base,
  createIcon,
  listPadding,
  rowPadding,
  targetArea,
  type Tone,
} from "./styles.js";
import { createTreeSvg } from "./tree-lines.js";

/** One choice in a select or command menu. */
export interface OptionItem {
  readonly value: string;
  readonly label: string;
  /** A second line under the label. */
  readonly description?: string;
  /** SVG path data for an icon before the label. */
  readonly icon?: string;
  /** A `gw-mark` in the icon's place, such as a project's. Its name is the label unless it gives one. */
  readonly mark?: MarkData;
  /** Options with the same group are listed together under its name. */
  readonly group?: string;
  /**
   * A `gw-mark` before the heading of this option's `group`. One option of the
   * group giving it is enough. Its name is the group's unless it gives one.
   */
  readonly groupMark?: MarkData;
  /**
   * Words that also match a search, but aren't shown: what the option is
   * for, in the words someone would search with. A ranked search counts
   * them below the label and description.
   */
  readonly keywords?: readonly string[];
  /**
   * Multiplies the option's score in a ranked search, such as 1.6 for what
   * the current page is about or 0.7 for a kind that matters less. Defaults
   * to 1.
   */
  readonly weight?: number;
  /**
   * Shows the option whatever the search, before the rest, for results an
   * app works out from the search itself, such as the places a pasted link
   * opens.
   */
  readonly pinned?: boolean;
  /** Colors shown as small swatches, such as a theme's palette. */
  readonly swatches?: readonly string[];
  /** One color shown as a dot before the label, such as a tag's color. */
  readonly swatch?: string;
  /** A chip's text at the end of the row, such as a live status. */
  readonly chip?: string;
  /** The chip's tone. Defaults to `neutral`. */
  readonly chipTone?: Tone;
  /**
   * Icons before the chip's text, in order, as SVG path data. A chip with
   * icons and no `chip` text is icon-only.
   */
  readonly chipIcons?: readonly string[];
  /** Puts a `gw-spinner` before the chip's icons, for work in progress. */
  readonly chipBusy?: boolean;
  /**
   * The chip's tooltip and accessible name, such as `Working · 12% context
   * used`. Set it when icons carry the meaning.
   */
  readonly chipLabel?: string;
  /** Nested options shown under this option with tree connectors. */
  readonly children?: readonly OptionItem[];
  /**
   * The option's own actions, such as Archive or Rename: right-click, a long
   * press or the menu key on it opens them in a `gw-context-menu`, and a ⋮
   * button on the row does too. Choosing one fires `menu-select`.
   */
  readonly menu?: readonly MenuItem[];
  /**
   * Shows the option but stops it being picked, such as one that isn't
   * available here. Say why in its `description`.
   */
  readonly disabled?: boolean;
  /** Marks an option that opens another step, with a chevron at its end. */
  readonly next?: boolean;
}

// MDI's magnify and check
const searchIcon =
  "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z";

const checkIcon = "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z";

// MDI's chevron-right, turned down while a branch is unfolded, and at the
// end of an option that leads to another step
const chevronIcon =
  "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";

/** The keys that open the focused row's menu. */
const isMenuKey = (event: KeyboardEvent) =>
  event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey);

// Every row kind has a fixed height, so the list knows where each row sits
// without measuring and only renders the ones in view. An app sets other
// heights, in pixels, through the --gw-option-list-*-height properties. With
// `wrap` they're each option's least height and first guess, and the rows are
// measured as they're drawn
const optionHeight = 40;
const describedHeight = 52;
const groupHeight = 32;

/** The most options or headings `contentWidth` draws to find the widest. */
const widestDrawn = 20;

/** How much larger the page's text is than the default 16px, never smaller. */
const textScale = () =>
  Math.max(
    1,
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize) /
      16 || 1,
  );

/** For `gw-select`, whose popup is as wide as its list needs. @internal */
export const contentWidth = Symbol("contentWidth");
const overscan = 6;
const pageSize = 8;

type Row =
  | { readonly kind: "group"; readonly label: string }
  | {
      readonly kind: "option";
      readonly option: OptionItem;
      readonly index: number;
      readonly depth: number;
      readonly guides: readonly boolean[];
      readonly end: boolean;
      /** Whether it has nested options to show, those a search kept. */
      readonly branch: boolean;
      /** Whether it or a sibling is a branch, so their labels line up. */
      readonly branchSiblings: boolean;
      readonly folded: boolean;
    };

const createTreeSlot = (kind: "guide" | "branch" | "end" | "arm" | "empty") => {
  const slot = h("span", { class: "tree-slot" });

  if (kind === "empty") return slot;

  slot.append(
    kind === "guide"
      ? createTreeSvg(24, 48, [12, 0, 12, 48])
      : kind === "arm"
        ? createTreeSvg(24, 48, [0, 24, 22, 24])
        : createTreeSvg(
            24,
            48,
            [12, 0, 12, kind === "end" ? 24 : 48],
            [12, 24, 22, 24],
          ),
  );

  return slot;
};

/** Whether an option contains the query anywhere, as `match="contains"` filters. */
const contains = (option: OptionItem, query: string) =>
  option.pinned === true ||
  [
    option.label,
    option.description,
    option.group,
    option.value,
    ...(option.keywords ?? []),
  ].some((text) => text?.toLowerCase().includes(query) ?? false);

/** Text with each run of matched characters in a `mark`, for a ranked search. */
const marked = (text: string, positions: readonly number[] | undefined) => {
  if (positions === undefined || positions.length === 0) return [text];

  const at = new Set(positions);
  const pieces: (string | HTMLElement)[] = [];
  let start = 0;

  while (start < text.length) {
    const inMark = at.has(start);
    let end = start + 1;

    while (end < text.length && at.has(end) === inMark) end += 1;

    const piece = text.slice(start, end);

    pieces.push(inMark ? h("mark", { part: "match" }, piece) : piece);
    start = end;
  }

  return pieces;
};

let lastList = 0;

/**
 * The searchable, keyboard-driven list behind `gw-select` and
 * `gw-command-menu`. Only the rows in view are rendered, so it stays quick
 * with thousands of options. Type to search, move with the arrow keys, Home,
 * End and Page Up or Down, and pick with Enter or a click; it fires `pick`
 * with the option's value. Call `reset()` each time it's shown. Without
 * `search`, Tab stops on the list itself and the same keys work from there.
 *
 * The search ranks by default: each word has to match somewhere, best
 * matches first, with abbreviations such as `shp` for "Shepherd", and the
 * matched letters highlighted. An option's `weight` and the list's `boost`
 * raise or lower its score. `match="contains"` keeps the options in their
 * order and only hides those that don't contain the search.
 *
 * With `multiple`, every value in `values` is marked as chosen and the list
 * is announced as multi-select; the owner toggles `values` on each `pick`.
 *
 * `groups` narrows it to the options in those groups, as the command menu's
 * chips do, keeping `pinned` options and the search. Put controls of your
 * own between the search field and the list in the `filters` slot.
 *
 * With `foldable`, each option with nested `children` gets a chevron that
 * folds them away, and the list becomes a tree: Right unfolds the active
 * option or moves to its first child, Left folds it or moves to its parent.
 * The folded options' values are in `folded`, which the app sets back from
 * wherever it keeps them; `fold` fires each time someone folds or unfolds
 * one. A search shows its matches in folded branches too, without changing
 * `folded`, and folding during a search lasts only as long as it.
 *
 * An option with `menu` has actions of its own: right-click it, long-press
 * it, or press the ContextMenu key or Shift+F10 while it's active, and its
 * items open in a `gw-context-menu` there. Since those are hidden, its row
 * also has a ⋮ button that opens the same menu, shown on the active and
 * chosen rows and while the menu is open, and always on a touch screen;
 * `menu-trigger` changes that. Choosing an item fires `menu-select` with the
 * option's `value` and the item's, and a checkbox item fires `menu-check`.
 * Options without `menu` keep the browser's own menu.
 *
 * An option with `next` leads to another step and ends in a chevron; the app
 * shows that step when it's picked. A label or description stays on one line
 * unless the list has `wrap`.
 *
 * The first option, or the chosen one, starts active, so Enter picks it. With
 * `no-initial-active` none does until a key or the mouse moves to one, or a
 * search is typed, for a list that's one choice among other things on
 * screen.
 *
 * With `focus-search="none"` the list is driven from outside, such as from a
 * text box that keeps the focus, as `gw-suggestions` does: it never takes the
 * focus, on `reset()` or on a press. Leave `search` off, set `query` to
 * search, move with `move(by)`, pick with `pickActive()` and read the active
 * option from `active`. Options show no menus then, since a menu takes the
 * focus.
 *
 * @element gw-option-list
 * @summary A searchable, windowed list of options.
 *
 * @attr {OptionItem[]} options - The options, as JSON.
 * @attr {string} value - The selected option's value.
 * @attr {boolean} multiple - Marks every value in `values` as chosen, for picking several.
 * @attr {string[]} values - The chosen values with `multiple`, as JSON.
 * @attr {string} label - The list's accessible name.
 * @attr {boolean} search - Shows a search field above the list.
 * @attr {string} placeholder - The search placeholder. Defaults to `Search`.
 * @attr {string} no-match-label - What it says when the search matches nothing, for an app in another language. Defaults to `No matches`.
 * @attr {"ranked"|"contains"} match - How the search matches: `ranked` orders by how well each option matches, `contains` keeps the list's order. Defaults to `ranked`.
 * @attr {string[]} groups - Shows only the options in these groups, and `pinned` ones, as JSON. Empty, the default, shows every group.
 * @attr {"auto"|"always"|"never"|"none"} focus-search - Whether `reset()` focuses the search field or the list. `auto` focuses the search field unless the device likely has no keyboard (`noKeyboardQuery`), such as a phone, so its on-screen keyboard only comes up when the field is tapped. `never` focuses the list, and `none` neither, nor does anything else in it, for a list driven from outside. Defaults to `auto`.
 * @attr {boolean} foldable - Gives each option with nested `children` a chevron that folds them away, and makes the list a tree.
 * @attr {string[]} folded - The values of the options whose children are folded away, with `foldable`, as JSON. The list updates it as someone folds and unfolds, and fires `fold`.
 * @attr {"auto"|"always"|"none"} menu-trigger - When an option with `menu` shows its ⋮ button: `auto` on the active and chosen rows and while its menu is open, and always on a touch screen; `always` on every such row; `none` never, only where the same actions show elsewhere on the page. Defaults to `auto`.
 * @attr {string} menu-label - The ⋮ button's tooltip, for an app in another language. Defaults to `More actions`.
 * @attr {boolean} wrap - Wraps each option's label and description to two lines before they're cut with an ellipsis, rows growing to fit, with the whole label as its tooltip. Without it each stays on one line.
 * @attr {boolean} no-initial-active - Marks no option as active until a key or the mouse moves to one, or a search is typed, so Enter can't pick one unseen. A chosen option still starts active.
 * @prop {(option: OptionItem) => number} boost - Multiplies each option's score in a ranked search, such as by how recently it was picked.
 * @prop {string} query - What's searched for. Setting it ranks the options as typing does and makes the first one active, without firing `search`.
 *
 * @slot filters - Controls between the search field and the list, such as chips that set `groups`.
 *
 * @csspart search - The search field's row.
 * @csspart search-icon - The magnifier before the search field.
 * @csspart search-input - The search field.
 * @csspart listbox - The scrolling list, a tree with `foldable`.
 * @csspart option - Each option.
 * @csspart tree - The branch connector lines before a nested option.
 * @csspart fold - The chevron button that folds an option's children, with `foldable`.
 * @csspart fold-icon - The chevron in it, which turns down while they show.
 * @csspart option-icon - An option's icon.
 * @csspart mark - An option's `gw-mark`.
 * @csspart swatch - An option's color dot.
 * @csspart label - An option's label.
 * @csspart group - Each group heading.
 * @csspart description - An option's second line.
 * @csspart match - Each run of letters a ranked search matched, in a label or description.
 * @csspart chip - An option's chip, a `gw-chip`.
 * @csspart chip-icon - An icon in a chip, one per `chipIcons` path.
 * @csspart chip-spinner - The `gw-spinner` in a chip with `chipBusy`.
 * @csspart swatches - An option's row of swatches.
 * @csspart check - The tick on a chosen option.
 * @csspart next - The chevron on an option with `next`.
 * @csspart more - The ⋮ button on an option with `menu`.
 * @csspart more-icon - The dots in it.
 * @csspart context-menu - The `gw-context-menu` around the list, which opens an option's `menu`.
 * @csspart menu - That menu's surface; `menu-heading`, `menu-item`, `menu-item-icon`, `menu-item-label`, `menu-item-description`, `menu-separator` and `menu-group-heading` are its pieces.
 * @csspart none - The no matches line.
 *
 * @cssprop --gw-option-list-height - The list's maximum height. Defaults to `20rem`.
 * @cssprop --gw-option-list-search-height - The search field's height. Defaults to `2.5rem`.
 * @cssprop --gw-option-list-option-height - Each option's height in pixels, as a number, at the default 16px text size: larger text grows it in step. Defaults to `40`.
 * @cssprop --gw-option-list-described-height - An option with a description's height, likewise. Defaults to `52`.
 * @cssprop --gw-option-list-group-height - A group heading's height, likewise. Defaults to `32`.
 * @cssprop --gw-option-list-lines - How many lines a label or description wraps to with `wrap`. Defaults to `2`.
 * @cssprop --gw-option-list-tree-width - Width of each nesting level's branch connector, and of the fold chevron's column. Defaults to `1.25rem`.
 * @cssprop --gw-option-list-tree-color - Stroke color of nested tree connectors. Defaults to `--gw-color-border-quiet`.
 * @cssprop --gw-option-list-tree-stroke - Stroke width of nested tree connectors. Defaults to `1.5px`.
 * @cssprop --gw-option-list-tree-dash - Stroke dash pattern of nested tree connectors. Defaults to `none`.
 * @cssprop --gw-option-list-chip-scale - Scales option chips, around 1 for medium. Defaults to `0.6`, xs.
 * @cssprop --gw-option-list-scrollbar-size - Its scrollbars' thickness. Defaults to `--gw-scrollbar-inner-size`, `0.25rem`.
 * @cssprop --gw-option-list-scrollbar-radius - Its scrollbar thumbs' corners. Defaults to `--gw-scrollbar-inner-radius`, the thickness, fully round.
 * @cssprop --gw-option-list-scrollbar-thumb - Its scrollbar thumbs' fill. Defaults to `--gw-scrollbar-inner-thumb`.
 * @cssprop --gw-option-list-scrollbar-thumb-hovered - A thumb's fill under the pointer. Defaults to `--gw-scrollbar-inner-thumb-hovered`.
 * @cssprop --gw-option-list-scrollbar-track - Its scrollbars' track. Defaults to `--gw-scrollbar-inner-track`, clear.
 *
 * @fires {CustomEvent<{ value: string }>} pick - When an option is picked, with its `value` in `detail`.
 * @fires {CustomEvent<{ query: string }>} search - When the search changes, with its text in `detail`, so an app can add options it works out from it.
 * @fires {CustomEvent<{ value: string, folded: boolean }>} fold - When someone folds or unfolds an option outside a search, with its `value` and whether it's now folded. Read `folded` to keep them all.
 * @fires {CustomEvent<{ value: string, item: string }>} menu-select - When an item in an option's `menu` is chosen, with the option's `value` and the item's value as `item`.
 * @fires {CustomEvent<{ value: string, item: string, checked: boolean }>} menu-check - When a checkbox item in an option's `menu` is toggled, with the option's `value`, the item's and the state it should change to. The menu stays open; set `options` again with the new `checked` to show it.
 */
export class GwOptionList extends GwElement {
  static override properties = {
    options: { type: "json" },
    value: {},
    multiple: { type: "boolean" },
    values: { type: "json" },
    label: {},
    search: { type: "boolean", reflect: true },
    placeholder: {},
    noMatchLabel: { attribute: "no-match-label" },
    match: {},
    groups: { type: "json" },
    focusSearch: { attribute: "focus-search" },
    foldable: { type: "boolean", reflect: true },
    folded: { type: "json" },
    menuTrigger: { attribute: "menu-trigger", reflect: true },
    menuLabel: { attribute: "menu-label" },
    wrap: { type: "boolean", reflect: true },
    noInitialActive: { type: "boolean", attribute: "no-initial-active" },
    boost: { attribute: false },
    // Its own accessors are below; listed so one set before upgrade is kept
    query: { attribute: false },
  } as const;

  static override styles = [
    base,
    targetArea(".fold"),
    targetArea(".more"),
    css`
      :host {
        display: flex;
        flex-direction: column;
        min-height: 0;
      }

      /* The letters a search matched: stronger text, no fill, so the row's
         own active background still reads */
      mark {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        background: none;
      }

      @media (forced-colors: active) {
        mark {
          color: Highlight;
        }
      }

      .search {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        padding: var(--gw-space-1) var(--gw-space-3);
        color: var(--gw-color-text-secondary);
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      :host(:not([search])) .search {
        display: none;
      }

      input {
        flex: 1;
        min-width: 0;
        height: var(--gw-option-list-search-height, 2.5rem);
        padding: 0;
        font: inherit;
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-strong);
        background: none;
        border: 0;
        outline: none;
      }

      /* The search field is where typing goes while the list is open, so the
         row's divider marks it rather than a ring */
      input:focus-visible {
        outline: none;
      }

      input::placeholder {
        color: var(--gw-color-text-secondary);
      }

      .list {
        position: relative;
        max-height: var(--gw-option-list-height, 20rem);
        overflow-y: auto;
        overscroll-behavior: contain;
        outline: none;
      }

      /* With no search field the list takes the focus itself. The ring sits
         inside, so what clips the list doesn't clip it too */
      .list:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
        border-radius: var(--gw-radius-control);
      }

      .spacer {
        position: relative;
      }

      .row {
        position: absolute;
        inset-inline: ${listPadding}px;
        box-sizing: border-box;
        display: flex;
        gap: var(--gw-space-3);
        align-items: center;
        padding: 0 ${rowPadding};
      }

      .probe {
        position: absolute;
        width: 1rem;
        height: 0;
        visibility: hidden;
      }

      .sizer {
        position: absolute;
        inset-block-start: 0;
        width: max-content;
        visibility: hidden;
      }

      .sizer .row {
        position: static;
      }

      .group {
        align-items: flex-end;
        padding-block-end: var(--gw-space-1);
        font-size: var(--gw-font-size-xs);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
      }

      /* A heading beside a mark sits level with it */
      .group > .heading {
        min-width: 0;
        overflow: hidden;
        line-height: var(--gw-mark-size, 1.25rem);
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .option {
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-strong);
        cursor: pointer;
        border-radius: var(--gw-radius-control);
        transition: background-color var(--gw-motion-fast)
          var(--gw-motion-easing);
      }

      /* The text color, faded, so the active row stands out on any surface
         the list sits on, overlays included */
      .option[data-active] {
        background: alpha(
          from var(--gw-color-text-primary) / calc(alpha * 0.12)
        );
      }

      .option[aria-selected="true"] {
        color: var(--gw-color-text-strong);
      }

      /* A disabled option can still be reached, so its reason is read, but
         reads as unavailable and can't be picked */
      .option[aria-disabled="true"] {
        color: var(--gw-color-text-disabled);
        cursor: not-allowed;
      }

      /* Forced colors drop the active row's background, so it takes an
         outline in the system's selection color instead */
      @media (forced-colors: active) {
        .option[data-active] {
          outline: var(--gw-focus-width) solid Highlight;
          outline-offset: calc(var(--gw-focus-width) * -1);
        }

        .option[aria-disabled="true"] {
          color: GrayText;
        }

        .tree line,
        .fold-space line {
          stroke: GrayText;
        }
      }

      .tree {
        display: flex;
        flex: none;
        align-self: stretch;
        margin-inline-end: calc(-1 * var(--gw-space-2));
      }

      .tree-slot {
        width: var(--gw-option-list-tree-width, 1.25rem);
        height: 100%;
      }

      .tree svg,
      .fold-space svg {
        display: block;
        width: 100%;
        height: 100%;
      }

      :host(:dir(rtl)) .tree svg,
      :host(:dir(rtl)) .fold-space svg {
        transform: scaleX(-1);
      }

      .tree line,
      .fold-space line {
        stroke: var(--gw-option-list-tree-color, var(--gw-color-border-quiet));
        stroke-width: var(--gw-option-list-tree-stroke, 1.5px);
        stroke-dasharray: var(--gw-option-list-tree-dash, none);
        stroke-linecap: square;
      }

      /* The chevron's column is a tree level wide and sits where its
         children's branch line comes down, so the line reads as coming out
         of it */
      .fold,
      .fold-space {
        flex: none;
        align-self: stretch;
        width: var(--gw-option-list-tree-width, 1.25rem);
      }

      .tree + .fold,
      .tree + .fold-space {
        margin-inline-start: calc(var(--gw-space-2) - var(--gw-space-3));
      }

      .fold {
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

      .fold:hover {
        color: var(--gw-color-text-primary);
      }

      .fold:active {
        color: var(--gw-color-text-primary);
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      .fold:focus-visible {
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .fold[aria-expanded="true"] .icon {
        rotate: 90deg;
      }

      :host(:dir(rtl)) .fold[aria-expanded="false"] .icon {
        rotate: 180deg;
      }

      .option > gw-chip {
        flex: none;
        --gw-chip-scale: var(--gw-option-list-chip-scale, 0.6);
      }

      .option > gw-chip > gw-spinner {
        --gw-spinner-size: var(--gw-icon-size);
        --gw-motion-delay: 0ms;
      }

      .option > .icon {
        flex: none;
        color: var(--gw-color-text-primary);
      }

      /* Beside options with a mark, an icon or swatch takes a mark's width and
         an option with neither keeps it empty, so labels line up */
      .option[data-marks] > [part="option-icon"] {
        margin-inline: calc(
          (var(--gw-mark-size, 1.25rem) - var(--gw-icon-size)) / 2
        );
      }

      /* A swatch beside a mark or an icon has its room already */
      .option[data-marks]
        > .swatch:not(:is(gw-mark, [part="option-icon"]) + .swatch) {
        margin-inline: calc((var(--gw-mark-size, 1.25rem) - 0.625rem) / 2);
      }

      .lead-space {
        flex: none;
        width: var(--gw-mark-size, 1.25rem);
      }

      .option > .check {
        color: var(--gw-color-accent);
      }

      /* A row that opens another step ends in a chevron, pointing the way the
         text reads */
      .option > .next {
        margin-inline-end: calc(-1 * var(--gw-space-1));
        color: var(--gw-color-text-secondary);
        --gw-icon-size: 1.125rem;
      }

      .option[aria-disabled="true"] > .next {
        color: inherit;
      }

      :host(:dir(rtl)) .next {
        rotate: 180deg;
      }

      /* The ⋮ for an option's menu holds its place on every such row, so
         nothing moves as it shows: on the active and chosen rows and while
         its menu is open, and always on a touch screen, which can't hover */
      .more {
        position: relative;
        display: grid;
        flex: none;
        place-items: center;
        width: 1.75rem;
        height: 1.75rem;
        padding: 0;
        margin-inline-end: calc(-1 * var(--gw-space-1));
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
        transition-duration: var(--gw-motion-instant);
      }

      :host([menu-trigger="always"]) .more,
      .option:is([data-active], [aria-selected="true"], [data-menu-open])
        .more {
        opacity: 1;
      }

      @media (any-pointer: coarse) {
        .more {
          opacity: 1;
        }
      }

      .option[data-menu-open] {
        background: alpha(
          from var(--gw-color-text-primary) / calc(alpha * 0.12)
        );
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

      /* The list keeps its own place as wrapped rows are measured */
      :host([wrap]) .list {
        overflow-anchor: none;
      }

      :host([wrap]) .option {
        padding-block: var(--gw-space-2);
      }

      :host([wrap]) .text span {
        display: -webkit-box;
        overflow-wrap: anywhere;
        white-space: normal;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: var(--gw-option-list-lines, 2);
        line-clamp: var(--gw-option-list-lines, 2);
      }

      /* Tree lines run the row's whole height, padding included, and their
         drawings take that height rather than setting it */
      :host([wrap]) :is(.tree, .fold, .fold-space) {
        margin-block: calc(-1 * var(--gw-space-2));
      }

      :host([wrap]) .fold-space {
        display: flex;
      }

      :host([wrap]) .tree-slot {
        position: relative;
        height: auto;
      }

      :host([wrap]) .tree-slot svg {
        position: absolute;
        inset: 0;
      }

      .swatches {
        display: flex;
        flex: none;
      }

      .swatches span,
      .swatch {
        width: 0.875rem;
        height: 0.875rem;
        margin-inline-start: -0.25rem;
        border: 1px solid
          alpha(from var(--gw-color-text-primary) / calc(alpha * 0.2));
        border-radius: 50%;
      }

      .swatch {
        flex: none;
        width: 0.625rem;
        height: 0.625rem;
        margin-inline: 0.125rem;
      }

      .none {
        padding: var(--gw-space-4);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
        text-align: center;
      }

      .none[hidden] {
        display: none;
      }
    `,
  ];

  declare options: readonly OptionItem[];
  declare value: string;
  declare multiple: boolean;
  declare values: readonly string[];
  declare label: string;
  declare search: boolean;
  declare placeholder: string;
  declare noMatchLabel: string;
  /** `ranked` orders the search's matches by score; `contains` keeps the list's order. */
  declare match: "ranked" | "contains";
  /** Shows only the options in these groups, and pinned ones; empty shows every group. */
  declare groups: readonly string[];
  /** Whether `reset()` focuses the search field; `auto` does unless the device likely has no keyboard. `none` never takes the focus. */
  declare focusSearch: "auto" | "always" | "never" | "none";
  /** Multiplies each option's score in a ranked search. */
  declare boost: ((option: OptionItem) => number) | undefined;
  /** Gives options with nested children a chevron that folds them away. */
  declare foldable: boolean;
  /** The values of the options whose children are folded away, with `foldable`. */
  declare folded: readonly string[];
  /** When an option with `menu` shows its ⋮ button. */
  declare menuTrigger: "auto" | "always" | "none";
  /** The ⋮ button's tooltip. */
  declare menuLabel: string;
  /** Wraps a label or description before it's cut, rows growing to fit. */
  declare wrap: boolean;
  /** Starts with no option active, rather than the first one. */
  declare noInitialActive: boolean;

  readonly #id = `gw-options-${(lastList += 1)}`;

  readonly #input = h("input", {
    type: "search",
    part: "search-input",
    role: "combobox",
    "aria-autocomplete": "list",
    "aria-expanded": "true",
    autocomplete: "off",
    spellcheck: "false",
  });

  readonly #spacer = h("div", { class: "spacer" });

  readonly #listbox = h(
    "div",
    { class: "list", role: "listbox", part: "listbox", tabindex: "-1" },
    this.#spacer,
  );

  readonly #none = h("div", { class: "none", part: "none", hidden: true });

  /** What scrolls, for a sheet around the list to hand a finger's drag to. */
  get scroller(): HTMLElement {
    return this.#listbox;
  }

  // Around the list, so a row's right-click, long press and ⋮ open the
  // option's menu; only rows with one are targets
  readonly #contextMenu = h(
    "gw-context-menu",
    {
      part: "context-menu",
      targets: "[data-menu]",
      exportparts:
        "menu, heading: menu-heading, scrim: menu-scrim, item: menu-item, item-icon: menu-item-icon, item-label: menu-item-label, item-description: menu-item-description, separator: menu-separator, group-heading: menu-group-heading, tick: menu-tick, checkbox: menu-checkbox",
    },
    this.#listbox,
  );

  /** The value of the option whose menu is open. */
  #menuFor: string | undefined;

  /** Whether any option has a menu, so the list says which keys open it. */
  #hasMenus = false;

  #query = "";

  /** The active option's index in `#filtered`, or -1 with none. */
  #active = 0;

  #textScale = 1;

  /** The height each wrapped option drew at, by its row's `data-key`. */
  readonly #measured = new Map<string, number>();

  /** Watches the width while rows wrap. */
  #resize: ResizeObserver | undefined;

  #rows: readonly Row[] = [];

  #tops: readonly number[] = [];

  #filtered: readonly OptionItem[] = [];

  /** What to highlight in each of `#filtered`, by its index. */
  #marks: readonly Marks[] = [];

  /** The groups it was last reset or narrowed to, as `#groupsKey` gives them. */
  #shownGroups = "";

  /** `options` as the list was last built with them. */
  #builtOptions: readonly OptionItem[] | undefined;

  /** Whether the current options carry any nested children. */
  #hasTree = false;

  /** Whether the rows fold, a tree with `foldable` and nested options. */
  #folding = false;

  /** `folded` as the list was last built with it, so its own change doesn't rebuild. */
  #builtFolded = "";

  /** Options folded during the current search, which last only as long as it. */
  #searchFolded = new Set<string>();

  /** Each nested option's parent, by value. */
  #parents: ReadonlyMap<string, string> = new Map();

  #frame = 0;

  #groupMarks: ReadonlyMap<string, MarkData> = new Map();

  #besideMarks: ReadonlySet<string> = new Set();

  // The rows' marks, by value: those drawn last, and those being drawn
  #drawnMarks = new Map<string, GwMark>();

  #drawing = new Map<string, GwMark>();
  /** The row heights, read from the `--gw-option-list-*-height` properties on each build. */
  #heights = {
    option: optionHeight,
    described: describedHeight,
    group: groupHeight,
  };
  constructor() {
    super();
    this.options = [];
    this.value = "";
    this.multiple = false;
    this.values = [];
    this.label = "";
    this.search = false;
    this.placeholder = "Search";
    this.noMatchLabel = "No matches";
    this.match = "ranked";
    this.groups = [];
    this.focusSearch = "auto";
    this.boost = undefined;
    this.foldable = false;
    this.folded = [];
    this.menuTrigger = "auto";
    this.menuLabel = "More actions";
    this.wrap = false;
    this.noInitialActive = false;
  }

  #isChosen(option: OptionItem) {
    return this.multiple
      ? Array.isArray(this.values) && this.values.includes(option.value)
      : option.value === this.value;
  }

  /** The options left after the search, in the order they show. */
  get filtered() {
    return this.#filtered;
  }

  /**
   * What's typed in the search field. Setting it searches as typing does,
   * without a `search` event; setting the same text again changes nothing, so
   * the active option stays where it is.
   */
  get query() {
    return this.#query;
  }

  set query(query: string) {
    if (query === this.#query) return;

    this.#input.value = query;
    this.#search(query);
  }

  /** The active option, the one Enter would pick, or `undefined` with none. */
  get active(): OptionItem | undefined {
    this.#catchUp();

    return this.#filtered[this.#active];
  }

  /**
   * Picks the active option as a click does, firing `pick`. Returns it, or
   * `undefined` where there's none or it's disabled.
   */
  pickActive() {
    const option = this.active;

    return this.#pick(option) ? option : undefined;
  }

  #search(query: string) {
    this.#query = query;
    this.#searchFolded.clear();
    this.#build();
    this.#active = this.noInitialActive && query.trim() === "" ? -1 : 0;
    this.#reveal(true);
  }

  /** The chosen option, or else the first, or none with `noInitialActive`. */
  #initialActive() {
    let index = this.#filtered.findIndex((option) => this.#isChosen(option));

    // A chosen option folded away marks the nearest branch it's in
    if (index < 0 && !this.multiple) index = this.#indexOf(this.value);

    if (index >= 0) return index;

    return this.noInitialActive ? -1 : 0;
  }

  /**
   * Clears the search, marks the chosen option, focuses the search field or
   * the list, as `focusSearch` says, and scrolls the chosen option into view.
   */
  reset() {
    this.#query = "";
    this.#input.value = "";
    this.#searchFolded.clear();
    this.#shownGroups = this.#groupsKey();
    this.#build();
    this.#active = this.#initialActive();

    if (this.focusSearch !== "none") {
      (this.#focusesSearch() ? this.#input : this.#listbox).focus({
        preventScroll: true,
      });
    }

    this.#reveal(true);
  }

  /** The index of the option with `value`, or of its nearest shown ancestor, or -1. */
  #indexOf(value: string | undefined) {
    let at = value;

    while (at !== undefined) {
      const seek = at;
      const index = this.#filtered.findIndex((option) => option.value === seek);

      if (index >= 0) return index;

      at = this.#parents.get(seek);
    }

    return -1;
  }

  /**
   * Folds or unfolds the option with `value`. Outside a search it updates
   * `folded` and fires `fold`; in one it lasts only as long as the search.
   */
  #setFolded(value: string, fold: boolean) {
    const searching = this.#query.trim() !== "";
    const active = this.#filtered[this.#active]?.value;

    const play = measureLayout(this.#spacer, {
      key: (item) => item.getAttribute("data-key"),
    });

    if (searching) {
      if (fold) this.#searchFolded.add(value);
      else this.#searchFolded.delete(value);
    } else {
      const folded = (Array.isArray(this.folded) ? this.folded : []).filter(
        (item) => item !== value,
      );

      this.folded = fold ? [...folded, value] : folded;
    }

    this.#build();

    // With none active, folding leaves it that way
    if (this.#active >= 0) {
      this.#active = Math.max(0, this.#indexOf(active ?? value));
    }

    this.#reveal();
    play();
    this.#turnChevron(value, fold);

    if (!searching) {
      this.dispatchEvent(
        new CustomEvent("fold", {
          detail: { value, folded: fold },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  /** Turns a chevron from where it was, since each render draws it anew. */
  #turnChevron(value: string, fold: boolean) {
    if (reducedMotion()) return;

    const icon = [...this.#spacer.querySelectorAll(".fold")]
      .find((button) => button.getAttribute("data-value") === value)
      ?.querySelector(".icon");

    if (!(icon instanceof Element)) return;

    const rtl = getComputedStyle(this).direction === "rtl";
    const shut = rtl ? "180deg" : "0deg";
    const open = "90deg";

    icon.animate(
      [{ rotate: fold ? open : shut }, { rotate: fold ? shut : open }],
      {
        duration: motionDuration(this, "--gw-motion-normal", 250),
        easing:
          getComputedStyle(this)
            .getPropertyValue("--gw-motion-easing")
            .trim() || "cubic-bezier(0.2, 0, 0, 1)",
      },
    );
  }

  /**
   * Folds or unfolds the active option with Left and Right, or moves to its
   * parent or first child, as a tree does. Returns whether it took the key.
   */
  #foldKey(event: KeyboardEvent) {
    if (
      !this.#folding ||
      (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
    )
      return false;

    // In the search field they move the caret once something's typed
    if (event.target === this.#input && this.#input.value !== "") return false;

    const position = this.#rows.findIndex(
      (row) => row.kind === "option" && row.index === this.#active,
    );

    const row = this.#rows[position];

    if (row?.kind !== "option") return false;

    const rtl = getComputedStyle(this).direction === "rtl";
    const opening = (event.key === "ArrowRight") !== rtl;

    if (opening) {
      if (row.branch && row.folded) this.#setFolded(row.option.value, false);
      else if (row.branch) this.move(1);
      else return false;
    } else if (row.branch && !row.folded) {
      this.#setFolded(row.option.value, true);
    } else {
      const parent = this.#indexOf(this.#parents.get(row.option.value));

      if (parent < 0) return false;

      this.#active = parent;
      this.#reveal();
    }

    return true;
  }

  // A phone's keyboard would cover half the list, so there the search field
  // waits for a tap
  #focusesSearch() {
    if (!this.search || this.focusSearch === "never") return false;

    return (
      this.focusSearch === "always" ||
      !window.matchMedia(noKeyboardQuery).matches
    );
  }

  /** Builds from options set since the last update, so a move or pick right after them sees them. */
  #catchUp() {
    if (this.options !== this.#builtOptions) this.#build();
  }

  /** Moves the active option, as the arrow keys do. */
  move(by: number) {
    this.#catchUp();

    const last = this.#filtered.length - 1;

    if (last < 0) return;

    const next = this.#active + by;

    // With none active, `move(0)` leaves it so, and any other goes where its
    // arrow or page key would
    if (this.#active < 0) {
      if (by !== 0) {
        this.#active = by === -1 ? last : Math.min(last, Math.max(0, by - 1));
      }
    } else if (Math.abs(by) === 1) {
      // Single steps wrap around; page jumps stop at the ends
      this.#active = next > last ? 0 : next < 0 ? last : next;
    } else {
      this.#active = Math.min(last, Math.max(0, next));
    }

    this.#reveal();
  }

  #pick(option: OptionItem | undefined) {
    if (option === undefined || option.disabled === true) return false;

    this.dispatchEvent(
      new CustomEvent("pick", {
        detail: { value: option.value },
        bubbles: true,
        composed: true,
      }),
    );

    return true;
  }

  readonly #onKeydown = (event: KeyboardEvent) => {
    // The active option's menu, under its row, from the field or the list
    if (isMenuKey(event)) {
      const row = this.#activeRow();

      if (row?.hasAttribute("data-menu")) {
        event.preventDefault();
        void this.#contextMenu.show(row, row);
      }

      return;
    }

    if (this.#foldKey(event)) {
      event.preventDefault();

      return;
    }

    if (event.key === "Enter") {
      this.#pick(this.#filtered[this.#active]);
      event.preventDefault();

      return;
    }

    // Home and End move the caret in the search field
    if (
      (event.key === "Home" || event.key === "End") &&
      this.search &&
      event.target === this.#input
    ) {
      return;
    }

    const next = listIndex(
      event.key,
      this.#active,
      this.#filtered.length,
      pageSize,
    );

    if (next === undefined) return;

    event.preventDefault();
    this.#active = next;
    this.#reveal();
  };

  #optionAt(event: Event) {
    const row = event
      .composedPath()
      .find(
        (node) =>
          node instanceof HTMLElement && node.dataset.index !== undefined,
      );

    return row instanceof HTMLElement ? Number(row.dataset.index) : undefined;
  }

  /** The chevron an event happened on, if any. */
  #foldAt(event: Event) {
    return event
      .composedPath()
      .find(
        (node): node is HTMLElement =>
          node instanceof HTMLElement && node.classList.contains("fold"),
      );
  }

  /** Whether an event happened on a row's ⋮. */
  #moreAt(event: Event) {
    return event
      .composedPath()
      .some(
        (node) =>
          node instanceof HTMLElement && node.classList.contains("more"),
      );
  }

  /** The active option's drawn row, if it's in view. */
  #activeRow() {
    const row = this.shadowRoot?.getElementById(`${this.#id}-${this.#active}`);

    return row instanceof HTMLElement ? row : undefined;
  }

  /** The option a row of the list draws. */
  #optionOf(row: Element) {
    const index = Number(row.getAttribute("data-index"));

    return Number.isInteger(index) ? this.#filtered[index] : undefined;
  }

  /** Passes the context menu's events on as the list's own, for the option it's for. */
  #listenToMenu() {
    const menu = this.#contextMenu;

    menu.addEventListener("open", (event) => {
      event.stopPropagation();

      const option =
        event instanceof CustomEvent && event.detail.target instanceof Element
          ? this.#optionOf(event.detail.target)
          : undefined;

      if (option?.menu === undefined || option.menu.length === 0) {
        event.preventDefault();

        return;
      }

      this.#menuFor = option.value;
      menu.items = option.menu;
      menu.label = option.label;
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
      this.#menuFor = undefined;
      this.#render();
    });
  }

  protected override create(root: ShadowRoot) {
    this.#input.addEventListener("input", () => {
      this.#search(this.#input.value);
      this.dispatchEvent(
        new CustomEvent("search", {
          detail: { query: this.#query },
          bubbles: true,
          composed: true,
        }),
      );
    });
    this.#input.addEventListener("keydown", this.#onKeydown);
    this.#listbox.addEventListener("keydown", this.#onKeydown);
    // Arriving by Tab, the active option may be scrolled out of view
    this.#listbox.addEventListener("keyup", (event) => {
      if (event.key === "Tab") this.#reveal();
    });
    this.#listbox.addEventListener("scroll", () => {
      this.#schedule();
    });
    this.#listbox.addEventListener("pointermove", (event) => {
      // A finger on its way to scrolling shouldn't leave a row marked
      if (this.noInitialActive && event.pointerType === "touch") return;

      const index = this.#optionAt(event);

      if (index !== undefined && index !== this.#active) {
        this.#active = index;
        this.#render();
      }
    });
    this.#listbox.addEventListener("pointerleave", (event) => {
      if (
        !this.noInitialActive ||
        event.pointerType === "touch" ||
        this.#menuFor !== undefined ||
        this.#active < 0
      )
        return;

      this.#active = -1;
      this.#render();
    });
    this.#listbox.addEventListener("click", (event) => {
      const fold = this.#foldAt(event);

      if (fold !== undefined) {
        this.#setFolded(
          fold.getAttribute("data-value") ?? "",
          fold.getAttribute("aria-expanded") === "true",
        );

        return;
      }

      // The ⋮ opens the row's menu, which the context menu around it handles
      if (this.#moreAt(event)) return;

      const index = this.#optionAt(event);

      if (index !== undefined) this.#pick(this.#filtered[index]);
    });
    // Keeps focus in the search field when an option is pressed, or where it
    // is for a list driven from outside, and off a chevron, which each render
    // draws anew. On `mousedown`, so the context menu around it doesn't take
    // the press for one already handled
    this.#listbox.addEventListener("mousedown", (event) => {
      if (this.search || this.focusSearch === "none") {
        event.preventDefault();
      } else if (this.#foldAt(event) !== undefined || this.#moreAt(event)) {
        event.preventDefault();
        this.#listbox.focus({ preventScroll: true });
      }
    });
    this.#listenToMenu();

    const search = h(
      "div",
      { class: "search", part: "search" },
      createIcon(searchIcon, { part: "search-icon" }),
      this.#input,
    );

    // The whole row is the field's hit area: a press beside it focuses it
    search.addEventListener("pointerdown", (event) => {
      if (event.target === this.#input) return;

      event.preventDefault();

      if (this.focusSearch !== "none") this.#input.focus();
    });
    const textProbe = h("span", { class: "probe", "aria-hidden": "true" });

    root.append(
      search,
      h("slot", { name: "filters" }),
      this.#contextMenu,
      this.#none,
      textProbe,
    );

    // A rem wide, so it resizes as the text size changes
    new ResizeObserver(() => {
      requestAnimationFrame(() => this.#followText());
    }).observe(textProbe);
  }

  protected override update(changed: ReadonlySet<string>) {
    const listId = `${this.#id}-list`;

    this.#listbox.id = listId;
    setAttribute(this.#input, "aria-controls", listId);
    setAttribute(this.#input, "placeholder", this.placeholder);
    this.#none.textContent = this.noMatchLabel;
    setAttribute(this.#input, "aria-label", this.label || this.placeholder);
    setAttribute(this.#listbox, "aria-label", this.label || null);
    setAttribute(
      this.#listbox,
      "aria-multiselectable",
      this.multiple ? "true" : null,
    );

    if (changed.has("wrap")) this.#watchWidth();

    if (
      changed.has("wrap") ||
      changed.has("options") ||
      changed.has("value") ||
      changed.has("values") ||
      changed.has("multiple") ||
      changed.has("match") ||
      changed.has("boost") ||
      changed.has("foldable") ||
      changed.has("menuTrigger") ||
      changed.has("menuLabel") ||
      changed.has("focusSearch")
    ) {
      this.#build();
      this.#render();
    }

    // The open menu follows its option's new items, such as a checkbox's state
    if (changed.has("options") && this.#menuFor !== undefined) {
      const open = this.#menuFor;

      const option = flattenOptions(
        Array.isArray(this.options) ? this.options : [],
      ).find((item) => item.value === open);

      if (option?.menu === undefined || option.menu.length === 0) {
        this.#contextMenu.close();
      } else {
        this.#contextMenu.items = option.menu;
      }
    }

    const keys = this.#hasMenus ? "Shift+F10 ContextMenu" : null;

    setAttribute(this.#input, "aria-keyshortcuts", keys);
    setAttribute(this.#listbox, "aria-keyshortcuts", keys);

    // The app setting `folded` keeps the same option active; the list's own
    // fold has already been built
    if (changed.has("folded") && this.#foldedKey() !== this.#builtFolded) {
      const active = this.#filtered[this.#active]?.value;

      this.#build();

      if (this.#active >= 0) {
        this.#active = Math.max(0, this.#indexOf(active));
      }

      this.#render();
    }

    // Narrowing to other groups starts again from the top, unless a reset
    // has already shown them
    if (changed.has("groups") && this.#groupsKey() !== this.#shownGroups) {
      this.#shownGroups = this.#groupsKey();
      this.#build();
      this.#active = this.noInitialActive ? -1 : 0;
      this.#reveal(true);
    }

    if (changed.has("noInitialActive")) {
      if (this.noInitialActive && this.#query.trim() === "") {
        this.#active = this.#initialActive();
        this.#render();
      } else if (!this.noInitialActive && this.#active < 0) {
        this.#active = 0;
        this.#render();
      }
    }

    // With no search field, Tab stops on the list while it has rows. Never one
    // driven from outside, whose focus is elsewhere
    setAttribute(
      this.#listbox,
      "tabindex",
      this.search || this.focusSearch === "none" || this.#filtered.length === 0
        ? "-1"
        : "0",
    );
  }

  // Rows are placed by height, so a new text size places them again, keeping
  // the place, and the active row where it was showing
  #followText() {
    const scale = textScale();

    if (this.#builtOptions === undefined || scale === this.#textScale) return;

    const listbox = this.#listbox;

    const position = this.#rows.findIndex(
      (row) => row.kind === "option" && row.index === this.#active,
    );

    const at = this.#tops[position] ?? -1;

    const showing =
      position >= 0 &&
      at >= listbox.scrollTop &&
      at < listbox.scrollTop + listbox.clientHeight;

    const top = listbox.scrollTop * (scale / this.#textScale);

    this.#measured.clear();
    this.#build();
    listbox.scrollTop = top;

    if (showing) this.#reveal();
    else this.#render();
  }

  /** Watches the width while rows wrap, since their heights come from it. */
  #watchWidth() {
    this.#resize?.disconnect();
    this.#resize = undefined;
    this.#measured.clear();

    if (!this.wrap) return;

    let shown = 0;
    let measuredAt = this.#listbox.clientWidth;

    this.#resize = new ResizeObserver(() => {
      const width = this.#listbox.clientWidth;

      if (width === shown) return;

      shown = width;

      // Hidden, as in a closed popover, so what's measured still stands
      if (width === 0) return;

      if (width !== measuredAt) this.#measured.clear();

      measuredAt = width;

      // Out of the observer's callback, since laying out can resize the list
      requestAnimationFrame(() => {
        this.#layOut();
        this.#render();
      });
    });
    this.#resize.observe(this.#listbox);
  }

  #groupsKey() {
    return Array.isArray(this.groups) ? this.groups.join("\n") : "";
  }

  #foldedKey() {
    return Array.isArray(this.folded) ? this.folded.join("\n") : "";
  }

  #build() {
    this.#builtOptions = this.options;

    const query = this.#query.trim().toLowerCase();
    const all = Array.isArray(this.options) ? this.options : [];
    const groups = Array.isArray(this.groups) ? this.groups : [];

    const options =
      groups.length === 0
        ? all
        : all.filter(
            (option) =>
              option.pinned === true ||
              (option.group !== undefined && groups.includes(option.group)),
          );

    const style = getComputedStyle(this);

    // The heights are set for the default text size, and grow with the text
    this.#textScale = textScale();

    const height = (name: string, fallback: number) => {
      const value = Number.parseFloat(
        style.getPropertyValue(`--gw-option-list-${name}-height`),
      );

      return (
        (Number.isFinite(value) && value > 0 ? value : fallback) *
        this.#textScale
      );
    };

    this.#heights = {
      option: height("option", optionHeight),
      described: height("described", describedHeight),
      group: height("group", groupHeight),
    };

    this.#hasTree = hasOptionChildren(options);
    this.#hasMenus =
      this.focusSearch !== "none" &&
      (this.#hasTree ? flattenOptions(options) : options).some(
        (option) => (option.menu?.length ?? 0) > 0,
      );
    this.#folding = this.foldable && this.#hasTree;
    // From every option, so labels don't move sideways as someone types
    this.#besideMarks = valuesBesideMarks(all);
    this.#groupMarks = new Map(
      // The first of each group to give one wins
      flattenOptions(all)
        .toReversed()
        .flatMap(({ group, groupMark }) =>
          group === undefined || groupMark === undefined
            ? []
            : [[group, groupMark] as const],
        ),
    );
    this.#builtFolded = this.#foldedKey();
    setAttribute(this.#listbox, "role", this.#folding ? "tree" : "listbox");

    const rows: Row[] = [];
    const tops: number[] = [];
    let top = listPadding;
    let group: string | undefined;

    if (this.#hasTree) {
      let marksByValue: ReadonlyMap<string, Marks> | undefined;
      let keep: ((option: OptionItem) => boolean) | undefined;

      const parents = new Map<string, string>();

      const walk = (items: readonly OptionItem[], parent?: string) => {
        for (const item of items) {
          if (parent !== undefined) parents.set(item.value, parent);

          if (item.children !== undefined) walk(item.children, item.value);
        }
      };

      walk(options);
      this.#parents = parents;

      if (query !== "") {
        if (this.match === "contains") {
          keep = (option) => contains(option, query);
        } else {
          const ranked = rankOptions(flattenOptions(options), query, {
            ...(this.boost !== undefined && { boost: this.boost }),
          });

          marksByValue = new Map(
            ranked.map(({ option, marks }) => [option.value, marks]),
          );
          keep = (option) => marksByValue?.has(option.value) === true;
        }
      }

      // A search shows its matches in folded branches, folding only what's
      // folded during it
      const folded = new Set(
        query === ""
          ? Array.isArray(this.folded)
            ? this.folded
            : []
          : this.#searchFolded,
      );

      const treeRows = buildOptionTree(
        options,
        keep,
        this.#folding ? (option) => folded.has(option.value) : undefined,
      );

      this.#filtered = treeRows.map(({ option }) => option);
      this.#marks = treeRows.map(
        ({ option }) => marksByValue?.get(option.value) ?? {},
      );

      for (const [index, entry] of treeRows.entries()) {
        if (entry.group !== undefined && entry.group !== group) {
          rows.push({ kind: "group", label: entry.group });
          tops.push(top);
          top += this.#heights.group;
        }

        group = entry.group;
        rows.push({
          kind: "option",
          option: entry.option,
          index,
          depth: entry.depth,
          guides: entry.guides,
          end: entry.end,
          branch: entry.branch,
          branchSiblings: entry.branchSiblings,
          folded: entry.folded,
        });
        tops.push(top);
        top +=
          entry.option.description === undefined
            ? this.#heights.option
            : this.#heights.described;
      }
    } else {
      this.#parents = new Map();

      if (this.match === "contains") {
        this.#filtered =
          query === ""
            ? options
            : options.filter((option) => contains(option, query));
        this.#marks = [];
      } else {
        const ranked = rankOptions(options, query, {
          ...(this.boost !== undefined && { boost: this.boost }),
        });

        this.#filtered = ranked.map(({ option }) => option);
        this.#marks = ranked.map(({ marks }) => marks);
      }

      for (const [index, option] of this.#filtered.entries()) {
        if (option.group !== undefined && option.group !== group) {
          rows.push({ kind: "group", label: option.group });
          tops.push(top);
          top += this.#heights.group;
        }

        group = option.group;
        rows.push({
          kind: "option",
          option,
          index,
          depth: 0,
          guides: [],
          end: false,
          branch: false,
          branchSiblings: false,
          folded: false,
        });
        tops.push(top);
        top +=
          option.description === undefined
            ? this.#heights.option
            : this.#heights.described;
      }
    }

    this.#rows = rows;
    this.#tops = tops;
    // Fewer options than before, such as new ones from the app, keep the
    // active one on the list so Enter still picks
    this.#active = Math.min(
      this.#active,
      Math.max(0, this.#filtered.length - 1),
    );
    this.#spacer.style.height = `${rows.length === 0 ? 0 : top + listPadding}px`;
    this.#none.hidden = rows.length > 0;

    if (this.wrap) this.#layOut();
  }

  /**
   * The width that shows every option and heading whole, whatever the search
   * shows and whichever is chosen. Rows are virtual, so the likely widest are
   * drawn out of sight and measured.
   *
   * @internal
   */
  [contentWidth](): number {
    if (this.#builtOptions !== this.options) this.#build();

    const entries: { option: OptionItem; depth: number }[] = [];

    const walk = (items: readonly OptionItem[], depth: number) => {
      for (const option of items) {
        entries.push({ option, depth });

        if (option.children !== undefined) walk(option.children, depth + 1);
      }
    };

    walk(Array.isArray(this.options) ? this.options : [], 0);

    const context = document.createElement("canvas").getContext("2d");

    if (context !== null) {
      context.font = `16px ${getComputedStyle(this).fontFamily}`;
    }

    // Only ranks them, so rough widths do for what sits beside the text
    const textWidth = (text = "") => context?.measureText(text).width ?? 0;

    const guess = ({ option, depth }: (typeof entries)[number]) =>
      Math.max(textWidth(option.label), textWidth(option.description)) +
      textWidth(option.chip) +
      depth * 20 +
      (option.chip === undefined && option.chipIcons === undefined ? 0 : 40) +
      (option.swatches?.length ?? 0) * 14 +
      (option.swatch === undefined ? 0 : 20) +
      (option.next === true ? 24 : 0) +
      (option.menu === undefined ? 0 : 40);

    const rows = entries
      .map((entry) => ({ ...entry, guessed: guess(entry) }))
      .toSorted((a, b) => b.guessed - a.guessed)
      .slice(0, widestDrawn)
      .map(({ option, depth }) =>
        this.#rowElement(
          {
            kind: "option",
            option,
            index: 0,
            depth,
            guides: Array.from({ length: Math.max(0, depth - 1) }, () => false),
            end: false,
            branch: option.children !== undefined,
            branchSiblings: this.#folding,
            folded: false,
          },
          0,
          true,
        ),
      );

    const headings = [
      ...new Set(
        entries.flatMap(({ option }) =>
          option.group === undefined ? [] : [option.group],
        ),
      ),
    ]
      .toSorted((a, b) => textWidth(b) - textWidth(a))
      .slice(0, widestDrawn)
      .map((label) => this.#rowElement({ kind: "group", label }, 0, true));

    const sizer = h(
      "div",
      { class: "sizer", "aria-hidden": "true" },
      ...rows,
      ...headings,
    );

    for (const row of rows) row.removeAttribute("id");

    this.#listbox.append(sizer);

    const width =
      Math.ceil(sizer.getBoundingClientRect().width) +
      2 * listPadding +
      // A scrollbar's width, where it takes room
      (this.#listbox.offsetWidth - this.#listbox.clientWidth);

    sizer.remove();

    return width;
  }

  /** A row's set height, which a wrapped option only guesses from. */
  #setHeight(row: Row) {
    if (row.kind === "group") return this.#heights.group;

    return row.option.description === undefined
      ? this.#heights.option
      : this.#heights.described;
  }

  #heightOf(row: Row) {
    const measured =
      this.wrap && row.kind === "option"
        ? this.#measured.get(`option:${row.option.value}`)
        : undefined;

    return measured ?? this.#setHeight(row);
  }

  /** Places the rows from the heights measured so far. */
  #layOut() {
    let top = listPadding;

    this.#tops = this.#rows.map((row) => {
      const at = top;

      top += this.#heightOf(row);

      return at;
    });
    this.#spacer.style.height = `${this.#rows.length === 0 ? 0 : top + listPadding}px`;
  }

  /**
   * Reads the height each wrapped option drew at, and where one differs from
   * what it was placed with, places the rows again, keeping what's in view
   * still. Returns whether any did.
   */
  #measure(rows: readonly HTMLElement[], start: number) {
    let changed = false;
    let shift = 0;

    for (const element of rows) {
      const key = element.dataset.key;
      // 0 while the list isn't showing
      const height = element.offsetHeight;

      if (
        key === undefined ||
        height === 0 ||
        !element.classList.contains("option")
      )
        continue;

      const before =
        this.#measured.get(key) ?? Number.parseFloat(element.style.minHeight);

      if (height === before) continue;

      this.#measured.set(key, height);
      changed = true;

      if (Number.parseFloat(element.style.top) < start) {
        shift += height - before;
      }
    }

    if (!changed) return false;

    this.#layOut();

    if (shift !== 0) this.#listbox.scrollTop += shift;

    return true;
  }

  /** Scrolls the active option into view, then renders. */
  #reveal(center = false) {
    const position = this.#rows.findIndex(
      (row) => row.kind === "option" && row.index === this.#active,
    );

    this.#scrollToRow(position, center);
    this.#render();

    // Wrapped rows are measured as they're drawn, so it scrolls again with
    // their real heights
    if (this.wrap) {
      this.#scrollToRow(position, center);
      this.#render();
    }
  }

  #scrollToRow(position: number, center: boolean) {
    if (position < 0 && center && this.#active < 0) {
      this.#listbox.scrollTop = 0;
    }

    if (position >= 0) {
      const listbox = this.#listbox;
      const row = this.#rows[position];
      const top = this.#tops[position] ?? 0;
      const bottom = top + (row === undefined ? 0 : this.#heightOf(row));
      // The group heading above the first option of a group stays in view
      const previous = this.#rows[position - 1];

      const headed =
        previous?.kind === "group" ? (this.#tops[position - 1] ?? top) : top;

      // A third of the way down, so what's above it shows too without
      // the option sitting at either edge
      if (center) {
        listbox.scrollTop = Math.max(0, top - listbox.clientHeight / 3);
      } else if (headed - listPadding < listbox.scrollTop) {
        listbox.scrollTop = Math.max(0, headed - listPadding);
      } else if (
        bottom + listPadding >
        listbox.scrollTop + listbox.clientHeight
      ) {
        listbox.scrollTop = bottom + listPadding - listbox.clientHeight;
      }
    }
  }

  #schedule() {
    if (this.#frame !== 0) return;

    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.#render();
    });
  }

  /** Draws the rows in view. `pass` counts the redraws measuring asked for. */
  #render(pass = 0) {
    const listbox = this.#listbox;
    const start = listbox.scrollTop;
    const end = start + (listbox.clientHeight || 320);
    const rows: HTMLElement[] = [];

    // The first row that reaches into view
    let first = this.#rows.findIndex(
      (row, position) =>
        (this.#tops[position] ?? 0) + this.#heightOf(row) >= start,
    );

    if (first < 0) first = 0;

    first = Math.max(0, first - overscan);

    this.#drawing = new Map();

    for (let position = first; position < this.#rows.length; position += 1) {
      const top = this.#tops[position] ?? 0;

      if (top > end && position > first + overscan * 2) break;

      const row = this.#rows[position];

      if (row !== undefined) rows.push(this.#rowElement(row, top));
    }

    this.#spacer.replaceChildren(...rows);
    this.#drawnMarks = this.#drawing;

    // Rows placed by a wrong guess are drawn again, and the second time round
    // any that weren't in view before
    if (this.wrap && pass < 2 && this.#measure(rows, start)) {
      this.#render(pass + 1);

      return;
    }

    const active =
      this.#filtered.length > 0 && this.#active >= 0
        ? `${this.#id}-${this.#active}`
        : null;

    setAttribute(this.#input, "aria-activedescendant", active);
    setAttribute(this.#listbox, "aria-activedescendant", active);
  }

  // `measuring` draws a row at its widest, for `contentWidth`: with the tick
  // of a chosen one, and room for a mark without taking the kept one
  #rowElement(row: Row, top: number, measuring = false) {
    if (row.kind === "group") {
      const mark = this.#groupMarks.get(row.label);

      const element = h(
        "div",
        {
          class: "row group",
          part: "group",
          role: "presentation",
          "data-key": `group:${row.label}`,
        },
        ...(mark === undefined
          ? [row.label]
          : [
              measuring
                ? h("span", { class: "lead-space" })
                : // A value can't hold a null byte, so this keys no option
                  this.#markFor(`\0${row.label}`, mark, row.label),
              h("span", { class: "heading" }, row.label),
            ]),
      );

      element.style.top = `${top}px`;
      element.style.height = `${this.#heights.group}px`;

      return element;
    }

    const { option, index, depth, guides, end } = row;
    const selected = measuring || this.#isChosen(option);
    const id = `${this.#id}-${index}`;

    const tree =
      depth === 0
        ? null
        : h(
            "span",
            { class: "tree", part: "tree", "aria-hidden": "true" },
            ...guides.map((continues) =>
              createTreeSlot(continues ? "guide" : "empty"),
            ),
            createTreeSlot(end ? "end" : "branch"),
          );

    // A column for the chevron, kept on rows beside a branch so labels line
    // up, where a nested leaf's branch line reaches across to its label
    // The row says whether it's folded, as a tree's rows do, and Left and
    // Right fold it, so the chevron is for the pointer and stays out of its name
    const fold =
      !this.#folding || (depth === 0 && !row.branchSiblings)
        ? null
        : row.branch
          ? h(
              "button",
              {
                type: "button",
                class: "fold",
                part: "fold",
                tabindex: "-1",
                "aria-hidden": "true",
                "data-value": option.value,
                "aria-expanded": String(!row.folded),
              },
              createIcon(chevronIcon, { part: "fold-icon" }),
            )
          : depth === 0
            ? h("span", { class: "fold-space", "aria-hidden": "true" })
            : h(
                "span",
                { class: "fold-space", "aria-hidden": "true" },
                createTreeSlot("arm"),
              );

    const chipIcons = option.chipIcons ?? [];

    const chip =
      option.chip === undefined && !chipIcons.length && !option.chipBusy
        ? null
        : h(
            "gw-chip",
            {
              part: "chip",
              tone: option.chipTone ?? "neutral",
              title: option.chipLabel,
              role: option.chipLabel === undefined ? undefined : "img",
              "aria-label": option.chipLabel,
            },
            option.chipBusy
              ? h("gw-spinner", {
                  slot: "icon",
                  part: "chip-spinner",
                  label: option.chipLabel ?? "Working",
                })
              : null,
            ...chipIcons.map((path) => {
              const icon = createIcon(path, { part: "chip-icon" });

              icon.setAttribute("slot", "icon");

              return icon;
            }),
            option.chip,
          );

    // A menu takes the focus, which a list driven from outside never does
    const hasMenu =
      this.focusSearch !== "none" && (option.menu?.length ?? 0) > 0;

    const more =
      !hasMenu || this.menuTrigger === "none"
        ? null
        : h(
            // Not a button: a listbox's options can't hold one, and the
            // row's menu key opens the same menu, so the ⋮ is for the pointer
            // and stays out of the row's name
            "span",
            {
              class: "more",
              part: "more",
              "aria-hidden": "true",
              title: this.menuLabel,
              "data-menu-trigger": true,
            },
            createIcon(menuMoreIcon, { part: "more-icon" }),
          );

    const element = h(
      "div",
      {
        class: "row option",
        part: "option",
        role: this.#folding ? "treeitem" : "option",
        id,
        "data-index": index,
        "data-key": `option:${option.value}`,
        "data-menu": hasMenu,
        "data-menu-open": hasMenu && option.value === this.#menuFor,
        "aria-selected": selected ? "true" : "false",
        "aria-disabled": option.disabled === true ? "true" : null,
        "aria-expanded":
          this.#folding && row.branch ? String(!row.folded) : null,
        "aria-level": this.#folding ? depth + 1 : null,
        "aria-setsize": this.#filtered.length,
        "aria-posinset": index + 1,
        "data-active": index === this.#active,
        "data-marks": this.#besideMarks.has(option.value),
      },
      tree,
      fold,
      option.mark !== undefined
        ? measuring
          ? h("span", { class: "lead-space" })
          : this.#markFor(option.value, option.mark, option.label)
        : option.icon !== undefined
          ? createIcon(option.icon, { part: "option-icon" })
          : this.#besideMarks.has(option.value) && option.swatch === undefined
            ? h("span", { class: "lead-space", "aria-hidden": "true" })
            : null,
      option.swatch === undefined ? null : this.#swatch(option.swatch),
      h(
        "span",
        { class: "text" },
        h(
          "span",
          { part: "label", title: this.wrap ? option.label : null },
          ...marked(option.label, this.#marks[index]?.label),
        ),
        option.description === undefined
          ? null
          : h(
              "span",
              { class: "description", part: "description" },
              ...marked(option.description, this.#marks[index]?.description),
            ),
      ),
      chip,
      option.swatches === undefined
        ? null
        : h(
            "span",
            { class: "swatches", part: "swatches", "aria-hidden": "true" },
            ...option.swatches.map((color) => {
              const swatch = h("span");

              swatch.style.background = color;

              return swatch;
            }),
          ),
      selected ? createIcon(checkIcon, { part: "check" }) : null,
      option.next === true ? createIcon(chevronIcon, { part: "next" }) : null,
      more,
    );

    if (selected) element.querySelector("[part=check]")?.classList.add("check");

    element.querySelector("[part=next]")?.classList.add("next");
    element.style.top = `${top}px`;

    if (this.wrap) element.style.minHeight = `${this.#setHeight(row)}px`;
    else element.style.height = `${this.#heightOf(row)}px`;

    return element;
  }

  // An option's mark is the same element from one draw to the next, so
  // scrolling never loads or flashes its logo again
  #markFor(value: string, mark: MarkData, label: string) {
    const element = this.#drawing.has(value)
      ? h("gw-mark")
      : (this.#drawnMarks.get(value) ?? h("gw-mark"));

    setMark(element, mark, label);
    element.setAttribute("part", "mark");
    this.#drawing.set(value, element);

    return element;
  }

  #swatch(color: string) {
    const swatch = h("span", {
      class: "swatch",
      part: "swatch",
      "aria-hidden": "true",
    });

    swatch.style.background = color;

    return swatch;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-option-list": GwOptionList;
  }
}
