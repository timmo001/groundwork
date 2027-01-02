/**
 * `SheetDrag`, which makes a popup shown as a bottom sheet swipeable and
 * sizable: it adds the bar, follows a finger from anywhere on the sheet,
 * hands the drag over to the content's scrolling and back, and rests at a
 * few sizes. `gw-sheet` uses it, and an app's own bottom sheet laid out with
 * `sheetLayout` can too.
 * Docs: https://groundwork.timmo.dev/components/helpers/#popups
 *
 * It sizes the sheet by its `height`, so the footer stays on screen, and
 * scrolls the content itself once a drag has moved the sheet, since the
 * browser can't hand a touch back.
 *
 * @module
 */
import { sheetDragLayout } from "./adaptive.js";
import { css, h } from "./element.js";
import { adoptStyles } from "./fields.js";
import { deepActive } from "./focus-trap.js";
import { reducedMotion } from "./motion.js";
import type { CloseWay } from "./scrim.js";
import { restoreScrolled, scrolledIn } from "./scrolled.js";
import { type DragMove, dragSpeed, recentMoves } from "./swipe.js";

/**
 * How a bottom sheet sizes: `snap` to its smallest, opening and largest
 * sizes, `free` wherever it's let go, or `none` at its content's height.
 */
export type SheetResize = "snap" | "free" | "none";

/** The size a bottom sheet opens at: `half` the screen, or its `largest`. */
export type SheetOpenAt = "half" | "largest";

/**
 * The options of a `SheetDrag`, read as they're needed, so an element with
 * these properties can pass itself.
 */
export interface SheetDragOptions {
  /** Defaults to `snap`. */
  readonly resize?: SheetResize;
  /**
   * The size it opens at. Changed while it's open, a sheet still at the size
   * it opened at moves to the new one. Defaults to `half`.
   */
  readonly openAt?: SheetOpenAt;
  /** A swipe resists and springs back rather than closing it. */
  readonly noSwipeClose?: boolean;
  /** Hides the bar; the header still drags. */
  readonly noHandle?: boolean;
  /** A press on the bar does nothing. */
  readonly noHandleTap?: boolean;
  /** Where a finger can drag it from: `anywhere`, the default, or the bar and header only. */
  readonly dragFrom?: "anywhere" | "handle";
  /** The bar's name. Defaults to `Size`. */
  readonly handleLabel?: string;
  /** How fast, in pixels a second, a release counts as a quick swipe. Defaults to `500`. */
  readonly swipeSpeed?: number;
  /** How far, in pixels, below its smallest a slow drag closes it, never more than half of it. Defaults to `56`. */
  readonly closeDistance?: number;
}

/**
 * What an element that opens as a bottom sheet takes from its attributes:
 * `SheetDrag`'s options, and the ways of closing it that are turned off.
 */
export interface SheetElementOptions extends Required<SheetDragOptions> {
  /** A press outside does nothing. */
  readonly noOutsideClose: boolean;
  /** Escape and Back don't close it. */
  readonly noBackClose: boolean;
}

/** The `static properties` of an element's `SheetElementOptions`, to spread into its own. */
export const sheetProperties = {
  resize: {},
  openAt: { attribute: "open-at" },
  noSwipeClose: { type: "boolean", attribute: "no-swipe-close" },
  noOutsideClose: { type: "boolean", attribute: "no-outside-close" },
  noBackClose: { type: "boolean", attribute: "no-back-close" },
  noHandle: { type: "boolean", attribute: "no-handle" },
  noHandleTap: { type: "boolean", attribute: "no-handle-tap" },
  dragFrom: { attribute: "drag-from" },
  handleLabel: { attribute: "handle-label" },
  swipeSpeed: { type: "number", attribute: "swipe-speed" },
  closeDistance: { type: "number", attribute: "close-distance" },
} as const;

/** The defaults of an element's `SheetElementOptions`, for its constructor. */
export const sheetDefaults = (
  resize: SheetResize = "snap",
): SheetElementOptions => ({
  resize,
  openAt: "half",
  noSwipeClose: false,
  noOutsideClose: false,
  noBackClose: false,
  noHandle: false,
  noHandleTap: false,
  dragFrom: "anywhere",
  handleLabel: "Size",
  swipeSpeed: 500,
  closeDistance: 56,
});

/**
 * Whether `no-outside-close` or `no-back-close` holds back a person closing it
 * this way.
 */
export const closeHeld = (
  {
    noOutsideClose,
    noBackClose,
  }: Pick<SheetElementOptions, "noOutsideClose" | "noBackClose">,
  way: CloseWay,
) => (way === "outside" && noOutsideClose) || (way === "back" && noBackClose);

/** The elements of a popup a `SheetDrag` works on. */
export interface SheetParts {
  /** The sheet: its height, and how far it's pulled down, are set on it. */
  readonly surface: HTMLElement;
  /** What scrolls, which can be the surface itself. */
  readonly body: HTMLElement;
  /** The heading's row, which drags it, with the bar over it. */
  readonly header?: HTMLElement;
  /** What stays at the bottom, which the smallest size never cuts. */
  readonly footer?: HTMLElement;
  /** The largest height as a CSS length. Defaults to `var(--gw-adaptive-sheet-height, 90dvh)`. */
  readonly largest?: string;
  /** Leaves the bar out of the tab order and from screen readers, where a control can't sit, such as in a menu. */
  readonly quiet?: boolean;
}

interface Sizes {
  readonly min: number;
  readonly open: number;
  readonly max: number;
  /** What of the sheet's height isn't the content's room. */
  readonly chrome: number;
}

interface Drag {
  readonly kind: "touch" | "mouse";
  readonly id: number;
  readonly x0: number;
  readonly y0: number;
  /** Where and when the finger landed on the glass, to count travel from. */
  readonly from: DragMove & { readonly x: number };
  readonly path: ReadonlyArray<Element>;
  /** Whether it moves the content too, not only the sheet: off for the bar. */
  readonly scrolls: boolean;
  /** `watching`: the browser is scrolling the content, and may hand over. */
  state: "pending" | "watching" | "dragging" | "ignored";
  /** Visible height when it started following. */
  start: number;
  sizes?: Sizes;
  /** The height the finger asks for, which can be under the smallest. */
  pos: number;
  /** Where the finger last was on the glass, as `moves` are. */
  lastY: number;
  scroll: number;
  /** Whether it has moved the content itself, so a flick carries on. */
  scrolled: boolean;
  moves: ReadonlyArray<DragMove>;
}

const styles = css`
  ${sheetDragLayout}
`;

/** Sizes closer than this are one, and it's the room of one row. */
const merge = 48;

/** How far a finger moves before it's a drag. */
const slop = 8;

/**
 * Where a finger is on the glass. A keyboard scrolls the visual viewport to
 * the focused field, and `clientY` jumps with it under a still finger, which
 * less the viewport's offset it doesn't. In CSS pixels at any zoom.
 */
const onGlass = (x: number, y: number) => ({
  x: x - (window.visualViewport?.offsetLeft ?? 0),
  y: y - (window.visualViewport?.offsetTop ?? 0),
});

const textFields =
  "textarea:not([readonly]), input:not([readonly], [type=button], [type=checkbox], [type=color], [type=file], [type=image], [type=radio], [type=range], [type=reset], [type=submit]), [contenteditable]:not([contenteditable=false])";

const dragsItself =
  "input[type=range], gw-range, [role=slider], [data-swipe-lock]";

// Whether the browser would pan it up or down, rather than the element
const pansDown = (touchAction: string) =>
  touchAction === "auto" ||
  touchAction === "manipulation" ||
  /pan-(y|up|down)/.test(touchAction);

// The elements whose size is the content's, through any slots
const contentOf = (element: Element) =>
  [...element.children].flatMap((child) =>
    child instanceof HTMLSlotElement
      ? child.assignedElements({ flatten: true })
      : [child],
  );

/**
 * A bottom sheet that's swiped closed and dragged between sizes. Call
 * `attach()` once it's shown as a bottom sheet, `detach()` when it takes
 * another layout, and `stop()` as it closes. While attached, `host` has
 * `--gw-sheet-body-height`, the height its content has to fill. A swipe that
 * closes calls `close`, which either closes it, calling `stop()`, or keeps it
 * open, such as to ask about edits, or returns `false` to refuse, which puts it
 * back where the drag started. With the surface's `data-view` set to
 * `discard`, as `Dismissal` does, it takes its content's height.
 */
export class SheetDrag {
  readonly #host: HTMLElement;

  readonly #parts: SheetParts;

  readonly #options: SheetDragOptions;

  readonly #close: (way: "swipe") => boolean | void;

  readonly #grip = h(
    "div",
    {
      part: "handle",
      "data-sheet-handle": "",
      role: "slider",
      tabindex: "0",
      "aria-orientation": "vertical",
    },
    h("span"),
  );

  // Turns CSS lengths into pixels
  readonly #probe = h("div", { "data-sheet-probe": "", "aria-hidden": "true" });

  /** Set while it follows the sheet, and aborted to stop. */
  #listening: AbortController | undefined;

  /** Whether the surface carries its sizes, which `stop()` leaves on. */
  #sized = false;

  #stop: "min" | "open" | "max" = "open";

  /** The size it opens at, as `openAt` was last taken up. */
  #opensAt: "open" | "max" = "open";

  /** Whether it's still at the size it opened at, so it moves with `openAt`. */
  #following = true;

  /** In `free`, the height it was left at, as a share of the screen. */
  #share: number | undefined;

  #drag: Drag | undefined;

  /** Set when a drag kept it from being fitted, to do once that ends. */
  #unfitted = false;

  #fling = 0;

  #frame = 0;

  #swallowUntil = 0;

  constructor(
    host: HTMLElement,
    parts: SheetParts,
    options: SheetDragOptions,
    close: (way: "swipe") => boolean | void,
  ) {
    this.#host = host;
    this.#parts = parts;
    this.#options = options;
    this.#close = close;
  }

  /**
   * Sizes the sheet and follows drags on it. Call it once the popup is shown
   * as a bottom sheet; calling it again fits the sheet to its content.
   */
  attach() {
    if (this.#listening !== undefined) {
      // A new `openAt` often comes with new content, which can be a frame
      // behind, so it's measured then. Measuring now would end a move under way
      if (this.#wanted !== this.#opensAt || this.#growing) this.#refit();
      else this.layout(true);

      return;
    }

    const { surface } = this.#parts;
    const listening = new AbortController();

    this.#listening = listening;
    this.#sized = true;
    this.#opensAt = this.#wanted;
    this.#following = true;
    this.#stop = this.#opensAt;
    this.#share = undefined;
    this.#unfitted = false;
    adoptStyles(surface, styles);
    surface.toggleAttribute("data-sheet-drag", true);
    surface.removeAttribute("data-sheet-settling");
    surface.style.removeProperty("height");
    surface.style.removeProperty("translate");
    surface.style.boxSizing = "border-box";
    // The sizes are set here, within the screen, whatever caps the popup
    surface.style.maxHeight = "none";
    this.#grip.inert = false;
    this.#listen(listening.signal);

    if (this.#typing) {
      this.#stop = "max";
      this.#following = this.#opensAt === "max";
    }

    this.layout();
  }

  /**
   * Stops following drags as the popup closes, leaving its size, so it leaves
   * from where it is.
   */
  stop() {
    if (this.#listening === undefined) return;

    const { surface, body } = this.#parts;

    this.#listening.abort();
    this.#listening = undefined;
    cancelAnimationFrame(this.#fling);
    cancelAnimationFrame(this.#frame);
    this.#drag = undefined;
    this.#unfitted = false;
    body.style.removeProperty("overflow-y");
    surface.removeAttribute("data-sheet-dragging");
    surface.toggleAttribute("data-sheet-settling", true);
    // Flushed, so it slides out from where the finger left it
    surface.getBoundingClientRect();
    surface.style.removeProperty("translate");
    // Out of the way of the focus a dialog gives as it next opens
    this.#grip.inert = true;
  }

  /** Takes the bar and the sizes off, for a popup taking another layout. */
  detach() {
    this.stop();

    if (!this.#sized) return;

    const { surface, header } = this.#parts;

    this.#sized = false;

    for (const name of ["drag", "settling"]) {
      surface.removeAttribute(`data-sheet-${name}`);
    }

    for (const name of [
      "height",
      "max-height",
      "box-sizing",
      "translate",
      "bottom",
    ]) {
      surface.style.removeProperty(name);
    }

    header?.removeAttribute("data-sheet-header");
    this.#host.style.removeProperty("--gw-sheet-body-height");
    this.#grip.remove();
    this.#probe.remove();
  }

  /**
   * Fits the sheet to its content, the screen and the options, keeping the
   * size it rests at. With `settle`, a move under way carries on.
   */
  layout(settle = false) {
    if (this.#listening === undefined) return;

    if (this.#drag?.state === "dragging") {
      this.#unfitted = true;

      return;
    }

    const { surface } = this.#parts;
    const viewport = window.visualViewport;

    // An on-screen keyboard that covers the page lifts the sheet; a pinched
    // page doesn't
    const keyboard =
      viewport !== null && Math.abs(viewport.scale - 1) < 0.01
        ? Math.max(
            0,
            // Without any scrollbar, which `innerHeight` would count
            document.documentElement.clientHeight -
              viewport.height -
              viewport.offsetTop,
          )
        : 0;

    // A popup that renders its content again drops what was added to it
    if (this.#grip.parentNode !== surface) surface.prepend(this.#grip);

    if (this.#probe.parentNode !== surface) surface.append(this.#probe);

    surface.style.bottom = `${keyboard}px`;
    this.#mark();

    // The question takes the content's place, at its own height
    if (this.#asking) {
      surface.removeAttribute("data-sheet-settling");
      surface.removeAttribute("data-sheet-dragging");
      surface.style.removeProperty("translate");
      surface.style.height = "auto";

      return;
    }

    // How far a move under way has got, for it to turn from there
    const from =
      settle && this.#growing ? getComputedStyle(surface).height : undefined;

    const moves = this.#follow();
    const sizes = this.#sizes();

    const height =
      this.#options.resize === "free" && this.#share !== undefined
        ? Math.min(
            Math.max(this.#share * this.#viewport(), sizes.min),
            sizes.max,
          )
        : sizes[this.#stop];

    // Measuring ended the move, so it's put back where it got to
    if (from !== undefined) {
      surface.removeAttribute("data-sheet-settling");
      surface.style.height = from;
      surface.getBoundingClientRect();
    }

    if (moves || from !== undefined) {
      surface.toggleAttribute("data-sheet-settling", !reducedMotion());
    } else if (!settle) surface.removeAttribute("data-sheet-settling");

    surface.style.height = `${Math.round(height)}px`;
    this.#fill(height, sizes);
    this.#describe(height, sizes);
  }

  get #asking() {
    return this.#parts.surface.dataset.view === "discard";
  }

  /** The size `openAt` names now. */
  get #wanted() {
    return this.#options.openAt === "largest" ? "max" : "open";
  }

  get #typing() {
    const active = deepActive();

    return (
      active !== null && this.#contains(active) && active.matches(textFields)
    );
  }

  /** The move to another height under way, if there is one. */
  get #growing() {
    return this.#parts.surface
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition &&
          animation.transitionProperty === "height",
      );
  }

  /** Takes up an `openAt` changed since, and says whether to move for it. */
  #follow() {
    const opensAt = this.#wanted;

    if (opensAt === this.#opensAt) return false;

    this.#opensAt = opensAt;

    // Half would squash a sheet being typed in, so that stays where it is
    if (opensAt === "open" && this.#typing) this.#following = false;

    if (!this.#following) return false;

    this.#stop = opensAt;
    this.#share = undefined;

    return true;
  }

  #contains(node: Node) {
    for (let at: Node | null = node; at !== null;) {
      if (at === this.#host || at === this.#parts.surface) return true;

      at = at.parentNode ?? (at instanceof ShadowRoot ? at.host : null);
    }

    return false;
  }

  // Shows or hides the bar, and tells the header which it is
  #mark() {
    const { header } = this.#parts;
    const shown = this.#options.noHandle !== true;
    const headed = header !== undefined && header.offsetHeight > 0;

    this.#grip.hidden = !shown;
    this.#grip.toggleAttribute("data-sheet-alone", !headed);
    header?.setAttribute("data-sheet-header", shown ? "handle" : "");
  }

  #viewport() {
    const viewport = window.visualViewport;

    return viewport === null
      ? window.innerHeight
      : viewport.height * viewport.scale;
  }

  /** A CSS length in pixels. */
  #length(value: string) {
    this.#probe.style.height = value;

    return this.#probe.offsetHeight;
  }

  #sizes(): Sizes {
    const { surface, body, header, footer, largest } = this.#parts;
    const scrolled = scrolledIn(body);
    const before = surface.style.height;

    const beforeBody = this.#host.style.getPropertyValue(
      "--gw-sheet-body-height",
    );

    const settling = surface.hasAttribute("data-sheet-settling");

    const top = this.#length("env(safe-area-inset-top, 0px)");

    const cap = Math.min(
      this.#length(largest ?? "var(--gw-adaptive-sheet-height, 90dvh)"),
      this.#viewport() -
        top -
        this.#length("var(--gw-adaptive-sheet-top-gap, 48px)"),
    );

    const half = this.#length("var(--gw-adaptive-sheet-open-height, 50dvh)");
    const least = this.#length("var(--gw-adaptive-sheet-min-height, 25dvh)");

    surface.removeAttribute("data-sheet-settling");
    surface.style.height = "auto";
    // Content sized from this would otherwise hold the sheet at its last size
    this.#host.style.setProperty("--gw-sheet-body-height", `${cap}px`);

    const content = surface.offsetHeight;
    const padding = getComputedStyle(body);

    const chrome =
      content -
      body.clientHeight +
      Number.parseFloat(padding.paddingTop) +
      Number.parseFloat(padding.paddingBottom);

    // The smallest never cuts the header, footer and one row, as on a phone
    // on its side
    const ends =
      (header?.offsetHeight ?? 0) +
      (footer?.offsetHeight ?? 0) +
      Number.parseFloat(getComputedStyle(surface).paddingBottom) +
      merge;

    surface.style.height = before;

    if (beforeBody === "") {
      this.#host.style.removeProperty("--gw-sheet-body-height");
    } else {
      this.#host.style.setProperty("--gw-sheet-body-height", beforeBody);
    }

    restoreScrolled(scrolled);
    surface.getBoundingClientRect();
    surface.toggleAttribute("data-sheet-settling", settling);

    let max = Math.round(Math.min(content, cap));
    let open = Math.round(Math.min(half, max));

    let min =
      least > 0 ? Math.round(Math.min(Math.max(least, ends), open)) : open;

    if (max - open < merge) open = max;

    if (open - min < merge) min = open;

    // Short content has one size, its own
    if (content <= half) min = open = max;

    if (this.#options.resize === "none") min = open = max;

    return { min, open, max, chrome };
  }

  #stops({ min, open, max }: Sizes) {
    return [...new Set([min, open, max])].sort((a, b) => a - b);
  }

  // Tells the content the height it has to fill
  #fill(height: number, { chrome }: Sizes) {
    this.#host.style.setProperty(
      "--gw-sheet-body-height",
      `${Math.max(0, Math.round(height - chrome))}px`,
    );
  }

  #describe(height: number, sizes: Sizes) {
    const share = (value: number) =>
      Math.round((value / this.#viewport()) * 100);

    const fixed = sizes.max === sizes.min || this.#parts.quiet === true;
    const grip = this.#grip;

    grip.setAttribute("aria-label", this.#options.handleLabel ?? "Size");

    // With one size there's nothing to set, so it's only the hint that it
    // drags. Without a `tabindex` it takes no focus from a press either, which
    // nothing hidden from screen readers may have
    if (fixed) {
      grip.removeAttribute("tabindex");
      grip.setAttribute("aria-hidden", "true");
    } else {
      grip.tabIndex = 0;
      grip.removeAttribute("aria-hidden");
    }

    grip.setAttribute("aria-valuemin", String(share(sizes.min)));
    grip.setAttribute("aria-valuemax", String(share(sizes.max)));
    grip.setAttribute("aria-valuenow", String(share(height)));
    grip.setAttribute("aria-valuetext", `${share(height)}%`);
  }

  /**
   * Rests at `height`, moving there with the motion tokens. `by` is who put it
   * there: with `none`, a drag let go without acting, which leaves whether it
   * moves with `openAt` as it was.
   */
  #settle(
    height: number,
    sizes = this.#sizes(),
    by: "person" | "typing" | "none" = "person",
  ) {
    const { surface } = this.#parts;

    const taken = by !== "none" && this.#opensAt !== this.#wanted;
    const was = sizes[this.#stop];

    // Where a person puts it outranks an `openAt` not yet taken up
    if (by !== "none") this.#opensAt = this.#wanted;

    surface.removeAttribute("data-sheet-dragging");
    surface.toggleAttribute("data-sheet-settling", !reducedMotion());
    surface.getBoundingClientRect();
    surface.style.height = `${Math.round(height)}px`;
    surface.style.removeProperty("translate");

    // Equal sizes, such as short content's one, keep the one it opened at, so
    // it stays there as the content grows
    this.#stop = ([this.#opensAt, "open", "max", "min"] as const).reduce(
      (a, b) =>
        Math.abs(sizes[b] - height) < Math.abs(sizes[a] - height) ? b : a,
    );

    if (by === "person" && (this.#options.resize ?? "snap") === "snap") {
      // Left at the size it was at, it follows or not as before
      if (taken || sizes[this.#stop] !== was) {
        this.#following = this.#stop === this.#opensAt;
      }
    }
    // Any other move is the person setting a size, or a text field taking it
    // from the size it opened at, unless one size leaves nowhere to go
    else if (by !== "none" && sizes.min !== sizes.max) {
      this.#following &&= by === "typing" && this.#opensAt === "max";
    }

    // With one size there's nowhere it was let go, so a `free` sheet that
    // opened at its largest still takes it
    this.#share =
      this.#opensAt === "max" && sizes.min === sizes.max
        ? undefined
        : height / this.#viewport();
    this.#fill(height, sizes);
    this.#describe(height, sizes);
  }

  #visible() {
    const { surface } = this.#parts;

    const bottom =
      document.documentElement.clientHeight -
      (Number.parseFloat(surface.style.bottom) || 0);

    return bottom - surface.getBoundingClientRect().top;
  }

  /** Moves the sheet, or the content, by `dy` of finger, positive upward. */
  #apply(drag: Drag, sizes: Sizes, dy: number) {
    const { surface, body } = this.#parts;
    const { min, max } = sizes;
    const before = drag.scroll;

    if (dy > 0) {
      // It grows to its largest first, then the content scrolls
      const grow = Math.min(dy, Math.max(0, max - drag.pos));

      drag.pos += grow;

      if (drag.scrolls && dy > grow) {
        const end = Math.max(0, body.scrollHeight - body.clientHeight);

        drag.scroll = Math.min(drag.scroll + dy - grow, end);
      }
    } else {
      // The content scrolls to its top first, then the sheet comes down
      let down = -dy;

      if (drag.scrolls) {
        const back = Math.min(down, drag.scroll);

        drag.scroll -= back;
        down -= back;
      }

      drag.pos = Math.max(0, drag.pos - down);
    }

    let pull = Math.max(0, min - drag.pos);

    // It won't go, so it gives a little and no more
    if (this.#options.noSwipeClose === true) {
      pull = Math.min(pull * 0.25, 48);
    }

    surface.style.height = `${Math.min(Math.max(drag.pos, min), max)}px`;
    surface.style.translate = pull > 0 ? `0 ${pull}px` : "";

    if (drag.scroll !== before) {
      body.scrollTop = drag.scroll;
      drag.scrolled = true;
    }
  }

  /** A flick that was scrolling by hand carries on, as the browser's would. */
  #carryOn(speed: number) {
    const { body } = this.#parts;
    let last = performance.now();
    let at = body.scrollTop;

    const frame = (now: number) => {
      const passed = Math.max(0, now - last) / 1000;

      last = now;
      at += speed * passed;
      speed *= Math.exp(-passed / 0.325);
      body.scrollTop = at;

      if (Math.abs(speed) > 20 && Math.abs(body.scrollTop - at) < 2) {
        this.#fling = requestAnimationFrame(frame);
      }
    };

    this.#fling = requestAnimationFrame(frame);
  }

  #release(drag: Drag, sizes: Sizes, at: number, lifted: boolean) {
    const { min, max } = sizes;
    const last = drag.moves.at(-1);

    // Toward closing. After 100ms with no move heard, only what it did since
    // counts: next to nothing for a finger that rested, and the swipe's own
    // speed for one that a stalled page heard no more of until it lifted
    const velocity =
      last === undefined
        ? 0
        : dragSpeed(
            at - last.at < 100 ? drag.moves : [last],
            lifted ? { at, y: drag.lastY } : last,
          );

    const speed = this.#options.swipeSpeed ?? 500;
    const { pos } = drag;

    if (pos < min - 0.5) {
      const closes =
        this.#options.noSwipeClose !== true &&
        (velocity > speed ||
          (velocity > -speed &&
            min - pos >= Math.min(this.#options.closeDistance ?? 56, min / 2)));

      if (closes) {
        const refused = this.#close("swipe") === false;

        // Asking about edits, it keeps the size it had, to go back to
        if (this.#listening === undefined || this.#asking) return;

        // Refused, it goes back to where it was
        if (refused) {
          // What arrived mid-drag mustn't change which size it was at
          const now = this.#unfitted ? sizes : this.#sizes();

          this.#settle(this.#rested(drag, now), now, "none");

          return;
        }
      }

      this.#settle(min, sizes);

      return;
    }

    const here = Math.min(pos, max);

    // A flick through the content carries on
    if (drag.scrolled && here >= max - 1) {
      this.#settle(max, sizes);

      if (Math.abs(velocity) > 50) this.#carryOn(-velocity);

      return;
    }

    if ((this.#options.resize ?? "snap") !== "snap") {
      this.#settle(here, sizes);

      return;
    }

    const stops = this.#stops(sizes);
    let target: number;

    if (velocity > speed) {
      target = stops.findLast((stop) => stop < here - 1) ?? min;
    } else if (velocity < -speed) {
      target = stops.find((stop) => stop > here + 1) ?? max;
    } else {
      target = stops.reduce((a, b) =>
        Math.abs(b - here) < Math.abs(a - here) ? b : a,
      );
    }

    this.#settle(target, sizes);
  }

  // Whether it went through a dialog or popup opened from inside, which has
  // its own drags
  #nested(path: ReadonlyArray<EventTarget>) {
    return path
      .slice(0, path.indexOf(this.#parts.surface))
      .some(
        (target) =>
          target instanceof Element &&
          target.matches("dialog[open], :popover-open"),
      );
  }

  /**
   * What a drag that started on `drag.path`, going this way, is: the sheet's,
   * the browser's scrolling to watch, or nobody's business.
   */
  #takes(drag: Drag, up: boolean): "drag" | "watch" | "ignore" {
    const { surface, body, header } = this.#parts;

    if (this.#nested(drag.path)) return "ignore";

    if (
      drag.path.includes(this.#grip) ||
      (header !== undefined && drag.path.includes(header))
    ) {
      return "drag";
    }

    if (this.#options.dragFrom === "handle") return "ignore";

    const active = deepActive();
    let answer: "drag" | "watch" = "drag";

    for (const element of drag.path) {
      if (
        element !== surface &&
        (element.matches(dragsItself) ||
          (element === active && element.matches(textFields)) ||
          // A row drawn again since the touch began has no style to read
          (element.isConnected &&
            !pansDown(getComputedStyle(element).touchAction)))
      ) {
        return "ignore";
      }

      if (element.scrollHeight > element.clientHeight + 1) {
        const { overflowY } = getComputedStyle(element);

        if (overflowY === "auto" || overflowY === "scroll") {
          const more =
            element.scrollHeight - element.clientHeight - element.scrollTop > 1;

          if (element !== body) {
            // Something scrolling inside keeps the ways it can still go
            if (up ? more : element.scrollTop > 0) return "ignore";
          } else if (
            up
              ? this.#visible() >= this.#sizes().max - 1
              : element.scrollTop > 0
          ) {
            answer = "watch";
          }
        }
      }

      if (element === surface) break;
    }

    // Selected text under the finger is being moved, or its handles are
    const selection = window.getSelection();

    if (selection !== null && !selection.isCollapsed && selection.rangeCount) {
      const box = selection.getRangeAt(0).getBoundingClientRect();

      if (
        drag.x0 >= box.left - 16 &&
        drag.x0 <= box.right + 16 &&
        drag.y0 >= box.top - 16 &&
        drag.y0 <= box.bottom + 16
      ) {
        return "ignore";
      }
    }

    return answer;
  }

  #start(event: Event, kind: Drag["kind"], id: number, x: number, y: number) {
    cancelAnimationFrame(this.#fling);

    if (this.#asking) return;

    const path = event
      .composedPath()
      .filter((target) => target instanceof Element);

    // A dialog's backdrop is the dialog to events, though not part of the sheet
    if (path[0] === this.#parts.surface) {
      const box = this.#parts.surface.getBoundingClientRect();

      if (x < box.left || x > box.right || y < box.top || y > box.bottom)
        return;
    }

    const from = { at: event.timeStamp, ...onGlass(x, y) };

    this.#drag = {
      kind,
      id,
      x0: x,
      y0: y,
      from,
      path,
      scrolls: path.includes(this.#parts.body),
      state: "pending",
      start: 0,
      pos: 0,
      lastY: from.y,
      scroll: 0,
      scrolled: false,
      moves: [],
    };
  }

  /**
   * Starts following the finger, with the sheet where it is for a finger at
   * `y` and its speed counted from `since`.
   */
  #take(drag: Drag, y: number, since: DragMove) {
    const { surface, body } = this.#parts;
    const start = this.#visible();
    const sizes = this.#sizes();

    drag.sizes = sizes;
    drag.start = start;
    drag.pos = start;
    drag.state = "dragging";
    drag.lastY = y;
    drag.moves = [since];
    surface.toggleAttribute("data-sheet-dragging", true);
    surface.removeAttribute("data-sheet-settling");
    surface.style.height = `${Math.min(start, sizes.max)}px`;
    // Once, for the room it can grow to, rather than on every move
    this.#fill(sizes.max, sizes);
    drag.scroll = body.scrollTop;
  }

  /**
   * Moves a drag on, and says whether the sheet has it. Where it `lifted`
   * isn't one of its moves, which say when the finger last moved.
   */
  #move(clientX: number, clientY: number, at: number, lifted = false) {
    const drag = this.#drag;
    const { body } = this.#parts;

    if (drag === undefined || drag.state === "ignored") return false;

    const { x, y } = onGlass(clientX, clientY);

    if (drag.state === "watching") {
      const down = y > drag.lastY;

      drag.lastY = y;

      // The content reached its top and the finger went on down: the sheet's
      if (down && body.scrollTop <= 0) {
        // Ours from here, so the browser mustn't scroll it as well
        body.style.overflowY = "hidden";
        // From here on, as what came before scrolled the content
        this.#take(drag, y, { at, y });

        return true;
      }

      return false;
    }

    if (drag.state === "pending") {
      const dx = x - drag.from.x;
      const dy = y - drag.from.y;

      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return false;

      if (Math.abs(dx) > Math.abs(dy)) {
        if (Math.hypot(dx, dy) >= slop) drag.state = "ignored";

        return false;
      }

      const takes = this.#takes(drag, dy < 0);

      if (takes !== "drag") {
        drag.state = takes === "watch" ? "watching" : "ignored";
        drag.lastY = y;

        return false;
      }

      // Held back from scrolling at once, followed once it's plainly a drag
      if (Math.abs(dy) < slop) return true;

      // Only the slack comes off: a stalled page's first move can be most of
      // the swipe, so the rest of it is applied below
      this.#take(drag, drag.from.y + slop * Math.sign(dy), drag.from);
    }

    const dy = drag.lastY - y;

    drag.lastY = y;

    if (!lifted) drag.moves = recentMoves(drag.moves, { at, y });

    if (drag.sizes !== undefined) this.#apply(drag, drag.sizes, dy);

    return true;
  }

  /**
   * Ends a drag, counting where it lifted if that was heard: a stalled page
   * hears few moves before it, or none. Says whether the sheet had it.
   */
  #end(at: number, lift?: { clientX: number; clientY: number }) {
    // Scrolling it only watched is the browser's, so the lift takes nothing
    const lifted = lift !== undefined && this.#drag?.state !== "watching";

    if (lifted) this.#move(lift.clientX, lift.clientY, at, true);

    const drag = this.#drag;

    this.#drag = undefined;
    this.#parts.body.style.removeProperty("overflow-y");

    if (drag?.state !== "dragging" || drag.sizes === undefined) return false;

    this.#swallowUntil = performance.now() + 400;
    this.#release(drag, drag.sizes, at, lifted);
    this.#catchUp();

    return true;
  }

  /** Lets a drag go without acting on it, back to where it rested. */
  #cancel() {
    const drag = this.#drag;

    if (drag === undefined) return;

    const dragging = drag.state === "dragging";

    drag.state = "ignored";
    this.#parts.body.style.removeProperty("overflow-y");

    if (!dragging) return;

    this.#swallowUntil = performance.now() + 400;

    // As above, the sizes from before anything arrived
    const sizes = (this.#unfitted && drag.sizes) || this.#sizes();

    this.#settle(this.#rested(drag, sizes), sizes, "none");
    this.#catchUp();
  }

  // Where it rested before a drag: a `snap` sheet's size, though the drag
  // may have caught it part way there
  #rested(drag: Drag, sizes: Sizes) {
    return (this.#options.resize ?? "snap") === "snap"
      ? sizes[this.#stop]
      : Math.min(Math.max(drag.start, sizes.min), sizes.max);
  }

  /** Fits what a drag held off, once it has ended. */
  #catchUp() {
    if (!this.#unfitted) return;

    this.#unfitted = false;
    this.#refit();
  }

  /** A press on the bar steps through the sizes, for anyone who can't drag. */
  #tap() {
    if (this.#options.noHandleTap === true) return;

    const sizes = this.#sizes();
    const stops = this.#stops(sizes);
    // Where it's heading, so a press during a move steps on from there
    const here = Number.parseFloat(this.#parts.surface.style.height);

    if (stops.length < 2) return;

    this.#settle(stops.find((stop) => stop > here + 2) ?? sizes.min, sizes);
  }

  #key(event: KeyboardEvent) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.#tap();

      return;
    }

    const sizes = this.#sizes();
    const here = Number.parseFloat(this.#parts.surface.style.height);
    const stops = this.#stops(sizes);
    const step = this.#viewport() * 0.1;
    const free = this.#options.resize === "free";
    let target: number;

    if (event.key === "Home") target = sizes.min;
    else if (event.key === "End") target = sizes.max;
    else if (["ArrowUp", "ArrowRight", "PageUp"].includes(event.key)) {
      target = free
        ? Math.min(here + step, sizes.max)
        : (stops.find((stop) => stop > here + 2) ?? sizes.max);
    } else if (["ArrowDown", "ArrowLeft", "PageDown"].includes(event.key)) {
      target = free
        ? Math.max(here - step, sizes.min)
        : (stops.findLast((stop) => stop < here - 2) ?? sizes.min);
    } else return;

    event.preventDefault();
    this.#settle(target, sizes);
  }

  // Fits the sheet again on the next frame, after any move under way, unless
  // it has a new `openAt` to turn to
  #refit() {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => {
      const growing = this.#growing;

      // Measuring would cut the move short
      if (
        growing === undefined ||
        (this.#following && this.#wanted !== this.#opensAt)
      ) {
        this.layout(true);
      } else {
        growing.finished.then(
          () => this.#refit(),
          () => undefined,
        );
      }
    });
  }

  #listen(signal: AbortSignal) {
    const { surface, body, header, footer } = this.#parts;

    const on = <Name extends keyof HTMLElementEventMap>(
      type: Name,
      listener: (event: HTMLElementEventMap[Name]) => void,
      options?: AddEventListenerOptions,
    ) => surface.addEventListener(type, listener, { ...options, signal });

    const move = (event: TouchEvent) => {
      if (this.#drag?.kind !== "touch") return;

      const touch = [...event.touches].find(
        (each) => each.identifier === this.#drag?.id,
      );

      if (
        touch !== undefined &&
        this.#move(touch.clientX, touch.clientY, event.timeStamp) &&
        event.cancelable
      ) {
        event.preventDefault();
      }
    };

    const end = (event: TouchEvent) => {
      if (this.#drag?.kind !== "touch") return;

      const touch = [...event.changedTouches].find(
        (each) => each.identifier === this.#drag?.id,
      );

      // With no move heard the browser takes it for a tap, and once the sheet
      // has closed that would press what's underneath
      if (
        touch !== undefined &&
        this.#end(event.timeStamp, touch) &&
        event.cancelable
      ) {
        event.preventDefault();
      }
    };

    const cancel = () => {
      this.#cancel();
      this.#drag = undefined;
    };

    // A list that draws its rows again, as a virtual one does while it
    // scrolls, can take the row under the finger out of the page, and its
    // touch events then reach only the row
    let followed: AbortController | undefined;

    const follow = (target: EventTarget) => {
      followed?.abort();
      followed = new AbortController();

      const options = {
        signal: AbortSignal.any([signal, followed.signal]),
        passive: false,
      };

      for (const [type, listener] of [
        ["touchmove", move],
        ["touchend", end],
        ["touchcancel", cancel],
      ] as const) {
        target.addEventListener(
          type,
          (event) => {
            if (
              event instanceof TouchEvent &&
              target instanceof Node &&
              !target.isConnected
            ) {
              listener(event);
            }
          },
          options,
        );
      }
    };

    on(
      "touchstart",
      (event) => {
        this.#swallowUntil = 0;

        const [touch] = event.changedTouches;

        if (event.touches.length > 1 || touch === undefined) {
          this.#cancel();

          return;
        }

        this.#start(
          event,
          "touch",
          touch.identifier,
          touch.clientX,
          touch.clientY,
        );

        const [target] = event.composedPath();

        if (target !== undefined) follow(target);
      },
      { passive: true },
    );
    on("touchmove", move, { passive: false });
    on("touchend", end);
    on("touchcancel", cancel);

    // A mouse drags by the bar or header only
    on("pointerdown", (event) => {
      if (event.pointerType === "touch" || event.button !== 0) return;

      this.#swallowUntil = 0;

      const path = event.composedPath();

      const grip = path.includes(this.#grip)
        ? this.#grip
        : header !== undefined && path.includes(header)
          ? header
          : undefined;

      if (
        grip === undefined ||
        this.#nested(path) ||
        path.some(
          (target) =>
            target instanceof Element &&
            target.matches("a, button, gw-button, input, label, select"),
        )
      ) {
        return;
      }

      this.#start(
        event,
        "mouse",
        event.pointerId,
        event.clientX,
        event.clientY,
      );
      event.preventDefault();
      // A mouse isn't held to what it pressed, so the first move up would leave
      grip.setPointerCapture(event.pointerId);

      this.#grip.focus({ preventScroll: true });
    });

    const mouse = (event: PointerEvent) =>
      this.#drag?.kind === "mouse" && event.pointerId === this.#drag.id;

    on("pointermove", (event) => {
      if (!mouse(event)) return;

      // Let go outside the window, a release can go unheard
      if (event.buttons === 0) this.#end(event.timeStamp);
      else this.#move(event.clientX, event.clientY, event.timeStamp);
    });
    on("pointerup", (event) => {
      if (mouse(event)) this.#end(event.timeStamp, event);
    });
    // The browser taking a touch over to scroll also cancels its pointer
    on("pointercancel", (event) => {
      if (!mouse(event)) return;

      this.#cancel();
      this.#drag = undefined;
    });

    // The click that ends a drag presses nothing
    on(
      "click",
      (event) => {
        if (performance.now() > this.#swallowUntil) return;

        event.stopPropagation();
        event.preventDefault();
      },
      { capture: true },
    );

    this.#grip.addEventListener("click", () => this.#tap(), { signal });
    this.#grip.addEventListener("keydown", (event) => this.#key(event), {
      signal,
    });

    // Typing takes it to its largest, so the keyboard doesn't squash it
    const typing = (event: Event) => {
      const [target] = event.composedPath();

      if (
        target instanceof Element &&
        target.matches(textFields) &&
        !this.#asking &&
        !this.#nested(event.composedPath())
      ) {
        const sizes = this.#sizes();

        this.#settle(sizes.max, sizes, "typing");
      }
    };

    on("focusin", typing);

    // Focus moving within a shadow root is heard only there, such as from a
    // list to its search field
    const root = body.getRootNode();

    if (root instanceof ShadowRoot && root !== surface.getRootNode()) {
      root.addEventListener("focusin", typing, { signal });
    }

    const relayout = () => {
      this.layout();

      const active = deepActive();

      // The keyboard opening shouldn't leave the field being typed in unseen
      if (active !== null && this.#contains(active)) {
        if (active.matches(textFields)) {
          active.scrollIntoView({ block: "nearest" });
        }
      }
    };

    window.addEventListener("resize", relayout, { signal });
    window.visualViewport?.addEventListener("resize", relayout, { signal });
    window.visualViewport?.addEventListener("scroll", relayout, { signal });
    // A second finger anywhere, not only on the sheet
    document.addEventListener(
      "touchstart",
      (event) => {
        if (event.touches.length > 1) this.#cancel();
      },
      { capture: true, passive: true, signal },
    );

    const resized = new ResizeObserver(() => this.#refit());

    const observe = () => {
      resized.disconnect();

      for (const part of [body, header, footer]) {
        if (part === undefined) continue;

        for (const element of contentOf(part)) {
          if (element !== this.#grip && element !== this.#probe) {
            resized.observe(element);
          }
        }
      }
    };

    const added = new MutationObserver(() => {
      observe();
      this.#refit();
    });

    observe();
    added.observe(body, { childList: true });
    on("slotchange", () => {
      observe();
      this.#refit();
    });
    signal.addEventListener("abort", () => {
      resized.disconnect();
      added.disconnect();
    });
  }
}
