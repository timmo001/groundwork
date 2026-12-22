/**
 * The pure parts of `gw-image-viewer`: how big a picture shows in a window,
 * the zoom that makes it actual size, which way a key or swipe steps through
 * several pictures, and turning a `data:` address into something a browser
 * can open or save.
 * Docs: https://groundwork.timmo.dev/components/image-viewer
 *
 * @module
 */
import type { PictureView } from "./picture-zoom.js";
import type { SwipeDirection } from "./swipe.js";

/** A width and height, in CSS pixels. */
export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

/** How near two scales are to count as the same. */
const slack = 0.01;

/**
 * The size a picture shows at in a window: the largest that fits, and never
 * past its own size, so a small picture stays small and crisp. A picture
 * of no known size takes the window's.
 */
export const fitImage = (natural: ImageSize, surface: ImageSize): ImageSize => {
  const width = Math.max(surface.width, 0);
  const height = Math.max(surface.height, 0);

  if (natural.width <= 0 || natural.height <= 0) return { width, height };

  const scale = Math.min(1, width / natural.width, height / natural.height);

  return { width: natural.width * scale, height: natural.height * scale };
};

/**
 * The zoom level, from the picture shown whole, at which one picture pixel is
 * one CSS pixel. `1` where it's already shown at its own size.
 */
export const actualLevel = (natural: ImageSize, fitted: ImageSize) =>
  natural.width > 0 && fitted.width > 0
    ? Math.max(1, natural.width / fitted.width)
    : 1;

/** Whether there's more of a picture to see at its own size than whole. */
export const canActualSize = (natural: ImageSize, fitted: ImageSize) =>
  actualLevel(natural, fitted) > 1 + slack;

/**
 * The view that shows a picture at `level`, keeping the point `at`, from the
 * middle of the surface as a share of it, where it is. `scale` is the level
 * of `view` now. Unlike `zoomPictureTo`, it's not held to 800%, so a picture
 * much bigger than its window still reaches its actual size.
 */
export const zoomAround = (
  view: PictureView,
  scale: number,
  level: number,
  at: { readonly x: number; readonly y: number },
): PictureView => ({
  level,
  pan: {
    x: at.x - ((at.x - view.pan.x) / scale) * level,
    y: at.y - ((at.y - view.pan.y) / scale) * level,
  },
});

/** Which way a step goes: back to the one before, or on to the next. */
export type ImageStep = -1 | 1;

/** The index `by` away from `index` among `count`, or `undefined` past either end. */
export const stepIndex = (index: number, by: ImageStep, count: number) => {
  const next = index + by;

  return next >= 0 && next < count ? next : undefined;
};

/**
 * The step an arrow key makes. Left goes back and Right goes on, the other
 * way round in a right-to-left page, so the keys follow what's on screen.
 */
export const stepOfKey = (key: string, rtl: boolean): ImageStep | undefined => {
  if (key === "ArrowLeft") return rtl ? 1 : -1;

  if (key === "ArrowRight") return rtl ? -1 : 1;

  return undefined;
};

/**
 * The step a swipe makes: the picture follows the finger, so a swipe left
 * brings the next one in, mirrored in a right-to-left page.
 */
export const stepOfSwipe = (
  direction: SwipeDirection,
  rtl: boolean,
): ImageStep | undefined => {
  if (direction === "left") return rtl ? -1 : 1;

  if (direction === "right") return rtl ? 1 : -1;

  return undefined;
};

/**
 * The blob a `data:` address holds, read at once so it can go straight to a
 * window or a download from a click, or `undefined` for any other address or
 * a malformed one.
 */
export const dataUrlBlob = (src: string): Blob | undefined => {
  const match = /^data:([^,]*?)(;base64)?,(.*)$/isu.exec(src);

  if (match === null) return undefined;

  const [, media = "", base64, payload = ""] = match;
  const type = media.split(";")[0] || "text/plain";

  try {
    if (base64 === undefined) {
      return new Blob([decodeURIComponent(payload)], { type });
    }

    const binary = atob(decodeURIComponent(payload));

    return new Blob(
      [Uint8Array.from(binary, (char) => char.codePointAt(0) ?? 0)],
      {
        type,
      },
    );
  } catch {
    return undefined;
  }
};

/** Pictures of pixels alone, which a tab can only show, never run. */
const pixelTypes = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/avif",
  "image/bmp",
]);

/**
 * The blob that shows a `data:` address in a tab of its own, or `undefined`
 * for any other address or a malformed one. A `blob:` tab is part of the
 * app, so a script in an SVG or in anything that isn't a picture could act as
 * it: those show as an image on a page instead, where scripts don't run.
 */
export const dataUrlTab = (src: string): Blob | undefined => {
  const blob = dataUrlBlob(src);

  if (blob === undefined || pixelTypes.has(blob.type)) return blob;

  const address = src.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

  return new Blob([`<!doctype html><img src="${address}" alt="">`], {
    type: "text/html",
  });
};

const extensions = new Map([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/gif", "gif"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
  ["image/svg+xml", "svg"],
  ["image/bmp", "bmp"],
]);

/**
 * The file name to save a picture under: its name, or the last part of its
 * address, with the extension its type gives when it has none of its own.
 */
export const downloadName = (
  name: string | undefined,
  src: string,
  type = "",
) => {
  const fromAddress = () => {
    if (src.startsWith("data:") || src.startsWith("blob:")) return "";

    try {
      return decodeURIComponent(
        new URL(src, "http://x").pathname.split("/").at(-1) ?? "",
      );
    } catch {
      return "";
    }
  };

  const base =
    (name?.trim() || fromAddress()).replaceAll(/[\\/:*?"<>|]+/gu, "-") ||
    "image";

  if (/\.[a-z0-9]{2,5}$/iu.test(base)) return base;

  const extension = extensions.get(type.toLowerCase());

  return extension === undefined ? base : `${base}.${extension}`;
};
