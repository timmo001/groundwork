/**
 * The package's generated files: every theme's CSS and the scripts a page
 * inlines.
 *
 * @module
 */

export const readGenerated = (name: string) =>
  Bun.file(new URL(`../generated/${name}`, import.meta.url)).text();
