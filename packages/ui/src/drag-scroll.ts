/**
 * `dragScroll`, dragging a horizontal scroller sideways with the mouse.
 * Touch and pens already scroll by dragging, but a mouse only has the wheel
 * with Shift or the scrollbar, so a press and drag on the surface scrolls it
 * too, and the click its release would fire is swallowed. `gw-row` uses it
 * for `scroll`, and `gw-table` for its heading row with `scroll-edges`.
 * Docs: https://groundwork.timmo.dev/components/stack-row-and-grid#scrolling-rows
 *
 * @module
 */

/** What `dragScroll` asks before a press and tells as a drag goes. */
export interface DragScrollOptions {
  /**
   * Whether a press may start a drag, such as only while the scroller
   * overflows, or not on a control with its own drag. Defaults to always.
   */
  readonly canStart?: (event: PointerEvent) => boolean;
  /** Called as a drag starts and ends, such as to show a grabbing cursor. */
  readonly onDragging?: (dragging: boolean) => void;
}

/** A running `dragScroll`. */
export interface DragScroll {
  /**
   * Whether a press is under way, from the press until just after it ends,
   * so focus a press gives a child doesn't scroll it out from under the
   * pointer.
   */
  readonly pressing: () => boolean;
  /** Stops listening. */
  readonly stop: () => void;
}

/** How far a press may wander before it's a drag rather than a click. */
const slop = 4;

/**
 * Makes a mouse press and drag on `surface` scroll `scroller` sideways,
 * following the pointer, once it has moved a few pixels: less is still a
 * click on whatever was pressed. While dragging, `surface` holds the
 * pointer, and a click when it's released is swallowed, so nothing under it
 * takes the drag's end as a press. `surface` can be the scroller itself or
 * something inside it, such as a table's heading row.
 */
export const dragScroll = (
  surface: HTMLElement,
  scroller: HTMLElement,
  { canStart, onDragging }: DragScrollOptions = {},
): DragScroll => {
  let drag:
    | { readonly id: number; readonly x: number; readonly left: number }
    | undefined;

  let dragging = false;

  // Set when a drag ends, until the click its release fires is swallowed
  let dragged = false;

  let pressing = false;

  const down = (event: PointerEvent) => {
    pressing = true;
    dragged = false;

    if (
      event.pointerType !== "mouse" ||
      event.button !== 0 ||
      canStart?.(event) === false
    )
      return;

    drag = { id: event.pointerId, x: event.clientX, left: scroller.scrollLeft };
  };

  const move = (event: PointerEvent) => {
    if (drag === undefined || event.pointerId !== drag.id) return;

    const moved = event.clientX - drag.x;

    if (!dragging) {
      if (Math.abs(moved) < slop) return;

      dragging = true;
      surface.setPointerCapture(drag.id);
      onDragging?.(true);
    }

    scroller.scrollLeft = drag.left - moved;
  };

  const end = (event: PointerEvent) => {
    setTimeout(() => {
      pressing = false;
    });

    if (drag?.id !== event.pointerId) return;

    drag = undefined;

    if (!dragging) return;

    dragging = false;
    dragged = true;
    onDragging?.(false);

    // The click, if any, comes in the same task as the release
    setTimeout(() => {
      dragged = false;
    });
  };

  const click = (event: MouseEvent) => {
    if (!dragged) return;

    dragged = false;
    event.preventDefault();
    event.stopPropagation();
  };

  surface.addEventListener("pointerdown", down);
  surface.addEventListener("pointermove", move);
  surface.addEventListener("pointerup", end);
  surface.addEventListener("pointercancel", end);
  surface.addEventListener("lostpointercapture", end);
  surface.addEventListener("click", click, { capture: true });

  return {
    pressing: () => pressing,
    stop: () => {
      surface.removeEventListener("pointerdown", down);
      surface.removeEventListener("pointermove", move);
      surface.removeEventListener("pointerup", end);
      surface.removeEventListener("pointercancel", end);
      surface.removeEventListener("lostpointercapture", end);
      surface.removeEventListener("click", click, { capture: true });

      if (dragging) onDragging?.(false);

      drag = undefined;
      dragging = false;
      dragged = false;
    },
  };
};
