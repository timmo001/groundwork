/**
 * `gw-filter-bar`: the quick filters over a list, as one bar.
 * Docs: https://groundwork.timmo.dev/components/filter-bar
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import { keptMark } from "./kept-mark.js";
import type { GwButton } from "./gw-button.js";
import type {} from "./gw-input.js";
import type {} from "./gw-mark.js";
import type {} from "./gw-popover.js";
import type {} from "./gw-segmented.js";
import type {} from "./gw-select.js";
import type {} from "./layout.js";
import type { MarkData } from "./mark.js";
import { base, createIcon } from "./styles.js";

/** One choice of a set. */
export interface FilterBarChoice {
  /** An empty value is the choice of nothing, placed where it is. */
  readonly value: string;
  readonly label: string;
  /**
   * A `gw-mark` before the label, such as a project's. Its name is the label
   * unless it gives one.
   */
  readonly mark?: MarkData;
  /** How many it would show. Left out, no count is drawn. */
  readonly count?: number;
}

/** One set of choices in a `gw-filter-bar`. */
export interface FilterBarSet {
  readonly id: string;
  /** The set's name, for a screen reader, and the select's label. */
  readonly label: string;
  /** How it's drawn: buttons, any number on (the default); one of a segmented control; or a select. */
  readonly as?: "buttons" | "segmented" | "select";
  /** The words for no choice, in a select or first in a segmented control, such as `Every coordinator`. Defaults to `All`. */
  readonly allLabel?: string;
  readonly choices: readonly FilterBarChoice[];
}

/** What's on, by set id. A set with nothing on can be left out. */
export type FilterBarValues = Readonly<Record<string, readonly string[]>>;

interface SetView {
  readonly key: string;
  /** The set's line: a labeled group of buttons, a segmented control, or a select. */
  readonly node: HTMLElement;
  readonly row?: HTMLElementTagNameMap["gw-row"];
  readonly segmented?: HTMLElementTagNameMap["gw-segmented"];
  readonly select?: HTMLElementTagNameMap["gw-select"];
  readonly buttons: Map<string, GwButton>;
  /** Each choice button's mark, by value, kept so its logo doesn't flash. */
  readonly marks: Map<string, HTMLElement>;
  /** The most digits each choice's count has had, which it keeps room for. */
  readonly digits: Map<string, number>;
}

type Layout = "line" | "stacked" | "narrow";

// MDI's filter-variant and close
const filtersIcon = "M6,13H18V11H6M3,6V8H21V6M10,18H14V16H10V18Z";

const closeIcon =
  "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";

/** The bar's width, in rem, below which it takes its narrow layout. */
const narrowRem = 34;

/** How long the count must hold still before it's announced. */
const settle = 500;

/**
 * Writes text only when it changes: a render can land between a press's
 * start and end, and replacing the node under the pointer loses the press.
 */
const write = (node: Node, text: string) => {
  if (node.textContent !== text) node.textContent = text;
};

/** Puts exactly these nodes in the parent, moving only those out of place. */
const arrange = (parent: Element, nodes: readonly Element[]) => {
  for (const child of parent.querySelectorAll(":scope > *")) {
    if (!nodes.includes(child)) child.remove();
  }

  nodes.forEach((node, index) => {
    if (parent.children[index] !== node) {
      parent.insertBefore(node, parent.children[index] ?? null);
    }
  });
};

/**
 * The quick filters over a list, whatever the list is: a search field, sets
 * of choices and a count, on one line where the bar's own width has room,
 * otherwise search, selects and count with the sets under them. It only
 * shows state and reports presses: matching and counting are the page's.
 * Set `sets`, `values`, `query`, `shown` and `total`, and on `change` read
 * `values` and `query`.
 *
 * A set is drawn as buttons with any number on (the default), as a segmented
 * control or as a select, the last two picking one. A choice with a count of
 * `0` is greyed and can't be pressed, unless it's on. While filtered, the
 * count reads `3 of 91` beside Clear filters.
 *
 * Narrower than `narrow-below`, each set is a line of its own that scrolls
 * sideways, one select sits beside the search, two or more go behind a
 * Filters button, and the count is one button, `3 of 91 ×`, that clears.
 *
 * @element gw-filter-bar
 * @summary A list's quick filters: search, sets of choices and a count.
 *
 * @attr {FilterBarSet[]} sets - The sets, as JSON: `id`, `label`, `as` (`buttons`, `segmented` or `select`), `allLabel` and `choices` of `value`, `label` and an optional `count`.
 * @attr {Record<string, string[]>} values - What's on, by set id, as JSON.
 * @attr {string} query - The search text.
 * @attr {"always"|"none"} search - Whether it has a search field. Defaults to `always`.
 * @attr {string} search-label - The search field's name and placeholder. Defaults to `Search`.
 * @attr {number} shown - How many the filters leave showing.
 * @attr {number} total - How many there are.
 * @attr {string} count-label - The count while nothing is filtered, with `{count}` for the total. Defaults to `{count} total`.
 * @attr {string} filtered-count-label - The count while filtered, with `{shown}` and `{total}`. Defaults to `{shown} of {total}`.
 * @attr {string} clear-label - The button that clears the search and every choice. Defaults to `Clear filters`.
 * @attr {string} filters-label - The narrow layout's button and popover for two or more selects, and the bar's accessible name. Defaults to `Filters`.
 * @attr {string} close-label - The popover's close button, for an app in another language. Defaults to `Close`.
 * @attr {number} narrow-below - The bar's own width in pixels below which it takes the narrow layout; `0` turns it off. Defaults to `34rem`.
 *
 * @slot - The page's own controls, after the search and selects.
 *
 * @csspart bar - The bar itself.
 * @csspart find - The row with the search field, selects and the page's own controls.
 * @csspart search - The search field, a `gw-input`.
 * @csspart select - Each select, a `gw-select`.
 * @csspart filters-button - The Filters button, a `gw-button`.
 * @csspart filters - The popover with the selects, a `gw-popover`.
 * @csspart filters-surface - The popover's surface.
 * @csspart sets - The sets of buttons and segmented controls.
 * @csspart set - Each set.
 * @csspart row - The row holding a set's choices, a `gw-row`.
 * @csspart choice - Each choice button, a `gw-button`.
 * @csspart choice-on - A choice button that's on.
 * @csspart choice-button - A choice's own button.
 * @csspart choice-count - A choice button's count.
 * @csspart mark - A choice button's `gw-mark`.
 * @csspart segmented - Each segmented control, a `gw-segmented`.
 * @csspart count-row - The count with Clear filters.
 * @csspart count - The count.
 * @csspart clear - The Clear filters button, a `gw-button`.
 *
 * @cssprop --gw-filter-bar-gap - The gap between controls. Defaults to `--gw-space-2`.
 * @cssprop --gw-filter-bar-set-gap - The space between sets on a line, with the divider in the middle. Defaults to `--gw-space-5`.
 * @cssprop --gw-filter-bar-choice-gap - The gap between a set's buttons. Defaults to `--gw-space-1`.
 * @cssprop --gw-filter-bar-padding - The space inside the bar. Defaults to `--gw-space-2 --gw-space-3`.
 * @cssprop --gw-filter-bar-search-width - The search field's width on one line. Defaults to `13rem`.
 * @cssprop --gw-filter-bar-select-width - Each select's width. Defaults to `11rem`.
 * @cssprop --gw-filter-bar-field-scale - Scales the search field and selects, around 1 for medium. Defaults to `0.8`.
 * @cssprop --gw-filter-bar-button-scale - Scales the buttons, around 1 for medium. Defaults to `0.8`.
 * @cssprop --gw-filter-bar-segmented-scale - Scales the segmented controls, around 1 for medium. Defaults to `0.8`.
 * @cssprop --gw-filter-bar-on-background - A choice button's fill while on.
 * @cssprop --gw-filter-bar-on-border-color - A choice button's border while on.
 * @cssprop --gw-filter-bar-on-color - A choice button's text while on.
 * @cssprop --gw-filter-bar-border-color - The line under the bar and between sets. Defaults to `--gw-color-border-normal`.
 *
 * @fires {Event} change - When the search, a choice or a clear changes what's on. Read `values` and `query`.
 */
export class GwFilterBar extends GwElement {
  static override properties = {
    sets: { type: "json" },
    values: { type: "json" },
    query: {},
    search: {},
    searchLabel: { attribute: "search-label" },
    shown: { type: "number" },
    total: { type: "number" },
    countLabel: { attribute: "count-label" },
    filteredCountLabel: { attribute: "filtered-count-label" },
    clearLabel: { attribute: "clear-label" },
    filtersLabel: { attribute: "filters-label" },
    closeLabel: { attribute: "close-label" },
    narrowBelow: { type: "number", attribute: "narrow-below" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
        min-width: 0;
      }

      .bar {
        display: flex;
        gap: var(--gw-filter-bar-gap, var(--gw-space-2))
          var(--gw-space-3, 0.75rem);
        align-items: center;
        padding: var(
          --gw-filter-bar-padding,
          var(--gw-space-2) var(--gw-space-3)
        );
        border-block-end: var(--gw-border-width) solid
          var(--gw-filter-bar-border-color, var(--gw-color-border-normal));
      }

      /* Focus lands here when the control that had it goes; inside the edge,
         so a clipping frame keeps the ring */
      .bar:focus-visible {
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .find {
        display: flex;
        gap: var(--gw-filter-bar-gap, var(--gw-space-2));
        align-items: center;
        min-width: 0;
      }

      .selects {
        display: contents;
      }

      gw-input,
      gw-select {
        --gw-field-scale: var(--gw-filter-bar-field-scale, 0.8);
        min-width: 0;
      }

      gw-segmented {
        --gw-segmented-scale: var(--gw-filter-bar-segmented-scale, 0.8);
      }

      gw-segmented::part(option-label) {
        font-variant-numeric: tabular-nums;
      }

      /* Over the size a button gives its icon */
      gw-mark {
        width: var(--gw-mark-size, 1.25rem);
        height: var(--gw-mark-size, 1.25rem);
      }

      gw-button {
        --gw-button-scale: var(--gw-filter-bar-button-scale, 0.8);
      }

      .bar gw-select {
        inline-size: var(--gw-filter-bar-select-width, 11rem);
      }

      .panel {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-3);
      }

      /* In the popover there's room for fields at a form's size */
      .panel gw-select {
        --gw-field-scale: var(--gw-filter-bar-field-scale, 1);
      }

      .sets {
        --_gap: var(--gw-filter-bar-set-gap, var(--gw-space-5, 1.5rem));
        display: flex;
        gap: max(
            var(--gw-filter-bar-gap, var(--gw-space-2)),
            var(--gw-target-min, 0px) - 2rem
          )
          var(--_gap);
        /* A divider at the start of a line falls outside and is clipped,
           with room left for a focus ring */
        overflow-x: clip;
        padding-inline: var(--gw-space-1);
        margin-inline: calc(-1 * var(--gw-space-1));
      }

      .set {
        position: relative;
        min-width: 0;
      }

      .set::before {
        content: "";
        position: absolute;
        inset-block: 0;
        inset-inline-start: calc(-0.5 * var(--_gap));
        border-inline-start: var(--gw-border-width) solid
          var(--gw-filter-bar-border-color, var(--gw-color-border-normal));
      }

      gw-row {
        gap: max(
            var(--gw-filter-bar-choice-gap, var(--gw-space-1)),
            var(--gw-target-min, 0px) - 2rem
          )
          var(--gw-filter-bar-choice-gap, var(--gw-space-1));
      }

      .choice-count {
        display: inline-block;
        font-variant-numeric: tabular-nums;
        text-align: start;
      }

      .choice[pressed]::part(button) {
        color: var(--gw-filter-bar-on-color, var(--gw-color-accent));
        background: var(
          --gw-filter-bar-on-background,
          var(--gw-color-fill-accent-quiet)
        );
        border-color: var(
          --gw-filter-bar-on-border-color,
          var(--gw-color-accent)
        );
      }

      .choice[pressed]::part(button):hover {
        background: var(
          --gw-filter-bar-on-background,
          color-mix(
            in srgb,
            var(--gw-color-accent) 10%,
            var(--gw-color-fill-accent-quiet)
          )
        );
      }

      /* At 0 while it holds the focus: greyed as a disabled button, but
         still focusable */
      .choice[aria-disabled="true"]::part(button) {
        color: var(--gw-color-text-disabled);
        cursor: default;
        background: var(--gw-color-fill-neutral-disabled);
        border-color: transparent;
      }

      @media (forced-colors: active) {
        .choice[pressed]::part(button) {
          forced-color-adjust: none;
          color: HighlightText;
          background: Highlight;
          border-color: Highlight;
        }

        .choice[aria-disabled="true"]::part(button) {
          color: GrayText;
          border-color: GrayText;
        }
      }

      /* The count keeps room for its widest form, so filtering never changes
         what fits and moves a button */
      .count {
        display: grid;
        align-items: center;
        justify-items: end;
        margin-inline-start: auto;
        font-size: var(--gw-font-size-s);
        font-variant-numeric: tabular-nums;
        color: var(--gw-color-text-secondary);
        white-space: nowrap;
      }

      .count > span {
        display: flex;
        grid-area: 1 / 1;
        gap: var(--gw-filter-bar-gap, var(--gw-space-2));
        align-items: center;
      }

      .ghost {
        visibility: hidden;
      }

      .icon {
        vertical-align: middle;
        --gw-icon-size: 1.1em;
      }

      /* One line */
      .bar[data-layout="line"] {
        flex-wrap: nowrap;
      }

      .bar[data-layout="line"] :is(.find, .sets, .count, .set, gw-row) {
        flex: none;
        flex-wrap: nowrap;
      }

      .bar[data-layout="line"] gw-input {
        flex: none;
        inline-size: var(--gw-filter-bar-search-width, 13rem);
      }

      .bar[data-layout="line"] gw-select {
        flex: none;
      }

      /* Search, selects and count, then the sets */
      .bar[data-layout="stacked"] {
        flex-wrap: wrap;
      }

      .bar[data-layout="stacked"] .find {
        flex: 1 1 20rem;
        flex-wrap: wrap;
      }

      .bar[data-layout="stacked"] gw-input {
        flex: 1 1 8rem;
      }

      .bar[data-layout="stacked"] gw-select {
        flex: 1 1 7rem;
        max-inline-size: var(--gw-filter-bar-select-width, 11rem);
        min-inline-size: 7rem;
      }

      .bar[data-layout="stacked"] .sets {
        flex: 0 0 calc(100% + 2 * var(--gw-space-1));
        flex-wrap: wrap;
      }

      /* Narrow: each set a line of its own, the count beside the last */
      .bar[data-layout="narrow"] {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        /* On a touch screen, room for a hit area above a set's scrolling
           track, which reaches up past its buttons */
        gap: max(
            var(--gw-filter-bar-gap, var(--gw-space-2)),
            var(--gw-target-min, 0px) - 2rem
          )
          0;
        padding: var(--gw-filter-bar-padding, var(--gw-space-2));
      }

      .bar[data-layout="narrow"] .find {
        grid-column: 1 / -1;
        flex-wrap: wrap;
      }

      .bar[data-layout="narrow"] gw-input {
        flex: 1 1 6rem;
      }

      .bar[data-layout="narrow"] gw-select {
        flex: 1 1 6rem;
        max-inline-size: var(--gw-filter-bar-select-width, 11rem);
      }

      .bar[data-layout="narrow"] .sets {
        display: contents;
      }

      .bar[data-layout="narrow"] .set {
        grid-column: 1 / -1;
      }

      .bar[data-layout="narrow"] .set.last {
        grid-column: 1;
      }

      .bar[data-layout="narrow"] .set::before {
        display: none;
      }

      .bar[data-layout="narrow"] .count {
        grid-column: 2;
        justify-self: end;
        padding-inline-start: var(--gw-space-1);
      }

      /* The count only ends the last set's line here, so it takes no more room
         than it needs */
      .bar[data-layout="narrow"] .ghost {
        display: none;
      }

      .bar[data-layout="narrow"] .clear::part(button) {
        padding-inline: var(--gw-space-1);
      }

      .bar[data-layout="narrow"] .now {
        gap: 0;
      }

      /* The bare number's own space, as the button's padding is */
      .bar[data-layout="narrow"] .now span[aria-hidden] {
        padding-inline: var(--gw-space-2);
      }

      .live,
      .said {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .ruler {
        block-size: 0;
      }
    `,
  ];

  declare sets: readonly FilterBarSet[];
  declare values: FilterBarValues;
  declare query: string;
  declare search: "always" | "none";
  declare searchLabel: string;
  /** How many the filters leave showing. */
  declare shown: number | undefined;
  /** How many there are. */
  declare total: number | undefined;
  declare countLabel: string;
  declare filteredCountLabel: string;
  declare clearLabel: string;
  declare filtersLabel: string;
  declare closeLabel: string;
  /** The bar's own width in pixels below which it takes the narrow layout. */
  declare narrowBelow: number | undefined;

  #views = new Map<string, SetView>();

  #layout: Layout = "line";

  #said = "";

  #announce: number | undefined;

  readonly #ruler = h("div", { class: "ruler", "aria-hidden": "true" });

  readonly #input = h("gw-input", {
    type: "search",
    class: "search",
    part: "search",
    "label-hidden": true,
  });

  readonly #selects = h("div", { class: "selects" });

  readonly #filters = h("gw-button", {
    class: "filters",
    part: "filters-button",
    variant: "neutral",
    appearance: "outlined",
    icon: filtersIcon,
    "aria-haspopup": "dialog",
  });

  readonly #slot = h("slot");

  readonly #find = h(
    "div",
    { class: "find", part: "find" },
    this.#input,
    this.#selects,
    this.#filters,
    this.#slot,
  );

  readonly #sets = h("div", { class: "sets", part: "sets" });

  readonly #number = h("span", { part: "count" });

  readonly #clearWords = document.createTextNode("");

  readonly #clearIcon = createIcon(closeIcon);

  readonly #clear = h(
    "gw-button",
    { class: "clear", part: "clear", appearance: "plain" },
    this.#clearWords,
    this.#clearIcon,
  );

  readonly #widest = h("span");

  readonly #widestClear = h("gw-button", { appearance: "plain" });

  readonly #count = h(
    "div",
    { class: "count", part: "count-row" },
    h(
      "span",
      { class: "ghost", "aria-hidden": "true" },
      this.#widest,
      this.#widestClear,
    ),
    h("span", { class: "now" }, this.#number, this.#clear),
  );

  readonly #bar = h(
    "div",
    { class: "bar", part: "bar", role: "group", tabindex: "-1" },
    this.#find,
    this.#sets,
    this.#count,
  );

  readonly #panel = h("div", { class: "panel" });

  readonly #popover = h(
    "gw-popover",
    { part: "filters", exportparts: "surface: filters-surface", live: true },
    this.#panel,
  );

  readonly #live = h("div", { class: "live", role: "status" });

  // The bar's own width, by the ruler, and the controls' widths, which change
  // with fonts and the page's slotted ones. A layout applied in the callback
  // would resize the page within it, so it waits for a frame
  readonly #resize = new ResizeObserver(() => {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => this.#fit());
  });

  #frame = 0;

  /** The slotted elements whose sizes are watched. */
  #watched: readonly Element[] = [];

  /** The layout inputs the last fit was for. */
  #fitted = "";

  constructor() {
    super();
    this.sets = [];
    this.values = {};
    this.query = "";
    this.search = "always";
    this.searchLabel = "Search";
    this.shown = undefined;
    this.total = undefined;
    this.countLabel = "{count} total";
    this.filteredCountLabel = "{shown} of {total}";
    this.clearLabel = "Clear filters";
    this.filtersLabel = "Filters";
    this.closeLabel = "Close";
    this.narrowBelow = undefined;
  }

  /** Focuses the bar itself, such as after clearing it from outside. */
  override focus(options?: FocusOptions) {
    this.#bar.focus(options);
  }

  /** Clears the search and every choice, as Clear filters does. */
  clear() {
    if (!this.#isFiltered()) return;

    this.query = "";
    this.#change({});
  }

  override connectedCallback() {
    super.connectedCallback();

    for (const item of [this.#ruler, this.#count, ...this.#observed()]) {
      this.#resize.observe(item);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#resize.disconnect();
    cancelAnimationFrame(this.#frame);
    clearTimeout(this.#announce);
  }

  /** What the page slotted in, through any slot it was passed along by. */
  #slotted() {
    return this.#slot.assignedElements({ flatten: true });
  }

  #observed() {
    return [
      ...[...this.#views.values()].flatMap((view): Element[] =>
        view.segmented ? [view.segmented] : [...view.buttons.values()],
      ),
      ...this.#slotted(),
    ];
  }

  #isFiltered() {
    return (
      this.query !== "" ||
      Object.values(this.values).some((on) => on.length > 0)
    );
  }

  #change(values: FilterBarValues) {
    this.values = values;
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  /** Turns a set's choice over, or picks it alone. */
  #pick(id: string, value: string, many: boolean) {
    const { [id]: on = [], ...rest } = this.values;

    const next = many
      ? on.includes(value)
        ? on.filter((other) => other !== value)
        : [...on, value]
      : value === ""
        ? []
        : [value];

    this.#change(next.length === 0 ? rest : { ...rest, [id]: next });
  }

  protected override create(root: ShadowRoot) {
    // The controls' own events stay in the bar, which fires one of its own
    for (const type of [
      "change",
      "pick",
      "search",
      "menu-select",
      "menu-check",
    ]) {
      for (const holder of [this.#sets, this.#selects, this.#panel]) {
        holder.addEventListener(type, (event) => event.stopPropagation());
      }
    }

    this.#popover.addEventListener("close", (event) => event.stopPropagation());
    this.#input.addEventListener("change", (event) => event.stopPropagation());
    this.#input.addEventListener("input", () => {
      this.query = this.#input.value;
      this.dispatchEvent(
        new Event("change", { bubbles: true, composed: true }),
      );
    });
    this.#filters.addEventListener("click", () => {
      this.#popover.toggle(this.#filters);
    });
    this.#clear.addEventListener("click", () => this.clear());
    this.#slot.addEventListener("slotchange", () => {
      const slotted = this.#slotted();

      for (const element of this.#watched) {
        if (!slotted.includes(element)) this.#resize.unobserve(element);
      }

      for (const element of slotted) this.#resize.observe(element);

      this.#watched = slotted;
      this.requestUpdate("slot");
    });
    // A choice kept focusable at 0 is disabled once the focus leaves it
    this.#sets.addEventListener("focusout", (event) => {
      if (
        event.target instanceof Element &&
        event.target.getAttribute("aria-disabled") === "true"
      ) {
        this.requestUpdate("values");
      }
    });
    root.append(this.#ruler, this.#bar, this.#popover, this.#live);
  }

  /**
   * Makes a change without dropping the focus to the page: a control that
   * moved takes it back, and one that went hands it to a neighbor, or to
   * the bar.
   */
  #keepingFocus(change: () => void) {
    const root = this.shadowRoot;
    const held = root?.activeElement;

    if (!(held instanceof HTMLElement)) {
      change();

      return;
    }

    const near: readonly Element[] =
      held.matches(".choice") && held.parentElement
        ? [...held.parentElement.children]
        : [];

    change();

    if (held === this.#popover && this.#popover.open) return;

    const shows = (element: Element) =>
      element.isConnected && element.checkVisibility();

    if (shows(held)) {
      if (root?.activeElement !== held) held.focus({ preventScroll: true });

      return;
    }

    const at = near.indexOf(held);

    const next = [
      ...near.slice(at + 1),
      ...near.slice(0, Math.max(at, 0)).reverse(),
    ].find(
      (element): element is GwButton =>
        element.matches(".choice:not([disabled])") && shows(element),
    );

    (next ?? this.#bar).focus({ preventScroll: true });
  }

  #view(set: FilterBarSet): SetView {
    const kind = set.as ?? "buttons";
    const key = `${kind} ${set.id}`;
    const known = this.#views.get(key);

    if (known) return known;

    const empty = {
      key,
      buttons: new Map(),
      marks: new Map(),
      digits: new Map(),
    };

    if (kind === "select") {
      const select = h("gw-select", { part: "select" });

      select.addEventListener("change", () => {
        this.#pick(set.id, select.value, false);
      });

      return { ...empty, node: select, select };
    }

    const row = h("gw-row", { part: "row", "no-scroll-buttons": true });
    const node = h("div", { class: "set", part: "set" }, row);

    if (kind === "buttons") {
      setAttribute(node, "role", "group");

      return { ...empty, node, row };
    }

    const segmented = h("gw-segmented", {
      part: "segmented",
      exportparts: "track: segmented-track, option: segmented-option",
    });

    segmented.addEventListener("change", () => {
      this.#pick(set.id, segmented.value, false);
    });
    row.append(segmented);
    this.#resize.observe(segmented);

    return { ...empty, node, row, segmented };
  }

  /** The digits to keep room for, the most this choice has shown. */
  #room(view: SetView, choice: FilterBarChoice) {
    const digits = Math.max(
      view.digits.get(choice.value) ?? 0,
      choice.count === undefined ? 0 : String(choice.count).length,
    );

    view.digits.set(choice.value, digits);

    return digits;
  }

  #button(view: SetView, id: string, value: string) {
    const known = view.buttons.get(value);

    if (known) return known;

    const button = h(
      "gw-button",
      {
        class: "choice",
        exportparts: "button: choice-button",
        variant: "neutral",
        appearance: "outlined",
        toggle: true,
      },
      h("span"),
      " ",
      h("span", { class: "choice-count", part: "choice-count" }),
    );

    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") !== "true") {
        this.#pick(id, value, true);
      }
    });
    view.buttons.set(value, button);
    this.#resize.observe(button);

    return button;
  }

  #renderButtons(view: SetView, set: FilterBarSet) {
    const active = this.shadowRoot?.activeElement;
    const on = this.values[set.id] ?? [];

    setAttribute(view.node, "aria-label", set.label);
    arrange(
      view.row ?? view.node,
      set.choices.map((choice) => {
        const button = this.#button(view, set.id, choice.value);
        const pressed = on.includes(choice.value);
        const empty = choice.count === 0 && !pressed;
        const held = empty && active === button;
        const [label, count] = button.children;
        const room = this.#room(view, choice);

        if (label) write(label, choice.label);

        if (count instanceof HTMLElement) {
          write(count, String(choice.count ?? ""));
          count.hidden = choice.count === undefined;
          count.style.minInlineSize = `${room}ch`;
        }

        this.#mark(view, button, choice);
        button.dataset.value = choice.value;
        button.pressed = pressed;
        button.disabled = empty && !held;
        setAttribute(button, "aria-disabled", held ? "true" : null);
        button.setAttribute("part", pressed ? "choice choice-on" : "choice");

        return button;
      }),
    );

    for (const [value, button] of view.buttons) {
      if (!set.choices.some((choice) => choice.value === value)) {
        view.buttons.delete(value);
        view.marks.delete(value);
        this.#resize.unobserve(button);
      }
    }
  }

  /** Puts a choice's mark in its button's icon's place, or takes it out. */
  #mark(
    view: SetView,
    button: GwButton,
    { value, label, mark }: FilterBarChoice,
  ) {
    if (!mark) {
      view.marks.get(value)?.remove();
      view.marks.delete(value);
    } else {
      const element = keptMark(view.marks, value, mark, label);

      element.slot = "icon";

      // Last, as the label and count are the button's first two children
      if (element.parentElement !== button) button.append(element);
    }
  }

  /** A segmented control's or select's options, the choice of nothing first. */
  #options(view: SetView, set: FilterBarSet, value: string) {
    const all = set.choices.some((choice) => choice.value === "")
      ? []
      : [{ value: "", label: set.allLabel ?? "All" }];

    return [
      ...all,
      ...set.choices.map((choice: FilterBarChoice) => {
        const room = this.#room(view, choice);

        const label =
          choice.count === undefined
            ? choice.label
            : view.select
              ? `${choice.label} (${choice.count})`
              : // Figure spaces are as wide as digits, so its width holds
                `${choice.label} ${String(choice.count).padStart(room, "\u2007")}`;

        return {
          value: choice.value,
          label,
          // Named apart from the label, which may hold the count
          ...(choice.mark && {
            mark: { ...choice.mark, name: choice.mark.name ?? choice.label },
          }),
          disabled:
            choice.count === 0 && choice.value !== value && choice.value !== "",
        };
      }),
    ];
  }

  #renderOne(view: SetView, set: FilterBarSet) {
    const value = this.values[set.id]?.[0] ?? "";
    const options = this.#options(view, set, value);
    const { select, segmented } = view;

    if (select) {
      select.label = set.label;

      if (JSON.stringify(select.options) !== JSON.stringify(options)) {
        select.options = options;
      }

      select.value = value;
    }

    if (segmented) {
      segmented.label = set.label;
      segmented.value = value;

      if (JSON.stringify(segmented.options) === JSON.stringify(options)) return;

      // New options are new radios, so the focused one takes it back
      const focused = this.shadowRoot?.activeElement === segmented;

      segmented.options = options;

      if (focused) {
        void segmented.updateComplete.then(() => {
          segmented.optionFor(value)?.focus({ preventScroll: true });
        });
      }
    }
  }

  #renderSets() {
    const sets = Array.isArray(this.sets) ? this.sets : [];
    const views = sets.map((set) => this.#view(set));
    const gone = new Set(this.#views.values());

    this.#views = new Map(views.map((view) => [view.key, view]));

    for (const view of views) gone.delete(view);

    for (const view of gone) {
      if (view.segmented) this.#resize.unobserve(view.segmented);

      for (const button of view.buttons.values()) {
        this.#resize.unobserve(button);
      }
    }

    sets.forEach((set, index) => {
      const view = views[index];

      if (!view) return;

      if (view.select || view.segmented) this.#renderOne(view, set);
      else this.#renderButtons(view, set);
    });

    const lines = views.filter((view) => !view.select).map((view) => view.node);

    arrange(this.#sets, lines);

    for (const line of lines) {
      line.classList.toggle("last", line === lines.at(-1));
    }

    this.#sets.hidden = lines.length === 0;
  }

  /** Puts the selects and count where the layout has them. */
  #place(layout: Layout) {
    const selects = [...this.#views.values()].flatMap(
      (view) => view.select ?? [],
    );

    const behind = layout === "narrow" && selects.length > 1;

    this.#bar.dataset.layout = layout;

    arrange(this.#selects, behind ? [] : selects);
    arrange(this.#panel, behind ? selects : []);

    for (const select of selects) select.labelHidden = !behind;

    this.#filters.hidden = !behind;

    const on = selects.filter((select) => select.value !== "").length;

    this.#filters.badge = behind && on ? String(on) : "";

    if (!behind && this.#popover.open) this.#popover.close();

    for (const view of this.#views.values()) {
      if (view.row) {
        setAttribute(view.row, "scroll", layout === "narrow" ? "" : null);
      }
    }

    this.#find.hidden =
      this.search === "none" &&
      selects.length === 0 &&
      this.#slotted().length === 0;
  }

  #renderCount() {
    const narrow = this.#layout === "narrow";
    const filtered = this.#isFiltered();
    const { shown, total } = this;

    const of = (part: number, whole: number) =>
      this.filteredCountLabel
        .replace("{shown}", String(part))
        .replace("{total}", String(whole));

    const text =
      total === undefined
        ? ""
        : shown !== undefined && (filtered || shown !== total)
          ? of(shown, total)
          : this.countLabel.replace("{count}", String(total));

    const widest = total === undefined ? "" : of(total, total);

    // Narrow, an unfiltered count is the bare number, and a filtered one is
    // on the button. The words are still there to be read
    const words = h("span", { class: narrow ? "said" : null }, text);

    this.#number.replaceChildren(
      ...(narrow && !filtered && total !== undefined
        ? [h("span", { "aria-hidden": "true" }, String(total)), words]
        : [words]),
    );
    this.#clear.hidden = !filtered;
    write(this.#clearWords, narrow ? text : this.clearLabel);
    this.#clearIcon.toggleAttribute("hidden", !narrow);
    this.#clear.label = narrow
      ? [text, this.clearLabel].filter(Boolean).join(", ")
      : "";
    this.#widest.textContent = widest;
    this.#widestClear.textContent = this.clearLabel;
    this.#count.hidden = total === undefined && !filtered;

    return text;
  }

  /**
   * What can change which layout fits, as a string: the sets and their words,
   * and what sits beside them. Picking a choice changes none of it, so a fit,
   * which forces a layout, is left out. The size watch sees the rest, such as
   * fonts.
   */
  #layoutInputs() {
    const sets = Array.isArray(this.sets) ? this.sets : [];
    const total = String(this.total ?? "").length;

    // Filtering changes the count's width only where its unfiltered words are
    // longer than the filtered ones and Clear filters, which it keeps room for
    const long =
      this.countLabel.length >
      this.filteredCountLabel.length + total + this.clearLabel.length;

    return JSON.stringify([
      this.search,
      this.narrowBelow,
      this.countLabel,
      this.filteredCountLabel,
      this.clearLabel,
      total,
      this.#count.hidden,
      long && this.#isFiltered(),
      sets.map((set) => {
        const view = this.#views.get(`${set.as ?? "buttons"} ${set.id}`);

        return [
          view?.key,
          set.allLabel,
          set.choices.map((choice: FilterBarChoice) => [
            choice.value,
            choice.label,
            choice.count === undefined ? 0 : view?.digits.get(choice.value),
          ]),
        ];
      }),
    ]);
  }

  /** Takes the layout the bar's own width has room for. */
  #fit() {
    const width = this.#ruler.clientWidth;

    if (width === 0) return;

    const below =
      this.narrowBelow ??
      narrowRem *
        Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

    this.#keepingFocus(() => {
      let layout: Layout = "narrow";

      if (width >= below) {
        // Tried on one line first, to see whether it all fits
        this.#place("line");
        this.#layout = "line";
        this.#renderCount();
        layout =
          this.#bar.scrollWidth > this.#bar.clientWidth ? "stacked" : "line";
      }

      this.#layout = layout;
      this.#place(layout);
      this.#renderCount();

      // Stacked, the count comes before the sets, as it reads
      const next = layout === "stacked" ? this.#sets : null;

      if (this.#count.nextElementSibling !== next) {
        this.#bar.insertBefore(this.#count, next);
      }
    });
  }

  protected override update(changed: ReadonlySet<string>) {
    this.#bar.setAttribute("aria-label", this.filtersLabel);
    write(this.#filters, this.filtersLabel);
    this.#popover.heading = this.filtersLabel;
    this.#popover.closeLabel = this.closeLabel;
    this.#input.label = this.searchLabel;
    this.#input.placeholder = this.searchLabel;
    this.#input.hidden = this.search === "none";

    if (this.#input.value !== this.query) this.#input.value = this.query;

    let text = "";

    this.#keepingFocus(() => {
      this.#renderSets();
      this.#place(this.#layout);
      text = this.#renderCount();
    });

    // Said once it holds still, so typing isn't talked over
    if (this.#said !== "" && (text !== this.#said || changed.has("query"))) {
      clearTimeout(this.#announce);
      this.#announce = window.setTimeout(() => {
        this.#live.textContent = this.#said;
      }, settle);
    }

    this.#said = text;

    const inputs = this.#layoutInputs();

    if (inputs === this.#fitted && !changed.has("slot")) return;

    this.#fitted = inputs;

    // After the controls' own updates, which this one has queued
    queueMicrotask(() => this.#fit());
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-filter-bar": GwFilterBar;
  }
}
