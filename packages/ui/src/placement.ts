/**
 * Placing a top-layer popup beside the control that opened it, as
 * `gw-popover`, `gw-select` and `gw-date-picker` do: `besideLayout` and
 * `besidePositionTry` with CSS anchor positioning, and the older script,
 * `placeBeside`, so an app's own popups open the same way without either
 * element.
 *
 * @module
 */

/**
 * The declarations that place a popup in the top layer, such as a
 * `popover`, beside its anchor with CSS anchor positioning: under it,
 * starting at its start edge, or flipped above it or to its end edge when
 * there's no room. When it fits on neither side, it opens on the side with
 * more room and shrinks to the room there, scrolling within it, as
 * `besidePositionTry` says. Set the anchor with `showPopover({ source })`,
 * or `anchor-name` on it and `position-anchor` on the popup.
 *
 * An app tunes it through `--gw-<element>-gap`, the space between the
 * anchor and the popup and kept from the window's edges, and
 * `--gw-<element>-position-area`, which side it opens on, such as
 * `block-end span-inline-start` to line it up with the anchor's end edge.
 *
 * `--gw-<element>-max-height` caps its height beside the anchor, on every
 * side, never past the room there. A plain `max-height` or `min-height` on
 * the popup gives way when it opens over, or is too tall for both sides, so
 * cap it with the property.
 */
export const besideLayout = (element: string, gap = 8) => `
  --gw-beside-gap: var(--gw-${element}-gap, ${gap}px);
  inset: auto;
  margin: var(--gw-beside-gap) 0;
  --gw-beside-max-height: var(--gw-${element}-max-height, 100dvh);
  max-height: min(
    var(--gw-beside-max-height),
    calc(100dvh - 2 * var(--gw-beside-gap))
  );
  position-area: var(--gw-${element}-position-area, block-end span-inline-end);
  position-try-fallbacks:
    flip-inline,
    --gw-beside-roomier flip-block,
    --gw-beside-roomy,
    --gw-beside-roomier flip-block flip-inline,
    --gw-beside-roomy flip-inline;
`;

/**
 * The `@position-try` rules `besideLayout` falls back to, which cap the
 * popup's height to the room on its side, less the gap at each end. Put them
 * in the same stylesheet, at its top level.
 *
 * `--gw-beside-roomier` is for the side over the anchor, and only while it
 * holds more than half the window left over by the anchor. `--gw-beside-roomy`
 * is for the anchor's own side, under it, once the other is turned down, and
 * only while it holds about half. There `100%` is the room, so their
 * `min-height` is nothing on a side that holds enough and more than fits on a
 * shorter one, which the browser then turns down. The popup stays as tall as
 * its content, also when that shrinks while it's open. The 16px takes a
 * scrollbar along the bottom, which `dvh` counts, and keeps a popup from going
 * to and fro while the page scrolls past the middle.
 *
 * Chromium tries five fallbacks and no more, so these also do the flip over
 * the anchor. `--gw-beside-fit` shrinks to whatever room a side has, for an
 * app's own list.
 */
export const besidePositionTry = `
  @position-try --gw-beside-roomier {
    min-height: max(
      0px,
      (50dvh - anchor-size(height) / 2 + 1px - 100%) * 1000
    );
    max-height: min(
      var(--gw-beside-max-height, 100dvh),
      calc(100% - 2 * var(--gw-beside-gap, 8px))
    );
  }

  @position-try --gw-beside-roomy {
    min-height: max(
      0px,
      (50dvh - anchor-size(height) / 2 - 16px - 100%) * 1000
    );
    max-height: min(
      var(--gw-beside-max-height, 100dvh),
      calc(100% - 2 * var(--gw-beside-gap, 8px))
    );
  }

  @position-try --gw-beside-fit {
    max-height: min(
      var(--gw-beside-max-height, 100dvh),
      calc(100% - 2 * var(--gw-beside-gap, 8px))
    );
  }
`;

/** How `placeBeside` lines a popup up and fits it in. */
export interface PlaceOptions {
  /**
   * Which edge of the anchor the popup lines up with: `start`, or `space`
   * for the edge on whichever side of the window has more room, so it opens
   * toward the space rather than across the content. Defaults to `start`.
   */
  readonly align?: "start" | "space";
  /** The space between the anchor and the popup, and kept from the window's edges, in pixels. Defaults to 8. */
  readonly gap?: number;
  /**
   * Shrinks the popup to the room there is, in pixels, when it's taller.
   * Defaults to capping its `max-height`, so it scrolls within the room.
   */
  readonly fit?: (room: number) => void;
}

/**
 * Places a `position: fixed` popup, such as one in the top layer, below its
 * anchor while it fits there or there's more room below than above, and
 * above it otherwise. It sets the popup's `top` and `left`, and
 * `data-placement` (`below` or `above`) and `data-side` (`start` or `end`)
 * for styles that follow the side, such as a transform origin. Call it when
 * the popup opens and again on resize and scroll.
 *
 * @deprecated Use CSS anchor positioning, as `besideLayout` does, which
 * follows the anchor as the page scrolls with no script.
 */
export const placeBeside = (
  popup: HTMLElement,
  anchor: Element,
  { align = "start", gap = 8, fit }: PlaceOptions = {},
) => {
  const rect = anchor.getBoundingClientRect();
  const below = window.innerHeight - rect.bottom - gap;
  const fitsBelow = below >= popup.offsetHeight || below >= rect.top;
  const room = fitsBelow ? below - gap : rect.top - 2 * gap;

  if (popup.offsetHeight > room) {
    if (fit === undefined) popup.style.maxHeight = `${room}px`;
    else fit(room);
  }

  const fromStart =
    align === "start" || rect.left + rect.width / 2 < window.innerWidth / 2;

  const preferred = fromStart ? rect.left : rect.right - popup.offsetWidth;

  const left = Math.min(
    Math.max(gap, preferred),
    window.innerWidth - popup.offsetWidth - gap,
  );

  popup.dataset.placement = fitsBelow ? "below" : "above";
  popup.dataset.side = fromStart ? "start" : "end";
  popup.style.top = `${fitsBelow ? rect.bottom + gap : Math.max(gap, rect.top - gap - popup.offsetHeight)}px`;
  popup.style.left = `${left}px`;
};
