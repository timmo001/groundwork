/**
 * `gw-card`: a surface for one group of content.
 * Docs: https://groundwork.timmo.dev/components/card
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import { followLink } from "./follow.js";
import type {} from "./gw-skeleton.js";
import { animateHeight, fadeIn } from "./motion.js";
import { base, createIcon, setIconPath } from "./styles.js";

/**
 * A surface for one group of content, with an optional heading and actions.
 * With `href` the whole card is a link: its `heading` carries the focusable
 * link (or the card's own stretch overlay when there is no heading), and a
 * click anywhere else on it that isn't on a control follows that. While
 * `loading`, lines of skeleton stand in for the content, and for the heading
 * until it's known. The card glides to its new height and the content fades
 * in once it's loaded. Give a card with `href` and actions a `heading`, or its
 * actions don't show.
 *
 * For a link the page's HTML has to carry, such as one with a `target` or
 * `rel`, put an `<a>` in the `heading` slot instead of `href`. A click
 * anywhere on the card that isn't on another control follows it, with Ctrl,
 * Cmd, Shift or the middle button opening it as they would, the card
 * shows the link's hover and focus, and the link stays a real one in the
 * page, so the rest of the card's content stays plain text.
 *
 * @element gw-card
 * @summary A surface for one group of content, or a link to more.
 *
 * @attr {string} heading - The card's heading.
 * @attr {string} description - A line under the heading.
 * @attr {string} icon - SVG path data for an icon before the heading, such as on a card that links to a section.
 * @attr {number} level - The heading's level for assistive tech, 2 by default. Use 3 for a card under a section heading.
 * @attr {string} href - Makes the whole card a link to this address.
 * @attr {boolean} title-link - Makes only the heading the link, from `href` or an `<a>` in the `heading` slot, so the rest of the card stays plain.
 * @attr {boolean} flush - Drops the padding, for content that runs to the edges.
 * @attr {boolean} loading - Shows skeleton lines for the content and any unknown heading.
 * @attr {number} lines - How many skeleton lines while loading. Defaults to 3.
 *
 * @slot - The content.
 * @slot heading - The heading, in place of `heading`. An `<a>` here makes the whole card follow it.
 * @slot actions - Buttons beside the heading.
 * @slot footer - Content under a divider at the bottom, such as a control for the whole card.
 *
 * @csspart card - The card's surface.
 * @csspart header - The row with the heading and actions.
 * @csspart heading - The heading.
 * @csspart icon - The icon `icon` sets.
 * @csspart description - The line under the heading.
 * @csspart body - The content.
 * @csspart footer - The area under the divider.
 *
 * @cssprop --gw-card-padding - The space inside the card. Defaults to `--gw-space-4`.
 * @cssprop --gw-card-gap - The space between the header, content and footer. Defaults to `--gw-space-3`.
 * @cssprop --gw-card-background - The surface. Defaults to `--gw-color-surface-raised`.
 * @cssprop --gw-card-border-color - The border and footer divider. Defaults to `--gw-color-border-normal`.
 * @cssprop --gw-card-radius - The corners. Defaults to `--gw-radius-panel`.
 * @cssprop --gw-card-shadow - The shadow. Defaults to `--gw-shadow-s`.
 */
export class GwCard extends GwElement {
  static override properties = {
    heading: {},
    description: {},
    icon: {},
    level: { type: "number" },
    href: {},
    titleLink: { attribute: "title-link", type: "boolean", reflect: true },
    flush: { type: "boolean", reflect: true },
    loading: { type: "boolean", reflect: true },
    lines: { type: "number" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
      }

      .card {
        display: flex;
        flex-direction: column;
        gap: var(--gw-card-gap, var(--gw-space-3));
        height: 100%;
        padding: var(--gw-card-padding, var(--gw-space-4));
        color: inherit;
        text-decoration: none;
        background: var(--gw-card-background, var(--gw-color-surface-raised));
        border: var(--gw-border-width) solid
          var(--gw-card-border-color, var(--gw-color-border-normal));
        border-radius: var(--gw-card-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-card-shadow, var(--gw-shadow-s));
      }

      :host([flush]) .card {
        padding: 0;
        overflow: hidden;
      }

      /* A card following its own href or a link in its heading slot */
      .card.linked {
        position: relative;
        z-index: 0;
        cursor: pointer;
        transition: border-color var(--gw-motion-fast) var(--gw-motion-easing);
      }

      .card.linked:hover,
      .card.linked:active {
        border-color: var(--gw-color-border-accent);
      }

      .card.linked:active {
        transition-duration: var(--gw-motion-instant);
      }

      /* Covers the card behind its content without wrapping its slots, so
         slotted links and buttons keep html's tap highlight */
      .stretch {
        position: absolute;
        inset: 0;
        z-index: -1;
        border-radius: inherit;
        outline: none;
        -webkit-tap-highlight-color: var(--gw-tap-highlight-color, transparent);
      }

      .stretch[hidden] {
        display: none;
      }

      .card.focused {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      ::slotted([slot="heading"]) {
        font: inherit;
        color: inherit;
      }

      ::slotted(a[slot="heading"]) {
        text-decoration: none;
        outline: none;
      }

      /* With title-link, only the heading is the link */
      .title a {
        color: inherit;
        text-decoration: none;
        border-radius: var(--gw-radius-chip);
      }

      /* A heading that carries a whole card's link, which the card draws
         the hover, press and focus for */
      :host(:not([title-link])) .title a {
        outline: none;
      }

      :host(:not([title-link])) .title a[href] {
        -webkit-tap-highlight-color: var(--gw-tap-highlight-color, transparent);
      }

      :host([title-link]) .title a[href]:hover,
      :host([title-link]) ::slotted(a[slot="heading"]:hover) {
        color: var(--gw-color-accent);
        text-decoration: underline;
      }

      :host([title-link]) .title a[href]:focus-visible,
      :host([title-link]) ::slotted(a[slot="heading"]:focus-visible) {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: var(--gw-focus-offset);
      }

      header {
        display: flex;
        gap: var(--gw-space-2);
        align-items: center;
      }

      header > .icon {
        flex-shrink: 0;
        margin-inline-end: var(--gw-space-1);
        color: var(--gw-color-accent);
      }

      .titles {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: var(--gw-space-0-5);
        min-width: 0;
      }

      .title {
        margin: 0;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-wrap: balance;
      }

      .description {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      /* The divider runs to the card's edges */
      footer:not([hidden]) {
        display: flex;
        flex-direction: column;
        gap: inherit;
        margin-inline: calc(-1 * var(--gw-card-padding, var(--gw-space-4)));
        padding: var(--gw-space-3) var(--gw-card-padding, var(--gw-space-4)) 0;
        border-top: var(--gw-border-width) solid
          var(--gw-card-border-color, var(--gw-color-border-normal));
      }

      :host([flush]) footer:not([hidden]) {
        margin-inline: 0;
        padding-bottom: var(--gw-space-3);
      }

      .body:not([hidden]) {
        display: flex;
        flex-direction: column;
        gap: inherit;
      }
    `,
  ];

  declare heading: string;
  declare description: string;
  /** SVG path data for an icon before the heading. */
  declare icon: string;
  /** The heading's level for assistive tech. */
  declare level: number;
  declare href: string;
  /** Makes only the heading the link, rather than the whole card. */
  declare titleLink: boolean;
  declare flush: boolean;
  declare loading: boolean;
  /** How many lines of skeleton stand in for the content while loading. */
  declare lines: number;

  readonly #title = h("span");

  // The heading's link when there's an href; without one it's plain text
  readonly #titleAnchor = h("a", {}, this.#title);

  readonly #titleSkeleton = h("gw-skeleton-text");

  readonly #headingSlot = h("slot", { name: "heading" });

  readonly #heading = h(
    "div",
    { class: "title", part: "heading", role: "heading", "aria-level": "2" },
    this.#titleAnchor,
    this.#headingSlot,
    this.#titleSkeleton,
  );

  readonly #description = h("span", {
    class: "description",
    part: "description",
  });

  readonly #icon = createIcon("", { part: "icon" });

  readonly #actionsSlot = h("slot", { name: "actions" });

  readonly #header: HTMLElement = h(
    "header",
    { id: "header", part: "header" },
    this.#icon,
    h("div", { class: "titles" }, this.#heading, this.#description),
    this.#actionsSlot,
  );

  readonly #footerSlot = h("slot", { name: "footer" });

  readonly #footer: HTMLElement = h(
    "footer",
    { id: "footer", part: "footer", hidden: "" },
    this.#footerSlot,
  );

  readonly #skeleton = h("gw-skeleton-lines");

  readonly #bodySlot = h("slot");

  #empty = true;

  readonly #body: HTMLDivElement = h(
    "div",
    { id: "body", class: "body", part: "body" },
    this.#bodySlot,
  );

  readonly #stretch: HTMLAnchorElement = h("a", {
    class: "stretch",
    hidden: "",
  });

  readonly #card: HTMLElement = h("section", { class: "card", part: "card" });

  #wasLoading = false;

  #rendered = false;

  constructor() {
    super();
    this.heading = "";
    this.description = "";
    this.icon = "";
    this.level = 2;
    this.href = "";
    this.titleLink = false;
    this.flush = false;
    this.loading = false;
    this.lines = 3;

    // A click on the card, but not on another control in it, follows the
    // link in the heading slot, keeping the keys and the middle button that
    // open it in a new tab
    const follow = (event: MouseEvent) => {
      const link = this.#link();

      if (link === null || this.loading || this.titleLink) return;

      if (event.type === "auxclick" && event.button !== 1) return;

      const path = event.composedPath();
      const own = path.slice(0, path.indexOf(this));

      // Its own link is followed by the browser, and a press on an overlay
      // opened from the card only closes it
      if (
        own.some(
          (node) =>
            node instanceof HTMLElement &&
            node.matches(
              "a[href], button, input, select, textarea, label, dialog, [popover], [tabindex], gw-button",
            ),
        )
      ) {
        return;
      }

      // Selecting text in the card shouldn't open the link
      if (getSelection()?.toString()) return;

      followLink(link, event);
    };

    this.addEventListener("click", follow);
    this.addEventListener("auxclick", follow);

    const focus = () => {
      this.#card.classList.toggle(
        "focused",
        !this.titleLink && this.#link()?.matches(":focus-visible") === true,
      );
    };

    this.addEventListener("focusin", focus);
    this.addEventListener("focusout", focus);

    this.#headingSlot.addEventListener("slotchange", () => {
      this.requestUpdate("heading");
    });

    this.#actionsSlot.addEventListener("slotchange", () => {
      this.requestUpdate("heading");
    });

    this.#footerSlot.addEventListener("slotchange", () => {
      this.#footer.hidden =
        this.#footerSlot.assignedNodes({ flatten: true }).length === 0;
      this.requestUpdate("heading");
    });

    // A card with only a header, such as a link to a section, has no body gap
    this.#bodySlot.addEventListener("slotchange", () => {
      this.#empty = this.#bodySlot
        .assignedNodes({ flatten: true })
        .every(
          (node) =>
            node.nodeType === Node.TEXT_NODE && !node.textContent?.trim(),
        );
      this.requestUpdate("loading");
    });
  }

  /** The `<a>` in the heading slot, or holding it, when there is one. */
  #slottedLink(): HTMLAnchorElement | null {
    const heading = this.querySelector(":scope > [slot='heading']");

    if (heading instanceof HTMLAnchorElement) return heading;

    return heading?.querySelector("a") ?? null;
  }

  /**
   * The link a click anywhere on the card follows: the slotted one, the
   * heading's own, or the stretch overlay when there is no heading.
   */
  #link(): HTMLAnchorElement | null {
    const slotted = this.#slottedLink();

    if (slotted !== null) return slotted;

    if (this.titleLink) return null;

    if (this.#titleAnchor.hasAttribute("href")) return this.#titleAnchor;

    return this.#stretch.hasAttribute("href") ? this.#stretch : null;
  }

  protected override create(root: ShadowRoot) {
    this.#card.append(
      this.#stretch,
      this.#header,
      this.#skeleton,
      this.#body,
      this.#footer,
    );
    root.append(this.#card);
  }

  protected override update(changed: ReadonlySet<string>) {
    const animate =
      changed.has("loading") &&
      this.#rendered &&
      this.#wasLoading !== this.loading;

    const before = animate ? this.offsetHeight : 0;

    const hasActions =
      this.#actionsSlot.assignedElements({ flatten: true }).length > 0;

    const slotted = this.querySelector(":scope > [slot='heading']") !== null;
    const slottedLink = this.#slottedLink();
    const hasTitle = this.heading !== "";

    const titleHref =
      Boolean(this.href) &&
      slottedLink === null &&
      (hasTitle || this.titleLink);

    const stretchHref =
      Boolean(this.href) && !this.titleLink && slottedLink === null;

    const stretchFocus = stretchHref && !titleHref;
    const linked = !this.titleLink && (slottedLink !== null || stretchHref);

    setAttribute(this.#titleAnchor, "href", titleHref ? this.href : null);
    setAttribute(this.#stretch, "href", stretchHref ? this.href : null);
    setAttribute(
      this.#stretch,
      "tabindex",
      stretchHref && !stretchFocus ? "-1" : null,
    );
    setAttribute(this.#stretch, "aria-hidden", stretchFocus ? null : "true");
    this.#stretch.hidden = !linked;
    // A card whose own overlay is its only link shows no actions
    this.#actionsSlot.hidden = stretchFocus;

    setAttribute(this.#card, "aria-busy", this.loading ? "true" : null);

    this.#card.classList.toggle("linked", linked);
    this.#title.textContent = this.heading;
    this.#heading.setAttribute("aria-level", String(this.level || 2));
    this.#description.textContent = this.description;
    this.#description.hidden = !this.description;
    setIconPath(this.#icon, this.icon);
    this.#icon.toggleAttribute("hidden", !this.icon);
    this.#titleSkeleton.hidden =
      this.heading !== "" || slotted || !this.loading;
    this.#header.hidden =
      !this.heading &&
      !this.description &&
      !this.icon &&
      !slotted &&
      !(hasActions && !stretchFocus) &&
      !this.loading;
    this.#heading.hidden = !this.heading && !slotted && !this.loading;
    this.#skeleton.lines = this.lines;
    this.#skeleton.hidden = !this.loading;
    this.#body.hidden = this.loading || this.#empty;

    const labelledBy = stretchFocus
      ? [
          !this.#header.hidden && "header",
          !this.#body.hidden && "body",
          !this.#footer.hidden && "footer",
        ]
          .filter((id): id is string => Boolean(id))
          .join(" ") || null
      : null;

    setAttribute(this.#stretch, "aria-labelledby", labelledBy);

    if (animate) {
      animateHeight(this, before);

      if (!this.loading) fadeIn(this.#body);
    }

    this.#wasLoading = this.loading;
    this.#rendered = true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-card": GwCard;
  }
}
