/**
 * `gw-suggestions`: a list of suggestions beside a text box while the caret
 * stays in it, for typed commands and mentions.
 * Docs: https://groundwork.timmo.dev/components/suggestions
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-option-list.js";
import type { OptionItem } from "./gw-option-list.js";
import { watchCloseRequests } from "./scrim.js";
import { base } from "./styles.js";

/**
 * Why a `gw-suggestions` closed: Esc, a pick, a press or the focus going
 * elsewhere, or the app.
 */
export type SuggestionsCloseReason = "escape" | "pick" | "outside" | "app";

/** Fills `{name}` placeholders in a label from `values`. */
const fill = (template: string, values: Readonly<Record<string, string>>) =>
  template.replaceAll(/\{(\w+)\}/g, (match, name: string) =>
    Object.hasOwn(values, name) ? (values[name] ?? match) : match,
  );

/** The attributes a field takes while it's attached. */
const fieldAttributes = [
  "role",
  "aria-autocomplete",
  "aria-expanded",
  "aria-controls",
] as const;

const noOptions: readonly OptionItem[] = [];

let lastSuggestions = 0;

/**
 * A list of suggestions above a text box while the caret stays in it, such as
 * commands after a `/` or names after an `@`. It isn't modal: nothing takes
 * the focus or goes inert, and a phone's keyboard stays up. The rows, groups
 * and ranking are `gw-option-list`'s, as in the command menu.
 *
 * The app owns the grammar: it watches its own field, decides when a list
 * applies and what the search is, then sets `options` and `query` and calls
 * `show()` or `close()`. `select` hands back the picked option, for the app to
 * put into the field.
 *
 * Attach it to the field with `for`, the field's `id` in the same document or
 * shadow root, or the `field` property. Put it beside the field, inside the
 * same dialog if there is one. While it's open, Up and Down move, Enter and
 * Tab pick the active option, and Esc closes it, keeping the text. Every other
 * key stays with the field, as do all of them while it's closed, and Enter,
 * Tab and the arrows with no rows. It listens before the field's own `keydown`
 * listeners and marks the keys it takes with `preventDefault()`, so have those
 * return when `event.defaultPrevented`.
 *
 * It opens above the field, or below when there's more room there and it
 * doesn't fit above, within the part of the page an on-screen keyboard leaves
 * visible. It's as wide as the field, between `--gw-suggestions-min-width` and
 * `--gw-suggestions-width`, and no wider than the window. A press or the focus
 * going anywhere but it and its field closes it.
 *
 * The field is a `combobox` while attached, with `aria-autocomplete`,
 * `aria-expanded` and `aria-controls`. Since its `aria-activedescendant` can't
 * reach rows inside a shadow root, a polite live region says the active
 * option and its position instead, as `active-label` puts it.
 *
 * @element gw-suggestions
 * @summary Suggestions beside a text box while the caret stays in it.
 *
 * @attr {OptionItem[]} options - The suggestions, as JSON, as for `gw-option-list`. A `menu` on one isn't shown.
 * @attr {string} for - The `id` of the field it's for, in the same document or shadow root.
 * @attr {string} query - What the field is searching for, which ranks the options as it changes.
 * @attr {boolean} open - Whether it shows.
 * @attr {string} label - The list's accessible name. Defaults to `Suggestions`.
 * @attr {"ranked"|"contains"} match - How the search matches: `ranked` orders by how well each option matches, `contains` keeps the list's order. Defaults to `ranked`.
 * @attr {string[]} groups - Shows only the options in these groups, and `pinned` ones, as JSON. Empty, the default, shows every group.
 * @attr {string} no-match-label - What it says when the search matches nothing, for an app in another language. Defaults to `No matches`.
 * @attr {string} active-label - What's announced for the active option, with `{label}` for its label, description and chip, `{position}` and `{count}`. Defaults to `{label}, {position} of {count}`.
 * @attr {string} disabled-label - Added to a disabled option's announcement. Defaults to `unavailable`.
 * @prop {HTMLElement} field - The field it's for, in place of `for`, such as a `textarea` in the app's shadow root.
 * @prop {(option: OptionItem) => number} boost - Multiplies each option's score in a ranked search, such as by how recently it was picked.
 *
 * @csspart surface - The list's surface.
 * @csspart list - The `gw-option-list` of suggestions.
 * @csspart listbox - The scrolling list in it.
 * @csspart option - Each option.
 * @csspart option-icon - An option's icon.
 * @csspart swatch - An option's color dot.
 * @csspart swatches - An option's row of swatches.
 * @csspart label - An option's label.
 * @csspart description - An option's second line.
 * @csspart match - Each run of letters a ranked search matched.
 * @csspart group - Each group heading.
 * @csspart chip - An option's chip.
 * @csspart chip-icon - An icon in a chip.
 * @csspart chip-spinner - The spinner in a chip with `chipBusy`.
 * @csspart next - The chevron on an option with `next`.
 * @csspart tree - The branch lines before a nested option.
 * @csspart none - The no matches line.
 *
 * @cssprop --gw-suggestions-width - The widest it grows with its field. Defaults to `36rem`.
 * @cssprop --gw-suggestions-min-width - The narrowest it gets beside a narrow field. Defaults to `16rem`.
 * @cssprop --gw-suggestions-gap - The space between it and the field, kept from the window's edges too. Defaults to `8px`.
 * @cssprop --gw-suggestions-option-height - Each option's height on a touch screen, in pixels, as a number. Defaults to `44`.
 * @cssprop --gw-suggestions-background - The surface. Defaults to `--gw-color-surface-overlay`.
 * @cssprop --gw-suggestions-border-color - The border. Defaults to `--gw-color-border-loud`.
 * @cssprop --gw-suggestions-radius - The corners. Defaults to `--gw-radius-panel`.
 * @cssprop --gw-suggestions-shadow - The shadow. Defaults to `--gw-shadow-l`.
 *
 * @fires {CustomEvent<{ value: string, option: import("./gw-option-list.js").OptionItem }>} select - When an option is picked, with it and its `value` in `detail`. It then closes, unless the handler calls `show()` again.
 * @fires {CustomEvent<{ reason: "escape" | "pick" | "outside" | "app" }>} close - When it closes, with why in `detail.reason`. It doesn't bubble.
 */
export class GwSuggestions extends GwElement {
  static override properties = {
    options: { type: "json" },
    htmlFor: { attribute: "for" },
    field: { attribute: false },
    query: {},
    open: { type: "boolean", reflect: true },
    label: {},
    match: {},
    groups: { type: "json" },
    noMatchLabel: { attribute: "no-match-label" },
    activeLabel: { attribute: "active-label" },
    disabledLabel: { attribute: "disabled-label" },
    boost: { attribute: false },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: contents;
      }

      .surface {
        position: fixed;
        inset: auto;
        box-sizing: border-box;
        width: max(
          var(--gw-suggestions-min-width, 16rem),
          min(
            var(--gw-suggestions-field-width, 100%),
            var(--gw-suggestions-width, 36rem)
          )
        );
        height: fit-content;
        padding: 0;
        margin: var(--gw-suggestions-gap, 8px) 0;
        overflow: hidden;
        color: var(--gw-color-text-primary);
        background: var(
          --gw-suggestions-background,
          var(--gw-color-surface-overlay)
        );
        border: max(var(--gw-border-width), 1px) solid
          var(--gw-suggestions-border-color, var(--gw-color-border-loud));
        border-radius: var(--gw-suggestions-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-suggestions-shadow, var(--gw-shadow-l));
        opacity: 0;
        transition:
          opacity var(--gw-motion-fast) var(--gw-motion-easing),
          display var(--gw-motion-fast) allow-discrete,
          overlay var(--gw-motion-fast) allow-discrete;
      }

      .surface:popover-open {
        display: flex;
        flex-direction: column;
        opacity: 1;
      }

      @starting-style {
        .surface:popover-open {
          opacity: 0;
        }
      }

      /* The list reads its row heights from this, and a finger needs the room */
      @media (any-pointer: coarse) {
        .surface {
          --gw-option-list-option-height: var(
            --gw-suggestions-option-height,
            44
          );
        }
      }

      .status {
        position: fixed;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `,
  ];

  declare options: readonly OptionItem[];
  /** The `id` of the field it's for, the `for` attribute. */
  declare htmlFor: string;
  /** The field it's for, in place of `for`. */
  declare field: HTMLElement | undefined;
  /** What the field is searching for. */
  declare query: string;
  declare open: boolean;
  declare label: string;
  /** `ranked` orders the search's matches by score; `contains` keeps the list's order. */
  declare match: "ranked" | "contains";
  /** Shows only the options in these groups, and pinned ones; empty shows every group. */
  declare groups: readonly string[];
  declare noMatchLabel: string;
  declare activeLabel: string;
  declare disabledLabel: string;
  /** Multiplies each option's score in a ranked search. */
  declare boost: ((option: OptionItem) => number) | undefined;

  readonly #list = h("gw-option-list", {
    part: "list",
    "focus-search": "none",
    exportparts:
      "listbox, option, option-icon, swatch, swatches, label, description, match, group, chip, chip-icon, chip-spinner, next, tree, none",
  });

  readonly #surface = h(
    "div",
    { class: "surface", part: "surface", popover: "manual" },
    this.#list,
  );

  // Outside the surface, so it's already in the page as the list first opens
  readonly #status = h("div", { class: "status", role: "status" });

  /** The field that has the attributes and the key listener. */
  #field: HTMLElement | undefined;

  /** What the field's attributes were before, to put back. */
  #before: ReadonlyMap<string, string | null> = new Map();

  /** The elements the field's own `aria-controls` held, where it was set to them. */
  #controls: unknown;

  /** Ends the listeners an open list adds. */
  #listening: AbortController | undefined;

  #resize: ResizeObserver | undefined;

  /** Whether it opened above its field. */
  #above = true;

  /** Counts each `show()`, so a `select` handler that calls it keeps it open. */
  #shows = 0;

  constructor() {
    super();
    this.options = [];
    this.htmlFor = "";
    this.field = undefined;
    this.query = "";
    this.open = false;
    this.label = "Suggestions";
    this.match = "ranked";
    this.groups = [];
    this.noMatchLabel = "No matches";
    this.activeLabel = "{label}, {position} of {count}";
    this.disabledLabel = "unavailable";
    this.boost = undefined;
  }

  get #shown() {
    return this.#surface.matches(":popover-open");
  }

  /** The active option, the one Enter would pick, or `undefined` while closed or with no rows. */
  get active(): OptionItem | undefined {
    if (!this.#shown) return undefined;

    this.#sync();

    return this.#list.active;
  }

  /** Opens it with the current `query`, or brings an open one up to date. */
  show() {
    this.open = true;

    // Not in the page yet: it opens once it connects
    if (!this.#surface.isConnected) return;

    this.#attach();

    // Out of the page, the field leaves nothing to sit beside
    if (!this.#field?.isConnected) {
      this.#close("app");
      this.open = false;

      return;
    }

    this.#shows += 1;
    this.#sync();

    if (this.#shown) {
      void this.#refresh();

      return;
    }

    this.#surface.showPopover();
    // A fresh start at the top, then the search, now the list can be measured
    this.#list.reset();
    this.#list.query = this.query;
    this.#field.setAttribute("aria-expanded", "true");
    this.#listen(this.#field);
    watchCloseRequests(this.#surface, () => {
      this.#close("escape");
    });
    this.#position(true);
    this.#list.move(0);
    this.#announce();
  }

  close() {
    this.open = false;
    this.#close("app");
  }

  /** Moves the active option, as the arrow keys do. */
  move(by: number) {
    if (!this.#shown) return;

    this.#sync();
    this.#list.move(by);
    this.#announce();
  }

  /**
   * Picks the active option as a press does, firing `select`. Returns it, or
   * `undefined` while closed, with no rows or where it's disabled.
   */
  pickActive() {
    if (!this.#shown) return undefined;

    this.#sync();

    return this.#list.pickActive();
  }

  #close(reason: SuggestionsCloseReason) {
    if (!this.#shown) return;

    this.#unlisten();
    this.#surface.hidePopover();
    this.open = false;
    this.#field?.setAttribute("aria-expanded", "false");
    this.dispatchEvent(
      new CustomEvent("close", { detail: { reason }, composed: true }),
    );
  }

  /** Gives the list what it shows, at once, so it's ready to move and pick. */
  #sync() {
    const list = this.#list;

    list.options = Array.isArray(this.options) ? this.options : noOptions;
    list.label = this.label;
    list.noMatchLabel = this.noMatchLabel;
    list.match = this.match;
    list.groups = this.groups;
    list.boost = this.boost;
    list.query = this.query;
  }

  async #refresh() {
    await this.#list.updateComplete;

    if (!this.#shown) return;

    this.#position(false);
    this.#list.move(0);
    this.#announce();
  }

  #announce() {
    const option = this.#list.active;
    const rows = this.#list.filtered;

    const text =
      option === undefined
        ? this.noMatchLabel
        : fill(this.activeLabel, {
            label: [
              option.label,
              option.description,
              option.chipLabel ?? option.chip,
              option.disabled === true ? this.disabledLabel : undefined,
            ]
              .filter(Boolean)
              .join(", "),
            position: String(rows.indexOf(option) + 1),
            count: String(rows.length),
          });

    if (this.#status.textContent !== text) this.#status.textContent = text;
  }

  /**
   * Puts it above or below the field, inside what's visible of the page, so
   * an on-screen keyboard never covers it. `decide` picks the side again, as
   * when it opens or what's visible changes size.
   */
  #position(decide: boolean) {
    const field = this.#field;

    if (field === undefined) return;

    if (!field.isConnected) {
      this.#close("app");

      return;
    }

    const surface = this.#surface;
    const rect = field.getBoundingClientRect();
    const view = window.visualViewport;
    const page = document.documentElement;
    const top = view?.offsetTop ?? 0;
    const left = view?.offsetLeft ?? 0;
    const width = view?.width ?? page.clientWidth;
    const height = view?.height ?? page.clientHeight;
    const gap = Number.parseFloat(getComputedStyle(surface).marginTop) || 0;
    const above = rect.top - top - 2 * gap;
    const below = top + height - rect.bottom - 2 * gap;
    const before = surface.offsetHeight;

    surface.style.setProperty(
      "--gw-suggestions-field-width",
      `${rect.width}px`,
    );
    surface.style.maxWidth = `${width - 2 * gap}px`;

    if (decide) {
      surface.style.maxHeight = "";
      this.#above = above >= surface.offsetHeight || above >= below;
    }

    // Held by the edge next to the field, so fewer rows never move it away
    surface.dataset.placement = this.#above ? "above" : "below";
    surface.style.top = this.#above ? "auto" : `${rect.bottom}px`;
    surface.style.bottom = this.#above
      ? `${page.clientHeight - rect.top}px`
      : "auto";
    surface.style.maxHeight = `${Math.max(0, this.#above ? above : below)}px`;

    const size = surface.offsetWidth;

    const preferred =
      getComputedStyle(field).direction === "rtl"
        ? rect.right - size
        : rect.left;

    surface.style.left = `${Math.max(left + gap, Math.min(preferred, left + width - size - gap))}px`;

    if (!decide && surface.offsetHeight !== before) this.#list.move(0);
  }

  #listen(field: HTMLElement) {
    this.#unlisten();

    const listening = new AbortController();
    const capture = { capture: true, signal: listening.signal };
    const signal = { signal: listening.signal };

    const outside = (event: Event) => {
      const path = event.composedPath();

      return !path.includes(this) && !path.includes(field);
    };

    const follow = () => {
      this.#position(false);
    };

    const resize = () => {
      this.#position(true);
    };

    // A press that starts and ends outside, so scrolling the page with a
    // finger, which cancels the pointer, leaves it open
    let pressed: number | undefined;

    window.addEventListener(
      "pointerdown",
      (event) => {
        pressed =
          event.button === 0 && outside(event) ? event.pointerId : undefined;
      },
      capture,
    );
    window.addEventListener(
      "pointerup",
      (event) => {
        if (event.pointerId === pressed && outside(event)) {
          this.#close("outside");
        }
      },
      capture,
    );
    // The focus leaving for something else, as with Shift+Tab. Leaving for
    // nothing, such as another window, keeps it open
    field.addEventListener(
      "focusout",
      (event) => {
        const next = event.relatedTarget;

        if (next instanceof Node && next !== this && !field.contains(next)) {
          this.#close("outside");
        }
      },
      signal,
    );
    window.addEventListener("scroll", follow, capture);
    window.addEventListener("resize", resize, signal);
    window.visualViewport?.addEventListener("resize", resize, signal);
    window.visualViewport?.addEventListener("scroll", follow, signal);

    this.#listening = listening;
    this.#resize = new ResizeObserver(follow);
    this.#resize.observe(field);
  }

  #unlisten() {
    this.#listening?.abort();
    this.#listening = undefined;
    this.#resize?.disconnect();
    this.#resize = undefined;
    this.#status.textContent = "";
  }

  // Before the field's own listeners, so Enter picks rather than sends
  readonly #onKeydown = (event: KeyboardEvent) => {
    if (
      !this.#shown ||
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey
    ) {
      return;
    }

    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (this.active === undefined) return;

        event.preventDefault();
        this.move(event.key === "ArrowDown" ? 1 : -1);

        return;
      }

      case "Enter":
      case "Tab": {
        if (this.active === undefined) return;

        event.preventDefault();
        this.pickActive();

        return;
      }

      case "Escape": {
        // Only the list, not a sheet or dialog around the field
        event.preventDefault();
        event.stopPropagation();
        this.#close("escape");
      }
    }
  };

  /** Moves the attributes and key listener to the field `for` or `field` names. */
  #attach() {
    const root = this.getRootNode();

    const named =
      this.htmlFor && (root instanceof Document || root instanceof ShadowRoot)
        ? root.getElementById(this.htmlFor)
        : null;

    const field = this.isConnected
      ? (this.field ?? named ?? undefined)
      : undefined;

    if (field === this.#field) return;

    this.#close("app");
    this.#detach();

    if (field === undefined) return;

    this.#field = field;
    this.#before = new Map(
      fieldAttributes.map((name) => [name, field.getAttribute(name)]),
    );
    // Elements set rather than named leave the attribute empty
    this.#controls =
      "ariaControlsElements" in field &&
      field.getAttribute("aria-controls") === ""
        ? field.ariaControlsElements
        : undefined;
    field.addEventListener("keydown", this.#onKeydown, true);
    field.setAttribute("role", "combobox");
    field.setAttribute("aria-autocomplete", "list");
    field.setAttribute("aria-expanded", "false");

    if (this.id === "") this.id = `gw-suggestions-${(lastSuggestions += 1)}`;

    if (field.getRootNode() === root) {
      field.setAttribute("aria-controls", this.id);
    } else if ("ariaControlsElements" in field) {
      // An id doesn't reach across roots; the element itself can, from a
      // field in a shadow root under this one's
      Reflect.set(field, "ariaControlsElements", [this]);
    }
  }

  #detach() {
    const field = this.#field;

    if (field === undefined) return;

    field.removeEventListener("keydown", this.#onKeydown, true);

    for (const [name, value] of this.#before) {
      setAttribute(field, name, value);
    }

    if (this.#controls) {
      Reflect.set(field, "ariaControlsElements", this.#controls);
    }

    this.#field = undefined;
  }

  override connectedCallback() {
    super.connectedCallback();
    // Attaches again after a move
    this.requestUpdate("htmlFor");
  }

  override disconnectedCallback() {
    // Removed while open, the popover closes by itself
    this.#unlisten();
    this.open = false;
    this.#detach();
    super.disconnectedCallback();
  }

  protected override create(root: ShadowRoot) {
    // A press on a row, or anywhere on the surface, leaves the caret and a
    // phone's keyboard where they are
    this.#surface.addEventListener("mousedown", (event) => {
      event.preventDefault();
    });
    // The list makes the row under the pointer active, so Enter would pick it
    this.#surface.addEventListener("pointermove", () => {
      this.#announce();
    });
    this.#list.addEventListener("pick", (event) => {
      event.stopPropagation();

      if (!(event instanceof CustomEvent)) return;

      const value = String(event.detail.value);
      const option = this.#list.filtered.find((item) => item.value === value);

      if (option === undefined) return;

      const shows = this.#shows;

      this.dispatchEvent(
        new CustomEvent("select", {
          detail: { value, option },
          bubbles: true,
          composed: true,
        }),
      );

      if (shows === this.#shows) this.#close("pick");
    });
    root.append(this.#surface, this.#status);
  }

  protected override update(changed: ReadonlySet<string>) {
    if (changed.has("htmlFor") || changed.has("field")) this.#attach();

    this.#sync();

    if (changed.has("open")) {
      if (!this.open) this.#close("app");
      else if (!this.#shown) this.show();
    }

    if (this.#shown) void this.#refresh();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-suggestions": GwSuggestions;
  }
}
