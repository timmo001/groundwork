/**
 * `gw-page-header`: a page's title, icon, description and actions.
 * Docs: https://groundwork.timmo.dev/components/layout/#page-header-and-section-title
 *
 * @module
 */
import { GwElement, css, h } from "./element.js";
import { base, createIcon, setIconPath } from "./styles.js";

const headingTags = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

/**
 * A page's title, with an optional icon tile and description, a back button
 * or similar in the `start` slot, and its controls at the top right in the
 * `actions` slot. When the actions don't fit beside the title with
 * `--gw-page-header-title-min-size` left for it, they move to a line of
 * their own under it, and wrap there if they still don't fit. `nowrap` keeps
 * them beside the title, giving up their room before the title's.
 *
 * @element gw-page-header
 * @summary A page's title, icon, description and actions.
 *
 * @attr {string} heading - The page's title.
 * @attr {string} description - A line under the title.
 * @attr {string} icon - SVG path data for the icon tile.
 * @attr {number} level - The heading level, 1 to 6. Defaults to 1. From 2 the header is smaller, for a section of a page that reads like a page of its own.
 * @attr {boolean} nowrap - Keeps the actions beside the title however narrow it gets, rather than moving them under it.
 *
 * @slot start - Before the icon tile, such as a back button.
 * @slot actions - The page's controls.
 *
 * @csspart lead - The `start` slot, the tile and the titles, which stay together on the first line.
 * @csspart start - The `start` slot's wrapper.
 * @csspart tile - The icon tile.
 * @csspart icon - The icon in the tile.
 * @csspart titles - The title and the line under it.
 * @csspart heading - The title.
 * @csspart description - The line under the title.
 * @csspart actions - The `actions` slot's wrapper.
 *
 * @cssprop --gw-page-header-tile-size - The icon tile's size. Defaults to `3rem`, or `2.5rem` from level 2.
 * @cssprop --gw-page-header-tile-color - The icon's color. Defaults to `--gw-color-accent`.
 * @cssprop --gw-page-header-tile-background - The tile's fill. Defaults to `--gw-color-fill-accent-quiet`.
 * @cssprop --gw-page-header-start-height - The `start` slot's least height, so a back button centers on the title's first line. Defaults to `3rem`.
 * @cssprop --gw-page-header-title-min-size - The room the title, with its tile and `start` slot, keeps beside the actions before they move under it. Defaults to `16rem`.
 */
export class GwPageHeader extends GwElement {
  static override properties = {
    heading: {},
    description: {},
    icon: {},
    level: { type: "number", reflect: true },
    nowrap: { type: "boolean", reflect: true },
  } as const;

  static override styles = [
    base,
    css`
      /* The actions move under the title when they and the title's least
         room don't fit on one line */
      :host {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-3);
        align-items: flex-start;
      }

      :host([nowrap]) {
        flex-wrap: nowrap;
      }

      .start {
        display: flex;
        flex: none;
        align-items: center;
        min-height: var(--gw-page-header-start-height, 3rem);
      }

      .start[hidden] {
        display: none;
      }

      .tile {
        display: grid;
        flex: none;
        place-items: center;
        width: var(--gw-page-header-tile-size, 3rem);
        height: var(--gw-page-header-tile-size, 3rem);
        color: var(--gw-page-header-tile-color, var(--gw-color-accent));
        background: var(
          --gw-page-header-tile-background,
          var(--gw-color-fill-accent-quiet)
        );
        border-radius: var(--gw-radius-l);
        --gw-icon-size: 1.625rem;
      }

      /* The back button, tile and titles stay together on the first line:
         it asks for its least room there, then grows into what the actions
         leave */
      .lead {
        display: flex;
        flex: 1 1 var(--gw-page-header-title-min-size, 16rem);
        gap: var(--gw-space-3);
        align-items: flex-start;
        min-width: 0;
      }

      .titles {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        gap: var(--gw-space-0-5);
        min-width: 0;
      }

      :host([nowrap]) :is(.lead, .titles) {
        flex: 0 1 auto;
      }

      :host(:not([level="1"])) .tile {
        width: var(--gw-page-header-tile-size, 2.5rem);
        height: var(--gw-page-header-tile-size, 2.5rem);
        border-radius: var(--gw-radius-m);
        --gw-icon-size: 1.375rem;
      }

      :host(:not([level="1"])) .heading {
        font-size: var(--gw-font-size-l);
      }

      :host(:not([level="1"])) .actions.beside-tile {
        min-height: var(--gw-page-header-tile-size, 2.5rem);
      }

      .heading {
        margin: 0;
        font-size: var(--gw-font-size-2xl);
        font-weight: var(--gw-font-weight-strong);
        line-height: 1.2;
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      p {
        margin: 0;
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
        text-wrap: balance;
      }

      /* Beside the title it's as wide as its items; on its own line it
         takes the line and wraps them */
      .actions {
        display: flex;
        flex: 0 1 auto;
        flex-wrap: wrap;
        gap: var(--gw-space-1);
        align-items: center;
        justify-content: flex-end;
        max-width: 100%;
        margin-inline-start: auto;
      }

      /* Takes the room the titles leave, and gives it up before them, down
         to its items' smallest */
      :host([nowrap]) .actions {
        flex: 1 1000 auto;
        flex-wrap: nowrap;
        max-width: none;
        margin-inline-start: 0;
      }

      /* Centered on the tile when there is one */
      .actions.beside-tile {
        min-height: var(--gw-page-header-tile-size, 3rem);
      }
    `,
  ];

  declare heading: string;
  declare description: string;
  declare icon: string;
  /** The heading level, 1 to 6. */
  declare level: number;
  /** Keeps the actions beside the title rather than moving them under it. */
  declare nowrap: boolean;

  readonly #icon = createIcon("", { part: "icon" });

  readonly #startSlot = h("slot", { name: "start" });

  // Centered on the tile's height, and out of the row while it's empty
  readonly #start = h(
    "div",
    { class: "start", part: "start", hidden: true },
    this.#startSlot,
  );

  readonly #tile = h("span", { class: "tile", part: "tile" }, this.#icon);

  #heading: HTMLHeadingElement = h("h1", { class: "heading", part: "heading" });

  readonly #description = h("p", { part: "description" });

  readonly #actions: HTMLDivElement = h(
    "div",
    { class: "actions", part: "actions" },
    h("slot", { name: "actions" }),
  );

  constructor() {
    super();
    this.heading = "";
    this.description = "";
    this.icon = "";
    this.level = 1;
    this.nowrap = false;
  }

  protected override create(root: ShadowRoot) {
    this.#startSlot.addEventListener("slotchange", () => {
      this.#start.hidden = this.#startSlot.assignedElements().length === 0;
    });
    root.append(
      h(
        "div",
        { class: "lead", part: "lead" },
        this.#start,
        this.#tile,
        h(
          "div",
          { class: "titles", part: "titles" },
          this.#heading,
          this.#description,
        ),
      ),
      this.#actions,
    );
  }

  protected override update() {
    const level = Math.min(6, Math.max(1, Math.round(this.level) || 1));
    const tag = headingTags[level - 1] ?? "h1";

    if (this.#heading.localName !== tag) {
      const next = h(tag, {
        class: "heading",
        part: "heading",
      });

      this.#heading.replaceWith(next);
      this.#heading = next;
    }

    setIconPath(this.#icon, this.icon);
    this.#tile.hidden = !this.icon;
    this.#actions.classList.toggle("beside-tile", Boolean(this.icon));
    this.#heading.textContent = this.heading;
    this.#description.textContent = this.description;
    this.#description.hidden = !this.description;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-page-header": GwPageHeader;
  }
}
