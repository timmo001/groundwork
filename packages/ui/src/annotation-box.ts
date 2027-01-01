/**
 * The geometry of a box on a picture: where an `<img>` paints its picture
 * under `object-fit`, and turning points and boxes between the window and
 * fractions of the picture. A box goes back only on the very same picture.
 *
 * @module
 */
import type { Box, Picture } from "./annotation.js";

/** A rectangle in pixels. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface NaturalSize {
  readonly width: number;
  readonly height: number;
}

export type ObjectFit = "fill" | "contain" | "cover" | "none" | "scale-down";

// One part of `object-position`, as computed styles give it: a percentage,
// pixels, or a `calc()` of one of each
const offset = (value: string, room: number) => {
  let total = 0;

  for (const [, sign, number, unit] of value.matchAll(
    /([+-])?\s*(-?[\d.]+)(%|px)/g,
  )) {
    const amount = Number(number) * (sign === "-" ? -1 : 1);

    total += unit === "%" ? (room * amount) / 100 : amount;
  }

  return total;
};

/**
 * Where a picture of `natural` size is painted in a content box, which can
 * reach past it under `cover` and `none`. `position` is the computed
 * `object-position`.
 */
export const paintedRect = (
  content: Rect,
  natural: NaturalSize,
  fit: ObjectFit = "fill",
  position = "50% 50%",
): Rect => {
  if (fit === "fill") return content;

  const contain = Math.min(
    content.width / natural.width,
    content.height / natural.height,
  );

  const scale =
    fit === "contain"
      ? contain
      : fit === "cover"
        ? Math.max(
            content.width / natural.width,
            content.height / natural.height,
          )
        : fit === "none"
          ? 1
          : Math.min(1, contain);

  const width = natural.width * scale;
  const height = natural.height * scale;

  // A `calc()` part has spaces of its own
  const [across = "50%", down = "50%"] =
    position.match(/calc\([^)]*\)|\S+/g) ?? [];

  return {
    x: content.x + offset(across, content.width - width),
    y: content.y + offset(down, content.height - height),
    width,
    height,
  };
};

const fits = ["fill", "contain", "cover", "none", "scale-down"] as const;

/**
 * Where `image` paints its picture in the window, through any zoom or pan a
 * transform gives it, and under its padding and border.
 */
export const paintedIn = (image: HTMLImageElement): Rect => {
  const style = getComputedStyle(image);
  const outer = image.getBoundingClientRect();
  const across = image.offsetWidth === 0 ? 1 : outer.width / image.offsetWidth;
  const down = image.offsetHeight === 0 ? 1 : outer.height / image.offsetHeight;

  const side = (name: string) =>
    Number.parseFloat(style.getPropertyValue(name));

  const left = side("border-left-width") + side("padding-left");
  const top = side("border-top-width") + side("padding-top");

  const painted = paintedRect(
    {
      x: left,
      y: top,
      width:
        image.offsetWidth -
        left -
        side("border-right-width") -
        side("padding-right"),
      height:
        image.offsetHeight -
        top -
        side("border-bottom-width") -
        side("padding-bottom"),
    },
    { width: image.naturalWidth, height: image.naturalHeight },
    fits.find((fit) => fit === style.objectFit) ?? "fill",
    style.objectPosition,
  );

  return {
    x: outer.x + painted.x * across,
    y: outer.y + painted.y * down,
    width: painted.width * across,
    height: painted.height * down,
  };
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** A window point as fractions of the painted picture, kept on it. */
export const pointOnPicture = (painted: Rect, x: number, y: number) => ({
  x: painted.width === 0 ? 0 : clamp((x - painted.x) / painted.width),
  y: painted.height === 0 ? 0 : clamp((y - painted.y) / painted.height),
});

/** The box between two points on the picture, whichever way it was drawn. */
export const boxBetween = (
  from: { readonly x: number; readonly y: number },
  to: { readonly x: number; readonly y: number },
): Box => {
  const x = clamp(Math.min(from.x, to.x));
  const y = clamp(Math.min(from.y, to.y));

  return {
    x,
    y,
    width: clamp(Math.max(from.x, to.x)) - x,
    height: clamp(Math.max(from.y, to.y)) - y,
  };
};

/** A box of the given size around a point, kept wholly on the picture. */
export const boxAround = (
  point: { readonly x: number; readonly y: number },
  width = 0.2,
  height = 0.2,
): Box => ({
  x: Math.min(clamp(point.x - width / 2), 1 - clamp(width)),
  y: Math.min(clamp(point.y - height / 2), 1 - clamp(height)),
  width: clamp(width),
  height: clamp(height),
});

/** Where a box is in the window, on the painted picture. */
export const boxRect = (painted: Rect, box: Box): Rect => ({
  x: painted.x + box.x * painted.width,
  y: painted.y + box.y * painted.height,
  width: box.width * painted.width,
  height: box.height * painted.height,
});

/**
 * Whether a box marked on `marked` can be put back on `shown`: only the same
 * bytes, by their hash, never by name or size. Anything else couldn't be
 * placed.
 */
export const samePicture = (marked: Picture, shown: Picture) =>
  marked.hash !== "" && marked.hash === shown.hash;
