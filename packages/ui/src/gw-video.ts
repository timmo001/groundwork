/**
 * `<gw-video>`: a video in a frame, fetched when it's played, with Save and a
 * new address when the old one expires. Its docs page is `/components/video`.
 *
 * @module
 */
import { css, GwElement, h, setAttribute } from "./element.js";
import type {} from "./gw-button.js";
import type {} from "./gw-spinner.js";
import { base, controlSizes } from "./styles.js";
import { renewsAddress, videoDownloadName } from "./video.js";

/** Why `gw-video` is asking for a video's address. */
export type VideoResolveReason = "load" | "expired" | "save";

/** What `resolveSrc` is given. */
export interface VideoResolveRequest {
  /** The element's `src`, or `""`. */
  readonly src: string;
  /** Starting to play, replacing an expired address, or saving. */
  readonly reason: VideoResolveReason;
  /** Aborted when the source changes or the element is removed. */
  readonly signal: AbortSignal;
}

/** A video's address, and what else is known about it. */
export interface ResolvedVideo {
  /** The address to play. */
  readonly src: string;
  /** The address to save from, such as one served as an attachment. Defaults to `src`. */
  readonly download?: string;
  /** A picture to show before it plays. */
  readonly poster?: string;
  /** Its width in pixels. */
  readonly width?: number;
  /** Its height in pixels. */
  readonly height?: number;
}

/** Supplies or renews a video's address. `undefined` says it can't be had. */
export type ResolveVideo = (
  request: VideoResolveRequest,
) =>
  | ResolvedVideo
  | string
  | undefined
  | Promise<ResolvedVideo | string | undefined>;

/** What's put back after a new address, beside the time and playing state. */
interface Kept {
  readonly rate: number;
  readonly defaultRate: number;
  readonly volume: number;
  readonly muted: boolean;
  readonly modes: readonly TextTrackMode[];
}

/** iPhone's own full screen, which isn't the document's. */
interface AppleVideo extends HTMLVideoElement {
  readonly webkitDisplayingFullscreen?: boolean;
  webkitExitFullscreen?: () => void;
}

/** What belongs to one clip, replaced whole for the next. */
class Clip {
  /** Whether play has been asked for, which swaps the cover for controls. */
  asked = false;

  /** Whether it should be playing, whatever `paused` says while it loads. */
  intent = false;

  /** Whether the next `pause` is the browser's own, from a failure. */
  ownPause = false;

  /** Whether the next `pause` is this element stopping it. */
  stopping = false;

  /** Whether the person paused it, or it ended, so it isn't started alone. */
  held = false;

  /** Whether the person started it, so it carries on even with less motion. */
  pressed = false;

  /** Whether the browser wouldn't start it by itself. */
  refused = false;

  /** Whether to mute again once a new address plays. */
  remute = false;

  mutedUntil = 0;

  /** The address in the video, once there's one. */
  source: ResolvedVideo | undefined;

  /** Where it had got to. */
  time = 0;

  /** The time the last address was given to start from. */
  resume = 0;

  /** What a new address has to put back, until it's playing again. */
  kept: Kept | undefined;

  /** Whether an address was just set and the old one's events are still due. */
  swapping = false;

  /** Whether Space and the arrows are answered here. */
  ownKeys = false;

  /** New addresses asked for in a row. */
  tries = 0;

  /** The time and clock when the last new address took hold. */
  settled: { readonly time: number; readonly at: number } | undefined;
}

const playIcon = "M8,5.14V19.14L19,12.14L8,5.14Z";

const pauseIcon = "M14,19H18V5H14M6,19H10V5H6V19Z";

const lessMotion = "(prefers-reduced-motion: reduce)";

const lessData = "(prefers-reduced-data: reduce)";

const downloadIcon = "M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z";

/** How long a wait takes before its spinner shows, in milliseconds. */
const spinnerAfter = 200;

/** How long a new address has to hold for its failing to count afresh. */
const settledFor = 10_000;

/** How long the held frame waits for the next one before it goes anyway. */
const holdFor = 500;

/** How far Left and Right move, in seconds, and Up and Down, in volume. */
const seekSteps = new Map([
  ["ArrowLeft", -5],
  ["ArrowRight", 5],
]);

const volumeSteps = new Map([
  ["ArrowDown", -0.1],
  ["ArrowUp", 0.1],
]);

/** How long from starting to play a new address that it's held muted. */
const mutedFor = 100;

/** The connected players, so that playing one pauses the others. */
const players = new Set<GwVideo>();

const svg = (path: string, part: string) => {
  const namespace = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(namespace, "svg");
  const outline = document.createElementNS(namespace, "path");

  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("class", "icon");
  icon.setAttribute("part", part);
  icon.setAttribute("aria-hidden", "true");
  outline.setAttribute("d", path);
  icon.append(outline);

  return icon;
};

/** Whether the person asked the browser to fetch less. */
const savingData = () =>
  window.matchMedia(lessData).matches ||
  ("connection" in navigator &&
    navigator.connection instanceof Object &&
    "saveData" in navigator.connection &&
    navigator.connection.saveData === true);

/** Whether nothing should start moving by itself. */
const restrained = () => window.matchMedia(lessMotion).matches || savingData();

/**
 * A video in a quiet frame, with the browser's own controls. With `preload`
 * at its default, `none`, it shows a play button over its `poster` and fetches
 * no video until that's pressed. It starts muted so nothing makes a sound
 * unasked, with the browser's mute control ready to turn sound on; set
 * `unmuted` (or `muted = false`) when an app wants sound from the start.
 * `width` and `height` reserve its exact box, so nothing moves as it loads;
 * without them `--gw-video-aspect` holds until the real size is known. A small
 * one isn't enlarged.
 *
 * For an address an app has to fetch, set `resolveSrc`: it's asked when the
 * video is played (`load`), when the address it gave stops working
 * (`expired`) and on Save (`save`). Then nothing is requested from `src`,
 * which is only passed to it. A new address carries on from the same time,
 * with its speed, volume, mute, captions and playing state, over the last
 * frame. Two new addresses in a row that fail, or a corrupt file, show the
 * failure with Try again, out of full screen if the video itself was in it. A
 * slow connection is waited for. Linux WebKit can lose one mid-play and say
 * nothing, so it waits until a seek finds out. The app owns any `blob:`
 * address it returns.
 *
 * Save downloads `download`, or else `src`, without reading it into memory.
 * A browser can't play every codec, H.265 in many, and Save still works
 * then. Playing one pauses the others, and it pauses when the page is hidden
 * unless it's in picture in picture. Once the play button or Try again hands
 * the focus to the video, Space plays and pauses, Left and Right move 5
 * seconds and Up and Down change the volume.
 *
 * With `autoplay` it's a silent loop that starts alone: always muted, playing
 * while at least half of it is on screen, with a Pause button under it, in the
 * bar, so nothing covers the browser's own controls. The bar keeps its room
 * from the start. A pause by the person stays. With less motion or data saver on, or when the
 * browser refuses, it waits on its poster with the play button, and follows a
 * change of either setting. It leaves other videos playing, and they leave it
 * playing while it's silent.
 *
 * @element gw-video
 * @summary A video that's fetched when it's played, with Save.
 *
 * @attr {string} src - The video's address. With `resolveSrc` set it's only passed to that.
 * @attr {string} poster - A picture to show before it plays.
 * @attr {string} label - The video's accessible name. Defaults to `name`, then `video-label`.
 * @attr {string} name - The file's name, shown under the video and used by Save.
 * @attr {number} width - The video's width in pixels, which with `height` reserves its box.
 * @attr {number} height - The video's height in pixels.
 * @attr {"none"|"metadata"|"auto"} preload - How much to fetch before it's played. Counts as `none` with data saver or reduced data on. Defaults to `none`.
 * @attr {boolean} loop - Starts again when it ends.
 * @attr {boolean} muted - Starts without sound. On by default; set `unmuted` in HTML or `player.muted = false` in JavaScript to start with sound.
 * @attr {boolean} unmuted - Starts with sound on. Ignored with `autoplay`.
 * @attr {boolean} autoplay - Starts by itself when it's on screen and stops when it isn't, always muted, with a Pause button. Add `loop` for a loop.
 * @attr {""|"anonymous"|"use-credentials"} crossorigin - The `<video>`'s `crossorigin`, which tracks from another origin need. The server must then allow the page's origin for the video too, or it won't play.
 * @attr {boolean} no-save - Hides Save, and leaves the browser's own download.
 * @attr {boolean} allow-concurrent - Playing it leaves other videos playing.
 * @attr {"xs"|"small"|"medium"|"large"|"xl"} size - The Save button's size, as `gw-button`'s. Defaults to `small`.
 * @attr {string} video-label - The accessible name with no `label` or `name`, for an app in another language. Defaults to `Video`.
 * @attr {string} play-label - The play button's name, followed by `label` or `name`. Defaults to `Play video`.
 * @attr {string} pause-label - The Pause button's name with `autoplay`, followed by `label` or `name`. Defaults to `Pause video`.
 * @attr {string} save-label - The Save button's text. Defaults to `Save`.
 * @attr {string} save-failed-label - What it says beside Save when the address can't be had. Defaults to `Couldn't save`.
 * @attr {string} retry-label - The button that tries a failed video again. Defaults to `Try again`.
 * @attr {string} loading-label - What the spinner announces. Defaults to `Loading`.
 * @attr {string} failed-label - What it says when the video won't load. Defaults to `This video couldn't be loaded`.
 *
 * @slot - `<track>` elements for captions, subtitles and chapters.
 * @slot actions - Buttons of the app's own, before Save.
 *
 * @fires {CustomEvent<{ name: string }>} gw-save - When Save is pressed, with the file's name. Cancel it to save in the app instead.
 * @fires {CustomEvent<{ code: number | undefined }>} gw-error - When it shows the failure, with the `MediaError` code, or `undefined` when the address couldn't be had.
 *
 * @csspart frame - The frame around the video and the bar.
 * @csspart stage - The video's box.
 * @csspart video - The `<video>`, and the frame held over it while its address is renewed.
 * @csspart cover - The play button over the video before it's played.
 * @csspart play-icon - The icon on it.
 * @csspart pause - The Pause button of a video that has `autoplay`, a `gw-button`, which reads Play while it's paused.
 * @csspart pause-bar - Its place under the video, at the start of the bar. It's a `bar` too.
 * @csspart spinner - The spinner, a `gw-spinner`.
 * @csspart error - The failure, over the video's box.
 * @csspart error-message - Its text.
 * @csspart retry - The Try again button, a `gw-button`.
 * @csspart bar - The bar under the video.
 * @csspart name - The file's name in the bar.
 * @csspart save-failed - The text beside Save when the address can't be had.
 * @csspart save - The Save button, a `gw-button`.
 *
 * @cssprop --gw-video-max-height - The tallest the video's box grows. Defaults to `24rem`.
 * @cssprop --gw-video-aspect - The box's shape until the video's size is known. Defaults to `16 / 9`.
 * @cssprop --gw-video-radius - The frame's corners. Defaults to `--gw-radius-panel`.
 * @cssprop --gw-video-border - The frame's border color. Defaults to `--gw-color-border-quiet`.
 * @cssprop --gw-video-play-edge - The inner ring round the Play button and the spinner. Defaults to `--gw-color-text-secondary`.
 * @cssprop --gw-video-play-halo - The outer ring round them, which shows where the inner one doesn't. Defaults to `--gw-color-surface-default`.
 * @cssprop --gw-video-background - Behind the video. Defaults to `--gw-color-surface-lower`.
 * @cssprop --gw-video-tools-scale - Scales the Save button to any size, around 1 for medium. `size` sets it.
 */
export class GwVideo extends GwElement {
  static override properties = {
    src: {},
    poster: {},
    label: {},
    name: {},
    width: { type: "number" },
    height: { type: "number" },
    preload: { reflect: true },
    loop: { type: "boolean" },
    muted: { type: "boolean" },
    unmuted: { type: "boolean" },
    autoplay: { type: "boolean" },
    crossOrigin: {},
    noSave: { type: "boolean", attribute: "no-save", reflect: true },
    allowConcurrent: { type: "boolean", attribute: "allow-concurrent" },
    size: { reflect: true },
    videoLabel: { attribute: "video-label" },
    playLabel: { attribute: "play-label" },
    pauseLabel: { attribute: "pause-label" },
    saveLabel: { attribute: "save-label" },
    saveFailedLabel: { attribute: "save-failed-label" },
    retryLabel: { attribute: "retry-label" },
    loadingLabel: { attribute: "loading-label" },
    failedLabel: { attribute: "failed-label" },
    resolveSrc: { attribute: false },
  } as const;

  static override styles = [
    base,
    controlSizes("video-tools"),
    css`
      :host {
        display: block;
        max-inline-size: 100%;
      }

      .frame {
        display: flex;
        flex-direction: column;
        inline-size: min(
          100%,
          var(--_gw-video-natural, 100vmax) + 2 * var(--gw-border-width),
          var(--gw-video-max-height, 24rem) *
            var(--_gw-video-ratio, (var(--gw-video-aspect, 16 / 9))) + 2 *
            var(--gw-border-width)
        );
        overflow: hidden;
        border: var(--gw-border-width) solid
          var(--gw-video-border, var(--gw-color-border-quiet));
        border-radius: var(--gw-video-radius, var(--gw-radius-panel));
      }

      .stage {
        position: relative;
        aspect-ratio: var(--_gw-video-ratio, var(--gw-video-aspect, 16 / 9));
        background: var(--gw-video-background, var(--gw-color-surface-lower));
      }

      video,
      canvas,
      .cover,
      .wait {
        position: absolute;
        inset: 0;
        inline-size: 100%;
        block-size: 100%;
      }

      video,
      canvas {
        object-fit: contain;
      }

      /* With no poster, Android draws a play icon of its own behind the cover */
      video:not([poster]):has(~ .cover:not([hidden])) {
        opacity: 0;
      }

      canvas {
        pointer-events: none;
      }

      /* Inside, since the frame clips what reaches past its edge */
      .stage :focus-visible {
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .cover {
        display: grid;
        place-items: center;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--gw-color-text-primary);
        cursor: pointer;
      }

      /* Two rings, one in the text color and one in the surface's, so the edge
         shows on any picture */
      .cover .icon {
        box-sizing: content-box;
        inline-size: 2rem;
        block-size: 2rem;
        padding: var(--gw-space-3);
        border: var(--gw-border-width) solid
          var(--gw-video-play-edge, var(--gw-color-text-secondary));
        box-shadow: 0 0 0 2px
          var(--gw-video-play-halo, var(--gw-color-surface-default));
        border-radius: 50%;
        background: var(--gw-color-surface-default);
        transition: background-color var(--gw-motion-fast)
          var(--gw-motion-easing);
      }

      .cover:hover .icon {
        background: var(--gw-color-surface-lower);
      }

      .cover:active .icon {
        background: var(--gw-color-fill-neutral-pressed);
        transition-duration: var(--gw-motion-instant);
      }

      gw-spinner {
        --gw-spinner-size: 2rem;
        --gw-motion-delay: 0ms;

        position: absolute;
        inset: 0;
        margin: auto;
        box-sizing: content-box;
        padding: var(--gw-space-3);
        border: var(--gw-border-width) solid
          var(--gw-video-play-edge, var(--gw-color-text-secondary));
        box-shadow: 0 0 0 2px
          var(--gw-video-play-halo, var(--gw-color-surface-default));
        border-radius: 50%;
        background: var(--gw-color-surface-default);
        pointer-events: none;
      }

      .error {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: safe center;
        gap: var(--gw-space-2);
        overflow: auto;
        padding: var(--gw-space-3) var(--gw-space-4);
        background: var(--gw-video-background, var(--gw-color-surface-lower));
        text-align: center;
      }

      /* Kept in the tree while nothing's wrong, so filling it is announced */
      .error:not([data-failed]) {
        inset: auto;
        inline-size: 1px;
        block-size: 1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
      }

      .error p {
        margin: 0;
      }

      .bar,
      .pause-bar {
        --_gw-video-tools-reach: calc(
          var(--gw-target-min, 0px) - 2.5rem * var(--gw-video-tools-scale, 0.8)
        );

        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: max(var(--gw-space-1), var(--_gw-video-tools-reach));
        padding: max(var(--gw-space-1), var(--_gw-video-tools-reach) / 2)
          var(--gw-space-2);
        background: var(--gw-color-surface-default);
        border-block-start: var(--gw-border-width) solid
          var(--gw-color-border-quiet);
      }

      /* The tools take a line of their own before the name gets shorter */
      .name {
        flex: 1 1 8rem;
        min-inline-size: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .name:empty {
        flex-basis: 0;
      }

      .tools {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: inherit;
        margin-inline-start: auto;
      }

      .save-failed:not(:empty) {
        color: var(--gw-color-text-secondary);
      }

      .bar gw-button,
      .toggle {
        --gw-button-scale: var(--gw-video-tools-scale, 0.8);
      }

      /* With autoplay, Pause is under the video, off the browser's own controls:
         first for Tab, and beside the bar when there is one */
      .frame.alone {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
      }

      .alone .stage {
        grid-area: 1 / 1 / 2 / -1;
        inline-size: 100%;
      }

      .pause-bar {
        grid-area: 2 / 1;
        justify-content: flex-start;
      }

      .pause-bar:has(~ .bar:not([hidden])) {
        padding-inline-end: 0;
      }

      .pause-bar:has(~ .bar[hidden]) {
        grid-column: 1 / -1;
      }

      .alone .bar {
        grid-area: 2 / 2;
      }

      /* No line box around the button, so the row is the same height everywhere */
      .toggle {
        display: flex;
      }

      /* Keeps its room, so nothing moves when the loop starts. Not \`hidden\`,
         which takes the room too */
      .toggle[data-waiting] {
        visibility: hidden;
      }

      :host([size="medium"]) {
        --gw-video-tools-scale: 1;
      }

      .bar[hidden],
      .bar [hidden],
      canvas[hidden],
      .cover[hidden],
      .wait[hidden],
      gw-spinner[hidden] {
        display: none;
      }

      @media (forced-colors: active) {
        .cover {
          color: ButtonText;
        }

        .cover .icon {
          border-color: ButtonText;
          background: ButtonFace;
        }
      }
    `,
  ];

  declare src: string;
  declare poster: string;
  declare label: string;
  declare name: string;
  declare width: number | undefined;
  declare height: number | undefined;
  declare preload: "none" | "metadata" | "auto";
  declare loop: boolean;
  declare autoplay: boolean;
  declare crossOrigin: "" | "anonymous" | "use-credentials" | undefined;
  declare noSave: boolean;
  declare allowConcurrent: boolean;
  declare size: "xs" | "small" | "medium" | "large" | "xl";
  declare videoLabel: string;
  declare playLabel: string;
  declare pauseLabel: string;
  declare saveLabel: string;
  declare saveFailedLabel: string;
  declare retryLabel: string;
  declare loadingLabel: string;
  declare failedLabel: string;
  /** Supplies and renews the address, instead of `src`. */
  declare resolveSrc: ResolveVideo | undefined;

  readonly #video = h("video", {
    part: "video",
    playsinline: true,
    // Firefox would stop on it under the cover
    tabindex: -1,
  });

  readonly #held = h("canvas", {
    part: "video",
    hidden: true,
    "aria-hidden": "true",
  });

  readonly #cover = h("button", {
    part: "cover",
    class: "cover",
    type: "button",
  });

  /** Takes the presses meant for the cover while the first address is fetched. */
  readonly #wait = h("div", { class: "wait", hidden: true });

  readonly #spinner = h("gw-spinner", { part: "spinner", hidden: true });

  readonly #message = h("p", { part: "error-message" });

  readonly #retry = h("gw-button", {
    part: "retry",
    variant: "neutral",
    appearance: "outlined",
    size: "small",
    hidden: true,
  });

  readonly #error = h(
    "div",
    { class: "error", part: "error", role: "status" },
    this.#message,
    this.#retry,
  );

  readonly #stage = h(
    "div",
    { class: "stage", part: "stage" },
    this.#video,
    this.#held,
    this.#cover,
    this.#wait,
    this.#spinner,
    this.#error,
  );

  readonly #fileName = h("span", { class: "name", part: "name" });

  readonly #saveFailed = h("span", {
    class: "save-failed",
    part: "save-failed",
    role: "status",
  });

  readonly #actions = h("slot", { name: "actions" });

  readonly #saveButton = h("gw-button", {
    part: "save",
    variant: "neutral",
    appearance: "plain",
    icon: downloadIcon,
  });

  readonly #bar = h(
    "div",
    { class: "bar", part: "bar" },
    this.#fileName,
    h(
      "div",
      { class: "tools" },
      this.#saveFailed,
      this.#actions,
      this.#saveButton,
    ),
  );

  readonly #frame = h(
    "div",
    { class: "frame", part: "frame" },
    this.#stage,
    this.#bar,
  );

  readonly #tracks = h("slot", { hidden: true });

  #clip = new Clip();

  /** What it starts with; the person's own choice lives on the `<video>`. */
  #muted = true;

  /** The Pause button, there only with `autoplay`. */
  #toggle: HTMLElementTagNameMap["gw-button"] | undefined;

  /** Its row under the video. */
  #pauseBar: HTMLDivElement | undefined;

  /** Watches what decides whether it plays by itself, with `autoplay`. */
  #watching: AbortController | undefined;

  /** Whether enough of it is on screen to play by itself. */
  #seen = false;

  /** A call to `resolveSrc` for an address to play, while it waits. */
  #request: AbortController | undefined;

  #saving: AbortController | undefined;

  #failed = false;

  #spinnerTimer: ReturnType<typeof setTimeout> | undefined;

  #holdTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.src = "";
    this.poster = "";
    this.label = "";
    this.name = "";
    this.width = undefined;
    this.height = undefined;
    this.preload = "none";
    this.loop = false;
    this.muted = true;
    this.autoplay = false;
    this.#video.muted = true;
    this.crossOrigin = undefined;
    this.noSave = false;
    this.allowConcurrent = false;
    this.size = "small";
    this.videoLabel = "Video";
    this.playLabel = "Play video";
    this.pauseLabel = "Pause video";
    this.saveLabel = "Save";
    this.saveFailedLabel = "Couldn't save";
    this.retryLabel = "Try again";
    this.loadingLabel = "Loading";
    this.failedLabel = "This video couldn't be loaded";
    this.resolveSrc = undefined;
  }

  /** The `<video>` inside, to read what it's doing. */
  get video() {
    return this.#video;
  }

  /** Starts without sound. On by default. */
  get muted() {
    return this.#muted;
  }

  set muted(value: boolean) {
    // Said again, it still mutes what the person has turned on since
    if (value) this.#video.muted = true;

    if (value === this.#muted) return;

    this.#muted = value;
    this.requestUpdate("muted");
  }

  /** Starts with sound on. Ignored with `autoplay`. */
  get unmuted() {
    return !this.muted;
  }

  set unmuted(value: boolean) {
    this.muted = !value;
  }

  override attributeChangedCallback(
    attribute: string,
    previous: string | null,
    value: string | null,
  ) {
    if (attribute === "muted" || attribute === "unmuted") {
      // `muted` written again mutes again, as the property does
      if (previous !== value || (attribute === "muted" && value !== null)) {
        this.muted =
          this.hasAttribute("muted") || !this.hasAttribute("unmuted");
      }

      return;
    }

    super.attributeChangedCallback(attribute, previous, value);
  }

  override connectedCallback() {
    const back = !players.has(this);

    super.connectedCallback();
    players.add(this);
    this.ownerDocument.addEventListener("visibilitychange", this.#onVisibility);
    this.#watch();

    // Put back after being removed: fetch what was dropped
    if (back && this.#clip.source === undefined && !this.#failed)
      this.#prepare();
  }

  /** Moved with `moveBefore`, so nothing stops. */
  connectedMoveCallback() {}

  override disconnectedCallback() {
    super.disconnectedCallback();

    // Moving it with append() disconnects and connects again at once
    queueMicrotask(() => {
      if (!this.isConnected) this.#leave();
    });
  }

  protected override create(root: ShadowRoot | HTMLElement) {
    const video = this.#video;

    this.#cover.append(svg(playIcon, "play-icon"));
    root.append(this.#frame, this.#tracks);

    this.#cover.addEventListener("click", () => {
      this.#start();
    });
    this.#retry.addEventListener("click", () => {
      this.#tryAgain();
    });
    this.#saveButton.addEventListener("click", () => {
      void this.#save();
    });
    this.#tracks.addEventListener("slotchange", () => {
      this.#mirrorTracks();
    });
    this.#actions.addEventListener("slotchange", () => {
      this.#showBar();
    });

    video.addEventListener("play", () => {
      // Played again after their own pause, so it's theirs now
      if (this.#clip.held) this.#clip.pressed = true;

      this.#clip.held = false;
      this.#clip.intent = true;
      this.#clip.ownPause = false;

      // Started by itself under a focused play button, which is going
      const covered = this.shadowRoot?.activeElement === this.#cover;

      this.#showControls();
      this.#showToggle();

      if (covered) this.#toggle?.focus();

      this.#pauseOthers();
    });
    video.addEventListener("pause", () => {
      this.#showToggle();

      // Chromium pauses a video itself as it fails, and says so after `error`
      if (this.#clip.ownPause) {
        this.#clip.ownPause = false;

        return;
      }

      if (this.#clip.stopping) {
        this.#clip.stopping = false;
        this.#clip.intent = false;

        return;
      }

      // A newly set source can pause by itself too, which isn't the person.
      // While a new address is being fetched, a pause is theirs
      const asking =
        this.#clip.kept !== undefined && this.#request !== undefined;

      if (
        !video.ended &&
        (asking || (!this.#clip.swapping && video.error === null))
      ) {
        this.#clip.intent = false;

        // WebKit can pause a silent one itself once it's off screen, which
        // isn't the person
        if (!document.hidden && this.#onScreen()) this.#clip.held = true;
      }
    });
    video.addEventListener("ended", () => {
      this.#clip.intent = false;
      this.#clip.held = true;
      this.#clip.time = 0;
    });
    video.addEventListener("loadstart", () => {
      this.#clip.swapping = false;
    });
    video.addEventListener("error", () => {
      this.#onError();
    });
    video.addEventListener("loadedmetadata", () => {
      this.#applySize();
      this.#restoreModes();
    });

    for (const event of [
      "loadeddata",
      "canplay",
      "seeked",
      "playing",
      "timeupdate",
    ]) {
      video.addEventListener(event, this.#settle);
    }

    video.addEventListener("playing", () => {
      if (!this.#clip.remute) return;

      this.#clip.remute = false;
      this.#clip.mutedUntil = performance.now() + mutedFor;
      video.muted = true;
    });
    video.addEventListener("volumechange", () => {
      this.#onVolume();
    });

    for (const event of ["timeupdate", "seeking", "seeked"]) {
      video.addEventListener(event, this.#track);
    }

    // Ahead of the browser's own controls, which would answer the same key
    this.#stage.addEventListener(
      "keydown",
      (event) => {
        if (event.target === video) this.#onKey(event);
      },
      true,
    );

    // A second press on the way shouldn't take the focus off the video
    this.#wait.addEventListener("mousedown", (event) => {
      event.preventDefault();
    });

    // Tabbing on or pressing reaches the browser's own controls, whose keys
    // are theirs
    for (const event of ["pointerdown", "blur"]) {
      video.addEventListener(event, () => {
        this.#clip.ownKeys = false;
      });
    }
  }

  protected override update(changed: ReadonlySet<string>) {
    const video = this.#video;

    // A browser reads `crossorigin` as it loads, so a new one starts over
    const fresh =
      changed.has("src") ||
      changed.has("resolveSrc") ||
      changed.has("crossOrigin");

    if (fresh) {
      this.#reset();
      // A track changed in place, say for this clip, tells the slot nothing
      this.#mirrorTracks();
    }

    // Ahead of the address, which is fetched with it
    if (changed.has("crossOrigin")) {
      setAttribute(video, "crossorigin", this.crossOrigin);
    }

    video.loop = this.loop;

    // Taking `autoplay` away leaves the sound as it is, so none starts by itself
    if (changed.has("muted") || (changed.has("autoplay") && this.autoplay)) {
      video.muted = this.muted || this.autoplay;
    }

    this.#showPoster();
    this.#applySize();

    const name = this.label || this.name;

    video.setAttribute("aria-label", name || this.videoLabel);
    this.#cover.setAttribute(
      "aria-label",
      name === "" ? this.playLabel : `${this.playLabel}: ${name}`,
    );
    video.setAttribute(
      "controlslist",
      [
        this.noSave ? "" : "nodownload",
        document.fullscreenEnabled ? "" : "nofullscreen",
      ]
        .join(" ")
        .trim(),
    );

    this.#spinner.setAttribute("label", this.loadingLabel);
    this.#retry.textContent = this.retryLabel;
    this.#saveButton.textContent = this.saveLabel;

    if (this.#failed) this.#message.textContent = this.failedLabel;

    this.#fileName.textContent = this.name;
    this.#showBar();

    if (fresh || changed.has("preload")) this.#prepare();

    if (changed.has("autoplay")) {
      if (this.autoplay) this.#watch();
      else this.#unwatch();
    }

    this.#showToggle();

    if (fresh) this.#follow();
  }

  /** Watches the screen and the settings, for a video that plays by itself. */
  #watch() {
    if (!this.autoplay || !this.isConnected || this.#watching !== undefined) {
      return;
    }

    const watching = new AbortController();
    const { signal } = watching;

    this.#watching = watching;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);

        if (entry === undefined) return;

        // Half of it, or half the window for one too tall to get that far
        this.#seen =
          entry.isIntersecting &&
          (entry.intersectionRatio >= 0.5 ||
            entry.intersectionRect.height >=
              (entry.rootBounds?.height ?? window.innerHeight) / 2);
        this.#follow();
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );

    observer.observe(this.#stage);
    signal.addEventListener("abort", () => {
      observer.disconnect();
    });

    for (const query of [lessMotion, lessData]) {
      window
        .matchMedia(query)
        .addEventListener("change", this.#onRestraint, { signal });
    }

    if (
      "connection" in navigator &&
      navigator.connection instanceof EventTarget
    ) {
      navigator.connection.addEventListener("change", this.#onRestraint, {
        signal,
      });
    }
  }

  #unwatch() {
    this.#watching?.abort();
    this.#watching = undefined;
    this.#seen = false;
  }

  readonly #onRestraint = () => {
    if (!restrained()) {
      this.#follow();
    } else if (!this.#clip.pressed && !this.#clip.held && !this.#failed) {
      this.#toPoster();
    }
  };

  /** Starts or stops a video that plays by itself, from what's true now. */
  #follow() {
    if (!this.autoplay || !this.isConnected || this.#failed) return;

    const video = this.#video;
    const clip = this.#clip;

    if (document.hidden || !this.#seen) {
      // Picture in picture and full screen show it somewhere else
      if (!this.#elsewhere() && (!video.paused || clip.intent)) this.#stop();

      return;
    }

    if (
      !video.paused ||
      clip.held ||
      clip.refused ||
      (!clip.pressed && restrained()) ||
      (this.src === "" && !this.#resolvable)
    ) {
      return;
    }

    // Sound is only ever the person's own doing
    video.muted = true;
    clip.intent = true;

    if (clip.source !== undefined) this.#play();
    else if (this.#request === undefined) this.#open("load");
  }

  #elsewhere() {
    const video: AppleVideo = this.#video;

    return (
      this.#inPicture() ||
      this.shadowRoot?.fullscreenElement === video ||
      video.webkitDisplayingFullscreen === true
    );
  }

  #inPicture() {
    const video = this.#video;

    return (
      this.shadowRoot?.pictureInPictureElement === video ||
      ("webkitPresentationMode" in video &&
        video.webkitPresentationMode === "picture-in-picture")
    );
  }

  /** Whether a pause now can be the person's: some of it is there to press. */
  #onScreen() {
    const box = this.#stage.getBoundingClientRect();

    return (
      this.#elsewhere() ||
      (box.bottom > 0 &&
        box.top < window.innerHeight &&
        box.right > 0 &&
        box.left < window.innerWidth)
    );
  }

  /** Back to the poster and the play button, as it was before it started. */
  #toPoster() {
    this.#reset();
    this.#showPoster();
    this.#applySize();
  }

  /** The Pause button shows once it has started, and reads Play while paused. */
  #showToggle() {
    this.#frame.classList.toggle("alone", this.autoplay);

    if (!this.autoplay) {
      this.#pauseBar?.remove();
      this.#pauseBar = undefined;
      this.#toggle = undefined;

      return;
    }

    if (this.#toggle === undefined) {
      this.#toggle = h("gw-button", {
        part: "pause",
        class: "toggle",
        variant: "neutral",
        appearance: "plain",
        labels: "hide",
        "data-waiting": true,
      });
      this.#toggle.addEventListener("click", () => {
        this.#onToggle();
      });
      this.#pauseBar = h(
        "div",
        { class: "pause-bar", part: "bar pause-bar" },
        this.#toggle,
      );
      // Ahead of the video, so it's the first thing Tab reaches
      this.#frame.prepend(this.#pauseBar);
    }

    const paused = this.#video.paused;
    const action = paused ? this.playLabel : this.pauseLabel;
    const name = this.label || this.name;

    this.#toggle.toggleAttribute(
      "data-waiting",
      !this.#clip.asked || this.#failed,
    );
    this.#toggle.setAttribute("icon", paused ? playIcon : pauseIcon);
    this.#toggle.textContent = name === "" ? action : `${action}: ${name}`;
  }

  #onToggle() {
    if (this.#video.paused) {
      this.#clip.held = false;
      this.#clip.pressed = true;
      this.#clip.intent = true;
      this.#play();
    } else {
      this.#clip.held = true;
      this.#stop();
    }
  }

  #showBar() {
    const actions = this.#actions.assignedElements().length > 0;
    const save = !this.noSave && (this.src !== "" || this.#resolvable);

    this.#saveButton.hidden = !save;
    this.#bar.hidden = !save && this.name === "" && !actions;
  }

  get #resolvable() {
    return this.resolveSrc !== undefined;
  }

  get #effectivePreload() {
    return savingData() ? "none" : this.preload;
  }

  #showPoster() {
    // Gone while an address is renewed, or it would flash over the held frame
    const poster =
      this.#clip.kept === undefined
        ? (this.#clip.source?.poster ?? this.poster)
        : "";

    if (poster === "") this.#video.removeAttribute("poster");
    else if (this.#video.getAttribute("poster") !== poster) {
      this.#video.poster = poster;
    }
  }

  /** The box: the given size, else the video's own once it's known. */
  #applySize() {
    let width = this.#clip.source?.width ?? this.width;
    let height = this.#clip.source?.height ?? this.height;

    if (!width || !height) {
      width = this.#video.videoWidth;
      height = this.#video.videoHeight;
    }

    // A new address has no size for a moment, so the last one holds
    if (!width || !height) {
      if (this.#clip.kept !== undefined) return;

      this.#frame.style.removeProperty("--_gw-video-ratio");
      this.#frame.style.removeProperty("--_gw-video-natural");

      return;
    }

    this.#frame.style.setProperty("--_gw-video-ratio", `${width / height}`);
    this.#frame.style.setProperty("--_gw-video-natural", `${width}px`);
  }

  /** Back to the start, for a new source. */
  #reset() {
    const active = this.shadowRoot?.activeElement;

    const focused =
      active === this.#video || (active !== null && active === this.#toggle);

    const loaded = this.#video.hasAttribute("src");

    this.#abort();
    this.#clip = new Clip();
    this.#clearFailure();
    this.#waiting(false);
    this.#wait.hidden = true;
    this.#saveFailed.textContent = "";
    this.#video.controls = false;
    this.#video.tabIndex = -1;
    this.#cover.hidden = false;
    this.#leaveFullScreen();

    if (loaded) {
      this.#video.removeAttribute("src");
      this.#video.load();
    }

    this.#showToggle();

    if (focused) this.#cover.focus();
  }

  #abort() {
    this.#release();
    this.#request?.abort();
    this.#request = undefined;
    this.#saving?.abort();
    this.#saving = undefined;
    this.#saveButton.loading = false;
  }

  /** Fetches ahead of being played, when `preload` asks for that. */
  #prepare() {
    if (
      !this.isConnected ||
      this.#effectivePreload === "none" ||
      this.#clip.source !== undefined ||
      this.#request !== undefined ||
      (this.src === "" && !this.#resolvable)
    ) {
      return;
    }

    this.#open("load");
  }

  /** The first press: what it does has to happen before anything waits. */
  #start() {
    if (this.src === "" && !this.#resolvable) return;

    const video = this.#video;
    const focused = this.shadowRoot?.activeElement === this.#cover;

    this.#clip.intent = true;
    this.#clip.pressed = true;
    this.#showControls();
    this.#showToggle();

    if (focused) this.#focusVideo();

    this.#pauseOthers();

    if (this.#clip.source !== undefined) {
      this.#play();

      return;
    }

    // WebKit lifts its limit on playing for a video loaded during a press
    video.load();

    if (this.#request === undefined) this.#open("load");

    if (this.#request !== undefined) {
      this.#wait.hidden = false;
      this.#waiting(true);
    }
  }

  #showControls() {
    if (this.#clip.asked) return;

    this.#clip.asked = true;
    this.#video.controls = true;
    this.#video.removeAttribute("tabindex");
    this.#video.preload = "auto";
    this.#cover.hidden = true;
  }

  /** Moves the focus the play button or Try again had on to the video. */
  #focusVideo() {
    this.#video.focus();
    this.#clip.ownKeys = true;
  }

  /**
   * Space and the arrows on a video that was focused for the person, which
   * WebKit's controls ignore there, and Chromium's for the arrows.
   */
  #onKey(event: KeyboardEvent) {
    const video = this.#video;
    const waiting = !this.#wait.hidden;

    if (event.key === "Tab") this.#clip.ownKeys = false;

    // A second press while the first still waits would pause it
    if (waiting && (event.key === " " || event.key === "Enter")) {
      event.preventDefault();

      return;
    }

    if (
      !this.#clip.ownKeys ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }

    const step = seekSteps.get(event.key);
    const louder = volumeSteps.get(event.key);

    if (event.key === " ") {
      if (video.paused) this.#play();
      else video.pause();
    } else if (step !== undefined) {
      video.currentTime += step;
    } else if (louder !== undefined) {
      video.volume = Math.min(1, Math.max(0, video.volume + louder));
    } else {
      return;
    }

    // Handled, so the controls and the page's shortcuts leave it
    event.preventDefault();
    event.stopPropagation();
  }

  #play() {
    this.#video.play().catch((error: DOMException) => {
      // Refused, so the controls wait, paused. Anything else is the source's
      // own error, or a newer load taking over
      if (error.name === "NotAllowedError") {
        this.#clip.intent = false;

        // Nothing was pressed, so it goes back to waiting to be
        if (this.autoplay && !this.#clip.pressed) {
          this.#toPoster();
          this.#clip.refused = true;
        }
      }
    });
  }

  /** Gets an address and puts it in the video, at once when there's no asking. */
  #open(reason: "load" | "expired") {
    if (this.resolveSrc === undefined) {
      this.#attach({ src: this.src });

      return;
    }

    const request = new AbortController();

    this.#request = request;
    void this.#ask(reason, request.signal).then((found) => {
      if (request.signal.aborted) return;

      this.#request = undefined;

      if (found === undefined) this.#fail(undefined);
      else this.#attach(found);
    });
  }

  async #ask(
    reason: VideoResolveReason,
    signal: AbortSignal,
  ): Promise<ResolvedVideo | undefined> {
    try {
      const answer = await this.resolveSrc?.({ src: this.src, reason, signal });

      // oxlint-disable-next-line anti-slop/no-runtime-typeof -- the public API takes a bare address or a ResolvedVideo
      return typeof answer === "string" ? { src: answer } : answer;
    } catch {
      return undefined;
    }
  }

  #attach(source: ResolvedVideo) {
    const video = this.#video;

    // A failed video keeps a seek made on it, though WebKit says nothing
    if (
      this.#clip.kept !== undefined &&
      video.readyState > HTMLMediaElement.HAVE_NOTHING
    ) {
      this.#clip.time = video.currentTime;
    }

    this.#clip.source = source;
    this.#clip.swapping = true;
    this.#wait.hidden = true;
    video.preload = this.#clip.asked ? "auto" : this.#effectivePreload;
    this.#showPoster();
    this.#applySize();
    video.src = source.src;

    // Before the metadata, this is where it starts, so a seek or a pause the
    // person makes while it loads wins
    if (this.#clip.time > 0) video.currentTime = this.#clip.time;

    this.#clip.resume = this.#clip.time;

    if (this.#clip.kept !== undefined) {
      video.defaultPlaybackRate = this.#clip.kept.defaultRate;
      video.playbackRate = this.#clip.kept.rate;
      video.volume = this.#clip.kept.volume;
      video.muted = this.#clip.kept.muted;
    } else {
      this.#waiting(false);
    }

    // WebKit can unmute as it starts playing long after the person's press
    this.#clip.remute = this.#clip.kept?.muted ?? false;

    if (this.#clip.intent) this.#play();
  }

  /** Keeps where it has got to, while what it says can be believed. */
  readonly #track = () => {
    const video = this.#video;

    if (
      this.#clip.source === undefined ||
      this.#clip.swapping ||
      video.error !== null ||
      this.#clip.kept !== undefined
    ) {
      return;
    }

    this.#clip.time = video.currentTime;

    // Reading on past where a new address took over, so it works
    if (
      this.#clip.settled !== undefined &&
      !video.seeking &&
      video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
      Math.abs(video.currentTime - this.#clip.settled.time) > 0.5
    ) {
      this.#clip.tries = 0;
      this.#clip.settled = undefined;
    }
  };

  #onError() {
    const video = this.#video;
    const code = video.error?.code;

    // Nothing was set, such as just after the source was taken out
    if (this.#clip.source === undefined || !video.hasAttribute("src")) return;

    this.#clip.ownPause = video.paused && this.#clip.intent;

    if (
      this.#clip.settled !== undefined &&
      performance.now() - this.#clip.settled.at > settledFor
    ) {
      this.#clip.tries = 0;
      this.#clip.settled = undefined;
    }

    if (
      !renewsAddress({
        code,
        tries: this.#clip.tries,
        resolvable: this.#resolvable,
      })
    ) {
      this.#fail(code);

      return;
    }

    this.#renew();
  }

  /**
   * WebKit unmutes by itself as it starts playing a new address, so only that
   * moment is held muted. Any other unmute is the person's and wins.
   */
  #onVolume() {
    const video = this.#video;
    const clip = this.#clip;

    // What they choose while a new address is on its way is what comes back
    if (clip.kept !== undefined) {
      clip.kept = { ...clip.kept, volume: video.volume, muted: video.muted };
    }

    if (video.muted) return;

    if (performance.now() < clip.mutedUntil) {
      video.muted = true;
    } else if (
      // Once it can play, WebKit's own unmute may come just ahead of `playing`.
      // The person's own, in those milliseconds, is lost either way: `playing`
      // is queued by then and mutes again before this hears of it
      video.paused ||
      video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA
    ) {
      clip.remute = false;
    }
  }

  /** Asks for a new address, keeping what to put back over the last frame. */
  #renew() {
    const video = this.#video;

    this.#clip.tries += 1;
    this.#clip.swapping = true;

    // A failure while already renewing keeps what the first one saved
    this.#clip.kept ??= {
      rate: video.playbackRate,
      defaultRate: video.defaultPlaybackRate,
      volume: video.volume,
      muted: video.muted,
      modes: [...video.textTracks].map((track) => track.mode),
    };
    this.#hold();
    this.#waiting(true);
    this.#open("expired");
  }

  /** Draws the last frame over the video, so a new address doesn't blank it. */
  #hold() {
    const video = this.#video;

    if (!this.#held.hidden || video.videoWidth === 0) return;

    this.#held.width = video.videoWidth;
    this.#held.height = video.videoHeight;
    // Whatever `readyState` says, as Chromium still has the frame mid-seek; a
    // browser with none leaves the canvas clear. Never read back, so a video
    // from another origin draws too
    this.#held.getContext("2d")?.drawImage(video, 0, 0);
    this.#held.hidden = false;
  }

  #release() {
    clearTimeout(this.#holdTimer);
    this.#holdTimer = undefined;
    this.#held.hidden = true;
  }

  /** A new address has a picture to show again. */
  readonly #settle = () => {
    const video = this.#video;

    if (
      this.#clip.kept === undefined ||
      this.#clip.swapping ||
      video.error !== null ||
      video.seeking ||
      video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA
    ) {
      return;
    }

    // WebKit reads 0 until it reaches the time it was given, and paused it
    // drops one set before the metadata altogether
    if (video.currentTime === 0 && this.#clip.resume > 0) {
      if (video.paused) {
        video.currentTime = this.#clip.resume;
        this.#clip.resume = 0;
      }

      return;
    }

    this.#clip.kept = undefined;
    this.#clip.settled = { time: video.currentTime, at: performance.now() };
    this.#waiting(false);
    this.#showPoster();

    if (this.#held.hidden) return;

    const release = () => {
      // A newer failure holds the frame again
      if (this.#clip.kept === undefined) this.#release();
    };

    video.requestVideoFrameCallback?.(release);
    this.#holdTimer = setTimeout(release, holdFor);
  };

  #restoreModes() {
    if (this.#clip.kept === undefined) return;

    for (const [index, mode] of this.#clip.kept.modes.entries()) {
      const track = this.#video.textTracks[index];

      if (track !== undefined) track.mode = mode;
    }
  }

  #waiting(waiting: boolean) {
    if (!waiting) {
      clearTimeout(this.#spinnerTimer);
      this.#spinnerTimer = undefined;
      this.#spinner.hidden = true;

      return;
    }

    this.#spinnerTimer ??= setTimeout(() => {
      this.#spinner.hidden = false;
    }, spinnerAfter);
  }

  #fail(code: number | undefined) {
    const active = this.shadowRoot?.activeElement;

    const focused =
      active === this.#video ||
      active === this.#cover ||
      (active !== null && active === this.#toggle);

    this.#request?.abort();
    this.#request = undefined;
    this.#failed = true;
    this.#clip.intent = false;
    this.#clip.kept = undefined;
    this.#video.pause();
    this.#leaveFullScreen();
    this.#release();
    this.#waiting(false);
    this.#wait.hidden = true;
    this.#cover.hidden = true;
    this.#message.textContent = this.failedLabel;
    this.#retry.hidden = false;
    this.#error.setAttribute("data-failed", "");
    // Its controls are under the failure, so there's nothing to tab to
    this.#video.controls = false;
    this.#video.tabIndex = -1;
    this.#showToggle();

    if (focused) this.#retry.focus();

    this.dispatchEvent(
      new CustomEvent("gw-error", {
        bubbles: true,
        composed: true,
        detail: { code },
      }),
    );
  }

  /**
   * The failure and the cover show beside the video, so full screen on the
   * video itself would hide them. A panel around the player, full screen, still
   * shows them.
   */
  #leaveFullScreen() {
    const video: AppleVideo = this.#video;

    if (this.shadowRoot?.fullscreenElement === video) {
      // Refused only if it has left already
      this.ownerDocument.exitFullscreen().catch(() => {});
    } else if (video.webkitDisplayingFullscreen) {
      video.webkitExitFullscreen?.();
    }
  }

  #clearFailure() {
    this.#failed = false;
    this.#message.textContent = "";
    this.#retry.hidden = true;
    this.#error.removeAttribute("data-failed");
  }

  #tryAgain() {
    const had = this.#clip.source !== undefined;
    const focused = this.shadowRoot?.activeElement === this.#retry;

    this.#clearFailure();
    this.#clip.tries = 0;
    this.#clip.settled = undefined;
    this.#clip.source = undefined;
    this.#clip.intent = true;
    this.#clip.pressed = true;
    this.#clip.held = false;
    this.#clip.stopping = false;
    this.#clip.asked = false;
    this.#showControls();
    this.#showToggle();

    if (focused) this.#focusVideo();

    this.#pauseOthers();
    this.#video.removeAttribute("src");
    this.#video.load();
    this.#open(had ? "expired" : "load");

    if (this.#request !== undefined) {
      this.#wait.hidden = false;
      this.#waiting(true);
    }
  }

  /** Stops it, and whatever it was about to start. */
  #stop() {
    this.#clip.intent = false;

    if (!this.#video.paused) this.#clip.stopping = true;

    this.#video.pause();
  }

  #pauseOthers() {
    // A video that plays by itself never takes over from another
    if (this.allowConcurrent || this.autoplay) return;

    for (const player of players) {
      if (
        player !== this &&
        player.ownerDocument === this.ownerDocument &&
        // A silent loop doesn't compete, unless the person gave it sound
        !(player.autoplay && player.video.muted)
      ) {
        player.#stop();
      }
    }
  }

  readonly #onVisibility = () => {
    if (!this.ownerDocument.hidden) {
      this.#follow();

      return;
    }

    if (!this.#inPicture()) this.#stop();
  };

  /** Removed for good: stop, and drop what was still on its way. */
  #leave() {
    players.delete(this);
    this.#unwatch();
    this.ownerDocument.removeEventListener(
      "visibilitychange",
      this.#onVisibility,
    );

    const waiting =
      this.#request !== undefined || this.#clip.kept !== undefined;

    this.#abort();
    this.#stop();

    if (!waiting) return;

    // Back to the cover, which carries on from the same time
    const { time } = this.#clip;

    this.#reset();
    this.#clip.time = time;
  }

  async #save() {
    if (this.#saving !== undefined) return;

    this.#saveFailed.textContent = "";

    const known = this.#clip.source?.src ?? this.src;

    const proceed = this.dispatchEvent(
      new CustomEvent("gw-save", {
        bubbles: true,
        cancelable: true,
        composed: true,
        detail: { name: videoDownloadName(this.name || this.label, known) },
      }),
    );

    if (!proceed) return;

    let found: ResolvedVideo | undefined = this.#clip.source ?? {
      src: this.src,
    };

    if (this.#resolvable) {
      const saving = new AbortController();

      this.#saving = saving;
      this.#saveButton.loading = true;
      found = await this.#ask("save", saving.signal);

      if (saving.signal.aborted) return;

      this.#saving = undefined;
      this.#saveButton.loading = false;
    }

    const url = found?.download ?? found?.src;

    // An empty address would save the page itself
    if (!url || !URL.canParse(url, document.baseURI)) {
      this.#saveFailed.textContent = this.saveFailedLabel;

      return;
    }

    const target = new URL(url, document.baseURI);

    const link = h("a", {
      href: url,
      download: videoDownloadName(this.name || this.label, url),
      hidden: true,
    });

    // Another origin's download attribute is ignored, so the page stays put
    if (
      /^https?:$/u.test(target.protocol) &&
      target.origin !== location.origin
    ) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }

    this.renderRoot.append(link);
    link.click();
    link.remove();
  }

  /** A `<video>` reads only its own children, so the tracks are copied in. */
  #mirrorTracks() {
    this.#video.replaceChildren(
      ...this.#tracks
        .assignedElements()
        .filter((element) => element instanceof HTMLTrackElement)
        .map((track) => track.cloneNode()),
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-video": GwVideo;
  }
}
