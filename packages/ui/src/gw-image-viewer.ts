/**
 * `gw-image-viewer`: pictures, such as screenshots, shown as large as the
 * window allows on a modal of their own, with a step to each one and the
 * picture's actual size a press away.
 * Docs: https://groundwork.timmo.dev/components/image-viewer
 *
 * @module
 */
import {
  opensAsSheet,
  defaultSheetBelow,
  defaultSheetBelowHeight,
} from "./adaptive.js";
import { GwElement, css, h } from "./element.js";
import type {} from "./gw-button.js";
import type {} from "./gw-control-group.js";
import type {} from "./gw-spinner.js";
import {
  actualLevel,
  canActualSize,
  dataUrlBlob,
  dataUrlTab,
  downloadName,
  fitImage,
  stepIndex,
  stepOfKey,
  stepOfSwipe,
  zoomAround,
  type ImageSize,
  type ImageStep,
} from "./image-view.js";
import { arrowOwners, keyOverlays, typingTargets } from "./keys.js";
import { parseDuration } from "./motion.js";
import { overlayControls } from "./overlay-controls.js";
import {
  pictureZoomed,
  zoomPicture,
  type PictureZoom,
} from "./picture-zoom.js";
import { dismissOnPress, watchCloseRequests } from "./scrim.js";
import { base } from "./styles.js";
import { onSwipe } from "./swipe.js";

/** Detail of `gw-image-press`: a press on the picture that didn't move. */
export interface PicturePress {
  readonly clientX: number;
  readonly clientY: number;
  readonly pointerType: string;
}

/** One picture for `gw-image-viewer`. */
export interface GwImage {
  /** Where the picture comes from: a `data:`, `blob:` or `http(s):` address. */
  readonly src: string;
  /** The heading while it shows, and its alternative text. */
  readonly name?: string;
  /** What Open original opens and Download saves. Defaults to `src`. */
  readonly original?: string;
  /** Its width in pixels, for a picture with no size of its own, such as an SVG. */
  readonly width?: number;
  /** Its height in pixels, for a picture with no size of its own, such as an SVG. */
  readonly height?: number;
}

// MDI's close, chevron-left, chevron-right, arrow-expand-all, open-in-new and
// download
const closeIcon =
  "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";

const previousIcon =
  "M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z";

const nextIcon = "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";

const actualIcon =
  "M9.5,13.09L10.91,14.5L6.41,19H10V21H3V14H5V17.59L9.5,13.09M10.91,9.5L9.5,10.91L5,6.41V10H3V3H10V5H6.41L10.91,9.5M14.5,13.09L19,17.59V14H21V21H14V19H17.59L13.09,14.5L14.5,13.09M13.09,9.5L17.59,5H14V3H21V10H19V6.41L14.5,10.91L13.09,9.5Z";

const openIcon =
  "M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z";

const downloadIcon = "M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z";

/** How long a load takes before its spinner shows, in milliseconds. */
const spinnerAfter = 200;

/** How far an arrow key moves a picture at its actual size, in CSS pixels. */
const panStep = 64;

/** How long a blob address made for a new tab lives, in milliseconds. */
const blobLife = 60_000;

/** How far a press may move and still be a press rather than a drag, in pixels. */
const pressSlack = 5;

const toImage = (image: GwImage | string): GwImage =>
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- the public API takes a bare address or a GwImage
  typeof image === "string" ? { src: image } : image;

/** The longest CSS transition on `element`, in milliseconds, or `0` if none runs. */
const transitionTime = (element: Element) => {
  const style = getComputedStyle(element);

  if (style.display === "none") return 0;

  const durations = style.transitionDuration.split(",");
  const delays = style.transitionDelay.split(",");
  let longest = 0;

  for (const [index, raw] of durations.entries()) {
    const duration = parseDuration(raw, 0);

    if (duration <= 0) continue;

    const delay = parseDuration(delays[index % delays.length] ?? "0s", 0);

    longest = Math.max(longest, duration + delay);
  }

  return longest;
};

/**
 * Pictures on a modal `<dialog>` that covers the window, edge to edge on a
 * phone and with a small margin elsewhere, over a dark backdrop. Open it with
 * `show(images, index)`. Each picture shows at the largest size that fits and
 * never past its own, so a small one stays small and crisp. One bigger than
 * the window has Actual size beside its name, which shows it at one picture
 * pixel to one CSS pixel; there it pans by dragging, with the wheel or with
 * the keys. A press on the picture, or Z, switches between the two.
 *
 * With more than one picture, Previous and Next, the Left and Right keys, or
 * a swipe on a touch screen step through them (Right goes back in a
 * right-to-left page), and a count such as `2 / 5` sits beside the name.
 * Stepping shows the next picture whole. A picture that's slow to load keeps
 * the last one dimmed under a spinner that shows after 200ms, and one that
 * fails says so and keeps the buttons.
 *
 * Esc, the close button, a press on the backdrop or the empty space around
 * a picture, and the back gesture on Android close it. On a narrow or short
 * screen, under 600px wide or 500px tall, it fills the screen with the
 * controls over the picture, which hide when left alone, and a swipe down
 * closes it. Open original opens the picture in a new tab and Download saves
 * it, both for a `data:` address too.
 *
 * Keys: Left and Right step, Z toggles Actual size, `+`, `-` and `0` zoom
 * in, out and back to whole, and at Actual size Up and Down, or Shift with
 * any arrow, pan.
 *
 * @element gw-image-viewer
 * @summary A modal that shows pictures as large as the window allows.
 *
 * @attr {boolean} open - Whether it shows.
 * @attr {number} index - The picture showing, from `0`.
 * @attr {string} heading - The heading for a picture with no `name`. Defaults to `Image`.
 * @attr {number} sheet-below - Overrides the viewport width in pixels below which it fills the screen with the controls over the picture; `0` turns the width rule off. Defaults to `600`.
 * @attr {number} sheet-below-height - Overrides the viewport height in pixels below which it does, such as a phone on its side; `0` turns the height rule off. Defaults to `500`.
 * @attr {string} close-label - The close button's name, for an app in another language. Defaults to `Close`.
 * @attr {string} previous-label - The button back to the picture before. Defaults to `Previous image`.
 * @attr {string} next-label - The button on to the next picture. Defaults to `Next image`.
 * @attr {string} fit-label - What the Actual size button's tooltip says while it's on, which fits the picture to the window again. Defaults to `Fit to window`.
 * @attr {string} actual-label - The Actual size button's name. Defaults to `Actual size`.
 * @attr {string} open-label - The button that opens the original in a new tab. Defaults to `Open original`.
 * @attr {string} download-label - The button that saves the original. Defaults to `Download`.
 * @attr {string} loading-label - What the spinner announces. Defaults to `Loading`.
 * @attr {string} failed-label - What it says when a picture won't load. Defaults to `This image couldn't be loaded`.
 * @attr {string} controls-label - The handle that brings the controls back over the picture on a phone. Defaults to `Show the controls`.
 *
 * @slot actions - Buttons beside the others in the header, such as Share or Delete.
 * @slot layer - What goes over the picture and follows it, such as a
 *   `gw-annotation-picture`. Each element here is given `image`, the `<img>`
 *   showing, and `pictures`, what the viewer steps through.
 * @slot footer - What stays under the picture, inside the viewer, such as a
 *   `gw-annotation-bar` and `gw-annotation-card`.
 * @csspart footer - What holds the `footer` slot, there only when it's filled.
 *
 * @csspart dialog - The dialog, covering the window.
 * @csspart header - The bar with the heading, count and buttons.
 * @csspart heading - The picture's name.
 * @csspart count - The count, such as `2 / 5`.
 * @csspart previous - The Previous button, a `gw-button`.
 * @csspart next - The Next button, a `gw-button`.
 * @csspart actual - The Actual size toggle, a `gw-button`.
 * @csspart open-original - The Open original button, a `gw-button`.
 * @csspart download - The Download button, a `gw-button`.
 * @csspart close - The close button, a `gw-button`.
 * @csspart surface - The area the picture shows in, which clips it.
 * @csspart image - The picture.
 * @csspart spinner - The spinner, a `gw-spinner`.
 * @csspart message - What it says when a picture won't load.
 *
 * @cssprop --gw-image-viewer-backdrop - The backdrop over the page. Defaults to `rgb(0 0 0 / 85%)`.
 * @cssprop --gw-image-viewer-margin - The gap between the window's edge and the picture's area, except on a phone. Defaults to `--gw-space-3`.
 * @cssprop --gw-image-viewer-bar-background - The header's fill. Defaults to `--gw-color-surface-overlay`, and over the picture on a phone a little see-through.
 * @cssprop --gw-image-viewer-radius - The picture's corners, except on a phone. Defaults to `--gw-radius-control`.
 * @cssprop --gw-image-viewer-dimmed - How dim the last picture is while the next loads. Defaults to `0.45`.
 *
 * @fires {CustomEvent<{ index: number }>} gw-image-change - When someone steps to another picture; `index` is the new one's.
 * @fires {Event} close - When it closes.
 * @fires {CustomEvent<{ clientX: number, clientY: number, pointerType: string }>} gw-image-press - A press on the picture that didn't move, from the `layer` slot's first element. Cancel it to keep the zoom and controls as they are.
 */
export class GwImageViewer extends GwElement {
  static override properties = {
    images: { attribute: false },
    index: { type: "number" },
    open: { type: "boolean", reflect: true },
    heading: {},
    sheetBelow: { type: "number", attribute: "sheet-below" },
    sheetBelowHeight: { type: "number", attribute: "sheet-below-height" },
    closeLabel: { attribute: "close-label" },
    previousLabel: { attribute: "previous-label" },
    nextLabel: { attribute: "next-label" },
    fitLabel: { attribute: "fit-label" },
    actualLabel: { attribute: "actual-label" },
    openLabel: { attribute: "open-label" },
    downloadLabel: { attribute: "download-label" },
    loadingLabel: { attribute: "loading-label" },
    failedLabel: { attribute: "failed-label" },
    controlsLabel: { attribute: "controls-label" },
  } as const;

  static override styles = [
    base,
    css`
      dialog {
        inset: 0;
        /* A page wider than a phone's screen widens what fixed elements
           fill, so it keeps to the screen's width, as a bottom sheet does */
        inset-inline-end: max(0px, 100% - 100vw);
        inset-block-end: max(0px, 100% - 100dvh);
        box-sizing: border-box;
        width: auto;
        max-width: none;
        height: auto;
        max-height: none;
        padding: var(--gw-image-viewer-margin, var(--gw-space-3));
        margin: 0;
        overflow: hidden;
        color: var(--gw-color-text-primary);
        background: transparent;
        border: 0;
      }

      dialog::backdrop {
        background: var(--gw-image-viewer-backdrop, rgb(0 0 0 / 85%));
      }

      /* Fades in and out, the backdrop with it */
      dialog,
      dialog::backdrop {
        opacity: 0;
        transition:
          opacity var(--gw-motion-normal) var(--gw-motion-easing),
          display var(--gw-motion-normal) allow-discrete,
          overlay var(--gw-motion-normal) allow-discrete;
      }

      dialog[open],
      dialog[open]::backdrop {
        opacity: 1;
      }

      dialog[open] {
        display: block;
      }

      @starting-style {
        dialog[open],
        dialog[open]::backdrop {
          opacity: 0;
        }
      }

      .stage {
        display: grid;
        grid-template-rows: auto minmax(0, 1fr);
        gap: var(--gw-space-2);
        block-size: 100%;
        min-block-size: 0;
      }

      .bar {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2) var(--gw-space-3);
        align-items: center;
        padding: var(--gw-space-2) var(--gw-space-3);
        background: var(
          --gw-image-viewer-bar-background,
          var(--gw-color-surface-overlay)
        );
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      .title {
        display: flex;
        flex: 1 1 10rem;
        gap: var(--gw-space-2);
        align-items: baseline;
        min-inline-size: 0;
      }

      h2 {
        min-inline-size: 0;
        margin: 0;
        overflow: hidden;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .count {
        flex: none;
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
        font-variant-numeric: tabular-nums;
      }

      .tools {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
      }

      .tools slot {
        display: contents;
      }

      .close {
        --gw-button-scale: 0.8;
      }

      .surface {
        position: relative;
        display: grid;
        place-items: center;
        min-block-size: 0;
        overflow: hidden;
        outline: none;
        border-radius: var(--gw-radius-panel);
        user-select: none;
        /* The browser's own pinch zoom stays, whole or zoomed; a finger's drag
           is the picture's own, or a swipe, never a scroll */
        touch-action: pinch-zoom;
      }

      .surface > * {
        grid-area: 1 / 1;
      }

      .picture {
        display: block;
        max-inline-size: none;
        max-block-size: none;
        border-radius: var(--gw-image-viewer-radius, var(--gw-radius-control));
        -webkit-user-drag: none;
        transition: opacity var(--gw-motion-fast) var(--gw-motion-easing);
      }

      .surface[data-zoomable] .picture {
        cursor: zoom-in;
      }

      .surface[data-zoomed] .picture {
        cursor: zoom-out;
      }

      .surface[data-movable] .picture {
        cursor: grab;
      }

      .surface[data-movable] .picture:active {
        cursor: grabbing;
      }

      .surface[data-loading] .picture {
        opacity: var(--gw-image-viewer-dimmed, 0.45);
      }

      gw-spinner {
        --gw-spinner-size: 2rem;
        --gw-motion-delay: 0ms;

        pointer-events: none;
      }

      .message {
        padding: var(--gw-space-2) var(--gw-space-4);
        margin: 0;
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-primary);
        background: var(--gw-color-surface-overlay);
        border-radius: var(--gw-radius-pill);
      }

      /* A phone fills the screen, clear of its cutouts and corners, with the
         controls over the picture */
      dialog[data-placement="phone"] {
        padding: 0;
      }

      /* Under the stage, so a phone's controls over the picture stay clear */
      .foot {
        flex: none;
        min-inline-size: 0;
      }

      dialog:not([data-footer]) > .foot {
        display: none;
      }

      /* Not on [open], which goes while the closing viewer is still on
         screen */
      dialog[data-footer] {
        flex-direction: column;
        gap: var(--gw-space-2);
      }

      dialog[open][data-footer] {
        display: flex;
      }

      dialog[data-footer] > .stage {
        flex: 1 1 0;
        block-size: auto;
      }

      dialog[data-footer][data-placement="phone"] {
        gap: 0;
      }

      [data-placement="phone"] .stage {
        position: relative;
        display: block;
      }

      [data-placement="phone"] .surface {
        position: absolute;
        inset: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px)
          env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
        border-radius: 0;
      }

      [data-placement="phone"] .picture {
        border-radius: 0;
      }

      [data-placement="phone"] .bar {
        --gw-overlay-controls-background: var(
          --gw-image-viewer-bar-background,
          alpha(from var(--gw-color-surface-overlay) / 0.88)
        );

        border: 0;
        border-radius: 0;
      }
    `,
  ];

  declare images: readonly (GwImage | string)[];
  declare index: number;
  declare open: boolean;
  declare heading: string;
  declare sheetBelow: number;
  declare sheetBelowHeight: number;
  declare closeLabel: string;
  declare previousLabel: string;
  declare nextLabel: string;
  declare fitLabel: string;
  declare actualLabel: string;
  declare openLabel: string;
  declare downloadLabel: string;
  declare loadingLabel: string;
  declare failedLabel: string;
  declare controlsLabel: string;

  constructor() {
    super();
    this.images = [];
    this.index = 0;
    this.open = false;
    this.heading = "Image";
    this.sheetBelow = defaultSheetBelow;
    this.sheetBelowHeight = defaultSheetBelowHeight;
    this.closeLabel = "Close";
    this.previousLabel = "Previous image";
    this.nextLabel = "Next image";
    this.fitLabel = "Fit to window";
    this.actualLabel = "Actual size";
    this.openLabel = "Open original";
    this.downloadLabel = "Download";
    this.loadingLabel = "Loading";
    this.failedLabel = "This image couldn't be loaded";
    this.controlsLabel = "Show the controls";
  }

  readonly #heading = h("h2", { id: "heading", part: "heading" });

  readonly #count = h("span", {
    class: "count",
    part: "count",
    "aria-live": "polite",
  });

  readonly #previous = h("gw-button", {
    part: "previous",
    variant: "neutral",
    appearance: "plain",
    labels: "hide",
  });

  readonly #next = h("gw-button", {
    part: "next",
    variant: "neutral",
    appearance: "plain",
    labels: "hide",
  });

  readonly #actual = h("gw-button", {
    part: "actual",
    variant: "neutral",
    appearance: "plain",
    labels: "hide",
    icon: actualIcon,
    toggle: true,
    "aria-keyshortcuts": "Z",
  });

  readonly #openOriginal = h("gw-button", {
    part: "open-original",
    variant: "neutral",
    appearance: "plain",
    labels: "hide",
    icon: openIcon,
  });

  readonly #download = h("gw-button", {
    part: "download",
    variant: "neutral",
    appearance: "plain",
    labels: "hide",
    icon: downloadIcon,
  });

  readonly #closeButton = h("gw-button", {
    class: "close",
    part: "close",
    variant: "neutral",
    appearance: "plain",
    labels: "hide",
    icon: closeIcon,
  });

  readonly #spinner = h("gw-spinner", { part: "spinner", hidden: true });

  readonly #message = h("p", {
    class: "message",
    part: "message",
    role: "status",
    hidden: true,
  });

  readonly #surface = h(
    "div",
    {
      class: "surface",
      part: "surface",
      tabindex: -1,
      autofocus: true,
    },
    this.#spinner,
    this.#message,
  );

  readonly #foot = h("div", { class: "foot", part: "footer" });

  readonly #bar = h(
    "header",
    { class: "bar", part: "header" },
    h("div", { class: "title" }, this.#heading, this.#count),
    h(
      "div",
      { class: "tools" },
      h("slot", { name: "actions" }),
      h("gw-control-group", {}, this.#previous, this.#next),
      h(
        "gw-control-group",
        {},
        this.#actual,
        this.#openOriginal,
        this.#download,
      ),
      this.#closeButton,
    ),
  );

  readonly #stage = h("div", { class: "stage" }, this.#bar, this.#surface);

  readonly #dialog = h(
    "dialog",
    {
      "aria-labelledby": "heading",
      "aria-keyshortcuts": "ArrowLeft ArrowRight Z + - 0 Escape",
      part: "dialog",
    },
    this.#stage,
    this.#foot,
  );

  readonly #layerSlot = h("slot", { name: "layer" });

  readonly #footerSlot = h("slot", { name: "footer" });

  /** The picture showing, or the last that did while the next loads. */
  #picture: HTMLImageElement | undefined;
  /** The picture's own size, in CSS pixels, or `0` where it has none. */
  #natural: ImageSize = { width: 0, height: 0 };
  /** The size it shows at whole, the most the window fits. */
  #fitted: ImageSize = { width: 0, height: 0 };
  /** The address showing or loading, so the same one isn't loaded again. */
  #loading: string | undefined;
  /** Counts loads, so a slow one that's been passed by never shows. */
  #request = 0;
  #spinnerTimer: ReturnType<typeof setTimeout> | undefined;
  #zoom: PictureZoom | undefined;
  #stopControls: (() => void) | undefined;
  /** Stops waiting for the closing fade to finish, without tearing down. */
  #cancelTeardown: (() => void) | undefined;
  #resize: ResizeObserver | undefined;
  /** Where a press on the picture began. */
  #press:
    { readonly id: number; readonly x: number; readonly y: number } | undefined;

  /** The pictures, as `GwImage`s. */
  get #items(): readonly GwImage[] {
    return this.images.map(toImage);
  }

  /** `index`, held to the pictures there are. */
  #clamped(count: number) {
    return Math.min(Math.max(Math.round(this.index) || 0, 0), count - 1);
  }

  /** Opens it on the picture at `index` of `images`. Addresses alone are pictures too. */
  show(images: readonly (GwImage | string)[], index = 0) {
    this.images = images;
    this.index = index;
    this.open = true;
  }

  close() {
    this.open = false;
  }

  get #rtl() {
    return getComputedStyle(this).direction === "rtl";
  }

  /** Steps to the picture `by` away, if there is one, and shows it whole. */
  #go(by: ImageStep) {
    const count = this.images.length;

    this.#to(stepIndex(this.#clamped(count), by, count));
  }

  #to(next: number | undefined) {
    if (next === undefined) return;

    this.#zoom?.whole();
    this.index = next;
    this.dispatchEvent(
      new CustomEvent("gw-image-change", {
        detail: { index: next },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** The size of the area the picture shows in. */
  get #area(): ImageSize {
    return {
      width: this.#surface.clientWidth,
      height: this.#surface.clientHeight,
    };
  }

  /**
   * Sizes the picture to the window and shows its zoom again, keeping it at
   * actual size if that's where it was, so a window that changes size never
   * leaves it between the two.
   */
  #fit() {
    const zoom = this.#zoom;
    const picture = this.#picture;

    if (zoom === undefined) return;

    const before = zoom.place().scale;

    const wasActual =
      before > 1.01 &&
      Math.abs(before - actualLevel(this.#natural, this.#fitted)) < 0.02;

    this.#fitted = fitImage(this.#natural, this.#area);

    if (picture !== undefined) {
      picture.style.width = `${this.#fitted.width}px`;
      picture.style.height = `${this.#fitted.height}px`;
    }

    const actual = canActualSize(this.#natural, this.#fitted);

    // A button that hides while it has focus hands it to the picture, so the
    // keys still work
    if (!actual && this.#actual.matches(":focus-within")) {
      this.#surface.focus({ preventScroll: true });
    }

    this.#actual.hidden = !actual;
    this.#surface.toggleAttribute("data-zoomable", actual);

    if (wasActual && actual) {
      zoom.set({
        level: actualLevel(this.#natural, this.#fitted),
        pan: zoom.view().pan,
      });
    } else if (!actual && zoom.view().level !== 1) {
      zoom.whole();
    } else {
      zoom.show();
    }

    this.#reflect();
  }

  /** Shows whether the picture is zoomed on its toggle. */
  #reflect() {
    const zoomed =
      this.#zoom !== undefined && pictureZoomed(this.#zoom.place());

    this.#actual.pressed = zoomed;
    this.#actual.setAttribute(
      "title",
      zoomed ? this.fitLabel : this.actualLabel,
    );
  }

  /** Switches between the whole picture and its actual size, around a point from the middle of the area. */
  #toggleActual(at = { x: 0, y: 0 }) {
    const zoom = this.#zoom;

    if (zoom === undefined || !canActualSize(this.#natural, this.#fitted)) {
      return;
    }

    const place = zoom.place();

    if (pictureZoomed(place)) {
      zoom.whole();
    } else {
      zoom.set(
        zoomAround(
          zoom.view(),
          place.scale,
          actualLevel(this.#natural, this.#fitted),
          at,
        ),
      );
    }

    this.#reflect();
  }

  /** Moves a zoomed picture by `dx` and `dy` CSS pixels. */
  #pan(dx: number, dy: number) {
    const zoom = this.#zoom;
    const { width, height } = this.#area;

    if (
      zoom === undefined ||
      !this.#surface.hasAttribute("data-movable") ||
      width === 0 ||
      height === 0
    ) {
      return;
    }

    const view = zoom.view();

    zoom.set({
      level: view.level,
      pan: { x: view.pan.x + dx / width, y: view.pan.y + dy / height },
    });
  }

  #fromMiddle(x: number, y: number) {
    const rect = this.#surface.getBoundingClientRect();

    return rect.width === 0 || rect.height === 0
      ? { x: 0, y: 0 }
      : {
          x: (x - rect.left) / rect.width - 0.5,
          y: (y - rect.top) / rect.height - 0.5,
        };
  }

  readonly #onKeydown = (event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }

    const pressed = event
      .composedPath()
      .filter((target) => target instanceof Element);

    // What's around the viewer, such as a gw-dialog it was put in, is under it
    // while it's open and takes none of its keys
    const edge = pressed.indexOf(this.#dialog);
    const path = edge < 0 ? pressed : pressed.slice(0, edge);

    // An overlay opened above the viewer has its own keys
    if (path.some((target) => target.matches(keyOverlays))) return;

    const inside = (selector: string) =>
      path.some((target) => target.matches(selector));

    if (
      inside(typingTargets) ||
      (event.key.startsWith("Arrow") && inside(arrowOwners))
    ) {
      return;
    }

    const step = event.shiftKey ? undefined : stepOfKey(event.key, this.#rtl);
    const zoom = this.#zoom;
    const zoomable = canActualSize(this.#natural, this.#fitted);
    const moving = this.#surface.hasAttribute("data-movable");

    if (step !== undefined) {
      this.#go(step);
    } else if (event.key.toLowerCase() === "z" && zoomable) {
      this.#toggleActual();
    } else if ((event.key === "+" || event.key === "=") && zoomable) {
      zoom?.step(1);
      this.#reflect();
    } else if ((event.key === "-" || event.key === "_") && zoomable) {
      zoom?.step(-1);
      this.#reflect();
    } else if (event.key === "0" && zoomable) {
      zoom?.whole();
      this.#reflect();
    } else if (event.key === "ArrowUp" && moving) {
      this.#pan(0, panStep);
    } else if (event.key === "ArrowDown" && moving) {
      this.#pan(0, -panStep);
    } else if (event.key === "ArrowLeft" && event.shiftKey && moving) {
      this.#pan(panStep, 0);
    } else if (event.key === "ArrowRight" && event.shiftKey && moving) {
      this.#pan(-panStep, 0);
    } else {
      return;
    }

    event.preventDefault();
  };

  // The wheel moves a picture at its actual size; Ctrl and the wheel zoom,
  // which `zoomPicture` takes
  readonly #onWheel = (event: WheelEvent) => {
    if (event.ctrlKey || !this.#surface.hasAttribute("data-movable")) return;

    const unit =
      event.deltaMode === 1
        ? 16
        : event.deltaMode === 2
          ? this.#area.height
          : 1;

    event.preventDefault();
    this.#pan(-event.deltaX * unit, -event.deltaY * unit);
  };

  // A press on the picture that doesn't move toggles actual size, around the
  // point pressed. Over the picture on a phone it shows and hides the
  // controls instead
  readonly #onPointerDown = (event: PointerEvent) => {
    this.#press =
      event.isPrimary &&
      event.button === 0 &&
      event.composedPath().includes(this.#picture ?? this)
        ? { id: event.pointerId, x: event.clientX, y: event.clientY }
        : undefined;
  };

  readonly #onPointerUp = (event: PointerEvent) => {
    const press = this.#press;

    if (press === undefined || press.id !== event.pointerId) return;

    this.#press = undefined;

    if (
      Math.hypot(event.clientX - press.x, event.clientY - press.y) > pressSlack
    ) {
      return;
    }

    const detail: PicturePress = {
      clientX: event.clientX,
      clientY: event.clientY,
      pointerType: event.pointerType,
    };

    const taken = !(this.#layers()[0] ?? this).dispatchEvent(
      new CustomEvent("gw-image-press", {
        detail,
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );

    if (taken || this.#dialog.dataset.placement === "phone") return;

    this.#toggleActual(this.#fromMiddle(event.clientX, event.clientY));
  };

  #layers() {
    return this.#layerSlot.assignedElements();
  }

  // Gives each layer the picture showing, once it's defined enough to take it
  #handLayers() {
    for (const layer of this.#layers()) {
      void customElements.whenDefined(layer.localName).then(() => {
        Object.assign(layer, {
          pictures: this.#items,
          image: this.#picture,
        });
      });
    }
  }

  // A sheet over the viewer, such as a gw-annotation-card's, takes its bottom,
  // so the picture shrinks to stay whole above it
  readonly #onCovered = (event: Event) => {
    if (!(event instanceof CustomEvent) || !this.#dialog.open) return;

    event.preventDefault();

    const { style } = this.#surface;
    const taken = Number.parseFloat(style.marginBlockEnd) || 0;
    const top = document.documentElement.clientHeight - event.detail.covered;
    const bottom = this.#surface.getBoundingClientRect().bottom + taken;

    style.marginBlockEnd = `${Math.max(0, bottom - top)}px`;
  };

  readonly #onUncovered = () => {
    if (this.#dialog.open) this.#surface.style.marginBlockEnd = "";
  };

  #clearLoad() {
    this.#request += 1;
    clearTimeout(this.#spinnerTimer);
    this.#spinnerTimer = undefined;
    this.#spinner.hidden = true;
    this.#surface.removeAttribute("data-loading");
  }

  /** Loads a picture, keeping the last one dimmed under it until it's ready. */
  #load(item: GwImage | undefined) {
    this.#clearLoad();

    const request = this.#request;

    this.#message.hidden = true;

    if (item === undefined) {
      // So the same picture given again loads
      this.#loading = undefined;
      this.#show(undefined, item);

      return;
    }

    this.#loading = item.src;
    this.#surface.toggleAttribute("data-loading", this.#picture !== undefined);
    this.#spinnerTimer = setTimeout(() => {
      if (request === this.#request) this.#spinner.hidden = false;
    }, spinnerAfter);

    const image = h("img", {
      class: "picture",
      part: "image",
      alt: item.name ?? "",
      draggable: "false",
    });

    image.src = item.src;
    image.decode().then(
      () => {
        if (request === this.#request) this.#show(image, item);
      },
      () => {
        if (request === this.#request) this.#fail();
      },
    );
  }

  #show(image: HTMLImageElement | undefined, item: GwImage | undefined) {
    this.#clearLoad();
    this.#picture?.remove();
    this.#picture = image;
    this.#natural = {
      width: image?.naturalWidth || item?.width || 0,
      height: image?.naturalHeight || item?.height || 0,
    };

    if (image !== undefined) this.#surface.prepend(image);

    this.#zoom?.whole();
    this.#fit();
    this.#handLayers();
  }

  #fail() {
    this.#show(undefined, undefined);
    this.#message.hidden = false;
  }

  /** Opens an address in a new tab, a `data:` one through a blob, which browsers allow. */
  #openOriginalInTab() {
    const item = this.#items[this.#clamped(this.images.length)];

    if (item === undefined) return;

    const url = item.original ?? item.src;

    if (!url.startsWith("data:")) {
      window.open(url, "_blank", "noopener,noreferrer");

      return;
    }

    const blob = dataUrlTab(url);

    if (blob === undefined) return;

    const href = URL.createObjectURL(blob);

    window.open(href, "_blank", "noopener");
    setTimeout(() => {
      URL.revokeObjectURL(href);
    }, blobLife);
  }

  async #save() {
    const item = this.#items[this.#clamped(this.images.length)];

    if (item === undefined) return;

    const url = item.original ?? item.src;
    let blob = dataUrlBlob(url);

    if (blob === undefined) {
      try {
        const response = await fetch(url);

        if (!response.ok) throw new Error(`${response.status}`);

        blob = await response.blob();
      } catch {
        // Another site that doesn't allow reading it, or an error page: the
        // browser's own download, in a tab of its own so the page stays
        window.open(url, "_blank", "noopener,noreferrer");

        return;
      }
    }

    const href = URL.createObjectURL(blob);

    const link = h("a", {
      href,
      download: downloadName(item.name, url, blob.type),
      hidden: true,
    });

    this.#dialog.append(link);
    link.click();
    link.remove();
    setTimeout(() => {
      URL.revokeObjectURL(href);
    }, 1000);
  }

  /** Removes the picture and phone overlay controls once the closing fade has left the screen. */
  #teardown() {
    this.#cancelTeardown?.();
    this.#cancelTeardown = undefined;
    this.#stopControls?.();
    this.#stopControls = undefined;
    this.#picture?.remove();
    this.#picture = undefined;
    this.#handLayers();
    this.#surface.style.marginBlockEnd = "";
    this.#natural = { width: 0, height: 0 };
    this.#zoom?.whole();
    this.#message.hidden = true;
  }

  /** Waits for the closing fade to finish before tearing down, so nothing vanishes or jumps mid-fade. */
  #deferTeardown() {
    this.#cancelTeardown?.();
    this.#cancelTeardown = undefined;

    const wait = transitionTime(this.#dialog);

    if (wait <= 0) {
      this.#teardown();

      return;
    }

    const dialog = this.#dialog;

    const finish = () => {
      if (!dialog.open) this.#teardown();
    };

    const onEnd = (event: TransitionEvent) => {
      if (event.target !== dialog) return;

      if (
        event.propertyName === "display" ||
        getComputedStyle(dialog).display === "none"
      ) {
        finish();
      }
    };

    const timer = setTimeout(finish, wait + 50);

    dialog.addEventListener("transitionend", onEnd);
    dialog.addEventListener("transitioncancel", onEnd);

    this.#cancelTeardown = () => {
      clearTimeout(timer);
      dialog.removeEventListener("transitionend", onEnd);
      dialog.removeEventListener("transitioncancel", onEnd);
    };
  }

  readonly #onClose = (event: Event) => {
    // A `close` from an action's own overlay, such as a gw-popover, isn't its
    // own, and a queued `close` after a quick reopen belongs to the old close
    if (event.target !== this.#dialog || this.#dialog.open) return;

    this.open = false;
    document.removeEventListener("keydown", this.#onKeydown);
    this.#clearLoad();
    this.#loading = undefined;
    this.#deferTeardown();
    this.dispatchEvent(new Event("close", { bubbles: true, composed: true }));
  };

  /** A phone fills the screen with the controls over the picture; elsewhere there's a margin. */
  #place() {
    const phone = opensAsSheet({
      below: this.sheetBelow,
      belowHeight: this.sheetBelowHeight,
    });

    this.#dialog.dataset.placement = phone ? "phone" : "window";

    if (phone && this.#stopControls === undefined) {
      this.#stopControls = overlayControls(this.#bar, {
        stage: this.#stage,
        always: true,
        ignore: ".surface",
        handleLabel: this.controlsLabel,
      });
    } else if (!phone && this.#stopControls !== undefined) {
      this.#stopControls();
      this.#stopControls = undefined;
    }
  }

  protected override create(root: ShadowRoot) {
    const dialog = this.#dialog;
    const surface = this.#surface;

    this.#surface.append(this.#layerSlot);
    this.#foot.append(this.#footerSlot);
    this.#layerSlot.addEventListener("slotchange", () => {
      this.#handLayers();
    });
    this.#footerSlot.addEventListener("slotchange", () => {
      this.#dialog.toggleAttribute(
        "data-footer",
        this.#footerSlot.assignedElements().length > 0,
      );
    });
    this.addEventListener("gw-image-show", (event) => {
      if (
        event instanceof CustomEvent &&
        event.detail.index !== this.#clamped(this.images.length)
      ) {
        this.#to(event.detail.index);
      }
    });
    this.addEventListener("annotation-reveal", this.#onCovered);
    this.addEventListener("annotation-close", this.#onUncovered);

    dialog.addEventListener("close", this.#onClose);
    // A press on the margin, or on the empty space around a picture that
    // isn't zoomed, closes it; over a phone's picture it shows the controls
    dismissOnPress(dialog, () => {
      this.close();
    });
    dismissOnPress(surface, () => {
      if (
        dialog.dataset.placement !== "phone" &&
        !surface.hasAttribute("data-zoomed")
      ) {
        this.close();
      }
    });
    surface.addEventListener("pointerdown", this.#onPointerDown);
    surface.addEventListener("pointerup", this.#onPointerUp);
    surface.addEventListener("wheel", this.#onWheel, { passive: false });

    this.#zoom = zoomPicture(surface, {
      parts: () => (this.#picture === undefined ? [] : [this.#picture]),
      size: () => this.#fitted,
      onChange: () => {
        this.#reflect();
      },
      // Two fingers pinch the page, which is the browser's; Ctrl and the
      // wheel zoom only a picture there's more of
      stepsAside: (gesture) =>
        gesture === "pinch" ||
        (gesture === "wheel" && !canActualSize(this.#natural, this.#fitted)),
    });

    onSwipe(
      surface,
      ({ fingers, direction }) => {
        if (fingers !== 1) return;

        if (direction === "down") {
          this.close();

          return;
        }

        const step = stepOfSwipe(direction, this.#rtl);

        if (step !== undefined) this.#go(step);
      },
      { ignore: "[data-movable]" },
    );

    this.#resize = new ResizeObserver(() => {
      if (!dialog.open) return;

      this.#place();
      this.#fit();
    });
    this.#resize.observe(surface);

    this.#closeButton.addEventListener("click", () => {
      this.close();
    });
    this.#previous.addEventListener("click", () => {
      this.#go(-1);
    });
    this.#next.addEventListener("click", () => {
      this.#go(1);
    });
    this.#actual.addEventListener("click", () => {
      this.#toggleActual();
    });
    this.#openOriginal.addEventListener("click", () => {
      this.#openOriginalInTab();
    });
    this.#download.addEventListener("click", () => {
      void this.#save();
    });
    root.append(dialog);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("keydown", this.#onKeydown);
    this.#clearLoad();

    // A closing viewer has no fade left to wait for; an open one that's only
    // being moved keeps its picture
    if (this.#cancelTeardown !== undefined) this.#teardown();

    this.#stopControls?.();
    this.#stopControls = undefined;
  }

  protected override update(changed: ReadonlySet<string>) {
    const dialog = this.#dialog;
    const items = this.#items;
    const count = items.length;
    const index = this.#clamped(count);
    const item = items[index];
    const rtl = this.#rtl;

    this.#heading.textContent = item?.name ?? this.heading;

    // The same source under another name loads nothing, so the name follows here
    if (
      this.#picture?.getAttribute("src") === item?.src &&
      this.#picture !== undefined
    ) {
      this.#picture.alt = item?.name ?? "";
    }

    this.#count.textContent = `${index + 1} / ${count}`;
    this.#count.hidden = count < 2;

    for (const button of [this.#previous, this.#next]) {
      button.hidden = count < 2;
    }

    // Emptied, the group would still draw its border, as a dot
    this.#previous
      .closest("gw-control-group")
      ?.toggleAttribute("hidden", count < 2);

    // A button that disables while it has focus hands it to the picture, so
    // the keys still work
    const refocus = [
      [this.#previous, index <= 0],
      [this.#next, index >= count - 1],
    ] as const;

    for (const [button, disabled] of refocus) {
      if (disabled && !button.disabled && button.matches(":focus-within")) {
        this.#surface.focus({ preventScroll: true });
      }

      button.disabled = disabled;
    }

    this.#previous.icon = rtl ? nextIcon : previousIcon;
    this.#next.icon = rtl ? previousIcon : nextIcon;
    this.#previous.textContent = this.previousLabel;
    this.#next.textContent = this.nextLabel;
    this.#actual.textContent = this.actualLabel;
    this.#openOriginal.textContent = this.openLabel;
    this.#download.textContent = this.downloadLabel;
    this.#closeButton.textContent = this.closeLabel;
    this.#spinner.label = this.loadingLabel;
    this.#message.textContent = this.failedLabel;
    this.#reflect();

    let opened = false;

    if (this.open && !dialog.open) {
      opened = true;

      // A reopen during the closing fade finishes the last one first
      if (this.#cancelTeardown !== undefined) this.#teardown();

      this.#loading = undefined;
      this.#place();
      dialog.showModal();
      // On the document, not the dialog: a press on something that can't take
      // the focus, such as a disabled button, leaves it on the page's body,
      // and the keys should still work
      document.addEventListener("keydown", this.#onKeydown);
      this.#surface.focus({ preventScroll: true });
      // The shell's back gesture closes it as Esc does
      watchCloseRequests(dialog, () => {
        this.close();
      });
      document.dispatchEvent(new Event("gw-dialog-open"));
    }

    if (!this.open && dialog.open) dialog.close();

    if (
      dialog.open &&
      (opened || changed.has("images") || changed.has("index")) &&
      (opened || item?.src !== this.#loading)
    ) {
      this.#load(item);
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-image-viewer": GwImageViewer;
  }
}
