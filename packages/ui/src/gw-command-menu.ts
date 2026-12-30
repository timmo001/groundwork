/**
 * `gw-command-menu`: a searchable list of commands on Cmd+K or Ctrl+K.
 * Docs: https://groundwork.timmo.dev/components/command-menu
 *
 * @module
 */
import {
  defaultSheetBelow,
  defaultSheetBelowHeight,
  opensAsSheet,
  sheetLayout,
  watchSheetRule,
} from "./adaptive.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-button.js";
import type {} from "./gw-option-list.js";
import type {} from "./layout.js";
import type { OptionItem } from "./gw-option-list.js";
import { frecency, readPickHistory, recordPick } from "./rank.js";
import { dismissOnPress, watchCloseRequests } from "./scrim.js";
import {
  SheetDrag,
  type SheetOpenAt,
  type SheetResize,
  sheetDefaults,
  sheetProperties,
} from "./sheet-drag.js";
import { getStorage } from "./storage.js";
import { base } from "./styles.js";

/** A chip above the command menu's list that narrows it to some groups. */
export interface CommandChip {
  /** What `filter` and the `filter` event name it by. */
  readonly value: string;
  readonly label: string;
  /** SVG path data for an icon before the label. */
  readonly icon?: string;
  /** The groups it shows. Defaults to the one named `label`. */
  readonly groups?: readonly string[];
}

/** The groups a chip shows. */
const chipGroups = (chip: CommandChip) => chip.groups ?? [chip.label];

/**
 * A chip for each group the options have, in the order they first come,
 * leaving out `pinned` options, which show whatever the chip.
 */
export const groupChips = (
  options: readonly OptionItem[],
): readonly CommandChip[] =>
  [
    ...new Set(
      options.flatMap((option) =>
        option.pinned === true || option.group === undefined
          ? []
          : [option.group],
      ),
    ),
  ].map((group) => ({ value: group, label: group }));

/**
 * A command menu on Cmd+K or Ctrl+K: a searchable list of commands in a
 * modal near the top of the page, or a bottom sheet on a narrow or short
 * screen, under 600px wide or 500px tall. Picking one closes the menu and
 * fires `pick` with its value. Esc or a click outside closes it. It won't
 * open over another dialog, so only one overlay shows at a time. Set
 * `shortcut="none"` to open it only with `show()`. Its search field is
 * focused as it opens where there's likely a keyboard (`focus-search`), so a
 * phone's on-screen keyboard only comes up when the field is tapped.
 *
 * The search ranks: best matches first, each option's `weight` raising or
 * lowering it, and with `history-key` set, the commands picked often and
 * lately rank higher too. The picks are kept in `localStorage` under
 * `gw-command-history:` and the key.
 *
 * Chips under the search field narrow the list to a kind of command, one at
 * a time: `group-chips` gives one for each group, and `chips` the app's own,
 * each showing one or more groups. Pressing the chip that's on shows every
 * group again. Pinned commands show whatever the chip, and a chip whose
 * groups have no commands is left out, as is the row when fewer than two
 * chips are left. `filter` names the chip it opens on. The chips sit in a
 * scrolling `gw-row`, so when they don't fit it scrolls sideways: a mouse
 * drags it, touch swipes it, and a ‹ or › button over each end scrolls it
 * while there's more that way.
 *
 * A command with `menu` has actions of its own, opened from the list as on
 * `gw-option-list`, firing `menu-select` and `menu-check` with the menu
 * still open.
 *
 * @element gw-command-menu
 * @summary A searchable list of commands on Cmd+K or Ctrl+K.
 *
 * @attr {OptionItem[]} options - The commands, as JSON.
 * @attr {string} value - The current command, such as the page you're on. It's marked, and selected and scrolled into view each time the menu opens.
 * @attr {string} label - The accessible name. Defaults to `Commands`.
 * @attr {string} placeholder - The search placeholder. Defaults to `Search commands`.
 * @attr {string} no-match-label - What it says when the search matches nothing, for an app in another language. Defaults to `No matches`.
 * @attr {string} shortcut - `mod+` and the key that opens it with Cmd or Ctrl, such as `mod+k` or `mod+p`, or `none`. Defaults to `mod+k`.
 * @attr {string} move-hint - The footer's hint after the arrow keys. Defaults to `to move`.
 * @attr {string} pick-hint - The hint after Enter. Defaults to `to pick`.
 * @attr {string} close-hint - The hint after Esc. Defaults to `to close`.
 * @attr {string} pick-key - The name of the key that picks, for a keyboard in another language. Defaults to `Enter`.
 * @attr {string} close-key - The name of the key that closes. Defaults to `Esc`.
 * @attr {number} sheet-below - Overrides the viewport width in pixels below which it's a bottom sheet; `0` turns the width rule off. Defaults to `600`.
 * @attr {number} sheet-below-height - Overrides the viewport height in pixels below which it's a bottom sheet, such as a phone on its side; `0` turns the height rule off. Defaults to `500`.
 * @attr {"half"|"largest"} open-at - The size a bottom sheet opens at: `half` the screen, or its `largest`, with the smaller ones still a drag away. Short content has one size, its own, either way, as does `resize="none"`. Defaults to `half`.
 * @attr {"snap"|"free"|"none"} resize - How a bottom sheet sizes: `snap` to its smallest, opening and largest sizes, `free` wherever it's let go, or `none` at its content's height, up to the largest. Defaults to `none`: a search list cut short under a keyboard is no use.
 * @attr {boolean} no-swipe-close - A swipe resists and springs back rather than closing the bottom sheet.
 * @attr {boolean} no-outside-close - A press outside does nothing, at any size.
 * @attr {boolean} no-back-close - Escape and Back don't close it, at any size.
 * @attr {boolean} no-handle - Hides the bottom sheet's bar.
 * @attr {boolean} no-handle-tap - A press on the bar does nothing.
 * @attr {"anywhere"|"handle"} drag-from - Where a finger drags the bottom sheet from: `anywhere`, or the bar only. Defaults to `anywhere`.
 * @attr {string} handle-label - The bar's name, for an app in another language. Defaults to `Size`.
 * @attr {number} swipe-speed - How fast, in pixels a second, a release counts as a quick swipe. Defaults to `500`.
 * @attr {number} close-distance - How far, in pixels, below its smallest size a slow drag closes it, never more than half that size. Defaults to `56`.
 * @attr {boolean} open - Whether it shows.
 * @attr {"ranked"|"contains"} match - How the search matches: `ranked` orders by how well each command matches, `contains` keeps the list's order. Defaults to `ranked`.
 * @attr {"auto"|"always"|"never"} focus-search - Whether opening it focuses the search field. `auto` does unless the device likely has no keyboard, such as a phone. Defaults to `auto`.
 * @attr {string} history-key - Remembers what's picked under this key, and ranks commands picked often and lately higher. Empty, the default, remembers nothing.
 * @attr {boolean} group-chips - Shows a chip for each group of commands, when `chips` is empty.
 * @attr {CommandChip[]} chips - The app's own chips, as JSON, each with a `value`, `label`, optional `icon` and the `groups` it shows, which default to the one named `label`.
 * @attr {string} filter - The `value` of the chip it opens on. Empty, the default, opens on every group.
 * @attr {"auto"|"always"|"none"} menu-trigger - When a command with `menu` shows its ⋮ button, as on `gw-option-list`. Defaults to `auto`.
 * @attr {string} menu-label - The ⋮ button's tooltip, for an app in another language. Defaults to `More actions`.
 * @attr {string} chips-label - The chips' accessible name, for an app in another language. Defaults to `Show only`.
 * @attr {string} scroll-left-label - The name of the button that scrolls the chips left. Defaults to `Scroll left`.
 * @attr {string} scroll-right-label - The name of the button that scrolls the chips right. Defaults to `Scroll right`.
 *
 * @csspart dialog - The menu's surface.
 * @csspart list - The `gw-option-list` of commands.
 * @csspart chips - The row of chips under the search field.
 * @csspart chips-row - The scrolling `gw-row` the chips sit in, with its scroll buttons.
 * @csspart chip - Each chip, a toggle `gw-button`.
 * @csspart footer - The row of key hints.
 * @csspart handle - A bottom sheet's bar.
 * @csspart hint - Each key hint.
 * @csspart key - Each key in a hint.
 *
 * @cssprop --gw-command-menu-top - How far down the page it opens. Defaults to `12vh`.
 * @cssprop --gw-command-menu-width - The widest it grows. Defaults to `36rem`.
 * @cssprop --gw-command-menu-height - The tallest it grows. Defaults to `70vh`.
 * @cssprop --gw-command-menu-list-height - The tallest the list grows. Defaults to `min(24rem, 56vh)`.
 * @cssprop --gw-command-menu-sheet-list-height - The tallest the list grows as a bottom sheet. Defaults to `60vh`, or with `resize` set to `snap` or `free`, to what the sheet's size leaves it.
 * @cssprop --gw-adaptive-sheet-width - The widest it grows as a bottom sheet, centered. Defaults to `40rem`.
 * @cssprop --gw-adaptive-sheet-height - The largest the whole sheet grows, the list scrolling within it. Defaults to `90dvh`.
 * @cssprop --gw-adaptive-sheet-top-gap - The page always left showing above it, below the status bar. Defaults to `48px`.
 * @cssprop --gw-adaptive-sheet-handle-width - The bar's width. Defaults to `40px`.
 * @cssprop --gw-adaptive-sheet-handle-height - The bar's height. Defaults to `4px`.
 * @cssprop --gw-adaptive-sheet-handle-color - The bar's color. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-command-menu-background - The surface. Defaults to `--gw-color-surface-overlay`.
 * @cssprop --gw-command-menu-border-color - The border. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-command-menu-radius - The corners. Defaults to `--gw-radius-panel`.
 * @cssprop --gw-command-menu-shadow - The shadow. Defaults to `--gw-shadow-l`.
 * @cssprop --gw-command-menu-backdrop - The backdrop over the page. Defaults to `rgb(0 0 0 / 60%)`.
 * @cssprop --gw-command-menu-chip-scale - Scales each chip and the scroll buttons beside them, as `--gw-button-scale` does. Defaults to `0.8`, small.
 * @cssprop --gw-command-menu-chips-gap - The space between the chips. Defaults to `--gw-space-2`.
 *
 * @fires {CustomEvent<{ value: string }>} pick - When a command is picked, with its `value` in `detail`.
 * @fires {CustomEvent<{ query: string }>} search - When the search changes, with its text in `detail`, so an app can add `pinned` commands it works out from it, such as for a pasted link.
 * @fires {CustomEvent<{ value: string }>} filter - When a chip is pressed, with the `value` of the chip that's now on in `detail`, or empty for every group.
 * @fires {CustomEvent<{ value: string, item: string }>} menu-select - When an item in a command's `menu` is chosen, with the command's `value` and the item's value as `item`.
 * @fires {CustomEvent<{ value: string, item: string, checked: boolean }>} menu-check - When a checkbox item in a command's `menu` is toggled, with the command's `value`, the item's and the state it should change to. The menu stays open; set `options` again with the new `checked` to show it.
 */
export class GwCommandMenu extends GwElement {
  static override properties = {
    options: { type: "json" },
    value: {},
    label: {},
    placeholder: {},
    noMatchLabel: { attribute: "no-match-label" },
    shortcut: {},
    moveHint: { attribute: "move-hint" },
    pickHint: { attribute: "pick-hint" },
    closeHint: { attribute: "close-hint" },
    pickKey: { attribute: "pick-key" },
    closeKey: { attribute: "close-key" },
    sheetBelow: { type: "number", attribute: "sheet-below" },
    sheetBelowHeight: { type: "number", attribute: "sheet-below-height" },
    ...sheetProperties,
    open: { type: "boolean", reflect: true },
    match: {},
    focusSearch: { attribute: "focus-search" },
    historyKey: { attribute: "history-key" },
    groupChips: { type: "boolean", attribute: "group-chips" },
    chips: { type: "json" },
    filter: {},
    menuTrigger: { attribute: "menu-trigger" },
    menuLabel: { attribute: "menu-label" },
    chipsLabel: { attribute: "chips-label" },
    scrollLeftLabel: { attribute: "scroll-left-label" },
    scrollRightLabel: { attribute: "scroll-right-label" },
  } as const;

  static override styles = [
    base,
    css`
      dialog {
        top: var(--gw-command-menu-top, 12vh);
        width: min(
          var(--gw-command-menu-width, 36rem),
          calc(100vw - 2 * var(--gw-space-3))
        );
        max-height: var(--gw-command-menu-height, 70vh);
        padding: 0;
        margin-block: 0;
        overflow: hidden;
        color: var(--gw-color-text-primary);
        background: var(
          --gw-command-menu-background,
          var(--gw-color-surface-overlay)
        );
        border: max(var(--gw-border-width), 1px) solid
          var(--gw-command-menu-border-color, var(--gw-color-border-loud));
        border-radius: var(--gw-command-menu-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-command-menu-shadow, var(--gw-shadow-l));
        /* A finger on the backdrop never pans, so a drifting tap still
           closes it; the list and chips scroll on their own */
        touch-action: none;
        --gw-option-list-height: var(
          --gw-command-menu-list-height,
          min(24rem, 56vh)
        );
      }

      dialog::backdrop {
        background: var(--gw-command-menu-backdrop, rgb(0 0 0 / 60%));
      }

      dialog,
      dialog::backdrop {
        opacity: 0;
        transition:
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          scale var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      dialog {
        scale: 0.96;
      }

      dialog[open],
      dialog[open]::backdrop {
        opacity: 1;
      }

      dialog[open] {
        scale: 1;
      }

      @starting-style {
        dialog[open],
        dialog[open]::backdrop {
          opacity: 0;
        }

        dialog[open] {
          scale: 0.96;
        }
      }

      dialog[data-placement="sheet"] {
        ${sheetLayout}
        padding-block-end: env(safe-area-inset-bottom);
        --gw-option-list-height: var(--gw-command-menu-sheet-list-height, 60vh);
      }

      /* With sizes to set, the list fills the one it's at */
      dialog[data-placement="sheet"][data-resizes] {
        --gw-option-list-height: var(--gw-command-menu-sheet-list-height, none);
      }

      /* The list shrinks to the sheet's height and scrolls */
      dialog[data-placement="sheet"][open] {
        display: flex;
        flex-direction: column;
        opacity: 1;
        translate: 0 0;
      }

      @starting-style {
        dialog[data-placement="sheet"][open] {
          translate: 0 100%;
        }
      }

      footer {
        display: flex;
        gap: var(--gw-space-3);
        padding: var(--gw-space-2) var(--gw-space-3);
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
        border-block-start: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      kbd {
        padding: var(--gw-space-0-5) calc(var(--gw-space-1) * 1.5);
        font: inherit;
        line-height: 1;
        background: color-mix(
          in oklab,
          var(--gw-color-surface-overlay),
          var(--gw-color-text-primary) 8%
        );
        border: 1px solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-control);
      }

      dialog[data-placement="sheet"] footer {
        display: none;
      }

      .chips {
        flex: none;
        padding: var(--gw-space-2) var(--gw-space-3);
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      .chips[hidden] {
        display: none;
      }

      /* One row that scrolls sideways, by dragging or its buttons, when the
         chips don't fit; the buttons match the chips' size */
      gw-row {
        --gw-gap: var(--gw-command-menu-chips-gap, var(--gw-space-2));
        --gw-row-scroll-button-scale: var(--gw-command-menu-chip-scale, 0.8);
      }

      gw-row gw-button {
        flex: none;
        --gw-button-scale: var(--gw-command-menu-chip-scale, 0.8);
      }
    `,
  ];

  declare options: readonly OptionItem[];
  /** The current command, marked and selected when the menu opens. */
  declare value: string;
  declare label: string;
  declare placeholder: string;
  declare noMatchLabel: string;
  /** `mod+` and a key, such as `mod+k` (the default), opens it on Cmd or Ctrl and that key; `none` turns that off. */
  declare shortcut: string;
  declare moveHint: string;
  declare pickHint: string;
  declare closeHint: string;
  declare pickKey: string;
  declare closeKey: string;
  /** The viewport width in pixels below which it's a bottom sheet. */
  declare sheetBelow: number;
  /** The viewport height in pixels below which it's a bottom sheet. */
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
  declare open: boolean;
  /** `ranked` orders the search's matches by score; `contains` keeps the list's order. */
  declare match: "ranked" | "contains";
  /** Whether opening it focuses the search field; `auto` does unless the device likely has no keyboard. */
  declare focusSearch: "auto" | "always" | "never";
  /** The key picks are remembered under, or empty to remember none. */
  declare historyKey: string;
  /** Shows a chip for each group of commands, when `chips` is empty. */
  declare groupChips: boolean;
  /** The app's own chips, each narrowing the list to its groups. */
  declare chips: readonly CommandChip[];
  /** The `value` of the chip it opens on, or empty for every group. */
  declare filter: string;
  /** When a command with `menu` shows its ⋮ button, as on `gw-option-list`. */
  declare menuTrigger: "auto" | "always" | "none";
  /** The ⋮ button's tooltip. */
  declare menuLabel: string;
  declare chipsLabel: string;
  declare scrollLeftLabel: string | undefined;
  declare scrollRightLabel: string | undefined;

  /** The scrolling row the chips sit in, which drags and has scroll buttons. */
  readonly #chipsRow = h("gw-row", {
    scroll: "",
    nowrap: true,
    part: "chips-row",
  });

  /** The chips' row, in the list's `filters` slot under its search field. */
  readonly #chips = h(
    "div",
    {
      class: "chips",
      part: "chips",
      role: "group",
      slot: "filters",
      hidden: true,
    },
    this.#chipsRow,
  );

  readonly #list = h(
    "gw-option-list",
    { search: true, part: "list" },
    this.#chips,
  );

  /** The `value` of the chip that's on while it's open, or empty. */
  #filter = "";

  /** What the chips' row was last built from, so it's only rebuilt when that changes. */
  #chipsKey = "";

  readonly #moveHint = h("span");

  readonly #pickHint = h("span");

  readonly #closeHint = h("span");

  readonly #pickKey = h("kbd", { part: "key" });

  readonly #closeKey = h("kbd", { part: "key" });

  readonly #dialog: HTMLDialogElement = h(
    "dialog",
    { part: "dialog" },
    this.#list,
    h(
      "footer",
      { part: "footer", "aria-hidden": "true" },
      h(
        "span",
        { part: "hint" },
        h("kbd", { part: "key" }, "↑"),
        " ",
        h("kbd", { part: "key" }, "↓"),
        " ",
        this.#moveHint,
      ),
      h("span", { part: "hint" }, this.#pickKey, " ", this.#pickHint),
      h("span", { part: "hint" }, this.#closeKey, " ", this.#closeHint),
    ),
  );

  constructor() {
    super();
    this.options = [];
    this.value = "";
    this.label = "Commands";
    this.placeholder = "Search commands";
    this.noMatchLabel = "No matches";
    this.shortcut = "mod+k";
    this.moveHint = "to move";
    this.pickHint = "to pick";
    this.closeHint = "to close";
    this.pickKey = "Enter";
    this.closeKey = "Esc";
    this.sheetBelow = defaultSheetBelow;
    this.sheetBelowHeight = defaultSheetBelowHeight;
    // A search list under a keyboard is no use cut short, so it keeps to its
    // own height
    Object.assign(this, sheetDefaults("none"));
    this.open = false;
    this.match = "ranked";
    this.focusSearch = "auto";
    this.historyKey = "";
    this.groupChips = false;
    this.chips = [];
    this.filter = "";
    this.menuTrigger = "auto";
    this.menuLabel = "More actions";
    this.chipsLabel = "Show only";
    this.scrollLeftLabel = undefined;
    this.scrollRightLabel = undefined;
  }

  /** The chips to show: the app's or one for each group, less those with no commands. */
  #shownChips(options: readonly OptionItem[]) {
    const chips = Array.isArray(this.chips) ? this.chips : [];
    const groups = new Set(groupChips(options).map(({ value }) => value));

    const shown = (
      chips.length > 0 ? chips : this.groupChips ? groupChips(options) : []
    ).filter((chip) => chipGroups(chip).some((group) => groups.has(group)));

    return shown.length < 2 ? [] : shown;
  }

  /** Builds the chips' row when the chips change, then marks the one that's on. */
  #renderChips(chips: readonly CommandChip[]) {
    const key = JSON.stringify(chips);

    if (key !== this.#chipsKey) {
      this.#chipsKey = key;
      this.#chipsRow.replaceChildren(
        ...chips.map((chip) =>
          h(
            "gw-button",
            {
              part: "chip",
              variant: "neutral",
              appearance: "outlined",
              toggle: true,
              icon: chip.icon,
              "data-value": chip.value,
            },
            chip.label,
          ),
        ),
      );
    }

    this.#chips.hidden = chips.length === 0;
    setAttribute(this.#chips, "aria-label", this.chipsLabel);
    setAttribute(this.#chipsRow, "scroll-left-label", this.scrollLeftLabel);
    setAttribute(this.#chipsRow, "scroll-right-label", this.scrollRightLabel);

    for (const button of this.#chipsRow.children) {
      setAttribute(
        button,
        "pressed",
        button.getAttribute("data-value") === this.#filter,
      );
    }
  }

  readonly #onChip = (event: Event) => {
    const button = event
      .composedPath()
      .find(
        (node): node is HTMLElement =>
          node instanceof HTMLElement && node.dataset.value !== undefined,
      );

    if (button === undefined) return;

    const value = button.dataset.value ?? "";

    this.#filter = this.#filter === value ? "" : value;
    this.requestUpdate("filter");
    this.dispatchEvent(
      new CustomEvent("filter", {
        detail: { value: this.#filter },
        bubbles: true,
        composed: true,
      }),
    );
  };

  /** Where the picks are kept, or undefined with no `history-key`. */
  get #historyStorageKey() {
    return this.historyKey === ""
      ? undefined
      : `gw-command-history:${this.historyKey}`;
  }

  /** How much each command's past picks raise it, read as the menu opens. */
  #boost: ((option: OptionItem) => number) | undefined;

  #readHistory() {
    const key = this.#historyStorageKey;

    if (key === undefined) {
      this.#boost = undefined;

      return;
    }

    const history = readPickHistory(getStorage().get(key));
    const now = Date.now();

    this.#boost = (option) => frecency(history[option.value] ?? [], now);
  }

  #remember(value: string) {
    const key = this.#historyStorageKey;

    if (key === undefined || value === "") return;

    const storage = getStorage();

    storage.set(key, recordPick(readPickHistory(storage.get(key)), value));
  }

  show() {
    this.open = true;
  }

  close() {
    // Before anything moves, so a swipe leaves from where the finger did
    this.#sheet?.stop();
    this.open = false;
  }

  // Made as it first opens as a sheet, once the list has what scrolls
  #sheet: SheetDrag | undefined;

  // Stops watching the screen for a switch between sheet and modal
  #unwatch: (() => void) | undefined;

  get #rule() {
    return { below: this.sheetBelow, belowHeight: this.sheetBelowHeight };
  }

  // A sheet or a modal, as the screen is now, which can change while it's open
  readonly #place = () => {
    const sheet = opensAsSheet(this.#rule);

    this.#dialog.dataset.placement = sheet ? "sheet" : "center";

    if (!sheet) {
      this.#sheet?.detach();

      return;
    }

    if (!this.#dialog.open) return;

    this.#sheet ??= new SheetDrag(
      this,
      { surface: this.#dialog, body: this.#list.scroller },
      this,
      () => this.close(),
    );
    this.#sheet.attach();
  };

  readonly #onShortcut = (event: KeyboardEvent) => {
    const key = /^mod\+(.+)$/i.exec(this.shortcut.trim())?.[1]?.toLowerCase();

    if (
      key === undefined ||
      event.defaultPrevented ||
      event.key.toLowerCase() !== key ||
      !(event.metaKey || event.ctrlKey) ||
      event.altKey ||
      event.shiftKey
    ) {
      return;
    }

    event.preventDefault();

    if (this.open) {
      this.close();

      return;
    }

    // One overlay at a time: another open dialog keeps the page
    if (
      document.querySelector(
        "dialog[open], gw-dialog[open], gw-command-menu[open]",
      )
    ) {
      return;
    }

    this.show();
  };

  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener("keydown", this.#onShortcut);
  }

  override disconnectedCallback() {
    document.removeEventListener("keydown", this.#onShortcut);
    this.#sheet?.stop();
    // Removed while open, it gets no `close`
    this.#unwatch?.();
    this.#unwatch = undefined;
    super.disconnectedCallback();
  }

  protected override create(root: ShadowRoot) {
    this.#dialog.addEventListener("close", () => {
      this.open = false;
      this.#sheet?.stop();
      this.#unwatch?.();
      this.#unwatch = undefined;
    });
    // A press on the backdrop closes it, even a tap that drifts
    dismissOnPress(this.#dialog, () => {
      if (!this.noOutsideClose) this.close();
    });
    // Escape is taken at the key, since after two in a row the browser closes
    // a dialog whatever `cancel` says
    this.#dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && this.noBackClose) event.preventDefault();
    });
    this.#dialog.addEventListener("cancel", (event) => {
      if (this.noBackClose) event.preventDefault();
    });
    this.#list.addEventListener("pick", (event) => {
      event.stopPropagation();

      const value =
        event instanceof CustomEvent &&
        event.detail !== null &&
        "value" in event.detail
          ? String(event.detail.value)
          : "";

      this.#remember(value);
      this.close();
      this.dispatchEvent(
        new CustomEvent("pick", {
          detail: { value },
          bubbles: true,
          composed: true,
        }),
      );
    });
    this.#chips.addEventListener("click", this.#onChip);
    // A press on a chip leaves the focus in the search field, so typing and
    // the arrow keys carry on; Tab still reaches the chips
    this.#chips.addEventListener("mousedown", (event) => {
      event.preventDefault();
    });
    root.append(this.#dialog);
  }

  protected override update() {
    const list = this.#list;
    const dialog = this.#dialog;
    const options = Array.isArray(this.options) ? this.options : [];
    const opening = this.open && !dialog.open;

    // Each time it opens, it starts on the chip `filter` names
    if (opening) this.#filter = this.filter;

    const chips = this.#shownChips(options);
    const chip = chips.find(({ value }) => value === this.#filter);

    if (chip === undefined) this.#filter = "";

    this.#renderChips(chips);
    list.options = options;

    const groups = chip === undefined ? [] : chipGroups(chip);

    // Only a change of chip narrows the list, which starts it from the top
    if (groups.join("\n") !== list.groups.join("\n")) list.groups = groups;

    list.value = this.value;
    list.label = this.label;
    list.placeholder = this.placeholder;
    list.noMatchLabel = this.noMatchLabel;
    list.match = this.match;
    list.focusSearch = this.focusSearch;
    list.menuTrigger = this.menuTrigger;
    list.menuLabel = this.menuLabel;
    this.#moveHint.textContent = this.moveHint;
    this.#pickHint.textContent = this.pickHint;
    this.#closeHint.textContent = this.closeHint;
    this.#pickKey.textContent = this.pickKey;
    this.#closeKey.textContent = this.closeKey;
    dialog.setAttribute("aria-label", this.label);
    dialog.toggleAttribute("data-resizes", this.resize !== "none");

    if (opening) {
      this.#place();
      this.#readHistory();
      list.boost = this.#boost;
      dialog.showModal();
      // The shell's back gesture closes it as Esc does
      watchCloseRequests(dialog, () => dialog.requestClose());
      list.reset();
      document.dispatchEvent(new Event("gw-dialog-open"));
    }

    // An update to one that has left the page would watch with nothing to stop it
    if (this.open && this.isConnected) {
      this.#unwatch?.();
      this.#unwatch = watchSheetRule(this.#rule, this.#place);
      // Also fits a sheet to options changed while it's open
      this.#place();
    } else if (!this.open && dialog.open) {
      this.#sheet?.stop();
      dialog.close();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-command-menu": GwCommandMenu;
  }
}
