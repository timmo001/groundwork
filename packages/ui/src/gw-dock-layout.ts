/**
 * `gw-dock-layout`: an app's frame, a main area between side panes docked
 * at its edges that someone resizes and hides, which open as sheets on a
 * narrow screen.
 * Docs: https://groundwork.timmo.dev/components/dock-layout
 *
 * @module
 */
import { sheetQuery } from "./adaptive.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import type { GwResizeHandle } from "./gw-resize-handle.js";
import type {} from "./gw-sheet.js";
import { shortcutKey } from "./keys.js";
import { keep, keptAt, sizesOf } from "./kept.js";
import { reducedMotion } from "./motion.js";
import { on } from "./on.js";
import {
  sheetDefaults,
  type SheetOpenAt,
  type SheetResize,
} from "./sheet-drag.js";
import { base } from "./styles.js";

/** A side of a `gw-dock-layout`. */
export type DockSide = "start" | "end";

const sides: readonly DockSide[] = ["start", "end"];

/** Where a side's sheet opens from; `edge` is the pane's own side. */
export type DockSheetSide = "edge" | "auto" | "bottom";

/** The sheets' parts, each exported as `start-sheet-*` and `end-sheet-*`. */
const sheetParts = [
  "surface",
  "header",
  "close",
  "heading",
  "body",
  "scrim",
  "handle",
  "back",
  "footer",
  "discard",
  "discard-question",
  "discard-actions",
  "discard-keep",
  "discard-confirm",
] as const;

/** A side's widths in pixels: its default, least and most. */
interface Limits {
  readonly width: number;
  readonly min: number;
  readonly max: number;
}

/** One side's pane, handle and sheet, and what it's doing. */
interface Pane {
  readonly side: DockSide;
  readonly slot: HTMLSlotElement;
  readonly aside: HTMLElement;
  readonly handle: GwResizeHandle;
  readonly sheet: HTMLElementTagNameMap["gw-sheet"];
  query: MediaQueryList | undefined;
  /** Whether it's a sheet now, below its breakpoint. */
  narrow: boolean;
  /** The width someone chose, kept under `storage-key`; the default without one. */
  chosen: number | undefined;
  /** The width it's drawn at now, squeezed to fit the window. */
  drawn: number;
  /** The width its handle is passing through, while it's dragged or glides. */
  passing: number | undefined;
  /** Whether a press holds its handle, which may then drag it shut. */
  held: boolean;
  /** The width it was drawn at as the press began, since only narrowing it drags it shut. */
  from: number;
  /** The control outside the pane that last showed or hid it, for focus to go back to. */
  toggler: HTMLElement | undefined;
  /** What `toggle` last said, so it fires only on a change. */
  said: string | undefined;
}

/**
 * The widths two panes get beside a main area that keeps `room` free:
 * the end pane yields first, down to its least, then the start, then the
 * end below its least, then the start.
 */
const fit = (
  room: number,
  wanted: Readonly<Record<DockSide, number>>,
  min: Readonly<Record<DockSide, number>>,
) => {
  let over = wanted.start + wanted.end - Math.max(0, room);
  let { start, end } = wanted;

  const cut = (width: number, floor: number) => {
    const by = Math.max(0, Math.min(over, width - floor));

    over -= by;

    return width - by;
  };

  end = cut(end, min.end);
  start = cut(start, min.start);
  end = cut(end, 0);
  start = cut(start, 0);

  return { start, end };
};

const clamp = (value: number, { min, max }: Limits) =>
  Math.min(max, Math.max(min, value));

/**
 * An app's frame: a main area between side panes docked at its edges, such
 * as a list of conversations at the start and a details panel at the end,
 * each a scroller of its own. It fills its container, so give that a
 * height, such as the window's below an app bar. For a column beside a
 * scrolling page, such as a wiki's, use `gw-side-layout` instead.
 *
 * Each pane has a `gw-resize-handle` on its inner edge: drag it, press it
 * for a menu, or use the arrow keys, and double click it to reset. Dragged
 * under half its least width, a pane snaps shut. `start-collapsed` and
 * `end-collapsed` hide a pane, sliding it out, and the main area glides
 * into the room; `toggle()`, `show()` and `close()` do the same from an app's own
 * buttons, and `start-shortcut` and `end-shortcut` from a key. When the
 * window is too narrow for both panes at their widths and `main-min` for
 * the main area, the end pane gives way first, then the start, without
 * forgetting the width someone chose.
 *
 * Below a side's breakpoint, its pane leaves the frame and opens as a
 * `gw-sheet` from its edge instead; what's in it stays mounted as it moves.
 * `start-sheet-side` and `end-sheet-side` open one from the bottom instead,
 * and the other `*-sheet-*` attributes set how that sheet behaves.
 * `storage-key` keeps each side's width and whether it's hidden.
 *
 * @element gw-dock-layout
 * @summary An app's frame: a main area between resizable side panes, sheets on a phone.
 *
 * @attr {string} start-label - The start pane's accessible name, its handle's and its sheet's heading. Defaults to `Navigation`.
 * @attr {string} end-label - The end pane's accessible name, its handle's and its sheet's heading. Defaults to `Panel`.
 * @attr {string} start-width - The start pane's default width, as a CSS length. Defaults to `--gw-dock-layout-start-width`, or `16rem`.
 * @attr {string} end-width - The end pane's default width, as a CSS length. Defaults to `--gw-dock-layout-end-width`, or `24rem`.
 * @attr {string} start-min - The least the start pane is dragged to. Defaults to `12rem`.
 * @attr {string} end-min - The least the end pane is dragged to. Defaults to `18rem`.
 * @attr {string} start-max - The most the start pane is dragged to. Defaults to no limit but the room.
 * @attr {string} end-max - The most the end pane is dragged to. Defaults to no limit but the room.
 * @attr {string} main-min - The least room the main area keeps while panes are docked. Defaults to `--gw-dock-layout-main-min`, or `36rem`.
 * @attr {boolean} start-collapsed - Hides the docked start pane.
 * @attr {boolean} end-collapsed - Hides the docked end pane.
 * @attr {string} start-below - The viewport width, as a CSS length, below which the start pane is a sheet; it's one under 500px tall too. Defaults to 600px; `0` keeps it docked.
 * @attr {string} end-below - The viewport width, as a CSS length, below which the end pane is a sheet; it's one under 500px tall too. Defaults to `60rem`; `0` keeps it docked.
 * @attr {"edge"|"auto"|"bottom"} start-sheet-side - Where the start pane's sheet opens from: `edge`, the pane's own side; `auto`, the bottom where popups open as bottom sheets and the pane's side elsewhere; or `bottom`. Defaults to `edge`.
 * @attr {"edge"|"auto"|"bottom"} end-sheet-side - The same for the end pane's sheet. Defaults to `edge`.
 * @attr {"half"|"largest"} start-sheet-open-at - The start sheet's `open-at`, as a bottom sheet. Defaults to `half`.
 * @attr {"half"|"largest"} end-sheet-open-at - The end sheet's `open-at`. Defaults to `half`.
 * @attr {"snap"|"free"|"none"} start-sheet-resize - The start sheet's `resize`, as a bottom sheet. Defaults to `snap`.
 * @attr {"snap"|"free"|"none"} end-sheet-resize - The end sheet's `resize`. Defaults to `snap`.
 * @attr {"anywhere"|"handle"} start-sheet-drag-from - The start sheet's `drag-from`, as a bottom sheet. Defaults to `anywhere`.
 * @attr {"anywhere"|"handle"} end-sheet-drag-from - The end sheet's `drag-from`. Defaults to `anywhere`.
 * @attr {boolean} start-sheet-ask-before-close - The start sheet's `ask-before-close`.
 * @attr {boolean} end-sheet-ask-before-close - The end sheet's `ask-before-close`.
 * @attr {string} start-shortcut - A key that shows or hides the start pane, such as `[`, never while typing. Defaults to none.
 * @attr {string} end-shortcut - A key that shows or hides the end pane, such as `]`, never while typing. Defaults to none.
 * @attr {string} storage-key - Keeps each pane's width and whether it's hidden under this key, and puts them back.
 * @attr {boolean} live - For panes over something being watched: the sheets' backdrop dims the page by 15% rather than 40%.
 * @attr {string} close-label - The sheets' close button's name, for an app in another language. Defaults to `Close`.
 * @attr {string} handle-label - A bottom sheet's bar's name. Defaults to `Size`.
 * @attr {string} discard-question - What `*-sheet-ask-before-close` asks. Defaults to `Discard your changes?`.
 * @attr {string} keep-label - Its button that goes back to editing. Defaults to `Keep editing`.
 * @attr {string} discard-label - Its button that closes without saving. Defaults to `Discard`.
 * @attr {string} increase-label - The handles' Wider entry. Defaults to `Wider`.
 * @attr {string} decrease-label - The handles' Narrower entry. Defaults to `Narrower`.
 * @attr {string} reset-label - The handles' Reset size entry. Defaults to `Reset size`.
 * @attr {boolean} start-narrow - Set while the start pane is a sheet. Read-only.
 * @attr {boolean} end-narrow - Set while the end pane is a sheet. Read-only.
 * @attr {boolean} start-open - Set while the start pane shows, docked or as an open sheet, such as for a button's `aria-expanded`. Read-only.
 * @attr {boolean} end-open - Set while the end pane shows, docked or as an open sheet. Read-only.
 *
 * @slot - The main area, which always stays in place.
 * @slot start - The start pane's content, such as a `gw-nav-list`.
 * @slot end - The end pane's content.
 *
 * @csspart layout - The frame holding the panes and the main area.
 * @csspart main - The main area's wrapper, which scrolls.
 * @csspart start - The docked start pane, an `<aside>`, which scrolls.
 * @csspart end - The docked end pane, an `<aside>`, which scrolls.
 * @csspart start-handle - The start pane's `gw-resize-handle`, which takes its `--gw-resize-handle-*` properties.
 * @csspart end-handle - The end pane's `gw-resize-handle`.
 * @csspart start-sheet - The sheet the start pane opens in when narrow, a `gw-sheet`, which takes its `--gw-sheet-*` properties.
 * @csspart start-sheet-surface - The start sheet's surface.
 * @csspart start-sheet-header - The start sheet's header.
 * @csspart start-sheet-close - The start sheet's close button, a `gw-button`.
 * @csspart start-sheet-heading - The start sheet's heading.
 * @csspart start-sheet-body - The start sheet's content.
 * @csspart start-sheet-scrim - The start sheet's clear layer over the page, which takes a click outside.
 * @csspart start-sheet-handle - The start sheet's bar, as a bottom sheet.
 * @csspart start-sheet-back - The start sheet's Back button.
 * @csspart start-sheet-footer - The start sheet's footer.
 * @csspart start-sheet-discard - The start sheet's view that asks before discarding.
 * @csspart start-sheet-discard-question - Its question.
 * @csspart start-sheet-discard-actions - Its buttons' row.
 * @csspart start-sheet-discard-keep - The button that goes back to editing.
 * @csspart start-sheet-discard-confirm - The button that discards.
 * @csspart end-sheet - The sheet the end pane opens in when narrow, a `gw-sheet`.
 * @csspart end-sheet-surface - The end sheet's surface.
 * @csspart end-sheet-header - The end sheet's header.
 * @csspart end-sheet-close - The end sheet's close button, a `gw-button`.
 * @csspart end-sheet-heading - The end sheet's heading.
 * @csspart end-sheet-body - The end sheet's content.
 * @csspart end-sheet-scrim - The end sheet's clear layer over the page.
 * @csspart end-sheet-handle - The end sheet's bar, as a bottom sheet.
 * @csspart end-sheet-back - The end sheet's Back button.
 * @csspart end-sheet-footer - The end sheet's footer.
 * @csspart end-sheet-discard - The end sheet's view that asks before discarding.
 * @csspart end-sheet-discard-question - Its question.
 * @csspart end-sheet-discard-actions - Its buttons' row.
 * @csspart end-sheet-discard-keep - The button that goes back to editing.
 * @csspart end-sheet-discard-confirm - The button that discards.
 *
 * @cssprop --gw-dock-layout-background - The panes' surface. Defaults to `--gw-color-surface-lower`.
 * @cssprop --gw-dock-layout-border-color - The line on each pane's inner edge. Defaults to `--gw-color-border-quiet`.
 * @cssprop --gw-dock-layout-start-width - The start pane's default width, where `start-width` isn't set. Defaults to `16rem`.
 * @cssprop --gw-dock-layout-end-width - The end pane's default width, where `end-width` isn't set. Defaults to `24rem`.
 * @cssprop --gw-dock-layout-main-min - The main area's least room, where `main-min` isn't set. Defaults to `36rem`.
 *
 * @fires {CustomEvent<{ side: "start" | "end", showing: boolean, narrow: boolean }>} toggle - When a pane shows or hides, docked or as a sheet, or crosses its breakpoint.
 * @fires {CustomEvent<{ side: "start" | "end", width: number, reset: boolean }>} resize - When someone settles a pane's width, in pixels, or resets it to its default.
 */
export class GwDockLayout extends GwElement {
  static override properties = {
    startLabel: { attribute: "start-label" },
    endLabel: { attribute: "end-label" },
    startWidth: { attribute: "start-width" },
    endWidth: { attribute: "end-width" },
    startMin: { attribute: "start-min" },
    endMin: { attribute: "end-min" },
    startMax: { attribute: "start-max" },
    endMax: { attribute: "end-max" },
    mainMin: { attribute: "main-min" },
    startCollapsed: {
      type: "boolean",
      attribute: "start-collapsed",
      reflect: true,
    },
    endCollapsed: {
      type: "boolean",
      attribute: "end-collapsed",
      reflect: true,
    },
    startBelow: { attribute: "start-below" },
    endBelow: { attribute: "end-below" },
    startSheetSide: { attribute: "start-sheet-side" },
    endSheetSide: { attribute: "end-sheet-side" },
    startSheetOpenAt: { attribute: "start-sheet-open-at" },
    endSheetOpenAt: { attribute: "end-sheet-open-at" },
    startSheetResize: { attribute: "start-sheet-resize" },
    endSheetResize: { attribute: "end-sheet-resize" },
    startSheetDragFrom: { attribute: "start-sheet-drag-from" },
    endSheetDragFrom: { attribute: "end-sheet-drag-from" },
    startSheetAskBeforeClose: {
      type: "boolean",
      attribute: "start-sheet-ask-before-close",
    },
    endSheetAskBeforeClose: {
      type: "boolean",
      attribute: "end-sheet-ask-before-close",
    },
    startShortcut: { attribute: "start-shortcut" },
    endShortcut: { attribute: "end-shortcut" },
    storageKey: { attribute: "storage-key" },
    live: { type: "boolean", reflect: true },
    closeLabel: { attribute: "close-label" },
    handleLabel: { attribute: "handle-label" },
    discardQuestion: { attribute: "discard-question" },
    keepLabel: { attribute: "keep-label" },
    discardLabel: { attribute: "discard-label" },
    increaseLabel: { attribute: "increase-label" },
    decreaseLabel: { attribute: "decrease-label" },
    resetLabel: { attribute: "reset-label" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
        block-size: 100%;
        min-block-size: 0;
      }

      /* The handles are outside what clips: WebKit can't press a menu that
         opens inside an element that does */
      .layout {
        position: relative;
        block-size: 100%;
      }

      .clip {
        position: absolute;
        inset: 0;
        overflow: hidden;
      }

      .main {
        position: absolute;
        inset-block: 0;
        inset-inline: var(--start-size, 0px) var(--end-size, 0px);
        overflow: auto;
      }

      .pane {
        position: absolute;
        inset-block: 0;
        z-index: 1;
        box-sizing: border-box;
        overflow: hidden auto;
        overscroll-behavior: contain;
        background: var(
          --gw-dock-layout-background,
          var(--gw-color-surface-lower, var(--gw-color-surface-default))
        );
        border: 0 solid
          var(--gw-dock-layout-border-color, var(--gw-color-border-quiet));
      }

      .pane.start {
        --away: -100%;

        inset-inline-start: 0;
        inline-size: var(--start-pane, 0px);
        border-inline-end-width: max(var(--gw-border-width, 1px), 1px);
      }

      .pane.end {
        --away: 100%;

        inset-inline-end: 0;
        inline-size: var(--end-pane, 0px);
        border-inline-start-width: max(var(--gw-border-width, 1px), 1px);
      }

      :host(:dir(rtl)) .pane.start {
        --away: 100%;
      }

      :host(:dir(rtl)) .pane.end {
        --away: -100%;
      }

      /* Dragged under half its least width, about to snap shut */
      .pane.snapped {
        visibility: hidden;
      }

      /* Over the pane's edge, without a column of its own, and never past
         the frame's, which would widen the page */
      .handle {
        position: absolute;
        inset-block: 0;
        z-index: 2;
      }

      .handle.start {
        inset-inline-start: clamp(
          0px,
          var(--start-size, 0px) - var(--gw-resize-handle-size, 1.5rem) / 2,
          100% - var(--gw-resize-handle-size, 1.5rem)
        );
      }

      .handle.end {
        inset-inline-end: clamp(
          0px,
          var(--end-size, 0px) - var(--gw-resize-handle-size, 1.5rem) / 2,
          100% - var(--gw-resize-handle-size, 1.5rem)
        );
      }

      /* A drag keeps its cursor over the whole frame, selects nothing, and
         an iframe in a pane can't take the pointer from it */
      .layout:has(> .handle[dragging]) {
        cursor: col-resize;
        user-select: none;
        -webkit-user-select: none;
      }

      .layout:has(> .handle[dragging]) > .clip > :is(.main, .pane) {
        pointer-events: none;
      }

      /* A pane shown or hidden by someone slides from its edge; one that
         comes back as the window widens or the page loads doesn't */
      @media (prefers-reduced-motion: no-preference) {
        .pane.slide {
          transition: translate var(--gw-motion-slow)
            var(--gw-motion-easing-enter, var(--gw-motion-easing));
          transition:
            translate var(--gw-motion-slow)
              var(--gw-motion-easing-enter, var(--gw-motion-easing)),
            display var(--gw-motion-slow) allow-discrete;
        }

        .pane.slide[hidden] {
          translate: var(--away) 0;
          transition-timing-function: var(
            --gw-motion-easing-exit,
            var(--gw-motion-easing)
          );
        }

        @starting-style {
          .pane.slide {
            translate: var(--away) 0;
          }
        }

        /* The main area and the handles glide with a pane shown or hidden
           by someone, never while a handle's dragged or the window crosses
           a breakpoint */
        .layout.glide > .clip > .main,
        .layout.glide > .handle {
          transition:
            inset-inline-start var(--gw-motion-slow)
              var(--gw-motion-easing-enter, var(--gw-motion-easing)),
            inset-inline-end var(--gw-motion-slow)
              var(--gw-motion-easing-enter, var(--gw-motion-easing));
        }

        .layout.glide.closing > .clip > .main,
        .layout.glide.closing > .handle {
          transition-timing-function: var(
            --gw-motion-easing-exit,
            var(--gw-motion-easing)
          );
        }

        /* A handle shown with its pane sets off from the frame's edge, as
           the pane and the main area's edge do */
        @starting-style {
          .layout.glide > .handle.start {
            inset-inline-start: 0px;
          }

          .layout.glide > .handle.end {
            inset-inline-end: 0px;
          }
        }
      }

      .probe {
        position: absolute;
        block-size: 0;
        visibility: hidden;
        pointer-events: none;
      }

      @media (forced-colors: active) {
        .pane {
          border-color: CanvasText;
        }
      }
    `,
  ];

  /** The start pane's accessible name, its handle's and its sheet's heading. */
  declare startLabel: string;
  /** The end pane's accessible name, its handle's and its sheet's heading. */
  declare endLabel: string;
  /** The start pane's default width, as a CSS length, or `""` for `--gw-dock-layout-start-width`. */
  declare startWidth: string;
  /** The end pane's default width, as a CSS length, or `""` for `--gw-dock-layout-end-width`. */
  declare endWidth: string;
  /** The least the start pane is dragged to, as a CSS length. */
  declare startMin: string;
  /** The least the end pane is dragged to, as a CSS length. */
  declare endMin: string;
  /** The most the start pane is dragged to, as a CSS length, or `""` for no limit. */
  declare startMax: string;
  /** The most the end pane is dragged to, as a CSS length, or `""` for no limit. */
  declare endMax: string;
  /** The least room the main area keeps, as a CSS length, or `""` for `--gw-dock-layout-main-min`. */
  declare mainMin: string;
  declare startCollapsed: boolean;
  declare endCollapsed: boolean;
  /** Where the start pane becomes a sheet, as a CSS length; `""` for the shared rule, `0` never. */
  declare startBelow: string;
  /** Where the end pane becomes a sheet, as a CSS length; `""` for `60rem`, `0` never. */
  declare endBelow: string;
  /** Where the start pane's sheet opens from; `edge` is the pane's own side. */
  declare startSheetSide: DockSheetSide;
  /** Where the end pane's sheet opens from; `edge` is the pane's own side. */
  declare endSheetSide: DockSheetSide;
  /** The start sheet's `open-at`, or `""` for `half`. */
  declare startSheetOpenAt: SheetOpenAt | "";
  /** The end sheet's `open-at`, or `""` for `half`. */
  declare endSheetOpenAt: SheetOpenAt | "";
  /** The start sheet's `resize`, or `""` for `snap`. */
  declare startSheetResize: SheetResize | "";
  /** The end sheet's `resize`, or `""` for `snap`. */
  declare endSheetResize: SheetResize | "";
  /** The start sheet's `drag-from`, or `""` for `anywhere`. */
  declare startSheetDragFrom: "anywhere" | "handle" | "";
  /** The end sheet's `drag-from`, or `""` for `anywhere`. */
  declare endSheetDragFrom: "anywhere" | "handle" | "";
  /** The start sheet's `ask-before-close`. */
  declare startSheetAskBeforeClose: boolean;
  /** The end sheet's `ask-before-close`. */
  declare endSheetAskBeforeClose: boolean;
  /** A bottom sheet's bar's name, for an app in another language. */
  declare handleLabel: string;
  /** What the sheets ask before discarding, for an app in another language. */
  declare discardQuestion: string;
  /** The button that goes back to editing, for an app in another language. */
  declare keepLabel: string;
  /** The button that discards, for an app in another language. */
  declare discardLabel: string;
  /** A key that shows or hides the start pane, or `""` for none. */
  declare startShortcut: string;
  /** A key that shows or hides the end pane, or `""` for none. */
  declare endShortcut: string;
  /** Keeps each pane's width and whether it's hidden under this key. */
  declare storageKey: string;
  /** The sheets' backdrop is lighter, for panes over something being watched. */
  declare live: boolean;
  /** The sheets' close button's name, for an app in another language. */
  declare closeLabel: string;
  /** The handles' Wider entry, for an app in another language. */
  declare increaseLabel: string | undefined;
  /** The handles' Narrower entry, for an app in another language. */
  declare decreaseLabel: string | undefined;
  /** The handles' Reset size entry, for an app in another language. */
  declare resetLabel: string;

  readonly #main = h("div", { class: "main", part: "main" }, h("slot"));

  readonly #probe = h("div", { class: "probe", "aria-hidden": "true" });

  readonly #panes: Readonly<Record<DockSide, Pane>> = {
    start: this.#pane("start"),
    end: this.#pane("end"),
  };

  readonly #layout = h(
    "div",
    { class: "layout", part: "layout" },
    h(
      "div",
      { class: "clip" },
      this.#panes.start.aside,
      this.#main,
      this.#panes.end.aside,
      this.#probe,
    ),
    this.#panes.start.handle,
    this.#panes.end.handle,
  );

  readonly #resizes = new ResizeObserver(() => {
    const room = this.#room;

    this.#measure();

    // A window resizing isn't someone showing a pane, so nothing glides
    if (this.#room !== room) this.#stopGlide();

    this.#arrange();
  });

  #stopGlide() {
    const layout = this.#layout;

    if (!layout.classList.contains("glide")) return;

    layout.classList.remove("glide", "closing");

    // A running transition carries on once it's no longer asked for, so
    // it's taken to its end
    for (const element of [
      this.#main,
      this.#panes.start.handle,
      this.#panes.end.handle,
    ]) {
      for (const animation of element.getAnimations()) {
        if (animation instanceof CSSTransition) animation.finish();
      }
    }
  }

  #limits: Readonly<Record<DockSide, Limits>> = {
    start: { width: 256, min: 192, max: Infinity },
    end: { width: 384, min: 288, max: Infinity },
  };

  /** The frame's width and the main area's least room, in pixels. */
  #room = 0;

  #mainMin = 576;

  /** Whether the first update has run, after which a change is someone's. */
  #ready = false;

  /** Properties whose next change is put back from storage, not someone's. */
  readonly #restored = new Set<string>();

  /** Sides whose next hiding is a drag snapping them shut, which doesn't slide. */
  readonly #snapped = new Set<DockSide>();

  constructor() {
    super();
    this.startLabel = "Navigation";
    this.endLabel = "Panel";
    this.startWidth = "";
    this.endWidth = "";
    this.startMin = "12rem";
    this.endMin = "18rem";
    this.startMax = "";
    this.endMax = "";
    this.mainMin = "";
    this.startCollapsed = false;
    this.endCollapsed = false;
    this.startBelow = "";
    this.endBelow = "";
    this.startSheetSide = "edge";
    this.endSheetSide = "edge";
    this.startSheetOpenAt = "";
    this.endSheetOpenAt = "";
    this.startSheetResize = "";
    this.endSheetResize = "";
    this.startSheetDragFrom = "";
    this.endSheetDragFrom = "";
    this.startSheetAskBeforeClose = false;
    this.endSheetAskBeforeClose = false;
    this.handleLabel = "Size";
    this.discardQuestion = "Discard your changes?";
    this.keepLabel = "Keep editing";
    this.discardLabel = "Discard";
    this.startShortcut = "";
    this.endShortcut = "";
    this.storageKey = "";
    this.live = false;
    this.closeLabel = "Close";
    this.increaseLabel = undefined;
    this.decreaseLabel = undefined;
    this.resetLabel = "Reset size";
  }

  /** Whether the start pane is a sheet, below `start-below`. */
  get startNarrow() {
    return this.#panes.start.narrow;
  }

  /** Whether the end pane is a sheet, below `end-below`. */
  get endNarrow() {
    return this.#panes.end.narrow;
  }

  /** Whether the start pane shows, docked or as an open sheet. */
  get startOpen() {
    return this.#showing(this.#panes.start);
  }

  /** Whether the end pane shows, docked or as an open sheet. */
  get endOpen() {
    return this.#showing(this.#panes.end);
  }

  /** Shows a side's pane, or hides it if it shows, as the button that opens it would. */
  toggle(side: DockSide) {
    const pane = this.#panes[side];

    if (!this.#showing(pane)) {
      this.show(side);
    } else if (pane.narrow && pane.sheet.askBeforeClose) {
      // The sheet's own, which asks about edits before closing
      this.#noteToggler(pane);
      pane.sheet.toggle();
    } else {
      this.close(side);
    }
  }

  /** Shows a side's pane: docked, or as a sheet, closing the other side's, below its breakpoint. */
  show(side: DockSide) {
    const pane = this.#panes[side];

    if (!this.#filled(pane)) return;

    this.#noteToggler(pane);

    if (!pane.narrow) {
      this.#setCollapsed(side, false);

      return;
    }

    if (pane.sheet.open) return;

    this.#panes[side === "start" ? "end" : "start"].sheet.close();
    pane.sheet.show();
    this.#arrange();
  }

  /** Hides a side's pane, or closes its sheet below its breakpoint. */
  close(side: DockSide) {
    const pane = this.#panes[side];

    this.#noteToggler(pane);

    if (pane.narrow) pane.sheet.close();
    else this.#setCollapsed(side, true);
  }

  /** Puts a side's pane back to its default width, forgetting the one kept. */
  resetWidth(side: DockSide) {
    const pane = this.#panes[side];

    if (!pane.handle.hidden) {
      pane.handle.reset();

      return;
    }

    pane.chosen = undefined;
    this.#keep(side);
    this.#resized(side, this.#limits[side].width, true);
    this.#arrange();
  }

  #pane(side: DockSide): Pane {
    const slot = h("slot", { name: side });

    const handle = h("gw-resize-handle", {
      class: `handle ${side}`,
      part: `${side}-handle`,
      grow: side === "start" ? "end" : "start",
    });

    const sheet = h("gw-sheet", {
      part: `${side}-sheet`,
      side,
      exportparts: sheetParts
        .map((part) => `${part}: ${side}-sheet-${part}`)
        .join(", "),
    });

    return {
      side,
      slot,
      aside: h("aside", { class: `pane ${side}`, part: side }, slot),
      handle,
      sheet,
      query: undefined,
      narrow: false,
      chosen: undefined,
      drawn: 0,
      passing: undefined,
      held: false,
      from: 0,
      toggler: undefined,
      said: undefined,
    };
  }

  /** Passes a side's `*-sheet-*` attributes to its sheet. */
  #setSheet({ side, sheet }: Pane) {
    const start = side === "start";
    const defaults = sheetDefaults();
    const from = start ? this.startSheetSide : this.endSheetSide;

    sheet.side = from === "auto" || from === "bottom" ? from : side;
    sheet.wideSide = side;
    sheet.openAt =
      (start ? this.startSheetOpenAt : this.endSheetOpenAt) || defaults.openAt;
    sheet.resize =
      (start ? this.startSheetResize : this.endSheetResize) || defaults.resize;
    sheet.dragFrom =
      (start ? this.startSheetDragFrom : this.endSheetDragFrom) ||
      defaults.dragFrom;
    sheet.askBeforeClose = start
      ? this.startSheetAskBeforeClose
      : this.endSheetAskBeforeClose;
    sheet.handleLabel = this.handleLabel;
    sheet.discardQuestion = this.discardQuestion;
    sheet.keepLabel = this.keepLabel;
    sheet.discardLabel = this.discardLabel;
  }

  #collapsed(side: DockSide) {
    return side === "start" ? this.startCollapsed : this.endCollapsed;
  }

  #setCollapsed(side: DockSide, collapsed: boolean) {
    if (side === "start") this.startCollapsed = collapsed;
    else this.endCollapsed = collapsed;
  }

  #filled(pane: Pane) {
    return pane.slot.assignedElements().length > 0;
  }

  #showing(pane: Pane) {
    return (
      this.#filled(pane) &&
      (pane.narrow ? pane.sheet.open : !this.#collapsed(pane.side))
    );
  }

  /** The focused element in this layout's own tree, such as the document. */
  #active() {
    const root = this.getRootNode();

    return root instanceof Document || root instanceof ShadowRoot
      ? root.activeElement
      : null;
  }

  #inside(pane: Pane, node: Node) {
    return pane.slot.assignedElements().some((child) => child.contains(node));
  }

  #holdsFocus(pane: Pane) {
    const active = this.#active();

    return (
      active !== null &&
      (this.#inside(pane, active) ||
        (active === this && this.shadowRoot?.activeElement === pane.handle))
    );
  }

  /** Remembers the control that showed or hid a pane, outside it, for focus to go back to. */
  #noteToggler(pane: Pane) {
    const active = this.#active();

    if (
      active instanceof HTMLElement &&
      active !== this &&
      active !== document.body &&
      !this.#inside(pane, active)
    ) {
      pane.toggler = active;
    }
  }

  /** Moves focus out of a pane that's going: to what toggled it, else the main area. */
  #moveFocusOut(pane: Pane) {
    const toggler = pane.toggler;

    if (toggler?.isConnected === true && !this.#inside(pane, toggler)) {
      toggler.focus({ preventScroll: true });

      if (!this.#holdsFocus(pane)) return;
    }

    this.#focusMain();
  }

  #focusMain() {
    const main = this.#main;

    main.tabIndex = -1;
    main.addEventListener("blur", () => main.removeAttribute("tabindex"), {
      once: true,
    });
    main.focus({ preventScroll: true });
  }

  /** A CSS length in pixels, measured in the frame so `%` works too. */
  #px(length: string) {
    this.#probe.style.inlineSize = "0px";
    this.#probe.style.inlineSize = length;

    return this.#probe.getBoundingClientRect().width;
  }

  /** Works out the widths in pixels from their lengths, and the frame's width. */
  #measure() {
    const style = getComputedStyle(this);

    const length = (own: string, property: string, fallback: string) =>
      own || style.getPropertyValue(property).trim() || fallback;

    const limits = (side: DockSide, width: string, min: string, max: string) =>
      ({
        width: this.#px(
          length(
            width,
            `--gw-dock-layout-${side}-width`,
            side === "start" ? "16rem" : "24rem",
          ),
        ),
        min: this.#px(min),
        max: max === "" ? Infinity : this.#px(max),
      }) satisfies Limits;

    this.#limits = {
      start: limits("start", this.startWidth, this.startMin, this.startMax),
      end: limits("end", this.endWidth, this.endMin, this.endMax),
    };
    this.#mainMin = this.#px(
      length(this.mainMin, "--gw-dock-layout-main-min", "36rem"),
    );
    this.#room = this.#layout.getBoundingClientRect().width;
  }

  /** Whether a drag that has a side's handle at `value` would snap it shut: under half its least width, narrowing it. */
  #snaps(pane: Pane, value: number) {
    return (
      pane.held && value < this.#limits[pane.side].min / 2 && value < pane.from
    );
  }

  /** The width a side asks for now: 0 while it's hidden or being dragged shut. */
  #wanted(pane: Pane) {
    const limits = this.#limits[pane.side];

    if (
      !this.#filled(pane) ||
      pane.narrow ||
      this.#collapsed(pane.side) ||
      (pane.passing !== undefined && this.#snaps(pane, pane.passing))
    ) {
      return 0;
    }

    return clamp(pane.passing ?? pane.chosen ?? limits.width, limits);
  }

  /**
   * Puts each side's slot in its pane or its sheet, fits the panes to the
   * frame, and sets what follows from that.
   */
  #arrange() {
    for (const pane of Object.values(this.#panes)) {
      const narrow = pane.query?.matches === true;

      if (narrow !== pane.narrow) {
        // Crossing a breakpoint isn't someone showing it, so nothing slides
        pane.aside.classList.remove("slide");
        this.#stopGlide();

        if (narrow && this.#holdsFocus(pane)) this.#moveFocusOut(pane);
      }

      pane.narrow = narrow;

      if (narrow) {
        if (pane.slot.parentElement !== pane.sheet)
          pane.sheet.append(pane.slot);
      } else {
        pane.sheet.close();

        if (pane.slot.parentElement !== pane.aside)
          pane.aside.append(pane.slot);
      }
    }

    const { start, end } = this.#panes;

    const drawn = fit(
      this.#room - this.#mainMin,
      { start: this.#wanted(start), end: this.#wanted(end) },
      { start: this.#limits.start.min, end: this.#limits.end.min },
    );

    for (const pane of [start, end]) {
      const { side, aside, handle } = pane;
      const limits = this.#limits[side];
      const width = drawn[side];
      const other = drawn[side === "start" ? "end" : "start"];

      // Squeezed to nothing, it leaves the frame, unless a drag holds it
      // there about to snap shut
      const docked =
        this.#filled(pane) &&
        !pane.narrow &&
        !this.#collapsed(side) &&
        (width > 0 || pane.held);

      // Squeezed out with the focus in it, by the window and not by
      // anyone's control
      if (!docked && !pane.narrow && this.#holdsFocus(pane)) this.#focusMain();

      pane.drawn = width;
      this.#layout.style.setProperty(`--${side}-size`, `${width}px`);

      if (width > 0)
        this.#layout.style.setProperty(`--${side}-pane`, `${width}px`);

      // No more than the room the main area and the other pane leave, and
      // no less than that either, so its separator never says min > max
      const most = Math.max(
        0,
        Math.min(limits.max, this.#room - this.#mainMin - other),
      );

      aside.hidden = !docked;
      aside.inert = !docked;
      aside.classList.toggle("snapped", docked && width === 0 && pane.held);
      handle.hidden = !docked && !pane.held;
      handle.max = most;
      handle.min = pane.held ? 0 : Math.min(limits.min, most);
      handle.defaultValue = limits.width;

      if (!pane.held && pane.passing === undefined) handle.value = width;

      setAttribute(this, `${side}-narrow`, pane.narrow);
      setAttribute(this, `${side}-open`, this.#showing(pane));
      this.#announce(pane);
    }
  }

  /** Fires `toggle` when a side shows, hides or crosses its breakpoint. */
  #announce(pane: Pane) {
    const showing = this.#showing(pane);
    const said = `${showing} ${pane.narrow}`;

    if (said === pane.said) return;

    const first = pane.said === undefined;

    pane.said = said;

    if (first) return;

    this.dispatchEvent(
      new CustomEvent("toggle", {
        detail: { side: pane.side, showing, narrow: pane.narrow },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #resized(side: DockSide, width: number, reset: boolean) {
    this.dispatchEvent(
      new CustomEvent("resize", {
        detail: { side, width, reset },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Keeps a side's chosen width and whether it's hidden under `storage-key`. */
  #keep(side: DockSide) {
    if (this.storageKey === "") return;

    const { chosen } = this.#panes[side];
    const collapsed = this.#collapsed(side);

    keep(this.storageKey, {
      [side]:
        chosen === undefined ? { collapsed } : { width: chosen, collapsed },
    });
  }

  /**
   * Puts back what was kept under `storage-key`, checked against what each
   * part can be, since anyone can edit what's kept.
   */
  #restore() {
    const kept = keptAt(this.storageKey);

    for (const side of sides) {
      const part = kept?.[side];

      this.#panes[side].chosen = sizesOf(part)?.["width"];

      const collapsed =
        part instanceof Object && "collapsed" in part
          ? part.collapsed
          : undefined;

      if (
        (collapsed === true || collapsed === false) &&
        collapsed !== this.#collapsed(side)
      ) {
        this.#restored.add(`${side}Collapsed`);
        this.#setCollapsed(side, collapsed);
      }
    }
  }

  #queryOf(side: DockSide) {
    const below = side === "start" ? this.startBelow : this.endBelow;

    if (below === "0") return undefined;

    if (below === "" && side === "start") return sheetQuery();

    // The height rule popups share, so a phone on its side gets sheets too
    return `(width < ${below || "60rem"}), ${sheetQuery({ below: 0 })}`;
  }

  /** Follows each side's breakpoint. */
  #follow() {
    for (const pane of Object.values(this.#panes)) {
      pane.query?.removeEventListener("change", this.#onBreakpoint);

      const query = this.#queryOf(pane.side);

      pane.query = query === undefined ? undefined : window.matchMedia(query);
      pane.query?.addEventListener("change", this.#onBreakpoint);
    }
  }

  readonly #onBreakpoint = () => this.#arrange();

  readonly #onKey = (event: KeyboardEvent) => {
    const key = shortcutKey(event);

    if (key === undefined) return;

    const side = sides.find((each) => {
      const shortcut = each === "start" ? this.startShortcut : this.endShortcut;

      return (
        shortcut !== "" &&
        (shortcut.length === 1 ? shortcut.toLowerCase() : shortcut) === key
      );
    });

    if (side === undefined || !this.#filled(this.#panes[side])) return;

    event.preventDefault();
    this.toggle(side);
  };

  /** Wires a side's handle: a drag passes through widths, and its release settles one. */
  #wire(pane: Pane) {
    const { side, handle, slot, sheet, aside } = pane;

    const release = () => {
      if (!pane.held) return;

      pane.held = false;
      this.#arrange();
    };

    // Before the handle's own press, so a drag can go under the least
    // width and snap the pane shut. Only on its bar: a press in its open
    // menu isn't a drag
    handle.addEventListener(
      "pointerdown",
      (event) => {
        const bar = handle.shadowRoot?.querySelector("[part=handle]");

        if (
          (event.pointerType === "mouse" && event.button !== 0) ||
          bar == null ||
          !event.composedPath().includes(bar)
        ) {
          return;
        }

        pane.held = true;
        pane.from = pane.drawn;
        handle.min = 0;
        this.#stopGlide();

        // Wherever the press ends, after the handle has had its release
        const ended = new AbortController();

        const end = () => {
          ended.abort();
          release();
        };

        for (const type of ["pointerup", "pointercancel"]) {
          window.addEventListener(type, end, { signal: ended.signal });
        }
      },
      { capture: true },
    );
    handle.addEventListener("lostpointercapture", release);

    // The layout says so with its own `resize`
    for (const type of ["input", "change", "cancel"]) {
      handle.addEventListener(type, (event) => event.stopPropagation());
    }

    // The handle glides or follows the pointer itself, so the main area
    // keeps up with it rather than gliding behind
    on(handle, "input", () => {
      this.#stopGlide();
      pane.passing = handle.value;
      this.#arrange();
    });
    on(handle, "cancel", () => {
      pane.passing = undefined;
      this.#arrange();
    });
    on(handle, "change", (event) => {
      const limits = this.#limits[side];
      const value = handle.value ?? limits.width;

      pane.passing = undefined;

      if (event.detail.reset) {
        pane.chosen = undefined;
        this.#keep(side);
        this.#resized(side, limits.width, true);
      } else if (this.#snaps(pane, value)) {
        this.#snapped.add(side);
        this.#setCollapsed(side, true);
      } else {
        pane.chosen = clamp(value, limits);
        this.#keep(side);
        this.#resized(side, pane.chosen, false);
      }

      this.#arrange();
    });

    slot.addEventListener("slotchange", () => this.#arrange());
    sheet.addEventListener("close", (event) => {
      // Only the sheet's own: an overlay in the pane closing, such as a
      // `gw-dialog`, is for the page to hear
      if (event.target !== sheet) return;

      // The layout says so with its own `toggle`
      event.stopPropagation();
      this.#arrange();
    });
    aside.addEventListener("transitionend", (event) => {
      if (event.target === aside) aside.classList.remove("slide");
    });
  }

  readonly #onGlideEnd = (event: TransitionEvent) => {
    if (event.target === this.#main) this.#stopGlide();
  };

  override connectedCallback() {
    // Before the first update, so the panes start on the right side of
    // their breakpoints and loading doesn't fire `toggle`
    this.#follow();
    super.connectedCallback();
    this.#resizes.observe(this);
    document.addEventListener("keydown", this.#onKey);
    this.#arrange();
  }

  override disconnectedCallback() {
    for (const pane of Object.values(this.#panes)) {
      pane.query?.removeEventListener("change", this.#onBreakpoint);
      pane.query = undefined;
    }

    this.#resizes.disconnect();
    document.removeEventListener("keydown", this.#onKey);
    super.disconnectedCallback();
  }

  protected override create(root: ShadowRoot) {
    for (const pane of Object.values(this.#panes)) this.#wire(pane);

    this.#main.addEventListener("transitionend", this.#onGlideEnd);
    this.#main.addEventListener("transitioncancel", this.#onGlideEnd);
    root.append(this.#layout, this.#panes.start.sheet, this.#panes.end.sheet);
  }

  protected override update(changed: ReadonlySet<string>) {
    if (
      (changed.has("startBelow") || changed.has("endBelow")) &&
      this.isConnected
    ) {
      this.#follow();
    }

    const before = new Set(this.#restored);

    if (changed.has("storageKey") && this.storageKey !== "") this.#restore();

    const restoring = new Set(
      [...this.#restored].filter((name) => !before.has(name)),
    );

    for (const pane of Object.values(this.#panes)) {
      const { side, aside, handle, sheet } = pane;
      const label = side === "start" ? this.startLabel : this.endLabel;
      const name = `${side}Collapsed`;

      // A change `#restore` just made comes round in the next update, and
      // is let through then
      if (changed.has(name) && !restoring.has(name)) {
        const restored = this.#restored.delete(name);
        const snapped = this.#snapped.delete(side);

        if (this.#ready && !restored) {
          if (this.#collapsed(side) && !pane.narrow && this.#holdsFocus(pane))
            this.#moveFocusOut(pane);

          const moves = !snapped && !pane.narrow && !reducedMotion();

          aside.classList.toggle("slide", moves);

          if (moves) {
            this.#layout.classList.add("glide");
            this.#layout.classList.toggle("closing", this.#collapsed(side));
          } else {
            this.#stopGlide();
          }

          this.#keep(side);
        }
      }

      setAttribute(aside, "aria-label", label);
      handle.label = label;
      handle.increaseLabel = this.increaseLabel;
      handle.decreaseLabel = this.decreaseLabel;
      handle.resetLabel = this.resetLabel;
      sheet.heading = label;
      sheet.closeLabel = this.closeLabel;
      sheet.live = this.live;
      this.#setSheet(pane);
    }

    this.#measure();
    this.#arrange();

    // Asked to glide, but nothing moved, such as a side with nothing in
    // it. Reading the animations starts any transition first
    if (
      this.#layout.classList.contains("glide") &&
      this.#main.getAnimations().length === 0
    ) {
      this.#stopGlide();
    }

    this.#ready = true;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-dock-layout": GwDockLayout;
  }
}
