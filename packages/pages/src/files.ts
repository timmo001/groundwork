/**
 * Local pictures for a page, embedded so the page stays one self-contained
 * file: an attached page keeps only itself, so a picture beside it is gone
 * once its folder is cleared.
 *
 * @module
 */
import { extname } from "node:path";

const pictureTypes = new Map([
  [".avif", "image/avif"],
  [".gif", "image/gif"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".webp", "image/webp"],
]);

/** The picture type a path's extension names, or nothing for anything else. */
export const pictureType = (path: string) =>
  pictureTypes.get(extname(path).toLowerCase());

/**
 * Reads a local picture as a `data:` URL, for `picture`'s `src`. Takes PNG,
 * JPEG, GIF, WebP, SVG and AVIF.
 */
export const embed = async (path: string): Promise<string> => {
  const type = pictureType(path);

  if (type === undefined) {
    throw new TypeError(
      `${path}: embed takes PNG, JPEG, GIF, WebP, SVG or AVIF pictures`,
    );
  }

  const bytes = await Bun.file(path).bytes();

  return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
};
