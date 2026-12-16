/**
 * Deterministic clock helpers for Groundwork video pages: one time source
 * drives every custom element, Web/CSS animation (`document.getAnimations()`)
 * and `<video>` clip, with no wall-clock timers.
 *
 * @module
 */
import type { VideoKeyframe } from "./video-sweep.ts";

/** Global video runtime hooks exposed on `window` for Playwright capture. */
declare global {
  interface Window {
    renderAt?: ((t: number) => Promise<void> | void) | undefined;
    videoDuration?: number | undefined;
    videoKeyframes?: readonly VideoKeyframe[] | undefined;
    onVideoFrame?: ((t: number) => Promise<void> | void) | undefined;
    /**
     * A promise a page sets while it loads async data; frame 0 waits for it.
     */
    videoReady?: Promise<unknown> | undefined;
    /** The JSON given with `--data`, set before the page's scripts run. */
    videoData?: unknown;
  }
}

/** An element that updates its state from the shared stage clock (seconds). */
export interface ClockDrivenElement extends HTMLElement {
  time: number;
  readonly updateComplete?: Promise<void> | undefined;
}

/** A clip element capable of seeking its inner `<video>` deterministically. */
export interface SeekableClipElement extends HTMLElement {
  seekToStageTime(timeSeconds: number): Promise<void>;
}

/** An element that declares its own key frames for `video check`. */
export interface KeyframeProviderElement extends HTMLElement {
  getKeyframes(): readonly VideoKeyframe[];
}

const clockDrivenTags = new Set([
  "gw-video-stage",
  "gw-video-caption",
  "gw-video-highlight",
  "gw-video-cursor",
  "gw-video-keys",
  "gw-video-ab",
  "gw-video-clip",
  "gw-timing-sweep",
]);

/** Walks an element tree including open shadow roots. */
export const walkTree = (
  root: ParentNode,
  visit: (element: Element) => void,
): void => {
  const queue: ParentNode[] = [root];

  while (queue.length > 0) {
    const current = queue.shift();

    if (current === undefined) continue;

    for (const child of current.children) {
      visit(child);

      if (child.shadowRoot !== null) queue.push(child.shadowRoot);

      queue.push(child);
    }
  }
};

/**
 * Seeks every Web Animation and CSS animation on the document and inside open
 * shadow roots to `timeSeconds * 1000` ms, paused at that exact frame.
 */
export const seekAnimations = (root: Document, timeSeconds: number): void => {
  const ms = Math.max(0, timeSeconds * 1000);
  const seen = new Set<Animation>();

  const apply = (animations: readonly Animation[]) => {
    for (const anim of animations) {
      if (seen.has(anim)) continue;

      seen.add(anim);

      // Skip scroll-driven / progress-based timelines (e.g. scrollbar indicators)
      if (anim.timeline !== null && anim.timeline !== root.timeline) continue;

      anim.pause();
      anim.currentTime = ms;
    }
  };

  apply(root.getAnimations());

  walkTree(root, (el) => {
    apply(el.getAnimations({ subtree: false }));

    if (el.shadowRoot !== null) {
      apply(el.shadowRoot.getAnimations());
    }
  });
};

/** Seeks a native `<video>` element to `targetSeconds` and waits until ready. */
export const seekHtmlVideo = async (
  video: HTMLVideoElement,
  targetSeconds: number,
): Promise<void> => {
  video.pause();

  if (video.readyState < 1) {
    await new Promise<void>((resolve) => {
      const done = () => {
        video.removeEventListener("loadeddata", done);
        video.removeEventListener("loadedmetadata", done);
        video.removeEventListener("error", done);
        resolve();
      };

      video.addEventListener("loadeddata", done, { once: true });
      video.addEventListener("loadedmetadata", done, { once: true });
      video.addEventListener("error", done, { once: true });
      setTimeout(done, 4000);
    });
  }

  const maxTime =
    Number.isFinite(video.duration) && video.duration > 0
      ? Math.max(0, video.duration - 0.001)
      : targetSeconds;

  const clamped = Math.max(0, Math.min(targetSeconds, maxTime));

  if (Math.abs(video.currentTime - clamped) <= 0.0005) return;

  await new Promise<void>((resolve) => {
    const done = () => {
      video.removeEventListener("seeked", done);
      video.removeEventListener("error", done);
      resolve();
    };

    video.addEventListener("seeked", done, { once: true });
    video.addEventListener("error", done, { once: true });
    video.currentTime = clamped;
    setTimeout(done, 2000);
  });
};

const isInsideVideoClip = (el: Element): boolean => {
  if (el.closest("gw-video-clip") !== null) return true;

  const root = el.getRootNode();

  return root instanceof ShadowRoot && root.host.localName === "gw-video-clip";
};

/**
 * Updates every clock-driven Groundwork video element, seeks all Web/CSS
 * animations, and seeks every `<gw-video-clip>` and `<video>` to `timeSeconds`.
 */
export const seekTree = async (
  root: ParentNode,
  timeSeconds: number,
  options?: {
    readonly isClockDriven?: (el: Element) => el is ClockDrivenElement;
    readonly isSeekableClip?: (el: Element) => el is SeekableClipElement;
  },
): Promise<void> => {
  const updates: Promise<void>[] = [];
  const clips: SeekableClipElement[] = [];
  const bareVideos: HTMLVideoElement[] = [];

  walkTree(root, (el) => {
    if (options?.isClockDriven !== undefined && options.isClockDriven(el)) {
      el.time = timeSeconds;

      if (el.updateComplete !== undefined) updates.push(el.updateComplete);
    } else if (clockDrivenTags.has(el.localName)) {
      el.setAttribute("time", String(timeSeconds));
    }

    if (options?.isSeekableClip !== undefined && options.isSeekableClip(el)) {
      clips.push(el);
    } else if (el instanceof HTMLVideoElement && !isInsideVideoClip(el)) {
      bareVideos.push(el);
    }
  });

  if (updates.length > 0) await Promise.all(updates);

  seekAnimations(document, timeSeconds);

  await Promise.all([
    ...clips.map((clip) => clip.seekToStageTime(timeSeconds)),
    ...bareVideos.map((video) => seekHtmlVideo(video, timeSeconds)),
  ]);
};

/** Waits for custom element updates and one paint frame to settle layout. */
export const waitForPaint = async (): Promise<void> => {
  if ("fonts" in document) {
    await document.fonts.ready;
  }

  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
};

/**
 * Collects declared key frames from `window.videoKeyframes`, stage attributes
 * and child timing sweeps, deduplicated and clamped to `[0, duration]`.
 */
export const collectKeyframes = (
  root: ParentNode,
  duration: number,
  explicit?: readonly VideoKeyframe[],
  isProvider?: (el: Element) => el is KeyframeProviderElement,
): readonly VideoKeyframe[] => {
  const collected: VideoKeyframe[] = [];

  if (explicit !== undefined && explicit.length > 0) {
    collected.push(...explicit);
  }

  if (collected.length === 0 && isProvider !== undefined) {
    walkTree(root, (el) => {
      if (isProvider(el)) {
        collected.push(...el.getKeyframes());
      }
    });
  }

  if (collected.length === 0) {
    if (duration <= 0) return [{ time: 0, label: "frame" }];

    return [
      { time: Number((duration * 0.25).toFixed(3)), label: "early" },
      { time: Number((duration * 0.5).toFixed(3)), label: "mid" },
      {
        time: Number(Math.max(0, duration - 0.1).toFixed(3)),
        label: "end-hold",
      },
    ];
  }

  const clamped = collected
    .map((kf) => ({
      time: Math.max(0, Math.min(duration > 0 ? duration : kf.time, kf.time)),
      label: kf.label,
    }))
    .toSorted((a, b) => a.time - b.time);

  const deduped: VideoKeyframe[] = [];

  for (const kf of clamped) {
    const prev = deduped.at(-1);

    if (prev !== undefined && Math.abs(prev.time - kf.time) < 0.01) continue;

    deduped.push(kf);
  }

  return deduped;
};
