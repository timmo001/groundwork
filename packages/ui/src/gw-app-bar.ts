/**
 * `gw-app-bar`: a header pinned to the top, floating once the page scrolls.
 * Docs: https://groundwork.timmo.dev/components/app-bar
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import { escapeTaken } from "./escape.js";
import { deepActive } from "./focus-trap.js";
import type { GwMenuButton } from "./gw-menu-button.js";
import {
  foldedAttribute,
  moreIcon as moreDots,
  setFolded,
} from "./overflow.js";
import { BackWatch, isNewestLayer, watchLayer } from "./scrim.js";
import {
  base,
  contentWidths,
  createIcon,
  setIconPath,
  targetArea,
} from "./styles.js";

// MDI's menu and close
const menuIcon = "M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z";

const closeIcon =
  "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";

/** How far past its box anything may reach before it counts, in pixels. */
const slack = 1;

/** Whether a press landed on what covers the page around an overlay. */
const onCover = (target: EventTarget | undefined, event: PointerEvent) => {
  // A dialog's backdrop is the dialog, outside its box
  if (target instanceof HTMLDialogElement) {
    const box = target.getBoundingClientRect();

    return (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    );
  }

  return target instanceof Element && target.classList.contains("gw-scrim");
};

interface Span {
  readonly left: number;
  readonly right: number;
}

/**
 * Whether text of `element`'s own runs out of it. A touch area adds to
 * `scrollWidth` too, so the text itself is measured.
 */
function textRunsOut(element: HTMLElement, style: CSSStyleDeclaration) {
  const rect = element.getBoundingClientRect();
  const left = rect.left + Number.parseFloat(style.borderLeftWidth);
  const right = rect.right - Number.parseFloat(style.borderRightWidth);
  const range = document.createRange();

  return [...(element.shadowRoot ?? element).childNodes].some((node) => {
    if (!(node instanceof Text) || node.data.trim() === "") return false;

    range.selectNodeContents(node);

    return [...range.getClientRects()].some(
      (text) => text.left < left - slack || text.right > right + slack,
    );
  });
}

/**
 * Whether `element`, or anything it draws, is clipped or runs past `box`,
 * looking through shadow roots and slots. Folded controls, anything out of the
 * flow and what an ellipsis shortens don't count. Each element looked at is
 * added to `seen`.
 */
function spills(
  element: Element,
  box: Span | undefined,
  seen: Set<Element>,
): boolean {
  if (element.hasAttribute(foldedAttribute)) return false;

  const style = getComputedStyle(element);

  if (
    style.display === "none" ||
    style.position === "absolute" ||
    style.position === "fixed"
  ) {
    return false;
  }

  const slotted =
    element instanceof HTMLSlotElement
      ? element.assignedElements({ flatten: true })
      : [];

  const children =
    slotted.length > 0
      ? slotted
      : [...(element.shadowRoot ?? element).children];

  const within = (next: Span | undefined) =>
    children.some((child) => spills(child, next, seen));

  if (style.display === "contents") return within(box);

  seen.add(element);
  const rect = element.getBoundingClientRect();

  if (
    box !== undefined &&
    style.visibility !== "hidden" &&
    // A negative margin reaches out by design
    (rect.left <
      box.left + Math.min(0, Number.parseFloat(style.marginLeft)) - slack ||
      rect.right >
        box.right - Math.min(0, Number.parseFloat(style.marginRight)) + slack)
  ) {
    return true;
  }

  const clips = style.overflowX !== "visible";

  if (clips && style.textOverflow === "ellipsis") return false;

  // Text of its own that doesn't fit, which no child's box would show
  if (
    element instanceof HTMLElement &&
    element.clientWidth > 0 &&
    element.scrollWidth > element.clientWidth + slack &&
    textRunsOut(element, style)
  ) {
    return true;
  }

  // An auto theme picker tucks its own controls in to whatever room it has
  if (
    element instanceof SVGElement ||
    element.matches('select, gw-theme-picker[layout="auto"]')
  ) {
    return false;
  }

  return within(style.display === "inline" ? box : rect);
}

/** Whether `node` is in `ancestor`, counting what's in shadow roots. */
function holds(ancestor: Node, node: Node) {
  for (
    let at: Node | null = node;
    at !== null;
    at = at instanceof ShadowRoot ? at.host : at.parentNode
  ) {
    if (at === ancestor) return true;
  }

  return false;
}

const triggerOf = (menu: GwMenuButton) => {
  const trigger = menu.shadowRoot?.querySelector(".trigger");

  return trigger instanceof HTMLElement ? trigger : undefined;
};

const sizeOf = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();

  return `${Math.round(width)}x${Math.round(height)}`;
};

/** An action's number in `data-overflow`, or after every number without one. */
const foldPlace = (control: Element) => {
  const place = Number(control.getAttribute("data-overflow"));

  return Number.isInteger(place) && place > 0 ? place : Number.MAX_SAFE_INTEGER;
};

/** The first to fold first: by number from 1, then the rest, the last first. */
const foldOrder = (controls: readonly Element[]) =>
  [...controls].reverse().sort((a, b) => foldPlace(a) - foldPlace(b));

/** The least width each of `elements` is styled with, which a media query may change. */
const leastWidths = (elements: ReadonlySet<Element>) =>
  [...elements].map((element) => getComputedStyle(element).minWidth).join(" ");

/**
 * A site or app header pinned to the top of the page, with a brand, nav
 * links and actions, full width with its content kept to the content width,
 * or to the standard width `size` picks, matching `gw-page`'s. It's transparent at first, then gets a blurred surface and a bottom border
 * once the page scrolls, or once the element
 * `reveal-after` names scrolls out of view, such as a hero. With
 * `reveal-after` the brand stays hidden, taking no room, until then, so a
 * large logo in the hero hands over to the small one in the bar. The nav
 * slides over as it opens.
 *
 * `overlay` lays it over the top of the page rather than taking room, for a
 * page that opens with a hero. Below `menu-below`, 600px wide by default,
 * the nav moves into a menu opened from a button, which closes on Esc, Back
 * (where the browser has `CloseWatcher`, or in Groundwork's Android shell), a
 * click outside or a link. A clear scrim covers the page while it's open, so
 * that click only closes it, and nothing beneath reacts. With another overlay
 * over it, that one closes first. Raise `menu-below`
 * when the nav and actions need more room.
 * With no nav links there's no menu button, so a bar of only a brand and
 * actions keeps its layout at every width.
 *
 * Actions marked `data-overflow` fold into a menu when the row can't hold
 * everything, so it stays one row with nothing clipped: one at a time, only as
 * many as needed. Those with a number, such as `data-overflow="1"`, go first,
 * the lowest first, then those without one; among equals, the last first.
 * The number changes only when they fold: the bar and the menu keep the order
 * they're written in. The brand gives way before any does, so give it a
 * `min-inline-size` to keep more of it. They go into `overflowMenu`, a
 * `gw-menu-button` of yours, or without one, a More button after the actions.
 * It fits again by itself; call `fit()` when something changes size with
 * nothing to show for it.
 *
 * @element gw-app-bar
 * @summary A header pinned to the top, floating once the page scrolls.
 *
 * @attr {string} reveal-after - A CSS selector for the element, such as a hero, to scroll past before the bar floats and the brand shows.
 * @attr {boolean} overlay - Lays the bar over the top of the page instead of taking room.
 * @attr {boolean} floating - Whether it floats. Set by the bar as the page scrolls.
 * @attr {number} menu-below - The viewport width in pixels below which the nav moves into a menu. Defaults to `600`.
 * @attr {boolean} collapsed - Whether the nav is in the menu. Set by the bar from `menu-below`.
 * @attr {boolean} menu-open - Whether the nav menu is open on narrow screens.
 * @attr {string} menu-label - The menu button's accessible name. Defaults to `Menu`.
 * @attr {"narrow"|"default"|"wide"|"full"} size - The standard width its content keeps to, as on `gw-page`. Defaults to `default`.
 * @attr {string} more-label - The More button's accessible name. Defaults to `More`.
 * @attr {string} more-icon - The More button's icon, as SVG path data. Defaults to three dots.
 *
 * @slot brand - A logo or name linking home.
 * @slot - The nav links.
 * @slot actions - Icon links and buttons at the end. One marked `data-overflow` may fold into a menu, and a whole number from 1 in it sets when.
 * @slot end - What stays last and never folds, after the More button.
 *
 * @csspart bar - The bar.
 * @csspart brand - The brand's container.
 * @csspart nav - The nav links' container, the menu panel on narrow screens.
 * @csspart menu - The button that opens the nav menu on narrow screens.
 * @csspart actions - The actions' container.
 * @csspart more - The More button, shown while something is folded and there's no `overflowMenu`.
 * @csspart scrim - The clear layer over the page that takes a click outside the open nav menu.
 *
 * @cssprop --gw-app-bar-height - The bar's least height. Defaults to `3.5rem`.
 * @cssprop --gw-app-bar-menu-size - The nav menu button's size on narrow screens. Defaults to `2.5rem`.
 * @cssprop --gw-target-min - The menu button's least hit area, reaching past its edges where it's smaller. The theme sets it, larger on a touch screen; `0px` turns it off.
 * @cssprop --gw-app-bar-background - The surface once it floats. Defaults to `--gw-color-surface-default` at 82%, solid under reduced transparency.
 * @cssprop --gw-app-bar-border-color - The bottom border once it floats. Defaults to `--gw-color-border-quiet`.
 * @cssprop --gw-app-bar-backdrop - The backdrop filter once it floats. Defaults to `blur(12px) saturate(1.4)`, `none` under reduced transparency.
 * @cssprop --gw-content-width - The content's widest. Defaults to the theme's, 90rem; `size` sets it from `--gw-content-width-narrow` or `--gw-content-width-wide`.
 *
 * @fires {Event} toggle - When the nav menu opens or closes.
 */
export class GwAppBar extends GwElement {
  static override properties = {
    revealAfter: { attribute: "reveal-after" },
    overlay: { type: "boolean", reflect: true },
    floating: { type: "boolean", reflect: true },
    menuOpen: { type: "boolean", attribute: "menu-open", reflect: true },
    menuLabel: { attribute: "menu-label" },
    menuBelow: { type: "number", attribute: "menu-below" },
    collapsed: { type: "boolean", reflect: true },
    size: { reflect: true },
    moreLabel: { attribute: "more-label" },
    moreIcon: { attribute: "more-icon" },
    overflowMenu: { attribute: false },
  } as const;

  static override styles = [
    base,
    contentWidths,
    targetArea(".menu"),
    css`
      :host {
        position: sticky;
        inset-block-start: 0;
        z-index: 50;
        display: block;
      }

      :host([overlay]) {
        position: fixed;
        inset-inline: 0;
      }

      .bar {
        position: relative;
        display: flex;
        gap: var(--gw-space-3);
        align-items: center;
        /* Edge to edge on a phone (viewport-fit=cover), the bar reaches up
           under the status bar and cutout, so they take its surface */
        min-height: calc(
          var(--gw-app-bar-height, 3.5rem) + env(safe-area-inset-top, 0px)
        );
        padding: calc(var(--gw-space-1) + env(safe-area-inset-top, 0px))
          max(
            var(--gw-space-3) + env(safe-area-inset-right, 0px),
            (100% - var(--gw-content-width)) / 2
          )
          var(--gw-space-1)
          max(
            var(--gw-space-3) + env(safe-area-inset-left, 0px),
            (100% - var(--gw-content-width)) / 2
          );
        border-block-end: max(var(--gw-border-width), 1px) solid transparent;
        transition:
          background-color var(--gw-motion-normal) var(--gw-motion-easing),
          border-color var(--gw-motion-normal) var(--gw-motion-easing),
          backdrop-filter var(--gw-motion-normal) var(--gw-motion-easing);
      }

      :host([floating]) .bar,
      :host([menu-open]) .bar {
        background: var(
          --gw-app-bar-background,
          alpha(from var(--gw-color-surface-default) / calc(alpha * 0.82))
        );
        border-color: var(
          --gw-app-bar-border-color,
          var(--gw-color-border-quiet)
        );
        backdrop-filter: var(--gw-app-bar-backdrop, blur(12px) saturate(1.4));
      }

      /* Solid where the system asks for less transparency */
      @media (prefers-reduced-transparency: reduce) {
        :host([floating]) .bar,
        :host([menu-open]) .bar {
          background: var(
            --gw-app-bar-background,
            var(--gw-color-surface-default)
          );
          backdrop-filter: var(--gw-app-bar-backdrop, none);
        }
      }

      /* A one-column grid, so a hidden brand can fold its width to nothing
         and the nav slides over as it opens, rather than leaving a gap. It
         shrinks below its content, so a long brand gives way rather than
         widening the page on a phone */
      .brand {
        display: grid;
        flex: 0 1 auto;
        min-width: 0;
        grid-template-columns: 1fr;
        align-items: center;
        transition:
          grid-template-columns var(--gw-motion-slow) var(--gw-motion-easing),
          margin var(--gw-motion-slow) var(--gw-motion-easing),
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing);
      }

      .brand > slot {
        display: flex;
        align-items: center;
        min-width: 0;
        overflow: clip;
        /* Room for a focus ring. A plain length, as Chrome drops a calc(),
           which the focus width and offset would need adding up */
        overflow-clip-margin: 0.5rem;
      }

      :host([reveal-after]:not([floating])) .brand {
        grid-template-columns: 0fr;
        margin-inline-end: calc(var(--gw-space-3) * -1);
        pointer-events: none;
        visibility: hidden;
        opacity: 0;
        translate: 0 -0.25rem;
        transition:
          grid-template-columns var(--gw-motion-slow) var(--gw-motion-easing),
          margin var(--gw-motion-slow) var(--gw-motion-easing),
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          visibility var(--gw-motion-slow) allow-discrete;
      }

      /* The nav keeps its room; the actions take the rest, which a theme
         picker fills or gives up by moving its controls into its popover.
         They shrink below their content, so a command button's label
         shortens rather than the bar widening the page on a phone */
      .nav {
        display: flex;
        flex: none;
        gap: var(--gw-space-1);
        align-items: center;
        min-width: 0;
      }

      .actions {
        display: flex;
        flex: 1 1 auto;
        gap: var(--gw-space-1);
        align-items: center;
        justify-content: flex-end;
        min-width: 0;
      }

      /* A folded action stays drawn, unseen, out of the flow: what it opens
         may be inside it, as a theme picker's popover is */
      .actions ::slotted([data-gw-folded]) {
        position: absolute;
        inset-block-start: 0;
        inset-inline-start: 0;
        visibility: hidden;
      }

      /* With actions that fold, the brand gives way before anything else,
         down to the least width fit() finds for it, all on one line */
      .folding > .brand {
        flex-shrink: 100000;
        white-space: nowrap;
      }

      .folding > .menu,
      .more {
        flex: none;
      }

      .more[hidden] {
        display: none;
      }

      .menu {
        position: relative;
        display: none;
        place-items: center;
        width: var(--gw-app-bar-menu-size, 2.5rem);
        height: var(--gw-app-bar-menu-size, 2.5rem);
        padding: 0;
        color: var(--gw-color-text-strong);
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-pill);
        transition: background-color var(--gw-motion-fast)
          var(--gw-motion-easing);
      }

      .menu:hover {
        background: var(--gw-color-fill-neutral-hovered);
      }

      .menu:active {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      /* Below menu-below, which sets collapsed, the nav folds into a menu,
         unless there's no nav to fold */
      :host([collapsed]) .bar:not(.no-nav) .menu {
        display: inline-grid;
      }

      .no-nav .nav {
        display: none;
      }

      :host([collapsed]) .nav {
        position: absolute;
        inset-block-start: 100%;
        inset-inline: 0;
        flex-direction: column;
        gap: var(--gw-space-0-5);
        align-items: stretch;
        padding: var(--gw-space-2)
          max(var(--gw-space-3), (100% - var(--gw-content-width)) / 2);
        visibility: hidden;
        background: var(--gw-color-surface-default);
        border-block-end: max(var(--gw-border-width), 1px) solid
          var(--gw-color-border-quiet);
        box-shadow: var(--gw-shadow-m);
        opacity: 0;
        translate: 0 -0.5rem;
        transition:
          opacity var(--gw-motion-fast) var(--gw-motion-easing),
          translate var(--gw-motion-normal) var(--gw-motion-easing),
          visibility var(--gw-motion-normal) allow-discrete;
      }

      /* In the menu a long link wraps rather than widening the page. A
         gw-button reads these, as its text is in its own shadow root */
      :host([collapsed]) .nav ::slotted(*) {
        --_gw-button-white-space: normal;
        --_gw-button-line-height: 1.35;
        --_gw-button-padding-block: var(--gw-space-1);
        min-width: 0;
        overflow-wrap: anywhere;
        white-space: normal;
      }

      :host([collapsed][menu-open]) .nav {
        visibility: visible;
        opacity: 1;
        translate: 0 0;
      }

      /* Under the bar and its open menu, over the page, so a click outside
         only closes the menu */
      .scrim {
        position: fixed;
        inset: 0;
        display: none;
      }

      :host([collapsed][menu-open]) .scrim {
        display: block;
      }
    `,
  ];

  declare revealAfter: string;
  declare overlay: boolean;
  declare floating: boolean;
  declare menuOpen: boolean;
  declare menuLabel: string;
  /** The viewport width in pixels below which the nav moves into a menu. */
  declare menuBelow: number;
  /** Whether the nav is in the menu. Set by the bar from `menuBelow`. */
  declare collapsed: boolean;
  declare size: "narrow" | "default" | "wide" | "full";
  declare moreLabel: string;
  declare moreIcon: string;
  /** Where folded actions go, anywhere on the page, rather than the bar's More. */
  declare overflowMenu: GwMenuButton | null | undefined;

  #narrow: MediaQueryList | undefined;

  readonly #onNarrow = () => {
    this.collapsed = this.#narrow?.matches === true;

    if (!this.collapsed) this.toggleMenu(false);
  };

  readonly #menuIcon = createIcon(menuIcon);

  readonly #menu = h(
    "button",
    { type: "button", class: "menu", part: "menu", "aria-expanded": "false" },
    this.#menuIcon,
  );

  readonly #navSlot = h("slot");

  readonly #nav: HTMLDivElement = h(
    "div",
    { class: "nav", part: "nav" },
    this.#navSlot,
  );

  readonly #bar = h("div", { class: "bar no-nav", part: "bar" });

  readonly #brandSlot = h("slot", { name: "brand" });

  readonly #brand: HTMLDivElement = h(
    "div",
    { class: "brand", part: "brand" },
    this.#brandSlot,
  );

  readonly #actionsSlot = h("slot", { name: "actions" });

  readonly #endSlot = h("slot", { name: "end" });

  readonly #more = h("gw-menu-button", {
    class: "more",
    part: "more",
    appearance: "plain",
    labels: "hide",
    hidden: true,
  });

  readonly #actions: HTMLDivElement = h(
    "div",
    { class: "actions", part: "actions" },
    this.#actionsSlot,
    this.#more,
    this.#endSlot,
  );

  /** The folded actions, in order, and the menu holding them. */
  #folded: readonly Element[] = [];

  #holder: GwMenuButton | undefined;

  /** Each watched element's size at the last fit. */
  #sizes = new Map<Element, string>();

  /** The bar's width at the last fit. */
  #width = 0;

  /**
   * The brand's least width, with what it asked for, the text size and its
   * content's own least widths when it was found, and the elements looked at
   * to find it.
   */
  #kept:
    | {
        readonly floor: number;
        readonly wide: number;
        readonly text: string;
        readonly least: string;
        readonly seen: ReadonlySet<Element>;
      }
    | undefined;

  #observeFrame = 0;

  readonly #resize = new ResizeObserver((entries) => {
    const changed = entries
      .map(({ target }) => target)
      .filter((target) => this.#sizes.get(target) !== sizeOf(target));

    if (changed.length === 0) return;

    // At the same width, something in the brand changed size of its own
    if (
      this.getBoundingClientRect().width === this.#width &&
      changed.some((target) => this.#inBrand(target))
    ) {
      this.#kept = undefined;
    }

    this.#fit();
  });

  readonly #mutations = new MutationObserver((records) => {
    this.#notice(records);
    this.#fit();
  });

  readonly #refit = () => this.fit();

  #observer: IntersectionObserver | undefined;

  #frame = 0;

  constructor() {
    super();
    this.revealAfter = "";
    this.overlay = false;
    this.floating = false;
    this.menuOpen = false;
    this.menuLabel = "Menu";
    this.menuBelow = 600;
    this.collapsed = false;
    this.size = "default";
    this.moreLabel = "More";
    this.moreIcon = moreDots;
  }

  /** Follows the viewport across `menuBelow`, setting `collapsed`. */
  #watchWidth() {
    this.#narrow?.removeEventListener("change", this.#onNarrow);
    const below = Number(this.menuBelow);

    this.#narrow = window.matchMedia(
      `(max-width: ${(Number.isFinite(below) ? below : 600) - 0.02}px)`,
    );
    this.#narrow.addEventListener("change", this.#onNarrow);
    this.#onNarrow();
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#watchWidth();
    // On itself first, so a sheet around it doesn't take an Esc for its menu
    this.addEventListener("keydown", this.#onKeydown);
    document.addEventListener("keydown", this.#onKeydown);
    document.addEventListener("pointerdown", this.#onOutside, true);
    document.fonts.addEventListener("loadingdone", this.#refit);
    void document.fonts.ready.then(this.#refit);
    this.#watchMenu();
    this.fit();

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => this.#watch(), {
        once: true,
      });
    } else {
      this.#watch();
    }
  }

  override disconnectedCallback() {
    this.#unwatch();
    this.#narrow?.removeEventListener("change", this.#onNarrow);
    this.#narrow = undefined;
    this.removeEventListener("keydown", this.#onKeydown);
    document.removeEventListener("keydown", this.#onKeydown);
    document.removeEventListener("pointerdown", this.#onOutside, true);
    document.fonts.removeEventListener("loadingdone", this.#refit);
    this.#mutations.disconnect();
    this.#resize.disconnect();
    cancelAnimationFrame(this.#observeFrame);

    // The app's menu may outlive the bar
    if (this.#holder !== undefined) this.#holder.overflow = [];

    this.#holder = undefined;
    this.#fold([], undefined);
    this.#folded = [];
    this.#watchMenu();
    super.disconnectedCallback();
  }

  /** Opens or closes the nav menu on narrow screens. */
  toggleMenu(open = !this.menuOpen) {
    if (open === this.menuOpen) return;

    this.menuOpen = open;
    // Before `toggle`, so an overlay its listener opens is over the menu
    this.#watchMenu();
    this.dispatchEvent(new Event("toggle"));
  }

  /** Whether the nav menu shows, so a close can be for it. */
  get #menuShown() {
    return this.isConnected && this.menuOpen && this.collapsed;
  }

  readonly #back = new BackWatch(() => this.#menuShown);

  #menuWatched = false;

  /** Takes Back and the shell's close request while the nav menu shows. */
  #watchMenu() {
    if (this.#menuShown === this.#menuWatched) return;

    this.#menuWatched = this.#menuShown;

    if (!this.#menuWatched) {
      this.#back.stop();

      return;
    }

    this.#back.start();
    watchLayer(
      this,
      () => this.#menuShown,
      () => {
        this.toggleMenu(false);
        this.#menu.focus();
      },
    );
  }

  /** The actions that may fold, other than the menu they'd fold into. */
  #marked() {
    return this.#actionsSlot
      .assignedElements()
      .filter(
        (control) =>
          control.hasAttribute("data-overflow") &&
          control !== this.overflowMenu,
      );
  }

  /** The app's menu while it can be used. */
  #appMenu() {
    const menu = this.overflowMenu;

    return menu?.isConnected && menu.checkVisibility() ? menu : undefined;
  }

  /** Hides `controls` behind the app's menu, or More without one. */
  #fold(controls: readonly Element[], menu: GwMenuButton | undefined) {
    for (const control of new Set([...this.#marked(), ...this.#folded])) {
      setFolded(
        control,
        controls.includes(control)
          ? () => triggerOf(this.#appMenu() ?? this.#more)
          : undefined,
      );
    }

    this.#more.hidden = menu !== undefined || controls.length === 0;
  }

  /** Puts the folded controls in `menu`, taking them out of any other. */
  #hand(menu: GwMenuButton, controls: readonly Element[]) {
    if (this.#holder !== undefined && this.#holder !== menu) {
      this.#holder.overflow = [];
    }

    this.#holder = menu;

    const held = menu.overflow;

    if (
      held?.length !== controls.length ||
      controls.some((control, index) => held[index] !== control)
    ) {
      menu.overflow = controls;
    }
  }

  /** Whether `node` is in the brand's content, through shadow roots. */
  #inBrand(node: Node) {
    return this.#brandSlot
      .assignedElements({ flatten: true })
      .some((element) => holds(element, node));
  }

  /** Drops the kept brand width if `records` may have changed it. */
  #notice(records: readonly MutationRecord[]) {
    if (
      records.some(({ target }) => target === this || this.#inBrand(target))
    ) {
      this.#kept = undefined;
    }
  }

  /**
   * The least width the brand can have with nothing in it clipped. Finding it
   * takes many layouts, so it's kept while the brand asks for the same width
   * in the same text size, and nothing in it is seen to change.
   */
  #brandFloor(seen: Set<Element>) {
    const brand = this.#brand;

    brand.style.flex = "none";
    brand.style.width = "max-content";

    const wide = brand.getBoundingClientRect().width;

    const text = [document.documentElement, brand]
      .map((element) => getComputedStyle(element).fontSize)
      .join(" ");

    if (
      this.#kept === undefined ||
      this.#kept.text !== text ||
      Math.abs(this.#kept.wide - wide) >= 0.5 ||
      this.#kept.least !== leastWidths(this.#kept.seen)
    ) {
      const walked = new Set<Element>();
      const floor = this.#leastWidth(wide, walked);

      this.#kept = {
        floor,
        wide,
        text,
        least: leastWidths(walked),
        seen: walked,
      };
    }

    brand.style.flex = "";
    brand.style.width = "";

    for (const element of this.#kept.seen) seen.add(element);

    return this.#kept.floor;
  }

  /** Narrows the brand from `wide` to the last width that clips nothing. */
  #leastWidth(wide: number, seen: Set<Element>) {
    const brand = this.#brand;
    let most = wide;
    let least = 0;

    // Clipped even with all the room it asks for: no narrower will help
    if (spills(brand, undefined, seen)) least = most;

    while (most - least > 0.5) {
      const width = (least + most) / 2;

      brand.style.width = `${width}px`;

      if (spills(brand, undefined, seen)) least = width;
      else most = width;
    }

    return most;
  }

  /** Whether anything in the row is clipped or runs past its box. */
  #crowded(seen: Set<Element>) {
    const bar = this.#bar.getBoundingClientRect();
    const style = getComputedStyle(this.#bar);

    const box = {
      left: bar.left + Number.parseFloat(style.paddingLeft),
      right: bar.right - Number.parseFloat(style.paddingRight),
    };

    return [this.#menu, this.#brand, this.#nav, this.#actions].some((part) =>
      spills(part, box, seen),
    );
  }

  /**
   * Folds as few of the `data-overflow` actions as leave nothing in the bar
   * clipped. The bar does this as it, its text or its content changes; call it
   * when something inside an element of yours changes size in a way the bar
   * can't see.
   */
  fit() {
    this.#kept = undefined;
    this.#fit();
  }

  /** Fits from what's folded now, so a step that changes nothing is cheap. */
  #fit() {
    if (!this.isConnected) return;

    this.#notice(this.#mutations.takeRecords());
    this.#mutations.disconnect();
    this.#resize.disconnect();
    cancelAnimationFrame(this.#observeFrame);

    const marked = this.#marked();

    // Watching for one to be marked is all it takes until then
    this.#mutations.observe(this, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-overflow"],
    });

    if (marked.length === 0 && this.#folded.length === 0) {
      this.#bar.classList.remove("folding");
      this.#brand.style.minWidth = "";

      return;
    }

    // A revealing brand is measured once it's there
    if (
      this.#brand
        .getAnimations()
        .some((animation) => animation instanceof CSSTransition)
    ) {
      return;
    }

    const active = deepActive();
    const focused = active instanceof HTMLElement ? active : undefined;
    const inMore = focused !== undefined && holds(this.#more, focused);
    const menu = this.#appMenu();
    const seen = new Set<Element>();

    this.#bar.classList.toggle("folding", marked.length > 0);
    this.#brand.style.minWidth = "";

    const showing = marked.filter(
      (control) => getComputedStyle(control).display !== "none",
    );

    const folded = this.#leastFolded(showing, menu, seen);
    const before = this.#folded;

    this.#folded = folded;
    this.#hand(menu ?? this.#more, folded);

    if (this.#more.hidden) this.#more.close();

    if (
      focused !== undefined &&
      folded.some((control) => holds(control, focused)) &&
      getComputedStyle(focused).visibility === "hidden"
    ) {
      triggerOf(menu ?? this.#more)?.focus();
    } else if (inMore && this.#more.hidden) {
      for (const control of before) {
        if (!(control instanceof HTMLElement)) continue;

        control.focus();

        const now = deepActive();

        if (now !== null && holds(control, now)) break;
      }
    } else if (focused !== undefined && deepActive() !== focused) {
      focused.focus({ preventScroll: true });
    }

    this.#follow(new Set([this, ...marked, ...seen]));
  }

  /**
   * Folds the fewest of `showing`, in their fold order, that leave nothing
   * clipped, and returns them as written. It starts from as many as are folded
   * now.
   */
  #leastFolded(
    showing: readonly Element[],
    menu: GwMenuButton | undefined,
    seen: Set<Element>,
  ) {
    const order = foldOrder(showing);

    const first = (count: number) => {
      const folding = new Set(order.slice(0, count));

      return showing.filter((control) => folding.has(control));
    };

    const fold = (count: number) => this.#fold(first(count), menu);
    let count = Math.min(this.#folded.length, showing.length);

    if (showing.length === 0) {
      fold(0);

      return [];
    }

    this.#brand.style.minWidth = `${this.#brandFloor(seen)}px`;
    fold(count);

    let crowded = this.#crowded(seen);

    if (crowded) {
      while (crowded && count < showing.length) {
        fold(++count);
        crowded = this.#crowded(seen);
      }
    } else {
      while (count > 0) {
        fold(count - 1);

        if (this.#crowded(seen)) {
          fold(count);
          break;
        }

        count--;
      }
    }

    // More takes room of its own, so with none folded it may all fit where
    // folding a few doesn't, if those few are narrower than More
    if (menu === undefined && (crowded || count > 1)) {
      const width = (element: Element) => element.getBoundingClientRect().width;

      const freed = first(crowded ? count : count - 1).reduce(
        (sum, one) => sum + width(one),
        0,
      );

      if (freed < width(this.#more)) {
        fold(0);

        if (this.#crowded(seen)) fold(count);
        else return [];
      }
    }

    // Nothing left to fold, so the brand gives way further after all
    if (crowded) this.#brand.style.minWidth = "";

    return first(count);
  }

  /**
   * Watches what was measured for changes. Sizes are watched from the next
   * frame, so this fit's own changes can't loop the `ResizeObserver`.
   */
  #follow(elements: ReadonlySet<Element>) {
    // This fit's own changes
    this.#mutations.takeRecords();

    for (const element of elements) {
      const root = element === this ? this : element.shadowRoot;

      if (root !== null) {
        this.#mutations.observe(root, {
          subtree: true,
          childList: true,
          attributes: true,
          characterData: true,
        });
      }
    }

    this.#sizes = new Map(
      [...elements].map((element) => [element, sizeOf(element)]),
    );
    this.#width = this.getBoundingClientRect().width;
    this.#observeFrame = requestAnimationFrame(() => {
      for (const element of this.#sizes.keys()) this.#resize.observe(element);
    });
  }

  readonly #onScroll = () => {
    if (this.#frame !== 0) return;

    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.floating = window.scrollY > 0;
    });
  };

  readonly #onKeydown = (event: KeyboardEvent) => {
    // One something inside has handled, such as a field in the menu, is its
    if (event.key !== "Escape" || event.defaultPrevented || !this.menuOpen) {
      return;
    }

    // One over the menu, such as a popover opened beside it, takes it first
    if (this.#menuShown && !isNewestLayer(this)) return;

    if (event.currentTarget === this) {
      // It closes a dialog or popover open in the bar first, not the menu
      if (escapeTaken(event, this)) return;
    } else if (event.composedPath().includes(this)) {
      // Left to something in the bar on its way here
      return;
    }

    // Closing the menu is all this press does, so the browser makes no close
    // request of it, which would close what's under the menu too
    event.preventDefault();
    this.toggleMenu(false);
    this.#menu.focus();
  };

  readonly #onOutside = (event: PointerEvent) => {
    const path = event.composedPath();

    if (!this.menuOpen || path.includes(this)) return;

    if (this.#menuShown) {
      // With one over the menu, the press is that one's, in it or on its cover
      if (!isNewestLayer(this)) return;

      // A cover here is over something under the menu, which the press is not
      // for
      if (onCover(path[0], event)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    this.toggleMenu(false);
  };

  #unwatch() {
    this.#observer?.disconnect();
    this.#observer = undefined;
    window.removeEventListener("scroll", this.#onScroll);
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  /** Floats past the `reveal-after` element, or once the page scrolls without one. */
  #watch() {
    this.#unwatch();

    const target = this.revealAfter
      ? document.querySelector(this.revealAfter)
      : null;

    if (target === null) {
      window.addEventListener("scroll", this.#onScroll, { passive: true });
      this.floating = window.scrollY > 0;

      return;
    }

    // The bar floats once the target's bottom passes under the bar
    this.#observer = new IntersectionObserver(
      ([entry]) => {
        if (entry !== undefined) this.floating = !entry.isIntersecting;
      },
      { rootMargin: `-${this.offsetHeight}px 0px 0px 0px` },
    );
    this.#observer.observe(target);
  }

  protected override create(root: ShadowRoot) {
    this.#menu.addEventListener("click", () => {
      this.toggleMenu();
    });
    // A link picked from the menu closes it
    this.#nav.addEventListener("click", (event) => {
      if (
        event.composedPath().some((node) => node instanceof HTMLAnchorElement)
      ) {
        this.toggleMenu(false);
      }
    });

    // Without nav links there's nothing to fold, so no menu button
    this.#navSlot.addEventListener("slotchange", () => {
      queueMicrotask(this.#refit);
      this.#bar.classList.toggle(
        "no-nav",
        this.#navSlot
          .assignedNodes()
          .every(
            (node) =>
              node.nodeType === Node.TEXT_NODE &&
              node.textContent?.trim() === "",
          ),
      );
    });

    for (const slot of [this.#brandSlot, this.#actionsSlot, this.#endSlot]) {
      slot.addEventListener("slotchange", this.#refit);
    }

    // Measured once a revealing brand is all the way in or out
    for (const type of ["transitionend", "transitioncancel"] as const) {
      this.#brand.addEventListener(type, (event) => {
        if (event.target === this.#brand) this.fit();
      });
    }

    this.#bar.append(
      // The menu button leads, so a revealed brand opens beside it
      this.#menu,
      this.#brand,
      this.#nav,
      this.#actions,
    );

    const scrim = h("div", {
      class: "scrim",
      part: "scrim",
      "aria-hidden": "true",
    });

    scrim.addEventListener("pointerdown", (event) => event.preventDefault());
    scrim.addEventListener("click", () => this.toggleMenu(false));
    root.append(scrim, this.#bar);
  }

  protected override update(changed: ReadonlySet<string>) {
    setAttribute(this.#menu, "aria-label", this.menuLabel);
    setAttribute(this.#menu, "aria-expanded", this.menuOpen ? "true" : "false");
    setIconPath(this.#menuIcon, this.menuOpen ? closeIcon : menuIcon);
    this.#more.setAttribute("label", this.moreLabel);
    this.#more.setAttribute("icon", this.moreIcon);

    if (changed.has("menuOpen") || changed.has("collapsed")) this.#watchMenu();

    if (changed.has("revealAfter") && this.isConnected) this.#watch();

    if (changed.has("menuBelow") && this.#narrow !== undefined) {
      this.#watchWidth();
    }

    this.fit();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-app-bar": GwAppBar;
  }
}
