/**
 * `gw-command-button`: the button that opens a command menu, showing where
 * you are and its shortcut, for an app whose navigation is the menu.
 * Docs: https://groundwork.timmo.dev/components/command-menu#jump-button
 *
 * @module
 */
import { noKeyboardQuery } from "./adaptive.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-button.js";
import { GwCommandMenu } from "./gw-command-menu.js";
import type {} from "./gw-mark.js";
import { setMark } from "./kept-mark.js";
import type { MarkData } from "./mark.js";
import { base, createIcon } from "./styles.js";

// MDI's chevron-down
const chevronIcon =
  "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z";

/** Whether this is an Apple device, whose shortcut key is Cmd rather than Ctrl. */
const apple = () =>
  /Mac|iPhone|iPad|iPod/u.test(
    typeof navigator === "undefined" ? "" : navigator.userAgent,
  );

/**
 * The button that opens a command menu: the current page's icon or mark and name,
 * any chips slotted after it, such as a count that needs you, and the
 * menu's shortcut, such as ⌘ K, on screens with a keyboard, then a chevron
 * that says it opens something. Short of room, the shortcut goes first, then
 * the label shortens. Once an app has
 * more pages than its app bar holds, this button and the menu can take the
 * place of the nav links. Point `menu` at the menu's id in the same
 * document or shadow root, or set the `target` property.
 *
 * @element gw-command-button
 * @summary The button that opens a command menu, showing where you are.
 *
 * @attr {string} menu - The id of the `gw-command-menu` it opens, in the same document or shadow root.
 * @attr {string} label - What it shows, such as the current page's name. Defaults to `Go to…`.
 * @attr {string} icon - SVG path data for an icon before the label, such as the current page's.
 * @attr {MarkData} mark - A `gw-mark` in the icon's place, as JSON, such as the current project's. Its name is the label unless it gives one.
 * @attr {string} key-label - The shortcut it shows, for a keyboard in another language. Defaults to the menu's shortcut, as `⌘ K` on Apple devices and `Ctrl K` elsewhere.
 * @attr {"accent"|"filled"|"outlined"|"plain"} appearance - The inner button's appearance. Defaults to `outlined`.
 * @attr {"xs"|"small"|"medium"|"large"|"xl"} size - The inner button's size. Defaults to `medium`.
 * @attr {boolean} no-chevron - Leaves out the chevron at the end.
 * @prop {GwCommandMenu} target - The menu it opens, in place of `menu`.
 *
 * @slot - Chips after the label, such as how many things need you.
 *
 * @csspart button - The inner `gw-button`.
 * @csspart mark - The `gw-mark` in the icon's place.
 * @csspart content - The row inside it, holding the label, chips, shortcut and chevron, centered.
 * @csspart label - The label.
 * @csspart key - The shortcut.
 * @csspart chevron - The chevron at the end.
 *
 * @cssprop --gw-command-button-scale - Scales the inner button, as `--gw-button-scale` does. Defaults to `1`.
 * @cssprop --gw-command-button-gap - The space between the label, chips, shortcut and chevron. Defaults to `--gw-space-2`.
 */
export class GwCommandButton extends GwElement {
  static override properties = {
    menu: {},
    label: {},
    icon: {},
    mark: { type: "json" },
    keyLabel: { attribute: "key-label" },
    appearance: {},
    size: {},
    noChevron: { type: "boolean", attribute: "no-chevron" },
    target: { attribute: false },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: inline-flex;
        min-width: 0;
      }

      /* It shrinks with its host, the shortcut going first and then the label
         shortening, so it fits a phone's app bar */
      gw-button {
        min-width: 0;
        max-width: 100%;
        --gw-button-scale: var(--gw-command-button-scale, 1);
      }

      gw-button::part(button) {
        box-sizing: border-box;
        max-width: 100%;
      }

      gw-button::part(text) {
        min-width: 0;
      }

      /* Over the size the button gives its icon */
      gw-mark {
        width: var(--gw-mark-size, 1.25rem);
        height: var(--gw-mark-size, 1.25rem);
      }

      /* A mark color can't be told from a solid fill, so an icon mark takes
         the label's color */
      gw-button[appearance="accent"] gw-mark {
        color: inherit;
        --_gw-mark-icon: currentColor;
      }

      /* The gap keeps chips, the shortcut and the chevron apart from the
         label, whatever margins a chip brings */
      .content {
        display: inline-flex;
        gap: var(--gw-command-button-gap, var(--gw-space-2));
        align-items: center;
        min-width: 0;
        max-width: 100%;
        vertical-align: middle;
      }

      .label {
        overflow: hidden;
        /* Room for descenders, which the button's line height of 1 cuts off
           where overflow is hidden */
        line-height: 1.3;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* The key gives way before the label does: where it no longer fits
         whole, it wraps onto a second line, out of sight. Shrinking this far
         faster than the label takes all the room from here first. The
         ellipsis is never drawn; it tells an app bar this shortens by design */
      .keys {
        display: flex;
        flex: 0 100000 auto;
        flex-wrap: wrap;
        row-gap: 1rem;
        block-size: calc(
          var(--gw-font-size-xs) + 2 * var(--gw-space-0-5) + 2px
        );
        min-width: 0;
        margin-inline-start: calc(
          -1 * var(--gw-command-button-gap, var(--gw-space-2))
        );
        overflow: clip;
        overflow-clip-margin: 0.5rem;
        text-overflow: ellipsis;
      }

      .keys::before {
        block-size: 100%;
        content: "";
      }

      /* Its own cap, as the button's fill, tint or surface can be too close to
         any one text color */
      kbd {
        margin-inline-start: var(--gw-command-button-gap, var(--gw-space-2));
        padding: var(--gw-space-0-5) calc(var(--gw-space-1) * 1.5);
        font: inherit;
        font-size: var(--gw-font-size-xs);
        line-height: 1;
        color: var(--gw-color-text-primary);
        background: var(--gw-color-surface-default);
        border: 1px solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-control);
      }

      ::slotted(*) {
        flex: none;
      }

      /* In the label's color, which reads on every fill the button draws */
      .chevron {
        flex: none;
        width: 1.1em;
        height: 1.1em;
      }

      kbd[hidden],
      .keys:has(> kbd[hidden]),
      .chevron[hidden] {
        display: none;
      }

      /* A phone has no shortcut to show */
      @media ${noKeyboardQuery} {
        .keys {
          display: none;
        }
      }
    `,
  ];

  declare menu: string;
  declare label: string;
  declare icon: string;
  declare mark: MarkData | undefined;
  declare keyLabel: string;
  declare appearance: "accent" | "filled" | "outlined" | "plain";
  declare size: "xs" | "small" | "medium" | "large" | "xl";
  /** Leaves out the chevron at the end. */
  declare noChevron: boolean;
  /** The menu it opens, in place of `menu`. */
  declare target: GwCommandMenu | undefined;

  readonly #label = h("span", { class: "label", part: "label" });

  readonly #key = h("kbd", { part: "key", "aria-hidden": "true" });

  readonly #chevron = createIcon(chevronIcon, { part: "chevron" });

  // Kept from one label to the next, so its logo doesn't flash
  readonly #mark = h("gw-mark", { part: "mark", slot: "icon" });

  // One row, centered, as the button's text is inline and would sit the
  // chevron and the key on the label's baseline
  readonly #button = h(
    "gw-button",
    { part: "button", variant: "neutral" },
    h(
      "span",
      { class: "content", part: "content" },
      this.#label,
      h("slot"),
      h("span", { class: "keys" }, this.#key),
      this.#chevron,
    ),
  );

  constructor() {
    super();
    this.menu = "";
    this.label = "Go to…";
    this.icon = "";
    this.mark = undefined;
    this.keyLabel = "";
    this.appearance = "outlined";
    this.size = "medium";
    this.noChevron = false;
    this.target = undefined;
  }

  /** The menu it opens: `target`, or the element `menu` names. */
  #menu() {
    if (this.target !== undefined) return this.target;

    const root = this.getRootNode();

    const named =
      this.menu !== "" &&
      (root instanceof Document || root instanceof ShadowRoot)
        ? root.getElementById(this.menu)
        : null;

    return named instanceof GwCommandMenu ? named : undefined;
  }

  /** The shortcut to show, from `key-label` or the menu's own. */
  #shortcut() {
    if (this.keyLabel !== "") return this.keyLabel;

    const key = /^mod\+(.+)$/iu
      .exec(this.#menu()?.shortcut.trim() ?? "mod+k")?.[1]
      ?.toUpperCase();

    if (key === undefined) return "";

    return `${apple() ? "⌘" : "Ctrl"} ${key}`;
  }

  protected override create(root: ShadowRoot) {
    this.#chevron.classList.add("chevron");
    this.#button.addEventListener("click", () => this.#menu()?.show());
    root.append(this.#button);
  }

  protected override update() {
    this.#label.textContent = this.label;

    const shortcut = this.#shortcut();

    this.#key.textContent = shortcut;
    this.#key.hidden = shortcut === "";
    this.#chevron.toggleAttribute("hidden", this.noChevron);
    setAttribute(this.#button, "icon", this.mark ? null : this.icon || null);

    if (this.mark) {
      setMark(this.#mark, this.mark, this.label);

      if (!this.#mark.isConnected) this.#button.prepend(this.#mark);
    } else this.#mark.remove();

    setAttribute(this.#button, "appearance", this.appearance);
    setAttribute(this.#button, "size", this.size);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-command-button": GwCommandButton;
  }
}
