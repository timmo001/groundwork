/**
 * `opensAsSheet` and `sheetLayout`, which make a popup a bottom sheet on a
 * narrow or short screen, such as a phone upright or on its side, and an
 * anchored popup or modal everywhere else. `gw-popover`, `gw-select`,
 * `gw-date-picker`, `gw-command-menu`, `gw-menu-button` and `gw-dialog` all
 * decide it here, as does `gw-sheet` with `side="auto"`, so they switch
 * together and an app's own popups can do the same. The other sizes that
 * change the layout are here too, as media queries an app can share.
 * Docs: https://groundwork.timmo.dev/design/foundations/layout/#sizes-that-change-the-layout
 *
 * @module
 */

/** The viewport width in pixels below which popups open as a bottom sheet. */
export const defaultSheetBelow = 600;

/** The viewport height in pixels below which popups open as a bottom sheet. */
export const defaultSheetBelowHeight = 500;

/**
 * The viewport width below which a button, menu button or segmented control
 * with `labels="auto"` shows only its icon, as a CSS length.
 */
export const defaultLabelsBelow = "40rem";

/** The media query that matches where labels hide: under `defaultLabelsBelow` wide. */
export const labelsHiddenQuery = `(width < ${defaultLabelsBelow})`;

/**
 * The media query for a phone on its side: wider than it's tall, and
 * shorter than where popups become sheets. Controls go over the content and
 * gaps get smaller.
 * Docs: https://groundwork.timmo.dev/design/foundations/layout/#a-phone-on-its-side
 */
export const sidewaysQuery = `(orientation: landscape) and (height < ${defaultSheetBelowHeight}px)`;

/**
 * The media query for a touch screen, on its own or beside a mouse, where
 * help lists the gestures.
 * Docs: https://groundwork.timmo.dev/design/interfaces/help
 */
export const touchQuery = "(any-pointer: coarse)";

/**
 * The media query for a touch screen with nothing that hovers, such as a
 * phone or a tablet on its own, which likely has no keyboard. Help leaves
 * the keys out here.
 * Docs: https://groundwork.timmo.dev/design/interfaces/help
 */
export const noKeyboardQuery = "(any-pointer: coarse) and (any-hover: none)";

/**
 * The media query for a device that likely has a keyboard: anything that
 * doesn't match `noKeyboardQuery`. Help lists the keys here.
 */
export const keyboardQuery = `not (${noKeyboardQuery})`;

/** Where a popup switches to a bottom sheet; `0` turns either side off. */
export interface SheetRule {
  /** The viewport width in pixels below which it's a sheet. Defaults to 600. */
  readonly below?: number;
  /** The viewport height in pixels below which it's a sheet. Defaults to 500. */
  readonly belowHeight?: number;
}

/**
 * Whether a popup opens as a bottom sheet: when the viewport is narrower
 * than `below` or shorter than `belowHeight`, so a phone on its side gets a
 * sheet too rather than a small popup over the page. Pass `viewport` to
 * decide for a size other than the window's.
 */
export const opensAsSheet = (
  {
    below = defaultSheetBelow,
    belowHeight = defaultSheetBelowHeight,
  }: SheetRule = {},
  viewport: { readonly width: number; readonly height: number } = {
    width: window.innerWidth,
    height: window.innerHeight,
  },
) => viewport.width < below || viewport.height < belowHeight;

/**
 * The media query that matches where `opensAsSheet` is true for a rule, for
 * `matchMedia` or a stylesheet: `(width < 600px), (height < 500px)` by
 * default, and `not all` with both sides off.
 */
export const sheetQuery = ({
  below = defaultSheetBelow,
  belowHeight = defaultSheetBelowHeight,
}: SheetRule = {}) =>
  [
    below > 0 ? `(width < ${below}px)` : "",
    belowHeight > 0 ? `(height < ${belowHeight}px)` : "",
  ]
    .filter(Boolean)
    .join(", ") || "not all";

/**
 * Calls `change` whenever a popup under `rule` starts or stops being a sheet,
 * such as one that's open as a phone turns. Returns a function that stops it.
 */
export const watchSheetRule = (rule: SheetRule, change: () => void) => {
  const query = window.matchMedia(sheetQuery(rule));

  query.addEventListener("change", change);

  return () => query.removeEventListener("change", change);
};

/**
 * The declarations that make a fixed popup, such as one in the top layer, a
 * bottom sheet: along the bottom edge and clear of the safe area at its
 * sides, centered no wider than `--gw-adaptive-sheet-width` (`40rem`), and
 * no taller than `--gw-adaptive-sheet-height` (`90dvh`), keeping at least
 * `--gw-adaptive-sheet-top-gap` (`48px`) of the page in view below the status
 * bar or cutout (`env(safe-area-inset-top)`) whatever that's set to. It sits
 * below the screen, `translate: 0 100%`, until an open rule slides it to
 * `0 0`. Its content scrolls within it, and the bottom safe area goes in its
 * own padding. Its end edge keeps to the screen's width, `100vw`, so a page
 * wider than a phone's screen, which widens what fixed popups fill, never
 * pushes the sheet off its side. `SheetDrag` makes it swipeable and sizable.
 */
export const sheetLayout = `
  inset: auto
    calc(env(safe-area-inset-right, 0px) + max(0px, 100% - 100vw))
    0 env(safe-area-inset-left, 0px);
  width: auto;
  min-width: 0;
  max-width: var(--gw-adaptive-sheet-width, 40rem);
  max-height: min(
    var(--gw-adaptive-sheet-height, 90dvh),
    100dvh - env(safe-area-inset-top, 0px) -
      var(--gw-adaptive-sheet-top-gap, 48px)
  );
  margin: 0 auto;
  border-end-start-radius: 0;
  border-end-end-radius: 0;
  scale: 1;
  translate: 0 100%;
`;

/**
 * The rules for a bottom sheet's bar and sizes, which `SheetDrag` adopts and
 * turns on with its `data-sheet-*` attributes, so a popup only needs them
 * through it.
 */
export const sheetDragLayout = `
  [data-sheet-drag][data-sheet-settling] {
    transition:
      height var(--gw-motion-normal) var(--gw-motion-easing),
      translate var(--gw-motion-normal) var(--gw-motion-easing),
      scale var(--gw-motion-normal) var(--gw-motion-easing),
      opacity var(--gw-motion-normal) var(--gw-motion-easing),
      display var(--gw-motion-normal) allow-discrete,
      overlay var(--gw-motion-normal) allow-discrete;
  }

  [data-sheet-drag][data-sheet-dragging] {
    transition: none;
    user-select: none;
  }

  [data-sheet-drag] [data-sheet-header] {
    touch-action: none;
  }

  [data-sheet-drag] [data-sheet-header="handle"] {
    padding-block-start: var(--gw-space-4);
  }

  [data-sheet-handle] {
    position: absolute;
    inset-block-start: 0;
    inset-inline: 0;
    z-index: 1;
    display: flex;
    flex: none;
    justify-content: center;
    align-items: flex-start;
    width: 6rem;
    height: max(3rem, var(--gw-target-min, 3rem));
    margin-inline: auto;
    cursor: grab;
    touch-action: none;
    border-radius: var(--gw-radius-control);
    outline: none;
  }

  /* With no heading to sit over, it takes a strip of its own, and stays there
     in a popup that scrolls itself. Only the bar and a 96 by 24px target
     around it take presses, which reaches a little over the content */
  [data-sheet-handle][data-sheet-alone] {
    position: sticky;
    top: 0;
    width: 100%;
    height: 0.75rem;
    background: inherit;
    pointer-events: none;
  }

  /* A search field has room above its text for most of the strip */
  [data-sheet-handle][data-sheet-alone]:has(~ [search]) {
    margin-block-end: -0.5rem;
  }

  [data-sheet-handle][hidden] {
    display: none;
  }

  [data-sheet-handle] > span {
    width: var(--gw-adaptive-sheet-handle-width, 40px);
    height: var(--gw-adaptive-sheet-handle-height, 4px);
    margin-block-start: 6px;
    border-radius: var(--gw-radius-pill);
    background: var(
      --gw-adaptive-sheet-handle-color,
      var(--gw-color-border-loud, var(--gw-color-text-secondary))
    );
  }

  [data-sheet-handle][data-sheet-alone] > span {
    position: relative;
    margin-block-start: 4px;
    pointer-events: auto;
  }

  [data-sheet-handle][data-sheet-alone] > span::after {
    content: "";
    position: absolute;
    inset: -4px -28px -16px;
  }

  [data-sheet-handle]:focus-visible > span {
    outline: var(--gw-focus-width, 2px) solid
      var(--gw-color-focus, currentColor);
    outline-offset: var(--gw-focus-offset, 2px);
  }

  [data-sheet-dragging] [data-sheet-handle] {
    cursor: grabbing;
  }

  [data-sheet-probe] {
    display: block;
    position: fixed;
    visibility: hidden;
    pointer-events: none;
    width: 0;
  }

  @media (forced-colors: active) {
    [data-sheet-handle] > span {
      forced-color-adjust: none;
      background: CanvasText;
    }
  }
`;
