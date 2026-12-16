/**
 * The small scrollbars `themes.css` gives the page, as a sheet for shadow
 * roots, which the page's rules can't reach, and the scroll tracking that
 * squares the window's thumb and each shadow root scroller's off at their
 * ends.
 *
 * @module
 */

/**
 * The scrollbars inside a shadow root, which the page's rules can't reach: a
 * rounded thumb on a clear track with no arrow buttons, squaring off at the
 * ends of its track, as the page's are, but thinner and fainter until it's
 * hovered, so a menu's, list's or table's scrollbar keeps out of the way of
 * what it scrolls. Every `gw-` element adopts it; add it to an app's own
 * components' styles to match, and call `followScrollEdges` with the shadow
 * root for the square ends.
 *
 * Each element restyles its own through `--gw-<element>-scrollbar-size`,
 * `-radius`, `-thumb`, `-thumb-hovered` and `-track`, such as
 * `--gw-table-scrollbar-radius: 0` (`scrollbarHooks` maps them). Unset, they
 * fall back to `--gw-scrollbar-inner-*` for every element's, then the page's
 * `--gw-scrollbar-size`, `--gw-scrollbar-thumb` and `--gw-scrollbar-track`.
 * It's in the components layer, `componentsLayer` in `element.ts`, which
 * imports this module, so the name is written out here.
 */
export const scrollbars = new CSSStyleSheet();

/** One of the scrollbar's hooks: the element's own, every element's, then the page's. */
const hook = (name: string, page: string) =>
  `var(--_gw-scrollbar-${name}, var(--gw-scrollbar-inner-${name}, ${page}))`;

const size = hook("size", "var(--gw-scrollbar-size, 0.25rem)");

const radius = hook("radius", size);

const track = hook("track", "var(--gw-scrollbar-track, transparent)");

const thumb = (name: string, strength: number) =>
  hook(
    name,
    `var(--gw-scrollbar-thumb, alpha(from var(--gw-color-text-secondary, currentColor) / calc(alpha * ${strength / 100})))`,
  );

/**
 * The scrollbar's resolved values as CSS, for an element that draws its own
 * thumb, such as a contained `gw-table`, so it takes the same hooks.
 */
export const scrollbarValues = {
  size,
  radius,
  thumb: thumb("thumb", 25),
  thumbHovered: thumb("thumb-hovered", 60),
} as const;

const scrollbarParts = [
  "size",
  "radius",
  "thumb",
  "thumb-hovered",
  "track",
] as const;

const hookSheets = new Map<string, CSSStyleSheet>();

/**
 * The sheet that gives an element its own scrollbar hooks,
 * `--gw-<element>-scrollbar-*`, named from its tag without the `gw-`, so a
 * menu's scrollbar can differ from a table's. Each is set on the host, where
 * an unset hook leaves its scrollbars to the shared ones rather than taking
 * the enclosing element's. `GwElement` adopts it beside `scrollbars`.
 */
export const scrollbarHooks = (tag: string) => {
  const name = tag.replace(/^gw-/, "");
  const kept = hookSheets.get(name);

  if (kept !== undefined) return kept;

  const sheet = new CSSStyleSheet();

  sheet.replaceSync(`@layer groundwork.components {
  :host {
${scrollbarParts.map((part) => `    --_gw-scrollbar-${part}: var(--gw-${name}-scrollbar-${part});`).join("\n")}
  }
}`);
  hookSheets.set(name, sheet);

  return sheet;
};

scrollbars.replaceSync(`@layer groundwork.components {
  @supports not selector(::-webkit-scrollbar) {
    * {
      scrollbar-width: thin;
      scrollbar-color: ${thumb("thumb", 25)} ${track};
    }
  }

  /* At rest, against the start; followScrollEdges sets a scroller's own as
     it scrolls, and this keeps a scroller inside it from taking them */
  * {
    --gw-scrollbar-top: 0;
    --gw-scrollbar-bottom: 1;
    --gw-scrollbar-left: 0;
    --gw-scrollbar-right: 1;
  }

  ::-webkit-scrollbar {
    width: ${size};
    height: ${size};
    background: ${track};
  }

  ::-webkit-scrollbar-thumb {
    background: ${thumb("thumb", 25)};
    border-radius:
      calc(${radius} * var(--gw-scrollbar-top, 1))
      calc(${radius} * var(--gw-scrollbar-top, 1))
      calc(${radius} * var(--gw-scrollbar-bottom, 1))
      calc(${radius} * var(--gw-scrollbar-bottom, 1));
  }

  ::-webkit-scrollbar-thumb:horizontal {
    border-radius:
      calc(${radius} * var(--gw-scrollbar-left, 1))
      calc(${radius} * var(--gw-scrollbar-right, 1))
      calc(${radius} * var(--gw-scrollbar-right, 1))
      calc(${radius} * var(--gw-scrollbar-left, 1));
  }

  ::-webkit-scrollbar-thumb:hover {
    background: ${thumb("thumb-hovered", 60)};
  }

  ::-webkit-scrollbar-corner {
    background: transparent;
  }
}`);

/**
 * Sets `--gw-scrollbar-top`, `-bottom`, `-left` and `-right` on `target`
 * from where `scroller` is: 0 against that end and 1 elsewhere. Only a
 * changed value is written, so a scroll that stays clear of the ends
 * restyles nothing.
 */
const setEdges = (target: ElementCSSInlineStyle, scroller: Element) => {
  const set = (edge: string, against: boolean) => {
    const value = against ? "0" : "1";

    if (target.style.getPropertyValue(`--gw-scrollbar-${edge}`) !== value)
      target.style.setProperty(`--gw-scrollbar-${edge}`, value);
  };

  set("top", scroller.scrollTop <= 0);
  set(
    "bottom",
    scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1,
  );
  set("left", scroller.scrollLeft <= 0);
  set(
    "right",
    scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 1,
  );
};

let followingPageScroll = false;

/**
 * Sets the scrollbar edges on the root as the page scrolls, so the window's
 * scrollbar thumb squares off at the ends like the others. Every `gw-`
 * element starts it when it's defined.
 */
export const followPageScroll = () => {
  if (followingPageScroll) return;

  followingPageScroll = true;

  const root = document.documentElement;

  const update = () => setEdges(root, document.scrollingElement ?? root);

  update();
  addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(root);
};

/**
 * Sets the scrollbar edges on each scroller in a shadow root as it scrolls,
 * so its thumb squares off at the ends of its track. It listens for the
 * scroll rather than running an animation on every element, so an idle
 * shadow root costs nothing. Every `gw-` element follows its own; call it
 * with an app's own component's shadow root beside the `scrollbars` sheet.
 */
export const followScrollEdges = (root: ShadowRoot) =>
  root.addEventListener(
    "scroll",
    ({ target }) => {
      // A slotted scroller's scroll passes through too; it's the page's
      if (target instanceof HTMLElement && target.getRootNode() === root)
        setEdges(target, target);
    },
    { capture: true, passive: true },
  );
