/**
 * What a picture gives a comment: which picture it is, and the marked part and
 * the whole picture with the box drawn on it, to send with the comment. A
 * picture from another site that can't be read says so, and its numbers still
 * go.
 *
 * @module
 */
import type { Box, Picture } from "./annotation.js";

// Stands in for the hash of a picture that can't be read, until the page goes
const page = Math.random().toString(36).slice(2);

const readBytes = async (url: string) => {
  try {
    const response = await fetch(url);

    return response.ok ? await response.blob() : undefined;
  } catch {
    return undefined;
  }
};

const digest = async (bytes: Blob) => {
  const hash = await crypto.subtle.digest("SHA-256", await bytes.arrayBuffer());

  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

/** The name a picture's address gives it. */
export const pictureName = (url: string) => {
  if (url.startsWith("data:") || url.startsWith("blob:")) return "picture";

  return new URL(url, location.href).pathname.split("/").at(-1) || url;
};

/**
 * Which picture a loaded `<img>` shows, with the hash of its bytes. Pass
 * `name` for one whose address doesn't name it.
 */
export const pictureOf = async (
  image: HTMLImageElement,
  name?: string,
): Promise<Picture> => {
  await image.decode().catch(() => {});

  const url = image.currentSrc || image.src;
  const bytes = await readBytes(url);

  return {
    name: name ?? pictureName(url),
    // `crypto.subtle` is only there on HTTPS and localhost
    hash:
      bytes === undefined || globalThis.crypto?.subtle === undefined
        ? `unread:${page}:${url}`
        : `sha256:${await digest(bytes)}`,
    width: Math.max(1, image.naturalWidth),
    height: Math.max(1, image.naturalHeight),
  };
};

/** The pictures sent with a comment. */
export interface CommentPictures {
  /** The marked part, with a little around it. */
  readonly crop: Blob;
  /** The whole picture with the box drawn on it, made smaller when large. */
  readonly whole: Blob;
}

const canvasOf = (width: number, height: number) => {
  const canvas = document.createElement("canvas");

  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));

  return canvas;
};

const png = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) reject(new Error("The picture couldn't be drawn"));
      else resolve(blob);
    }, "image/png");
  });

/**
 * The marked part and the whole picture with the box on it, or `undefined`
 * when the picture can't be read: one from another site that doesn't allow
 * it. `longest` caps the longer side of the whole picture, in pixels.
 */
export const commentPictures = async (
  image: HTMLImageElement,
  box: Box,
  { longest = 1600, padding = 0.08 } = {},
): Promise<CommentPictures | undefined> => {
  await image.decode().catch(() => {});

  const { naturalWidth: width, naturalHeight: height } = image;

  if (width === 0 || height === 0) return undefined;

  const marked = {
    x: box.x * width,
    y: box.y * height,
    width: box.width * width,
    height: box.height * height,
  };

  const around = padding * Math.max(marked.width, marked.height);
  const left = Math.max(0, marked.x - around);
  const top = Math.max(0, marked.y - around);
  const right = Math.min(width, marked.x + marked.width + around);
  const bottom = Math.min(height, marked.y + marked.height + around);

  const shrink = Math.min(1, longest / Math.max(right - left, bottom - top));
  const crop = canvasOf((right - left) * shrink, (bottom - top) * shrink);

  crop
    .getContext("2d")
    ?.drawImage(
      image,
      left,
      top,
      right - left,
      bottom - top,
      0,
      0,
      crop.width,
      crop.height,
    );

  const scale = Math.min(1, longest / Math.max(width, height));
  const whole = canvasOf(width * scale, height * scale);
  const pen = whole.getContext("2d");

  if (pen !== null) {
    pen.drawImage(image, 0, 0, whole.width, whole.height);

    // A light line in a dark one, seen on any picture
    const line = Math.max(2, Math.max(whole.width, whole.height) / 300);

    for (const [color, thickness] of [
      ["#000", line * 3],
      ["#fff", line],
    ] as const) {
      pen.strokeStyle = color;
      pen.lineWidth = thickness;
      pen.strokeRect(
        marked.x * scale,
        marked.y * scale,
        marked.width * scale,
        marked.height * scale,
      );
    }
  }

  try {
    return { crop: await png(crop), whole: await png(whole) };
  } catch {
    // A canvas with another site's picture on it refuses to be read
    return undefined;
  }
};
