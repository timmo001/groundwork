/**
 * `gw-steps`: an ordered list of steps, each with a state shown as a dot and
 * as a word.
 * Docs: https://groundwork.timmo.dev/components/reports-and-plans#steps
 *
 * @module
 */
import { GwElement, css, h } from "./element.js";
import type {} from "./gw-dot.js";
import { base, type Tone } from "./styles.js";

export type StepState = "done" | "doing" | "todo" | "needs-you" | "dropped";

export interface Step {
  readonly label: string;
  readonly detail?: string;
  readonly state: StepState;
}

/** The tone each state's marker takes. */
const tones: Readonly<Record<StepState, Tone>> = {
  done: "success",
  doing: "accent",
  todo: "neutral",
  "needs-you": "warning",
  dropped: "neutral",
};

const states: readonly StepState[] = [
  "done",
  "doing",
  "todo",
  "needs-you",
  "dropped",
];

/**
 * An ordered list of steps, each with a state. The marker is a dot in the
 * state's tone, and the state is also written out after the step, so it is
 * never told by color alone. A `doing` step's dot pulses.
 *
 * @element gw-steps
 * @summary An ordered list of steps with a state each.
 *
 * @attr {Step[]} items - The steps, as JSON: `{ label, detail?, state }`, where `state` is `done`, `doing`, `todo`, `needs-you` or `dropped`.
 * @attr {string} done-label - The word for a done step. Defaults to `Done`.
 * @attr {string} doing-label - The word for a step in progress. Defaults to `In progress`.
 * @attr {string} todo-label - The word for a step not started. Defaults to `To do`.
 * @attr {string} needs-you-label - The word for a step waiting on the reader. Defaults to `Needs you`.
 * @attr {string} dropped-label - The word for a step that won't happen. Defaults to `Dropped`.
 *
 * @slot - `<li>` children, in place of `items`, for steps with markup. They take the list's spacing but no marker or state word.
 *
 * @csspart list - The ordered list.
 * @csspart step - Each step.
 * @csspart marker - Each step's dot.
 * @csspart title - Each step's own words.
 * @csspart label - The state's word after the step.
 * @csspart detail - The line under a step's title.
 *
 * @cssprop --gw-steps-gap - The space between steps. Defaults to `--gw-space-3`.
 * @cssprop --gw-steps-marker-size - The dot's size. Defaults to `0.75rem`.
 */
export class GwSteps extends GwElement {
  static override properties = {
    items: { type: "json" },
    doneLabel: { attribute: "done-label" },
    doingLabel: { attribute: "doing-label" },
    todoLabel: { attribute: "todo-label" },
    needsYouLabel: { attribute: "needs-you-label" },
    droppedLabel: { attribute: "dropped-label" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
      }

      ol {
        display: flex;
        flex-direction: column;
        gap: var(--gw-steps-gap, var(--gw-space-3));
        padding: 0;
        margin: 0;
        font-size: var(--gw-font-size-s);
        list-style: none;
      }

      li {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        gap: var(--gw-space-1) var(--gw-space-3);
        align-items: baseline;
      }

      ::slotted(li) {
        margin: 0;
        list-style: none;
      }

      /* Centered on the first line of text */
      gw-dot {
        --gw-dot-size: var(--gw-steps-marker-size, 0.75rem);

        align-self: center;
      }

      .title {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        overflow-wrap: anywhere;
      }

      .detail {
        grid-column: 2 / -1;
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
        overflow-wrap: anywhere;
      }

      .label {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
        white-space: nowrap;
      }

      li[data-state="needs-you"] .label {
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      li[data-state="todo"] .title {
        font-weight: inherit;
        color: var(--gw-color-text-primary);
      }

      li[data-state="dropped"] .title {
        font-weight: inherit;
        color: var(--gw-color-text-secondary);
        text-decoration: line-through;
      }

      /* The word says the state, so forced colors only need the dot to stay
         visible: a doing dot is a ring, a todo or dropped one is hollow */
      @media (forced-colors: active) {
        li[data-state="doing"] gw-dot {
          outline: 2px solid CanvasText;
          outline-offset: 2px;
        }

        li[data-state="todo"] gw-dot,
        li[data-state="dropped"] gw-dot {
          background: Canvas;
          border: 2px solid CanvasText;
        }
      }
    `,
  ];

  declare items: readonly Step[];
  declare doneLabel: string;
  declare doingLabel: string;
  declare todoLabel: string;
  declare needsYouLabel: string;
  declare droppedLabel: string;

  readonly #list = h("ol", { part: "list" });

  constructor() {
    super();
    this.items = [];
    this.doneLabel = "Done";
    this.doingLabel = "In progress";
    this.todoLabel = "To do";
    this.needsYouLabel = "Needs you";
    this.droppedLabel = "Dropped";
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#list);
  }

  protected override update() {
    const items = Array.isArray(this.items) ? this.items : [];

    const words: Readonly<Record<StepState, string>> = {
      done: this.doneLabel,
      doing: this.doingLabel,
      todo: this.todoLabel,
      "needs-you": this.needsYouLabel,
      dropped: this.droppedLabel,
    };

    this.#list.replaceChildren(
      // The slot is display: contents, so slotted items join the list
      h("slot"),
      ...items.map((item) => {
        // An unknown state reads as not started
        const state = states.find((known) => known === item.state) ?? "todo";

        return h(
          "li",
          { part: "step", "data-state": state },
          h("gw-dot", {
            part: "marker",
            tone: tones[state],
            pulse: state === "doing",
          }),
          h("span", { class: "title", part: "title" }, item.label),
          h("span", { class: "label", part: "label" }, words[state]),
          item.detail
            ? h("span", { class: "detail", part: "detail" }, item.detail)
            : null,
        );
      }),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-steps": GwSteps;
  }
}
