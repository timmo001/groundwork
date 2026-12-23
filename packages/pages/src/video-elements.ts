/**
 * Groundwork video custom elements, built on `GwElement` from
 * `@timmo001/groundwork-ui`: stage, caption, highlight, cursor, keys, A/B
 * frame, real `<video>` clip and timing sweep. All elements are driven by one
 * shared clock (`renderAt(t)`) and render user data as text nodes, never HTML.
 *
 * @module
 */
import { GwElement, base, css, h } from "@timmo001/groundwork-ui";

import {
  collectKeyframes,
  seekHtmlVideo,
  seekTree,
  waitForPaint,
  type ClockDrivenElement,
} from "./video-clock.ts";
import {
  axisTicks,
  cubicBezier,
  ease,
  formatAxisValue,
  formatSpeedLabel,
  interpolateWaypoints,
  playheadOpacity,
  recommendedSpeed,
  sweepDuration,
  sweepKeyframes,
  sweepValue,
  toSeconds,
  tween,
  videoEasings,
  videoModes,
  videoMotion,
  type CursorWaypoint,
  type TimingLane,
  type TimingTone,
  type TimingUnit,
  type VideoKeyframe,
  type VideoMode,
} from "./video-sweep.ts";

const toneColor = (tone: TimingTone | undefined): string => {
  switch (tone) {
    case "accent":
      return "var(--gw-color-accent)";
    case "info":
      return "var(--gw-color-info)";
    case "success":
      return "var(--gw-color-success)";
    case "warning":
      return "var(--gw-color-warning)";
    case "danger":
      return "var(--gw-color-danger)";
    default:
      return "var(--gw-color-border-loud)";
  }
};

const isClockDrivenElement = (el: Element): el is ClockDrivenElement =>
  el instanceof GwVideoStage ||
  el instanceof GwVideoCaption ||
  el instanceof GwVideoHighlight ||
  el instanceof GwVideoCursor ||
  el instanceof GwVideoKeys ||
  el instanceof GwVideoAb ||
  el instanceof GwVideoClip ||
  el instanceof GwTimingSweep;

const isSeekableClipElement = (el: Element) => el instanceof GwVideoClip;

const isKeyframeProviderElement = (el: Element) => el instanceof GwTimingSweep;

/**
 * The 16:9 stage that hosts a Groundwork video page, sets the typography scale
 * (`--gw-font-size-multiplier: 1.3`, floor `--gw-font-size-s`) and theme, and
 * wires `window.renderAt(t)` to the shared deterministic clock.
 *
 * @element gw-video-stage
 * @summary Fixed-size stage and deterministic clock host for Groundwork videos.
 *
 * @attr {number} width - Stage width in pixels. Defaults to `1920`.
 * @attr {number} height - Stage height in pixels. Defaults to `1080`.
 * @attr {number} duration - Video duration in seconds. Defaults to `6`.
 * @attr {number} time - Current playhead time in seconds. Defaults to `0`.
 * @attr {string} theme - Groundwork theme id. Defaults to `glazing`.
 * @attr {"dark"|"darker"|"light"} mode - Color mode, any the themes define. Defaults to `dark`.
 * @attr {number} font-scale - Multiplier written to `--gw-font-size-multiplier`. Defaults to `1.3`.
 * @attr {Array<{time: number, label: string}>} keyframes - Optional JSON array of key frames for `video check`.
 * @attr {boolean} loop - Marks a looping clip: `video check` compares the first frame with the state at `duration` and `video render` warns over 5 MB.
 *
 * @slot - Stage content and overlay elements.
 *
 * @csspart stage - The sized frame container.
 * @csspart content - The padded safe-area content region.
 *
 * @cssprop --gw-video-width - Stage width. Defaults to `1920px`.
 * @cssprop --gw-video-height - Stage height. Defaults to `1080px`.
 * @cssprop --gw-video-padding - Safe-area inset inside the stage. Defaults to `var(--gw-space-8)`.
 * @cssprop --gw-video-surface - Stage background surface. Defaults to `var(--gw-color-surface-default)`.
 */
export class GwVideoStage extends GwElement {
  static override properties = {
    width: { type: "number" },
    height: { type: "number" },
    duration: { type: "number" },
    time: { type: "number" },
    theme: { reflect: true },
    mode: { reflect: true },
    fontScale: { type: "number", attribute: "font-scale" },
    keyframes: { type: "json" },
    loop: { type: "boolean", reflect: true },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
        position: relative;
        width: var(--gw-video-width, 1920px);
        height: var(--gw-video-height, 1080px);
        overflow: hidden;
        background: var(--gw-video-surface, var(--gw-color-surface-default));
        color: var(--gw-color-text-primary);
        font-family: var(--gw-font-sans);
        font-size: var(--gw-font-size-m);
        line-height: 1.45;
      }

      .stage {
        position: relative;
        display: flex;
        flex-direction: column;
        width: 100%;
        height: 100%;
        overflow: hidden;
      }

      .content {
        position: relative;
        display: flex;
        flex-direction: column;
        flex: 1;
        gap: var(--gw-space-5);
        min-width: 0;
        min-height: 0;
        padding: var(--gw-video-padding, var(--gw-space-8));
        overflow: hidden;
      }
    `,
  ];

  declare width: number;
  declare height: number;
  declare duration: number;
  declare time: number;
  declare theme: string;
  declare mode: VideoMode;
  declare fontScale: number;
  declare keyframes: readonly VideoKeyframe[] | undefined;
  declare loop: boolean;

  readonly #stage = h(
    "div",
    { class: "stage", part: "stage" },
    h("div", { class: "content", part: "content" }, h("slot")),
  );

  constructor() {
    super();
    this.width = 1920;
    this.height = 1080;
    this.duration = 6;
    this.time = 0;
    this.theme = "glazing";
    this.mode = "dark";
    this.fontScale = 1.3;
    this.keyframes = undefined;
    this.loop = false;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#registerRuntime();
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#stage);
  }

  protected override update() {
    const width =
      Number.isFinite(this.width) && this.width > 0 ? this.width : 1920;

    const height =
      Number.isFinite(this.height) && this.height > 0 ? this.height : 1080;

    const scale =
      Number.isFinite(this.fontScale) && this.fontScale > 0
        ? this.fontScale
        : 1.3;

    this.style.setProperty("--gw-video-width", `${width}px`);
    this.style.setProperty("--gw-video-height", `${height}px`);
    this.style.setProperty("--gw-font-size-multiplier", String(scale));

    if (this.theme) {
      this.setAttribute("data-gw-theme", this.theme);
      document.documentElement.setAttribute("data-gw-theme", this.theme);
    }

    const mode = videoModes.find((one) => one === this.mode) ?? "dark";

    this.setAttribute("data-gw-mode", mode);
    document.documentElement.setAttribute("data-gw-mode", mode);
    document.documentElement.style.setProperty(
      "--gw-font-size-multiplier",
      String(scale),
    );
    document.documentElement.style.colorScheme =
      mode === "light" ? "light" : "dark";
    window.videoDuration = this.duration;
  }

  /** Returns the declared or discovered key frames for this stage. */
  getKeyframes(): readonly VideoKeyframe[] {
    return collectKeyframes(
      this,
      this.duration,
      Array.isArray(this.keyframes) ? this.keyframes : undefined,
      isKeyframeProviderElement,
    );
  }

  /** Renders the entire stage and its descendants at exact time `t` (seconds). */
  async renderAt(t: number): Promise<void> {
    const clamped = Number.isFinite(t) ? Math.max(0, t) : 0;

    this.time = clamped;
    await seekTree(this, clamped, {
      isClockDriven: isClockDrivenElement,
      isSeekableClip: isSeekableClipElement,
    });

    if (window.onVideoFrame !== undefined) {
      await window.onVideoFrame(clamped);
    }

    this.dispatchEvent(
      new CustomEvent("gw-video-frame", {
        detail: { time: clamped },
        bubbles: true,
        composed: true,
      }),
    );

    // Animations and the page's own frame hook have only now put a target
    // where it is at `t`, so what points at one is placed again
    await Promise.all(
      [...this.querySelectorAll("gw-video-highlight, gw-video-cursor")].flatMap(
        (el) => {
          if (el instanceof GwVideoHighlight || el instanceof GwVideoCursor) {
            el.requestUpdate("time");

            return [el.updateComplete];
          }

          return [];
        },
      ),
    );

    await waitForPaint();
  }

  #registerRuntime() {
    window.videoDuration = this.duration;
    window.renderAt = (t: number) => this.renderAt(t);

    if (window.videoKeyframes === undefined) {
      Object.defineProperty(window, "videoKeyframes", {
        configurable: true,
        get: () => this.getKeyframes(),
      });
    }
  }
}

interface CaptionCue {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/**
 * Short caption at the bottom (or top) of a video stage on a solid Groundwork
 * surface. Supports either static/slotted text with `start`/`end` or timed
 * `cues`.
 *
 * @element gw-video-caption
 * @summary Short timed caption on a solid Groundwork surface.
 *
 * @attr {string} text - Caption text, rendered as a text node.
 * @attr {"bottom"|"top"} position - Vertical placement inside the stage. Defaults to `bottom`.
 * @attr {number} start - Stage time in seconds when the caption appears.
 * @attr {number} end - Stage time in seconds when the caption hides.
 * @attr {number} time - Current stage time in seconds, set by the clock.
 * @attr {Array<{start: number, end: number, text: string}>} cues - Optional timed caption cues.
 *
 * @slot - Fallback caption text when `text` and `cues` are empty.
 *
 * @csspart caption - The solid caption surface.
 *
 * @cssprop --gw-video-caption-offset - Distance from the stage edge. Defaults to `var(--gw-space-6)`.
 * @cssprop --gw-video-caption-bg - Solid surface fill. Defaults to `var(--gw-color-surface-raised)`.
 */
export class GwVideoCaption extends GwElement {
  static override properties = {
    text: {},
    position: { reflect: true },
    start: { type: "number" },
    end: { type: "number" },
    time: { type: "number" },
    cues: { type: "json" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        position: absolute;
        inset-inline: var(--gw-space-8);
        bottom: var(--gw-video-caption-offset, var(--gw-space-6));
        display: flex;
        justify-content: center;
        pointer-events: none;
        z-index: 20;
      }

      :host([position="top"]) {
        top: var(--gw-video-caption-offset, var(--gw-space-6));
        bottom: auto;
      }

      .caption {
        max-width: 78%;
        padding: var(--gw-space-2) var(--gw-space-5);
        font-size: var(--gw-font-size-l);
        font-weight: var(--gw-font-weight-strong);
        line-height: 1.35;
        color: var(--gw-color-text-strong);
        text-align: center;
        background: var(--gw-video-caption-bg, var(--gw-color-surface-raised));
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
        box-shadow: var(--gw-shadow-m);
      }

      .caption[hidden] {
        display: none;
      }

      @media (forced-colors: active) {
        .caption {
          background: Canvas;
          color: CanvasText;
          border-color: CanvasText;
        }
      }
    `,
  ];

  declare text: string;
  declare position: "bottom" | "top";
  declare start: number | undefined;
  declare end: number | undefined;
  declare time: number;
  declare cues: readonly CaptionCue[] | undefined;

  readonly #label = h("span");
  readonly #slot = h("slot");
  readonly #box = h(
    "div",
    { class: "caption", part: "caption", role: "note" },
    this.#label,
    this.#slot,
  );

  constructor() {
    super();
    this.text = "";
    this.position = "bottom";
    this.start = undefined;
    this.end = undefined;
    this.time = 0;
    this.cues = undefined;
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#box);
  }

  protected override update() {
    const t = Number.isFinite(this.time) ? this.time : 0;
    const cues = Array.isArray(this.cues) ? this.cues : [];

    if (cues.length > 0) {
      const active = cues.find((cue) => t >= cue.start && t <= cue.end);

      this.#slot.hidden = true;

      if (active === undefined) {
        this.#box.hidden = true;
        this.#label.textContent = "";
      } else {
        this.#box.hidden = false;
        this.#label.textContent = active.text;
      }

      return;
    }

    const inWindow =
      (this.start === undefined ||
        !Number.isFinite(this.start) ||
        t >= this.start) &&
      (this.end === undefined || !Number.isFinite(this.end) || t <= this.end);

    if (this.text) {
      this.#label.textContent = this.text;
      this.#slot.hidden = true;
      this.#box.hidden = !inWindow;
    } else {
      this.#label.textContent = "";
      this.#slot.hidden = false;
      this.#box.hidden = !inWindow;
    }
  }
}

/**
 * One highlight box drawn around a target element or explicit rectangle for
 * 1 to 2 seconds, framing the area that proves the result (a count, a passing
 * line, a saved status), never a change that's already plain to see.
 *
 * @element gw-video-highlight
 * @summary Timed highlight frame around a target element or coordinates.
 *
 * @attr {string} target - CSS selector for an element inside the stage to frame.
 * @attr {number} x - Explicit left offset in stage pixels when `target` is omitted.
 * @attr {number} y - Explicit top offset in stage pixels when `target` is omitted.
 * @attr {number} width - Explicit width in stage pixels.
 * @attr {number} height - Explicit height in stage pixels.
 * @attr {number} padding - Padding around the target box in pixels. Defaults to `8`.
 * @attr {number} start - Stage time in seconds when the highlight appears. Defaults to `0`.
 * @attr {number} end - Stage time in seconds when the highlight hides. Defaults to `1.5`.
 * @attr {number} time - Current stage time in seconds.
 * @attr {string} label - Optional short label pill on the top edge.
 * @attr {"accent"|"info"|"success"|"warning"|"danger"} tone - Highlight color tone. Defaults to `accent`.
 *
 * @csspart box - The highlight outline box.
 * @csspart label - The optional label pill.
 *
 * @cssprop --gw-video-highlight-color - Highlight stroke color. Defaults to the `tone`'s color.
 * @cssprop --gw-video-highlight-width - Stroke width. Defaults to `3px`.
 */
export class GwVideoHighlight extends GwElement {
  static override properties = {
    target: {},
    x: { type: "number" },
    y: { type: "number" },
    width: { type: "number" },
    height: { type: "number" },
    padding: { type: "number" },
    start: { type: "number" },
    end: { type: "number" },
    time: { type: "number" },
    label: {},
    tone: { reflect: true },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 15;
      }

      .box {
        position: absolute;
        box-sizing: border-box;
        border: var(--gw-video-highlight-width, 3px) solid
          var(--gw-video-highlight-color, var(--tone));
        border-radius: var(--gw-radius-panel);
        box-shadow: 0 0 0 4px
          color-mix(
            in oklab,
            var(--gw-video-highlight-color, var(--tone)) 22%,
            transparent
          );
      }

      .box[hidden] {
        display: none;
      }

      .label {
        position: absolute;
        top: calc(-1 * var(--gw-space-8));
        left: 0;
        padding: var(--gw-space-1) var(--gw-space-3);
        font-size: var(--gw-font-size-s);
        font-weight: var(--gw-font-weight-strong);
        white-space: nowrap;
        color: var(--gw-color-text-strong);
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid
          var(--gw-video-highlight-color, var(--tone));
        border-radius: var(--gw-radius-pill);
      }

      .label[hidden] {
        display: none;
      }

      @media (forced-colors: active) {
        .box {
          border-color: Highlight;
          box-shadow: none;
        }
      }
    `,
  ];

  declare target: string;
  declare x: number;
  declare y: number;
  declare width: number;
  declare height: number;
  declare padding: number;
  declare start: number;
  declare end: number;
  declare time: number;
  declare label: string;
  declare tone: TimingTone;

  readonly #label = h("span", { class: "label", part: "label" });
  readonly #box = h("div", { class: "box", part: "box" }, this.#label);

  constructor() {
    super();
    this.target = "";
    this.x = 0;
    this.y = 0;
    this.width = 0;
    this.height = 0;
    this.padding = 8;
    this.start = 0;
    this.end = 1.5;
    this.time = 0;
    this.label = "";
    this.tone = "accent";
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#box);
  }

  protected override update() {
    const t = Number.isFinite(this.time) ? this.time : 0;
    const start = Number.isFinite(this.start) ? this.start : 0;
    const end = Number.isFinite(this.end) ? this.end : start + 1.5;
    const fade = 0.15;

    let opacity = 0;

    if (t >= start && t <= end) {
      if (t - start < fade) opacity = (t - start) / fade;
      else if (end - t < fade) opacity = (end - t) / fade;
      else opacity = 1;
    }

    if (opacity <= 0.001) {
      this.#box.hidden = true;

      return;
    }

    const rect = this.#resolveRect();

    if (rect === null || rect.width <= 0 || rect.height <= 0) {
      this.#box.hidden = true;

      return;
    }

    this.#box.hidden = false;
    // Its own property, so the page's --gw-video-highlight-color still wins
    this.#box.style.setProperty("--tone", toneColor(this.tone));
    this.#box.style.left = `${rect.x}px`;
    this.#box.style.top = `${rect.y}px`;
    this.#box.style.width = `${rect.width}px`;
    this.#box.style.height = `${rect.height}px`;
    this.#box.style.opacity = opacity.toFixed(3);

    this.#label.textContent = this.label;
    this.#label.hidden = this.label.trim() === "";
  }

  #resolveRect() {
    const pad = Number.isFinite(this.padding) ? this.padding : 8;

    if (this.target) {
      const stage = this.closest("gw-video-stage") ?? document.body;
      const targetEl = stage.querySelector(this.target);

      if (targetEl === null) return null;

      const stageRect = this.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();

      return {
        x: targetRect.left - stageRect.left - pad,
        y: targetRect.top - stageRect.top - pad,
        width: targetRect.width + pad * 2,
        height: targetRect.height + pad * 2,
      };
    }

    return {
      x: this.x - pad,
      y: this.y - pad,
      width: this.width + pad * 2,
      height: this.height + pad * 2,
    };
  }
}

/**
 * Large pointer cursor that moves smoothly between stage coordinates or target
 * elements along declared waypoints driven by the shared clock.
 *
 * @element gw-video-cursor
 * @summary Large deterministic cursor for pointing at interface interactions.
 *
 * @attr {number} x - Static x position in stage pixels when `waypoints` is empty.
 * @attr {number} y - Static y position in stage pixels when `waypoints` is empty.
 * @attr {number} size - Cursor height in pixels. Defaults to `40`.
 * @attr {boolean} pressed - Draws the click ring around the cursor tip.
 * @attr {number} time - Current stage time in seconds.
 * @attr {Array<{t: number, x?: number, y?: number, target?: string, click?: boolean}>} waypoints - Timed waypoints.
 *
 * @csspart cursor - The cursor container positioned at `(x, y)`.
 * @csspart ring - The click indicator ring.
 */
export class GwVideoCursor extends GwElement {
  static override properties = {
    x: { type: "number" },
    y: { type: "number" },
    size: { type: "number" },
    pressed: { type: "boolean", reflect: true },
    time: { type: "number" },
    waypoints: { type: "json" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 30;
      }

      .cursor {
        position: absolute;
        top: 0;
        left: 0;
        transform-origin: top left;
        filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.45));
      }

      .cursor[hidden] {
        display: none;
      }

      .ring {
        position: absolute;
        top: -12px;
        left: -12px;
        width: 24px;
        height: 24px;
        border: 3px solid var(--gw-color-accent);
        border-radius: 50%;
        background: color-mix(
          in oklab,
          var(--gw-color-accent) 25%,
          transparent
        );
      }

      .ring[hidden] {
        display: none;
      }

      svg {
        display: block;
      }
    `,
  ];

  declare x: number;
  declare y: number;
  declare size: number;
  declare pressed: boolean;
  declare time: number;
  declare waypoints: readonly CursorWaypoint[] | undefined;

  readonly #ring = h("span", { class: "ring", part: "ring", hidden: true });
  readonly #svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  readonly #cursor = h("div", { class: "cursor", part: "cursor" }, this.#ring);

  constructor() {
    super();
    this.x = -100;
    this.y = -100;
    this.size = 40;
    this.pressed = false;
    this.time = 0;
    this.waypoints = undefined;

    this.#svg.setAttribute("viewBox", "0 0 28 32");
    this.#svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");

    path.setAttribute(
      "d",
      "M3 2L3 26.5L9.5 20.5L14.5 30L18.5 28L13.5 18.5L23 18.5L3 2Z",
    );
    path.setAttribute("fill", "#ffffff");
    path.setAttribute("stroke", "#111111");
    path.setAttribute("stroke-width", "2.2");
    path.setAttribute("stroke-linejoin", "round");
    this.#svg.append(path);
    this.#cursor.append(this.#svg);
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#cursor);
  }

  protected override update() {
    const size = Number.isFinite(this.size) && this.size > 0 ? this.size : 40;

    this.#svg.setAttribute("width", String(Math.round(size * 0.875)));
    this.#svg.setAttribute("height", String(Math.round(size)));

    const rawWaypoints = Array.isArray(this.waypoints) ? this.waypoints : [];

    if (rawWaypoints.length > 0) {
      const stage = this.closest("gw-video-stage") ?? document.body;
      const stageRect = this.getBoundingClientRect();

      const resolved = rawWaypoints.flatMap((wp) => {
        if (wp.target !== undefined) {
          const el = stage.querySelector(wp.target);

          if (el === null) return [];

          const r = el.getBoundingClientRect();

          return [
            {
              t: wp.t,
              x: r.left - stageRect.left + r.width / 2,
              y: r.top - stageRect.top + r.height / 2,
              click: wp.click,
            },
          ];
        }

        return [
          {
            t: wp.t,
            x: wp.x ?? 0,
            y: wp.y ?? 0,
            click: wp.click,
          },
        ];
      });

      const pose = interpolateWaypoints(
        resolved,
        Number.isFinite(this.time) ? this.time : 0,
      );

      this.#cursor.hidden = !pose.visible;
      this.#cursor.style.transform = `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, 0)`;
      this.#ring.hidden = !pose.pressed;

      return;
    }

    const visible = this.x >= 0 && this.y >= 0;

    this.#cursor.hidden = !visible;
    this.#cursor.style.transform = `translate3d(${this.x}px, ${this.y}px, 0)`;
    this.#ring.hidden = !this.pressed;
  }
}

interface KeysCue {
  readonly start: number;
  readonly end: number;
  readonly keys: readonly string[];
}

const parseKeysList = (raw: string): readonly string[] => {
  const trimmed = raw.trim();

  if (trimmed === "") return [];

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed
      .slice(1, -1)
      .split(",")
      .map((part) => part.trim().replace(/^["']|["']$/g, ""))
      .filter((part) => part !== "");
  }

  return trimmed
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "");
};

/**
 * Displays keys pressed as Groundwork-styled key caps on a solid surface.
 *
 * @element gw-video-keys
 * @summary Key-cap overlay showing shortcuts or keys pressed during a video.
 *
 * @attr {string} keys - Comma-separated or JSON array of key labels (e.g. `Ctrl,K`).
 * @attr {"bottom-right"|"bottom-left"|"top-right"|"top-left"} position - Corner placement. Defaults to `bottom-right`.
 * @attr {number} start - Stage time in seconds when keys appear.
 * @attr {number} end - Stage time in seconds when keys hide.
 * @attr {number} time - Current stage time in seconds.
 * @attr {Array<{start: number, end: number, keys: string[]}>} cues - Optional timed key presses.
 *
 * @csspart container - The solid surface behind the key caps.
 * @csspart key - Each `<kbd>` key cap.
 */
export class GwVideoKeys extends GwElement {
  static override properties = {
    keys: {},
    position: { reflect: true },
    start: { type: "number" },
    end: { type: "number" },
    time: { type: "number" },
    cues: { type: "json" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        position: absolute;
        right: var(--gw-space-8);
        bottom: var(--gw-space-6);
        pointer-events: none;
        z-index: 25;
      }

      :host([position="bottom-left"]) {
        right: auto;
        left: var(--gw-space-8);
      }

      :host([position="top-right"]) {
        top: var(--gw-space-6);
        bottom: auto;
      }

      :host([position="top-left"]) {
        top: var(--gw-space-6);
        right: auto;
        bottom: auto;
        left: var(--gw-space-8);
      }

      .container {
        display: inline-flex;
        align-items: center;
        gap: var(--gw-space-2);
        padding: var(--gw-space-2) var(--gw-space-3);
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
        box-shadow: var(--gw-shadow-m);
      }

      .container[hidden] {
        display: none;
      }

      kbd {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 2.25rem;
        padding: var(--gw-space-1) var(--gw-space-3);
        font-family: var(--gw-font-mono);
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        background: var(--gw-color-surface-low);
        border: var(--gw-border-width) solid var(--gw-color-border-loud);
        border-bottom-width: 3px;
        border-radius: var(--gw-radius-s);
      }

      .plus {
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
      }

      @media (forced-colors: active) {
        .container,
        kbd {
          background: Canvas;
          color: CanvasText;
          border-color: CanvasText;
        }
      }
    `,
  ];

  declare keys: string;
  declare position: "bottom-right" | "bottom-left" | "top-right" | "top-left";
  declare start: number | undefined;
  declare end: number | undefined;
  declare time: number;
  declare cues: readonly KeysCue[] | undefined;

  readonly #container = h("div", {
    class: "container",
    part: "container",
    role: "note",
  });

  constructor() {
    super();
    this.keys = "";
    this.position = "bottom-right";
    this.start = undefined;
    this.end = undefined;
    this.time = 0;
    this.cues = undefined;
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#container);
  }

  protected override update() {
    const t = Number.isFinite(this.time) ? this.time : 0;
    const cues = Array.isArray(this.cues) ? this.cues : [];
    let activeKeys: readonly string[] = [];

    if (cues.length > 0) {
      const cue = cues.find((item) => t >= item.start && t <= item.end);

      activeKeys = cue?.keys ?? [];
    } else {
      const inWindow =
        (this.start === undefined ||
          !Number.isFinite(this.start) ||
          t >= this.start) &&
        (this.end === undefined || !Number.isFinite(this.end) || t <= this.end);

      activeKeys = inWindow ? parseKeysList(this.keys) : [];
    }

    if (activeKeys.length === 0) {
      this.#container.hidden = true;
      this.#container.replaceChildren();

      return;
    }

    this.#container.hidden = false;

    const nodes: Node[] = [];

    activeKeys.forEach((label, index) => {
      if (index > 0) {
        nodes.push(h("span", { class: "plus", "aria-hidden": "true" }, "+"));
      }

      nodes.push(h("kbd", { part: "key" }, label));
    });

    this.#container.replaceChildren(...nodes);
  }
}

/**
 * An A/B comparison frame with equal panes, identical crop and one shared
 * clock. Supports `side-by-side` (timings and runs), `sequence` (one after the
 * other in the same frame for interactions) and `wipe` (split wipe for still
 * visual changes).
 *
 * @element gw-video-ab
 * @summary Before/after comparison frame in side-by-side, sequence or wipe layout.
 *
 * @attr {"side-by-side"|"sequence"|"wipe"} layout - Comparison layout. Defaults to `side-by-side`.
 * @attr {string} before-label - Label for the before pane. Defaults to `Before`.
 * @attr {string} after-label - Label for the after pane. Defaults to `After`.
 * @attr {number} switch-at - Stage time in seconds to switch from Before to After in `sequence` layout. Defaults to `3`.
 * @attr {number} wipe - Static wipe split position from `0` to `1`. Defaults to `0.5`.
 * @attr {number} wipe-start - Stage time in seconds when the divider starts sweeping from the right edge to the left, opening on Before.
 * @attr {number} wipe-end - Stage time in seconds when the divider reaches the left edge, leaving After.
 * @attr {number} time - Current stage time in seconds.
 *
 * @slot before - The before pane content.
 * @slot after - The after pane content.
 *
 * @csspart frame - The outer layout grid or stack.
 * @csspart pane - Each comparison pane.
 * @csspart label - The solid label pill on each pane.
 * @csspart divider - The vertical split line in `wipe` layout.
 */
export class GwVideoAb extends GwElement {
  static override properties = {
    layout: { reflect: true },
    beforeLabel: { attribute: "before-label" },
    afterLabel: { attribute: "after-label" },
    switchAt: { type: "number", attribute: "switch-at" },
    wipe: { type: "number" },
    wipeStart: { type: "number", attribute: "wipe-start" },
    wipeEnd: { type: "number", attribute: "wipe-end" },
    time: { type: "number" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
        min-height: 0;
      }

      .frame {
        position: relative;
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: var(--gw-space-5);
        flex: 1;
        min-width: 0;
        min-height: 0;
      }

      :host([layout="sequence"]) .frame,
      :host([layout="wipe"]) .frame {
        display: block;
      }

      .pane {
        position: relative;
        display: flex;
        flex-direction: column;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
        background: var(--gw-color-surface-low);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      :host([layout="sequence"]) .pane,
      :host([layout="wipe"]) .pane {
        position: absolute;
        inset: 0;
      }

      .pane[hidden] {
        display: none;
      }

      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: var(--gw-space-3) var(--gw-space-4);
        background: var(--gw-color-surface-raised);
        border-bottom: var(--gw-border-width) solid var(--gw-color-border-quiet);
        flex: none;
      }

      .label {
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
      }

      .body {
        position: relative;
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
      }

      .divider {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 3px;
        background: var(--gw-color-accent);
        pointer-events: none;
        z-index: 5;
      }

      .divider[hidden] {
        display: none;
      }

      /* After shows on the right of the divider, so its label sits there */
      :host([layout="wipe"]) [data-pane="after"] .header {
        justify-content: flex-end;
      }

      @media (forced-colors: active) {
        .pane {
          border-color: CanvasText;
        }

        .divider {
          background: Highlight;
        }
      }
    `,
  ];

  declare layout: "side-by-side" | "sequence" | "wipe";
  declare beforeLabel: string;
  declare afterLabel: string;
  declare switchAt: number;
  declare wipe: number;
  declare wipeStart: number | undefined;
  declare wipeEnd: number | undefined;
  declare time: number;

  readonly #beforeTitle = h("span", { class: "label", part: "label" });
  readonly #afterTitle = h("span", { class: "label", part: "label" });

  readonly #beforePane = h(
    "section",
    { class: "pane", part: "pane", "data-pane": "before" },
    h("div", { class: "header" }, this.#beforeTitle),
    h("div", { class: "body" }, h("slot", { name: "before" })),
  );

  readonly #afterPane = h(
    "section",
    { class: "pane", part: "pane", "data-pane": "after" },
    h("div", { class: "header" }, this.#afterTitle),
    h("div", { class: "body" }, h("slot", { name: "after" })),
  );

  readonly #divider = h("div", {
    class: "divider",
    part: "divider",
    hidden: true,
  });

  readonly #frame = h(
    "div",
    { class: "frame", part: "frame" },
    this.#beforePane,
    this.#afterPane,
    this.#divider,
  );

  constructor() {
    super();
    this.layout = "side-by-side";
    this.beforeLabel = "Before";
    this.afterLabel = "After";
    this.switchAt = 3;
    this.wipe = 0.5;
    this.wipeStart = undefined;
    this.wipeEnd = undefined;
    this.time = 0;
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#frame);
  }

  protected override update() {
    this.#beforeTitle.textContent = this.beforeLabel || "Before";
    this.#afterTitle.textContent = this.afterLabel || "After";

    const t = Number.isFinite(this.time) ? this.time : 0;

    if (this.layout === "sequence") {
      const showAfter =
        t >= (Number.isFinite(this.switchAt) ? this.switchAt : 3);

      this.#beforePane.hidden = showAfter;
      this.#afterPane.hidden = !showAfter;
      this.#afterPane.style.clipPath = "";
      this.#divider.hidden = true;

      return;
    }

    if (this.layout === "wipe") {
      this.#beforePane.hidden = false;
      this.#afterPane.hidden = false;

      let ratio = Number.isFinite(this.wipe) ? this.wipe : 0.5;

      if (
        this.wipeStart !== undefined &&
        this.wipeEnd !== undefined &&
        Number.isFinite(this.wipeStart) &&
        Number.isFinite(this.wipeEnd) &&
        this.wipeEnd > this.wipeStart
      ) {
        // The divider sweeps from the right edge to the left, so the wipe
        // opens on Before and ends on After
        ratio = 1 - (t - this.wipeStart) / (this.wipeEnd - this.wipeStart);
      }

      ratio = Math.max(0, Math.min(1, ratio));

      const pct = (ratio * 100).toFixed(2);

      this.#afterPane.style.clipPath = `inset(0 0 0 ${pct}%)`;
      // No line at either edge once one side fills the frame
      this.#divider.hidden = ratio === 0 || ratio === 1;
      this.#divider.style.left = `${pct}%`;

      return;
    }

    this.#beforePane.hidden = false;
    this.#afterPane.hidden = false;
    this.#afterPane.style.clipPath = "";
    this.#divider.hidden = true;
  }
}

/**
 * A real screen or terminal recording inside a `<video>`, deterministically
 * seeked from the stage clock so recordings compose cleanly inside an A/B
 * comparison or annotated frame.
 *
 * @element gw-video-clip
 * @summary Real `<video>` clip seeked from the shared stage clock.
 *
 * @attr {string} src - URL or relative path to the video file.
 * @attr {number} start - Stage time in seconds when the clip begins. Defaults to `0`.
 * @attr {number} offset - Starting offset within the source video in seconds. Defaults to `0`.
 * @attr {number} rate - Playback speed multiplier relative to stage time. Defaults to `1`.
 * @attr {"contain"|"cover"} fit - Object-fit mode. Defaults to `contain`.
 * @attr {string} poster - Optional poster image URL.
 * @attr {boolean} frame - Sits the recording in a rounded app window on a calm canvas, for release pieces. Off by default.
 * @attr {number} time - Current stage time in seconds.
 *
 * @csspart window - The rounded window around the recording when `frame` is set.
 * @csspart video - The inner `<video>` element.
 *
 * @cssprop --gw-video-frame-inset - Space between the window and the clip's edge when `frame` is set. Defaults to `var(--gw-space-8)`.
 * @cssprop --gw-video-frame-canvas - Canvas behind the window. Defaults to `var(--gw-color-surface-lower)`.
 */
export class GwVideoClip extends GwElement {
  static override properties = {
    src: {},
    start: { type: "number" },
    offset: { type: "number" },
    rate: { type: "number" },
    fit: { reflect: true },
    poster: {},
    frame: { type: "boolean", reflect: true },
    time: { type: "number" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
        width: 100%;
        height: 100%;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
        background: var(--gw-color-surface-lower);
      }

      .window {
        display: contents;
      }

      video {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }

      :host([fit="cover"]) video {
        object-fit: cover;
      }

      :host([frame]) {
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        padding: var(--gw-video-frame-inset, var(--gw-space-8));
        background: var(--gw-video-frame-canvas, var(--gw-color-surface-lower));
        container-type: size;
      }

      :host([frame]) .window {
        display: block;
        flex: none;
        width: min(100cqw, calc(100cqh * var(--gw-video-clip-aspect, 1.7778)));
        aspect-ratio: var(--gw-video-clip-aspect, 1.7778);
        overflow: hidden;
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-l);
        box-shadow: var(--gw-shadow-l);
      }

      :host([frame]) video {
        object-fit: fill;
      }

      @media (forced-colors: active) {
        :host([frame]) .window {
          border-color: CanvasText;
        }
      }
    `,
  ];

  declare src: string;
  declare start: number;
  declare offset: number;
  declare rate: number;
  declare fit: "contain" | "cover";
  declare poster: string;
  declare frame: boolean;
  declare time: number;

  readonly #video: HTMLVideoElement;
  readonly #window: HTMLElement;

  constructor() {
    super();
    this.src = "";
    this.start = 0;
    this.offset = 0;
    this.rate = 1;
    this.fit = "contain";
    this.poster = "";
    this.frame = false;
    this.time = 0;

    this.#video = h("video", {
      part: "video",
      muted: true,
      playsinline: true,
      preload: "auto",
    });
    this.#video.muted = true;
    this.#window = h("div", { class: "window", part: "window" }, this.#video);

    // The window takes the recording's own shape, so its corners hug the picture
    this.#video.addEventListener("loadedmetadata", () => {
      const { videoWidth, videoHeight } = this.#video;

      if (videoWidth > 0 && videoHeight > 0) {
        this.style.setProperty(
          "--gw-video-clip-aspect",
          String(videoWidth / videoHeight),
        );
      }
    });
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#window);
  }

  protected override update(changed: ReadonlySet<string>) {
    if (changed.has("src") && this.src) {
      this.#video.src = this.src;
    }

    if (changed.has("poster")) {
      if (this.poster) this.#video.poster = this.poster;
      else this.#video.removeAttribute("poster");
    }
  }

  /** Seeks the inner `<video>` deterministically for stage time `timeSeconds`. */
  async seekToStageTime(timeSeconds: number): Promise<void> {
    if (!this.src) return;

    const start = Number.isFinite(this.start) ? this.start : 0;
    const offset = Number.isFinite(this.offset) ? this.offset : 0;
    const rate = Number.isFinite(this.rate) && this.rate > 0 ? this.rate : 1;
    const elapsed = Math.max(0, timeSeconds - start);
    const target = Math.max(0, offset + elapsed * rate);

    await seekHtmlVideo(this.#video, target);
  }
}

/**
 * Constant-speed timing sweep chart on a real-time axis (seconds or
 * milliseconds). Displays the playback multiplier (`1:1` under ~2 s, or e.g.
 * `20x`), fades the playhead out ~200 ms after the sweep finishes so callouts
 * stay unobstructed during the hold, and enforces explicit column budgets so
 * monospace labels never clip into bars.
 *
 * @element gw-timing-sweep
 * @summary Constant-speed real-time timing comparison chart.
 *
 * @attr {string} heading - Short chart heading.
 * @attr {number} max - Axis maximum in `unit`. Must be a whole multiple of `step`.
 * @attr {number} step - Tick step in `unit`.
 * @attr {"s"|"ms"} unit - Axis unit (`s` or `ms`). Defaults to `s`.
 * @attr {number} speed - Playback speed multiplier (e.g. `20` for 20x, `1` for 1:1).
 * @attr {number} start - Stage time in seconds when this sweep begins. Defaults to `0`.
 * @attr {number} hold - Hold duration in seconds after the sweep ends. Defaults to `2.5`.
 * @attr {number} fade-out - Playhead fade-out duration in seconds after the sweep ends. Defaults to `0.2`.
 * @attr {number} time - Current stage time in seconds.
 * @attr {string} label-width - CSS width for the row label column. Defaults to `20rem`.
 * @attr {Array<TimingLane>} lanes - JSON array of lanes to plot.
 *
 * @csspart header - Heading, speed badge and live tabular clock row.
 * @csspart speed - Playback speed pill (`1:1` or `20x`).
 * @csspart clock - Live tabular clock readout.
 * @csspart rows - The lane rows container.
 * @csspart row - Each lane row.
 * @csspart label - Each lane's label column.
 * @csspart track - Each lane's bar track.
 * @csspart value - Each lane's final value / callout column.
 * @csspart axis - The bottom x-axis tick row.
 * @csspart playhead - The moving vertical playhead line.
 *
 * @cssprop --gw-timing-label-width - Width of the lane label column. Defaults to `20rem`.
 * @cssprop --gw-timing-value-width - Width of the right value column. Defaults to `10rem`.
 * @cssprop --gw-timing-bar-height - Height of each bar track. Defaults to `2.5rem`.
 */
export class GwTimingSweep extends GwElement {
  static override properties = {
    heading: {},
    max: { type: "number" },
    step: { type: "number" },
    unit: { reflect: true },
    speed: { type: "number" },
    start: { type: "number" },
    hold: { type: "number" },
    fadeOut: { type: "number", attribute: "fade-out" },
    time: { type: "number" },
    labelWidth: { attribute: "label-width" },
    lanes: { type: "json" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-5);
        min-width: 0;
        width: 100%;
      }

      .header {
        display: flex;
        flex-wrap: nowrap;
        align-items: baseline;
        justify-content: space-between;
        gap: var(--gw-space-4);
        min-width: 0;
      }

      .heading-group {
        display: flex;
        align-items: center;
        gap: var(--gw-space-3);
        min-width: 0;
        flex: 1;
      }

      .heading {
        margin: 0;
        font-size: var(--gw-font-size-xl);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        min-width: 0;
      }

      .speed {
        flex: none;
        padding: var(--gw-space-1) var(--gw-space-3);
        font-family: var(--gw-font-figures);
        font-variant-numeric: tabular-nums;
        font-size: var(--gw-font-size-s);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-pill);
      }

      .clock {
        flex: none;
        font-family: var(--gw-font-figures);
        font-variant-numeric: tabular-nums;
        font-size: var(--gw-font-size-l);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-secondary);
        white-space: nowrap;
      }

      .chart {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-4);
        padding: var(--gw-space-5);
        background: var(--gw-color-surface-low);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
        min-width: 0;
      }

      .rows {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-4);
        min-width: 0;
      }

      .row {
        display: grid;
        grid-template-columns:
          var(--gw-timing-label-width, 20rem)
          minmax(0, 1fr)
          var(--gw-timing-value-width, 10rem);
        gap: var(--gw-space-4);
        align-items: center;
        min-width: 0;
      }

      .label-col {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
        min-width: 0;
      }

      .label-text {
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        overflow-wrap: break-word;
      }

      .sublabel-text {
        font-family: var(--gw-font-mono);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
        white-space: nowrap;
        overflow: hidden;
      }

      .legend {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-4);
        align-items: center;
      }

      .legend[hidden] {
        display: none;
      }

      .legend-item {
        display: inline-flex;
        align-items: center;
        gap: var(--gw-space-2);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
      }

      .legend-swatch {
        width: 0.875rem;
        height: 0.875rem;
        border-radius: var(--gw-radius-xs);
        flex: none;
      }

      .track {
        position: relative;
        height: var(--gw-timing-bar-height, 2.5rem);
        padding-inline: var(--gw-timing-axis-inset, 2.5rem);
        background: var(--gw-color-surface-raised);
        border: var(--gw-border-width) solid var(--gw-color-border-quiet);
        border-radius: var(--gw-radius-s);
        overflow: hidden;
      }

      .track-inner {
        position: relative;
        width: 100%;
        height: 100%;
      }

      .gridlines {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }

      .gridline {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 1px;
        background: var(--gw-color-border-quiet);
        opacity: 0.55;
      }

      .bar {
        position: absolute;
        top: 4px;
        bottom: 4px;
        left: 0;
        border-radius: var(--gw-radius-xs);
      }

      .span {
        position: absolute;
        top: 4px;
        bottom: 4px;
        border-radius: var(--gw-radius-xs);
      }

      .playhead {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 3px;
        background: var(--gw-color-text-strong);
        pointer-events: none;
        transform: translateX(-1.5px);
        z-index: 4;
      }

      .value-col {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 2px;
        min-width: 0;
        text-align: right;
      }

      .value-num {
        font-family: var(--gw-font-figures);
        font-variant-numeric: tabular-nums;
        font-size: var(--gw-font-size-m);
        font-weight: var(--gw-font-weight-strong);
        color: var(--gw-color-text-strong);
        white-space: nowrap;
      }

      .value-summary {
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
        white-space: nowrap;
      }

      .axis-row {
        display: grid;
        grid-template-columns:
          var(--gw-timing-label-width, 20rem)
          minmax(0, 1fr)
          var(--gw-timing-value-width, 10rem);
        gap: var(--gw-space-4);
        align-items: center;
        min-width: 0;
      }

      .axis {
        position: relative;
        height: 1.75rem;
        padding-inline: var(--gw-timing-axis-inset, 2.5rem);
        border-top: var(--gw-border-width) solid var(--gw-color-border-normal);
      }

      .axis-inner {
        position: relative;
        width: 100%;
        height: 100%;
      }

      .tick {
        position: absolute;
        top: var(--gw-space-1);
        font-family: var(--gw-font-figures);
        font-variant-numeric: tabular-nums;
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-secondary);
        white-space: nowrap;
        transform: translateX(-50%);
      }

      @media (forced-colors: active) {
        .bar,
        .span {
          forced-color-adjust: none;
          background: Highlight;
        }

        .playhead {
          background: CanvasText;
        }
      }
    `,
  ];

  declare heading: string;
  declare max: number;
  declare step: number;
  declare unit: TimingUnit;
  declare speed: number | undefined;
  declare start: number;
  declare hold: number;
  declare fadeOut: number;
  declare time: number;
  declare labelWidth: string;
  declare lanes: readonly TimingLane[] | undefined;

  readonly #heading = h("h2", { class: "heading" });
  readonly #speed = h("span", { class: "speed", part: "speed" });
  readonly #clock = h("span", { class: "clock", part: "clock" });
  readonly #legend = h("div", {
    class: "legend",
    part: "legend",
    hidden: true,
  });
  readonly #rows = h("div", { class: "rows", part: "rows" });
  readonly #axisInner = h("div", { class: "axis-inner" });
  readonly #axis = h("div", { class: "axis", part: "axis" }, this.#axisInner);

  readonly #header = h(
    "div",
    { class: "header", part: "header" },
    h("div", { class: "heading-group" }, this.#heading, this.#speed),
    this.#clock,
  );

  readonly #chart = h(
    "div",
    { class: "chart" },
    this.#legend,
    this.#rows,
    h("div", { class: "axis-row" }, h("div"), this.#axis, h("div")),
  );

  constructor() {
    super();
    this.heading = "";
    this.max = 60;
    this.step = 15;
    this.unit = "s";
    this.speed = undefined;
    this.start = 0;
    this.hold = 2.5;
    this.fadeOut = 0.2;
    this.time = 0;
    this.labelWidth = "";
    this.lanes = undefined;
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#header, this.#chart);
  }

  /** Effective constant speed multiplier for this sweep. */
  effectiveSpeed(): number {
    if (
      this.speed !== undefined &&
      Number.isFinite(this.speed) &&
      this.speed > 0
    ) {
      return this.speed;
    }

    return recommendedSpeed(toSeconds(this.max, this.unit));
  }

  /** Declares the mid-sweep and end-hold key frames for `video check`. */
  getKeyframes(): readonly VideoKeyframe[] {
    return sweepKeyframes({
      start: Number.isFinite(this.start) ? this.start : 0,
      max: this.max,
      unit: this.unit === "ms" ? "ms" : "s",
      speed: this.effectiveSpeed(),
      fadeOut: Number.isFinite(this.fadeOut) ? this.fadeOut : 0.2,
      hold: Number.isFinite(this.hold) ? this.hold : 2.5,
      prefix: this.heading || undefined,
    });
  }

  protected override update() {
    const unit: TimingUnit = this.unit === "ms" ? "ms" : "s";
    const max = Number.isFinite(this.max) && this.max > 0 ? this.max : 1;
    const step = Number.isFinite(this.step) && this.step > 0 ? this.step : max;
    const speed = this.effectiveSpeed();
    const start = Number.isFinite(this.start) ? this.start : 0;
    const fadeOut = Number.isFinite(this.fadeOut) ? this.fadeOut : 0.2;
    const t = Number.isFinite(this.time) ? this.time : 0;

    if (this.labelWidth) {
      this.style.setProperty("--gw-timing-label-width", this.labelWidth);
    }

    const current = sweepValue(t, start, max, unit, speed);
    const sweepSecs = sweepDuration(toSeconds(max, unit), speed);
    const phOpacity = playheadOpacity(t, start, sweepSecs, fadeOut);
    const phPercent = Math.max(0, Math.min(100, (current / max) * 100));

    this.#heading.textContent = this.heading;
    this.#heading.hidden = this.heading.trim() === "";
    this.#speed.textContent = formatSpeedLabel(speed);
    this.#clock.textContent = `${formatAxisValue(current, unit)} / ${formatAxisValue(max, unit)}`;

    const ticks = axisTicks(max, step);
    const lanes = Array.isArray(this.lanes) ? this.lanes : [];

    // Build an inline legend whenever multi-span lanes use labeled segments
    const legendEntries = new Map<string, TimingTone | undefined>();

    for (const lane of lanes) {
      if (lane.spans === undefined) continue;

      for (const span of lane.spans) {
        if (span.label && !legendEntries.has(span.label)) {
          legendEntries.set(span.label, span.tone ?? lane.tone);
        }
      }
    }

    if (legendEntries.size > 1) {
      this.#legend.hidden = false;
      this.#legend.replaceChildren(
        ...[...legendEntries].map(([label, tone]) => {
          const swatch = h("span", {
            class: "legend-swatch",
            "aria-hidden": "true",
          });

          swatch.style.background = toneColor(tone);

          return h("span", { class: "legend-item" }, swatch, label);
        }),
      );
    } else {
      this.#legend.hidden = true;
      this.#legend.replaceChildren();
    }

    const rowNodes = lanes.map((lane) => {
      const finished = current >= lane.total;
      const shownValue = Math.min(current, lane.total);

      const gridlines = h(
        "div",
        { class: "gridlines", "aria-hidden": "true" },
        ...ticks
          .filter((tick) => tick > 0 && tick < max)
          .map((tick) => {
            const line = h("span", { class: "gridline" });

            line.style.left = `${(tick / max) * 100}%`;

            return line;
          }),
      );

      const barChildren: Node[] = [gridlines];

      if (lane.spans !== undefined && lane.spans.length > 0) {
        for (const span of lane.spans) {
          if (current <= span.start) continue;

          const clampedEnd = Math.min(current, span.end, max);
          const leftPct = Math.max(0, (span.start / max) * 100);
          const widthPct = Math.max(0, ((clampedEnd - span.start) / max) * 100);

          if (widthPct <= 0) continue;

          const seg = h("div", { class: "span", title: span.label ?? "" });

          seg.style.left = `${leftPct.toFixed(3)}%`;
          seg.style.width = `${widthPct.toFixed(3)}%`;
          seg.style.background = toneColor(span.tone ?? lane.tone);
          barChildren.push(seg);
        }
      } else {
        const widthPct = Math.max(0, Math.min(100, (shownValue / max) * 100));

        if (widthPct > 0) {
          const bar = h("div", { class: "bar" });

          bar.style.width = `${widthPct.toFixed(3)}%`;
          bar.style.background = toneColor(lane.tone);
          barChildren.push(bar);
        }
      }

      if (phOpacity > 0.001) {
        const ph = h("div", {
          class: "playhead",
          part: "playhead",
          "data-gw-playhead": "true",
        });

        ph.style.left = `${phPercent.toFixed(3)}%`;
        ph.style.opacity = phOpacity.toFixed(3);
        barChildren.push(ph);
      }

      const labelCol = h(
        "div",
        { class: "label-col", part: "label", "data-gw-col": "label" },
        h("span", { class: "label-text" }, lane.label),
        lane.sublabel
          ? h("span", { class: "sublabel-text" }, lane.sublabel)
          : null,
      );

      const track = h(
        "div",
        { class: "track", part: "track", "data-gw-col": "track" },
        h("div", { class: "track-inner" }, ...barChildren),
      );

      const valueCol = h(
        "div",
        { class: "value-col", part: "value", "data-gw-col": "value" },
        h(
          "span",
          { class: "value-num" },
          formatAxisValue(finished ? lane.total : shownValue, unit),
        ),
        finished && lane.summary
          ? h(
              "span",
              { class: "value-summary", "data-gw-callout": "true" },
              lane.summary,
            )
          : null,
      );

      return h("div", { class: "row", part: "row" }, labelCol, track, valueCol);
    });

    this.#rows.replaceChildren(...rowNodes);

    const tickNodes = ticks.map((tick) => {
      const el = h(
        "span",
        {
          class: "tick",
          "data-gw-tick": "true",
        },
        formatAxisValue(tick, unit, step),
      );

      el.style.left = `${(tick / max) * 100}%`;

      return el;
    });

    this.#axisInner.replaceChildren(...tickNodes);
  }
}

const videoElements = [
  ["gw-video-stage", GwVideoStage],
  ["gw-video-caption", GwVideoCaption],
  ["gw-video-highlight", GwVideoHighlight],
  ["gw-video-cursor", GwVideoCursor],
  ["gw-video-keys", GwVideoKeys],
  ["gw-video-ab", GwVideoAb],
  ["gw-video-clip", GwVideoClip],
  ["gw-timing-sweep", GwTimingSweep],
] as const;

for (const [tag, element] of videoElements) {
  element.define(tag);
}

/** Script helpers a page reaches as `window.gwVideo`, with no import needed. */
window.gwVideo = {
  ease,
  tween,
  cubicBezier,
  easings: videoEasings,
  motion: videoMotion,
};

declare global {
  interface Window {
    gwVideo?: {
      /** Eases progress 0 to 1 along a motion token curve. */
      readonly ease: typeof ease;
      /** Tweens a value over stage time along a motion token curve. */
      readonly tween: typeof tween;
      readonly cubicBezier: typeof cubicBezier;
      /** The token easings' control points. */
      readonly easings: typeof videoEasings;
      /** Video-sized durations in seconds: quick, normal, slow, linger. */
      readonly motion: typeof videoMotion;
    };
  }

  interface HTMLElementTagNameMap {
    "gw-video-stage": GwVideoStage;
    "gw-video-caption": GwVideoCaption;
    "gw-video-highlight": GwVideoHighlight;
    "gw-video-cursor": GwVideoCursor;
    "gw-video-keys": GwVideoKeys;
    "gw-video-ab": GwVideoAb;
    "gw-video-clip": GwVideoClip;
    "gw-timing-sweep": GwTimingSweep;
  }
}
