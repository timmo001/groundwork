/**
 * `gw-frame`: a device frame around a mockup.
 * Docs: https://groundwork.timmo.dev/components/sections-dividers-and-frames#frame
 *
 * @module
 */
import { GwElement, css, h } from "./element.js";
import { base } from "./styles.js";

/**
 * A device frame around a mockup: a window with a title bar, a phone, a
 * tablet or a desktop monitor. The default slot is the screen. The frame's
 * chrome is decoration, so assistive technology reads only the `heading`, as
 * the frame's name, and the screen's content.
 *
 * @element gw-frame
 * @summary A device frame around a mockup.
 *
 * @attr {"window"|"phone"|"tablet"|"desktop"} device - The frame's shape. Defaults to `window`.
 * @attr {string} heading - A window's or desktop's title, and the frame's accessible name.
 *
 * @slot - The screen: the mockup.
 *
 * @csspart frame - The frame's outer edge.
 * @csspart bar - The bar over the screen: a window's title bar, or a phone's or tablet's camera.
 * @csspart screen - The area that holds the mockup.
 *
 * @cssprop --gw-frame-width - The frame's width. Defaults to the full width for a window, `18rem` for a phone, `34rem` for a tablet and `46rem` for a desktop, never past its container.
 * @cssprop --gw-frame-aspect - The screen's aspect ratio for a phone, tablet or desktop, a least height the mockup can grow past. Defaults to `9 / 17`, `4 / 3` and `16 / 10`.
 * @cssprop --gw-frame-radius - The frame's corners. Defaults to `--gw-radius-panel`.
 * @cssprop --gw-frame-bezel - The frame's thickness around a phone's, tablet's or desktop's screen. Defaults to `0.5rem`.
 */
export class GwFrame extends GwElement {
  static override properties = {
    device: { reflect: true },
    heading: {},
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
        max-width: 100%;
      }

      .frame {
        --gw-frame-edge: var(--gw-color-border-loud);

        display: flex;
        flex-direction: column;
        width: var(--gw-frame-width, 100%);
        max-width: 100%;
        margin-inline: auto;
        overflow: hidden;
        background: var(--gw-color-surface-lower);
        border: var(--gw-border-width) solid var(--gw-frame-edge);
        border-radius: var(--gw-frame-radius, var(--gw-radius-panel));
        box-shadow: var(--gw-shadow-s);
      }

      .bar {
        display: flex;
        gap: var(--gw-space-3);
        align-items: center;
        min-height: 2rem;
        padding: var(--gw-space-1) var(--gw-space-3);
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
        background: var(--gw-color-surface-low);
        border-bottom: var(--gw-border-width) solid var(--gw-color-border-quiet);
      }

      .lights {
        display: flex;
        gap: var(--gw-space-1);
        flex: none;
      }

      .lights i {
        width: 0.625rem;
        height: 0.625rem;
        background: var(--gw-color-border-loud);
        border-radius: 50%;
      }

      .title {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .screen {
        flex: 1;
        min-width: 0;
        overflow: auto;
        background: var(--gw-color-surface-default);
      }

      :host([device="window"]) .screen {
        padding: var(--gw-space-3);
      }

      /* Phone and tablet: a bezel, with a camera where the bar is */
      :host([device="phone"]) .frame,
      :host([device="tablet"]) .frame {
        padding: var(--gw-frame-bezel, 0.5rem);
        background: var(--gw-frame-edge);
        border-radius: var(--gw-frame-radius, 1.75rem);
      }

      :host([device="phone"]) .frame {
        width: var(--gw-frame-width, 18rem);
      }

      :host([device="tablet"]) .frame {
        width: var(--gw-frame-width, 34rem);
        border-radius: var(--gw-frame-radius, 1.25rem);
      }

      :host([device="phone"]) .bar,
      :host([device="tablet"]) .bar {
        justify-content: center;
        min-height: 1.25rem;
        padding: 0;
        background: transparent;
        border: 0;
      }

      :host([device="phone"]) .bar::before,
      :host([device="tablet"]) .bar::before {
        width: 3rem;
        height: 0.375rem;
        content: "";
        background: var(--gw-color-surface-default);
        border-radius: var(--gw-radius-pill);
        opacity: 0.5;
      }

      :host([device="phone"]) .lights,
      :host([device="phone"]) .title,
      :host([device="tablet"]) .lights,
      :host([device="tablet"]) .title {
        display: none;
      }

      :host([device="phone"]) .screen,
      :host([device="tablet"]) .screen {
        border-radius: calc(var(--gw-frame-radius, 1.75rem) - 0.5rem);
      }

      :host([device="phone"]) .screen {
        aspect-ratio: var(--gw-frame-aspect, 9 / 17);
      }

      :host([device="tablet"]) .screen {
        aspect-ratio: var(--gw-frame-aspect, 4 / 3);
      }

      /* Desktop: a monitor on a stand */
      :host([device="desktop"]) .wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        width: var(--gw-frame-width, 46rem);
        max-width: 100%;
        margin-inline: auto;
      }

      :host([device="desktop"]) .frame {
        width: 100%;
        padding: var(--gw-frame-bezel, 0.5rem);
        background: var(--gw-frame-edge);
      }

      :host([device="desktop"]) .bar {
        min-height: 1.5rem;
        background: var(--gw-color-surface-low);
      }

      :host([device="desktop"]) .screen {
        aspect-ratio: var(--gw-frame-aspect, 16 / 10);
      }

      .stand {
        display: none;
        width: 28%;
        height: 0.75rem;
        background: var(--gw-frame-edge, var(--gw-color-border-loud));
      }

      .foot {
        display: none;
        width: 40%;
        height: 0.375rem;
        background: var(--gw-color-border-loud);
        border-radius: var(--gw-radius-pill);
      }

      :host([device="desktop"]) .stand,
      :host([device="desktop"]) .foot {
        display: block;
      }

      /* Forced colors drop fills, so the chrome keeps an outline */
      @media (forced-colors: active) {
        .frame {
          border-color: CanvasText;
          forced-color-adjust: none;
          background: Canvas;
        }

        .screen,
        .bar {
          color: CanvasText;
          background: Canvas;
        }

        .lights i,
        .stand,
        .foot {
          background: CanvasText;
        }
      }
    `,
  ];

  declare device: "window" | "phone" | "tablet" | "desktop";
  declare heading: string;

  readonly #title = h("span", { class: "title" });

  readonly #frame: HTMLDivElement = h(
    "div",
    { class: "frame", part: "frame", role: "group" },
    h(
      "div",
      { class: "bar", part: "bar", "aria-hidden": "true" },
      h("span", { class: "lights" }, h("i"), h("i"), h("i")),
      this.#title,
    ),
    h("div", { class: "screen", part: "screen" }, h("slot")),
  );

  readonly #wrap: HTMLDivElement = h(
    "div",
    { class: "wrap" },
    this.#frame,
    h("div", { class: "stand", "aria-hidden": "true" }),
    h("div", { class: "foot", "aria-hidden": "true" }),
  );

  constructor() {
    super();
    this.device = "window";
    this.heading = "";
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#wrap);
  }

  protected override update() {
    this.#title.textContent = this.heading;
    this.#frame.setAttribute("aria-label", this.heading);

    if (!this.heading) this.#frame.removeAttribute("aria-label");

    this.#frame.setAttribute("role", this.heading ? "group" : "presentation");
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-frame": GwFrame;
  }
}
