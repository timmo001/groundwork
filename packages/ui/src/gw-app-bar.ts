/**
 * `gw-app-bar`: a header pinned to the top, floating once the page scrolls.
 * Docs: https://groundwork.timmo.dev/components/app-bar
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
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
 * the nav moves into a menu opened from a button, which closes on Esc, a
 * click outside or a link. A clear scrim covers the page while it's open, so
 * that click only closes it, and nothing beneath reacts. Raise `menu-below`
 * when the nav and actions need more room.
 * With no nav links there's no menu button, so a bar of only a brand and
 * actions keeps its layout at every width.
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
 *
 * @slot brand - A logo or name linking home.
 * @slot - The nav links.
 * @slot actions - Icon links and buttons at the end.
 *
 * @csspart bar - The bar.
 * @csspart brand - The brand's container.
 * @csspart nav - The nav links' container, the menu panel on narrow screens.
 * @csspart menu - The button that opens the nav menu on narrow screens.
 * @csspart actions - The actions' container.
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
        overflow-clip-margin: calc(
          var(--gw-focus-width) + var(--gw-focus-offset)
        );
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
    document.addEventListener("keydown", this.#onKeydown);
    document.addEventListener("pointerdown", this.#onOutside, true);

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
    document.removeEventListener("keydown", this.#onKeydown);
    document.removeEventListener("pointerdown", this.#onOutside, true);
    super.disconnectedCallback();
  }

  /** Opens or closes the nav menu on narrow screens. */
  toggleMenu(open = !this.menuOpen) {
    if (open === this.menuOpen) return;

    this.menuOpen = open;
    this.dispatchEvent(new Event("toggle"));
  }

  readonly #onScroll = () => {
    if (this.#frame !== 0) return;

    this.#frame = requestAnimationFrame(() => {
      this.#frame = 0;
      this.floating = window.scrollY > 0;
    });
  };

  readonly #onKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && this.menuOpen) {
      this.toggleMenu(false);
      this.#menu.focus();
    }
  };

  readonly #onOutside = (event: PointerEvent) => {
    if (this.menuOpen && !event.composedPath().includes(this)) {
      this.toggleMenu(false);
    }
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

    this.#bar.append(
      // The menu button leads, so a revealed brand opens beside it
      this.#menu,
      h("div", { class: "brand", part: "brand" }, h("slot", { name: "brand" })),
      this.#nav,
      h(
        "div",
        { class: "actions", part: "actions" },
        h("slot", { name: "actions" }),
      ),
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

    if (changed.has("revealAfter") && this.isConnected) this.#watch();

    if (changed.has("menuBelow") && this.#narrow !== undefined) {
      this.#watchWidth();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-app-bar": GwAppBar;
  }
}
