/**
 * `gw-split-layout`: a list beside or above its detail, with a handle between
 * them, which become two pages on a narrow screen.
 * Docs: https://groundwork.timmo.dev/components/split-layout
 *
 * @module
 */
import { sheetQuery } from "./adaptive.js";
import { Dismissal, dismissalStyles } from "./dismiss.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import { escapeTaken } from "./escape.js";
import { deepActive } from "./focus-trap.js";
import type {} from "./gw-button.js";
import type { GwResizeHandle, ResizeMenuItem } from "./gw-resize-handle.js";
import { keep, keptAt, sizesOf } from "./kept.js";
import { transitionName, withViewTransition } from "./motion.js";
import { on } from "./on.js";
import { base } from "./styles.js";

/** A pane of a `gw-split-layout`. */
export type SplitPage = "list" | "detail";

/**
 * What `before-focus`'s `focusOn` takes: an element to focus, or what finds
 * one, at once or once it's drawn.
 */
export type SplitFocusTarget =
  | HTMLElement
  | (() =>
      HTMLElement | null | undefined | Promise<HTMLElement | null | undefined>);

/** What was last applied, to tell what changed. */
interface View {
  readonly page: SplitPage;
  /** Whether one pane shows at a time because the layout is narrow. */
  readonly one: boolean;
  /** Whether a narrow layout shows both, one after the other. */
  readonly flow: boolean;
  /** Whether going between the panes is going somewhere: `one`, or `list-alone`. */
  readonly paged: boolean;
}

/** The list's chosen size, kept for each way the panes can run. */
interface Chosen {
  width?: number;
  height?: number;
}

/** An element that was scrolled before narrowing, and where narrowing left it. */
interface Scrolled {
  readonly element: Element;
  readonly top: number;
  readonly left: number;
  afterTop: number;
  afterLeft: number;
}

/** Each element at or in `roots` that's scrolled, through open shadow roots. */
const scrolledIn = (roots: readonly Element[]) => {
  const found: Scrolled[] = [];
  const pending = [...roots];

  for (
    let element = pending.pop();
    element !== undefined;
    element = pending.pop()
  ) {
    const { scrollTop: top, scrollLeft: left } = element;

    if (top !== 0 || left !== 0) {
      found.push({ element, top, left, afterTop: top, afterLeft: left });
    }

    for (const child of element.children) pending.push(child);

    for (const child of element.shadowRoot?.children ?? []) pending.push(child);
  }

  return found;
};

const columnsIcon =
  "M3,4H11V20H3V4M5,6V18H9V6H5M13,4H21V20H13V4M15,6V18H19V6H15Z";

const rowsIcon = "M4,3H20V11H4V3M6,5V9H18V5H6M4,13H20V21H4V13M6,15V19H18V15H6Z";

let layouts = 0;

/**
 * A list beside its detail, such as messages and the one picked, or
 * settings' sections and the one shown. It fills its container, so give that
 * a height, such as a page below an app bar, a dialog or a `gw-sheet`; in a
 * bottom sheet it fills the sheet by itself. For an app's frame, with a main
 * area that always shows between panes, use `gw-dock-layout`, and for a
 * column beside a scrolling page, `gw-side-layout`.
 *
 * A `gw-resize-handle` between the panes sets the list's width, which never
 * snaps shut. With `stacked`, the list is above the detail and the handle
 * sets its height, and `switchable` gives people a button to change between
 * the two. `storage-key` keeps what they chose. Below `below` one pane shows
 * at a time, the one `page` names, and changing it travels; with
 * `narrow="stack"` both show, one after the other. With `list-alone`, the
 * list takes the whole frame on a wide screen until `page` is `detail`. A
 * pane out of sight keeps its content and its scroll, and can't be reached.
 *
 * Going to the detail moves the focus into it, to its `autofocus` element if
 * it has one, and coming back restores the list's scroll and the focus to
 * what opened it. Esc in the detail goes back, as `back()` does for the app's
 * own Back button, and `ask-before-back` asks first when the detail holds
 * edits. With `list-alone` on a wide screen, Esc in the list goes back too.
 * Addresses and history stay the app's.
 *
 * @element gw-split-layout
 * @summary A list beside its detail, resizable, as two pages on a phone.
 *
 * @attr {"list"|"detail"} page - The pane that shows where only one does. Defaults to `list`.
 * @attr {boolean} list-alone - On a wide screen, the list takes the whole frame until `page` is `detail`.
 * @attr {boolean} stacked - The list is above the detail rather than beside it, where both show.
 * @attr {boolean} switchable - Shows a button on the line, and an entry in the handle's menu, that change `stacked`.
 * @attr {number} size - The list's width in pixels, or its height with `stacked`. Unset, it's the default. One the app sets isn't kept.
 * @attr {string} below - The viewport width, as a CSS length, below which the layout is narrow; it is under 500px tall too. Defaults to `60rem`; `0` never.
 * @attr {"page"|"stack"} narrow - What a narrow layout does: `page` shows one pane at a time, and `stack` both at their own height for the page to scroll. Defaults to `page`.
 * @attr {string} list-width - The list's default width, as a CSS length. Defaults to `--gw-split-layout-list-width`, or `32rem`.
 * @attr {string} list-min - The least the list is dragged to. Defaults to `--gw-split-layout-list-min`, or `20rem`.
 * @attr {string} list-max - The most the list is dragged to. Defaults to `--gw-split-layout-list-max`, or `48rem`.
 * @attr {string} detail-min - The least room the detail keeps. Defaults to `--gw-split-layout-detail-min`, or `24rem`.
 * @attr {string} list-height - With `stacked`, the list's default height, as a CSS length. Defaults to `--gw-split-layout-list-height`, or `50%`.
 * @attr {string} list-min-height - The least the stacked list is dragged to. Defaults to `--gw-split-layout-list-min-height`, or `10rem`.
 * @attr {string} list-max-height - The most the stacked list is dragged to. Defaults to `--gw-split-layout-list-max-height`, or `100%`.
 * @attr {string} detail-min-height - The least height the stacked detail keeps. Defaults to `--gw-split-layout-detail-min-height`, or `10rem`.
 * @attr {string} storage-key - Keeps the width and height someone chose under this key, and `stacked` with `switchable`, and puts them back.
 * @attr {boolean} ask-before-back - After an `input` or `change` in the detail, Esc or `back()` asks whether to discard.
 * @attr {string} discard-question - The question, for an app in another language. Defaults to `Discard your changes?`.
 * @attr {string} keep-label - The button that goes back to editing. Defaults to `Keep editing`.
 * @attr {string} discard-label - The button that goes back without saving. Defaults to `Discard`.
 * @attr {boolean} no-transition - Changing page on a narrow screen doesn't travel, such as for a virtualized list that can't be resized mid-transition.
 * @attr {string} list-label - The list pane's accessible name. Defaults to `List`.
 * @attr {string} resize-label - The handle's accessible name and its menu's heading. Defaults to `Resize list`.
 * @attr {string} detail-label - The detail pane's accessible name. Defaults to `Details`.
 * @attr {string} stack-label - The switch's name while the panes are side by side. Defaults to `Stack`.
 * @attr {string} side-by-side-label - The switch's name while they're stacked. Defaults to `Side by side`.
 * @attr {string} increase-label - The handle's Wider entry. Defaults to `Wider`.
 * @attr {string} decrease-label - The handle's Narrower entry. Defaults to `Narrower`.
 * @attr {string} taller-label - The handle's Taller entry, with `stacked`. Defaults to `Taller`.
 * @attr {string} shorter-label - The handle's Shorter entry, with `stacked`. Defaults to `Shorter`.
 * @attr {string} reset-label - The handle's Reset size entry. Defaults to `Reset size`.
 * @attr {boolean} paged - Set while one pane shows at a time because the layout is narrow. Read-only.
 * @attr {boolean} flowing - Set while a narrow layout with `narrow="stack"` shows both. Read-only.
 * @attr {boolean} traveling - Set while a change of page travels, from before the old picture is taken. Read-only.
 *
 * @slot list - The list.
 * @slot detail - The detail of what's picked in it, with the app's own Back button.
 *
 * @csspart layout - The frame holding the panes.
 * @csspart list - The list's pane, which scrolls.
 * @csspart line - The line between the panes.
 * @csspart detail - The detail's pane, which scrolls.
 * @csspart handle - The `gw-resize-handle`, which takes its `--gw-resize-handle-*` properties.
 * @csspart switch - The button that changes `stacked`, a `gw-button`.
 * @csspart discard - The view that asks before discarding, in the detail's place.
 * @csspart discard-question - Its question.
 * @csspart discard-actions - Its buttons' row.
 * @csspart discard-keep - The button that goes back to editing.
 * @csspart discard-confirm - The button that discards.
 *
 * @cssprop --gw-split-layout-border-color - The line between the panes. Defaults to `--gw-color-border-quiet`.
 * @cssprop --gw-split-layout-list-width - The list's default width, where `list-width` isn't set. Defaults to `32rem`.
 * @cssprop --gw-split-layout-list-min - The list's least width, where `list-min` isn't set. Defaults to `20rem`.
 * @cssprop --gw-split-layout-list-max - The list's most width, where `list-max` isn't set. Defaults to `48rem`.
 * @cssprop --gw-split-layout-detail-min - The detail's least width, where `detail-min` isn't set. Defaults to `24rem`.
 * @cssprop --gw-split-layout-list-height - The stacked list's default height, where `list-height` isn't set. Defaults to `50%`.
 * @cssprop --gw-split-layout-list-min-height - The stacked list's least height, where `list-min-height` isn't set. Defaults to `10rem`.
 * @cssprop --gw-split-layout-list-max-height - The stacked list's most height, where `list-max-height` isn't set. Defaults to `100%`.
 * @cssprop --gw-split-layout-detail-min-height - The stacked detail's least height, where `detail-min-height` isn't set. Defaults to `10rem`.
 * @cssprop --gw-discard-scale - Scales the discard view's buttons. Defaults to `0.8`, small.
 *
 * @fires {CustomEvent<{ discarded: boolean }>} back - On Esc in the detail, or in the list beside it with `list-alone`, or `back()`, once any question is answered and before `page` becomes `list`. Cancel it with `preventDefault()` to do that yourself, such as with `history.back()`. It doesn't bubble.
 * @fires {CustomEvent<{ page: "list" | "detail", focusOn: (target: SplitFocusTarget) => void }>} before-focus - Before it moves the focus and scroll for a change of `page`. Name where the focus goes with `focusOn()`, or cancel it with `preventDefault()` to place both yourself. It doesn't bubble.
 * @fires {CustomEvent<{ page: "list" | "detail", paged: boolean }>} toggle - When `page` or `paged` changes.
 * @fires {CustomEvent<{ size: number, stacked: boolean, reset: boolean }>} resize - When someone settles the list's width, or its height with `stacked`, in pixels, or resets it to its default.
 * @fires {CustomEvent<{ stacked: boolean }>} stacked-change - When someone changes `stacked` with the switch.
 */
export class GwSplitLayout extends GwElement {
  static override properties = {
    page: { reflect: true },
    listAlone: { type: "boolean", attribute: "list-alone", reflect: true },
    stacked: { type: "boolean", reflect: true },
    switchable: { type: "boolean" },
    size: { type: "number" },
    below: {},
    narrow: {},
    listWidth: { attribute: "list-width" },
    listMin: { attribute: "list-min" },
    listMax: { attribute: "list-max" },
    detailMin: { attribute: "detail-min" },
    listHeight: { attribute: "list-height" },
    listMinHeight: { attribute: "list-min-height" },
    listMaxHeight: { attribute: "list-max-height" },
    detailMinHeight: { attribute: "detail-min-height" },
    storageKey: { attribute: "storage-key" },
    askBeforeBack: { type: "boolean", attribute: "ask-before-back" },
    discardQuestion: { attribute: "discard-question" },
    keepLabel: { attribute: "keep-label" },
    discardLabel: { attribute: "discard-label" },
    noTransition: { type: "boolean", attribute: "no-transition" },
    listLabel: { attribute: "list-label" },
    resizeLabel: { attribute: "resize-label" },
    detailLabel: { attribute: "detail-label" },
    stackLabel: { attribute: "stack-label" },
    sideBySideLabel: { attribute: "side-by-side-label" },
    increaseLabel: { attribute: "increase-label" },
    decreaseLabel: { attribute: "decrease-label" },
    tallerLabel: { attribute: "taller-label" },
    shorterLabel: { attribute: "shorter-label" },
    resetLabel: { attribute: "reset-label" },
  } as const;

  static override styles = [
    base,
    dismissalStyles,
    css`
      :host {
        display: block;
        block-size: var(--gw-sheet-body-height, 100%);
        min-block-size: 0;
        min-inline-size: 0;
      }

      :host([flowing]) {
        block-size: auto;
      }

      /* Not clipped: WebKit then can't press the handle's menu */
      .layout {
        position: relative;
        display: grid;
        grid-template-columns:
          minmax(0, var(--list-size, 32rem)) auto
          minmax(0, 1fr);
        grid-template-rows: minmax(0, 1fr);
        block-size: 100%;
      }

      .pane {
        grid-row: 1;
        box-sizing: border-box;
        min-inline-size: 0;
        min-block-size: 0;
        overflow: auto;
        overscroll-behavior: contain;
      }

      .list {
        grid-column: 1;
      }

      .line {
        grid-row: 1;
        grid-column: 2;
        inline-size: max(var(--gw-border-width, 1px), 1px);
        background: var(
          --gw-split-layout-border-color,
          var(--gw-color-border-quiet)
        );
      }

      .line[hidden],
      .switcher[hidden] {
        display: none;
      }

      .detail {
        grid-column: 3;
      }

      /* One above the other, with the line lying flat between them */
      .stacked:not(.single) {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: minmax(0, var(--list-size, 50%)) auto minmax(
            0,
            1fr
          );
      }

      .stacked:not(.single) > .list {
        grid-area: 1 / 1;
      }

      .stacked:not(.single) > .line {
        grid-area: 2 / 1;
        inline-size: auto;
        block-size: max(var(--gw-border-width, 1px), 1px);
      }

      .stacked:not(.single) > .detail {
        grid-area: 3 / 1;
      }

      .stacked > .handle {
        inset-block: clamp(
            0px,
            var(--list-size, 50%) - var(--gw-resize-handle-size, 1.5rem) / 2,
            100% - var(--gw-resize-handle-size, 1.5rem)
          )
          auto;
        inset-inline: 0;
      }

      .stacked > .switcher {
        inset-block-start: clamp(
          var(--switch-reach),
          var(--list-size, 50%),
          100% - var(--switch-reach)
        );
        inset-inline-start: 50%;
      }

      .single {
        grid-template-columns: minmax(0, 1fr);
      }

      .single > .pane {
        grid-column: 1;
      }

      /* Out of sight rather than gone, so what's in it keeps its size and
         every scroll position */
      .single > .pane[inert] {
        position: absolute;
        inset: 0;
        visibility: hidden;
        opacity: 0;
        pointer-events: none;
      }

      /* Each at its own height, for whatever is around this to scroll */
      .layout.flow {
        display: block;
        block-size: auto;
      }

      .flow > .pane {
        overflow: visible;
      }

      .flow > .line {
        inline-size: auto;
        block-size: max(var(--gw-border-width, 1px), 1px);
      }

      .pane:focus-visible {
        outline: var(--gw-focus-width, 2px) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width, 2px));
      }

      .detail > .discard {
        padding: var(--gw-space-4);
      }

      /* Over the line, without a column of its own, and with the switch never
         past the frame's edge, which would widen the page */
      .handle {
        position: absolute;
        inset-block: 0;
        inset-inline-start: clamp(
          0px,
          var(--list-size, 32rem) - var(--gw-resize-handle-size, 1.5rem) / 2,
          100% - var(--gw-resize-handle-size, 1.5rem)
        );
        z-index: 2;
      }

      /* A point on the line, with the button centered on it from either
         direction of text */
      .switcher {
        --switch-reach: calc(max(3rem, var(--gw-target-min, 0px)) / 2);

        position: absolute;
        inset-block-start: 50%;
        inset-inline-start: clamp(
          var(--switch-reach),
          var(--list-size, 32rem),
          100% - var(--switch-reach)
        );
        display: flex;
        align-items: center;
        justify-content: center;
        inline-size: 0;
        block-size: 0;
        z-index: 3;
      }

      .switcher > gw-button {
        flex: none;
      }

      .switcher > gw-button::part(button) {
        background: var(--gw-color-surface-default);
      }

      /* A drag keeps its cursor over the whole frame, selects nothing, and
         an iframe in a pane can't take the pointer from it */
      .layout:has(> .handle[dragging]) {
        cursor: col-resize;
        user-select: none;
        -webkit-user-select: none;
      }

      .stacked:has(> .handle[dragging]) {
        cursor: row-resize;
      }

      .layout:has(> .handle[dragging]) > .pane {
        pointer-events: none;
      }

      .probe {
        position: absolute;
        block-size: 0;
        visibility: hidden;
        pointer-events: none;
      }

      @media (forced-colors: active) {
        .line {
          forced-color-adjust: none;
          background: CanvasText;
        }
      }
    `,
  ];

  /** The pane that shows where only one does: `list` or `detail`. */
  declare page: SplitPage;
  /** On a wide screen, the list takes the whole frame until `page` is `detail`. */
  declare listAlone: boolean;
  /** The list is above the detail rather than beside it. */
  declare stacked: boolean;
  /** Gives people a button and a menu entry that change `stacked`. */
  declare switchable: boolean;
  /** The list's width in pixels, or its height with `stacked`; unset for the default. */
  declare size: number | undefined;
  /** Where the layout is narrow, as a CSS length; `""` for `60rem`, `0` never. */
  declare below: string;
  /** What a narrow layout does: one pane at a time, or both stacked. */
  declare narrow: "page" | "stack";
  /** The list's default width, as a CSS length, or `""` for `--gw-split-layout-list-width`. */
  declare listWidth: string;
  /** The list's least width, as a CSS length, or `""` for `--gw-split-layout-list-min`. */
  declare listMin: string;
  /** The list's most width, as a CSS length, or `""` for `--gw-split-layout-list-max`. */
  declare listMax: string;
  /** The detail's least width, as a CSS length, or `""` for `--gw-split-layout-detail-min`. */
  declare detailMin: string;
  /** The stacked list's default height, or `""` for `--gw-split-layout-list-height`. */
  declare listHeight: string;
  /** The stacked list's least height, or `""` for `--gw-split-layout-list-min-height`. */
  declare listMinHeight: string;
  /** The stacked list's most height, or `""` for `--gw-split-layout-list-max-height`. */
  declare listMaxHeight: string;
  /** The stacked detail's least height, or `""` for `--gw-split-layout-detail-min-height`. */
  declare detailMinHeight: string;
  /** Keeps what someone chose under this key. */
  declare storageKey: string;
  /** Going back from a detail with edits asks whether to discard them. */
  declare askBeforeBack: boolean;
  /** The question `ask-before-back` asks, for an app in another language. */
  declare discardQuestion: string;
  /** Its button that goes back to editing. */
  declare keepLabel: string;
  /** Its button that goes back without saving. */
  declare discardLabel: string;
  /** Changing page on a narrow screen doesn't travel. */
  declare noTransition: boolean;
  /** The list pane's accessible name. */
  declare listLabel: string;
  /** The handle's accessible name, saying what it does. */
  declare resizeLabel: string;
  /** The detail pane's accessible name. */
  declare detailLabel: string;
  /** The switch's name while the panes are side by side. */
  declare stackLabel: string;
  /** The switch's name while they're stacked. */
  declare sideBySideLabel: string;
  /** The handle's Wider entry, for an app in another language. */
  declare increaseLabel: string | undefined;
  /** The handle's Narrower entry, for an app in another language. */
  declare decreaseLabel: string | undefined;
  /** The handle's Taller entry, for an app in another language. */
  declare tallerLabel: string | undefined;
  /** The handle's Shorter entry, for an app in another language. */
  declare shorterLabel: string | undefined;
  /** The handle's Reset size entry, for an app in another language. */
  declare resetLabel: string;

  readonly #listSlot = h("slot", { name: "list" });

  readonly #detailSlot = h("slot", { name: "detail" });

  readonly #list = h(
    "section",
    { class: "pane list", part: "list" },
    this.#listSlot,
  );

  readonly #line = h("div", {
    class: "line",
    part: "line",
    "aria-hidden": "true",
  });

  readonly #detail = h(
    "section",
    { class: "pane detail", part: "detail" },
    this.#detailSlot,
  );

  readonly #handle: GwResizeHandle = h("gw-resize-handle", {
    class: "handle",
    part: "handle",
    grow: "end",
  });

  readonly #switch = h("gw-button", {
    part: "switch",
    size: "small",
    variant: "neutral",
    appearance: "outlined",
    labels: "hide",
  });

  // Beside the handle rather than on it, so a press can't start a drag
  readonly #switcher = h("div", { class: "switcher" }, this.#switch);

  readonly #probe = h("div", { class: "probe", "aria-hidden": "true" });

  readonly #layout = h(
    "div",
    { class: "layout", part: "layout" },
    this.#list,
    this.#line,
    this.#handle,
    this.#switcher,
    this.#detail,
    this.#probe,
  );

  readonly #dismissal = new Dismissal(
    this.#detail,
    this.#detail,
    () => this.#leave(),
    undefined,
    () => this.#detailSlot.assignedElements({ flatten: true }),
  );

  readonly #resizes = new ResizeObserver(() => {
    this.#measure();
    this.#size();
  });

  readonly #name = transitionName("gw-split-layout", String(++layouts));

  #query: MediaQueryList | undefined;

  #view: View | undefined;

  /** What `toggle` last said. */
  #said: string | undefined;

  /** In pixels along the split: the list's default and limits, and the detail's least. */
  #limits = { size: 512, min: 320, max: 768, detail: 384 };

  /** The frame's size along the split. */
  #room = 0;

  /** The sizes in use, and the one the handle is passing through. */
  #chosen: Chosen = {};

  #passing: number | undefined;

  /** The `size` last matched to `#chosen`, to tell one the app set. */
  #sized: number | undefined;

  /**
   * Whether the app has set `size` since the last update, even to what it was,
   * and whether the layout is setting it itself.
   */
  #sizeGiven = false;

  #sizing = false;

  /** What was last used in the list, to give the focus back to, innermost first. */
  #opener: HTMLElement[] = [];

  /** Where the list's pane and what's in it were scrolled as the detail was gone to. */
  #scrolled: readonly Scrolled[] = [];

  /** Whether `back()` asked for the change coming, so the focus follows. */
  #asked = false;

  /** Whether `back()` ran during the Esc being handled, by the app's own. */
  #backed = false;

  /** Whether the change coming is from an Esc in the list, which stays put. */
  #stay = false;

  /** The view transitions still running that a change of page started. */
  #travelling = 0;

  /** Whether they're named by the layout, rather than by the app. */
  #named = false;

  constructor() {
    super();
    this.page = "list";
    this.listAlone = false;
    this.stacked = false;
    this.switchable = false;
    this.#show(undefined);
    this.below = "";
    this.narrow = "page";
    this.listWidth = "";
    this.listMin = "";
    this.listMax = "";
    this.detailMin = "";
    this.listHeight = "";
    this.listMinHeight = "";
    this.listMaxHeight = "";
    this.detailMinHeight = "";
    this.storageKey = "";
    this.askBeforeBack = false;
    this.discardQuestion = "Discard your changes?";
    this.keepLabel = "Keep editing";
    this.discardLabel = "Discard";
    this.noTransition = false;
    this.listLabel = "List";
    this.resizeLabel = "Resize list";
    this.detailLabel = "Details";
    this.stackLabel = "Stack";
    this.sideBySideLabel = "Side by side";
    this.increaseLabel = undefined;
    this.decreaseLabel = undefined;
    this.tallerLabel = undefined;
    this.shorterLabel = undefined;
    this.resetLabel = "Reset size";
  }

  /** Whether one pane shows at a time, because the layout is narrow. */
  get paged() {
    return this.#query?.matches === true && this.narrow !== "stack";
  }

  /** Whether a narrow layout shows both panes, one after the other. */
  get flowing() {
    return this.#query?.matches === true && this.narrow === "stack";
  }

  /** Whether the detail holds edits, which `ask-before-back` asks about. */
  get dirty() {
    return this.#dismissal.dirty;
  }

  set dirty(dirty: boolean) {
    this.#dismissal.mark(dirty);
  }

  /**
   * Goes back to the list, unless the app cancels `back`, as for its own Back
   * button. With `ask-before-back` and edits in the detail, it asks first.
   */
  back() {
    this.#backed = true;

    if (this.askBeforeBack || this.#dismissal.asking) {
      const wasAsking = this.#dismissal.asking;

      this.#dismissal.request();

      // Stopped at the discard prompt, or kept editing: not leaving now
      if (wasAsking || this.#dismissal.asking) this.#stay = false;
    } else this.#leave();
  }

  /** Puts the list back to its default width, or height with `stacked`, forgetting the one kept. */
  resetSize() {
    this.#settle(undefined);
    this.#size();
  }

  // Goes back, once nothing is left to ask
  #leave() {
    const discarded = this.askBeforeBack && this.#dismissal.dirty;

    if (discarded) this.#dismissal.reset();

    const event = new CustomEvent("back", {
      cancelable: true,
      detail: { discarded },
    });

    this.#asked = true;

    if (this.dispatchEvent(event)) this.page = "list";
  }

  #follow() {
    this.#query?.removeEventListener("change", this.#onBreakpoint);
    // The height rule popups share, so a phone on its side is narrow too
    this.#query =
      this.below === "0"
        ? undefined
        : window.matchMedia(
            `(width < ${this.below || "60rem"}), ${sheetQuery({ below: 0 })}`,
          );
    this.#query?.addEventListener("change", this.#onBreakpoint);
  }

  readonly #onBreakpoint = () => this.#sync();

  /** The dimension the handle sets. */
  get #side() {
    return this.stacked ? "height" : "width";
  }

  /** A CSS length in pixels along the split, measured in the frame so `%` works too. */
  #px(length: string) {
    const property = this.stacked ? "blockSize" : "inlineSize";

    this.#probe.style[property] = "0px";
    this.#probe.style[property] = length;

    const size = this.#probe.getBoundingClientRect()[this.#side];

    // Left long, it would give the page something to scroll to
    this.#probe.style[property] = "0px";

    return size;
  }

  #measure() {
    const style = getComputedStyle(this);

    const length = (own: string, name: string, fallback: string) =>
      this.#px(
        own ||
          style.getPropertyValue(`--gw-split-layout-${name}`).trim() ||
          fallback,
      );

    this.#limits = this.stacked
      ? {
          size: length(this.listHeight, "list-height", "50%"),
          min: length(this.listMinHeight, "list-min-height", "10rem"),
          max: length(this.listMaxHeight, "list-max-height", "100%"),
          detail: length(this.detailMinHeight, "detail-min-height", "10rem"),
        }
      : {
          size: length(this.listWidth, "list-width", "32rem"),
          min: length(this.listMin, "list-min", "20rem"),
          max: length(this.listMax, "list-max", "48rem"),
          detail: length(this.detailMin, "detail-min", "24rem"),
        };
    this.#room = this.#layout.getBoundingClientRect()[this.#side];
  }

  #clamp(size: number) {
    const { min, max } = this.#limits;

    return Math.min(max, Math.max(min, size));
  }

  /**
   * Draws the list at its size, giving way to the detail's least down to its
   * own, and sharing evenly a frame too small for both.
   */
  #size() {
    const { size, min, max, detail } = this.#limits;
    const handle = this.#handle;
    // Before it's laid out there's no room to fit into
    const room = this.#room > 0 ? this.#room : Infinity;
    const least = Math.min(min, room / 2);
    const most = Math.max(least, Math.min(max, room - detail));

    const drawn = Math.min(
      this.#clamp(this.#passing ?? this.#chosen[this.#side] ?? size),
      most,
    );

    this.#layout.style.setProperty("--list-size", `${drawn}px`);
    handle.max = most;
    handle.min = Math.min(least, most);
    handle.defaultValue = this.#clamp(size);

    // The size drawn, so the first key press moves it
    if (this.#passing === undefined) handle.value = drawn;
  }

  /** Takes a size someone settled on, or `undefined` for the default, and keeps it. */
  #settle(size: number | undefined) {
    const side = this.#side;

    this.#passing = undefined;

    if (size === undefined) delete this.#chosen[side];
    else this.#chosen[side] = size;

    this.#show(size);
    this.#sized = size;

    if (this.storageKey !== "") {
      // Over what's kept, so a size the app set the other way isn't
      const list: Chosen = { ...sizesOf(keptAt(this.storageKey)?.["list"]) };

      if (size === undefined) delete list[side];
      else list[side] = size;

      keep(this.storageKey, { list: { ...list } });
    }

    this.dispatchEvent(
      new CustomEvent("resize", {
        detail: {
          size: size ?? this.#clamp(this.#limits.size),
          stacked: this.stacked,
          reset: size === undefined,
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** Sets `size` to what's drawn, which isn't the app setting it. */
  #show(size: number | undefined) {
    this.#sizing = true;
    this.size = size;
    this.#sizing = false;
  }

  protected override propertySet(name: string) {
    if (name !== "size" || this.#sizing) return;

    this.#sizeGiven = true;
    // The same value asks for no update of its own
    this.requestUpdate(name);
  }

  /** Puts back what was kept under `storage-key`. */
  #restore() {
    const kept = keptAt(this.storageKey);

    this.#chosen = { ...sizesOf(kept?.["list"]) };

    const stacked = kept?.["stacked"];

    if (this.switchable && (stacked === true || stacked === false)) {
      this.stacked = stacked;
    }
  }

  /** The switch, pressed by someone. */
  #flip() {
    this.stacked = !this.stacked;

    if (this.storageKey !== "") {
      keep(this.storageKey, { stacked: this.stacked });
    }

    this.dispatchEvent(
      new CustomEvent("stacked-change", {
        detail: { stacked: this.stacked },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #holds(pane: HTMLElement) {
    return pane.matches(":focus-within");
  }

  /** Notes what was used in the list, since a press focuses nothing in Safari. */
  readonly #noteOpener = (event: Event) => {
    const path = event.composedPath();

    const opener = path
      .slice(0, path.indexOf(this.#list))
      .filter(
        (target): target is HTMLElement =>
          target instanceof HTMLElement &&
          (target.tabIndex >= 0 || target.shadowRoot?.delegatesFocus === true),
      );

    if (opener.length === 0) return;

    this.#opener = opener;
  };

  #noteScroll() {
    const list = this.#list;
    const { scrollTop: top, scrollLeft: left } = list;

    // Only a list beside its detail under `list-alone` is put back, so only
    // then is it worth looking through
    const inner =
      this.listAlone && !this.paged && !this.flowing
        ? scrolledIn(this.#listSlot.assignedElements({ flatten: true }))
        : [];

    this.#scrolled = [
      { element: list, top, left, afterTop: top, afterLeft: left },
      ...inner,
    ];
  }

  /** Focuses a pane itself, which stays focusable while it holds the focus. */
  #focusPane(pane: HTMLElement) {
    if (!pane.hasAttribute("tabindex")) {
      pane.tabIndex = -1;
      pane.addEventListener("blur", () => pane.removeAttribute("tabindex"), {
        once: true,
      });
    }

    pane.focus({ preventScroll: true });
  }

  #focusDetail() {
    const autofocus = this.#detailSlot
      .assignedElements({ flatten: true })
      .flatMap((element) => [
        element,
        ...element.querySelectorAll("[autofocus]"),
      ])
      .find(
        (element): element is HTMLElement =>
          element instanceof HTMLElement &&
          element.hasAttribute("autofocus") &&
          element.checkVisibility({ visibilityProperty: true }),
      );

    autofocus?.focus({ preventScroll: true });

    if (!this.#holds(this.#detail)) this.#focusPane(this.#detail);
  }

  #focusList(opener = this.#opener) {
    for (const element of opener) {
      if (!element.isConnected || !element.checkVisibility()) continue;

      element.focus({ preventScroll: true });

      if (element.matches(":focus-within, :focus")) return;
    }

    this.#focusPane(this.#list);
  }

  /** Focuses what the app named in `before-focus`, waiting for it if need be. */
  async #focusNamed(
    view: View,
    wanted: SplitFocusTarget,
    pane: HTMLElement,
    otherwise: () => void,
  ) {
    let found: HTMLElement | null | undefined;
    let held = false;

    // One that throws or rejects found nothing
    try {
      const result = wanted instanceof HTMLElement ? wanted : wanted();

      if (result instanceof Promise) {
        // Held by the pane meanwhile, so keys still land in the layout
        held = true;
        this.#focusPane(pane);
        found = await result;
      } else found = result;
    } catch {
      found = undefined;
    }

    if (held) {
      const now = deepActive();

      // A newer change, or the person has moved on
      if (
        view !== this.#view ||
        (now !== pane && now !== document.body && now !== null)
      ) {
        return;
      }
    }

    if (found) {
      found.focus({ preventScroll: true });

      if (found.matches(":focus-within, :focus")) {
        found.scrollIntoView({ block: "nearest", inline: "nearest" });

        return;
      }
    }

    otherwise();
  }

  /** Shows what `page`, `list-alone` and the screen's width say, and moves the focus and scroll with it. */
  #sync() {
    const page: SplitPage = this.page === "detail" ? "detail" : "list";
    const one = this.paged;
    const flow = this.flowing;
    const paged = one || (!flow && this.listAlone);
    const was = this.#view;
    const next: View = { page, one, flow, paged };

    if (
      was !== undefined &&
      was.page === page &&
      was.one === one &&
      was.flow === flow &&
      was.paged === paged
    ) {
      return;
    }

    const going = was !== undefined && was.page !== page && paged;
    const change = () => this.#apply(next, going);

    this.#view = next;

    // Crossing `below` isn't going anywhere, so only a page changed on a
    // narrow screen travels
    if (!going || !one || was?.one !== true || this.noTransition) {
      change();

      return;
    }

    if (this.#travelling === 0)
      this.#named = this.style.viewTransitionName === "";

    this.#travelling += 1;

    if (this.#named) {
      this.style.viewTransitionName = this.#name;
      this.style.setProperty("view-transition-class", "gw-page");
    }

    // Before the old picture is taken, for the page around to step aside
    setAttribute(this, "traveling", true);

    void withViewTransition(change, {
      types: [page === "detail" ? "gw-forward" : "gw-back"],
    }).finally(() => {
      if (--this.#travelling > 0) return;

      setAttribute(this, "traveling", false);

      if (!this.#named) return;

      this.style.viewTransitionName = "";
      this.style.removeProperty("view-transition-class");
    });
  }

  /** Fires `toggle` once the panes show another page, or cross `below`. */
  #announce({ page, one }: View) {
    const said = this.#said;

    this.#said = `${page} ${one}`;

    if (said === undefined || said === this.#said) return;

    this.dispatchEvent(
      new CustomEvent("toggle", {
        detail: { page, paged: one },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #apply(view: View, going: boolean) {
    const { page, one, flow, paged } = view;

    // A newer change has been applied while this one waited its turn
    if (view !== this.#view) return;

    const single = one || (paged && page === "list");
    const shown: SplitPage = one ? page : "list";
    const list = this.#list;
    const detail = this.#detail;
    const inList = this.#holds(list);
    const inDetail = this.#holds(detail);
    const active = deepActive();

    if (going && page === "detail") {
      this.#noteScroll();

      if (inList && active instanceof HTMLElement && active !== this) {
        this.#opener = [active, ...this.#opener];
      } else if (
        this.#opener.length === 0 &&
        !inDetail &&
        active instanceof HTMLElement &&
        active !== document.body
      ) {
        this.#opener = [active];
      }
    }

    // Checked before widening, against where narrowing left each scroller, so
    // anything scrolled while the detail was open isn't yanked back
    const restore =
      going && page === "list" && !one
        ? this.#scrolled.flatMap(
            ({ element, top, left, afterTop, afterLeft }) => {
              if (!element.isConnected) return [];

              const nextTop =
                Math.abs(element.scrollTop - afterTop) <= 1 ? top : undefined;

              const nextLeft =
                Math.abs(element.scrollLeft - afterLeft) <= 1
                  ? left
                  : undefined;

              return nextTop === undefined && nextLeft === undefined
                ? []
                : [{ element, top: nextTop, left: nextLeft }];
            },
          )
        : [];

    // Sent back by the app while it asks, so the question waits with the edits
    if (page === "list" && this.#dismissal.asking) delete detail.dataset.view;

    this.#layout.classList.toggle("single", single);
    this.#layout.classList.toggle("flow", flow);
    list.inert = single && shown !== "list";
    detail.inert = single && shown !== "detail";
    this.#line.hidden = single;
    this.#handle.hidden = single || flow;
    this.#switcher.hidden = !this.switchable || single || flow;
    setAttribute(this, "paged", one);
    setAttribute(this, "flowing", flow);

    // While it's a page of its own, a press on anything in the detail keeps
    // the focus there, for Esc to reach
    if (paged && page === "detail") detail.tabIndex = -1;
    else if (!inDetail) detail.removeAttribute("tabindex");

    this.#size();

    // Note where narrowing left each scroller, after the narrowed size applies
    if (going && page === "detail") {
      for (const entry of this.#scrolled) {
        entry.afterTop = entry.element.scrollTop;
        entry.afterLeft = entry.element.scrollLeft;
      }
    }

    this.#announce(view);

    const asked = this.#asked;
    const stay = this.#stay && inList;

    this.#asked = false;
    this.#stay = false;

    if (!going) {
      // What had the focus is out of sight, such as after crossing `below`
      if (list.inert && inList) this.#focusDetail();
      else if (detail.inert && inDetail) this.#focusList();

      return;
    }

    // The person is already in the list, so it stays where they have it,
    // with what they're on still in view as it widens
    if (page === "list" && stay) {
      if (active !== list) {
        active?.scrollIntoView({ block: "nearest", inline: "nearest" });
      }

      this.#scrolled = [];
      this.#opener = [];

      return;
    }

    let wanted: SplitFocusTarget | undefined;

    const own = this.dispatchEvent(
      new CustomEvent("before-focus", {
        detail: {
          page,
          focusOn: (target: SplitFocusTarget) => {
            wanted = target;
          },
        },
        cancelable: true,
      }),
    );

    if (!own) return;

    if (page === "detail") {
      detail.scrollTop = 0;

      if (wanted !== undefined) {
        void this.#focusNamed(view, wanted, detail, () => this.#focusDetail());
      } else if (!inDetail) this.#focusDetail();

      return;
    }

    // Hidden behind the detail, it kept its own scroll. Beside it under
    // `list-alone`, it was narrowed, which can move it and what's in it
    if (!one) {
      for (const { element, top, left } of restore) {
        if (top !== undefined) element.scrollTop = top;

        if (left !== undefined) element.scrollLeft = left;
      }
    }

    this.#scrolled = [];

    // The app's own choice wins, wherever the focus is
    if (wanted !== undefined) {
      const opener = this.#opener;

      this.#opener = [];
      void this.#focusNamed(view, wanted, list, () => this.#focusList(opener));

      return;
    }

    // A change nobody here asked for, such as an item removed elsewhere,
    // leaves the focus alone outside the panes
    if (asked || inDetail || active === null || active === document.body) {
      this.#focusList();
      this.#opener = [];
    }
  }

  readonly #onKey = (event: KeyboardEvent) => {
    const { asking } = this.#dismissal;
    const view = this.#view;
    const open = this.page === "detail" && view?.paged === true;
    // Only `list-alone` on a wide screen has the list in reach of the detail
    const fromList = event.currentTarget === this.#list;

    if (
      event.key !== "Escape" ||
      event.isComposing ||
      !(fromList ? open && !view.one && !this.#backed : asking || open) ||
      // From the list, one open in either pane takes it
      escapeTaken(event, fromList ? this.#layout : this.#detail)
    ) {
      return;
    }

    // Before a sheet or dialog around this takes it to close
    event.preventDefault();
    event.stopPropagation();

    const target = event.composedPath()[0];

    // A search field with text in it clears first, here rather than by the
    // browser, as not every one does
    if (
      !asking &&
      target instanceof HTMLInputElement &&
      target.type === "search" &&
      target.value !== ""
    ) {
      target.value = "";
      target.dispatchEvent(
        new Event("input", { bubbles: true, composed: true }),
      );

      return;
    }

    this.#stay = fromList;
    this.back();
  };

  override connectedCallback() {
    // Before the first update, so it starts on the right side of `below`
    this.#follow();
    super.connectedCallback();
    this.#resizes.observe(this);
    this.#sync();
  }

  override disconnectedCallback() {
    this.#query?.removeEventListener("change", this.#onBreakpoint);
    this.#query = undefined;
    this.#resizes.disconnect();
    super.disconnectedCallback();
  }

  protected override create(root: ShadowRoot) {
    const handle = this.#handle;

    // Nothing to reset before the first render, where it'd hide the kept size
    if (this.size === undefined) this.#sizeGiven = false;

    this.#list.addEventListener("focusin", this.#noteOpener);
    this.#list.addEventListener("click", this.#noteOpener, { capture: true });
    this.#detail.addEventListener("keydown", this.#onKey);
    // Before the app's own handlers in the list, which may call `back()`
    this.#list.addEventListener(
      "keydown",
      () => {
        this.#backed = false;
      },
      { capture: true },
    );
    this.#list.addEventListener("keydown", this.#onKey);
    this.#switch.addEventListener("click", () => this.#flip());
    this.#detailSlot.addEventListener("slotchange", () => {
      if (this.askBeforeBack) this.#dismissal.mark(this.dirty);
    });

    // The layout says so with its own `resize`
    for (const type of ["input", "change", "cancel"]) {
      handle.addEventListener(type, (event) => event.stopPropagation());
    }

    on(handle, "menu-select", (event) => {
      event.stopPropagation();

      if (event.detail.value === "switch") this.#flip();
    });
    on(handle, "input", () => {
      this.#passing = handle.value;
      this.#size();
    });
    on(handle, "cancel", () => {
      this.#passing = undefined;
      this.#size();
    });
    on(handle, "change", (event) => {
      this.#settle(
        event.detail.reset
          ? undefined
          : this.#clamp(handle.value ?? this.#limits.size),
      );
      this.#size();
    });

    root.append(this.#layout);
  }

  /** The switch and the handle, facing the way the panes run. */
  #face() {
    const { stacked } = this;
    const handle = this.#handle;
    const name = stacked ? this.sideBySideLabel : this.stackLabel;
    const icon = stacked ? columnsIcon : rowsIcon;

    this.#layout.classList.toggle("stacked", stacked);
    setAttribute(this.#switch, "icon", icon);
    setAttribute(this.#switch, "label", name);

    const items: ResizeMenuItem[] = [
      { value: "increase" },
      { value: "decrease" },
      { value: "switch", label: name, icon, separator: true },
      { value: "reset", separator: true },
    ];

    handle.items = this.switchable ? items : undefined;
    handle.orientation = stacked ? "horizontal" : "vertical";
    handle.label = this.resizeLabel;
    handle.increaseLabel = stacked ? this.tallerLabel : this.increaseLabel;
    handle.decreaseLabel = stacked ? this.shorterLabel : this.decreaseLabel;
    handle.resetLabel = this.resetLabel;
  }

  protected override update(changed: ReadonlySet<string>) {
    if (changed.has("below") && this.isConnected) this.#follow();

    if (changed.has("storageKey") && this.storageKey !== "") this.#restore();

    // A size being dragged to is along the way the panes ran
    if (changed.has("stacked")) this.#passing = undefined;

    const side = this.#side;

    // Set along with `stacked`, it's for the way the panes now run, even
    // where it's what the other way had
    const given = this.#sizeGiven && changed.has("stacked");

    this.#sizeGiven = false;

    // One the app set is used but not kept
    if (this.size !== this.#sized || given) {
      if (this.size !== undefined && this.size > 0) {
        this.#chosen[side] = this.size;
      } else delete this.#chosen[side];
    }

    this.#sized = this.#chosen[side];
    this.#show(this.#sized);

    this.#list.setAttribute("aria-label", this.listLabel);
    this.#detail.setAttribute("aria-label", this.detailLabel);
    this.#face();

    // Only `ask-before-back` takes an edit as something to lose
    this.#dismissal.live = !this.askBeforeBack;
    this.#dismissal.text(
      this.discardQuestion,
      this.keepLabel,
      this.discardLabel,
    );

    if (changed.has("askBeforeBack") && this.askBeforeBack) {
      this.#dismissal.mark(this.dirty);
    }

    this.#switcher.hidden = !this.switchable || this.#handle.hidden;
    this.#measure();
    this.#size();
    this.#sync();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-split-layout": GwSplitLayout;
  }
}
