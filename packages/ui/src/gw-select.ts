/**
 * `gw-select`: a labeled picker with search, a bottom sheet on phones.
 * Docs: https://groundwork.timmo.dev/components/select
 *
 * @module
 */
import {
  defaultSheetBelow,
  defaultSheetBelowHeight,
  opensAsSheet,
} from "./adaptive.js";
import { h, setAttribute } from "./element.js";
import { FieldInfo } from "./field-info.js";
import { LightElement, fieldId } from "./fields.js";
import type {} from "./gw-mark.js";
import { contentWidth } from "./gw-option-list.js";
import type { OptionItem } from "./gw-option-list.js";
import { setMark } from "./kept-mark.js";
import { findOption, flattenOptions } from "./option-tree.js";
import { Scrim } from "./scrim.js";
import {
  closeHeld,
  SheetDrag,
  type SheetOpenAt,
  type SheetResize,
  sheetDefaults,
  sheetProperties,
} from "./sheet-drag.js";
import { createIcon, setIconPath } from "./styles.js";

/** @deprecated Use `OptionItem`, which also takes an icon, description and group. */
export type SelectOption = OptionItem;

/** An option being read from markup, filled in field by field. */
type DraftOption = { -readonly [Key in keyof OptionItem]: OptionItem[Key] };

// MDI's chevron-down
const chevronIcon =
  "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z";

/**
 * A labeled select whose list opens under it. Long lists get a search field,
 * focused as the list opens where there's likely a keyboard (`focus-search`),
 * and only the options in view are rendered. Move
 * with the arrow keys and pick with Enter. On a narrow or short screen,
 * under 600px wide or 500px tall, the list is a bottom sheet. While it's
 * open, a clear scrim (`.gw-scrim`) covers the page, so a click outside only
 * closes it, and nothing beneath reacts; so does the back gesture on a phone.
 *
 * Pass `options`, or write `<option>` children (in `<optgroup>`s for
 * groups, with `data-icon`, `data-swatch` and `data-description`), which it
 * reads once when it first connects. A hidden input carries the value in
 * forms, and it fires `change` when the value changes.
 *
 * With `multiple` it picks several: each pick toggles an option in `values`
 * and the list stays open, the trigger shows the first choice and how many
 * more, and a row under the list holds Clear, which empties it, and Done,
 * which closes the list. A hidden input per value carries them in forms.
 *
 * An option with `menu` has actions of its own, opened from the list as on
 * `gw-option-list`, firing `menu-select` and `menu-check`.
 *
 * @element gw-select
 * @summary A labeled picker with search, a bottom sheet on phones.
 *
 * @attr {string} label - The field's label.
 * @attr {string} name - The form field name.
 * @attr {string} value - The chosen option's value.
 * @attr {boolean} multiple - Picks several options, kept in `values`.
 * @attr {string[]} values - The chosen options' values with `multiple`, as JSON.
 * @attr {string} hint - One line of help under the field.
 * @attr {string} info - Longer help, opened from an (i) button by the label.
 * @attr {string} info-label - The (i) button's name, for an app in another language. Defaults to `About` and the label.
 * @attr {string} placeholder - What the trigger shows with nothing chosen. Defaults to `Choose`.
 * @attr {"auto"|"always"|"never"} search - Whether the list has a search field; `auto` adds one from `search-from` options. Defaults to `auto`.
 * @attr {number} search-from - How many options `search="auto"` adds a search field from. Defaults to `7`.
 * @attr {string} search-label - The search field's placeholder, for an app in another language. Defaults to `Search`.
 * @attr {string} no-match-label - What the list says when the search matches nothing. Defaults to `No matches`.
 * @attr {"ranked"|"contains"} match - How the search matches: `ranked` orders by how well each option matches, `contains` keeps the list's order. Defaults to `ranked`.
 * @attr {"auto"|"always"|"never"} focus-search - Whether opening the list focuses its search field. `auto` does unless the device likely has no keyboard, such as a phone, so its on-screen keyboard only comes up when the field is tapped. Defaults to `auto`.
 * @attr {number} sheet-below - Overrides the viewport width in pixels below which the list is a bottom sheet; `0` turns the width rule off. Defaults to `600`.
 * @attr {number} sheet-below-height - Overrides the viewport height in pixels below which the list is a bottom sheet, such as a phone on its side; `0` turns the height rule off. Defaults to `500`.
 * @attr {"half"|"largest"} open-at - The size a bottom sheet opens at: `half` the screen, or its `largest`, with the smaller ones still a drag away. Short content has one size, its own, either way. Defaults to `half`.
 * @attr {"snap"|"free"|"none"} resize - How a bottom sheet sizes: `snap` to its smallest, opening and largest sizes, `free` wherever it's let go, or `none` at its content's height, up to the largest. Defaults to `snap`.
 * @attr {boolean} no-swipe-close - A swipe resists and springs back rather than closing the bottom sheet.
 * @attr {boolean} no-outside-close - A press outside does nothing, under the field too.
 * @attr {boolean} no-back-close - Escape and Back don't close it, under the field too.
 * @attr {boolean} no-handle - Hides the bottom sheet's bar.
 * @attr {boolean} no-handle-tap - A press on the bar does nothing.
 * @attr {"anywhere"|"handle"} drag-from - Where a finger drags the bottom sheet from: `anywhere`, or the bar only. Defaults to `anywhere`.
 * @attr {string} handle-label - The bar's name, for an app in another language. Defaults to `Size`.
 * @attr {number} swipe-speed - How fast, in pixels a second, a release counts as a quick swipe. Defaults to `500`.
 * @attr {number} close-distance - How far, in pixels, below its smallest size a slow drag closes it, never more than half that size. Defaults to `56`.
 * @attr {boolean} disabled - Disables the field.
 * @attr {boolean} open - Whether the list shows.
 * @attr {OptionItem[]} options - The options, as JSON.
 * @attr {boolean} label-hidden - Hides the label but keeps it for assistive technology.
 * @attr {boolean} inline-label - Shows the label inside the trigger, before the value, for toolbars and filters.
 * @attr {"xs"|"small"|"medium"|"large"|"xl"} size - The field's size, 40px tall at medium. Defaults to `medium`.
 * @attr {"auto"|"always"|"none"} menu-trigger - When an option with `menu` shows its ⋮ button, as on `gw-option-list`. Defaults to `auto`.
 * @attr {string} menu-label - The ⋮ button's tooltip, for an app in another language. Defaults to `More actions`.
 * @attr {string} clear-label - The button that clears a multiple choice, for an app in another language. Defaults to `Clear`.
 * @attr {string} done-label - The button that closes the list with `multiple`, for an app in another language. Defaults to `Done`.
 *
 * @cssprop --gw-field-scale - Scales the field, around 1 for medium.
 * @cssprop --gw-control-scale - Scales its height with the theme's density. The theme sets it.
 * @cssprop --gw-select-sheet-height - The tallest the list grows as a bottom sheet. Defaults to `none`: it fills the sheet.
 * @cssprop --gw-select-gap - The space between the trigger and the list, kept from the window's edges too. Defaults to `6px`.
 * @cssprop --gw-select-max-height - The tallest the list grows beside the trigger, whichever side it opens on, never past the room there. Unset, only the room caps it. A plain `max-height` or `min-height` on the popup gives way when it opens over, or is too tall for both sides. Not for the sheet.
 * @cssprop --gw-select-position-area - Where the list opens beside the trigger, as a `position-area`, flipping when there's no room. Defaults to `block-end span-inline-end`, under it from its start edge.
 * @cssprop --gw-select-backdrop - The backdrop behind the sheet. Defaults to `rgb(0 0 0 / 40%)`.
 * @cssprop --gw-adaptive-sheet-width - The widest the sheet grows, centered. Defaults to `40rem`.
 * @cssprop --gw-adaptive-sheet-height - The largest the whole sheet grows, the list scrolling within it. Defaults to `90dvh`.
 * @cssprop --gw-adaptive-sheet-open-height - The height of its half size, which a longer list opens at unless `open-at` is `largest`. Defaults to `50dvh`.
 * @cssprop --gw-adaptive-sheet-min-height - A bottom sheet's smallest size; `0` for none. Defaults to `25dvh`.
 * @cssprop --gw-adaptive-sheet-top-gap - The page always left showing above it, below the status bar. Defaults to `48px`.
 * @cssprop --gw-adaptive-sheet-handle-width - The bar's width. Defaults to `40px`.
 * @cssprop --gw-adaptive-sheet-handle-height - The bar's height. Defaults to `4px`.
 * @cssprop --gw-adaptive-sheet-handle-color - The bar's color. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-sheet-body-height - Set by an open bottom sheet on the select: the height its list has to fill. Read it, don't set it.
 * @cssprop --gw-select-clear-height - The height of the Clear and Done buttons with `multiple`. Defaults to `2.5rem`.
 * @cssprop --gw-field-info-size - The (i) button by the label that opens `info`, with its icon two thirds of it. Defaults to `1.5rem`.
 * @cssprop --gw-target-min - The least hit area of the trigger and the (i) button, reaching past their edges where they're smaller. The theme sets it, larger on a touch screen; `0px` turns it off.
 *
 * @fires {Event} change - When the value, or `values` with `multiple`, changes.
 * @fires {CustomEvent<{ query: string }>} search - When the list's search changes, with its text in `detail`.
 * @fires {CustomEvent<{ value: string, item: string }>} menu-select - When an item in an option's `menu` is chosen, with the option's `value` and the item's value as `item`.
 * @fires {CustomEvent<{ value: string, item: string, checked: boolean }>} menu-check - When a checkbox item in an option's `menu` is toggled, with the option's `value`, the item's and the state it should change to. The menu stays open; set `options` again with the new `checked` to show it.
 */
export class GwSelect extends LightElement {
  static override properties = {
    label: {},
    name: {},
    value: {},
    multiple: { type: "boolean", reflect: true },
    values: { type: "json" },
    hint: {},
    info: {},
    infoLabel: { attribute: "info-label" },
    placeholder: {},
    search: {},
    searchFrom: { type: "number", attribute: "search-from" },
    searchLabel: { attribute: "search-label" },
    noMatchLabel: { attribute: "no-match-label" },
    match: {},
    focusSearch: { attribute: "focus-search" },
    sheetBelow: { type: "number", attribute: "sheet-below" },
    sheetBelowHeight: { type: "number", attribute: "sheet-below-height" },
    disabled: { type: "boolean" },
    open: { type: "boolean", reflect: true },
    options: { type: "json" },
    labelHidden: { type: "boolean", attribute: "label-hidden" },
    inlineLabel: { type: "boolean", attribute: "inline-label", reflect: true },
    size: { reflect: true },
    menuTrigger: { attribute: "menu-trigger" },
    menuLabel: { attribute: "menu-label" },
    clearLabel: { attribute: "clear-label" },
    doneLabel: { attribute: "done-label" },
    ...sheetProperties,
  } as const;

  declare label: string;
  declare name: string;
  declare value: string;
  declare multiple: boolean;
  declare values: readonly string[];
  declare hint: string;
  /** Longer help, opened from an (i) button by the label. */
  declare info: string;
  declare infoLabel: string;
  declare placeholder: string;
  /** `auto` shows a search field from `searchFrom` options; `always` or `never` overrides that. */
  declare search: "auto" | "always" | "never";
  declare searchFrom: number;
  declare searchLabel: string;
  declare noMatchLabel: string;
  /** `ranked` orders the search's matches by score; `contains` keeps the list's order. */
  declare match: "ranked" | "contains";
  /** Whether opening the list focuses its search field; `auto` does unless the device likely has no keyboard. */
  declare focusSearch: "auto" | "always" | "never";
  /** The viewport width in pixels below which the list is a bottom sheet. */
  declare sheetBelow: number;
  /** The viewport height in pixels below which the list is a bottom sheet. */
  declare sheetBelowHeight: number;
  declare disabled: boolean;
  declare open: boolean;
  declare options: readonly OptionItem[];
  declare labelHidden: boolean;
  declare inlineLabel: boolean;
  declare size: "xs" | "small" | "medium" | "large" | "xl";
  /** When an option with `menu` shows its ⋮ button, as on `gw-option-list`. */
  declare menuTrigger: "auto" | "always" | "none";
  /** The ⋮ button's tooltip. */
  declare menuLabel: string;
  declare clearLabel: string;
  declare doneLabel: string;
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

  readonly #id = fieldId();

  readonly #label = h("label", { id: `${this.#id}-label` });

  readonly #info = new FieldInfo(this.#label);

  readonly #icon = createIcon("");

  readonly #mark = h("gw-mark", { class: "gw-select-mark" });

  // The trigger is already labeled by the real label, so this copy is hidden
  // from assistive technology
  readonly #inline = h("span", {
    class: "gw-select-inline-label",
    "aria-hidden": "true",
  });

  readonly #text = h("span", { class: "gw-select-value" });

  readonly #trigger = h(
    "button",
    {
      type: "button",
      class: "gw-select-trigger",
      id: this.#id,
      "aria-haspopup": "listbox",
      "aria-labelledby": `${this.#id}-label ${this.#id}`,
    },
    this.#icon,
    this.#inline,
    // Keeps the visible text "Theme Base" rather than "ThemeBase", matching
    // the accessible name
    " ",
    this.#text,
    createIcon(chevronIcon),
  );

  readonly #input = h("input", { type: "hidden" });

  readonly #inputs = h("span", { hidden: true });

  readonly #hint = h("p", { class: "gw-hint", id: `${this.#id}-hint` });

  readonly #list = h("gw-option-list");

  readonly #clear = h(
    "button",
    { type: "button", class: "gw-select-clear" },
    "Clear",
  );

  readonly #done = h(
    "button",
    { type: "button", class: "gw-select-done" },
    "Done",
  );

  readonly #actions = h(
    "div",
    { class: "gw-select-actions" },
    this.#clear,
    this.#done,
  );

  readonly #popup = h(
    "div",
    { class: "gw-select-popup", popover: "manual" },
    this.#list,
    this.#actions,
  );

  readonly #scrim = new Scrim((way) => {
    if (!closeHeld(this, way)) this.#dismiss();
  });

  #width = 0;

  // Made as it first opens as a sheet, once the list has what scrolls
  #sheet: SheetDrag | undefined;

  // A person closing it, so the focus goes back to the field
  #dismiss() {
    this.close();
    this.#trigger.focus();
  }

  // The list is virtual, so CSS can't size the popup to it. It's measured from
  // every option, so a search or a pick never changes the width, and only
  // grows while the list is open. A sheet keeps the screen's width, and either
  // wraps what doesn't fit
  #fit() {
    const popup = this.#popup;

    if (!popup.matches(":popover-open")) return;

    const borders = popup.offsetWidth - popup.clientWidth;
    const needed = this.#list[contentWidth]() + borders;

    if (popup.dataset.placement !== "sheet") {
      this.#width = Math.max(this.#width, needed);
      popup.style.setProperty("--gw-select-list-width", `${this.#width}px`);
    }

    this.#list.wrap = needed > popup.offsetWidth;
  }

  // Swipeable and sizable while it's a sheet
  #size() {
    if (this.#popup.dataset.placement !== "sheet") {
      this.#sheet?.detach();

      return;
    }

    this.#sheet ??= new SheetDrag(
      this,
      {
        surface: this.#popup,
        body: this.#list.scroller,
        footer: this.#actions,
      },
      this,
      () => this.#dismiss(),
    );
    this.#sheet.attach();
  }

  constructor() {
    super();
    this.label = "";
    this.name = "";
    this.value = "";
    this.multiple = false;
    this.values = [];
    this.hint = "";
    this.info = "";
    this.infoLabel = "";
    this.placeholder = "Choose";
    this.search = "auto";
    this.searchFrom = 7;
    this.searchLabel = "Search";
    this.noMatchLabel = "No matches";
    this.match = "ranked";
    this.focusSearch = "auto";
    this.sheetBelow = defaultSheetBelow;
    this.sheetBelowHeight = defaultSheetBelowHeight;
    this.disabled = false;
    this.open = false;
    this.options = [];
    this.labelHidden = false;
    this.inlineLabel = false;
    this.size = "medium";
    this.menuTrigger = "auto";
    this.menuLabel = "More actions";
    this.clearLabel = "Clear";
    this.doneLabel = "Done";
    Object.assign(this, sheetDefaults());
  }

  /** Opens the list, such as from a keyboard shortcut. */
  show() {
    if (this.disabled || this.#popup.matches(":popover-open")) return;

    this.#popup.dataset.placement = this.#asSheet() ? "sheet" : "below";
    this.#scrim.show();
    this.#popup.showPopover({ source: this.#trigger });
    this.open = true;
    this.#size();
    this.#list.options = Array.isArray(this.options) ? this.options : [];
    this.#width = 0;
    this.#fit();
  }

  #asSheet() {
    return opensAsSheet({
      below: this.sheetBelow,
      belowHeight: this.sheetBelowHeight,
    });
  }

  close() {
    // The `toggle` comes a task later, and an update before it would take
    // `open` still being set as the app asking for the list again
    this.open = false;

    if (!this.#popup.matches(":popover-open")) return;

    this.#sheet?.stop();
    this.#popup.hidePopover();
  }

  #readChildren() {
    const children = [...this.querySelectorAll("option")];

    if (this.options.length === 0 && children.length > 0) {
      this.options = children.map((option) => {
        const group = option.parentElement;

        const item: DraftOption = {
          value: option.value,
          label: option.textContent.trim(),
        };

        if (option.dataset.icon !== undefined) item.icon = option.dataset.icon;

        if (option.dataset.swatch !== undefined) {
          item.swatch = option.dataset.swatch;
        }

        if (option.dataset.description !== undefined) {
          item.description = option.dataset.description;
        }

        if (option.disabled) item.disabled = true;

        if (group instanceof HTMLOptGroupElement) item.group = group.label;

        return item;
      });

      const picked = children.filter((option) => option.selected);

      if (this.multiple) {
        if (this.values.length === 0 && picked.length > 0) {
          this.values = picked.map((option) => option.value);
        }
      } else if (this.value === "" && picked[0] !== undefined) {
        this.value = picked[0].value;
      }
    }

    for (const element of this.querySelectorAll("option, optgroup")) {
      element.remove();
    }
  }

  // Follows the window as it turns or resizes, switching between a sheet
  // and a list under the field, which CSS anchor positioning keeps beside
  // it as the page scrolls
  readonly #position = () => {
    this.#popup.dataset.placement = this.#asSheet() ? "sheet" : "below";

    if (this.#popup.matches(":popover-open")) {
      this.#size();
      this.#fit();
    }
  };

  readonly #onToggle = (event: ToggleEvent) => {
    // A `toggle` from content inside the popup isn't the popup's own
    if (event.target !== this.#popup) return;

    // Removed before this came, it has already hidden and would listen for good
    if (event.newState === "open" && !this.#popup.matches(":popover-open")) {
      return;
    }

    this.open = event.newState === "open";

    if (this.open) {
      this.#position();
      this.#list.reset();
      this.#fit();
      window.addEventListener("resize", this.#position);

      return;
    }

    this.#scrim.hide();
    this.#sheet?.stop();
    this.#stopListening();
  };

  #stopListening() {
    window.removeEventListener("resize", this.#position);
  }

  override disconnectedCallback() {
    this.#stopListening();
    // Removed while open, it closes with no `toggle`
    this.#scrim.hide();
    this.#sheet?.stop();
    super.disconnectedCallback();
  }

  protected override create(root: HTMLElement) {
    this.#readChildren();

    this.#label.addEventListener("click", () => {
      this.#trigger.focus();
    });
    this.#trigger.addEventListener("click", () => {
      if (this.open) {
        this.close();
      } else {
        this.show();
      }
    });
    this.#trigger.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        this.show();
      }
    });
    this.#popup.addEventListener("toggle", this.#onToggle);
    this.#popup.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();

        if (!this.noBackClose) this.#dismiss();
      } else if (event.key === "Tab") {
        this.#dismiss();
      }
    });
    this.#list.addEventListener("pick", (event) => {
      event.stopPropagation();

      const value =
        event instanceof CustomEvent &&
        event.detail !== null &&
        "value" in event.detail
          ? String(event.detail.value)
          : "";

      if (this.multiple) {
        const chosen = Array.isArray(this.values) ? this.values : [];

        this.values = chosen.includes(value)
          ? chosen.filter((item) => item !== value)
          : [...chosen, value];
        this.dispatchEvent(new Event("change", { bubbles: true }));

        return;
      }

      this.close();
      this.#trigger.focus();

      if (value !== this.value) {
        this.value = value;
        this.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    this.#clear.addEventListener("click", () => {
      this.values = [];
      this.close();
      this.#trigger.focus();
      this.dispatchEvent(new Event("change", { bubbles: true }));
    });
    this.#done.addEventListener("click", () => {
      this.close();
      this.#trigger.focus();
    });

    root.append(
      this.#info.heading,
      this.#trigger,
      this.#input,
      this.#inputs,
      this.#hint,
      this.#scrim.element,
      this.#popup,
    );
  }

  /** What the trigger says: the choice, or with `multiple` the first and how many more. */
  #summary(options: readonly OptionItem[]) {
    if (!this.multiple) {
      return findOption(options, this.value);
    }

    const values = Array.isArray(this.values) ? this.values : [];

    const chosen = flattenOptions(options).filter((option) =>
      values.includes(option.value),
    );

    const [first] = chosen;

    if (first === undefined) return undefined;

    if (chosen.length === 1) return first;

    // The mark stays the first one's, not one drawn from the summary
    const mark = first.mark && {
      ...first.mark,
      name: first.mark.name ?? first.label,
    };

    return { ...first, label: `${first.label} +${chosen.length - 1}`, mark };
  }

  protected override update() {
    // `open` set by the app shows or hides the list, as its own toggle does;
    // one that can't open, such as while disabled, goes back to closed
    if (this.open !== this.#popup.matches(":popover-open")) {
      if (this.open) this.show();
      else this.close();

      if (this.open && !this.#popup.matches(":popover-open")) {
        this.open = false;
      }
    } else if (this.open) {
      // Also fits it to options changed while it's open
      this.#position();
    }

    const options = Array.isArray(this.options) ? this.options : [];
    const selected = this.#summary(options);
    const values = Array.isArray(this.values) ? this.values : [];

    this.#label.textContent = this.label;
    this.#info.update(this.label, this.info, this.infoLabel);
    this.#info.heading.classList.toggle(
      "gw-visually-hidden",
      this.labelHidden || this.inlineLabel,
    );
    this.#inline.textContent = this.label;
    this.#inline.hidden = !this.inlineLabel;
    this.#text.textContent = selected?.label ?? this.placeholder;
    this.#text.toggleAttribute("data-placeholder", selected === undefined);
    setIconPath(this.#icon, selected?.icon ?? "");
    this.#icon.toggleAttribute(
      "hidden",
      selected?.icon === undefined || selected.mark !== undefined,
    );

    // A mark takes the icon's place, as in the list
    if (selected?.mark === undefined) {
      this.#mark.remove();
    } else {
      setMark(this.#mark, selected.mark, selected.label);

      if (!this.#mark.isConnected) this.#icon.before(this.#mark);
    }

    const trigger = this.#trigger;

    trigger.disabled = this.disabled;
    setAttribute(trigger, "aria-expanded", this.open ? "true" : "false");
    setAttribute(trigger, "aria-describedby", this.hint ? this.#hint.id : null);

    setAttribute(this.#input, "name", this.multiple ? null : this.name || null);
    this.#input.value = this.multiple ? "" : this.value;
    this.#inputs.replaceChildren(
      ...(this.multiple && this.name
        ? values.map((value) =>
            h("input", { type: "hidden", name: this.name, value }),
          )
        : []),
    );
    this.#clear.hidden = !this.multiple || values.length === 0;
    this.#clear.textContent = this.clearLabel;
    this.#done.textContent = this.doneLabel;
    this.#actions.hidden = !this.multiple;

    const list = this.#list;

    list.options = options;
    list.value = this.value;
    list.multiple = this.multiple;
    list.values = values;
    list.label = this.label;
    list.placeholder = this.searchLabel;
    list.noMatchLabel = this.noMatchLabel;
    list.match = this.match;
    list.focusSearch = this.focusSearch;
    list.menuTrigger = this.menuTrigger;
    list.menuLabel = this.menuLabel;
    list.search =
      this.search === "always" ||
      (this.search !== "never" &&
        flattenOptions(options).length >= this.searchFrom);

    if (this.open) this.#fit();

    this.#hint.textContent = this.hint;
    this.#hint.hidden = !this.hint;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-select": GwSelect;
  }
}
