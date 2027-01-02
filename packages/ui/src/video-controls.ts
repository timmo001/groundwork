/**
 * The controls `gw-video` draws over its video: the scrub bar, the buttons,
 * the captions and when they all show.
 */
import { css, h } from "./element.js";
import type {} from "./gw-button.js";
import type {} from "./gw-menu-button.js";
import { canSetVolume } from "./gw-volume.js";
import { deepFocus, shortcutKey } from "./keys.js";

/** What the controls say, for an app in another language. */
export interface VideoControlsLabels {
  readonly play: string;
  readonly pause: string;
  readonly replay: string;
  readonly mute: string;
  readonly unmute: string;
  readonly volume: string;
  readonly seek: string;
  readonly captions: string;
  readonly captionsOff: string;
  readonly fullscreen: string;
  readonly exitFullscreen: string;
  readonly controls: string;
}

/** What the player says about itself. */
export interface VideoControlsState {
  /** Whether there's a video to control and controls are wanted. */
  readonly available: boolean;
  readonly autoplay: boolean;
  /** Whether the first address is still on its way, so a press would undo it. */
  readonly busy: boolean;
  /** Whether the person paused it, or it ended. */
  readonly held: boolean;
  readonly noAudio: boolean;
  /** The video's name, said after Play and Pause. */
  readonly name: string;
  readonly labels: VideoControlsLabels;
}

export interface VideoControlsOptions {
  readonly video: HTMLVideoElement;
  readonly stage: HTMLElement;
  readonly frame: HTMLElement;
  readonly state: () => VideoControlsState;
  /** Plays or pauses, as the person's own doing. */
  readonly toggle: () => void;
}

/** iPhone's own full screen, which isn't the document's. */
interface AppleVideo extends HTMLVideoElement {
  readonly webkitDisplayingFullscreen?: boolean;
  readonly webkitSupportsFullscreen?: boolean;
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
}

const icons = {
  play: "M8,5.14V19.14L19,12.14L8,5.14Z",
  pause: "M14,19H18V5H14M6,19H10V5H6V19Z",
  replay:
    "M12,5V1L7,6L12,11V7A6,6 0 0,1 18,13A6,6 0 0,1 12,19A6,6 0 0,1 6,13H4A8,8 0 0,0 12,21A8,8 0 0,0 20,13A8,8 0 0,0 12,5Z",
  captions:
    "M19,4H5C3.89,4 3,4.9 3,6V18A2,2 0 0,0 5,20H19A2,2 0 0,0 21,18V6C21,4.9 20.1,4 19,4M19,18H5V6H19V18M7,15H10A1,1 0 0,0 11,14V13H9.5V13.5H7.5V10.5H9.5V11H11V10A1,1 0 0,0 10,9H7A1,1 0 0,0 6,10V14A1,1 0 0,0 7,15M14,15H17A1,1 0 0,0 18,14V13H16.5V13.5H14.5V10.5H16.5V11H18V10A1,1 0 0,0 17,9H14A1,1 0 0,0 13,10V14A1,1 0 0,0 14,15Z",
  fullscreen:
    "M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z",
  exitFullscreen:
    "M14,14H19V16H16V19H14V14M5,14H10V19H8V16H5V14M8,5H10V10H5V8H8V5M19,8V10H14V5H16V8H19Z",
};

/** How long the controls stay once nothing keeps them there. */
const hideAfter = 3000;

/** The stage's width, in `rem`, from which the volume slider opens beside it. */
const wideFrom = 28;

const finePointer = "(hover: hover) and (pointer: fine)";

const clock = (seconds: number, hours: boolean) => {
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const rest = String(whole % 60).padStart(2, "0");

  return hours
    ? `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${rest}`
    : `${minutes}:${rest}`;
};

/** Whether a menu or popover of one of these elements' own is open. */
const overlayOpen = (root: Element | ShadowRoot): boolean =>
  root.querySelector(":popover-open, dialog[open]") !== null ||
  [...root.querySelectorAll("*")].some(
    (element) => element.shadowRoot !== null && overlayOpen(element.shadowRoot),
  );

const button = (part: string, keys: string) =>
  h("gw-button", {
    part,
    class: part,
    variant: "neutral",
    appearance: "plain",
    labels: "hide",
    "aria-keyshortcuts": keys,
  });

const captionKey = (track: TextTrack) => `${track.language}|${track.label}`;

export class VideoControls {
  /** The active cues, drawn clear of the controls. */
  readonly captions = h("div", {
    class: "captions",
    part: "captions",
    "aria-live": "off",
  });

  /** Brings hidden controls back for a keyboard or screen reader. */
  readonly handle = h("button", {
    class: "handle",
    part: "controls-handle",
    type: "button",
    hidden: true,
  });

  readonly #buffered = h("div", {
    class: "buffered",
    part: "scrub-buffered",
  });

  readonly #played = h("div", { class: "played", part: "scrub-played" });

  readonly #thumb = h("div", { class: "thumb", part: "scrub-thumb" });

  readonly #tooltip = h("div", {
    class: "tooltip",
    part: "scrub-tooltip",
    "aria-hidden": "true",
    hidden: true,
  });

  readonly #scrub = h(
    "div",
    {
      class: "scrub",
      part: "scrub",
      role: "slider",
      tabindex: 0,
      "aria-valuemin": 0,
    },
    h(
      "div",
      { class: "track", part: "scrub-track" },
      this.#buffered,
      this.#played,
    ),
    this.#thumb,
    this.#tooltip,
  );

  readonly #play = button("play", "Space k");

  readonly #volume = h("gw-volume", {
    part: "volume",
    "mute-key": "M",
    mode: "mute",
    size: "small",
  });

  readonly #now = h("span", { class: "now" });

  readonly #total = h("span", { class: "total" });

  readonly #time = h(
    "span",
    { class: "time", part: "time" },
    this.#now,
    this.#total,
  );

  /** Holds the captions button, or the menu with more than one track. */
  readonly #choice = h("div", { class: "choice", hidden: true });

  readonly #fullscreen = button("fullscreen", "f");

  readonly #row = h(
    "div",
    { class: "row" },
    this.#play,
    this.#volume,
    this.#time,
    h("span", { class: "spacer" }),
    this.#choice,
    this.#fullscreen,
  );

  readonly element = h(
    "div",
    { class: "controls", part: "controls", role: "group", hidden: true },
    this.#scrub,
    this.#row,
  );

  readonly #options: VideoControlsOptions;

  #timer: ReturnType<typeof setTimeout> | undefined;

  #dragging = false;

  #hovering = false;

  /** Whether a tap put the controls away, even while paused. */
  #dismissed = false;

  #pointer = "mouse";

  #height = 0;

  #captionButton: HTMLElementTagNameMap["gw-button"] | undefined;

  #captionMenu: HTMLElementTagNameMap["gw-menu-button"] | undefined;

  /** The caption track that shows. */
  #track: TextTrack | undefined;

  /** The person's pick, `""` for off, `undefined` before there's one. */
  #picked: string | undefined;

  #lastUsed = "";

  /** Whether iPhone's full screen draws the captions itself. */
  #native = false;

  constructor(options: VideoControlsOptions) {
    const { video, stage, frame } = options;

    this.#options = options;

    this.#play.addEventListener("click", () => {
      options.toggle();
      this.poke();
    });
    this.#fullscreen.addEventListener("click", () => {
      this.#toggleFullscreen();
    });
    this.#volume.addEventListener("mute", () => {
      this.#setMuted(this.#volume.muted);
    });
    this.#volume.addEventListener("input", () => {
      video.volume = this.#volume.value / 100;
    });
    this.handle.addEventListener("click", () => {
      this.poke();
      this.#play.focus();
    });

    // The controls' own events aren't the video's, so they stop here
    for (const event of ["input", "change", "mute", "select"]) {
      this.element.addEventListener(event, (fired) => {
        fired.stopPropagation();
      });
    }

    // A press with a pointer hands the focus back, so the keys work at once
    this.#row.addEventListener("click", (event) => {
      if (event.detail === 0 || overlayOpen(this.#row)) return;

      if (this.#captionMenu && event.composedPath().includes(this.#choice)) {
        return;
      }

      this.#focusStage();
    });

    this.element.addEventListener("focusin", () => {
      this.poke();
    });
    this.element.addEventListener("focusout", () => {
      queueMicrotask(() => {
        this.#show();
      });
    });

    this.#listenScrub();
    this.#listenStage();

    frame.addEventListener("keydown", (event) => {
      this.#onKey(event);
    });

    video.addEventListener("play", () => {
      this.#dismissed = false;
      this.sync();

      // A loop that starts by itself stays clean
      if (!this.#options.state().autoplay) this.poke();
    });

    for (const event of ["pause", "ended"]) {
      video.addEventListener(event, () => {
        this.sync();
      });
    }

    for (const event of [
      "timeupdate",
      "durationchange",
      "loadedmetadata",
      "progress",
      "seeking",
      "seeked",
      "emptied",
    ]) {
      video.addEventListener(event, () => {
        this.#showTime();
        this.#showCues();
      });
    }

    video.addEventListener("loadedmetadata", () => {
      this.sync();
    });
    video.addEventListener("volumechange", () => {
      this.#showVolume();
    });

    video.textTracks.addEventListener("change", () => {
      this.#onTracks();
    });

    for (const event of ["addtrack", "removetrack"]) {
      video.textTracks.addEventListener(event, () => {
        this.#showChoice();
      });
    }

    video.addEventListener("webkitbeginfullscreen", () => {
      this.#native = true;

      if (this.#track) this.#track.mode = "showing";
    });
    video.addEventListener("webkitendfullscreen", () => {
      this.#native = false;

      if (this.#track) this.#track.mode = "hidden";
    });

    stage.addEventListener("fullscreenchange", () => {
      this.sync();
      this.poke();
    });

    new ResizeObserver(() => {
      this.#showVolume();
    }).observe(stage);

    new ResizeObserver(() => {
      const padding = Number.parseFloat(
        getComputedStyle(this.element).paddingBlockStart,
      );

      const height = this.element.offsetHeight - (padding || 0);

      if (height > 0) this.#height = height;

      this.#placeCaptions();
    }).observe(this.element);
  }

  /** Redraws from the player's state. */
  sync() {
    const { available, name, labels, noAudio } = this.#options.state();
    const { video, stage } = this.#options;
    const ended = video.ended && !video.loop;
    const action = ended ? "replay" : video.paused ? "play" : "pause";
    const label = labels[action];
    const apple: AppleVideo = video;
    const full = this.#isFullscreen();

    this.element.hidden = !available;
    this.element.setAttribute("aria-label", labels.controls);
    this.handle.textContent = labels.controls;

    this.#play.setAttribute("icon", icons[action]);
    this.#play.textContent = name === "" ? label : `${label}: ${name}`;

    this.#scrub.setAttribute("aria-label", labels.seek);

    this.#volume.hidden = noAudio;
    this.#volume.setAttribute("label", labels.volume);
    this.#volume.setAttribute("mute-label", labels.mute);
    this.#volume.setAttribute("unmute-label", labels.unmute);

    this.#fullscreen.hidden =
      !document.fullscreenEnabled && apple.webkitSupportsFullscreen !== true;
    this.#fullscreen.setAttribute(
      "icon",
      full ? icons.exitFullscreen : icons.fullscreen,
    );
    this.#fullscreen.textContent = full
      ? labels.exitFullscreen
      : labels.fullscreen;
    stage.toggleAttribute("data-full", full);

    this.#showTime();
    this.#showVolume();
    this.#showChoice();
    this.#show();
  }

  /** Shows the controls for a while. */
  poke() {
    this.#dismissed = false;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.#timer = undefined;
      this.#show();
    }, hideAfter);
    this.#show();
  }

  /** Forgets what the last clip was doing. */
  reset() {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#dragging = false;
    this.#hovering = false;
    this.#dismissed = false;
    this.#tooltip.hidden = true;
  }

  /** The `<track>`s were copied in afresh. */
  tracksChanged() {
    const tracks = this.#captionTracks();

    const elements = [...this.#options.video.querySelectorAll("track")].filter(
      (element) => tracks.includes(element.track),
    );

    const fallback = elements.find((element) => element.default);

    // Chosen here, or the browser would turn one back on after Off
    for (const element of elements) element.default = false;

    const track =
      this.#picked === undefined
        ? fallback?.track
        : tracks.find((each) => captionKey(each) === this.#picked);

    this.#select(track);
  }

  #show() {
    const state = this.#options.state();
    const { video, stage } = this.#options;

    const focused = this.element.matches(":focus-within")
      ? deepFocus()
      : undefined;

    const resting =
      video.paused &&
      (!state.autoplay || state.held || video.ended) &&
      !this.#dismissed;

    const shown =
      state.available &&
      (resting ||
        this.#timer !== undefined ||
        this.#dragging ||
        this.#hovering ||
        focused?.matches(":focus-visible") === true ||
        overlayOpen(this.#row));

    if (!shown && focused !== undefined) this.#focusStage();

    this.element.inert = !shown;
    stage.toggleAttribute("data-controls", shown);
    this.handle.hidden =
      !state.available || (shown && deepFocus() !== this.handle);
    this.#placeCaptions();
  }

  #focusStage() {
    this.#options.stage.focus({
      preventScroll: true,
      focusVisible: false,
    });
  }

  #placeCaptions() {
    const { stage } = this.#options;

    stage.style.setProperty(
      "--gw-overlay-controls-height",
      stage.hasAttribute("data-controls") ? `${this.#height}px` : "0px",
    );
  }

  get #duration() {
    const { duration } = this.#options.video;

    return Number.isFinite(duration) ? duration : 0;
  }

  #showTime() {
    const { video } = this.#options;
    const duration = this.#duration;
    const time = duration === 0 ? 0 : video.currentTime;
    const hours = duration >= 3600;
    const now = clock(time, hours);
    const total = clock(duration, hours);
    const ratio = duration === 0 ? 0 : Math.min(1, time / duration);
    let buffered = 0;

    for (let index = 0; index < video.buffered.length; index += 1) {
      if (video.buffered.start(index) <= time + 0.5) {
        buffered = video.buffered.end(index);
      }
    }

    this.#now.textContent = now;
    this.#total.textContent = ` / ${total}`;
    this.#played.style.inlineSize = `${ratio * 100}%`;
    this.#thumb.style.insetInlineStart = `${ratio * 100}%`;
    this.#buffered.style.inlineSize =
      duration === 0 ? "0%" : `${Math.min(1, buffered / duration) * 100}%`;
    this.#scrub.setAttribute("aria-valuemax", String(Math.floor(duration)));
    this.#scrub.setAttribute("aria-valuenow", String(Math.floor(time)));
    this.#scrub.setAttribute("aria-valuetext", `${now} / ${total}`);
  }

  #seek(time: number) {
    if (this.#duration === 0) return;

    this.#options.video.currentTime = Math.min(
      this.#duration,
      Math.max(0, time),
    );
  }

  #showVolume() {
    const { video, stage } = this.#options;
    const full = this.#isFullscreen();

    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );

    const fine = window.matchMedia(finePointer).matches;

    const mode = !canSetVolume()
      ? "mute"
      : fine && stage.clientWidth >= wideFrom * rem
        ? "expand"
        : full && !fine
          ? "popover"
          : "mute";

    const size = full ? "medium" : "small";

    if (this.#volume.mode !== mode) this.#volume.mode = mode;

    this.#volume.setAttribute("size", size);
    this.#captionMenu?.setAttribute("size", size);
    this.#volume.value = Math.round(video.volume * 100);
    this.#volume.muted = video.muted;
  }

  #setMuted(muted: boolean) {
    const { video } = this.#options;

    video.muted = muted;

    if (!muted && video.volume === 0) video.volume = 0.5;
  }

  #captionTracks() {
    return [...this.#options.video.textTracks].filter(
      (track) => track.kind === "captions" || track.kind === "subtitles",
    );
  }

  /** Something else changed a track's mode: the browser, or the app. */
  #onTracks() {
    if (this.#native) return;

    const shown = this.#captionTracks().find(
      (track) => track.mode === "showing",
    );

    if (shown !== undefined) this.#select(shown);
    else if (this.#track?.mode === "disabled") this.#select(undefined);
  }

  #select(track: TextTrack | undefined) {
    this.#track?.removeEventListener("cuechange", this.#showCues);
    this.#track = track;
    track?.addEventListener("cuechange", this.#showCues);

    for (const each of this.#captionTracks()) {
      const mode = each === track ? "hidden" : "disabled";

      if (each.mode !== mode) each.mode = mode;
    }

    if (track !== undefined) this.#lastUsed = captionKey(track);

    this.#showChoice();
    this.#showCues();
  }

  #pick(track: TextTrack | undefined) {
    this.#picked = track === undefined ? "" : captionKey(track);
    this.#select(track);
  }

  #toggleCaptions() {
    const tracks = this.#captionTracks();

    this.#pick(
      this.#track === undefined
        ? (tracks.find((track) => captionKey(track) === this.#lastUsed) ??
            tracks[0])
        : undefined,
    );
  }

  readonly #showCues = () => {
    const cues = [...(this.#track?.activeCues ?? [])];

    this.captions.replaceChildren(
      ...cues.flatMap((cue) =>
        cue instanceof VTTCue ? [h("span", {}, cue.getCueAsHTML())] : [],
      ),
    );
  };

  #showChoice() {
    const tracks = this.#captionTracks();
    const { labels } = this.#options.state();

    this.#choice.hidden = tracks.length === 0;

    if (tracks.length < 2) {
      this.#captionMenu?.remove();
      this.#captionMenu = undefined;
    } else {
      this.#captionButton?.remove();
      this.#captionButton = undefined;
    }

    if (tracks.length === 1) {
      if (this.#captionButton === undefined) {
        this.#captionButton = button("captions-toggle", "c");
        this.#captionButton.setAttribute("part", "captions-button");
        this.#captionButton.setAttribute("icon", icons.captions);
        this.#captionButton.setAttribute("toggle", "");
        this.#captionButton.addEventListener("click", () => {
          this.#toggleCaptions();
        });
        this.#choice.append(this.#captionButton);
      }

      this.#captionButton.textContent = labels.captions;
      this.#captionButton.toggleAttribute("pressed", this.#track !== undefined);
    } else if (tracks.length > 1) {
      if (this.#captionMenu === undefined) {
        const menu = h("gw-menu-button", {
          part: "captions-button",
          appearance: "plain",
          labels: "hide",
          icon: icons.captions,
          size: "small",
        });

        menu.addEventListener("select", (event) => {
          if (!(event instanceof CustomEvent)) return;

          const value = String(event.detail.value);

          this.#pick(
            value === "off" ? undefined : this.#captionTracks()[Number(value)],
          );
        });
        this.#captionMenu = menu;
        this.#choice.append(menu);
      }

      this.#captionMenu.setAttribute("label", labels.captions);
      this.#captionMenu.items = [
        {
          value: "off",
          label: labels.captionsOff,
          checked: this.#track === undefined,
        },
        ...tracks.map((track, index) => ({
          value: String(index),
          label:
            track.label || track.language || `${labels.captions} ${index + 1}`,
          checked: track === this.#track,
        })),
      ];
    }
  }

  #isFullscreen() {
    const { video, stage } = this.#options;
    const apple: AppleVideo = video;

    return (
      stage.matches(":fullscreen") || apple.webkitDisplayingFullscreen === true
    );
  }

  #toggleFullscreen() {
    const { video, stage } = this.#options;
    const apple: AppleVideo = video;

    // Refused without a press, or before iPhone knows the video
    if (this.#isFullscreen()) {
      if (apple.webkitDisplayingFullscreen) apple.webkitExitFullscreen?.();
      else document.exitFullscreen().catch(() => {});
    } else if (document.fullscreenEnabled) {
      stage.requestFullscreen().catch(() => {});
    } else if (apple.webkitSupportsFullscreen) {
      apple.webkitEnterFullscreen?.();
    }
  }

  #listenScrub() {
    const scrub = this.#scrub;

    const at = (event: PointerEvent) => {
      const box = scrub.getBoundingClientRect();

      const ratio = Math.min(
        1,
        Math.max(0, (event.clientX - box.left) / box.width),
      );

      return { box, ratio, time: ratio * this.#duration };
    };

    const point = (event: PointerEvent) => {
      const { box, ratio, time } = at(event);

      this.#tooltip.hidden = this.#duration === 0;
      this.#tooltip.textContent = clock(time, this.#duration >= 3600);

      const width = this.#tooltip.offsetWidth;

      this.#tooltip.style.left = `${Math.min(box.width - width, Math.max(0, ratio * box.width - width / 2))}px`;

      if (this.#dragging) this.#seek(time);
    };

    const drop = () => {
      if (!this.#dragging) return;

      this.#dragging = false;
      this.#tooltip.hidden = true;
      this.poke();
    };

    scrub.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;

      event.preventDefault();
      this.#dragging = true;
      scrub.setPointerCapture(event.pointerId);
      this.#focusStage();
      point(event);
      this.#show();
    });
    scrub.addEventListener("pointermove", point);
    scrub.addEventListener("pointerleave", () => {
      if (!this.#dragging) this.#tooltip.hidden = true;
    });

    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
      scrub.addEventListener(event, drop);
    }

    scrub.addEventListener("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const now = this.#options.video.currentTime;
      const step = event.shiftKey ? 30 : 5;

      const times = new Map([
        ["ArrowLeft", now - step],
        ["ArrowRight", now + step],
        ["PageDown", now - this.#duration / 10],
        ["PageUp", now + this.#duration / 10],
        ["Home", 0],
        ["End", this.#duration],
      ]);

      const time = times.get(event.key);

      if (time === undefined) return;

      event.preventDefault();
      this.#seek(time);
      this.poke();
    });
  }

  #listenStage() {
    const { video, stage } = this.#options;

    // Only the picture itself, not what's drawn over it
    const onPicture = (event: Event) =>
      event.target === video ||
      event.target === stage ||
      (event.target instanceof HTMLCanvasElement &&
        event.target.parentElement === stage);

    const hover = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;

      this.#hovering = event.composedPath().includes(this.element);
      this.poke();
    };

    stage.addEventListener("pointerenter", hover);
    stage.addEventListener("pointermove", hover);
    stage.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "mouse") return;

      this.#hovering = false;

      if (!this.#dragging) {
        clearTimeout(this.#timer);
        this.#timer = undefined;
      }

      this.#show();
    });
    stage.addEventListener("pointerdown", (event) => {
      this.#pointer = event.pointerType;
    });
    stage.addEventListener("click", (event) => {
      if (!this.#options.state().available || !onPicture(event)) return;

      if (this.#pointer === "touch") {
        if (!stage.hasAttribute("data-controls")) {
          this.poke();

          return;
        }

        clearTimeout(this.#timer);
        this.#timer = undefined;
        this.#dismissed = true;
        this.#hovering = false;
        this.#show();

        return;
      }

      // The second press of a double click takes the first's play or pause back
      if (event.detail > 2) return;

      this.#options.toggle();

      if (event.detail === 2) this.#toggleFullscreen();

      this.poke();
    });
  }

  #onKey(event: KeyboardEvent) {
    const state = this.#options.state();

    const key = shortcutKey(event, { within: this.#options.frame });

    if (key === undefined) return;

    // Not the page scrolling while the first address is on its way
    if (state.busy && key === " ") event.preventDefault();

    if (!state.available) return;

    const { video } = this.#options;

    const seeks = new Map([
      ["ArrowLeft", -5],
      ["ArrowRight", 5],
      ["Shift+ArrowLeft", -30],
      ["Shift+ArrowRight", 30],
      ["j", -10],
      ["l", 10],
    ]);

    const seek = seeks.get(key);

    if (key === " " || key === "k") {
      this.#options.toggle();
    } else if (seek !== undefined) {
      this.#seek(video.currentTime + seek);
    } else if (key === "Home" || key === "0") {
      this.#seek(0);
    } else if (key === "End") {
      this.#seek(this.#duration);
    } else if (key === "f") {
      this.#toggleFullscreen();
    } else if (key === "c" && this.#captionTracks().length > 0) {
      this.#toggleCaptions();
    } else if (key === "m" && !state.noAudio) {
      this.#setMuted(!video.muted);
    } else if (key === "ArrowUp" && !state.noAudio) {
      video.volume = Math.min(1, video.volume + 0.05);
      video.muted = false;
    } else if (key === "ArrowDown" && !state.noAudio) {
      video.volume = Math.max(0, video.volume - 0.05);
    } else {
      return;
    }

    event.preventDefault();
    this.poke();
  }
}

export const videoControlsStyles = css`
  .stage {
    container-type: inline-size;
    --_gw-page-text-primary: var(--gw-color-text-primary);
    --_gw-page-text-strong: var(--gw-color-text-strong);
    --_gw-page-text-secondary: var(--gw-color-text-secondary);
    --_gw-page-accent: var(--gw-color-accent);
    --_gw-page-focus: var(--gw-color-focus);
  }

  .stage:focus {
    outline: none;
  }

  /* Over the picture, which would paint over an outline on the stage */
  .stage:focus-visible::after {
    content: "";
    position: absolute;
    inset: 0;
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: calc(-1 * var(--gw-focus-width));
    pointer-events: none;
  }

  .stage:fullscreen {
    aspect-ratio: auto;
    background: #000;
  }

  .stage:fullscreen:not([data-controls]) {
    cursor: none;
  }

  .handle {
    position: absolute;
    z-index: 1;
    inset-block-start: var(--gw-space-2);
    inset-inline-start: var(--gw-space-2);
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    padding: 0;
    border: 0;
    white-space: nowrap;
  }

  .handle:focus-visible {
    inline-size: auto;
    block-size: auto;
    clip-path: none;
    padding: var(--gw-space-1) var(--gw-space-3);
    border-radius: var(--gw-radius-panel);
    background: var(--gw-color-surface-default);
    color: var(--gw-color-text-primary);
  }

  .controls {
    position: absolute;
    inset-inline: 0;
    inset-block-end: 0;
    display: flex;
    flex-direction: column;
    padding: var(--gw-space-5) var(--gw-space-2) var(--gw-space-1);
    background: linear-gradient(
      to top,
      rgb(0 0 0 / 0.78) 0%,
      rgb(0 0 0 / 0.42) 60%,
      transparent 100%
    );
    color: #fff;
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    translate: 0 var(--gw-space-2);
    transition:
      opacity var(--gw-motion-fast),
      translate var(--gw-motion-fast),
      visibility 0s linear var(--gw-motion-fast);
    --gw-color-text-primary: #fff;
    --gw-color-text-strong: #fff;
    --gw-color-text-secondary: rgb(255 255 255 / 0.85);
    --gw-color-accent: #fff;
    --gw-color-focus: #fff;
  }

  [data-controls] .controls {
    opacity: 1;
    visibility: visible;
    translate: 0;
    transition-delay: 0s;
  }

  /* Menus and popovers are the page's own surfaces */
  .controls ::part(popover),
  .controls ::part(menu) {
    color: var(--_gw-page-text-primary);
    --gw-color-text-primary: var(--_gw-page-text-primary);
    --gw-color-text-strong: var(--_gw-page-text-strong);
    --gw-color-text-secondary: var(--_gw-page-text-secondary);
    --gw-color-accent: var(--_gw-page-accent);
    --gw-color-focus: var(--_gw-page-focus);
  }

  .scrub {
    position: relative;
    display: flex;
    align-items: center;
    block-size: 1rem;
    margin-inline: var(--gw-space-1);
    direction: ltr;
    cursor: pointer;
    pointer-events: auto;
    touch-action: none;
  }

  /* A finger's room, upwards only, clear of the buttons below */
  .scrub::after {
    content: "";
    position: absolute;
    inset: min(0px, 1rem - var(--gw-target-min, 0px)) 0 0;
  }

  .scrub:focus-visible {
    outline: var(--gw-focus-width) solid #fff;
    outline-offset: var(--gw-focus-width);
  }

  .track {
    position: relative;
    inline-size: 100%;
    block-size: 0.25rem;
    overflow: hidden;
    border-radius: 0.25rem;
    background: rgb(255 255 255 / 0.3);
  }

  .buffered,
  .played {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    inline-size: 0;
  }

  .buffered {
    background: rgb(255 255 255 / 0.45);
  }

  .played {
    background: #fff;
  }

  .thumb {
    position: absolute;
    inline-size: 0.75rem;
    block-size: 0.75rem;
    margin-inline-start: -0.375rem;
    inset-inline-start: 0;
    border-radius: 50%;
    background: #fff;
  }

  .tooltip {
    position: absolute;
    inset-block-end: 100%;
    padding: 0 var(--gw-space-2);
    border-radius: var(--gw-space-1);
    background: rgb(0 0 0 / 0.85);
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    pointer-events: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: max(var(--gw-space-1), var(--gw-target-min, 0px) - 2rem);
    margin-block-start: max(0px, (var(--gw-target-min, 0px) - 2rem) / 2);
    padding-block-end: max(0px, (var(--gw-target-min, 0px) - 2rem) / 2);
    pointer-events: auto;
  }

  .row gw-button {
    --gw-button-scale: 0.8;
  }

  .time {
    font-size: 0.8125rem;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .spacer {
    flex: 1;
  }

  .choice {
    display: flex;
  }

  .row [hidden],
  .controls[hidden],
  .handle[hidden],
  .tooltip[hidden] {
    display: none;
  }

  .captions {
    position: absolute;
    inset-inline: var(--gw-space-2);
    inset-block-end: calc(
      var(--gw-overlay-controls-height, 0px) + var(--gw-space-2)
    );
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--gw-space-1);
    color: #fff;
    font-size: clamp(0.8125rem, 4cqi, 1.5rem);
    text-align: center;
    pointer-events: none;
    transition: inset-block-end var(--gw-motion-fast);
  }

  .captions span {
    padding: 0 var(--gw-space-2);
    border-radius: var(--gw-space-1);
    background: rgb(0 0 0 / 0.78);
    white-space: pre-line;
  }

  .stage:fullscreen .controls {
    padding-inline: var(--gw-safe-inline, var(--gw-space-4));
    padding-block-end: var(--gw-safe-bottom, var(--gw-space-2));
  }

  .stage:fullscreen .row gw-button {
    --gw-button-scale: 1;
  }

  @container (width < 19rem) {
    .total {
      display: none;
    }

    .track {
      block-size: 0.1875rem;
    }
  }

  @container (width < 16rem) {
    .choice {
      display: none;
    }
  }

  @container (width < 15rem) {
    .time {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .controls {
      translate: none;
      transition:
        opacity var(--gw-motion-fade),
        visibility 0s linear var(--gw-motion-fade);
    }

    [data-controls] .controls {
      transition-delay: 0s;
    }

    .captions {
      transition: none;
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .controls {
      background: #111;
    }

    .captions span {
      background: #000;
    }
  }

  @media (forced-colors: active) {
    .controls {
      background: Canvas;
      color: CanvasText;
    }

    .track {
      border: 1px solid CanvasText;
    }

    .played,
    .thumb {
      background: Highlight;
    }

    .scrub:focus-visible {
      outline-color: Highlight;
    }
  }
`;
