/**
 * `gw-decision`: one settled decision, with what was chosen, why, what it
 * costs and what was turned down.
 * Docs: https://groundwork.timmo.dev/components/reports-and-plans#decision
 *
 * @module
 */
import { GwElement, append, css, h } from "./element.js";
import type {} from "./gw-badge.js";
import type {} from "./gw-card.js";
import { base } from "./styles.js";

// MDI's check-circle-outline, which carries the badge's tone
const checkIcon =
  "M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z";

export interface TurnedDown {
  readonly label: string;
  readonly tradeoff: string;
}

/**
 * One settled decision, on a card: what was chosen, with a success badge,
 * then why, what it costs and each option turned down with its tradeoff. A
 * part with no text isn't drawn, so a decision can be as short as a heading
 * and a choice.
 *
 * @element gw-decision
 * @summary One settled decision: the choice, why, the cost and what was turned down.
 *
 * @attr {string} heading - The question settled, as the card's heading.
 * @attr {string} chosen - What was chosen.
 * @attr {string} why - Why it was chosen.
 * @attr {string} cost - What the choice costs.
 * @attr {TurnedDown[]} turned-down - The options not taken, as JSON: `{ label, tradeoff }`.
 * @attr {string} chosen-label - The badge's word on the chosen line. Defaults to `Chosen`.
 * @attr {string} turned-down-label - The word over the options turned down. Defaults to `Turned down`.
 * @attr {string} why-label - The word before the reason. Defaults to `Why`.
 * @attr {string} cost-label - The word before the cost. Defaults to `Cost`.
 * @attr {number} level - The heading's level for assistive technology. Defaults to 3.
 *
 * @slot - More content under the decision, such as a link to the discussion.
 *
 * @csspart card - The card's surface.
 * @csspart heading - The card's heading.
 * @csspart chosen - The chosen line.
 * @csspart badge - The success badge on the chosen line.
 * @csspart why - The reason.
 * @csspart cost - The cost.
 * @csspart turned-down - The list of options turned down.
 *
 * @cssprop --gw-card-padding - The card's padding, as `gw-card` sets it.
 * @cssprop --gw-card-background - The card's surface, as `gw-card` sets it.
 */
export class GwDecision extends GwElement {
  static override properties = {
    heading: {},
    chosen: {},
    why: {},
    cost: {},
    turnedDown: { attribute: "turned-down", type: "json" },
    chosenLabel: { attribute: "chosen-label" },
    turnedDownLabel: { attribute: "turned-down-label" },
    whyLabel: { attribute: "why-label" },
    costLabel: { attribute: "cost-label" },
    level: { type: "number" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
      }

      .chosen {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      p,
      ul {
        margin: 0;
        font-size: var(--gw-font-size-s);
      }

      .term {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      .turned-down {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
      }

      ul {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
        padding-inline-start: var(--gw-space-5);
        color: var(--gw-color-text-secondary);
      }

      li strong {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-primary);
      }
    `,
  ];

  declare heading: string;
  declare chosen: string;
  declare why: string;
  declare cost: string;
  declare turnedDown: readonly TurnedDown[];
  declare chosenLabel: string;
  declare turnedDownLabel: string;
  declare whyLabel: string;
  declare costLabel: string;
  declare level: number;

  readonly #card = h("gw-card", {
    exportparts: "card, heading",
  });

  constructor() {
    super();
    this.heading = "";
    this.chosen = "";
    this.why = "";
    this.cost = "";
    this.turnedDown = [];
    this.chosenLabel = "Chosen";
    this.turnedDownLabel = "Turned down";
    this.whyLabel = "Why";
    this.costLabel = "Cost";
    this.level = 3;
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#card);
  }

  protected override update() {
    const turnedDown = Array.isArray(this.turnedDown) ? this.turnedDown : [];

    this.#card.setAttribute("heading", this.heading);
    this.#card.setAttribute("level", String(this.level || 3));

    this.#card.replaceChildren();
    append(this.#card, [
      this.chosen
        ? h(
            "div",
            { class: "chosen", part: "chosen" },
            h(
              "gw-badge",
              {
                part: "badge",
                tone: "success",
                size: "small",
                icon: checkIcon,
              },
              this.chosenLabel,
            ),
            h("span", {}, this.chosen),
          )
        : null,
      this.why
        ? h(
            "p",
            { part: "why" },
            h("span", { class: "term" }, `${this.whyLabel}: `),
            this.why,
          )
        : null,
      this.cost
        ? h(
            "p",
            { part: "cost" },
            h("span", { class: "term" }, `${this.costLabel}: `),
            this.cost,
          )
        : null,
      turnedDown.length > 0
        ? h(
            "div",
            { class: "turned-down", part: "turned-down" },
            h("span", { class: "term" }, this.turnedDownLabel),
            h(
              "ul",
              {},
              ...turnedDown.map((option) =>
                h(
                  "li",
                  {},
                  h("strong", {}, option.label),
                  option.tradeoff ? ` - ${option.tradeoff}` : null,
                ),
              ),
            ),
          )
        : null,
      h("slot"),
    ]);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-decision": GwDecision;
  }
}
