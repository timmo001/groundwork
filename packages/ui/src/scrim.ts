/**
 * `Scrim`, a clear layer between an open overlay and the page, so a click or
 * tap outside the overlay only closes it: nothing beneath hovers, takes
 * focus or is pressed until it's gone. Every Groundwork overlay that isn't a
 * modal dialog uses it, and an app's own popover can too.
 * Docs: https://groundwork.timmo.dev/components/overlays/#clicks-outside
 *
 * @module
 */
import { css, h } from "./element.js";
import { adoptStyles } from "./fields.js";

/**
 * Fills the viewport, clear, over the browser's popover styles. A finger on
 * it never pans or zooms, so a tap that drifts still reaches it as a press
 * rather than being taken for a scroll.
 */
export const scrimStyles = css`
  .gw-scrim {
    inset: 0;
    width: auto;
    max-width: none;
    height: auto;
    max-height: none;
    padding: 0;
    margin: 0;
    background: transparent;
    border: 0;
    pointer-events: auto;
    touch-action: none;
  }
`;

/**
 * Calls `dismiss` for a press that starts and ends on `layer` itself with
 * the primary button, a finger or a pen, rather than waiting for `click`:
 * on a touch screen a tap that drifts a few pixels never becomes a click,
 * so an overlay seems not to close. A press that starts inside, such as
 * selecting text dragged out over the backdrop, never dismisses. Nor does the
 * `click` of any press: it can land here from a tap on something that moved
 * as the finger lifted, such as a field on a sheet the keyboard moves. One
 * with no press, `element.click()`, still dismisses. Only the primary pointer
 * counts, so a second finger never does.
 *
 * `Scrim` uses it, and so do `gw-dialog` and `gw-command-menu` on their
 * modal `<dialog>`, whose backdrop the browser hit-tests as the dialog
 * itself. Give such a dialog `touch-action: none` and its scrolling content
 * its own scroll container, so the backdrop never pans while the content
 * still scrolls. `dismiss` decides whether it closes, such as only while
 * nothing has changed.
 */
export const dismissOnPress = (layer: HTMLElement, dismiss: () => void) => {
  // The pointer whose press started on the layer itself
  let pressed: number | undefined;

  layer.addEventListener("pointerdown", (event) => {
    // A second finger, such as one touching down mid-drag, is no press
    if (!event.isPrimary) return;

    pressed =
      event.target === layer && event.button === 0
        ? event.pointerId
        : undefined;
  });
  layer.addEventListener("pointerup", (event) => {
    if (event.pointerId !== pressed) return;

    pressed = undefined;

    if (event.target === layer) dismiss();
  });
  layer.addEventListener("pointercancel", () => {
    pressed = undefined;
  });
  // The overlay is gone by the time the browser makes a click of the tap,
  // and that click would land on the page underneath, so it never makes one
  layer.addEventListener("touchend", (event) => {
    if (event.target === layer && event.cancelable) event.preventDefault();
  });
  // A press's click counts its clicks in `detail`, from 1, where
  // `element.click()` has 0. The press was decided on `pointerup`, if it
  // started here
  layer.addEventListener("click", (event) => {
    if (event.target === layer && event.detail === 0) dismiss();
  });
};

/**
 * Whether `node` is `ancestor` or under it, crossing shadow roots, as the
 * browser counts it for full screen.
 */
const composedWithin = (ancestor: Element, node: Node) => {
  for (let at: Node | undefined = node; at !== undefined;) {
    if (ancestor.contains(at)) return true;

    const root = at.getRootNode();

    at = root instanceof ShadowRoot ? root.host : undefined;
  }

  return false;
};

const warned = new WeakSet<Element>();

/** What's used of `CloseWatcher`, which TypeScript's DOM types don't have yet. */
interface CloseRequests extends EventTarget {
  destroy(): void;
}

declare global {
  interface Window {
    /** Hears close requests, such as Android's back gesture, where the browser has it. */
    readonly CloseWatcher?: new () => CloseRequests;
  }
}

/** An open overlay's layer, and what a close request does to it. */
interface CloseRequest {
  readonly layer: Element;
  readonly open: () => boolean;
  readonly close: () => void;
}

/** The overlays `watchLayer` was given, the newest last. */
let closeRequests: readonly CloseRequest[] = [];

/** Drops the overlays that have closed or left the page since. */
const openRequests = () =>
  closeRequests.filter(({ layer, open }) => layer.isConnected && open());

// Set from when a close request reaches an overlay until the next task.
// Chromium groups watchers made with no press of the user's and closes them one
// after another, with only microtasks between, so the rest leave it alone
let backTaken = false;

const takeBack = () => {
  backTaken = true;
  setTimeout(() => {
    backTaken = false;
  });
};

// Gives a browser's close request to the newest open overlay, which needn't be
// the one that heard it: a watcher made again while a newer overlay is open is
// newer than that one's, and some overlays have none
const passBack = () => {
  if (backTaken) return;

  // Taken after, since a dialog hears its own as another `cancel`
  openRequests().at(-1)?.close();
  takeBack();
};

// A dialog hears Back through its own `cancel`, ahead of what its element does
// with it. It leaves one that's for another overlay, though the browser closes
// a dialog anyway on a second Back with no press between
const onDialogCancel = (event: Event) => {
  // Nor is a `cancel` from inside, such as a file picker's
  if (event.target !== event.currentTarget) return;

  if (!backTaken && openRequests().at(-1)?.layer === event.currentTarget) {
    takeBack();

    return;
  }

  event.preventDefault();
  event.stopImmediatePropagation();
  passBack();
};

// The newest open overlay takes the request, and the page learns it did
const onCloseRequest = (event: Event) => {
  closeRequests = openRequests();

  const newest = closeRequests.at(-1);

  if (newest === undefined || event.defaultPrevented) return;

  newest.close();
  event.preventDefault();
};

/**
 * Puts `layer` on top of the overlays a close request goes to, while `open`
 * says it's open. For a layer that's no popover or dialog, such as the app
 * bar's nav menu; the rest use `watchCloseRequests`.
 */
export const watchLayer = (
  layer: Element,
  open: () => boolean,
  close: () => void,
) => {
  closeRequests = [
    ...openRequests().filter((request) => request.layer !== layer),
    { layer, open, close },
  ];
  window.addEventListener("gw-close-request", onCloseRequest);
};

/** Whether `node` is strictly inside `ancestor`, crossing shadow roots and slots. */
const composedInside = (ancestor: Element, node: Node) => {
  for (let at: Node | null = node; ;) {
    at =
      at instanceof Element && at.assignedSlot !== null
        ? at.assignedSlot
        : (at.parentNode ?? (at instanceof ShadowRoot ? at.host : null));

    if (at === null) return false;

    if (at === ancestor) return true;
  }
};

// An Esc is being left to a browser-owned popup or dialog inside an overlay
let leftInside = false;

/** Tells `BackWatch` to leave the current Esc press to something native inside. */
export const leaveEscapeInside = () => {
  leftInside = true;
  setTimeout(() => {
    leftInside = false;
  });
};

/** Whether `layer` is the newest open overlay, the one a close is for. */
export const isNewestLayer = (layer: Element) =>
  openRequests().at(-1)?.layer === layer;

/**
 * Whether an open watched overlay (such as a `gw-popover`, `gw-sheet`, menu,
 * `gw-select`, `gw-date-picker` or `gw-suggestions`) sits strictly inside
 * `ancestor`, crossing shadow roots and slots.
 */
export const hasOpenLayerInside = (ancestor: Element) =>
  openRequests().some(({ layer }) => composedInside(ancestor, layer));

/**
 * Calls `close` for a `gw-close-request` event on `window` while `layer`, a
 * popover or a dialog, is open and the newest overlay watched, and cancels
 * the event so its sender knows an overlay took it. Groundwork's Android
 * shell sends it for the back gesture before going back a page, since in
 * an app the gesture never reaches the page's `CloseWatcher`s. Call it once
 * the layer is open; it stops once the layer closes or leaves the page.
 * The browser's close requests go to these too, one overlay for each.
 * `Scrim` uses it, and so do `gw-dialog` and `gw-command-menu`.
 */
export const watchCloseRequests = (layer: Element, close: () => void) => {
  watchLayer(layer, () => layer.matches(":popover-open, dialog[open]"), close);

  if (layer.localName === "dialog") {
    layer.addEventListener("cancel", onDialogCancel, true);
  }
};

/**
 * Hears the browser's close request, such as the back gesture on Android,
 * while `open` says its overlay is, and gives it to the newest overlay.
 */
export class BackWatch {
  readonly #open: () => boolean;

  #watcher: CloseRequests | undefined;

  constructor(open: () => boolean) {
    this.#open = open;
  }

  start() {
    const Watcher = window.CloseWatcher;

    if (Watcher === undefined) return;

    this.#watcher?.destroy();

    const watcher = new Watcher();

    watcher.addEventListener("close", () => {
      if (this.#watcher !== watcher) return;

      this.#watcher = undefined;

      // For the next back gesture, in case it stays open, such as to ask about
      // changes. Made before the request, so an overlay opened by it, such as
      // a page's own question, is newer and takes that gesture. `stop()`
      // destroys this one if it closes
      if (this.#open()) this.start();

      // Chromium groups watchers made with no press of the user's, so an Esc
      // for something inside the overlay reaches this one too
      if (!leftInside) passBack();
    });
    this.#watcher = watcher;
  }

  stop() {
    this.#watcher?.destroy();
    this.#watcher = undefined;
  }
}

/**
 * Chromium makes everything outside the full-screen element inert, top layer
 * or not, so an overlay opened outside it shows over it but can't be pressed
 * or scrolled. Moving it in for the app would close it, run its callbacks
 * again and change what it inherits, so this says so once instead.
 */
const warnOutsideFullscreen = (layer: Element) => {
  const fullscreen = document.fullscreenElement;

  if (fullscreen === null || composedWithin(fullscreen, layer)) return;

  const root = layer.getRootNode();
  const overlay = root instanceof ShadowRoot ? root.host : layer;

  if (warned.has(overlay)) return;

  warned.add(overlay);
  console.warn(
    `<${overlay.localName}> opened outside the full-screen element, so Chromium makes it inert: it shows, but nothing in it can be pressed or scrolled. Put it inside the element that goes full screen.`,
    overlay,
  );
};

/**
 * The ways a person closes an overlay: its close button, a press outside, a
 * close request such as Esc or Android's back gesture, or a swipe.
 */
export type CloseWay = "button" | "outside" | "back" | "swipe";

/**
 * A manual popover that covers the page under an overlay. Put `element`
 * beside the overlay, `show()` it just before showing the overlay, so the
 * overlay sits over it in the top layer, and `hide()` it once the overlay
 * closes. A click on it calls `dismiss` with `outside`; since the whole press lands on it,
 * the page never sees it, and focus stays in the overlay. So does a close
 * request while it's shown, such as the back gesture on Android, where the
 * browser has `CloseWatcher`, or in Groundwork's Android shell, through
 * `watchCloseRequests`, with `back`; give `closeRequest` for one that does something
 * else, such as going back a step. Shown while something outside it is full
 * screen, it warns once in the console, since Chromium leaves the overlay
 * inert there.
 */
export class Scrim {
  /** The layer, with the `gw-scrim` class and the `scrim` part. */
  readonly element = h("div", {
    class: "gw-scrim",
    part: "scrim",
    popover: "manual",
    "aria-hidden": "true",
  });

  readonly #closeRequest: () => void;

  readonly #back = new BackWatch(() => this.element.matches(":popover-open"));

  constructor(
    dismiss: (way: "outside" | "back") => void,
    closeRequest: (way: "back") => void = dismiss,
  ) {
    this.#closeRequest = () => closeRequest("back");
    // Focus stays in the overlay; on touch this still lets the press through
    this.element.addEventListener("pointerdown", (event) => {
      event.preventDefault();
    });

    dismissOnPress(this.element, () => dismiss("outside"));
  }

  /** Covers the page, under whatever shows after it. */
  show() {
    if (this.element.matches(":popover-open")) return;

    adoptStyles(this.element, scrimStyles);
    warnOutsideFullscreen(this.element);
    this.element.showPopover();
    // The back gesture closes the overlay, as it would a native one, rather
    // than leaving the page
    this.#back.start();
    watchCloseRequests(this.element, this.#closeRequest);
  }

  hide() {
    this.#back.stop();

    if (this.element.matches(":popover-open")) this.element.hidePopover();
  }
}
