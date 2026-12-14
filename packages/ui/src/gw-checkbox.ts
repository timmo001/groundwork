/**
 * `gw-checkbox` and `gw-switch`: labeled native checkboxes in light DOM.
 * Docs: https://groundwork.timmo.dev/components/settings-controls#checkbox-and-switch
 *
 * @module
 */
import { h, setAttribute } from "./element.js";
import { LightElement, fieldId } from "./fields.js";

/**
 * A labeled native checkbox. `gw-switch` draws the same control as a switch.
 *
 * @element gw-checkbox
 * @summary A labeled checkbox in light DOM, so forms see it.
 *
 * @attr {string} label - The label.
 * @attr {string} name - The form field name.
 * @attr {string} value - The value submitted when checked. Defaults to `on`.
 * @attr {string} hint - One line of help under it.
 * @attr {boolean} checked - Whether it's checked.
 * @attr {boolean} disabled - Disables it.
 * @attr {boolean} label-hidden - Hides the label but keeps it for assistive technology.
 *
 * @cssprop --gw-checkbox-size - The box's size. Defaults to `1.125rem`.
 * @cssprop --gw-target-min - The least hit area of the box and its label, reaching past their edges where they're smaller. The theme sets it, larger on a touch screen; `0px` turns it off.
 */
export class GwCheckbox extends LightElement {
  static override properties = {
    label: {},
    name: {},
    value: {},
    hint: {},
    checked: { type: "boolean" },
    disabled: { type: "boolean" },
    labelHidden: { type: "boolean", attribute: "label-hidden" },
  } as const;

  declare label: string;
  /** Keeps the label for assistive technology but hides it, such as in a setting row. */
  declare labelHidden: boolean;
  declare name: string;
  declare value: string;
  declare hint: string;
  declare checked: boolean;
  declare disabled: boolean;

  readonly #id = fieldId();

  readonly #input = h("input", { type: "checkbox" });

  readonly #text = h("span");

  readonly #hint = h("p", { class: "gw-hint", id: `${this.#id}-hint` });

  /** `switch` for `gw-switch`, so assistive technology announces it as one. */
  protected get controlRole(): string | undefined {
    return undefined;
  }

  constructor() {
    super();
    this.label = "";
    this.name = "";
    this.value = "on";
    this.hint = "";
    this.checked = false;
    this.disabled = false;
    this.labelHidden = false;
  }

  protected override create(root: HTMLElement) {
    setAttribute(this.#input, "role", this.controlRole);
    this.#input.addEventListener("change", () => {
      this.checked = this.#input.checked;
    });
    root.append(h("label", {}, this.#input, this.#text), this.#hint);
  }

  protected override update() {
    const input = this.#input;

    setAttribute(input, "name", this.name || null);
    input.value = this.value;
    setAttribute(input, "aria-describedby", this.hint ? this.#hint.id : null);
    input.disabled = this.disabled;
    input.checked = this.checked;
    this.#text.textContent = this.label;
    this.#text.className = this.labelHidden ? "gw-visually-hidden" : "";
    this.#hint.textContent = this.hint;
    this.#hint.hidden = !this.hint;
  }
}

/**
 * A checkbox drawn as a switch, announced as a switch. It takes the same
 * attributes as `gw-checkbox`.
 *
 * @element gw-switch
 * @summary A labeled switch for a setting that applies at once.
 *
 * @cssprop --gw-switch-width - The track's width. Defaults to `2.5rem`.
 * @cssprop --gw-switch-height - The track's height; the thumb is 0.5rem less. Defaults to `1.5rem`.
 * @cssprop --gw-target-min - The least hit area of the switch and its label, reaching past their edges where they're smaller. The theme sets it, larger on a touch screen; `0px` turns it off.
 */
export class GwSwitch extends GwCheckbox {
  protected override get controlRole() {
    return "switch";
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-checkbox": GwCheckbox;
    "gw-switch": GwSwitch;
  }
}
