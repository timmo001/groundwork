/**
 * How overlays close: at once when clean, and through an in-place "Discard
 * your changes?" view when they hold edits, so no overlay opens over another.
 *
 * @module
 */
import { css, h } from "./element.js";
import { deepActive } from "./focus-trap.js";
import type {} from "./gw-button.js";
import type { CloseWay } from "./scrim.js";

/**
 * Sends `before-close` from `host` for a close a person asked for, and says
 * whether the page let it happen. It doesn't bubble, so one from an overlay
 * inside another component never reaches an outer listener.
 */
export const sendBeforeClose = (
  host: HTMLElement,
  detail: {
    readonly reason: CloseWay | "action";
    readonly returnValue?: string;
  },
) =>
  host.dispatchEvent(
    new CustomEvent("before-close", { cancelable: true, detail }),
  );

/**
 * The discard view's styles, for any surface that uses `Dismissal`. While it
 * asks, the surface shows only the question, in place of its content, since
 * an overlay never opens another over itself.
 */
export const dismissalStyles = css`
  .discard {
    display: none;
  }

  [data-view="discard"] > :not(.discard) {
    display: none;
  }

  [data-view="discard"] > .discard {
    display: block;
  }

  .discard p {
    margin: 0;
    font-size: var(--gw-font-size-m);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-strong);
  }

  .discard footer {
    display: flex;
    flex-wrap: wrap;
    gap: var(--gw-space-2);
    justify-content: flex-end;
    margin-block-start: var(--gw-space-4);
    padding: 0;
  }

  .discard gw-button {
    --gw-button-scale: var(--gw-discard-scale, 0.8);
  }
`;

/**
 * Shared by dialogs and popovers that hold edits, so they close the same
 * way: at once while nothing has changed, and only after asking once
 * something has. Content `input` and `change` events mark it changed, and
 * actions marked `data-needs-changes`, such as Save, stay disabled until
 * then. With `live`, its controls apply at once, so content events change
 * nothing to save. The question replaces the content in the same surface
 * rather than opening a second layer.
 */
export class Dismissal {
  dirty = false;

  /** Whether content events leave it clean, for controls that apply at once. */
  live = false;

  readonly #host: HTMLElement;

  readonly #surface: HTMLElement;

  readonly #close: () => void;

  readonly #resized: () => void;

  readonly #within: () => readonly Element[];

  readonly #keep = h(
    "gw-button",
    { part: "discard-keep", variant: "neutral", appearance: "plain" },
    "Keep editing",
  );

  readonly #discard = h(
    "gw-button",
    { part: "discard-confirm", variant: "danger" },
    "Discard",
  );

  readonly #question = h(
    "p",
    { part: "discard-question" },
    "Discard your changes?",
  );

  readonly #view = h(
    "div",
    { class: "discard", part: "discard", role: "alert" },
    this.#question,
    h("footer", { part: "discard-actions" }, this.#keep, this.#discard),
  );

  constructor(
    host: HTMLElement,
    surface: HTMLElement,
    close: () => void,
    resized: () => void = () => undefined,
    // Where the actions that need a change are, such as what's in a slot
    within: () => readonly Element[] = () => [host],
  ) {
    this.#host = host;
    this.#surface = surface;
    this.#close = close;
    this.#resized = resized;
    this.#within = within;

    surface.append(this.#view);

    for (const type of ["input", "change"]) {
      host.addEventListener(type, () => {
        if (!this.live) this.mark(true);
      });
    }

    this.#keep.addEventListener("click", () => {
      this.keep();
    });
    this.#discard.addEventListener("click", () => {
      this.#close();
    });
  }

  /** Sets the question and its buttons' text, for an app in another language. */
  text(question: string, keep: string, discard: string) {
    this.#question.textContent = question;
    this.#keep.textContent = keep;
    this.#discard.textContent = discard;
  }

  /** Whether it's showing the question rather than the content. */
  get asking() {
    return this.#surface.dataset.view === "discard";
  }

  /** Marks it changed or not, and enables or disables the actions that need a change. */
  mark(dirty: boolean) {
    this.dirty = dirty;

    const needing = "[data-needs-changes]";

    for (const root of this.#within()) {
      const actions = [...root.querySelectorAll(needing)];

      if (root !== this.#host && root.matches(needing)) actions.push(root);

      for (const action of actions) action.toggleAttribute("disabled", !dirty);
    }
  }

  /** Back to a clean slate, showing the content, as when it opens. */
  reset() {
    this.mark(false);
    delete this.#surface.dataset.view;
    this.#from = undefined;
  }

  /** What had focus as it asked, to go back to. */
  #from: Element | undefined;

  /**
   * Closes at once when nothing changed, or asks first. Asked again while
   * the question shows, such as a second Esc, it goes back to editing.
   */
  request() {
    if (this.asking) {
      this.keep();
    } else if (this.dirty) {
      this.#from = deepActive() ?? undefined;
      this.#swap(() => {
        this.#surface.dataset.view = "discard";
      });
      this.#keep.focus();
    } else {
      this.#close();
    }
  }

  /** Goes back to the content, with its edits and the focus as they were. */
  keep() {
    this.#swap(() => {
      delete this.#surface.dataset.view;
    });

    const from = this.#from;

    this.#from = undefined;

    if (from instanceof HTMLElement && from !== document.body) from.focus();

    if (deepActive() === from) return;

    // What had it has gone, or nothing did
    const first = this.#host.querySelector("[slot='actions']");

    (first instanceof HTMLElement ? first : this.#surface).focus();
  }

  // The view swaps without gliding the height: animating it on an anchored
  // popover hangs Chromium's layout, and a surface that jumps is safe
  // everywhere
  #swap(change: () => void) {
    change();
    this.#resized();
  }
}
