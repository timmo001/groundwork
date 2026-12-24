/**
 * `overlayControls`, which puts a player's controls over its picture on a
 * phone on its side or in full screen, sliding them away while they're left
 * alone, as a video player's do, and with `touch` toggling them at a tap.
 * Docs: https://groundwork.timmo.dev/design/interfaces/controls-over-a-picture
 *
 * @module
 */
import { sidewaysQuery } from "./adaptive.js";
import { css, h } from "./element.js";
import { adoptStyles } from "./fields.js";
import { deepActive, tabbables } from "./focus-trap.js";
import { reducedMotion } from "./motion.js";
import { pressedBelow } from "./pressed.js";
import { dragCloses, onSwipe } from "./swipe.js";

// MDI's chevron-up, for the handle that brings the controls back
const chevronUp =
  "M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z";

/**
 * What a press does something on, so it never wakes or hides the controls:
 * a control, a field, a popover or anything focusable.
 */
export const overlayPressables = [
  "button",
  "a[href]",
  "input",
  "select",
  "textarea",
  "[role=button]",
  "[role=slider]",
  "[role=menuitem]",
  "[tabindex]:not([tabindex='-1'])",
  "gw-button",
  "gw-menu-button",
  "gw-segmented",
  "gw-select",
  "gw-range",
  "gw-volume",
  "gw-input",
  "gw-popover",
  "gw-sheet",
].join(", ");

/** With the `touch` option, a tap on a bar also leaves these to do their own thing. */
const tapControls = `${overlayPressables}, label, summary`;

/** A tap inside one of these is its own, and one outside only closes it. */
const openSurfaces = ":popover-open, dialog[open]";

/** The bar over the picture, its slide and the handle, in the components layer so an app's own styles win. */
const overlayStyles = css`
  [data-overlay] {
    position: relative;
    /* The solid fill, kept for what opens from the bar */
    --gw-overlay-controls-solid: var(--gw-color-surface-lower);
  }

  [data-overlay-controls][data-over] {
    position: absolute;
    inset-block-end: 0;
    inset-inline: 0;
    z-index: 1;
    padding-inline: var(--gw-safe-inline);
    padding-block-end: var(--gw-safe-bottom);
    background: var(
      --gw-overlay-controls-background,
      alpha(from var(--gw-color-surface-raised) / calc(alpha * 0.3))
    );
    backdrop-filter: blur(4px);
    /* The controls' own fills, such as a segmented track, a select or a
       control group, let the picture through as the bar does, rather than
       sit on it as dark slabs */
    --gw-color-surface-lower: var(
      --gw-overlay-controls-fill,
      alpha(from var(--gw-color-surface-low) / calc(alpha * 0.45))
    );
    /* Back up from the bottom edge, slowing into place */
    transition:
      translate var(--gw-motion-normal) var(--gw-motion-easing-enter),
      opacity var(--gw-motion-fast) linear;
  }

  /* Leaving, it goes down off the edge it sits on, a step quicker, and fades
     with it, so it never hangs below a stage that doesn't clip */
  [data-overlay-controls][data-over][data-hidden] {
    translate: 0 100%;
    opacity: 0;
    pointer-events: none;
    transition:
      translate var(--gw-motion-fast) var(--gw-motion-easing-exit),
      opacity var(--gw-motion-fast) linear;
  }

  /* With an element under it, the two are one panel: that one on the edge,
     the bar on top of it, both going the whole way down */
  [data-overlay-panel][data-over]:not([data-overlay-along]) {
    inset-block-end: var(--gw-overlay-along-height, 0px);
    padding-block-end: 0;
  }

  [data-overlay-panel][data-over][data-hidden] {
    translate: 0 var(--gw-overlay-panel-height, 100%);
  }

  /* What opens from it while it's hidden, such as a popover from a key or a
     swipe, still takes presses and scrolls rather than letting them through
     to the picture */
  [data-overlay-controls][data-over][data-hidden]
    :is(:popover-open, dialog:modal) {
    pointer-events: auto;
  }

  [data-overlay][data-controls-hidden] {
    cursor: none;
  }

  [data-overlay][data-controls-hidden] :is(:popover-open, dialog:modal) {
    cursor: auto;
  }

  /* Pulled down, it moves with the finger, nothing easing it */
  [data-overlay-controls][data-over][data-dragging] {
    transition: none;
  }

  /* What opens from the bar sits on its own solid surface, so the fields in
     it keep their solid fill */
  [data-overlay-controls][data-over] :is(gw-popover, gw-sheet)::part(surface),
  [data-overlay-controls][data-over] gw-dialog::part(dialog),
  [data-overlay-controls][data-over] gw-menu-button::part(menu),
  gw-control-bar[data-over]::part(more-menu),
  [data-overlay-controls][data-over] :is([popover], dialog) {
    --gw-color-surface-lower: var(--gw-overlay-controls-solid);
  }

  /* The tab that opens a control bar's other rows, on its top edge. Over the
     picture it's pressed with a finger, so it's the handle's size; off it,
     it stays small */
  gw-control-bar[data-over]::part(expand) {
    inset-inline-end: var(--gw-safe-inline);
    background: inherit;
    border-start-start-radius: var(--gw-radius-control);
    border-start-end-radius: var(--gw-radius-control);
    backdrop-filter: blur(4px);
  }

  gw-control-bar[data-over]::part(expand-button) {
    min-inline-size: 4rem;
    min-block-size: 2.75rem;
  }

  /* At the bottom in the middle, clear of a phone's rounded corners, and a
     finger's width to press */
  .gw-overlay-handle {
    position: absolute;
    inset-block-end: 0;
    inset-inline-start: 50%;
    z-index: 2;
    padding-block-end: var(--gw-safe-bottom);
    translate: -50% 0;
    background: var(
      --gw-overlay-controls-background,
      alpha(from var(--gw-color-surface-raised) / calc(alpha * 0.3))
    );
    border-start-start-radius: var(--gw-radius-control);
    border-start-end-radius: var(--gw-radius-control);
    backdrop-filter: blur(4px);
    /* It rises as the bar goes down, and drops as the bar comes back */
    transition:
      translate var(--gw-motion-normal) var(--gw-motion-easing-enter),
      display var(--gw-motion-fast) allow-discrete;
  }

  .gw-overlay-handle[hidden] {
    display: none;
    translate: -50% 100%;
    transition:
      translate var(--gw-motion-fast) var(--gw-motion-easing-exit),
      display var(--gw-motion-fast) allow-discrete;
  }

  @starting-style {
    .gw-overlay-handle {
      translate: -50% 100%;
    }
  }

  .gw-overlay-handle::part(button) {
    min-inline-size: 4rem;
    min-block-size: 2.75rem;
  }

  /* With the touch option a tap brings them back, so the handle is only for a
     screen reader or a switch, unseen until it has the focus */
  .gw-overlay-handle[data-unseen]:not(:focus-visible) {
    clip-path: inset(50%);
  }

  /* Under reduced motion nothing slides: the bar fades in place, as it goes
     by itself rather than at a press */
  @media (prefers-reduced-motion: reduce) {
    [data-overlay-controls][data-over],
    [data-overlay-controls][data-over][data-hidden] {
      translate: none;
      transition: opacity var(--gw-motion-fade, 150ms) linear;
    }

    .gw-overlay-handle,
    .gw-overlay-handle[hidden] {
      translate: -50% 0;
      transition: none;
    }
  }

  /* Where the system asks for less transparency, the bar, the handle and the
     controls' own fills are solid over the picture */
  @media (prefers-reduced-transparency: reduce) {
    [data-overlay-controls][data-over],
    .gw-overlay-handle {
      background: var(
        --gw-overlay-controls-background,
        var(--gw-color-surface-raised)
      );
      backdrop-filter: none;
    }

    [data-overlay-controls][data-over] {
      --gw-color-surface-lower: var(
        --gw-overlay-controls-fill,
        var(--gw-overlay-controls-solid)
      );
    }

    gw-control-bar[data-over]::part(expand) {
      backdrop-filter: none;
    }
  }

  /* The touch option coming on or going off changes them with nothing
     sliding or fading, under reduced motion too, so this is last */
  [data-overlay-controls][data-over][data-at-once],
  .gw-overlay-handle[data-at-once] {
    transition: none;
  }
`;

/** How `overlayControls` behaves. */
export interface OverlayControlsOptions {
  /** What the controls sit over, such as the player's picture. Defaults to the bar's parent. */
  readonly stage?: HTMLElement;
  /**
   * What goes full screen when a phone turns on its side, such as the
   * player, and leaves it when the phone turns back. Leave it out to keep
   * full screen to the app's own button.
   */
  readonly fullscreen?: HTMLElement;
  /** How long they stay after the last touch, in milliseconds. Defaults to `3000`. */
  readonly hideAfter?: number;
  /**
   * Whether they should stay up anyway, such as while paused. They always
   * stay while a menu or popover in them is open, and while a
   * `gw-control-bar`'s rows past the first are.
   */
  readonly stays?: () => boolean;
  /** More that a press does something on, such as a tile, added to `overlayPressables`. */
  readonly pressable?: string;
  /** What a swipe never starts on, as a drag already moves it, such as a zoomed picture. */
  readonly ignore?: string;
  /** The handle's name. Defaults to `Show the controls`. */
  readonly handleLabel?: string;
  /**
   * Keeps the controls over the picture at every size, not only on a phone
   * on its side or in full screen, for a picture with nothing around it,
   * such as a dashboard card's. Defaults to `false`.
   */
  readonly always?: boolean;
  /** Works as a phone's video player does, for a finger. Off when left out. */
  readonly touch?: OverlayTouchOptions;
}

/** How `overlayControls` works as a phone's video player does. */
export interface OverlayTouchOptions {
  /**
   * When it applies, while the controls are over the picture. Asked again as
   * full screen, the pointer or the phone's side changes. Defaults to full
   * screen with a coarse main pointer.
   */
  readonly when?: () => boolean;
  /**
   * One more element that goes over the picture under the bar, such as a
   * timeline. It may sit outside the stage, and isn't moved: it's placed at
   * the bottom of its own containing block, which must be the size of the
   * picture, such as what goes full screen.
   */
  readonly along?: HTMLElement;
  /** Whether only the picture shows at first. Defaults to `true`. */
  readonly startsHidden?: boolean;
}

/**
 * Whether `node` is in full screen, through the shadow roots it's in: a
 * page's `document.fullscreenElement` is the outermost host, which doesn't
 * contain what's inside its shadow roots.
 */
const inFullscreen = (node: Node) => {
  for (let at: Node | undefined = node; at !== undefined;) {
    const root = at.getRootNode();

    if (
      (root instanceof Document || root instanceof ShadowRoot) &&
      root.fullscreenElement?.contains(at) === true
    ) {
      return true;
    }

    at = root instanceof ShadowRoot ? root.host : undefined;
  }

  return false;
};

/** Whether anything in `root` matches `selector`, through shadow roots. */
const anyWithin = (root: Element | ShadowRoot, selector: string): boolean =>
  root.querySelector(selector) !== null ||
  [...root.querySelectorAll("*")].some(
    (each) => each.shadowRoot !== null && anyWithin(each.shadowRoot, selector),
  ) ||
  (root instanceof Element &&
    root.shadowRoot !== null &&
    anyWithin(root.shadowRoot, selector));

/** Whether an overlay's scrim is open anywhere in `root`. */
const overlayOpen = (root: Element) =>
  anyWithin(root, ".gw-scrim:popover-open");

/** Whether `node` is `root` or inside it, through shadow roots. */
const holds = (root: Node, node: Node | null): boolean =>
  node !== null &&
  (node === root ||
    holds(root, node instanceof ShadowRoot ? node.host : node.parentNode));

/**
 * On a phone on its side (`sidewaysQuery`), in full screen, or at every size
 * with `always`, puts `bar`
 * over the bottom of its picture and slides it down off the edge once it's
 * been left alone for `hideAfter` while nothing keeps it. Only what does
 * nothing else brings it back: a tap where there's nothing to press, a 1
 * finger swipe up, a key, a mouse moving, or a handle at the bottom while
 * it's hidden. A finger pulling it down moves it with the finger, and let go
 * it goes on down or springs back, as `dragCloses` has it. A press on a
 * control does its own thing, and a tap that toggles the bar presses nothing
 * else. With `fullscreen`, turning a phone on its side goes full screen
 * where the browser lets it, and turning it back leaves.
 *
 * Over the picture the controls' own fills, `--gw-color-surface-lower`, let
 * the picture through as the bar does; `--gw-overlay-controls-fill` sets
 * them, and `--gw-overlay-controls-background` the bar's. A menu, popover,
 * sheet or dialog opened from the bar keeps its solid surface and fills.
 * Under `prefers-reduced-transparency: reduce` the bar, the handle and the
 * fills are solid, unless those properties say otherwise.
 *
 * It marks the stage `data-overlay` while the bar is over it, and the bar
 * `data-over` and `data-hidden`, for the styles it adopts and an app's own.
 * The stage gets `--gw-overlay-controls-height`, the bar's visible height
 * while it's over the picture and showing and `0px` otherwise, so text over
 * the picture can sit just above it.
 * A `gw-control-bar` gets `expandable` while it's over the picture, so it
 * shows its first row until its tab opens the rest. It uses `gw-button` for
 * the handle. Returns a function that stops it and puts the bar back.
 *
 * A finger or a pen held on the bar keeps it up.
 *
 * With `touch`, while its `when` says yes, it works as a phone's video
 * player does. Only the picture shows at first, and a tap anywhere shows or
 * hides the controls, whatever keeps them: it folds a control bar's other
 * rows, and a second quick tap puts back what was there. A `pressable` such
 * as a tile counts as picture, and a control on it still takes its own tap.
 * The app can tell a tap was taken, as its `pointerup` has
 * `defaultPrevented` set; its click is stopped and `dblclick` goes through.
 * With a menu, popover or dialog open from the panel, a tap only closes
 * that. `along` goes over the picture under the bar, the two moving as one
 * panel. The handle stays for a screen reader or a switch, unseen until it's
 * focused. While they're hidden the bar and `along` are `inert`, so the handle
 * is all the keyboard or a screen reader finds, and pressing it moves the
 * focus into the panel. With focus that shows (`:focus-visible`) in the panel,
 * or something open from it, `hideAfter` doesn't hide it. A mouse does what it
 * does without `touch`.
 */
export const overlayControls = (
  bar: HTMLElement,
  {
    stage = bar.parentElement ?? undefined,
    fullscreen,
    hideAfter = 3000,
    stays = () => false,
    pressable,
    ignore,
    handleLabel = "Show the controls",
    always = false,
    touch,
  }: OverlayControlsOptions = {},
): (() => void) => {
  if (stage === undefined) return () => {};

  const sideways = matchMedia(sidewaysQuery);
  const touchScreen = matchMedia("(pointer: coarse)");

  const presses =
    pressable === undefined
      ? overlayPressables
      : `${overlayPressables}, ${pressable}`;

  const controller = new AbortController();
  const { signal } = controller;

  const handle = h("gw-button", {
    class: "gw-overlay-handle",
    icon: chevronUp,
    labels: "hide",
    appearance: "plain",
    variant: "neutral",
    hidden: true,
  });

  handle.textContent = handleLabel;

  const along = touch?.along;

  const when = touch?.when ?? (() => touchScreen.matches && inFullscreen(bar));

  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Set while the `touch` option applies; aborting it stops listening to `along`. */
  let phone: AbortController | undefined;

  /**
   * Where a press on nothing to press began, which a tap there toggles the
   * bar from. `finger` is set for one the `touch` option takes.
   */
  let press:
    | {
        readonly id: number;
        readonly x: number;
        readonly y: number;
        readonly finger?: { readonly at: number; readonly overlay: boolean };
      }
    | undefined;

  /** Whether the press under way toggled the bar, so its click does nothing else. */
  let toggled = false;

  /** Until when a click is a tap the `touch` option took, and does nothing. */
  let takenUntil = Number.NEGATIVE_INFINITY;

  /** When the last tap toggled them, for a second quick one. */
  let tapped = Number.NEGATIVE_INFINITY;

  /** Whether a tap or swipe hid them with the other rows open, to fold as they come back. */
  let folds = false;

  /** The fingers and pens down anywhere, as two make no tap. */
  const fingers = new Set<number>();

  /** Those down on the panel, which keep it up. */
  const held = new Set<number>();

  /** Whether turning the phone on its side put it in full screen. */
  let turned = false;

  /**
   * The one finger pulling the bar down, if it is: where it went down, how
   * far the bar has come, and its last moves for how fast it was going.
   */
  let drag:
    | {
        readonly id: number;
        readonly x0: number;
        y0: number;
        following: boolean;
        distance: number;
        moves: Array<{ readonly at: number; readonly y: number }>;
      }
    | undefined;

  const isOver = () => always || sideways.matches || inFullscreen(bar);

  const isBar = bar.localName === "gw-control-bar";

  /** `along`, while it's part of the panel. */
  const under = () => (phone === undefined ? undefined : along);

  const panel = () => {
    const part = under();

    return part === undefined ? [bar] : [bar, part];
  };

  /** The focused element, if it's in the panel. */
  const focused = () => {
    const active = deepActive();

    return active !== null && panel().some((part) => holds(part, active))
      ? active
      : null;
  };

  /** Whether a menu, popover or dialog is open from the panel. */
  const opened = () => panel().some((part) => anyWithin(part, openSurfaces));

  const keeps = () =>
    (isBar && bar.hasAttribute("expanded")) ||
    panel().some(overlayOpen) ||
    stays();

  /** The panel's height, as last measured. */
  let whole = 0;

  /**
   * Gives the stage the panel's visible height, less what a finger has pulled
   * down, so text over the picture can sit just above it. It reads no layout.
   */
  const write = () => {
    const showing =
      bar.hasAttribute("data-over") && !bar.hasAttribute("data-hidden");

    const height = showing
      ? Math.max(whole - (drag?.following ? drag.distance : 0), 0)
      : 0;

    stage.style.setProperty("--gw-overlay-controls-height", `${height}px`);
  };

  /** Reads the panel's height, which lays the page out, so only as it changes. */
  const measure = () => {
    const part = under();
    const below = part?.offsetHeight ?? 0;

    whole = bar.offsetHeight + below;

    if (part !== undefined) {
      bar.style.setProperty("--gw-overlay-along-height", `${below}px`);

      for (const each of [bar, part]) {
        each.style.setProperty("--gw-overlay-panel-height", `${whole}px`);
      }
    }

    write();
  };

  const resized = new ResizeObserver(measure);

  /** The parts made `inert` here, not one the app had made so already. */
  const inerted = new Set<HTMLElement>();

  /** Takes a part out of the keyboard's and a screen reader's reach, or gives it back. */
  const reach = (part: HTMLElement, reachable: boolean) => {
    if (reachable) {
      if (inerted.delete(part)) part.removeAttribute("inert");
    } else if (!part.hasAttribute("inert")) {
      inerted.add(part);
      part.toggleAttribute("inert", true);
    }
  };

  const show = (hidden: boolean) => {
    if (!hidden && folds) {
      folds = false;
      bar.removeAttribute("expanded");
    }

    const part = under();
    // Asked before `inert` takes the focus away
    const leaving = hidden && phone !== undefined && focused() !== null;

    // It may have moved to another root since it came on
    if (!hidden && part !== undefined) adoptStyles(part, overlayStyles);

    for (const each of panel()) {
      each.toggleAttribute("data-hidden", hidden);

      if (!hidden) each.style.removeProperty("translate");

      if (phone !== undefined) reach(each, !hidden);
    }

    stage.toggleAttribute("data-controls-hidden", hidden);
    handle.hidden = !hidden;

    // The handle is all that's left, so the focus goes there, not to the page
    if (leaving) handle.focus({ preventScroll: true });

    write();
  };

  const sleep = () => {
    timer = undefined;

    if (!isOver()) return;

    // Hiding would take away what the keyboard is on, or what's open
    const used =
      phone !== undefined &&
      (opened() || focused()?.matches(":focus-visible") === true);

    if (keeps() || used || held.size > 0) {
      timer = setTimeout(sleep, hideAfter);

      return;
    }

    show(true);
  };

  /** Starts `hideAfter` again. */
  const rest = () => {
    clearTimeout(timer);
    timer = isOver() ? setTimeout(sleep, hideAfter) : undefined;
  };

  const wake = () => {
    show(false);
    rest();
  };

  /** Hides it at once, unless something keeps it. */
  const hide = () => {
    clearTimeout(timer);
    timer = undefined;

    if (isOver() && !keeps()) show(true);
  };

  /**
   * Hides it for a tap or a swipe, which with the `touch` option wins over
   * everything but an open overlay.
   */
  const dismiss = () => {
    if (phone === undefined) {
      hide();

      return;
    }

    if (opened()) return;

    clearTimeout(timer);
    timer = undefined;
    folds ||= isBar && bar.hasAttribute("expanded");
    show(true);
  };

  // A press on nothing to press can toggle the bar, if it's a tap
  const down = (event: PointerEvent) => {
    toggled = false;
    takenUntil = Number.NEGATIVE_INFINITY;

    const path = event.composedPath();
    const at = { id: event.pointerId, x: event.clientX, y: event.clientY };
    const part = under();

    if (phone !== undefined && event.pointerType !== "mouse") {
      // Up to the stage: it may be focusable itself
      const below = path
        .slice(0, path.indexOf(stage))
        .filter((target) => target instanceof Element);

      // The nearest decides: a pressable tile is picture, even one with a
      // tabindex, and a control on it still takes its own tap
      const nearest = below.find((target) =>
        target.matches(
          pressable === undefined
            ? tapControls
            : `${tapControls}, ${pressable}`,
        ),
      );

      const own =
        nearest !== undefined &&
        (pressable === undefined || !nearest.matches(pressable));

      press =
        fingers.size > 1 ||
        own ||
        (part !== undefined && path.includes(part)) ||
        below.some((target) => target.matches(openSurfaces))
          ? undefined
          : { ...at, finger: { at: event.timeStamp, overlay: opened() } };

      return;
    }

    // Only what's on the picture counts: the stage may be focusable itself,
    // such as with tabindex="0" for shortcutKey's within
    const pressed =
      path.includes(bar) ||
      (part !== undefined && path.includes(part)) ||
      pressedBelow(
        path,
        stage,
        (target) => target instanceof Element && target.matches(presses),
      );

    press = !isOver() || pressed ? undefined : at;
  };

  const move = (event: PointerEvent) => {
    if (
      press?.finger !== undefined &&
      press.id === event.pointerId &&
      Math.hypot(event.clientX - press.x, event.clientY - press.y) >= 10
    ) {
      press = undefined;
    }
  };

  // A mouse moving brings it back; a finger's only moves once it's down
  const stir = (event: PointerEvent) => {
    if (event.pointerType === "mouse") wake();
  };

  const up = (event: PointerEvent) => {
    const pressed = press;

    if (
      pressed === undefined ||
      (pressed.finger !== undefined && pressed.id !== event.pointerId)
    ) {
      return;
    }

    press = undefined;

    if (
      Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) >= 10
    ) {
      return;
    }

    const hidden = bar.hasAttribute("data-hidden");

    if (pressed.finger === undefined) {
      toggled = true;

      if (hidden) wake();
      else hide();

      return;
    }

    // Held longer, it's a long press or a hold rather than a tap
    if (event.timeStamp - pressed.finger.at > 500) return;

    // The app can tell the tap was taken, and its click does nothing
    event.preventDefault();
    takenUntil = event.timeStamp + 400;

    // The open overlay closes itself, and the panel stays as it is
    if (pressed.finger.overlay) {
      if (!hidden) rest();

      return;
    }

    const quick = event.timeStamp - tapped < 500;

    tapped = quick ? Number.NEGATIVE_INFINITY : event.timeStamp;

    if (!hidden) {
      dismiss();

      return;
    }

    // A second quick tap brings back the rows the first one put away
    if (quick) folds = false;

    wake();
  };

  // One the browser takes over, such as to scroll, toggles nothing
  const cancel = () => {
    press = undefined;
  };

  // A press that toggled the bar does nothing else
  const click = (event: Event) => {
    if (event.type === "click" && event.timeStamp <= takenUntil) {
      takenUntil = Number.NEGATIVE_INFINITY;
      event.preventDefault();
      event.stopPropagation();

      return;
    }

    if (!toggled) return;

    event.stopPropagation();

    if (event.type === "click") toggled = false;
  };

  // Using the panel keeps it up, and so does a finger held on it
  const hold = (event: PointerEvent) => {
    wake();

    if (event.pointerType !== "mouse") held.add(event.pointerId);
  };

  const release = (event: PointerEvent) => {
    fingers.delete(event.pointerId);

    if (
      held.delete(event.pointerId) &&
      held.size === 0 &&
      !bar.hasAttribute("data-hidden")
    ) {
      rest();
    }
  };

  const key = (event: KeyboardEvent) => {
    // Enter or Space on the handle presses it: showing them first would take
    // it, and the focus, before its click
    if (
      phone !== undefined &&
      (event.key === "Enter" || event.key === " ") &&
      event.composedPath().includes(handle)
    ) {
      return;
    }

    wake();
  };

  /** Changes how the panel shows with nothing sliding or fading. */
  const atOnce = (change: () => void) => {
    const parts = [bar, handle, ...(along === undefined ? [] : [along])];

    for (const part of parts) part.toggleAttribute("data-at-once", true);

    change();
    // The new styles land while nothing eases them
    bar.getBoundingClientRect();

    for (const part of parts) part.removeAttribute("data-at-once");
  };

  const comeOn = () =>
    atOnce(() => {
      phone = new AbortController();
      press = undefined;
      handle.toggleAttribute("data-unseen", true);
      // Before the app's own key handlers, which may focus into the panel
      document.addEventListener("keydown", key, {
        capture: true,
        signal: phone.signal,
      });

      if (along !== undefined) {
        adoptStyles(along, overlayStyles);

        for (const name of [
          "data-overlay-controls",
          "data-over",
          "data-overlay-along",
          "data-overlay-panel",
        ]) {
          along.toggleAttribute(name, true);
        }

        bar.toggleAttribute("data-overlay-panel", true);
        along.addEventListener("pointerdown", hold, {
          capture: true,
          signal: phone.signal,
        });
        along.addEventListener("pointermove", stir, { signal: phone.signal });
        resized.observe(along, { box: "border-box" });
      }

      // Hidden goes down by this much
      measure();

      if (touch?.startsHidden !== false && !opened()) {
        clearTimeout(timer);
        timer = undefined;
        show(true);
      } else {
        wake();
      }
    });

  const goOff = () =>
    atOnce(() => {
      phone?.abort();
      phone = undefined;
      press = undefined;
      drag = undefined;
      handle.removeAttribute("data-unseen");
      bar.removeAttribute("data-dragging");

      for (const part of inerted) reach(part, true);

      if (along !== undefined) {
        resized.unobserve(along);
        bar.removeAttribute("data-overlay-panel");
        bar.style.removeProperty("--gw-overlay-along-height");
        bar.style.removeProperty("--gw-overlay-panel-height");

        for (const name of [
          "data-overlay-controls",
          "data-over",
          "data-overlay-along",
          "data-overlay-panel",
          "data-hidden",
          "data-dragging",
        ]) {
          along.removeAttribute(name);
        }

        along.style.removeProperty("--gw-overlay-panel-height");
        along.style.removeProperty("translate");

        if (along.getAttribute("style") === "") along.removeAttribute("style");
      }

      wake();
    });

  /** Over the picture or under it, as the window and full screen have it. */
  const place = () => {
    const over = isOver();
    const applies = over && touch !== undefined && when();

    stage.toggleAttribute("data-overlay", over);
    bar.toggleAttribute("data-over", over);

    if (isBar) bar.toggleAttribute("expandable", over);

    // Still on, such as when the phone turns in full screen, it's left as it is
    if (!applies) {
      if (phone === undefined) wake();
      else goOff();
    } else if (phone === undefined) {
      comeOn();
    }

    // Over the picture or off it changes what there is to measure
    measure();
  };

  handle.addEventListener(
    "click",
    () => {
      wake();

      // The handle goes as they show, so the focus moves to the first control
      if (phone !== undefined) {
        panel()
          .flatMap((part) => tabbables(part))[0]
          ?.focus({ preventScroll: true });
      }
    },
    { signal },
  );

  const capture = { capture: true, signal };

  stage.addEventListener("pointerdown", down, capture);
  stage.addEventListener("pointermove", move, capture);
  stage.addEventListener("pointermove", stir, { signal });
  stage.addEventListener("pointerup", up, capture);
  stage.addEventListener("pointercancel", cancel, capture);
  stage.addEventListener("click", click, capture);
  stage.addEventListener("dblclick", click, capture);

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType === "mouse") return;

      // The first finger of a touch, so any still counted lost their lift
      if (event.isPrimary) {
        fingers.clear();
        held.clear();
      }

      fingers.add(event.pointerId);

      // A second finger, wherever it lands, makes it no tap
      if (fingers.size > 1 && press?.finger !== undefined) press = undefined;
    },
    capture,
  );
  document.addEventListener("pointerup", release, capture);
  document.addEventListener("pointercancel", release, capture);

  // A long press that opens a menu of its own isn't a tap
  if (touch !== undefined) {
    stage.addEventListener(
      "contextmenu",
      () => {
        if (press?.finger !== undefined) press = undefined;
      },
      capture,
    );
  }

  const stopSwipes = onSwipe(
    stage,
    (swipe) => {
      if (!isOver() || swipe.fingers !== 1) return;

      if (swipe.direction === "up") wake();
      // A drag down has already settled the bar where it let go
      else if (swipe.direction === "down" && drag === undefined) dismiss();
    },
    // `along` has drags of its own
    {
      ignore:
        ignore === undefined
          ? "[data-overlay-along]"
          : `${ignore}, [data-overlay-along]`,
    },
  );

  /** Lets the bar go: on down off the edge, or back up, as `dragCloses` has it. */
  const letGo = (closes: boolean) => {
    const following = drag?.following === true;

    drag = undefined;

    if (!following) return;

    for (const part of panel()) part.removeAttribute("data-dragging");

    if (closes) dismiss();
    else wake();

    // Under reduced motion it fades out where the finger left it, rather than
    // jump back up first
    if (!bar.hasAttribute("data-hidden") || !reducedMotion()) {
      for (const part of panel()) part.style.removeProperty("translate");
    }
  };

  // A finger pulling the bar down moves it with the finger, then it goes or
  // springs back by how far and how fast it went
  stage.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType !== "touch") return;

      // A second finger isn't pulling the bar
      if (drag !== undefined) {
        letGo(false);

        return;
      }

      const path = event.composedPath();
      const part = under();

      // With the `touch` option, a pull hides them over what keeps them, as a
      // tap does, and `along` has drags of its own
      if (
        !isOver() ||
        bar.hasAttribute("data-hidden") ||
        (phone === undefined ? keeps() : opened()) ||
        (part !== undefined && path.includes(part)) ||
        (ignore !== undefined &&
          path.some(
            (target) => target instanceof Element && target.matches(ignore),
          ))
      ) {
        return;
      }

      drag = {
        id: event.pointerId,
        x0: event.clientX,
        y0: event.clientY,
        following: false,
        distance: 0,
        moves: [{ at: event.timeStamp, y: event.clientY }],
      };
    },
    { capture: true, signal },
  );

  stage.addEventListener(
    "pointermove",
    (event) => {
      if (drag === undefined || event.pointerId !== drag.id) return;

      const dx = event.clientX - drag.x0;
      const dy = event.clientY - drag.y0;

      // It follows once it's plainly a pull down, from there on, so it
      // doesn't jump by the slack
      if (!drag.following) {
        if (dy < 10 || dy < 2 * Math.abs(dx)) return;

        drag.following = true;
        drag.y0 = event.clientY;

        for (const part of panel()) {
          part.toggleAttribute("data-dragging", true);
        }

        clearTimeout(timer);
      }

      drag.distance = Math.min(Math.max(event.clientY - drag.y0, 0), whole);
      drag.moves = [
        ...drag.moves.filter((move) => event.timeStamp - move.at < 100),
        { at: event.timeStamp, y: event.clientY },
      ];

      for (const part of panel()) {
        part.style.translate = `0 ${drag.distance}px`;
      }

      write();
    },
    { signal },
  );

  stage.addEventListener(
    "pointerup",
    (event) => {
      if (drag === undefined || event.pointerId !== drag.id) return;

      const [first] = drag.moves;
      const time = first === undefined ? 0 : event.timeStamp - first.at;

      const velocity =
        first === undefined || time <= 0
          ? 0
          : ((event.clientY - first.y) / time) * 1000;

      const { distance } = drag;

      letGo(dragCloses({ distance, velocity, size: whole }));
    },
    { signal },
  );

  stage.addEventListener(
    "pointercancel",
    (event) => {
      if (drag !== undefined && event.pointerId === drag.id) letGo(false);
    },
    { signal },
  );

  // Using the bar keeps it up
  bar.addEventListener("pointerdown", hold, { capture: true, signal });

  document.addEventListener("keydown", key, { signal });
  sideways.addEventListener("change", place, { signal });

  if (touch !== undefined) {
    // `when` may turn on the pointer or the phone's side, which leave the
    // rest as it is
    const turn = () => {
      if ((isOver() && when()) !== (phone !== undefined)) place();
    };

    touchScreen.addEventListener("change", turn, { signal });
    matchMedia("(orientation: portrait)").addEventListener("change", turn, {
      signal,
    });
  }

  document.addEventListener(
    "fullscreenchange",
    () => {
      if (document.fullscreenElement === null) turned = false;

      place();
    },
    { signal },
  );

  // Browsers mostly let a page go full screen only from a tap, so turning
  // the phone may not be enough; then it stays as it is
  if (fullscreen !== undefined && "orientation" in screen) {
    screen.orientation.addEventListener(
      "change",
      () => {
        if (
          !touchScreen.matches ||
          !document.fullscreenEnabled ||
          bar.getClientRects().length === 0
        ) {
          return;
        }

        const landscape = screen.orientation.type.startsWith("landscape");

        if (landscape && document.fullscreenElement === null) {
          void fullscreen.requestFullscreen().then(
            () => {
              turned = true;
            },
            () => undefined,
          );
        } else if (!landscape && turned) {
          turned = false;
          void document.exitFullscreen().catch(() => undefined);
        }
      },
      { signal },
    );
  }

  adoptStyles(stage, overlayStyles);
  bar.toggleAttribute("data-overlay-controls", true);
  stage.append(handle);
  resized.observe(bar, { box: "border-box" });
  place();

  return () => {
    if (phone !== undefined) goOff();

    controller.abort();
    stopSwipes();
    resized.disconnect();
    clearTimeout(timer);
    handle.remove();
    stage.removeAttribute("data-overlay");
    stage.removeAttribute("data-controls-hidden");
    stage.style.removeProperty("--gw-overlay-controls-height");

    for (const name of [
      "data-overlay-controls",
      "data-over",
      "data-hidden",
      "data-dragging",
    ]) {
      bar.removeAttribute(name);
    }

    bar.style.removeProperty("translate");

    if (isBar) bar.removeAttribute("expandable");
  };
};
