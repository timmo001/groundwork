/**
 * `gw-toaster`: brief, non-interactive toasts in the bottom end corner, and
 * `toast()`, which shows one in the page's toaster.
 * Docs: https://groundwork.timmo.dev/components/toast
 *
 * @module
 */
import { GwElement, css, h } from "./element.js";
import {
  fadeEasing,
  measureLayout,
  motionDuration,
  reducedMotion,
} from "./motion.js";
import { base, type Tone } from "./styles.js";

/** How one toast shows. */
export interface ToastOptions {
  /** The stripe's color. Defaults to `neutral`. */
  readonly tone?: Tone;
  /**
   * Names the toast, so showing this key again while it's still up updates it
   * in place instead of adding another.
   */
  readonly key?: string;
  /** Milliseconds this toast shows for, over the toaster's `duration`. */
  readonly duration?: number;
}

/** A toast on screen. */
interface Shown {
  readonly key: string;
  readonly element: HTMLDivElement;
  /** Milliseconds left before it leaves. */
  remaining: number;
  /** When its timer last started. */
  started: number;
  timer: ReturnType<typeof setTimeout> | undefined;
  /** Its fade out, once it's leaving. */
  leave: Animation | undefined;
}

const defaultDuration = 5000;

/** The shortest a `warning` or `danger` toast shows without its own `duration`. */
const cautionDuration = 6000;

const defaultMax = 3;

/** Whether a duration ends: no toast stays for good. */
const ends = (duration: number | undefined): duration is number =>
  duration !== undefined && Number.isFinite(duration) && duration > 0;

let generatedKeys = 0;

/**
 * Where toasts appear: the bottom corner on the end side, away from what
 * people click. Call `toast(message, options)`, or `show(message, tone)` on
 * the element; each toast is announced politely and fades out after
 * `duration` milliseconds, and the others slide to make room for it and close
 * up after it. Toasts wait while the page is hidden. `dismiss(key)` takes one
 * away early, and `dismiss()` all of them.
 *
 * A toast only tells; it has no actions and lets every click through, since
 * it may sit over something interactive and leaves before it can be used.
 * It's in the top layer and rises above any dialog each time one shows. It's
 * a last resort: show an outcome where it happened instead.
 *
 * @element gw-toaster
 * @summary Brief, non-interactive toasts in the bottom end corner.
 *
 * @attr {number} duration - Milliseconds each toast shows for. Defaults to 5000; a `warning` or `danger` toast shows for at least 6000.
 * @attr {number} max - The most toasts up at once; one more removes the one shown or updated longest ago. Defaults to 3.
 *
 * @csspart toast - Each toast.
 *
 * @cssprop --gw-toaster-width - The widest a toast grows, inside the viewport. Defaults to `22rem`.
 */
export class GwToaster extends GwElement {
  static override properties = {
    duration: { type: "number" },
    max: { type: "number" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        position: fixed;
        inset: auto var(--gw-space-4) var(--gw-space-4) auto;
        width: min(
          var(--gw-toaster-width, 22rem),
          calc(100vw - 2 * var(--gw-space-4))
        );
        padding: 0;
        margin: 0;
        overflow: visible;
        color: inherit;
        pointer-events: none;
        user-select: none;
        background: none;
        border: 0;
      }

      :host(:dir(rtl)) {
        inset: auto auto var(--gw-space-4) var(--gw-space-4);
      }

      :host(:not(:popover-open)) {
        display: none;
      }

      .list {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-1);
        align-items: flex-end;
      }

      .toast {
        max-width: 100%;
        padding: var(--gw-space-2) var(--gw-space-3);
        font-size: var(--gw-font-size-s);
        color: var(--gw-color-text-strong);
        background: var(--gw-color-surface-overlay);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-inline-start: calc(var(--gw-border-width) * 4) solid
          var(--gw-toast-tone);
        border-radius: min(var(--gw-radius-control), var(--gw-radius-panel));
        box-shadow: var(--gw-shadow-m);
      }

      .announcer {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
    `,
  ];

  declare duration: number;
  declare max: number;

  // What's seen is hidden from screen readers, which hear the announcer, so
  // a new toast never reads the ones already up again
  readonly #list = h("div", { class: "list", "aria-hidden": "true" });

  readonly #announcer = h("div", {
    class: "announcer",
    role: "status",
    "aria-live": "polite",
    "aria-atomic": "true",
  });

  /** The toasts up, the one shown or updated longest ago first. */
  readonly #toasts = new Map<string, Shown>();

  /** The toasts to announce on the next frame. */
  readonly #unannounced = new Set<Shown>();

  #frame: number | undefined;

  constructor() {
    super();
    this.duration = defaultDuration;
    this.max = defaultMax;
  }

  override connectedCallback() {
    this.setAttribute("popover", "manual");
    super.connectedCallback();
    document.addEventListener("gw-dialog-open", this.#onDialogOpen);
    document.addEventListener("visibilitychange", this.#onVisibility);
    // It stays open while empty, as nothing in it can be clicked, so the
    // live region is in place before a message arrives.
    this.#raise();

    for (const toast of this.#toasts.values()) this.#start(toast);

    this.#queueAnnouncement();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("gw-dialog-open", this.#onDialogOpen);
    document.removeEventListener("visibilitychange", this.#onVisibility);

    // The rest keep the time they have left, in case the toaster comes back
    for (const toast of this.#toasts.values()) {
      if (toast.leave === undefined) this.#stop(toast);
      else this.#drop(toast);
    }

    if (this.#frame !== undefined) cancelAnimationFrame(this.#frame);

    this.#frame = undefined;
  }

  readonly #onDialogOpen = () => {
    if (this.#list.childElementCount > 0) this.#raise();
  };

  readonly #onVisibility = () => {
    for (const toast of this.#toasts.values()) {
      if (document.hidden) this.#stop(toast);
      else this.#start(toast);
    }
  };

  protected override create(root: ShadowRoot) {
    root.append(this.#list, this.#announcer);
  }

  /**
   * Shows a toast, or updates the one up with the same `key` and starts its
   * time again. Returns its key.
   */
  show(message: string, options: Tone | ToastOptions = {}): string {
    const settings: ToastOptions =
      options instanceof Object ? options : { tone: options };

    const {
      tone = "neutral",
      key = `gw-toast-${++generatedKeys}`,
      duration,
    } = settings;

    const up = this.#toasts.get(key);

    const toast: Shown = up ?? {
      key,
      element: h("div", { class: "toast", part: "toast" }),
      remaining: 0,
      started: 0,
      timer: undefined,
      leave: undefined,
    };

    this.#raise();

    // The other toasts slide to make room, and together once one's gone; a
    // new one rises on its own
    const slide = measureLayout(this.#list, {
      key: (item) => (item === toast.element ? undefined : item),
    });

    toast.element.textContent = message;
    toast.element.style.setProperty(
      "--gw-toast-tone",
      tone === "neutral"
        ? "var(--gw-color-border-loud)"
        : `var(--gw-color-${tone})`,
    );

    if (up === undefined) {
      this.#makeRoom();
      this.#toasts.set(key, toast);
      this.#list.append(toast.element);
    } else {
      // The newest again for `#makeRoom`, in the same place on screen
      this.#toasts.delete(key);
      this.#toasts.set(key, toast);
      this.#stop(toast);

      const { leave } = toast;

      toast.leave = undefined;
      leave?.cancel();
    }

    slide();

    if (up === undefined) {
      toast.element.animate(
        [
          { opacity: 0, translate: "0 0.5rem" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: this.#fadeDuration(), easing: fadeEasing },
      );
    }

    const usual = ends(this.duration) ? this.duration : defaultDuration;
    const caution = tone === "warning" || tone === "danger";

    if (ends(duration)) toast.remaining = duration;
    else toast.remaining = caution ? Math.max(usual, cautionDuration) : usual;

    this.#start(toast);

    // Emptied first, so the same words are announced again
    this.#announcer.textContent = "";
    this.#unannounced.add(toast);
    this.#queueAnnouncement();

    return key;
  }

  /** Fades out the toast with `key`, or every toast without one. */
  dismiss(key?: string) {
    for (const toast of this.#toasts.values()) {
      if (key === undefined || toast.key === key) this.#leave(toast);
    }
  }

  #fadeDuration() {
    return reducedMotion() ? 0 : motionDuration(this, "--gw-motion-slow", 350);
  }

  /** Removes toasts until one more fits, those already leaving first. */
  #makeRoom() {
    const max = this.max >= 1 ? Math.floor(this.max) : defaultMax;

    while (this.#toasts.size >= max) {
      const toasts = [...this.#toasts.values()];

      const oldest =
        toasts.find((toast) => toast.leave !== undefined) ?? toasts[0];

      if (oldest === undefined) return;

      this.#drop(oldest);
    }
  }

  #start(toast: Shown) {
    if (!this.isConnected || document.hidden) return;

    if (toast.timer !== undefined || toast.leave !== undefined) return;

    toast.started = performance.now();
    toast.timer = setTimeout(() => this.#leave(toast), toast.remaining);
  }

  /** Stops the timer, keeping the time left. */
  #stop(toast: Shown) {
    if (toast.timer === undefined) return;

    clearTimeout(toast.timer);
    toast.timer = undefined;
    toast.remaining = Math.max(
      0,
      toast.remaining - (performance.now() - toast.started),
    );
  }

  #leave(toast: Shown) {
    if (toast.leave !== undefined) return;

    this.#stop(toast);
    this.#unannounced.delete(toast);

    // Nothing draws to fade while the page is hidden or the toaster is out
    if (!this.isConnected || document.hidden) {
      this.#remove(toast);

      return;
    }

    const leave = toast.element.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: this.#fadeDuration(),
      easing: fadeEasing,
      fill: "forwards",
    });

    const remove = () => {
      // Shown again while it faded
      if (toast.leave === leave) this.#remove(toast);
    };

    toast.leave = leave;
    leave.addEventListener("finish", remove);
    leave.addEventListener("cancel", remove);
  }

  /** Removes a toast and closes up the gap. */
  #remove(toast: Shown) {
    const close = measureLayout(this.#list);

    this.#drop(toast);
    close();
  }

  #drop(toast: Shown) {
    // A later toast may have taken its key
    if (this.#toasts.get(toast.key) !== toast) return;

    this.#stop(toast);
    this.#toasts.delete(toast.key);
    this.#unannounced.delete(toast);
    toast.element.remove();

    // No old message is left to read once the last one goes
    if (this.#toasts.size === 0) this.#announcer.textContent = "";
  }

  #queueAnnouncement() {
    if (!this.isConnected || this.#frame !== undefined) return;

    if (this.#unannounced.size === 0) return;

    this.#frame = requestAnimationFrame(() => {
      this.#frame = undefined;
      // Every toast shown since the last frame, so none is lost to the next
      this.#announcer.textContent = Array.from(
        this.#unannounced,
        (toast) => toast.element.textContent,
      ).join(" ");
      this.#unannounced.clear();
    });
  }

  /**
   * Puts the toaster on top of the top layer, above any dialog opened since
   * it last showed.
   */
  #raise() {
    if (!this.isConnected) return;

    if (this.matches(":popover-open")) this.hidePopover();

    this.showPopover();
  }
}

/** The page's toaster: the first `gw-toaster` that's a child of the body. */
const pageToaster = () =>
  Array.from(document.body.querySelectorAll("gw-toaster")).find(
    (found) => found.parentElement === document.body,
  );

/**
 * Shows a brief, non-interactive toast in the page's toaster, defining
 * `gw-toaster` and adding one to the body if there's none. Pass a tone, or
 * options with a `key` to update a toast in place. Returns the toast's key.
 */
export const toast = (
  message: string,
  options?: Tone | ToastOptions,
): string => {
  if (customElements.get("gw-toaster") === undefined) {
    GwToaster.define("gw-toaster");
  }

  const toaster = pageToaster() ?? document.body.appendChild(h("gw-toaster"));

  return toaster.show(message, options);
};

/** Takes away the page's toast with `key`, or all of them without one. */
export const dismissToast = (key?: string): void => {
  const toaster = pageToaster();

  if (toaster instanceof GwToaster) toaster.dismiss(key);
};

declare global {
  interface HTMLElementTagNameMap {
    "gw-toaster": GwToaster;
  }
}
