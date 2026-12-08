/**
 * `gw-side-layout`: a column down the side of a page's content, such as a
 * knowledge base's groups and pages, that becomes a sheet on a phone.
 * Docs: https://groundwork.timmo.dev/components/layout/#side-layout
 *
 * @module
 */
import { Below } from "./below.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-button.js";
import type {} from "./gw-sheet.js";
import { base } from "./styles.js";

// A panel down the left of a window, for the Browse button
const browseIcon =
  "M3,4H21A1,1 0 0,1 22,5V19A1,1 0 0,1 21,20H3A1,1 0 0,1 2,19V5A1,1 0 0,1 3,4M4,6V18H8V6H4M10,6V18H20V6H10Z";

/**
 * A column down the side of a page's content, such as the groups and pages
 * of a knowledge base or the sections of a settings page. The column sits
 * beside the content and keeps its place under the app bar as the page
 * scrolls, scrolling on its own when it's taller than the window.
 *
 * Below `side-below`, 60rem wide by default, the column leaves the page and
 * opens as a sheet from its edge, from a Browse button at the top of the
 * content, so the content gets the whole width. Picking a link in the sheet
 * closes it. `no-browse` leaves the button out, for an app that opens the
 * sheet from its own control with `toggleSide()`.
 *
 * @element gw-side-layout
 * @summary A column down the side of a page's content, a sheet on a phone.
 *
 * @attr {"start"|"end"} side - The edge the column sits on. Defaults to `start`.
 * @attr {string} side-below - The viewport width, as a CSS length, below which the column becomes a sheet. Defaults to `60rem`; `0` keeps it a column.
 * @attr {string} label - The column's accessible name and the sheet's heading. Defaults to `Browse`.
 * @attr {string} browse-label - The Browse button's text. Defaults to `Browse`.
 * @attr {string} browse-icon - SVG path data for the Browse button's icon. Defaults to a window with a side panel.
 * @attr {boolean} no-browse - Leaves the Browse button out.
 * @attr {string} close-label - The sheet's close button's name, for an app in another language. Defaults to `Close`.
 * @attr {boolean} narrow - Set while the column is a sheet. Read-only.
 *
 * @slot - The content.
 * @slot side - What goes down the side, such as a `gw-nav-list`.
 *
 * @csspart layout - The grid holding the column and the content.
 * @csspart side - The column, an `<aside>`.
 * @csspart content - The content's wrapper.
 * @csspart bar - The row above the content holding the Browse button, on a phone.
 * @csspart browse - The Browse button, a `gw-button`.
 * @csspart sheet - The sheet the column opens in on a phone, a `gw-sheet`, which takes its `--gw-sheet-*` properties.
 * @csspart sheet-surface - The sheet's surface.
 * @csspart sheet-header - The sheet's header.
 * @csspart sheet-close - The sheet's close button, a `gw-button`.
 * @csspart sheet-heading - The sheet's heading.
 * @csspart sheet-body - The sheet's content.
 *
 * @cssprop --gw-side-layout-width - The column's width. Defaults to `16rem`.
 * @cssprop --gw-side-layout-gap - The space between the column and the content. Defaults to `--gw-space-6`.
 * @cssprop --gw-side-layout-top - How far below the top of the window the column stays as the page scrolls. Defaults to the app bar's height, `--gw-app-bar-height`, and `--gw-space-3`.
 *
 * @fires {Event} side-toggle - When the sheet opens or closes on a phone. Read `sideOpen`.
 */
export class GwSideLayout extends GwElement {
  static override properties = {
    side: { reflect: true },
    sideBelow: { attribute: "side-below" },
    label: {},
    browseLabel: { attribute: "browse-label" },
    browseIcon: { attribute: "browse-icon" },
    noBrowse: { type: "boolean", attribute: "no-browse", reflect: true },
    closeLabel: { attribute: "close-label" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
        --top: var(
          --gw-side-layout-top,
          calc(
            var(--gw-app-bar-height, 3.5rem) + env(safe-area-inset-top, 0px) +
              var(--gw-space-3)
          )
        );
      }

      .layout {
        display: grid;
        grid-template-columns:
          var(--gw-side-layout-width, 16rem)
          minmax(0, 1fr);
        gap: var(--gw-side-layout-gap, var(--gw-space-6));
        align-items: start;
      }

      :host([side="end"]) .layout {
        grid-template-columns:
          minmax(0, 1fr)
          var(--gw-side-layout-width, 16rem);
      }

      :host([side="end"]) .side {
        order: 1;
      }

      .side {
        position: sticky;
        top: var(--top);
        max-height: calc(100dvh - var(--top) - var(--gw-space-3));
        overflow: hidden auto;
        overscroll-behavior: contain;
        /* Room for focus rings at the column's edges */
        padding: var(--gw-focus-width);
        margin: calc(-1 * var(--gw-focus-width));
      }

      .content {
        min-width: 0;
      }

      .bar {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
        margin-block-end: var(--gw-space-4);
      }

      :host([narrow]) .layout {
        grid-template-columns: minmax(0, 1fr);
      }

      :host([narrow]) .side,
      :host(:not([narrow])) .bar,
      :host([no-browse]) .bar {
        display: none;
      }
    `,
  ];

  declare side: "start" | "end";
  /** The viewport width below which the column becomes a sheet. */
  declare sideBelow: string;
  /** The column's accessible name and the sheet's heading. */
  declare label: string;
  /** The Browse button's text. */
  declare browseLabel: string;
  /** SVG path data for the Browse button's icon. */
  declare browseIcon: string;
  /** Leaves the Browse button out. */
  declare noBrowse: boolean;
  /** The sheet's close button's name, for an app in another language. */
  declare closeLabel: string;

  readonly #slot = h("slot", { name: "side" });

  readonly #side = h("aside", { class: "side", part: "side" }, this.#slot);

  readonly #browse = h(
    "gw-button",
    {
      part: "browse",
      variant: "neutral",
      appearance: "outlined",
      size: "small",
    },
    "Browse",
  );

  readonly #sheet = h("gw-sheet", {
    part: "sheet",
    exportparts:
      "surface: sheet-surface, header: sheet-header, close: sheet-close, heading: sheet-heading, body: sheet-body",
  });

  readonly #below = new Below(() => this.#place());

  constructor() {
    super();
    this.side = "start";
    this.sideBelow = "60rem";
    this.label = "Browse";
    this.browseLabel = "Browse";
    this.browseIcon = browseIcon;
    this.noBrowse = false;
    this.closeLabel = "Close";
  }

  /** Whether the column is a sheet, below `side-below`. */
  get narrow() {
    return this.#below.matches;
  }

  /** Whether the sheet is open, on a phone. */
  get sideOpen() {
    return this.narrow && this.#sheet.open;
  }

  /** Opens the column as a sheet, on a phone. */
  showSide() {
    if (!this.narrow || this.#sheet.open) return;

    this.#sheet.show();
    this.dispatchEvent(
      new Event("side-toggle", { bubbles: true, composed: true }),
    );
  }

  /** Closes the sheet. */
  closeSide() {
    this.#sheet.close();
  }

  /** Opens the sheet, or closes it if it's open, as the button that opens it would. */
  toggleSide() {
    if (this.sideOpen) this.closeSide();
    else this.showSide();
  }

  /** Puts the side slot in the column or the sheet, for the window's width. */
  #place() {
    const narrow = this.narrow;

    setAttribute(this, "narrow", narrow);

    if (narrow) {
      if (this.#slot.parentElement !== this.#sheet)
        this.#sheet.append(this.#slot);
    } else {
      this.#sheet.close();

      if (this.#slot.parentElement !== this.#side)
        this.#side.append(this.#slot);
    }
  }

  readonly #onClick = (event: MouseEvent) => {
    if (
      !this.sideOpen ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const path = event.composedPath();
    const link = path.find((target) => target instanceof HTMLAnchorElement);

    // Only a link in the side column, which goes somewhere, closes the sheet
    if (link?.hasAttribute("href") === true && path.includes(this.#sheet))
      this.closeSide();
  };

  override connectedCallback() {
    super.connectedCallback();
    this.#below.follow(this.sideBelow === "0" ? "" : this.sideBelow);
    this.#place();
  }

  override disconnectedCallback() {
    this.#below.stop();
    super.disconnectedCallback();
  }

  protected override create(root: ShadowRoot) {
    this.#browse.addEventListener("click", () => this.toggleSide());
    this.#sheet.addEventListener("close", () =>
      this.dispatchEvent(
        new Event("side-toggle", { bubbles: true, composed: true }),
      ),
    );
    this.addEventListener("click", this.#onClick);
    root.append(
      h(
        "div",
        { class: "layout", part: "layout" },
        this.#side,
        h(
          "div",
          { class: "content", part: "content" },
          h("div", { class: "bar", part: "bar" }, this.#browse),
          h("slot"),
        ),
      ),
      this.#sheet,
    );
  }

  protected override update(changed: ReadonlySet<string>) {
    if (changed.has("sideBelow") && this.isConnected) {
      this.#below.follow(this.sideBelow === "0" ? "" : this.sideBelow);
      this.#place();
    }

    setAttribute(this.#side, "aria-label", this.label);
    this.#sheet.heading = this.label;
    this.#sheet.side = this.side === "end" ? "end" : "start";
    this.#sheet.closeLabel = this.closeLabel;
    this.#browse.textContent = this.browseLabel;
    this.#browse.icon = this.browseIcon;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-side-layout": GwSideLayout;
  }
}
