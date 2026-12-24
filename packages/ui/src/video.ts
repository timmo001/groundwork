/**
 * The decisions behind `gw-video` that need no element: the file name Save
 * gives a video, and whether a failed one is worth asking for a new address.
 *
 * @module
 */

const extensions = new Map([
  ["video/mp4", "mp4"],
  ["video/webm", "webm"],
  ["video/quicktime", "mov"],
  ["video/ogg", "ogv"],
]);

const videoExtension = /\.(?:mp4|m4v|webm|mov|ogv|ogg|mkv)$/iu;

/** `MediaError.MEDIA_ERR_DECODE`: the file itself is broken. */
const decodeError = 3;

/** How many new addresses in a row a failing video gets. */
const renewals = 2;

/**
 * The file name to save a video under: its name, or the last part of its
 * address, with the extension its address or `data:` type gives when it has
 * none of its own.
 */
export const videoDownloadName = (name: string, src: string) => {
  let last = "";

  if (!src.startsWith("data:") && !src.startsWith("blob:")) {
    try {
      last = decodeURIComponent(
        new URL(src, "http://x").pathname.split("/").at(-1) ?? "",
      );
    } catch {
      // An address that won't decode names nothing
    }
  }

  const base =
    (name.trim() || last).replaceAll(/[\\/:*?"<>|]+/gu, "-") || "video";

  if (videoExtension.test(base)) return base;

  const typed = extensions.get(/^data:([^;,]+)/u.exec(src)?.[1] ?? "");

  return `${base}${typed === undefined ? (videoExtension.exec(last)?.[0] ?? "") : `.${typed}`}`;
};

/**
 * Whether a video that failed is worth asking for a new address: an app can
 * give one, the file isn't corrupt, and the last two new ones didn't both
 * fail. An expired address reads as a network or unsupported source error.
 */
export const renewsAddress = ({
  code,
  tries,
  resolvable,
}: {
  /** The `MediaError`'s code. */
  readonly code: number | undefined;
  /** New addresses asked for in a row already. */
  readonly tries: number;
  /** Whether the app gave a way to ask. */
  readonly resolvable: boolean;
}) => resolvable && code !== decodeError && tries < renewals;
