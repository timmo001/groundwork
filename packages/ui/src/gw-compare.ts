/**
 * `gw-compare`: options, or a before and after, side by side.
 * Docs: https://groundwork.timmo.dev/components/reports-and-plans#compare
 *
 * @module
 */
import { GwElement, css, h } from "./element.js";
import type {} from "./gw-badge.js";
import { base } from "./styles.js";

// MDI's check-circle-outline, which carries the badge's tone
const checkIcon =
  "M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z";

/** The prefix of the slot names given to each pane. */
const slotPrefix = "gw-compare-pane-";

/**
 * Options, or a before and after, side by side. Each child is a pane, headed
 * by its `data-heading`. The panes sit in a row while each has room for
 * `--gw-compare-pane-min`, and stack on a narrow screen. The picked pane is
 * marked with a badge as well as its border, so it isn't told by color
 * alone.
 *
 * @element gw-compare
 * @summary Options or a before and after, side by side, stacking on narrow screens.
 *
 * @attr {"options"|"before-after"} mode - `before-after` heads the first two panes with `before-label` and `after-label`, whatever their `data-heading`. Defaults to `options`.
 * @attr {string} picked - The heading of the pane to mark as picked.
 * @attr {string} picked-label - The badge's word. Defaults to `Picked`.
 * @attr {string} before-label - The first pane's heading in `before-after` mode. Defaults to `Before`.
 * @attr {string} after-label - The second pane's heading in `before-after` mode. Defaults to `After`.
 * @attr {number} level - The headings' level for assistive technology. Defaults to 3.
 *
 * @slot - The panes: any element, with its heading in `data-heading`.
 *
 * @csspart pane - Each pane.
 * @csspart heading - Each pane's heading row.
 * @csspart badge - The picked badge.
 * @csspart content - The area under each heading.
 *
 * @cssprop --gw-compare-pane-min - The least width of a pane before they stack. Defaults to `16rem`.
 * @cssprop --gw-compare-gap - The space between panes. Defaults to `--gw-space-4`.
 */
export class GwCompare extends GwElement {
  static override properties = {
    mode: { reflect: true },
    picked: {},
    pickedLabel: { attribute: "picked-label" },
    beforeLabel: { attribute: "before-label" },
    afterLabel: { attribute: "after-label" },
    level: { type: "number" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
      }

      .panes {
        display: grid;
        grid-template-columns: repeat(
          auto-fit,
          minmax(min(100%, var(--gw-compare-pane-min, 16rem)), 1fr)
        );
        gap: var(--gw-compare-gap, var(--gw-space-4));
        align-items: stretch;
      }

      .pane {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-2);
        min-width: 0;
        padding: var(--gw-space-3);
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      .pane[data-picked] {
        border-color: var(--gw-color-border-success);
        box-shadow: inset 0 0 0 var(--gw-border-width)
          var(--gw-color-border-success);
      }

      .heading {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
        justify-content: space-between;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      .content {
        min-width: 0;
        font-size: var(--gw-font-size-s);
      }

      @media (forced-colors: active) {
        .pane[data-picked] {
          border-color: Highlight;
          border-width: 3px;
          box-shadow: none;
        }
      }
    `,
  ];

  declare mode: "options" | "before-after";
  declare picked: string;
  declare pickedLabel: string;
  declare beforeLabel: string;
  declare afterLabel: string;
  declare level: number;

  readonly #panes = h("div", { class: "panes" });

  // Panes are the children that aren't slotted somewhere else
  readonly #children = new MutationObserver(() => {
    this.requestUpdate("mode");
  });

  constructor() {
    super();
    this.mode = "options";
    this.picked = "";
    this.pickedLabel = "Picked";
    this.beforeLabel = "Before";
    this.afterLabel = "After";
    this.level = 3;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#children.observe(this, {
      childList: true,
      attributes: true,
      subtree: true,
      attributeFilter: ["data-heading"],
    });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#children.disconnect();
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#panes);
  }

  protected override update() {
    const children = [...this.children].filter(
      (child) =>
        !child.hasAttribute("slot") ||
        child.getAttribute("slot")?.startsWith(slotPrefix),
    );

    const beforeAfter = this.mode === "before-after";

    this.#panes.replaceChildren(
      ...children.map((child, index) => {
        const name = `${slotPrefix}${index}`;

        child.setAttribute("slot", name);

        const heading = beforeAfter
          ? [this.beforeLabel, this.afterLabel][index]
          : child.getAttribute("data-heading");

        const picked = Boolean(this.picked) && heading === this.picked;
        const id = `heading-${index}`;

        return h(
          "section",
          {
            class: "pane",
            part: "pane",
            "aria-labelledby": heading ? id : null,
            "data-picked": picked,
          },
          heading
            ? h(
                "div",
                {
                  class: "heading",
                  part: "heading",
                  role: "heading",
                  "aria-level": String(this.level || 3),
                },
                h("span", { id }, heading),
                picked
                  ? h(
                      "gw-badge",
                      {
                        part: "badge",
                        tone: "success",
                        size: "small",
                        icon: checkIcon,
                      },
                      this.pickedLabel,
                    )
                  : null,
              )
            : null,
          h("div", { class: "content", part: "content" }, h("slot", { name })),
        );
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-compare": GwCompare;
  }
}
