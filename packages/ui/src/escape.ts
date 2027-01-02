/**
 * Which open thing an Esc is for, so an overlay leaves it to something open
 * inside it. `gw-sheet`, `gw-popover`, `gw-dialog`, `gw-app-bar`'s menu,
 * `gw-split-layout` and `Scrim` use it; it isn't part of the public API, since
 * asking for a native popup or dialog also tells `Scrim` to leave that press
 * alone.
 *
 * @module
 */
import { hasOpenLayerInside, leaveEscapeInside } from "./scrim.js";

/**
 * Whether the browser keeps Esc for `element`: an open popover that isn't
 * `manual`, a modal dialog, or another open dialog whose `closedby` closes
 * it. A modal one keeps it even with `closedby="none"`, since closing what's
 * around it would leave the page inert.
 */
const keepsEscape = (element: Element) => {
  if (element instanceof HTMLElement && element.matches(":popover-open")) {
    return element.popover !== "manual";
  }

  if (!(element instanceof HTMLDialogElement) || !element.open) return false;

  // Without `closedBy`, the browser ignores the attribute
  return element.matches(":modal") || (element.closedBy ?? "none") !== "none";
};

/** Whether `element` leads to one outside its tree, by its shadow root or a slot. */
const leadsToOne = (element: Element, slots: boolean): boolean => {
  const shadow = element.shadowRoot;

  // Its slots show the host's children, which the tree above already has
  if (shadow !== null && holdsOne(shadow, false)) return true;

  return (
    slots &&
    element instanceof HTMLSlotElement &&
    element
      .assignedElements({ flatten: true })
      .some(
        (assigned) =>
          keepsEscape(assigned) ||
          leadsToOne(assigned, true) ||
          holdsOne(assigned, true),
      )
  );
};

/** Whether one is under `root`, through shadow roots and, with `slots`, slots. */
const holdsOne = (root: Element | ShadowRoot, slots: boolean): boolean => {
  const open = root.querySelectorAll(":popover-open, dialog[open]");

  if ([...open].some(keepsEscape)) return true;

  for (const element of root.querySelectorAll("*")) {
    if (leadsToOne(element, slots)) return true;
  }

  return false;
};

/**
 * Whether an Esc pressed inside `surface`, an overlay, is for something in
 * it, so the overlay neither prevents nor stops it: something handled it
 * already, with `preventDefault()`, it was pressed in something the browser
 * keeps Esc for, one of those is open in there and takes Esc from anywhere,
 * such as an `auto` or `hint` popover from the button that opened it, or a
 * watched `popover="manual"` overlay is open strictly inside it. For a native
 * popup or dialog, `Scrim` leaves that one press alone too; a watched overlay
 * closes through its own `CloseWatcher`.
 */
export const escapeTaken = (event: KeyboardEvent, surface: HTMLElement) => {
  if (event.defaultPrevented) return true;

  const path = event.composedPath();

  const nativeInside =
    path
      .slice(0, path.indexOf(surface))
      .some((target) => target instanceof Element && keepsEscape(target)) ||
    holdsOne(surface, true);

  if (nativeInside) {
    // Until the browser has made its close request of this press
    leaveEscapeInside();

    return true;
  }

  return hasOpenLayerInside(surface);
};
