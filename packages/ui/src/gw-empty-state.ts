/**
 * `gw-empty-state`: what a list or page shows when there's nothing in it.
 * Docs: https://groundwork.timmo.dev/components/spinners-fades-and-empty-states#empty-state
 *
 * @module
 */
import { GwElement, css, h } from "./element.js";
import { base, createIcon, setIconPath } from "./styles.js";

/**
 * What a list or page shows when there's nothing in it, or nothing to do:
 * an icon, a heading, a line of text and an optional action.
 *
 * @element gw-empty-state
 * @summary What a list or page shows when there's nothing in it.
 *
 * @attr {string} icon - SVG path data for the icon.
 * @attr {string} heading - The heading.
 *
 * @slot - A line of text.
 * @slot icon - An icon or illustration in place of `icon`.
 * @slot actions - An action, such as adding the first item.
 *
 * @csspart empty - The block.
 * @csspart icon - The icon `icon` sets.
 * @csspart heading - The heading.
 *
 * @cssprop --gw-empty-state-icon-size - The icon's size. Defaults to `2.5rem`.
 * @cssprop --gw-empty-state-padding - The space around it. Defaults to `--gw-space-12` above and below, `--gw-space-3` at the sides.
 */
export class GwEmptyState extends GwElement {
  static override properties = {
    icon: {},
    heading: {},
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
      }

      .empty {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
        align-items: center;
        justify-content: center;
        padding: var(
          --gw-empty-state-padding,
          var(--gw-space-12) var(--gw-space-3)
        );
        color: var(--gw-color-text-secondary);
        text-align: center;
        text-wrap: balance;
        --gw-icon-size: var(--gw-empty-state-icon-size, 2.5rem);
      }

      h2 {
        margin: 0;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      ::slotted(p) {
        margin: 0;
      }

      ::slotted([slot="actions"]) {
        margin-block-start: var(--gw-space-2);
      }
    `,
  ];

  declare icon: string;
  declare heading: string;

  readonly #icon = createIcon("", { part: "icon" });

  readonly #heading = h("h2", { part: "heading" });

  constructor() {
    super();
    this.icon = "";
    this.heading = "";
  }

  protected override create(root: ShadowRoot) {
    root.append(
      h(
        "div",
        { class: "empty", part: "empty" },
        h("slot", { name: "icon" }, this.#icon),
        this.#heading,
        h("slot"),
        h("slot", { name: "actions" }),
      ),
    );
  }

  protected override update() {
    setIconPath(this.#icon, this.icon);
    this.#icon.toggleAttribute("hidden", !this.icon);
    this.#heading.textContent = this.heading;
    this.#heading.hidden = !this.heading;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-empty-state": GwEmptyState;
  }
}
